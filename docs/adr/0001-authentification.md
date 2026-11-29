# ADR 0001 — Authentification : Better Auth + Drizzle sur Neon

- **Statut** : accepté
- **Date** : 29 novembre 2026
- **Décideurs** : équipe Learnity (sprint 0)
- **Exigences** : AUTH-01 à AUTH-04, REN-01 (inscription), ADM-01, NFR-04 ; AUTH-08 (téléphone, V2)

## Contexte

Le PRD (v1.4, § 9) et le PLAN_V1 laissaient ouvert le choix entre **Better Auth + PostgreSQL (Drizzle)** et **Supabase (Auth + Postgres)**. Il fallait trancher avant de coder l'authentification du sprint 0.

Nos critères :

- e-mail + mot de passe, vérification de l'e-mail, mot de passe oublié avec un lien valable 1 h, connexion Google ;
- sessions en cookie httpOnly, rôles `student` / `admin` vérifiés côté serveur (layout `admin/` et chaque Server Action) ;
- compatibilité avec Drizzle et avec la règle `app → core → db` d'`AGENTS.md` ;
- coût et hébergement (Vercel), prise en main par une équipe de 4 qui maîtrise les bases de TypeScript, connexion par téléphone possible en V2.

## Options comparées

| Critère                                                | Better Auth + Drizzle                                                                                                                                                                           | Supabase Auth                                                                                                                                                     |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E-mail/mot de passe, vérification, reset (1 h), Google | Natifs. Durée du lien de réinitialisation réglable (`resetPasswordTokenExpiresIn`, 1 h par défaut). Les e-mails partent par nos fonctions, donc par nos modèles React Email (`packages/emails`) | Natifs. Les modèles d'e-mails se gèrent dans le dashboard Supabase ; garder React Email demande un « Send Email Hook »                                            |
| Sessions et rôles                                      | Session opaque stockée en base, cookie httpOnly. Le `role` est une colonne de **notre** table `user` (champ additionnel), lue côté serveur                                                      | Session JWT. Avec `@supabase/ssr`, les cookies de session doivent rester lisibles par le client navigateur. Rôle dans `app_metadata` (JWT) ou dans une table liée |
| Drizzle et `app → core → db`                           | Adaptateur Drizzle : les tables d'auth font partie de notre schéma et de nos migrations versionnées. Une seule table `user`                                                                     | Deux sources de vérité : `auth.users`, géré par Supabase, et notre `public.user`, synchronisés par trigger. Drizzle ne gère pas le schéma `auth`                  |
| Coût et hébergement                                    | Bibliothèque libre et gratuite. Fonctionne sur n'importe quel Postgres : Neon, avec une branche de base par développeur et par preview Vercel                                                   | Offre gratuite mise en pause après une semaine d'inactivité ; offre Pro à 25 $/mois ; branches de preview facturées en plus                                       |
| Équipe débutante                                       | Une seule API typée, toute la configuration est dans le code, relue en PR et testable                                                                                                           | Dashboard simple, mais un modèle mental en plus (RLS, JWT, deux schémas) et une configuration en partie hors du dépôt                                             |
| Téléphone (V2, AUTH-08)                                | Plugin `phoneNumber` (OTP), avec le fournisseur SMS de notre choix                                                                                                                              | OTP natif via Twilio, MessageBird ou Vonage                                                                                                                       |
| Limitation de débit                                    | Intégrée, règles par route, stockage en base (pas de Redis)                                                                                                                                     | Intégrée côté Supabase, réglable dans le dashboard                                                                                                                |

## Décision

**Better Auth, avec l'adaptateur Drizzle, sur PostgreSQL hébergé par Neon.**

- Le rôle (`student` | `admin`) reste une colonne de notre table `user`. Il est vérifié côté serveur, dans le layout `admin/` et dans chaque Server Action d'administration. Pas de plugin `admin` de Better Auth en V1.
- Hachage des mots de passe : **scrypt**, l'algorithme par défaut de Better Auth.
- Lien de réinitialisation : 1 h. La réponse est identique, que le compte existe ou non (AUTH-04).
- Limitation de débit de Better Auth activée, avec stockage en base, sur la connexion et le mot de passe oublié.

## Conséquences

**Où vit le code** (règles 1 à 4 d'`AGENTS.md`) :

- Les tables d'auth (`user` étendue, `session`, `account`, `verification`, `rate_limit`) sont déclarées dans `packages/db` et suivent nos migrations Drizzle.
- L'instance Better Auth est créée dans `packages/core/src/accounts`. Côté base, elle ne passe que par le `repository`/adaptateur de ce module. Elle n'importe ni React ni Next.js.
- `apps/web` ne fait que monter le handler HTTP (`/api/auth/[...all]`) et ajouter le plugin de cookies Next.js. Les Server Actions valident avec Zod, vérifient la session et appellent les services de `core`.
- L'envoi des e-mails (vérification, réinitialisation) est injecté depuis `apps/web` dans `core` : `core` ne connaît qu'une interface d'envoi et n'importe pas `packages/emails` (React).

**Positives** : une seule base et une seule table `user` ; tout est versionné et relu en PR ; pas de verrouillage chez un fournisseur ; e-mails cohérents avec la charte ; branches Neon par développeur et par preview.

**À surveiller** :

- La conformité de l'authentification repose sur notre code et sur nos mises à jour de dépendance : à suivre lors des mises à jour de Better Auth.
- Pas de dashboard d'administration des comptes : l'écran Admin › Apprenants (ADM-09) le remplacera.
- Neon : créer une branche par membre de l'équipe et par preview Vercel, ce qui sera documenté dans `docs/DEPLOIEMENT.md`.

## Alternatives écartées

- **Supabase Auth** : solide et rapide à démarrer, mais deux sources de vérité pour l'utilisateur, une session JWT moins adaptée à nos cookies httpOnly, et des e-mails hors de notre design system. Rien ne bloque une migration plus tard, puisque la base reste un Postgres standard.
- **Auth maison** : trop de surface de sécurité pour une équipe de 4.
