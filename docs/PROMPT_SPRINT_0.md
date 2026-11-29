# Prompt — Démarrage du sprint 0 (Fondations)

> À coller dans Claude Code, à la racine du dépôt, une fois `AGENTS.md`, `CLAUDE.md` et `docs/` en place.
> Sprint 0 = semaines 1 et 2 de la feuille de route (`docs/PLAN_V1.md`). Exigences visées : AUTH-01 à AUTH-04, REN-01 (partie inscription), NFR-04, NFR-09.

---

Tu démarres le **sprint 0 de Learnity V1** : poser des fondations propres sur lesquelles l'équipe (4 personnes, TypeScript de base) construira pendant 15 semaines. La qualité de l'architecture compte plus que la vitesse.

## 0. Avant d'écrire du code

1. Lis entièrement `AGENTS.md`, `docs/PRD.md` (v1.4) et `docs/PLAN_V1.md`, en particulier : Stack technique, Architecture applicative, Structure du dépôt, Modèle de données, Renforcement universitaire (UNCHK), Écrans de la maquette.
2. Lis `docs/design/tokens.json`, `docs/design/README.md` (brand book) et `docs/design/bundle.css` (styles de référence des composants). Si ces fichiers sont absents, arrête-toi et demande-les.
3. Rends-moi un **plan court** (fichiers et packages créés, ordre des étapes, dépendances ajoutées avec une ligne de justification chacune) et attends mon accord avant d'installer quoi que ce soit.

## 1. Décision à trancher en premier : l'authentification

Le PRD laisse ouvert le choix **Better Auth + PostgreSQL (Drizzle)** ou **Supabase (Auth + Postgres)**. Avant de coder l'auth, présente-moi un comparatif d'une demi-page sur nos critères :

- e-mail + mot de passe, vérification e-mail, mot de passe oublié (lien 1 h), Google ;
- sessions en cookie httpOnly, rôles `student` / `admin` vérifiés côté serveur ;
- compatibilité avec Drizzle et notre règle `app → core → db` ;
- coût et hébergement (Vercel), facilité pour une équipe débutante, connexion par téléphone possible plus tard (V2).

Donne ta recommandation, puis **attends ma réponse**. Pendant ce temps, tu peux avancer sur les étapes 2, 3 et 4, qui n'en dépendent pas. Note la décision dans `docs/adr/0001-authentification.md`.

## 2. Monorepo et outillage

- pnpm + Turborepo, Node 20+, TypeScript `strict` partout. Structure exacte de `PLAN_V1.md` :
  `apps/web`, `packages/core`, `packages/db`, `packages/ui`, `packages/emails`, `packages/config`.
