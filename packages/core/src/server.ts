// Assemblage des modules core pour une application (apps/web). Les repositories reçoivent la base,
// les services reçoivent les repositories : rien d'autre n'a besoin de connaître PostgreSQL.
import { createAuth, createAuthGateway, type AuthConfig } from "./accounts/auth.repository";
import { createUsersRepository } from "./accounts/repository";
import { createAccountsService, type AccountsDeps } from "./accounts/service";
import { createAcademicRepository } from "./academic/repository";
import { createAcademicService } from "./academic/service";
import { createCatalogRepository } from "./catalog/repository";
import { createCatalogService } from "./catalog/service";
import { createAuditLog } from "./shared/audit.repository";
import { getDatabase } from "./shared/database.repository";
import { createRateLimiter } from "./shared/rate-limit";
import { createRateLimitStore } from "./shared/rate-limit.repository";

export type CoreConfig = AuthConfig & { urls: AccountsDeps["urls"] };

export function createCore(config: CoreConfig) {
  const db = getDatabase(config.databaseUrl);
  const auth = createAuth(config);
  const academic = createAcademicService(createAcademicRepository(db));
  const accounts = createAccountsService({
    gateway: createAuthGateway(auth),
    academic,
    users: createUsersRepository(db),
    rateLimiter: createRateLimiter(createRateLimitStore(db)),
    urls: config.urls,
  });
  const catalog = createCatalogService({
    repo: createCatalogRepository(db),
    audit: createAuditLog(db),
  });
  return { auth, accounts, academic, catalog };
}

export type Core = ReturnType<typeof createCore>;
