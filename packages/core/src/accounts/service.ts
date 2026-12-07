import type { AcademicService } from "../academic/service";
import { rateLimitRules, type RateLimiter } from "../shared/rate-limit";
import type { AuthGateway, RequestContext, SessionUser } from "./auth-gateway";
import { assertAdmin, isActiveUser } from "./policies";
import type { UsersRepository } from "./repository";
import type { SignInInput, SignUpInput } from "./schemas";

/** Contexte d'une action : en-têtes (cookies) et adresse IP du visiteur, pour la limitation de débit. */
export type ActionContext = RequestContext & { ip: string };

export type AccountsDeps = {
  gateway: AuthGateway;
  academic: AcademicService;
  users: UsersRepository;
  rateLimiter: RateLimiter;
  /** URLs de l'application vers lesquelles les liens des e-mails redirigent. */
  urls: { resetPassword: string; emailVerified: string; afterGoogle: string; googleError: string };
};

export type AccountsService = ReturnType<typeof createAccountsService>;

export function createAccountsService(deps: AccountsDeps) {
  const { gateway, academic, users, rateLimiter, urls } = deps;

  return {
    /** ADM-02 : « Nouveaux inscrits » de la période choisie dans les indicateurs. */
    async countNewSignups(actor: SessionUser | null, since: Date): Promise<number> {
      assertAdmin(actor);
      return users.countStudentsCreatedSince(since);
    },

    /**
     * AUTH-01 + REN-01 : crée le compte et, pour un étudiant, son profil académique.
     * Le choix académique est vérifié AVANT la création du compte ; si l'enregistrement du profil
     * échoue quand même, le compte tout juste créé est supprimé : pas de compte à moitié inscrit.
     */
    async signUp(input: SignUpInput, ctx: ActionContext): Promise<{ userId: string }> {
      await rateLimiter.consume([
        { key: `sign-up:ip:${ctx.ip}`, rule: rateLimitRules.signUpPerIp },
      ]);
      const selection = input.isStudent ? input.academic : undefined;
      if (selection) await academic.validateSelection(selection);

      const { userId } = await gateway.signUp(
        {
          name: input.name,
          email: input.email,
          password: input.password,
          goal: input.goal,
          verificationCallbackURL: urls.emailVerified,
        },
        ctx,
      );

      if (selection) {
        try {
          await academic.createProfile(userId, selection);
        } catch (error) {
          await users.deleteJustCreatedUser(userId);
          throw error;
        }
      }
      return { userId };
    },

    /** AUTH-03 : connexion e-mail + mot de passe, limitée par IP et par couple IP + e-mail. */
    async signIn(input: SignInInput, ctx: ActionContext): Promise<void> {
      await rateLimiter.consume([
        {
          key: `sign-in:ip-email:${ctx.ip}:${input.email}`,
          rule: rateLimitRules.signInPerIpAndEmail,
        },
        { key: `sign-in:ip:${ctx.ip}`, rule: rateLimitRules.signInPerIp },
      ]);
      await gateway.signIn(input, ctx);
    },

    signInWithGoogle(ctx: ActionContext): Promise<{ url: string }> {
      return gateway.signInWithGoogle(
        { callbackURL: urls.afterGoogle, errorCallbackURL: urls.googleError },
        ctx,
      );
    },

    /**
     * AUTH-04 : envoie un lien valable 1 h. Même réponse que le compte existe ou non :
     * la méthode ne dit jamais si l'adresse est connue.
     */
    async requestPasswordReset(email: string, ctx: ActionContext): Promise<void> {
      await rateLimiter.consume([
        { key: `password-reset:email:${email}`, rule: rateLimitRules.passwordResetPerEmail },
        { key: `password-reset:ip:${ctx.ip}`, rule: rateLimitRules.passwordResetPerIp },
      ]);
      await gateway.requestPasswordReset({ email, redirectTo: urls.resetPassword }, ctx);
    },

    async resetPassword(token: string, newPassword: string, ctx: ActionContext): Promise<void> {
      await gateway.resetPassword({ token, newPassword }, ctx);
    },

    /** AUTH-02 : renvoie le lien de vérification à l'utilisateur connecté. */
    async resendVerificationEmail(user: SessionUser, ctx: ActionContext): Promise<void> {
      if (user.emailVerified) return;
      await rateLimiter.consume([
        { key: `verify-email:${user.id}`, rule: rateLimitRules.passwordResetPerEmail },
      ]);
      await gateway.sendVerificationEmail(
        { email: user.email, callbackURL: urls.emailVerified },
        ctx,
      );
    },

    signOut(ctx: RequestContext): Promise<void> {
      return gateway.signOut(ctx);
    },

    /** Utilisateur connecté, ou null (visiteur, ou compte supprimé). */
    async getCurrentUser(ctx: RequestContext): Promise<SessionUser | null> {
      const user = await gateway.getSession(ctx);
      return isActiveUser(user) ? user : null;
    },
  };
}