- `packages/config` : tsconfig de base, ESLint (avec une règle qui **interdit d'importer `packages/db` depuis `apps/web`** et React/Next depuis `packages/core`), Prettier, preset Tailwind.
- Scripts racine : `dev`, `build`, `lint`, `typecheck`, `test`, `test:e2e`, `db:generate`, `db:migrate`, `db:seed` (ceux listés dans `AGENTS.md`).
- Husky + lint-staged. Variables d'environnement validées avec Zod au démarrage (`apps/web/src/lib/env.ts`) et `.env.example` documenté ; aucun secret commité.
- GitHub Actions : typecheck, lint, tests, build à chaque pull request ; merge bloqué si rouge.

## 3. Design system dans `packages/ui`

- Tokens Learnity en variables CSS + thème Tailwind 4, **uniquement** depuis `tokens.json` : `bg` #FAF8F3, `ink` #15130F, `declic` #FF5B1F (aplat seulement), `declic-text` #C2410C, `surligneur` #FFE36E, `ink-muted` #6B655B, `line` #E4DFD4, `success` #15803D, `error` #B91C1C ; rayons 8 / 12 / 16 / 24 / pill ; grille de 4 px.
- Polices via `next/font` : Bricolage Grotesque (titres), Inter (texte), JetBrains Mono (code et chiffres).
- Composants de base (shadcn/ui thémés) : `Button` (primaire encre, `declic` avec ombre tampon, secondaire), `Input`, `Select`, `Label`, `Card`, `Badge`, `Tabs`, `Alert`.
- Composants Learnity issus de la maquette, en version statique : `CodeBlock` (fond encre, étiquette de langage, bouton « Copier »), `ExerciseBox` (énoncé, indice et correction dépliables), `CourseCover` (aplat + glyphe, jamais de photo), `PricingCard`, badge `UNCHK`.
- Logo : SVG de `docs/design/logo/` en composant `Logo` (variantes couleur et négatif).
- Une page de démonstration **dev uniquement** `/dev/ui` qui affiche tokens et composants.
- Accessibilité : contrastes AA, cibles ≥ 44 px, focus visible, pas d'orange en texte sur fond clair, pas d'emoji.

## 4. Base de données (`packages/db`)

PostgreSQL + Drizzle, migrations versionnées, conventions de `AGENTS.md` (anglais, UTC, `deletedAt`, index sur les clés étrangères).

Tables du sprint 0, **et seulement celles-ci** :

- `User` (email, name, role `student` | `admin`, goal `discover` | `career_change` | `studies` | `freelance`, level, xpTotal, deletedAt) + les tables exigées par la solution d'auth retenue ;
- référentiel académique : `University`, `Program`, `Semester` (level, number, label, `hasExam`), `AcademicUnit`, et `AcademicProfile` ;
- `AuditLog` et `EmailLog`.

Seed (`pnpm db:seed`) : un admin de démo, un étudiant de démo, et le référentiel **UNCHK › Informatique, Développement d'Applications (IDA)** avec S1 à S5 (`hasExam = true`) et S6 (`hasExam = false`, jamais proposé). Pas d'UE réelles en dur : mets 1 UE d'exemple marquée `[démo]` sur S5, l'équipe saisira la vraie liste dans l'admin. Aucune filière ni université codée en dur hors du seed.

Ne crée pas encore les tables catalogue, quiz, paiement ou XP : elles arrivent aux sprints suivants.

## 5. Authentification et compte (AUTH-01 à AUTH-04, REN-01 inscription)

Écrans conformes à la maquette (« Inscription et connexion », « Mot de passe et vérification e-mail ») :

- **Inscription** : nom, e-mail, mot de passe (8 caractères min.), « Mon objectif » (Découvrir la tech, Me reconvertir, Réussir mes études, Devenir freelance), acceptation des CGU.
  Question **« Tu es étudiant ? »** (Oui / Non). Si Oui : Université (UNCHK par défaut), Filière (IDA), Niveau (L1, L2, L3), Semestre filtré par le niveau (L1 = S1–S2, L2 = S3–S4, L3 = S5). Les listes viennent de la base ; crée l'`AcademicProfile` dans la même opération.
- **Connexion** e-mail + mot de passe et Google ; **mot de passe oublié** (lien valable 1 h, même message que le compte existe ou non) ; **vérification e-mail** par lien.
- E-mails via `packages/emails` (React Email) : bienvenue + vérification, réinitialisation. En dev, transport console ou boîte de test, jamais d'envoi réel.
- Rate limit sur connexion et mot de passe oublié. Garde de rôle dans le layout `admin/` **et** dans chaque Server Action admin.
- Critères AUTH-01 : e-mail déjà utilisé → erreur claire ; mot de passe haché ; e-mail de vérification envoyé ; arrivée sur `/tableau-de-bord`.
- Respect strict de la règle d'écriture : Server Action → Zod → session/rôle → service `core` (`packages/core/src/accounts` ou équivalent, et `packages/core/src/academic` pour le profil).

## 6. Coquille de l'application

- Layout public avec la navigation de la maquette : **Formations · Renforcement (badge UNCHK) · Blog · Premium**, Connexion / S'inscrire ; pied de page.
- Layout apprenant avec barre latérale (desktop) et barre du bas mobile : **Accueil · Formations · Renforcement · Mes cours · Profil**.
- Pages placeholder propres (titre + « Bientôt ») pour `/`, `/formations`, `/renforcement`, `/premium`, `/blog`, `/tableau-de-bord`, `/admin` ; elles seront remplies aux sprints suivants. Tout fonctionne à 390 px.
- Textes de l'interface dans des fichiers de messages, en français, tutoiement.

## 7. Tests et déploiement

- Vitest : services `core` de création de compte et de profil académique (dont : semestre incohérent avec le niveau refusé, S6 refusé), garde de rôle admin.
- Playwright : inscription d'un étudiant UNCHK (L3 · S5) jusqu'au tableau de bord ; connexion ; mot de passe oublié.
- Déploiement preview sur Vercel avec une base de preview ; documente les étapes dans `docs/DEPLOIEMENT.md`.

## Hors périmètre du sprint 0

Catalogue, lecteur de leçon, quiz, `getAccess`, offres et paiement (`Plan`, `Entitlement`, `PaymentProvider`), XP, renforcement au-delà du profil académique, blog. Ne les commence pas ; si une décision du sprint 0 les impacte, note-la dans le récapitulatif.

## Définition de « terminé »

- `pnpm typecheck && pnpm lint && pnpm test` passent, CI verte, `pnpm test:e2e` passe en local.
- Une PR par bloc (outillage, ui, db, auth, coquille), petite, avec l'ID d'exigence dans le titre (ex. `feat(auth): signup with academic profile (AUTH-01, REN-01)`).
- Écrans conformes à la maquette en desktop et à 390 px ; tout écart noté dans la PR.
- À la fin, un récapitulatif dans `docs/SPRINT_0.md` : ce qui est fait, décisions prises (dont l'ADR auth), écarts avec le plan, points à trancher pour le sprint 1.

Commence par l'étape 0 : lis les documents et rends-moi ton plan.
