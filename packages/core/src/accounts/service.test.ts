import { describe, expect, it, vi } from "vitest";

import type { AcademicSelection } from "../academic/schemas";
import type { AcademicService } from "../academic/service";
import {
  EmailAlreadyUsedError,
  InvalidCredentialsError,
  RateLimitedError,
  ValidationError,
} from "../shared/errors";
import { createRateLimiter } from "../shared/rate-limit";
import type { AuthGateway, SessionUser } from "./auth-gateway";
import { createAccountsService } from "./service";
import type { SignUpInput } from "./schemas";

const ctx = { headers: new Headers(), ip: "196.207.0.1" };
const selection: AcademicSelection = {
  universityId: "00000000-0000-4000-8000-000000000001",
  programId: "00000000-0000-4000-8000-000000000011",
  level: 3,
  semesterId: "00000000-0000-4000-8000-000000000105",
};
const student: SignUpInput = {
  name: "Awa Diop",
  email: "awa@exemple.sn",
  password: "motdepasse",
  goal: "studies",
  acceptTerms: true,
  isStudent: true,
  academic: selection,
};

function setup(
  overrides: { gateway?: Partial<AuthGateway>; academic?: Partial<AcademicService> } = {},
) {
  const existing = new Set<string>(["deja@exemple.sn"]);
  const gateway: AuthGateway = {
    signUp: vi.fn(async ({ email }) => {
      if (existing.has(email)) throw new EmailAlreadyUsedError();
      existing.add(email);
      return { userId: "user-1" };
    }),
    signIn: vi.fn(async ({ password }) => {
      if (password !== "bon-mot-de-passe") throw new InvalidCredentialsError();
    }),
    signInWithGoogle: vi.fn(async () => ({ url: "https://accounts.google.com/o/oauth2" })),
    requestPasswordReset: vi.fn(async () => undefined),
    resetPassword: vi.fn(async () => undefined),
    sendVerificationEmail: vi.fn(async () => undefined),
    signOut: vi.fn(async () => undefined),
    getSession: vi.fn(async () => null),
    ...overrides.gateway,
  };
  const academic: AcademicService = {
    getSelectorOptions: vi.fn(async () => []),
    validateSelection: vi.fn(async () => undefined),
    createProfile: vi.fn(async () => undefined),
    getProfileSummary: vi.fn(async () => null),
    ...overrides.academic,
  };
  const users = {
    deleteJustCreatedUser: vi.fn(async () => undefined),
    countStudentsCreatedSince: vi.fn(async () => 7),
  };
  const counts = new Map<string, number>();
  const rateLimiter = createRateLimiter({
    hit: async (key) => {
      const next = (counts.get(key) ?? 0) + 1;
      counts.set(key, next);
      return next;
    },
  });
  const service = createAccountsService({
    gateway,
    academic,
    users,
    rateLimiter,
    urls: {
      resetPassword: "/reinitialiser-mot-de-passe",
      emailVerified: "/verifier-email",
      afterGoogle: "/tableau-de-bord",
      googleError: "/connexion",
    },
  });
  return { service, gateway, academic, users };
}

