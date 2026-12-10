import { z } from "zod";

// Schéma pur (sans effet de bord) pour pouvoir le tester ; la lecture de process.env est dans env.ts.
// Toute nouvelle variable s'ajoute ici ET dans .env.example.

// Distingue « absente » de « mal formée » dans le message d'erreur.
function required(otherwise: string) {
  return {
    error: (issue: { input: unknown }) => (issue.input === undefined ? "Obligatoire." : otherwise),
  };
}

const url = () => z.url(required("Doit être une URL."));

const postgresUrl = url().refine((value) => /^postgres(ql)?:\/\//.test(value), {
  message: "Doit commencer par postgres:// ou postgresql://.",
});

export const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    // Fourni par Vercel : distingue la production des déploiements de preview.
    VERCEL_ENV: z.enum(["development", "preview", "production"]).optional(),

    // URL « pooled » de Neon : celle de l'application.
    DATABASE_URL: postgresUrl,
    // URL directe : seulement pour drizzle-kit et le seed, l'app ne s'en sert pas.
    DATABASE_URL_UNPOOLED: postgresUrl.optional(),

    BETTER_AUTH_SECRET: z
      .string(required("Doit être un texte."))
      .min(32, { message: "Au moins 32 caractères (openssl rand -base64 32)." }),
    BETTER_AUTH_URL: url(),

    GOOGLE_CLIENT_ID: z.string().min(1).optional(),
    GOOGLE_CLIENT_SECRET: z.string().min(1).optional(),

    // console : affichés dans le terminal ; outbox : écrits en JSON dans EMAIL_OUTBOX_DIR (tests e2e) ;
    // resend : envoi réel (production).
    EMAIL_TRANSPORT: z.enum(["console", "outbox", "resend"]).default("console"),
    EMAIL_OUTBOX_DIR: z.string().min(1).optional(),
    EMAIL_FROM: z.string().min(3).default("Learnity <no-reply@localhost>"),
    RESEND_API_KEY: z.string().startsWith("re_").optional(),

    // ADM-05 : local = disque du serveur (dev, e2e) ; r2 = Cloudflare R2 (S3 compatible).
    STORAGE_DRIVER: z.enum(["local", "r2"]).default("local"),
    // Dossier des fichiers en mode local, relatif au dossier de lancement (apps/web).
    STORAGE_LOCAL_DIR: z.string().min(1).default(".storage"),
    R2_ACCOUNT_ID: z.string().min(1).optional(),
    R2_ACCESS_KEY_ID: z.string().min(1).optional(),
    R2_SECRET_ACCESS_KEY: z.string().min(1).optional(),
    R2_BUCKET: z.string().min(1).optional(),
    // Bunny Stream ou Mux s'ajouteront à la liste une fois choisis (PLAN_V1, décision du 5/12).
    VIDEO_PROVIDER: z.enum(["fake"]).default("fake"),

    NEXT_PUBLIC_APP_URL: url(),
  })
  .superRefine((env, ctx) => {
    if (Boolean(env.GOOGLE_CLIENT_ID) !== Boolean(env.GOOGLE_CLIENT_SECRET)) {
      ctx.addIssue({
        code: "custom",
        path: ["GOOGLE_CLIENT_SECRET"],
        message: "GOOGLE_CLIENT_ID et GOOGLE_CLIENT_SECRET vont ensemble.",
      });
    }
    if (env.EMAIL_TRANSPORT === "resend" && !env.RESEND_API_KEY) {
      ctx.addIssue({
        code: "custom",
        path: ["RESEND_API_KEY"],
        message: "Obligatoire quand EMAIL_TRANSPORT=resend.",
      });
    }
    if (env.EMAIL_TRANSPORT === "outbox" && !env.EMAIL_OUTBOX_DIR) {
      ctx.addIssue({
        code: "custom",
        path: ["EMAIL_OUTBOX_DIR"],
        message: "Obligatoire quand EMAIL_TRANSPORT=outbox.",
      });
    }
    if (env.STORAGE_DRIVER === "r2") {
      for (const name of [
        "R2_ACCOUNT_ID",
        "R2_ACCESS_KEY_ID",
        "R2_SECRET_ACCESS_KEY",
        "R2_BUCKET",
      ] as const) {
        if (!env[name]) {
          ctx.addIssue({
            code: "custom",
            path: [name],
            message: "Obligatoire quand STORAGE_DRIVER=r2.",
          });
        }
      }
    }
    // En production, un e-mail de vérification qui part dans la console serait perdu.
    if (env.VERCEL_ENV === "production" && env.EMAIL_TRANSPORT !== "resend") {
      ctx.addIssue({
        code: "custom",
        path: ["EMAIL_TRANSPORT"],
        message: "Doit valoir resend en production.",
      });
    }
  });

export type Env = z.infer<typeof envSchema>;

/**
 * Previews Vercel : chaque branche a sa propre URL, qu'on ne peut pas écrire à l'avance dans les
 * réglages. Si BETTER_AUTH_URL ou NEXT_PUBLIC_APP_URL manquent sur une preview, on prend l'URL
 * stable de la branche (VERCEL_BRANCH_URL, fournie par Vercel). Jamais en production : là, les deux
 * variables doivent être écrites explicitement.
 */
function withPreviewUrls(
  env: Record<string, string | undefined>,
): Record<string, string | undefined> {
  const host = env.VERCEL_BRANCH_URL ?? env.VERCEL_URL;
  if (env.VERCEL_ENV !== "preview" || !host) return env;
  const url = `https://${host}`;
  return {
    ...env,
    BETTER_AUTH_URL: env.BETTER_AUTH_URL ?? url,
    NEXT_PUBLIC_APP_URL: env.NEXT_PUBLIC_APP_URL ?? url,
  };
}

/** Valide un objet de variables et lève une erreur lisible qui liste toutes les variables fautives. */
export function parseEnv(source: Record<string, string | undefined>): Env {
  // Une variable vide dans .env (« FOO= ») doit compter comme absente.
  const cleaned: Record<string, string | undefined> = Object.fromEntries(
    Object.entries(source).filter(([, value]) => value !== undefined && value !== ""),
  );
  const result = envSchema.safeParse(withPreviewUrls(cleaned));
  if (!result.success) {
    const lines = result.error.issues.map(
      (issue) => `  - ${issue.path.join(".")} : ${issue.message}`,
    );
    throw new Error(
      `Variables d'environnement invalides (voir .env.example) :\n${lines.join("\n")}`,
    );
  }
  return result.data;
}
