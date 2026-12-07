// Mise en forme propre à l'admin des cours. Aucun import serveur : utilisable côté client.

export type CategoryOption = { id: string; label: string };

/** Durée des leçons : 0 → « 0 min », 2 700 s → « 45 min », 7 500 s → « 2 h 05 min ». */
export function formatDuration(totalSeconds: number): string {
  const minutes = Math.round(totalSeconds / 60);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return `${hours} h ${String(minutes % 60).padStart(2, "0")} min`;
}