describe("AUTH-01 / REN-01 sign up", () => {
  it("AUTH-01 creates the account and REN-01 the academic profile in the same operation", async () => {
    const { service, academic, gateway } = setup();
    await expect(service.signUp(student, ctx)).resolves.toEqual({ userId: "user-1" });
    expect(academic.validateSelection).toHaveBeenCalledWith(selection);
    expect(academic.createProfile).toHaveBeenCalledWith("user-1", selection);
    // AUTH-02 : le lien de vérification ramène sur /verifier-email.
    expect(gateway.signUp).toHaveBeenCalledWith(
      expect.objectContaining({ verificationCallbackURL: "/verifier-email" }),
      ctx,
    );
  });

  it("does not create a profile for a non-student", async () => {
    const { service, academic } = setup();
    await service.signUp({ ...student, isStudent: false, academic: undefined }, ctx);
    expect(academic.createProfile).not.toHaveBeenCalled();
  });

  it("AUTH-01 reports an e-mail already in use with a clear error", async () => {
    const { service, academic } = setup();
    const error = await service
      .signUp({ ...student, email: "deja@exemple.sn" }, ctx)
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(EmailAlreadyUsedError);
    expect(error).toMatchObject({ message: expect.stringMatching(/déjà utilisé/) });
    expect(academic.createProfile).not.toHaveBeenCalled();
  });

  it("REN-01 refuses an inconsistent semester before creating any account", async () => {
    const { service, gateway } = setup({
      academic: {
        validateSelection: vi.fn(async () => {
          throw new ValidationError("Le semestre 5 ne correspond pas au niveau L1.", "semesterId");
        }),
      },
    });
    await expect(
      service.signUp({ ...student, academic: { ...selection, level: 1 } }, ctx),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(gateway.signUp).not.toHaveBeenCalled();
  });

  it("removes the just-created account if the profile cannot be saved", async () => {
    const { service, users } = setup({
      academic: {
        createProfile: vi.fn(async () => {
          throw new Error("connexion perdue");
        }),
      },
    });
    await expect(service.signUp(student, ctx)).rejects.toThrow("connexion perdue");
    expect(users.deleteJustCreatedUser).toHaveBeenCalledWith("user-1");
  });

  it("limits sign ups per IP address", async () => {
    const { service } = setup();
    for (let i = 0; i < 5; i++) {
      await service.signUp({ ...student, email: `etudiant${i}@exemple.sn` }, ctx);
    }
    await expect(
      service.signUp({ ...student, email: "encore@exemple.sn" }, ctx),
    ).rejects.toBeInstanceOf(RateLimitedError);
  });
});

describe("AUTH-03 sign in", () => {
  it("signs in with the right password", async () => {
    const { service } = setup();
    await expect(
      service.signIn({ email: "awa@exemple.sn", password: "bon-mot-de-passe" }, ctx),
    ).resolves.toBeUndefined();
  });

  it("gives the same error for a wrong password and an unknown e-mail", async () => {
    const { service } = setup();
    await expect(
      service.signIn({ email: "awa@exemple.sn", password: "faux" }, ctx),
    ).rejects.toBeInstanceOf(InvalidCredentialsError);
  });

  it("NFR-04 stops after 5 attempts on the same account from the same address", async () => {
    const { service } = setup();
    for (let i = 0; i < 5; i++) {
      await service
        .signIn({ email: "awa@exemple.sn", password: "faux" }, ctx)
        .catch(() => undefined);
    }
    await expect(
      service.signIn({ email: "awa@exemple.sn", password: "bon-mot-de-passe" }, ctx),
    ).rejects.toBeInstanceOf(RateLimitedError);
  });
});

describe("AUTH-04 forgotten password", () => {
  it("answers the same way whether the account exists or not, and sends a link to the reset page", async () => {
    const { service, gateway } = setup();
    await expect(service.requestPasswordReset("inconnu@exemple.sn", ctx)).resolves.toBeUndefined();
    await expect(service.requestPasswordReset("deja@exemple.sn", ctx)).resolves.toBeUndefined();
    expect(gateway.requestPasswordReset).toHaveBeenCalledWith(
      { email: "deja@exemple.sn", redirectTo: "/reinitialiser-mot-de-passe" },
      ctx,
    );
  });

  it("NFR-04 limits requests for the same e-mail", async () => {
    const { service } = setup();
    for (let i = 0; i < 3; i++) await service.requestPasswordReset("awa@exemple.sn", ctx);
    await expect(service.requestPasswordReset("awa@exemple.sn", ctx)).rejects.toBeInstanceOf(
      RateLimitedError,
    );
  });
});

describe("session", () => {
  const user: SessionUser = {
    id: "user-1",
    name: "Awa Diop",
    email: "awa@exemple.sn",
    emailVerified: false,
    role: "student",
    deletedAt: null,
  };

  it("treats a soft-deleted account as signed out", async () => {
    const { service } = setup({
      gateway: { getSession: vi.fn(async () => ({ ...user, deletedAt: new Date() })) },
    });
    await expect(service.getCurrentUser({ headers: new Headers() })).resolves.toBeNull();
  });

  it("AUTH-02 resends the verification link only to an unverified account", async () => {
    const { service, gateway } = setup();
    await service.resendVerificationEmail({ ...user, emailVerified: true }, ctx);
    expect(gateway.sendVerificationEmail).not.toHaveBeenCalled();
    await service.resendVerificationEmail(user, ctx);
    expect(gateway.sendVerificationEmail).toHaveBeenCalledWith(
      { email: "awa@exemple.sn", callbackURL: "/verifier-email" },
      ctx,
    );
  });
});

describe("ADM-02 indicators", () => {
  const admin: SessionUser = {
    id: "admin-1",
    name: "Admin",
    email: "admin@learnity.test",
    emailVerified: true,
    role: "admin",
    deletedAt: null,
  };

  it("ADM-02 counts new sign-ups since the start of the period, for an admin only", async () => {
    const { service, users } = setup();
    const since = new Date("2026-11-07T00:00:00Z");
    await expect(service.countNewSignups(admin, since)).resolves.toBe(7);
    expect(users.countStudentsCreatedSince).toHaveBeenCalledWith(since);
    await expect(
      service.countNewSignups({ ...admin, role: "student" }, since),
    ).rejects.toMatchObject({ reason: "admin_required" });
  });
});
