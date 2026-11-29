# Learnity

Plateforme francophone de formation à la tech (développement web et mobile, puis IA, web design, e-commerce), pour le Sénégal puis l'Afrique francophone.
Deux univers sur un seul moteur de cours : les **Formations**, ouvertes à tous, et le **Renforcement**, qui accompagne les étudiants de l'UNCHK UE par UE.
Monolithe modulaire Next.js 16 + TypeScript dans un monorepo pnpm + Turborepo.

## Prérequis

- Node.js 24 LTS (voir `.nvmrc`, imposé par `engines`) : https://nodejs.org ou un gestionnaire de versions (fnm, nvm-windows)
- pnpm, activé par Corepack : `corepack enable` (la version est fixée par `packageManager` dans `package.json`)
- Une branche de base Neon personnelle (voir `docs/DEPLOIEMENT.md`), puis `cp .env.example .env.local` (à la racine) et compléter

## Commandes

```bash
pnpm install          # dépendances
pnpm dev              # app web en local
pnpm build            # build de tout le monorepo
pnpm lint             # ESLint
pnpm typecheck        # tsc --noEmit sur tous les packages
pnpm test             # Vitest
pnpm test:e2e         # Playwright
pnpm db:generate      # migrations Drizzle depuis le schéma
pnpm db:migrate       # appliquer les migrations
pnpm db:seed          # données de démo
```

Une branche par tâche, créée depuis `develop`, et une pull request vers `develop` (jamais vers `main`, réservée aux versions stables). Avant de l'ouvrir : `pnpm typecheck && pnpm lint && pnpm test`.

## Documentation

- [`AGENTS.md`](AGENTS.md) : règles du projet (architecture, métier, design, Git), à lire avant toute tâche
- [`docs/PRD.md`](docs/PRD.md) : exigences produit avec leurs identifiants (`AUTH-01`, `PAY-04`…)
- [`docs/PLAN_V1.md`](docs/PLAN_V1.md) : architecture, modèle de données, paiements, feuille de route
- [`docs/design/`](docs/design/) : tokens, charte (brand book), styles de référence et logos
