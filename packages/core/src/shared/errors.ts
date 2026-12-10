// Erreurs métier typées. Le message est destiné à l'utilisateur : en français, clair, sans jargon.
// Les Server Actions les traduisent en état de formulaire ; aucune ne doit fuiter de détail technique.

export abstract class DomainError extends Error {
  abstract readonly code: string;
}

/** Données refusées par une règle métier (ex. semestre incohérent avec le niveau). */
export class ValidationError extends DomainError {
  readonly code = "validation_failed";
  constructor(
    message: string,
    /** Champ concerné, pour afficher l'erreur au bon endroit du formulaire. */
    readonly field?: string,
  ) {
    super(message);
  }
}

export class EmailAlreadyUsedError extends DomainError {
  readonly code = "email_already_used";
  constructor() {
    super("Cet e-mail est déjà utilisé. Connecte-toi, ou utilise une autre adresse.");
  }
}

export class InvalidCredentialsError extends DomainError {
  readonly code = "invalid_credentials";
  constructor() {
    // Même message que l'e-mail existe ou non : on ne révèle pas qui a un compte.
    super("E-mail ou mot de passe incorrect.");
  }
}

export class InvalidTokenError extends DomainError {
  readonly code = "invalid_token";
  constructor() {
    super("Ce lien n'est plus valable. Demande un nouveau lien, il sera valable 1 heure.");
  }
}

export class RateLimitedError extends DomainError {
  readonly code = "rate_limited";
  constructor() {
    super("Trop de tentatives. Attends quelques minutes avant de réessayer.");
  }
}

export class AccessDeniedError extends DomainError {
  readonly code = "access_denied";
  constructor(readonly reason: "login_required" | "admin_required") {
    super(
      reason === "login_required"
        ? "Connecte-toi pour continuer."
        : "Accès réservé à l'équipe Learnity.",
    );
  }
}

/** Ressource introuvable, ou supprimée : on ne dit pas laquelle des deux. */
export class NotFoundError extends DomainError {
  readonly code = "not_found";
  constructor(
    readonly resource: "course" | "category" | "tag" | "chapter" | "lesson" | "media" | "resource",
  ) {
    super("Cet élément n'existe pas ou a été supprimé.");
  }
}
