import { AccessDeniedError } from "../shared/errors";
import type { SessionUser } from "./auth-gateway";

/** Un compte supprimé (suppression logique) n'a plus de session valable. */
export function isActiveUser(user: SessionUser | null): user is SessionUser {
  return user !== null && user.deletedAt === null;
}

/** ADM-01 : le rôle est lu côté serveur, dans la session, jamais envoyé par le navigateur. */
export function assertAdmin(user: SessionUser | null): asserts user is SessionUser {
  if (!isActiveUser(user)) throw new AccessDeniedError("login_required");
  if (user.role !== "admin") throw new AccessDeniedError("admin_required");
}
