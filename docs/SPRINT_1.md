# Sprint 1 — Catalogue et admin cours : récapitulatif

> Semaines 3 et 4 de la feuille de route (`docs/PLAN_V1.md`). Plan du sprint : `docs/PLAN_SPRINT_1.md`. Exigences visées : CAT-01 à CAT-05, ADM-03 à ADM-06, ADM-08 (ADM-01 et ADM-12 réutilisés).
> Rédigé le 13 décembre 2026, à la fin du sprint.

## En bref

L'équipe peut maintenant créer un cours de bout en bout dans l'admin et le publier. Un visiteur le trouve ensuite dans le catalogue public et en lit la fiche :

- référentiel des catégories (domaine › technologie) et des tags ;
- CRUD des cours avec liste de vérification avant publication, et suppression logique ;
- éditeur de structure (chapitres, leçons, visibilité, XP) avec enregistrement automatique ;
- vidéos et ressources par URL signée, derrière `VideoProvider` et `StorageProvider` (des fakes en local) ;
- résumé texte des leçons avec Tiptap, en JSON validé par Zod côté serveur ;
- catalogue `/cours` avec filtres dans l'URL, pages domaine et technologie, recherche plein texte en français, cartes « Bientôt » ;
- fiche cours `/cours/[slug]` avec données structurées `Course`.

## Ce qui est fait

| Bloc                          | PR       | Contenu                                                                                                                                                                   |
| ----------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Schéma du catalogue        | #12      | Tables du catalogue, migration, seed de démo, module `core/catalog`                                                                                                       |
| 2. Catégories (ADM-08)        | #13      | `/admin/categories` : arbre domaine › technologie, teinte et glyphe, tags ; `requireAdmin()` et `audit_logs`                                                              |
| 3. Cours (ADM-03)             | #14      | Liste et fiche admin d'un cours, publication avec liste de vérification calculée par `core`, suppression logique                                                          |
| 4. Structure (ADM-04)         | #15      | Éditeur plein écran de la maquette : chapitres et leçons glissés-déposés (souris, toucher, clavier), visibilité, XP, enregistrement automatique                           |
| 5. Médias (ADM-05)            | #16      | Upload direct par URL signée, statut d'encodage, supports PDF et code source                                                                                              |
| 6. Éditeur de leçon (ADM-06)  | #17      | Tiptap : gras, italique, titre H2, code avec langage, encadré « À retenir », surligneur, images avec texte alternatif obligatoire                                         |
| 7. Catalogue (CAT-02, 03, 05) | #18      | `/cours` filtré par l'URL, `/cours/[domaine]` et `/cours/[domaine]/[technologie]`, recherche PostgreSQL en français, `/formations` → `/cours` (308), annonces « Bientôt » |
| 8. Fiche cours (CAT-04)       | cette PR | `/cours/[slug]` : prérequis, objectifs, programme en accordéon avec badges, avis, carte d'accès, JSON-LD `Course`, métadonnées SEO, ce récapitulatif                      |

### Définition de « terminé »

- [x] `pnpm typecheck`, `pnpm lint` et `pnpm test` passent ; la CI est verte sur chaque PR.
- [x] Tests `core` nommés avec l'ID d'exigence ; e2e Playwright en desktop et à 390 px, avec axe-core, sur chaque écran.
- [x] Une PR par bloc vers `develop`, sans PR empilée.
- [x] Écrans comparés à la maquette ; les écarts sont notés dans chaque PR et repris plus bas.

## Décisions prises pendant le sprint

| Sujet                    | Décision                                                                                                                                            | Où c'est noté                   |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| Fournisseurs             | `VideoProvider` et `StorageProvider` dans `core`, avec des fakes en local et en preview                                                             | `PLAN_SPRINT_1.md`, `AGENTS.md` |
| URL                      | `/cours` canonique ; un slug est unique entre catégories et cours                                                                                   | `AGENTS.md`, PRD CAT-05         |
| Éditeur de leçon (12/12) | Pas d'encadrés Astuce / Attention : un seul encadré « À retenir », comme la maquette. Images avec texte alternatif obligatoire                      | `PLAN_SPRINT_1.md`              |
| Catalogue (13/12)        | Filtre « Nouveautés » = publiés depuis 30 jours. Un brouillon peut être annoncé « Bientôt » : carte non cliquable, pas de fiche                     | PRD CAT-02                      |
| Fiche cours (13/12)      | « Passer Premium » garde le bouton orange `declic` de la maquette (exception ajoutée à la charte). Pas de prix Premium tant que `Plan` n'existe pas | `AGENTS.md`                     |
| Banque de questions      | ADM-07 passe au sprint 3, avec le moteur de quiz                                                                                                    | `PLAN_SPRINT_1.md`              |

## Écarts avec le plan et la maquette

1. **Prix Premium absent** de la carte d'accès et du catalogue : il sera lu dans la table `Plan` (sprint 5). Le prix d'achat à vie, lui, vient déjà du cours.
2. **Leçons non cliquables** sur la fiche : les liens arrivent avec le lecteur et `getAccess` (sprint 2), comme prévu dans le plan.
3. **Boutons d'accès** : « Passer Premium » et « Acheter à vie » mènent à `/premium`, « Commencer les leçons gratuites » à `/inscription`, en attendant le paiement (sprint 5) et le lecteur.
4. **Quiz** : ni le nombre de quiz (bandeau, programme) ni les lignes « Quiz du chapitre » ne s'affichent, faute de tables quiz (sprint 3).
5. **Avis** : bloc « Pas encore d'avis » (avis au sprint 6).
6. **Visuel de la carte d'accès** : la couverture du cours (aplat et glyphe), sans lien « vidéo d'aperçu » tant que le lecteur n'existe pas.
7. **Prérequis** en liste (ils sont saisis ligne à ligne dans l'admin) plutôt qu'en paragraphe avec lien.
8. **Éditeur de structure** : glisser-déposer avec `@dnd-kit`, au lieu des boutons « Monter / Descendre » du plan de départ, pour suivre la maquette.

## À faire ou à trancher au sprint 2

1. **Lecteur et accès** : `getAccess()` dans `core/learning`, `Entitlement`, puis les liens du programme (leçon 1, aperçus 2–3 avec un compte).
2. **Coloration du code** (Shiki) dans le lecteur de leçon texte.
3. **Cache** : `unstable_cache` est déprécié dans Next.js 16 ; passer à `"use cache"` avec `cacheTag` quand le catalogue sera revu.
4. **Base des previews Vercel** : vérifier que les migrations 0003 et suivantes y sont appliquées.
5. **Accès admin après connexion** : redirection vers `/admin` ou lien dans l'en-tête, encore à décider.
6. **Données de dev** : catégories et brouillons « E2E … » laissés par les tests dans la base de dev ; prévoir un nettoyage ou une branche Neon dédiée aux e2e (déjà noté au sprint 0).
