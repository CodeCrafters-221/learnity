import { z } from "zod";

import { academicSelectionSchema } from "../academic/schemas";

export const userGoals = ["discover", "career_change", "studies", "freelance"] as const;
export type UserGoal = (typeof userGoals)[number];

const email = z
  .string({ error: "Indique ton adresse e-mail." })
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: "Cette adresse e-mail n'est pas valide." }));

const newPassword = z
  .string({ error: "Choisis un mot de passe." })
  .min(8, "8 caractères minimum.")
  .max(128, "128 caractères maximum.");

/** Inscription (AUTH-01) avec, pour un étudiant, son profil académique (REN-01). */
export const signUpSchema = z
  .object({
    name: z
      .string({ error: "Indique ton prénom et ton nom." })
      .trim()
      .min(2, "Indique ton prénom et ton nom.")
      .max(100, "100 caractères maximum."),
    email,
    password: newPassword,
    goal: z.enum(userGoals, { error: "Choisis ton objectif." }),
    acceptTerms: z.literal(true, { error: "Accepte les CGU et la politique de confidentialité." }),
    isStudent: z.boolean(),
    academic: academicSelectionSchema.optional(),
  })
  .superRefine((value, ctx) => {
    if (value.isStudent && !value.academic) {
      ctx.addIssue({
        code: "custom",
        path: ["academic"],
        message: "Complète ton profil étudiant.",
      });
    }
  });

export type SignUpInput = z.infer<typeof signUpSchema>;

export const signInSchema = z.object({
  email,
  password: z.string({ error: "Indique ton mot de passe." }).min(1, "Indique ton mot de passe."),
});

export type SignInInput = z.infer<typeof signInSchema>;

export const requestPasswordResetSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1, "Ce lien n'est plus valable."),
    password: newPassword,
    confirmPassword: z.string(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "Les deux mots de passe ne sont pas identiques.",
  });
