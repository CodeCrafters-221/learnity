import { rateLimits, sql } from "@learnity/db";

import type { Database } from "./database.repository";

export type RateLimitStore = {
  /** Compte une tentative pour `key` dans une fenêtre glissante ; renvoie le total de la fenêtre. */
  hit(key: string, windowMs: number, now: number): Promise<number>;
};

// Une seule requête atomique : deux tentatives simultanées ne peuvent pas passer sous le seuil.
// Même table que la limitation intégrée de Better Auth (clés préfixées « action: » pour les nôtres).
export function createRateLimitStore(db: Database): RateLimitStore {
  return {
    async hit(key, windowMs, now) {
      const [row] = await db
        .insert(rateLimits)
        .values({ key, count: 1, lastRequest: now })
        .onConflictDoUpdate({
          target: rateLimits.key,
          set: {
            count: sql`case when ${rateLimits.lastRequest} < ${now - windowMs} then 1 else ${rateLimits.count} + 1 end`,
            lastRequest: sql`case when ${rateLimits.lastRequest} < ${now - windowMs} then ${now} else ${rateLimits.lastRequest} end`,
          },
        })
        .returning({ count: rateLimits.count });
      return row?.count ?? 1;
    },
  };
}
