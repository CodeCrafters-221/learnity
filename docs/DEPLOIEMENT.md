# Déploiement et environnements

> Comment préparer un poste de développement, une base de données et un déploiement Learnity.
> Complété au fil du sprint 0 (base Neon, previews Vercel).

## Poste de développement

### Node.js 24 LTS

Le projet exige Node 24 (`.nvmrc`, `"engines": { "node": ">=24 <25" }`). Avec `engine-strict=true` (`.npmrc`), pnpm refuse de tourner sur une autre version. La CI lit la même version dans `.nvmrc`.

Vérifier :

```bash
node -v            # v24.x
pnpm exec node -v  # v24.x aussi : c'est le Node qu'utilisent tsc, Vitest, Next et Playwright
```

#### Windows : installer Node 24 directement

- Installer **Node 24 LTS avec l'installeur officiel** (`.msi`) depuis <https://nodejs.org>. Il remplace l'ancienne version dans `C:\Program Files\nodejs`. Un gestionnaire de versions Windows (fnm, nvm-windows) convient aussi.
- **Ne pas utiliser `pnpm env use --global 24`.** pnpm installe Node derrière un lien que Windows ne suit pas : `node -v` affiche 24 dans Git Bash, mais les outils lancés par pnpm (tsc, Vitest, `next build`, Playwright) retombent sur le Node système. On croit tester en Node 24 alors que ce n'est pas le cas.
- Après l'installation, ouvrir un **nouveau** terminal, puis lancer les deux commandes de vérification ci-dessus.

### pnpm

```bash
corepack enable   # la version de pnpm est fixée par "packageManager" dans package.json
pnpm install
```

Sous Windows, si `corepack enable` échoue (droits administrateur, ou erreur « Cannot find matching keyid ») : `npm install -g corepack@latest`, puis `corepack enable pnpm --install-directory "%APPDATA%\npm"`.

## Base de données (Neon)

Une base PostgreSQL hébergée par Neon, découpée en **branches** : chaque branche est une copie isolée de la base, créée en quelques secondes.

| Branche Neon            | Pour qui                            | Données                                |
| ----------------------- | ----------------------------------- | -------------------------------------- |
| `production`            | le site en ligne                    | réelles ; jamais de seed de démo       |
| `dev-<prénom>`          | un membre de l'équipe, en local     | référentiel de démo (`pnpm db:seed`)   |
| `preview/<branche-git>` | une preview Vercel par pull request | créée par l'intégration Neon de Vercel |

### Créer sa branche de développement

1. Console Neon › projet Learnity › **Branches › New branch**. Nom : `dev-<prénom>` (ex. `dev-awa`). Parent : `production`.
2. Sur la branche, **Connect** : copier deux URL.
   - **pooled** (l'hôte contient `-pooler`) → `DATABASE_URL`
   - **directe** (décocher « Connection pooling ») → `DATABASE_URL_UNPOOLED`
3. À la racine du dépôt : `cp .env.example .env.local`, puis coller les deux URL. `.env.local` n'est jamais commité, et les URL ne se partagent pas dans le chat ni dans une issue.
4. Créer les tables puis le référentiel de démo :

   ```bash
   pnpm db:migrate   # applique packages/db/drizzle/*.sql (URL directe)
   pnpm db:seed      # UNCHK › IDA › S1–S6, une UE [démo] en S5 ; relançable sans doublon
   ```

Pour repartir de zéro : sur la branche, **Reset from parent**, puis relancer les deux commandes.

### Pourquoi deux URL

- L'application passe par le **pooler** (PgBouncer) : beaucoup de fonctions serverless partagent peu de connexions.
- **drizzle-kit et le seed** utilisent l'URL **directe** : une migration a besoin d'une vraie session PostgreSQL. `packages/db` refuse une URL `-pooler` pour ces scripts.
- Les noms `DATABASE_URL` / `DATABASE_URL_UNPOOLED` sont ceux de l'intégration Neon de Vercel : aucune variable à renommer sur les previews.

### Modifier le schéma

1. Modifier `packages/db/src/schema/*.ts`.
2. `pnpm db:generate` : écrit une nouvelle migration SQL dans `packages/db/drizzle/`. La relire, puis la commiter avec le schéma.
3. `pnpm db:migrate` sur sa branche `dev-<prénom>`.

Ne jamais modifier une migration déjà appliquée : en écrire une nouvelle (AGENTS.md).

### Previews Vercel (à finaliser au bloc déploiement)

- Installer l'intégration **Neon** depuis le Marketplace Vercel et la relier au projet Learnity. Elle crée une branche `preview/<branche-git>` à chaque déploiement de preview et y injecte `DATABASE_URL` et `DATABASE_URL_UNPOOLED`.
- Les migrations de la preview s'appliquent pendant le build (`pnpm db:migrate`), avant `next build`.
- La production n'est migrée qu'après le merge `develop` → `main`, jamais depuis une preview.

## Comptes de démo et tests de bout en bout

`pnpm db:seed` crée aussi deux comptes de démo sur ta branche (jamais en production) :

| Compte                   | Rôle     | Profil                |
| ------------------------ | -------- | --------------------- |
| `admin@learnity.test`    | admin    | —                     |
| `etudiant@learnity.test` | étudiant | UNCHK › IDA › L3 › S5 |

Mot de passe : `DEFAULT_DEMO_PASSWORD` dans `packages/db/src/seed-data.ts`, ou la variable `SEED_DEMO_PASSWORD` si tu la définis dans `.env.local`. Le domaine `.test` est réservé : aucun e-mail ne peut y partir.

`pnpm test:e2e` tourne contre ta branche Neon de `.env.local`. Avant les tests, Playwright :

1. rejoue le seed (comptes de démo remis à leur mot de passe d'origine) ;
2. vide les compteurs de limitation de débit (`pnpm --filter @learnity/db db:reset-rate-limits`) ;
3. démarre un serveur neuf sur le port 3100 avec `EMAIL_TRANSPORT=outbox` : les e-mails sont écrits dans `apps/web/e2e/.outbox/`, où les tests lisent les liens de vérification et de réinitialisation. Aucun e-mail n'est envoyé.

Chaque test se présente avec sa propre IP (`x-real-ip`), pour que la limitation de débit ne bloque pas un test à cause d'un autre. Sur Vercel, cet en-tête est réécrit par la plateforme : un visiteur ne peut pas s'en servir pour contourner la limite.

Les inscriptions des tests restent sur ta branche (adresses `…@learnity.test`). Pour repartir de zéro : **Reset from parent**, puis `pnpm db:migrate && pnpm db:seed`.

## Connexion Google (facultative en local)

1. Console Google Cloud › APIs et services › Identifiants › **ID client OAuth** (application Web).
2. URI de redirection autorisée : `<BETTER_AUTH_URL>/api/auth/callback/google` (ex. `http://localhost:3000/api/auth/callback/google`).
3. Copier l'ID et le secret dans `GOOGLE_CLIENT_ID` et `GOOGLE_CLIENT_SECRET` (`.env.local`). Le bouton « Continuer avec Google » n'apparaît que si les deux sont définis.
