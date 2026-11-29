const fcfa = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });

// Espace insécable entre le montant et la devise, pour que « FCFA » ne passe jamais seul à la ligne.
const NO_BREAK_SPACE = String.fromCharCode(0xa0);

/** 3500 → « 3 500 FCFA » (espaces insécables ; le FCFA n'a pas de centimes). */
export function formatFcfa(amount: number): string {
  if (!Number.isInteger(amount)) {
    throw new Error("Un montant en FCFA est toujours un entier.");
  }
  return `${fcfa.format(amount)}${NO_BREAK_SPACE}FCFA`;
}
