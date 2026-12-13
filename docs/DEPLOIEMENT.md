# Déploiement et environnements

> Comment préparer un poste de développement, une base de données et un déploiement Learnity.
> Complété au fil du sprint 0 (base Neon, previews Vercel).

## Poste de développement

### Node.js 24 LTS

Le projet exige Node 24 (`.nvmrc`, et `"engines": { "node": "24.x" }` dans `package.json` et `apps/web/package.json`, que Vercel lit pour choisir sa version de Node). Avec `engine-strict=true` (`.npmrc`), pnpm refuse de tourner sur une autre version. La CI lit la même version dans `.nvmrc`.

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

## Déploiement sur Vercel

Une URL de preview par pull request, avec sa propre base ; la production suit `main`.

| Branche Git                      | Déploiement Vercel                              | Base Neon                                             |
| -------------------------------- | ----------------------------------------------- | ----------------------------------------------------- |
| `main`                           | Production                                      | `production`                                          |
| `develop` et toute branche de PR | Preview (`learnity-git-<branche>-….vercel.app`) | `preview/<branche-git>`, créée par l'intégration Neon |

### Mise en place (une seule fois, par le propriétaire du compte Vercel)

1. **Créer le projet** : Vercel › Add New › Project › importer `CodeCrafters-221/learnity`.
   - **Root Directory** : `apps/web` (Vercel détecte le monorepo pnpm et installe depuis la racine).
   - Framework : Next.js. La commande de build vient de `apps/web/vercel.json`, ne pas la remplacer dans l'interface.
   - **Node.js Version** : 24.x (Settings › General), comme `.nvmrc`. Sans ce réglage, un nouveau projet Vercel prend la dernière version (Node 26) et `pnpm install` échoue avec `ERR_PNPM_UNSUPPORTED_ENGINE`.
   - Variable `ENABLE_EXPERIMENTAL_COREPACK=1` (tous les environnements) : Vercel utilise alors la version de pnpm fixée par `packageManager`.
2. **Branche de production** : Settings › Git › Production Branch = `main`.
3. **Relier Neon** : Vercel › Integrations › Marketplace › **Neon**, installer, choisir le projet Neon Learnity et le projet Vercel.
   - Activer **« Create a branch for each preview deployment »**. Neon crée `preview/<branche-git>` (copie de `production`) et injecte `DATABASE_URL` (pooled) et `DATABASE_URL_UNPOOLED` (directe) dans la preview.
   - La production reçoit les URL de la branche `production`.
   - Option conseillée : suppression automatique des branches de preview quand la branche Git est supprimée.
4. **Variables d'environnement** (Settings › Environment Variables) :

   | Variable                                   | Preview                                                        | Production                                  |
   | ------------------------------------------ | -------------------------------------------------------------- | ------------------------------------------- |
   | `BETTER_AUTH_SECRET`                       | une valeur (32+ caractères, `openssl rand -base64 32`)         | **une autre** valeur                        |
   | `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL`   | ne pas définir : l'URL de la branche est prise automatiquement | `https://<domaine de production>`           |
   | `EMAIL_TRANSPORT`                          | `console` (e-mails dans les logs Vercel)                       | `resend`                                    |
   | `RESEND_API_KEY`, `EMAIL_FROM`             | —                                                              | clé Resend et expéditeur du domaine vérifié |
   | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | facultatif                                                     | si la connexion Google est ouverte          |
   | `STORAGE_DRIVER` et `R2_*`                 | `r2` avec un bucket de test (voir « Fichiers » ci-dessous)     | `r2` avec le bucket de production           |

   Ne jamais copier une valeur de production dans la preview (AGENTS.md).

5. **Protection des previews** : laisser **Deployment Protection › Vercel Authentication** activée. Les previews contiennent les comptes de démo du seed, dont le mot de passe est dans le dépôt.

### Fichiers et vidéos (ADM-05)

Les fichiers (PDF, code source, vidéos du faux hébergeur) passent par `StorageProvider` :

- **En local et en e2e** : `STORAGE_DRIVER=local`. Les fichiers vont dans `apps/web/.storage` (e2e : `apps/web/e2e/.storage`), jamais commités, et la route `/api/stockage` sert les URL signées.
- **Sur Vercel** : `STORAGE_DRIVER=r2`. Le disque d'une fonction Vercel est en lecture seule et n'est pas partagé d'une instance à l'autre : le mode `local` n'y fonctionne pas.

Mise en place de R2 (une fois, par le propriétaire du compte Cloudflare) :

1. Cloudflare › R2 › créer deux buckets privés : `learnity-preview` et `learnity-production`.
2. R2 › Manage API tokens › un jeton « Object Read & Write » par bucket. Renseigner `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` et `R2_BUCKET` dans Vercel, preview et production séparément.
3. Bucket › Settings › CORS : le navigateur envoie les fichiers directement au bucket.

   ```json
   [
     {
       "AllowedOrigins": ["https://<domaine de production>", "https://*.vercel.app"],
       "AllowedMethods": ["PUT", "GET"],
       "AllowedHeaders": ["content-type"],
       "MaxAgeSeconds": 3600
     }
   ]
   ```

   Pour le bucket de production, ne garder que le domaine de production.

L'hébergeur vidéo reste `VIDEO_PROVIDER=fake` (vidéo stockée telle quelle, durée lue dans le MP4) tant que Bunny Stream ou Mux n'est pas choisi.

### Ce que fait chaque build (`apps/web/scripts/vercel-build.mjs`)

1. `pnpm --filter @learnity/db db:migrate` : applique les migrations sur la base de l'environnement (branche de preview, ou production).
2. **Preview seulement** : `pnpm --filter @learnity/db db:seed` (référentiel UNCHK et comptes de démo). Le seed refuse de tourner en production.
3. `next build` via Turborepo.

Une étape en échec arrête le déploiement, et la version précédente reste en ligne. La production n'est migrée que par un déploiement de `main`, donc après une PR `develop` → `main`.

### Vérifier une preview

1. Ouvrir la PR sur GitHub : le bot Vercel commente l'URL de la preview.
2. Se connecter avec `etudiant@learnity.test` : le tableau de bord affiche « UNCHK · L3 · Semestre 5 ».
3. Les e-mails (vérification, mot de passe) n'apparaissent que dans les logs du déploiement (Vercel › Deployment › Logs), avec le lien.
4. **Après le merge**, ouvrir la preview de `develop`, pas celle de la branche de tâche.
   - Au merge, GitHub supprime la branche, puis Neon supprime sa base `preview/<branche-git>`.
   - L'ancienne preview n'a donc plus de base. Elle affiche « This page couldn't load » (erreur 500). Les logs du déploiement montrent `password authentication failed for user 'neondb_owner'`.
   - C'est attendu : rien à corriger dans le code.
   - La preview de `develop` a sa propre base, migrée et seedée à chaque build.
   - Pour lire les logs depuis un terminal : `vercel logs --scope codecrafters-221s-projects --project learnity --query 'level:error'`. Le plan Hobby ne garde qu'environ 30 minutes de logs.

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
