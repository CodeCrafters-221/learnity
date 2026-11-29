// Type partagé entre les Server Actions et les formulaires clients. Aucun import serveur ici :
// ce fichier est inclus dans le JavaScript envoyé au navigateur.

/** État renvoyé par une Server Action de formulaire et affiché par le composant client. */
export type FormState = {
  status: "idle" | "error" | "success";
  /** Message général (erreur ou confirmation), affiché en haut du formulaire. */
  message?: string;
  /** Erreurs par champ, clé = attribut `name` du champ. */
  fieldErrors?: Record<string, string>;
  /** Valeurs à réafficher après une erreur (jamais les mots de passe). */
  values?: Record<string, string>;
};

export const initialFormState: FormState = { status: "idle" };
