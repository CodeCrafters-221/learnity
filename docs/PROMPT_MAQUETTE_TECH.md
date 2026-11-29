# Prompt — mettre à jour la maquette Learnity pour les cours tech

> À coller dans Claude, dans une conversation qui a accès au canevas « Learnity — Maquette V1 ».

---

Mets à jour le canevas **« Learnity — Maquette V1 »** (23 écrans) pour le nouveau positionnement de Learnity. Ne change ni la charte graphique, ni la structure des pages, ni les composants, ni les liens entre écrans : seulement les **contenus**, les libellés et les exemples.

## Nouveau positionnement

- Learnity n'est plus une plateforme de révision scolaire. **Supprime toute mention du Bac, du BEFEM / BEPC, de la Licence, des séries (L, S, G), des classes (3e, Terminale), des matières scolaires (maths, physique-chimie, SVT, philosophie, français, anglais), des examens, des élèves et des sessions.**
- Learnity est une **plateforme de formation à la tech** en français, sur le modèle de **Believemy** et d'**OpenClassrooms** : l'équipe crée tous les cours et vend un abonnement Premium. Aucun formateur externe.
- Domaines : **Développement web** et **Développement mobile** au lancement ; **IA**, **Web design / UI-UX** et **E-commerce** ensuite (affichés avec un badge « Bientôt »).
- Public : débutants, étudiants, personnes en reconversion, freelances — au Sénégal puis en Afrique francophone.
- Nouvelle promesse : **« Le déclic qui lance ta carrière tech. »** (remplace « Le déclic avant l'examen. »). Le mot « déclic » garde le surligneur jaune.
- Ton : tutoiement, comme un développeur senior qui explique sans jargon.
- Tarifs des formations (accueil et page Premium) : Gratuit, Premium 3 500 FCFA / mois, Premium 29 000 FCFA / an (−31 %) ; achat à vie d'un cours `[PRIX]`. Aucune offre renforcement sur ces écrans. Les tarifs du renforcement sont décrits en partie 2 et n'apparaissent que sur la page Renforcement. Paiement Wave, Orange Money, Visa.

## Catalogue de démonstration (à utiliser partout)

| Cours | Domaine › techno | Niveau | Format | Glyphe de couverture | Couleur |
| --- | --- | --- | --- | --- | --- |
| HTML & CSS : construis ton premier site | Web › HTML/CSS | Débutant | Vidéo · 12 leçons · 4 quiz | `</>` | encre, glyphe orange |
| JavaScript moderne : les bases solides | Web › JavaScript | Débutant | Vidéo · 16 leçons · 6 quiz | `{ }` | orange, glyphe encre |
| React : de zéro à ta première app | Web › React | Intermédiaire | Vidéo · 14 leçons · 6 quiz | `⚛` | papier foncé, glyphe encre |
| Next.js : un site pro et rapide | Web › Next.js | Intermédiaire | Texte · 10 leçons · 4 quiz | `N` | encre, glyphe orange |
| Node.js & API REST | Web › Node.js | Intermédiaire | Texte · 11 leçons · 4 quiz | `API` | surligneur, glyphe encre |
| Flutter : ta première app mobile | Mobile › Flutter | Débutant | Vidéo · 15 leçons · 5 quiz | `▢` | orange, glyphe encre |
| Coder plus vite avec l'IA | IA | Débutant | Bientôt | `AI` | encre, glyphe orange |
| Figma : designer une interface | Web design › Figma | Débutant | Bientôt | `Aa` | surligneur, glyphe encre |

Couvertures : toujours un aplat de couleur + glyphe typographique (pas de photo). Badges de couverture : la technologie (« REACT », « FLUTTER ») ou le niveau, plus « NOUVEAU » / « BIENTÔT ».

## Modifications écran par écran

1. **Accueil (desktop et mobile)**
   - Pastille du hero : « WEB · MOBILE · IA » (au lieu de « BAC · BEFEM · LICENCE — SÉNÉGAL »).
   - H1 : « Le **déclic** qui lance ta carrière tech. » ; sous-titre : « Des cours clairs en vidéo et en texte, du code à copier, des quiz corrigés et des projets concrets pour apprendre le développement web et mobile. »
   - Carte quiz du hero : question « Que renvoie typeof null en JavaScript ? », bonne réponse « "object" ». Carte progression : « React : de zéro à ta première app ».
   - Section « Quel examen prépares-tu ? » → « Que veux-tu apprendre ? » avec 5 cartes domaines : Développement web, Développement mobile, IA (Bientôt), Web design (Bientôt), E-commerce (Bientôt).
   - Méthode : 01 Apprendre (leçons vidéo et texte, code à copier) · 02 Pratiquer (exercices et quiz corrigés après chaque chapitre) · 03 Construire (projets concrets, XP et classement).
   - Cours à la une : 4 cours du catalogue ci-dessus.
   - Démo quiz (section sombre) : « Quelle est la différence entre let et const ? » avec explication orientée code.
   - Tarifs : garder les montants ; Premium = « Tous les cours, quiz et exercices corrigés, PDF et code source ».
   - Phrase d'achat à l'unité : « Besoin d'un seul cours ? Achète-le à vie, PDF et code source compris. »
   - Pied de page : colonne « Apprendre » = Développement web, Développement mobile, IA.
2. **Catalogue** : filtres pilules = Tous, Développement web, Mobile, IA, Web design, E-commerce ; filtres latéraux = Technologie (HTML/CSS, JavaScript, React, Next.js, Node.js, Flutter), Niveau (Débutant, Intermédiaire, Avancé), Format (Vidéo, Texte), Accès. Cartes = le catalogue de démo. Recherche : « Rechercher un cours, une technologie… ».
3. **Fiche cours** : prendre « React : de zéro à ta première app ». Fil d'Ariane Cours › Développement web › React. Badges « REACT » et « INTERMÉDIAIRE ». Bloc « Prérequis » (HTML/CSS et JavaScript de base). Objectifs : créer des composants, gérer l'état avec les hooks, consommer une API, déployer ton app. Programme en 4 chapitres (Les bases de React · État et hooks · Données et API · Projet final + test final). Ressources : PDF + code source du projet.
4. **Lecteur de leçon (desktop et mobile)** : leçon « useState : gérer l'état d'un composant ». Résumé avec un **bloc de code** (fond encre, coloration simple, bouton « Copier ») : `const [count, setCount] = useState(0);`. Onglet Ressources : « Code source du chapitre (.zip) » + fiche PDF. Ajouter un encadré « Exercice » (énoncé, bouton « Voir l'indice », bouton « Voir la correction »).
5. **Quiz** : 3 questions JavaScript/React avec explications (typeof null ; différence let/const ; à quoi sert useEffect). Écran final inchangé.
6. **Tableau de bord, Mes cours, Classement, Abonnement (desktop et mobile)** : remplacer « Bac S · Session 2027 » par l'objectif « Objectif : devenir développeur front-end ». Cours en cours = React, JavaScript moderne, Flutter ; terminé = HTML & CSS. Classement sur « React : de zéro à ta première app ». Achat à vie = « Node.js & API REST ».
7. **Inscription** : champ « Je prépare » → « Mon objectif » (Découvrir la tech, Me reconvertir, Réussir mes études, Devenir freelance). Puces du panneau gauche : « 3 leçons gratuites dans chaque cours », « Du code à copier et des projets concrets », « Sans carte bancaire ».
8. **Profil** : remplacer Examen / Série / Session par Objectif, Niveau (Débutant, Intermédiaire, Avancé) et « Technologies qui t'intéressent » (pilules).
9. **Blog et article** : catégories = Tutoriels, JavaScript, React, Mobile, IA, Carrière. Articles : « Apprendre le développement web en 3 mois : le plan semaine par semaine », « 5 erreurs de débutant en JavaScript », « React ou Vue : par quoi commencer ? », « Ton premier portfolio de développeur », « Coder avec l'IA sans perdre en compétences », « Trouver ses premiers clients en freelance ». L'article affiché contient un bloc de code ; cours associé = JavaScript moderne.
10. **Premium** : titre « Toute la formation tech, **en illimité**. » ; comparatif avec les lignes « Exercices corrigés » et « Code source ».
11. **Paiement** : « Toute l'année scolaire » → « 12 mois pour apprendre à ton rythme ».
12. **À propos** : « Learnity est né à Dakar, créé par une équipe de développeurs web et mobile qui veut rendre la tech accessible en français, avec des cours concrets et un vrai suivi. »
13. **Admin (indicateurs, éditeur de cours, gestion)** : cours d'exemple = le catalogue de démo ; éditeur de leçon avec un bouton « Bloc de code » et un sélecteur de langage ; catégories = arbre Développement web (HTML/CSS, JavaScript, React, Next.js, Node.js), Développement mobile (Flutter, React Native), IA, Web design, E-commerce ; ajouter une liste de tags ; questions de quiz d'exemple en JavaScript ; supprimer tout champ « Type d'examen » (le remplacer par « Couleur » et « Icône »).

## Partie 2 — Ajouter l'univers Renforcement (UNCHK)

Learnity a deux univers : **Formations** (les cours tech ci-dessus) et **Renforcement**, qui accompagne les étudiants de l'UNCHK (Université numérique Cheikh Hamidou Kane) semestre par semestre, UE par UE. C'est le différenciateur du site : il doit être visible dès l'accueil. Filière unique au lancement : **Informatique, Développement d'Applications (IDA)**, semestres S1 à S5 (le S6 est un projet noté, il n'apparaît pas). Données de démo : UNCHK › IDA › L3 › S5, avec 4 UE : « Programmation web avancée », « Bases de données avancées », « Génie logiciel », « Réseaux et sécurité ». L1 = S1–S2, L2 = S3–S4, L3 = S5.

Modifications sur les écrans existants :

14. **Navigation (tous les écrans publics et connectés, desktop et mobile)** : deux entrées principales « Formations » et « Renforcement » (badge « UNCHK »), puis Blog et Premium. Sur mobile, la barre du bas devient Accueil · Formations · Renforcement · Mes cours · Profil.
15. **Accueil** : ajouter après la section domaines une section « Étudiant à l'UNCHK ? Ton semestre, **UE par UE**. » avec 3 points (résumés et guides complets tirés du programme, explications avec du code, prépa examen avec examen blanc et questions à préparer), un sélecteur Niveau / Semestre et un bouton « Voir mon semestre ».
16. **Inscription** : question « Tu es étudiant ? » (Oui / Non). Si oui : Université (UNCHK par défaut), Filière (IDA seule pour l'instant), Niveau (L1, L2, L3), Semestre (S1 à S5, filtré par le niveau).
17. **Profil** : bloc « Profil académique » (université, filière, niveau, semestre, bouton « Changer de semestre »).
18. **Tableau de bord** : bloc « Mon semestre · L3 S5 » avec les 4 UE, la progression de chacune, la prochaine séance live et le compte à rebours « Examens dans [__] jours ».

Nouveaux écrans (mêmes composants et même grille que le reste de la maquette) :

19. **Renforcement — présentation** (`/renforcement`, desktop et mobile) : hero « Le déclic avant tes examens à l'UNCHK. », sélecteur Université › Filière › Niveau › Semestre, aperçu des UE du semestre choisi, bloc « Comment ça marche » (Cours, Ressources, Quiz, Prépa examen, Séances live), section tarifs en bas de page avec **3 cartes, sans offre gratuite** :
    1. « Pass Renforcement » mensuel — **3 000 FCFA / mois** — tout le renforcement de ton semestre (cours, guides PDF, quiz, prépa examen, séances live).
    2. « Pass Renforcement annuel » — **28 800 FCFA / an** (soit 2 400 FCFA / mois, barré 36 000) — badge « −20 % · Le plus avantageux », carte mise en avant (fond encre, bouton orange).
    3. « Premium + Renforcement » — **5 900 FCFA / mois** — le renforcement + toutes les formations tech pour apprendre à coder ; ligne « au lieu de 6 500 FCFA ».
   Sous les cartes : « Paiement Wave, Orange Money ou carte. Sans engagement. » ; puis la FAQ (dont « Les cours sont-ils ceux de l'UNCHK ? » → « Non : nous suivons le même programme avec nos propres cours, plus concrets. »), petite ligne « Autres filières bientôt », et la mention de non-affiliation en bas de section.
20. **Mon semestre** (`/renforcement/mon-semestre`, desktop et mobile) : en-tête « L3 · Semestre 5 », grille des UE (code, intitulé, crédits, progression, badge « Prépa examen prête »), séances live à venir.
21. **Page UE** (`/renforcement/[ue]`, desktop et mobile) : « Programmation web avancée », onglets **Cours · Ressources · Quiz · Prépa examen · Séances live**. Cours = chapitres avec résumé et bloc de code ; Ressources = guide complet PDF Learnity et fiches de synthèse (contenus Learnity, jamais le PDF officiel de l'université) ; Quiz = un quiz par chapitre ; Séances live = date, lien Google Meet visible seulement avec un droit actif, replays.
22. **Prépa examen** (`/renforcement/[ue]/examen`, desktop et mobile) : examen blanc chronométré (correction affichée seulement après envoi), « Questions à préparer » (questions ouvertes avec réponse modèle repliable), flashcards, check-list « Prêt pour l'examen » et score d'exercice.
23. **Admin › Renforcement** : référentiel (universités, filières, semestres, UE en arbre ; exemple : UNCHK › IDA › S1…S5, bouton « Ajouter une filière »), liste des contenus par UE (cours, ressources, quiz, questions d'examen, flashcards), formulaire « Nouvelle séance live » (UE, date, lien Meet, replay).

24. **Paiement** : le récapitulatif accepte aussi les offres renforcement (exemple : « Pass Renforcement annuel · 28 800 FCFA · 12 mois d'accès à tout le renforcement »).
25. **Abonnement (desktop et mobile)** : montrer un étudiant avec « Pass Renforcement annuel » actif, et une carte « Passer à Premium + Renforcement · 5 900 FCFA / mois » qui ajoute les formations.
26. **Page UE sans droit** : les leçons portent un cadenas et un encart « Débloque tout le renforcement dès 2 400 FCFA / mois » qui renvoie aux tarifs de `/renforcement` (pas d'aperçu gratuit).
27. **Admin › Offres** (dans Admin › Gestion) : liste des 5 offres avec prix, durée, accès ouvert et « Affichée sur » (Accueil / Renforcement).

Règles pour cette partie :

- Mention de non-affiliation sur chaque écran Renforcement : « Learnity est indépendant de l'UNCHK. Cours conçus par l'équipe Learnity en suivant le programme. »
- Le Renforcement réutilise les composants des Formations (cartes cours, lecteur, quiz) : pas de nouveau style, seulement le badge « UNCHK » et le libellé « UE ».
- Ne mets ni logo ni charte de l'UNCHK.
- Les 3 offres renforcement n'apparaissent **que** sur la page Renforcement ; l'accueil et la page Premium gardent Gratuit + Premium.

## Contraintes

- Garde la charte : couleurs (papier #FAF8F3, encre #15130F, orange #FF5B1F en aplat, surligneur #FFE36E), polices (Bricolage Grotesque, Inter, JetBrains Mono pour le code), contrastes AA, cibles ≥ 44 px.
- N'invente pas de chiffres ni d'avis : garde les `[__]`, `[PRIX]` et `[Avis des apprenants]`.
- Change uniquement les textes, données d'exemple et champs listés ci-dessus ; garde les mêmes noms de fichiers et les liens entre écrans.
- À la fin, liste les écrans modifiés, les écrans créés et tout endroit où il restait une mention Bac ou BEFEM.
