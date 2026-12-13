// Mise en forme de la fiche cours. Pur : utilisable côté client.

/** Durée totale du cours, comme la maquette : 2 700 s → « 45 min », 16 200 s → « 4 h 30 ». */
export function courseDuration(totalSeconds: number): string {
  const minutes = Math.round(totalSeconds / 60);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} h` : `${hours} h ${String(rest).padStart(2, "0")}`;
}

/** Durée d'une vidéo dans le programme : 580 s → « 09:40 », 3 725 s → « 1:02:05 ». */
export function lessonClock(seconds: number): string {
  const s = Math.round(seconds);
  const pad = (n: number) => String(n).padStart(2, "0");
  const hours = Math.floor(s / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(s % 60)}` : `${pad(minutes)}:${pad(s % 60)}`;
}
