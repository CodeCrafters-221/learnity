// Métier pur de Learnity : un dossier par module. Ce fichier expose l'API publique de core.
export { createCore, type Core, type CoreConfig, type StorageConfig } from "./server";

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

export { canEditCourse, getPublicationChecklist, isPublishable } from "./catalog/policies";
export {
  categoryInputSchema,
  chapterInputSchema,
  courseDraftSchema,
  courseStatusFilters,
  courseUpdateSchema,
  courseFormats,
  courseKinds,
  courseLevels,
  courseStatuses,
  coverTones,
  lessonTypes,
  lessonUpdateSchema,
  lessonVisibilities,
  MAX_LESSON_XP,
  MAX_LIFETIME_PRICE,
  MAX_PREVIEW_RANK,
  categoryOrderSchema,
  newLessonSchema,
  structureOrderSchema,
  tagInputSchema,
  type CategoryInput,
  type CategoryNode,
  type ChecklistItem,
  type CourseDraftInput,
  type CourseForEdit,
  type CourseListItem,
  type CourseStatusFilter,
  type CourseUpdateInput,
  type CourseFormat,
  type CourseKind,
  type CourseLevel,
  type CourseStatus,
  type CoverTone,
  type LessonType,
  type LessonUpdateInput,
  type LessonVisibility,
  type StructureChapter,
  type StructureLesson,
  type StructureOrderInput,
  type Tag,
  type TagInput,
  visibilityOf,
} from "./catalog/schemas";
export type { CoursePage, CoursePageLesson, LessonBadge } from "./catalog/course-page";
export {
  catalogFormats,
  catalogQuerySchema,
  NEW_COURSE_DAYS,
  type CatalogCard,
  type CatalogCategory,
  type CatalogFormat,
  type CatalogPage,
  type CatalogPath,
  type CatalogQueryInput,
} from "./catalog/public-catalog";
export {
  codeLanguages,
  type ContentBlock,
  type ContentInline,
  type ContentListItem,
  lessonContentSchema,
  type CodeLanguage,
  type EditorContent,
  type LessonContent,
} from "./catalog/content";
export { hasPaidAccess } from "./learning/policies";
export { lessonRefSchema, videoPositionSchema } from "./learning/schemas";
export type {
  Access,
  AccessDenial,
  EntitlementScope,
  EntitlementSource,
  LessonPage,
  LessonVideoPlayer,
  ProgramLesson,
  ProgramLessonState,
} from "./learning/schemas";

export {
  imageAccept,
  MAX_VIDEO_BYTES,
  resourceAccept,
  resourceFormats,
  uploadRequestSchema,
  videoAccept,
  type FileResourceKind,
  type LessonMedia,
  type LessonResource,
  type LessonVideo,
  type MediaStatus,
  type UploadedImage,
  type UploadRequest,
  type UploadTicket,
} from "./media/schemas";

export { slugify } from "./shared/slug";

export {
  AccessDeniedError,
  DomainError,
  EmailAlreadyUsedError,
  InvalidCredentialsError,
  InvalidTokenError,
  NotFoundError,
  RateLimitedError,
  ValidationError,
} from "./shared/errors";
