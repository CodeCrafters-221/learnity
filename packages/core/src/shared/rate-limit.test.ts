import { describe, expect, it } from "vitest";

import { RateLimitedError } from "./errors";
import { createRateLimiter } from "./rate-limit";
import type { RateLimitStore } from "./rate-limit.repository";

// Même logique que la requête SQL : remise à zéro quand la fenêtre est passée.
function memoryStore(): RateLimitStore {
  const rows = new Map<string, { count: number; lastRequest: number }>();
  return {
    async hit(key, windowMs, now) {
      const row = rows.get(key);
      const next =
        !row || row.lastRequest < now - windowMs
          ? { count: 1, lastRequest: now }
          : { count: row.count + 1, lastRequest: row.lastRequest };
      rows.set(key, next);
      return next.count;
    },
  };
}

describe("NFR-04 rate limiter", () => {
  const rule = { max: 3, windowMs: 60_000 };

  it("lets requests through up to the limit, then refuses", async () => {
    let now = 0;
    const limiter = createRateLimiter(memoryStore(), () => now);
    for (let i = 0; i < 3; i++) await limiter.consume([{ key: "sign-in:1.2.3.4", rule }]);
    await expect(limiter.consume([{ key: "sign-in:1.2.3.4", rule }])).rejects.toBeInstanceOf(
      RateLimitedError,
    );
    now = 61_000;
    await expect(limiter.consume([{ key: "sign-in:1.2.3.4", rule }])).resolves.toBeUndefined();
  });

  it("counts each key separately", async () => {
    const limiter = createRateLimiter(memoryStore(), () => 0);
    for (let i = 0; i < 3; i++) await limiter.consume([{ key: "a", rule }]);
    await expect(limiter.consume([{ key: "b", rule }])).resolves.toBeUndefined();
  });
});
