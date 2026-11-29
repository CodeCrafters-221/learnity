import { toNextJsHandler } from "better-auth/next-js";

import { core } from "@/lib/server";

// Routes HTTP de Better Auth encore ouvertes : liens des e-mails (vérification, réinitialisation),
// retour de Google, session. L'inscription et la connexion passent par nos Server Actions.
export const { GET, POST } = toNextJsHandler(core.auth);
