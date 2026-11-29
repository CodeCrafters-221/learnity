import { RateLimitedError } from "./errors";
import type { RateLimitStore } from "./rate-limit.repository";

export type RateLimitRule = { max: number; windowMs: number };

// Limites des actions sensibles (NFR-04). Les appels serveur de Better Auth (auth.api) ne passent
// pas par sa propre limitation : c'est donc ici que la connexion et le mot de passe oublié sont protégés.
export const rateLimitRules = {
  signInPerIpAndEmail: { max: 5, windowMs: 60_000 },
  signInPerIp: { max: 20, windowMs: 15 * 60_000 },
  signUpPerIp: { max: 5, windowMs: 60 * 60_000 },
  passwordResetPerEmail: { max: 3, windowMs: 15 * 60_000 },
  passwordResetPerIp: { max: 10, windowMs: 60 * 60_000 },
} satisfies Record<string, RateLimitRule>;

export type RateLimiter = {
  /** Lève RateLimitedError si une des règles est dépassée. */
  consume(checks: { key: string; rule: RateLimitRule }[]): Promise<void>;
};

export function createRateLimiter(
  store: RateLimitStore,
  now: () => number = Date.now,
): RateLimiter {
  return {
    async consume(checks) {
      for (const { key, rule } of checks) {
        const count = await store.hit(`action:${key}`, rule.windowMs, now());
        if (count > rule.max) throw new RateLimitedError();
      }
    },
  };
}
