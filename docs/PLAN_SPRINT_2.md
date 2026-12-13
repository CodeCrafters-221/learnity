# Sprint 2 — Apprentissage : plan

> Semaines 5 et 6 de la feuille de route (`docs/PLAN_V1.md`). Exigences visées : LRN-01 à LRN-06, STU-01, STU-02, STU-09 (nouvelle). Reprend les points ouverts de `docs/SPRINT_1.md`.
> Rédigé le 13 décembre 2026, au démarrage du sprint.

## Décisions de départ (13/12/2026)

| Sujet                          | Décision                                                                                                                                                                                                                                                                        |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Progression (PRD 4.1)          | Comptée **seulement avec un droit payant** sur le cours (Premium ou achat). Un compte gratuit lit ses aperçus sans rien enregistrer : ni position vidéo, ni « terminée », ni inscription au cours. Le bouton « Marquer comme terminée » ne s'affiche pas sans droit payant.     |
| Blocs des sprints suivants     | Masqués jusqu'à leur sprint, rien de factice : XP (sprint 3), Quiz réussis et Classement (sprint 3), bandeau abonnement (sprint 5), Mon semestre (sprint 4), onglet Questions (sprint 6), onglets « Achetés à vie » (sprint 5) et « Favoris » (sprint 6), exercices (sprint 3). |
| Série (STU-09, ajoutée au PRD) | Nombre de jours consécutifs, en heure de Dakar, avec au moins une leçon terminée ; la série reste valable tant que la veille compte. Calculée côté serveur depuis `lesson_progress.completedAt`.                                                                                |
| Admin après connexion          | Un compte `admin` est redirigé vers `/admin` après connexion (point 5 de `SPRINT_1.md`).                                                                                                                                                                                        |
| `Entitlement` sans paiement    | La table et `getAccess` arrivent maintenant ; tant que le paiement (sprint 5) et l'admin apprenants (ADM-09) n'existent pas, les droits viennent du seed (un apprenant Premium, un acheteur à vie) et des fixtures e2e.                                                         |
| Vidéo (LRN-01)                 | `VideoProvider.getPlaybackUrl()` renvoie une URL signée courte, après `getAccess`. Le faux hébergeur sert le MP4 (avec `Range`) : balise `<video>` native. Le HLS adaptatif (qualité basse par défaut) arrive avec Bunny Stream ou Mux, en une classe de plus.                  |
| Encadrés (LRN-02)              | Un seul encadré « À retenir », comme l'éditeur (décision du 12/12) ; le PRD est corrigé.                                                                                                                                                                                        |
| Rendu des leçons texte         | Le JSON Tiptap validé est rendu en React côté serveur par un rendu maison (pas de `@tiptap/html`) ; la coloration du code passe par Shiki, côté serveur.                                                                                                                        |
| URL du lecteur                 | `/apprendre/[cours]/[lecon]` (slugs du cours et de la leçon), comme `PLAN_V1.md`.                                                                                                                                                                                               |

### Décisions du bloc 2 (13/12/2026)

| Sujet             | Décision                                                                                                                                                                              |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Leçon verrouillée | Même en-tête et même programme ; à la place du résumé, un panneau encre : « Créer mon compte » (visiteur), « Passer Premium » ou « Voir le Pass Renforcement ». Aucun contenu envoyé. |
| Liens de la fiche | Toutes les leçons du programme mènent au lecteur (la fiche reste statique) ; « Commencer les leçons gratuites » ouvre la leçon d'aperçu public.                                       |
| Boutons           | Comme la maquette : « Leçon suivante » en encre ; « Passer Premium » orange dans les blocs encre du lecteur. `AGENTS.md` mis à jour.                                                  |

### Décisions du bloc 3 (13/12/2026)

| Sujet             | Décision                                                                                                                                                                                                |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| URL de lecture    | `VideoProvider.getPlaybackUrl()` signe pour 10 min (critère LRN-01) ; si la lecture échoue (URL expirée), le lecteur en redemande une, qui repasse par `getAccess`, et reprend à la même seconde.       |
| Position (LRN-04) | Envoyée toutes les 15 s de lecture, à la pause, à la fin et quand l'onglet passe en arrière-plan ; droit payant seulement (BR-13). Met aussi à jour la dernière leçon ouverte du cours (`enrollments`). |
| Reprise           | À la dernière position, sauf dans les 10 dernières secondes : la vidéo repart du début.                                                                                                                 |
| Lecteur           | Comme la maquette : bouton orange au centre, temps, barre de progression et durée. Badge de qualité « 360p » masqué jusqu'au HLS (Bunny Stream ou Mux) : le faux hébergeur n'a qu'une qualité.          |
| Vidéos du seed    | Les vidéos de démo n'ont pas de fichier : le lecteur affiche « La vidéo ne se charge pas ». Pour essayer le lecteur en preview, envoyer une vraie vidéo depuis l'admin.                                 |

