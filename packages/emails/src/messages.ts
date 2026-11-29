// Textes des e-mails (français, tutoiement). Les liens sont valables 24 h (vérification) et 1 h (mot de passe).
export const emailMessages = {
  common: {
    logoAlt: "Learnity",
    signature: "L'équipe Learnity",
    footer:
      "Learnity · Dakar, Sénégal. Tu reçois cet e-mail parce qu'une action a été faite avec ton adresse sur Learnity.",
    linkFallback: "Si le bouton ne marche pas, copie ce lien dans ton navigateur :",
  },
  verification: {
    subject: "Bienvenue sur Learnity : confirme ton e-mail",
    preview: "Un clic pour confirmer ton adresse et commencer.",
    greeting: (name: string) => `Bienvenue ${name} !`,
    body: "Ton compte est créé. Confirme ton adresse e-mail pour sécuriser ton compte : c'est aussi elle qui te permettra de payer et de récupérer ton mot de passe.",
    cta: "Confirmer mon e-mail",
    expiry: "Ce lien est valable 24 heures.",
    ignore: "Tu n'as pas créé de compte ? Ignore cet e-mail.",
  },
  passwordReset: {
    subject: "Choisis un nouveau mot de passe Learnity",
    preview: "Ton lien est valable 1 heure.",
    greeting: (name: string) => `Bonjour ${name},`,
    body: "Tu as demandé à changer ton mot de passe. Clique sur le bouton pour en choisir un nouveau.",
    cta: "Choisir un nouveau mot de passe",
    expiry: "Ce lien est valable 1 heure.",
    ignore: "Tu n'as rien demandé ? Ignore cet e-mail : ton mot de passe actuel reste le même.",
  },
} as const;
