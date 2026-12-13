// Assemblage des modules core pour une application (apps/web). Les repositories reçoivent la base,
// les services reçoivent les repositories : rien d'autre n'a besoin de connaître PostgreSQL.
import { createAuth, createAuthGateway, type AuthConfig } from "./accounts/auth.repository";
import { createUsersRepository } from "./accounts/repository";
import { createAccountsService, type AccountsDeps } from "./accounts/service";
import { createAcademicRepository } from "./academic/repository";
import { createAcademicService } from "./academic/service";
import { createCatalogRepository } from "./catalog/repository";
import { createCatalogService } from "./catalog/service";
import { createLearningRepository } from "./learning/repository";
import { createLearningService } from "./learning/service";
import { createLocalStorage, type LocalStorage } from "./media/local-storage";
import { createR2Storage, type R2StorageConfig } from "./media/r2-storage";
import { createMediaRepository } from "./media/repository";
import { createImageSigner, createMediaService } from "./media/service";
import type { StorageProvider } from "./media/storage";
import { createFakeVideoProvider } from "./media/video";
import { createAuditLog } from "./shared/audit.repository";
import { getDatabase } from "./shared/database.repository";
import { createRateLimiter } from "./shared/rate-limit";
import { createRateLimitStore } from "./shared/rate-limit.repository";

/** ADM-05 : disque local en dev et en e2e, R2 quand le compte existe. */
export type StorageConfig =
  { driver: "local"; dir: string; routePath: string } | ({ driver: "r2" } & R2StorageConfig);

export type CoreConfig = AuthConfig & {
  urls: AccountsDeps["urls"];
  storage: StorageConfig;
  /** Seul le faux hébergeur existe tant que Bunny Stream ou Mux n'est pas choisi. */
  video: "fake";
};

function createStorage(
  config: StorageConfig,
  secret: string,
): {
  storage: StorageProvider;
  localStorage: LocalStorage | null;
} {
  if (config.driver === "r2") return { storage: createR2Storage(config), localStorage: null };
  const localStorage = createLocalStorage({ dir: config.dir, routePath: config.routePath, secret });
  return { storage: localStorage, localStorage };
}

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
  const { storage, localStorage } = createStorage(config.storage, config.secret);
  const mediaRepo = createMediaRepository(db);
  const video = createFakeVideoProvider(storage);
  const learning = createLearningService({
    repo: createLearningRepository(db),
    signImages: createImageSigner(mediaRepo, storage),
    video,
  });
  const media = createMediaService({ repo: mediaRepo, audit: createAuditLog(db), storage, video });
  // `localStorage` : null avec R2 ; sinon la route /api/stockage lui passe les envois et lectures.
  return { auth, accounts, academic, catalog, learning, media, localStorage };
}

export type Core = ReturnType<typeof createCore>;
