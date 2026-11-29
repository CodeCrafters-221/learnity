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
