# Learnity

**Le déclic qui lance ta carrière tech.**
Learnity est une plateforme francophone de formation à la tech (développement web et mobile, puis IA, web design, e-commerce), sur le modèle de Believemy et d'OpenClassrooms. Cette identité remplace la version WordPress (logo livre + flèche) et sert de référence pour la refonte Next.js.

![Logo Learnity](/_blob/83fb3c7d6ef7efd25c1c847d2143cd39)

---

## 1. L'idée : le « déclic »

Tout développeur connaît ce moment où un concept qui résistait devient évident et où le code se met enfin à marcher. Learnity existe pour provoquer ce moment, encore et encore, jusqu'au premier projet et au premier job. L'identité se construit autour de trois signes :

| Signe | Ce qu'il représente | Où on le voit |
| --- | --- | --- |
| **Le point orange** (`declic`) | L'étincelle, le « ah, j'ai compris ! » | Point du *i* dans le logo, barres de progression, CTA de quiz, focus clavier |
| **Le trait L→✓** | Une progression qui se termine par une validation | Symbole du logo, coche des réponses justes |
| **Le surligneur jaune** (`surligneur`) | La notion à retenir, le point clé d'une leçon | Mots-clés dans les titres, définitions importantes |

Positionnement visuel : la sobriété éditoriale de believemy (fond clair, beaucoup d'air, typographie forte, CTA noir) + une énergie d'étudiant (orange, surligneur, boutons qui « s'enfoncent » dans les quiz). On évite le look « startup SaaS » (dégradés bleu-violet, illustrations 3D génériques).

## 2. Le logo

### Le symbole
Un carré arrondi encre contenant un trait continu : il descend comme un **L**, repart en diagonale comme une **coche ✓**, et se termine par un **point orange** — ce qui fait aussi lire **« Li »** (L + i). Learnity, valider, comprendre : trois lectures dans un seul geste.

- Grille 64 × 64, rayon 16 (25 %), trait 7,5 à bouts ronds, point de rayon 5.
- Le rayon des cartes (`radius-lg` = 16px) reprend cette proportion.

### Le logotype
`learnity` en minuscules, Inter Display Bold vectorisé, approche resserrée, le point du *i* remplacé par le point orange `declic`. Les minuscules rendent la marque accessible et contemporaine ; le point relie logotype et symbole.

### Déclinaisons (groupe d'assets *Logos*)
| Fichier | Usage |
| --- | --- |
| `learnity-logo.svg` | Version principale, fonds clairs (`bg`, `surface`) |
| `learnity-logo-white.svg` | Fonds sombres (`ink`, thème sombre) |
| `learnity-mark.svg` | Favicon, icône d'app, avatar réseaux sociaux |
| `learnity-mark-orange.svg` | Avatar de campagne, stickers, goodies |
| `learnity-mark-light.svg` | Symbole sur fond sombre |
| `learnity-wordmark.svg` / `-white` | Quand le symbole est déjà présent (footer, documents) |

### Règles
- **Zone de protection** : un espace libre égal à la hauteur du point orange × 2 tout autour du logo.
- **Taille minimale** : logo complet 96px de large ; symbole seul 16px (favicon).
- **À ne pas faire** : changer la couleur du point, déformer, ajouter une ombre ou un dégradé, poser le logo encre sur un fond orange, réécrire « Learnity » dans une autre police à la place du logotype.

## 3. Couleurs

Une palette **neutre d'abord** : papier + encre font 90 % de l'interface ; l'orange et le jaune sont des signaux, pas des fonds.

| Rôle | Token | Clair | Sombre | Règle |
| --- | --- | --- | --- | --- |
| Fond papier | `bg` | #FAF8F3 | #121110 | Fond de toutes les pages |
| Encre | `ink` | #15130F | #F5F2EA | Texte, titres, CTA primaire |
| Orange Déclic | `declic` | #FF5B1F | #FF6A33 | **Aplat uniquement** — texte encre dessus (`on-declic`) |
| Orange texte | `declic-text` | #C2410C | #FF6A33 | Liens et mots en avant |
| Surligneur | `surligneur` | #FFE36E | #FFE36E | Toujours avec texte encre |
| Succès / Erreur | `success` / `error` | #15803D / #B91C1C | #4ADE80 / #F87171 | Toujours doublés d'une icône |

**Accessibilité** : tous les couples texte/fond atteignent 4.5:1 (AA) dans les deux thèmes. L'orange `declic` (2.9:1 sur papier) n'est **jamais** utilisé pour du texte ; blanc sur orange (3.1:1) est interdit — on écrit en encre sur l'orange.

## 4. Typographie

| Famille | Police | Rôle |
| --- | --- | --- |
| `display` | **Bricolage Grotesque** (Google Fonts) 600–700 | Titres : expressive, chaleureuse, un peu « fait main » — l'énergie étudiante |
| `sans` | **Inter** (Google Fonts) 400–700 | Interface et contenu des leçons : lisibilité maximale, accents français impeccables |
| `mono` | **JetBrains Mono** 500 | Compteurs de quiz, chronos, blocs de code |

- Titres serrés (lettrage négatif), phrases courtes, point final assumé : « Code mieux, pas plus. »
- Un mot-clé par titre peut recevoir le surligneur (`.lr-mark`). Jamais plus d'un.
- Texte de leçon : `body-l` (18/28), largeur max 68 caractères.

## 5. Formes, espace, profondeur

- Grille de 4px ; rythme `space-4` / `space-6` dans les composants, `space-24` entre sections desktop.
- Rayons doux mais pas ronds : `radius-md` (12) boutons, `radius-lg` (16) cartes, `radius-pill` filtres et progressions.
- Profondeur minimale : bordures `line` au repos, `shadow-card` au survol. Seule exception ludique : `shadow-press`, l'ombre « tampon » sous les boutons de quiz qui s'enfoncent au clic.

## 6. Iconographie & images

- Icônes : **Lucide** (trait 2px, bouts ronds) — même dessin que le trait du logo. Taille 20px dans l'UI, couleur `ink` ou `ink-muted`.
- Couvertures de cours : aplat de couleur + glyphe de la technologie ({ } JavaScript, </> HTML, ⚛ React, Aa design). Cohérent, léger, sans photos de stock.
- Photos : uniquement de vrais étudiants et mentors Learnity, lumière naturelle, cadrage serré, jamais de banque d'images générique.
- Illustrations : formes géométriques issues du logo (points, traits arrondis, carrés à rayon 16).

## 7. Ton de voix

- **Tutoiement**, comme un développeur senior qui explique sans jargon.
- Direct, encourageant, concret : « Encore 3 questions et le chapitre est validé. » plutôt que « Félicitations pour votre progression ! ».
- Erreurs dédramatisées : « Pas tout à fait. Regarde la raison : elle vaut 3, pas −2. »
- Slogan : **« Le déclic qui lance ta carrière tech. »** — Manifeste conservé : *Apprendre ensemble. Grandir pour toujours.*

## 8. Implémentation (Next.js + Tailwind)

Exposer les tokens en variables CSS (`:root` / `[data-theme="dark"]`) puis les mapper dans `tailwind.config` : `colors.ink = 'var(--ink)'`, `colors.declic = 'var(--declic)'`, etc. Charger les polices via `next/font/google` (`Bricolage_Grotesque`, `Inter`, `JetBrains_Mono`) avec `display: 'swap'`. Les composants de référence (Button, Badge, CourseCard, Quiz) sont dans l'onglet Composants.
