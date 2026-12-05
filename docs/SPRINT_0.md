# Sprint 0 — Fondations : récapitulatif

> Semaines 1 et 2 de la feuille de route (`docs/PLAN_V1.md`). Exigences visées : AUTH-01 à AUTH-04, REN-01 (inscription), ADM-01, NFR-04, NFR-09.
> Rédigé le 30 novembre 2026, à la fin du sprint.

## En bref

La base technique de Learnity V1 est en place et testée :

- monorepo pnpm + Turborepo, Node 24 ;
- design system aux couleurs de la charte ;
- schéma PostgreSQL (Neon) avec le référentiel UNCHK ;
- coquille de l'application (navigation publique et espace apprenant) ;
- authentification complète, avec le profil académique à l'inscription.

Tout passe par des pull requests vers `develop`, avec une CI obligatoire.

**Pas encore fait : le premier déploiement preview sur Vercel.** Le code et la procédure sont prêts (voir plus bas et `docs/DEPLOIEMENT.md`), mais la création du projet Vercel et l'intégration Neon se font depuis le compte du propriétaire.

## Ce qui est fait

| Bloc                | PR       | Contenu                                                                                                                                                                                                  |
| ------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0. Docs             | #1       | Docs de référence du kit (`AGENTS.md`, `CLAUDE.md`, `docs/`), PDF de la maquette retiré du dépôt, README de projet                                                                                       |
| 1. Outillage        | #2, #3   | Monorepo, tsconfig strict, ESLint avec frontières d'architecture testées, Prettier, Husky + lint-staged, variables d'environnement validées par Zod au démarrage, CI GitHub Actions, Node 24 + ESLint 10 |
| Flux Git            | #4       | `develop` = intégration, `main` = version stable ; une branche par tâche, PR vers `develop`                                                                                                              |
| Décision auth       | #5       | `docs/adr/0001-authentification.md` : Better Auth + Drizzle sur Neon                                                                                                                                     |
| 2. Design system    | #6       | Tokens générés depuis `tokens.json` (palette Tailwind par défaut désactivée), polices `next/font`, composants de base et composants Learnity, logo, page `/dev/ui`                                       |
| 3. Base de données  | #7       | Schéma Drizzle (auth, référentiel académique, journaux), première migration, seed UNCHK › IDA › S1–S6 avec une UE `[démo]`                                                                               |
| 6. Coquille         | #8       | En-tête et pied de page de la maquette, menu mobile, barre latérale et barre du bas de l'espace apprenant, pages « Bientôt », 404                                                                        |
| 5. Authentification | #9       | Inscription avec profil académique, vérification de l'e-mail, connexion (et Google si configuré), mot de passe oublié (1 h), garde admin, e-mails React Email, comptes de démo                           |
| 7. Déploiement      | cette PR | Build Vercel (migrations, seed des previews, URL des previews), procédure dans `docs/DEPLOIEMENT.md`, ce récapitulatif                                                                                   |

### Définition de « terminé »

- [x] `pnpm typecheck`, `pnpm lint` et `pnpm test` passent ; la CI est obligatoire et verte sur chaque PR.
- [x] `pnpm test:e2e` passe en local : 83 tests, en desktop et à 390 px, contre une branche Neon de dev, sur trois exécutions de suite. Ils couvrent l'inscription d'un étudiant UNCHK L3 · S5 jusqu'au tableau de bord, la connexion et le mot de passe oublié, avec les vrais liens des e-mails.
- [x] Une PR par bloc, avec les ID d'exigence dans le titre.
- [x] Écrans relus en desktop et à 390 px. Les écarts sont notés dans chaque PR et repris plus bas.
- [ ] **Preview Vercel avec sa base** : procédure prête, mise en place à faire par le propriétaire du compte Vercel.

## Décisions prises pendant le sprint

| Sujet               | Décision                                                                                                                                                                                             | Où c'est noté                         |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| Authentification    | Better Auth + adaptateur Drizzle, base Neon. Rôle dans notre table `users`, vérifié côté serveur. scrypt                                                                                             | ADR 0001, `AGENTS.md`                 |
| Node                | 24 LTS (`24.x`), imposé par `engine-strict`. Sous Windows : installeur officiel, pas `pnpm env use`                                                                                                  | `AGENTS.md`, `docs/DEPLOIEMENT.md`    |
| Flux Git            | `develop` pour l'intégration, `main` pour les versions ; pas de PR empilée                                                                                                                           | `AGENTS.md`, README                   |
| Bouton `declic`     | Actions d'apprentissage + bouton de l'offre mise en avant sur fond encre (une par grille de tarifs)                                                                                                  | `AGENTS.md`                           |
| Listes déroulantes  | `<select>` natif stylé pour les listes simples ; Radix seulement pour la recherche ou des options riches. Radix ne sert aujourd'hui qu'aux `Tabs`                                                    | `AGENTS.md`                           |
| Base                | Neon : une branche `dev-<prénom>` par membre, une branche par preview. Deux URL : pooled pour l'app, directe pour les migrations et le seed                                                          | `docs/DEPLOIEMENT.md`                 |
| Tables              | Noms au pluriel (`users`…), car `user` est un mot réservé de PostgreSQL ; colonnes en `snake_case`                                                                                                   | schéma `packages/db`                  |
| Limitation de débit | Dans nos Server Actions, stockée en base. Routes HTTP de Better Auth pour l'inscription, la connexion et la réinitialisation fermées : la limitation de Better Auth ne couvre pas les appels serveur | PR #9, `core/shared/rate-limit.ts`    |
| E-mails             | `console` en local et en preview, `outbox` pour les tests e2e, `resend` en production (imposé par la validation des variables)                                                                       | `.env.example`, `docs/DEPLOIEMENT.md` |