## Hors périmètre

Quiz, exercices et XP (sprint 3), renforcement et « Mon semestre » (sprint 4), paiement, abonnements et bandeau d'abonnement (sprint 5), questions, avis et favoris (sprint 6). Les liens de la barre latérale « Mes quiz », « Classement » et « Abonnement » restent masqués tant que leurs pages n'existent pas.

## Blocs (une branche et une PR chacun, depuis `develop`)

| #   | Branche                       | Contenu                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| --- | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `feat/LRN-03-access`          | Tables `entitlements`, `enrollments`, `lesson_progress` ; migration 0004 (et vérification des migrations sur la base des previews, point 4 de `SPRINT_1.md`). Module `core/learning` : `getAccess()` (aperçus, scopes `all_courses`, `course`, `reinforcement`, offre combinée), `canTrackProgress`, refus typés. Seed : apprenants gratuit, Premium et acheteur.                                                                                     |
| 2   | `feat/LRN-02-text-reader`     | `/apprendre/[cours]/[lecon]` (maquettes « Leçon » et « Leçon mobile ») : en-tête avec progression du cours, programme latéral avec états terminé / en cours / verrouillé (LRN-03), onglet Résumé (et Programme sous 768 px), rendu du texte (titres, code Shiki avec « Copier », « À retenir », surligneur, images). Leçon verrouillée : panneau encre (compte, Premium ou Pass Renforcement). Toutes les leçons de la fiche cours mènent au lecteur. |
| 3   | `feat/LRN-01-video-player`    | `VideoProvider.getPlaybackUrl()`, route de lecture signée du faux hébergeur (`Range`), lecteur de la maquette ; enregistrement de la position et reprise (LRN-04, droit payant seulement).                                                                                                                                                                                                                                                            |
| 4   | `feat/LRN-05-lesson-progress` | « Marquer comme terminée » et « Leçon suivante » (LRN-05), événement `lesson.completed` (bus d'événements minimal dans `core/shared`, AGENTS règle 6), `Enrollment.progressPct` et `lastLessonId`, reprise du cours à la dernière leçon (LRN-04). Onglet Ressources (ajouté au lecteur) : PDF et code source par URL signée avec droit payant, sinon incitation Premium (LRN-06).                                                                     |
| 5   | `feat/STU-02-my-courses`      | `/mes-cours` (maquette « Mes cours ») : onglets « En cours » et « Terminés », cartes avec progression, état vide.                                                                                                                                                                                                                                                                                                                                     |
| 6   | `feat/STU-01-dashboard`       | `/tableau-de-bord` (maquettes « Tableau de bord » et « Tableau de bord mobile ») : Reprendre, tuiles cours en cours, leçons terminées et série (STU-09), liste Mes cours. Redirection admin vers `/admin`. E2E « suivre une leçon ». Récapitulatif `docs/SPRINT_2.md`.                                                                                                                                                                                |

Chaque bloc : tests `core` nommés avec l'ID d'exigence, e2e Playwright (desktop et 390 px, axe-core), écran lu dans la maquette avant de coder, écarts notés dans la PR.

## Dépendances à ajouter

| Paquet  | Où         | Pourquoi                                                                                                           |
| ------- | ---------- | ------------------------------------------------------------------------------------------------------------------ |
| `shiki` | `apps/web` | Coloration syntaxique des blocs de code, côté serveur (décision déjà prise, `AGENTS.md`). Aucun JS client. Bloc 2. |

## Points de `SPRINT_1.md` repris

- 1 (lecteur et accès) et 2 (Shiki) : blocs 1 à 4.
- 4 (migrations des previews) : bloc 1.
- 5 (accès admin) : bloc 6, redirection.
- 3 (`"use cache"`) et 6 (données e2e dans la base de dev) : non traités ce sprint, à reprendre quand le catalogue sera revu.
