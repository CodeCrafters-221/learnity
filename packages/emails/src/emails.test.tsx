import { describe, expect, it } from "vitest";

import { renderPasswordResetEmail, renderVerificationEmail } from "./index";

const props = {
  name: "Awa",
  url: "https://learnity.test/api/auth/verify-email?token=abc",
  logoUrl: "https://learnity.test/email/learnity-logo.png",
};

describe("NTF-01 verification e-mail", () => {
  it("welcomes the learner and contains the confirmation link, in HTML and plain text", async () => {
    const email = await renderVerificationEmail(props);
    expect(email.subject).toMatch(/Bienvenue/);
    expect(email.html).toContain('lang="fr"');
    expect(email.html).toContain(props.url);
    expect(email.text).toContain(props.url);
    expect(email.text).toContain("Bienvenue Awa");
  });
});

describe("AUTH-04 password reset e-mail", () => {
  it("contains the reset link and says it lasts 1 hour", async () => {
    const url =
      "https://learnity.test/api/auth/reset-password/tok?callbackURL=%2Freinitialiser-mot-de-passe";
    const email = await renderPasswordResetEmail({ ...props, url });
    expect(email.html).toContain("1 heure");
    expect(email.text).toContain(url);
  });
});
