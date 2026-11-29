// Métier pur de Learnity : un dossier par module. Ce fichier expose l'API publique de core.
export { createCore, type Core, type CoreConfig } from "./server";

export type { AccountMailer, SessionUser } from "./accounts/auth-gateway";
export { assertAdmin, isActiveUser } from "./accounts/policies";
export {
  requestPasswordResetSchema,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
  userGoals,
  type SignUpInput,
  type UserGoal,
} from "./accounts/schemas";
export type { ActionContext } from "./accounts/service";

export {
  academicSelectionSchema,
  type AcademicProfileSummary,
  type AcademicSelection,
  type UniversityOption,
} from "./academic/schemas";

export {
  AccessDeniedError,
  DomainError,
  EmailAlreadyUsedError,
  InvalidCredentialsError,
  InvalidTokenError,
  RateLimitedError,
  ValidationError,
} from "./shared/errors";