## Écarts avec le plan et la maquette

1. **Node 24 et ESLint 10**, au lieu de « Node 20+ ».
2. **Tailwind 4** : le « preset » de `packages/config` est un `theme.css` dans `packages/ui`.
3. **Thème sombre** : tokens générés, sans bascule ni interface en V1.
4. **Valeurs alignées sur les tokens** plutôt que sur la maquette (rayons, tailles du code, badge UNCHK), et bouton « Copier » à 44 px pour respecter la règle des cibles tactiles.
5. **Coloration du code** (Shiki) reportée au lecteur de leçon : `CodeBlock` affiche le code sans couleur pour l'instant.
6. **Barre latérale de l'espace apprenant** : 5 entrées (Mes quiz, Classement et Abonnement viendront avec leurs pages).
7. **Inscription et connexion** sont deux URL reliées par les onglets de la maquette. Après la réinitialisation du mot de passe, on revient à la connexion avec un message, au lieu d'être connecté directement.
8. **Niveau et semestre** sont vides au départ (la maquette montre L3 · S5 présélectionnés).
9. **Pages provisoires en plus du brief** (connexion, inscription, pages légales, Mes cours, Profil, Mon semestre), pour qu'aucun lien de la navigation ne mène à une 404.
10. **Comptes de démo** arrivés avec le bloc auth (leur mot de passe est haché par Better Auth), et non avec le bloc base de données.

## Incidents et corrections

- La PR #2 a été mergée dans sa base `chore/docs-setup` au lieu de `main`, parce qu'elle était empilée sur #1. La PR #3 l'a rapportée sur `main`. Depuis : flux `develop` et pas de PR empilée.
- Vérification sous Node 24 : le Node installé par `pnpm env use` est derrière un lien que Windows ne suit pas. Une partie des outils a donc tourné sous Node 22 lors de la vérification de la PR #3 (la CI, elle, était bien en Node 24). Depuis, c'est noté dans `docs/DEPLOIEMENT.md`, et les vérifications locales utilisent le vrai chemin.

## À trancher ou à faire au sprint 1

**Pour le propriétaire du dépôt et des comptes**

1. **Vercel** : créer le projet, relier l'intégration Neon et définir les variables (procédure dans `docs/DEPLOIEMENT.md`), puis vérifier la première preview.
2. **GitHub** (la branche par défaut est déjà `develop`) :
   - règles de protection de `main` et `develop` (PR obligatoire, 1 relecture, contrôle `typecheck · lint · test · build`). Un ruleset « main » existe déjà, mais il est désactivé, ne vise aucune branche et ne contient que l'interdiction de supprimer et de forcer : il faut l'activer et le compléter ;
   - suppression automatique des branches mergées ;
   - supprimer les anciennes branches déjà mergées.
3. **Resend** : domaine d'envoi vérifié et `EMAIL_FROM` de production.
4. **Google OAuth** : identifiants pour la connexion Google (procédure dans `docs/DEPLOIEMENT.md`).

**Technique** 5. **Tests e2e et d'intégration en CI** : une branche Neon éphémère par exécution (clé API Neon dans les secrets GitHub). Aujourd'hui, les e2e ne tournent qu'en local. 6. **En-tête public pour un visiteur connecté** : il affiche encore Connexion / S'inscrire. Lire la session dans l'en-tête rend les pages publiques dynamiques ; à décider avec l'objectif de performance (NFR-01). 7. **Retour à la page demandée** après connexion depuis l'espace apprenant : aujourd'hui on revient au tableau de bord. Possible avec le `proxy` de Next.js. 8. **`eslint-plugin-jsx-a11y`** dès qu'il prend en charge ESLint 10. En attendant, axe-core vérifie l'accessibilité dans les e2e. 9. **Gabarit des modules `core`** : `events.ts` n'existe pas encore, car aucun événement n'est émis au sprint 0. À créer avec le premier événement (`lesson.completed`, sprint 2).

**Effets sur les sprints suivants**

- **Paiement (sprint 5)** : AUTH-02 autorise les aperçus avant la vérification de l'e-mail, mais le paiement doit l'exiger. `SessionUser.emailVerified` est disponible côté serveur.
- **Catalogue et admin (sprint 1)** : chaque Server Action d'administration doit appeler `requireAdmin()` (`apps/web/src/lib/session.ts`), et écrire dans `audit_logs` pour les actions sensibles.
- **Renforcement (sprint 4)** : le référentiel et `academic_profiles` existent. `core/academic` fournit déjà les sélecteurs filtrés (S6 jamais proposé) et la validation, réutilisables pour le profil (REN-01) et « Mon semestre » (REN-03).
- **XP (sprint 3)** : la colonne `users.xpTotal` existe ; la table `XpEvent` reste à créer.
