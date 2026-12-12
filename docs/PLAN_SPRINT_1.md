# Sprint 1 — Catalogue et admin cours : plan

> Semaines 3 et 4 de la feuille de route (`docs/PLAN_V1.md`). Exigences visées : CAT-01 à CAT-05, ADM-03 à ADM-06, ADM-08 (ADM-01 et ADM-12 réutilisés).
> Rédigé le 5 décembre 2026, au démarrage du sprint.

## Décisions de départ (5/12/2026)

| Sujet                       | Décision                                                                                                                                                                                                |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Vidéo (ADM-05)              | Interface `VideoProvider` dans `core`, avec un `FakeVideoProvider` en local et en preview. Bunny Stream ou Mux se branche plus tard en écrivant une seule classe (même principe que `PaymentProvider`). |
| Fichiers (ADM-05, ADM-06)   | Interface `StorageProvider` : disque local en dev et en e2e, R2 (S3 compatible) activé par les variables d'environnement quand le compte existe.                                                        |
| URL du catalogue (CAT-05)   | `/cours` est l'URL canonique. `/formations` redirige (308) vers `/cours` ; le menu garde le libellé « Formations ».                                                                                     |
| Banque de questions         | ADM-07 passe au sprint 3, avec le moteur de quiz (QZ-\*), pour ne créer les tables quiz qu'une fois.                                                                                                    |
| `/cours/[x]` à un segment   | Un même segment sert au domaine (`/cours/developpement-web`) et à la fiche cours (`/cours/react-debutant`). Les slugs sont uniques entre catégories et cours, vérifié par `core/catalog`.               |
| Réordonner chapitres/leçons | Boutons « Monter / Descendre » accessibles au clavier, pas de glisser-déposer en V1 (aucune dépendance).                                                                                                |

## Hors périmètre

Lecteur de leçon, progression, `getAccess` et `Entitlement` (sprint 2), quiz et exercices (sprint 3), avis (sprint 6 ; la fiche affiche « Pas encore d'avis »), achat et paiement (sprint 5 : les boutons d'accès mènent à `/premium` et à `/inscription`), coloration du code (Shiki, avec le lecteur au sprint 2).

Sur la fiche cours (CAT-04), « seules les leçons accessibles sont cliquables » dépend de `getAccess` et du lecteur : au sprint 1, le programme affiche les badges Aperçu / Premium sans lien ; les liens arrivent au sprint 2.

## Blocs (une branche et une PR chacun, depuis `develop`)

| #   | Branche                        | Contenu                                                                                                                                                                                                                                                                                                                                                                                      |
| --- | ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `feat/CAT-01-catalog-schema`   | Tables `categories`, `tags`, `course_tags`, `courses`, `chapters`, `lessons`, `resources`, `media_assets` ; migration ; seed d'un catalogue de démo (2 domaines, 4 technologies, 3 cours). Module `core/catalog` (schémas Zod, repository, service, policies, tests). Mise à jour du PRD (ADM-07, CAT-05).                                                                                   |
| 2   | `feat/ADM-08-categories-admin` | `/admin/categories` : arbre domaine › technologie (créer, renommer, teinte et glyphe de couverture, ordre, supprimer si vide), tags. `requireAdmin()` et `audit_logs` dans chaque Server Action.                                                                                                                                                                                             |
| 3   | `feat/ADM-03-course-crud`      | `/admin/cours` (liste, filtres statut) et `/admin/cours/[id]` (infos, catégorie, technologies, format, niveau, prix à vie en FCFA, objectifs, prérequis). Liste de vérification avant publication calculée par `core`. Suppression logique.                                                                                                                                                  |
| 4   | `feat/ADM-04-course-structure` | Éditeur plein écran de la maquette « Éditeur de cours » : structure (chapitres et leçons glissés-déposés, souris, toucher ou clavier), visibilité (aperçu public, compte gratuit, payant), XP, enregistrement automatique, « Réglages du cours ». Écarts des blocs 2 et 3 corrigés (Indicateurs, Catégories).                                                                                |
| 5   | `feat/ADM-05-media-upload`     | `StorageProvider` (local / R2) et `VideoProvider` (fake) ; upload direct par URL signée ; ressources PDF et code source d'une leçon ; statut d'encodage de la vidéo. Zone vidéo et « Supports PDF » de la maquette « Éditeur de cours ».                                                                                                                                                     |
| 6   | `feat/ADM-06-lesson-editor`    | Éditeur Tiptap « Résumé de la leçon » (barre de la maquette) : gras, italique, titre, blocs de code avec langage, encadré « À retenir », surligneur, plus un bouton « Image » (via `StorageProvider`, texte alternatif obligatoire) ; listes par raccourcis « - » et « 1. ». Décisions du 12/12 : pas d'encadrés Astuce / Attention. Contenu en JSON validé et nettoyé par Zod côté serveur. |
| 7   | `feat/CAT-02-public-catalog`   | `/cours` avec filtres (domaine, technologie, niveau, format, aperçu gratuit) dans l'URL, `/cours/[categorie]` et `/cours/[categorie]/[sous-categorie]`, recherche (CAT-03, plein texte PostgreSQL en français). Pages statiques revalidées à la publication (NFR-02).                                                                                                                        |
| 8   | `feat/CAT-04-course-page`      | `/cours/[slug]` : objectifs, prérequis, technologies, niveau, durée, format, programme avec badges, 3 options d'accès, données structurées `Course`, métadonnées SEO. Récapitulatif `docs/SPRINT_1.md`.                                                                                                                                                                                      |

Chaque bloc : tests `core` nommés avec l'ID d'exigence, e2e Playwright (desktop et 390 px, axe-core), écarts avec la maquette notés dans la PR.

## Dépendances à ajouter

| Paquet                                                                                                         | Où              | Pourquoi                                                                                                                 |
| -------------------------------------------------------------------------------------------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit`, `@tiptap/extension-image`, `@tiptap/extension-highlight` | `apps/web`      | Éditeur de leçon texte imposé par ADM-06 (encadrés : nœud maison, sans paquet).                                          |
| `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`                                                          | `packages/core` | Implémentation R2 de `StorageProvider` (URL signées d'upload et de lecture). Bloc 5 seulement.                           |
| `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`                                                     | `apps/web`      | Glisser-déposer accessible (clavier, toucher, annonces pour lecteurs d'écran) de la structure et des catégories. Bloc 4. |
