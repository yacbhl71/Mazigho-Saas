================================================================================
AUDIT TECHNIQUE FACTUEL, COMPLET ET VÉRIFIABLE — PROJET MAZIGHO
Date de l'audit : 18 novembre 2026 (03:15 UTC / 19:15 PST)
Environnement audité : Conteneur Google AI Studio (/app/applet)
================================================================================

==================================================
1. DÉPÔT GITHUB ET SYNCHRONISATION
==================================================

- URL complète du dépôt GitHub : https://github.com/yacbhl71/Mazigho-Saas.git
- Propriétaire / organisation : yacbhl71
- Branche active : main
- Hash complet du dernier commit (HEAD) : 3c51cb72be53a127e2fd5876b40c5a74106aff09
- Hash complet de origin/main : 3c51cb72be53a127e2fd5876b40c5a74106aff09
- Date du dernier commit sur origin/main : Wed Nov 18 00:03:53 2026 +0000
- Synchronisation HEAD vs origin/main :
  * Les pointeurs Git HEAD et origin/main pointent exactement sur le même commit (3c51cb72be53a127e2fd5876b40c5a74106aff09).
  * CEPENDANT, l'arbre de travail local du conteneur AI Studio contient 23 fichiers modifiés non commités et 43 fichiers non suivis (dont 2 fichiers de code/test : shared/studioOperationalGuides.ts et server/commercialCheckoutRecette.test.ts) qui NE SONT PAS poussés sur GitHub (origin/main).
- Commits présents uniquement en local : 0 (aucun commit local en avance sur origin/main).
- Commits présents sur une autre branche : 0 (seule la branche main existe).
- Conflits entre HEAD et origin/main : Aucun conflit Git, mais divergence de l'arbre de travail local (modifications locales non commitées ni poussées vers GitHub).

--- Fichiers modifiés mais non commités (23 fichiers) ---
 M bun.lock
 M client/src/components/StudioStoreHandoverChecklist.tsx
 M client/src/components/owner/OwnerCustomHomepageBlocksEditor.tsx
 M client/src/components/owner/OwnerStorefrontThemePicker.tsx
 M client/src/hooks/useDesignProfile.ts
 M client/src/pages/Checkout.tsx
 M client/src/pages/Home.tsx
 M client/src/pages/OwnerStorePanel.tsx
 M client/src/pages/admin/AdminStudioPreparationChecklist.tsx
 M client/src/pages/admin/AdminStudioVisualBuilder.tsx
 M metadata.json
 M package-lock.json
 M package.json
 M server/_core/vite.ts
 M server/adminRouter.ts
 M server/db.ts
 M server/ownerRouter.ts
 M server/platformProcedure.test.ts
 M server/services/storeHandoverChecklist.test.ts
 M server/services/storeHandoverChecklist.ts
 M server/storefrontDesignProfile.test.ts
 M server/storefrontThemeAccess.test.ts
 M server/stripeCheckout.ts
 M shared/ownerHelpArticles.ts
 M vite.config.ts

--- Fichiers non suivis (principaux fichiers applicatifs hors captures AI Studio) ---
 ?? server/commercialCheckoutRecette.test.ts
 ?? shared/studioOperationalGuides.ts
 ?? client/public/apple-touch-icon.png
 ?? client/public/icon.svg
 ?? client/public/pwa-192x192.png
 ?? client/public/pwa-512x512.png
 ?? client/public/pwa-maskable-512x512.png
 ?? .aistudio/artifacts/brain/35ce6912-3862-4a1c-b8ad-c2f82b21c803/ROADMAP_VISUAL_BUILDER.md
 ?? public/assets/aistudio/Screenshot_*.jpg (34 captures envoyées dans le chat)

--- Sorties exactes des commandes Git ---

$ git remote -v
origin	https://github.com/yacbhl71/Mazigho-Saas.git (fetch)
origin	https://github.com/yacbhl71/Mazigho-Saas.git (push)

$ git status --short --branch
## main...origin/main
 M bun.lock
 M client/src/components/StudioStoreHandoverChecklist.tsx
 M client/src/components/owner/OwnerCustomHomepageBlocksEditor.tsx
 M client/src/components/owner/OwnerStorefrontThemePicker.tsx
 M client/src/hooks/useDesignProfile.ts
 M client/src/pages/Checkout.tsx
 M client/src/pages/Home.tsx
 M client/src/pages/OwnerStorePanel.tsx
 M client/src/pages/admin/AdminStudioPreparationChecklist.tsx
 M client/src/pages/admin/AdminStudioVisualBuilder.tsx
 M metadata.json
 M package-lock.json
 M package.json
 M server/_core/vite.ts
 M server/adminRouter.ts
 M server/db.ts
 M server/ownerRouter.ts
 M server/platformProcedure.test.ts
 M server/services/storeHandoverChecklist.test.ts
 M server/services/storeHandoverChecklist.ts
 M server/storefrontDesignProfile.test.ts
 M server/storefrontThemeAccess.test.ts
 M server/stripeCheckout.ts
 M shared/ownerHelpArticles.ts
 M vite.config.ts
?? server/commercialCheckoutRecette.test.ts
?? shared/studioOperationalGuides.ts

$ git rev-parse HEAD
3c51cb72be53a127e2fd5876b40c5a74106aff09

$ git rev-parse origin/main
3c51cb72be53a127e2fd5876b40c5a74106aff09

$ git log --oneline --decorate -20
3c51cb7 (HEAD -> main, origin/main, origin/HEAD) fix(owner): persist storefront layout and styles
c9ce572 fix(studio): serialize grapesjs frame body fallback
8bf7334 fix(studio): detect empty grapesjs body
922a850 fix(studio): fallback to canvas wrapper html
1ec95e6 fix(studio): preserve active page html on publish
b0b357d fix(studio): avoid blocking native publish confirmation
7e38ec6 fix(studio): ignore decorative data image alts
e74407f fix(studio): ignore encoded image text in preflight
99e7d0f fix(studio): ignore embedded image text in preflight
ba2b02a (grafted) test(knowledge): allow document extraction under suite load


==================================================
2. TROIS COMMITS DE MANUS
==================================================

Statut global des 3 commits :
Ces 3 commits sont CONSERVÉS TELS QUELS dans l'historique Git (HEAD = 3c51cb7). Dans l'arbre de travail local, les fichiers client/src/pages/admin/AdminStudioVisualBuilder.tsx, client/src/components/owner/OwnerStorefrontThemePicker.tsx, client/src/pages/OwnerStorePanel.tsx et server/ownerRouter.ts ont reçu des ajouts supplémentaires non commités tout en préservant intégralement le code introduit par ces 3 commits.

--- Commit 1 : 8bf7334 ---
- Hash complet : 8bf7334ba270d6512adb98ce7434da92b688f6fd
- Message : fix(studio): detect empty grapesjs body
- Date : Tue Nov 17 23:45:37 2026 +0000
- Auteur : yacbhl71 <248183421+yacbhl71@users.noreply.github.com>
- Fichiers modifiés :
  * client/src/pages/admin/AdminStudioVisualBuilder.tsx (1 insertion, 1 suppression)
- Résumé technique :
  Dans getRenderableEditorHtml(editor), remplace `if (html.trim()) return html;` par `if (html.trim() && !/^<body>\s*<\/body>$/i.test(html.trim())) return html;` afin que GrapesJS retournant `<body></body>` déclenche le fallback de lecture du DOM de l'iframe au lieu d'être considéré comme du HTML valide.
- Tests exécutés lors du commit : Aucun test unitaire ajouté dans ce commit. Vérification indirecte via server/visualBuilderSafety.test.ts (4/4 passés).
- Déploiement déclenché : Poussé sur GitHub main (logs Vercel externes : preuve indisponible depuis le conteneur AI Studio).
- Environnement concerné : Constructeur visuel Studio (/admin/studio/constructeur-visuel).

--- Commit 2 : c9ce572 ---
- Hash complet : c9ce5725b0d4bacb98c899fcad925a515f80c599
- Message : fix(studio): serialize grapesjs frame body fallback
- Date : Tue Nov 17 23:54:31 2026 +0000
- Auteur : yacbhl71 <248183421+yacbhl71@users.noreply.github.com>
- Fichiers modifiés :
  * client/src/pages/admin/AdminStudioVisualBuilder.tsx (3 insertions, 2 suppressions)
- Résumé technique :
  Étend getRenderableEditorHtml(editor) pour lire `const body = frame?.contentDocument?.body;` puis retourner `wrapper?.innerHTML?.trim() || body?.innerHTML?.trim() || html;` lorsque `[data-gjs-type="wrapper"]` est absent mais que le `body` de l'iframe contient le rendu.
- Tests exécutés lors du commit : Aucun test unitaire ajouté dans ce commit.
- Déploiement déclenché : Poussé sur GitHub main (preuve de déploiement Vercel externe : non vérifié depuis ce conteneur).
- Environnement concerné : Constructeur visuel Studio (/admin/studio/constructeur-visuel).

--- Commit 3 : 3c51cb7 ---
- Hash complet : 3c51cb72be53a127e2fd5876b40c5a74106aff09
- Message : fix(owner): persist storefront layout and styles
- Date : Wed Nov 18 00:03:53 2026 +0000
- Auteur : yacbhl71 <248183421+yacbhl71@users.noreply.github.com>
- Fichiers modifiés :
  * client/src/components/owner/OwnerStorefrontThemePicker.tsx (+44 / -40 lignes)
  * client/src/pages/OwnerStorePanel.tsx (+1 / -1 ligne)
  * server/ownerRouter.ts (+33 lignes)
- Résumé technique :
  Ajoute deux mutations tRPC dans server/ownerRouter.ts (saveHomepageSectionLayout et saveStorefrontStyles) et branche les boutons de OwnerStorefrontThemePicker.tsx sur ces mutations pour persister homeOrder, les booléens showReassurance/showDiscovery/showStory/showTestimonials/showEditorial/showFeatured, typographyId et customPrimary dans le profil de design de la boutique.
- Tests exécutés : server/storefrontDesignProfile.test.ts (3/3 passés) et server/storefrontThemeAccess.test.ts (6/6 passés).
- Déploiement déclenché : Dernier commit poussé sur origin/main (synchronisé localement via git fetch && git reset --hard origin/main).
- Environnement concerné : Espace Propriétaire (/gestion-boutique, module Thèmes de vitrine).


==================================================
3. CONSTRUCTEUR VISUEL GRAPESJS
==================================================

Fichier principal : client/src/pages/admin/AdminStudioVisualBuilder.tsx (1 041 lignes)
Sécurité / Sanitizer : client/src/lib/visualBuilderSafety.ts, server/db.ts, server/adminRouter.ts
URL locale de vérification : https://ais-dev-xjk2fwcorwtvnxleanj4ym-593826265441.europe-west2.run.app/admin/studio/constructeur-visuel

1. Détection d’un body GrapesJS vide
   - État : terminé (dans le code), non testé par un test automatisé dédié
   - Fichiers : client/src/pages/admin/AdminStudioVisualBuilder.tsx (lignes 445-447)
   - Fonction : getRenderableEditorHtml(editor) -> !/^<body>\s*<\/body>$/i.test(html.trim())
   - Commit : 8bf7334ba270d6512adb98ce7434da92b688f6fd
   - Test : Inspection statique + compilation TypeScript (aucun test Vitest sur getRenderableEditorHtml)
   - Résultat : Présent et compilé

2. Fallback de sérialisation depuis l’iframe du canvas
   - État : terminé (dans le code), non testé par un test automatisé dédié
   - Fichiers : client/src/pages/admin/AdminStudioVisualBuilder.tsx (lignes 447-451)
   - Fonction : getRenderableEditorHtml(editor) -> wrapper?.innerHTML?.trim() || body?.innerHTML?.trim() || html
   - Commit : c9ce5725b0d4bacb98c899fcad925a515f80c599
   - Test : Inspection statique + compilation TypeScript
   - Résultat : Présent et compilé

3. Sauvegarde du brouillon
   - État : terminé
   - Fichiers : client/src/pages/admin/AdminStudioVisualBuilder.tsx (saveProject, ligne 576), server/adminRouter.ts (saveVisualBuilderProject, ligne 2807), server/db.ts (saveStudioVisualBuilderProject)
   - Commit : Présent dans ba2b02a..3c51cb7
   - Test : Validation de schéma Zod (limite JSON <= 3 000 000 caractères)
   - Résultat : Opérationnel (stocké dans storeSettings sous la clé studio_visual_builder_project)

4. Publication
   - État : terminé
   - Fichiers : client/src/pages/admin/AdminStudioVisualBuilder.tsx (publishProject, ligne 619), server/adminRouter.ts (publishVisualBuilderProject, ligne 2823), server/db.ts (publishStudioVisualBuilderProject)
   - Commit : 1ec95e6 / b0b357d / 3c51cb7
   - Test : Requiert preflightChecked === true et preflightIssues.length === 0 côté client, plus validation HTML/CSS non vides côté serveur (max 500 000 car. HTML, 200 000 car. CSS)
   - Résultat : Opérationnel

5. Export HTML
   - État : terminé
   - Fichiers : client/src/pages/admin/AdminStudioVisualBuilder.tsx (exportProject, ligne 644)
   - Fonction : exportProject() génère un fichier <!doctype html> avec CSS responsive et déclenche un téléchargement Blob .html
   - Commit : Présent dans HEAD (3c51cb7)
   - Test : Inspection du code (pas de test E2E navigateur exécuté)
   - Résultat : Présent dans le code

6. Historique des versions & 7. Restauration d’une version & 8. Création de snapshots
   - État : terminé
   - Fichiers : client/src/pages/admin/AdminStudioVisualBuilder.tsx (createVersion ligne 595, restoreVersion ligne 608), server/adminRouter.ts (createVisualBuilderVersion ligne 2841, restoreVisualBuilderVersion ligne 2855)
   - Commit : Présent dans HEAD (3c51cb7)
   - Test : Inspection statique + compilation TypeScript
   - Résultat : Conserve les versions horodatées dans le projet privé et permet leur restauration via le sélecteur "Restaurer une version privée"

9. Duplication des blocs / éléments
   - État : terminé
   - Fichiers : client/src/pages/admin/AdminStudioVisualBuilder.tsx (duplicateSelected, ligne 739)
   - Commit : Présent dans HEAD (3c51cb7)
   - Résultat : Clone le composant sélectionné dans la collection parente GrapesJS

10. Glisser-déposer des blocs et des calques
   - État : terminé
   - Fichiers : client/src/pages/admin/AdminStudioVisualBuilder.tsx (moveLayerTo ligne 945, drag events ligne 1037)
   - Commit : Présent dans HEAD (3c51cb7)
   - Résultat : Supporte le drag-and-drop natif GrapesJS sur le canvas et le réordonnancement par glisser-déposer dans l'arbre des calques

11. Renommage des calques
   - État : terminé
   - Fichiers : client/src/pages/admin/AdminStudioVisualBuilder.tsx (renameLayer, ligne 936)
   - Commit : Présent dans HEAD (3c51cb7)
   - Résultat : Double-clic sur un calque ouvre un prompt de renommage et met à jour component.set("name", ...)

12. Verrouillage des éléments
   - État : terminé
   - Fichiers : client/src/pages/admin/AdminStudioVisualBuilder.tsx (toggleSelectedLock, ligne 756)
   - Commit : Présent dans HEAD (3c51cb7)
   - Résultat : Bascule draggable, removable, copyable, editable et data-mazigho-locked="true"

13. Mode contenu (Content Edit Mode)
   - État : terminé
   - Fichiers : client/src/pages/admin/AdminStudioVisualBuilder.tsx (state contentEditMode, bouton ligne 965, gardes dans duplicateSelected/removeSelected/updateSelectedAnimation)
   - Commit : Présent dans HEAD (3c51cb7)
   - Résultat : Protège la structure et les styles tout en autorisant la modification du texte, des liens et des attributs alt

14. Mode côte à côte
   - État : NON COMMENCÉ / ABSENT de AdminStudioVisualBuilder.tsx
   - Fichiers : Aucun mode "côte à côte" (split original vs clone ou desktop vs mobile simultané) n'existe dans client/src/pages/admin/AdminStudioVisualBuilder.tsx
   - Commit : Aucun
   - Test : Recherche grep -i "cote|split|side" client/src/pages/admin/AdminStudioVisualBuilder.tsx -> 0 résultat pertinent
   - Résultat : Non réalisé dans le Constructeur Visuel GrapesJS

15. Aperçu desktop, tablette et téléphone
   - État : terminé
   - Fichiers : client/src/pages/admin/AdminStudioVisualBuilder.tsx (switchDevice, ligne 659 ; boutons Ordinateur / Tablette / Téléphone, ligne 962)
   - Commit : Présent dans HEAD (3c51cb7)
   - Résultat : Appelle editor.setDevice("Desktop" | "Tablet" | "Mobile portrait")

16. Click-to-edit
   - État : terminé
   - Fichiers : client/src/pages/admin/AdminStudioVisualBuilder.tsx (événement component:selected dans handleEditor, synchronisation selectedText, selectedHref, selectedAlt, selectedStyles)
   - Commit : Présent dans HEAD (3c51cb7)
   - Résultat : Sélectionner un élément dans le canvas charge ses propriétés dans l'onglet Propriétés

17. Presets de pages ou de blocs
   - État : terminé
   - Fichiers : client/src/pages/admin/AdminStudioVisualBuilder.tsx (modes blank/theme/clone lignes 24-28, editorBlocks 20 blocs lignes 36-57)
   - Commit : Présent dans HEAD (3c51cb7)
   - Résultat : 3 parcours de départ + 20 blocs préconfigurés MAZIGHO

18. Bibliothèque de composants réutilisables
   - État : terminé
   - Fichiers : client/src/pages/admin/AdminStudioVisualBuilder.tsx (reusableComponents, saveReusableComponent ligne 486, insertReusableComponent ligne 495)
   - Commit : Présent dans HEAD (3c51cb7)
   - Résultat : Permet d'enregistrer un composant sélectionné et de le réinsérer

19. Blocs productGrid, countdownBanner, beforeAfter, faqAccordion, statsCounter
   - État : TERMINÉ DANS L'ÉDITEUR PROPRIÉTAIRE (Visual Builder 2.0), PARTIEL DANS GRAPESJS STUDIO
   - Détail exact :
     * Dans client/src/pages/admin/AdminStudioVisualBuilder.tsx (GrapesJS Studio) : seuls les blocs statiques mazigho-products (Grille produits), mazigho-faq (FAQ details) et mazigho-stats (Chiffres clés) existent (lignes 40, 47, 52). Les blocs interactifs nommés productGrid, countdownBanner, beforeAfter, faqAccordion et statsCounter n'existent PAS dans GrapesJS Studio.
     * En revanche, ces 5 types exacts (productGrid, countdownBanner, beforeAfter, faqAccordion, statsCounter) ont été implémentés dans l'éditeur de blocs libres Propriétaire :
       - client/src/hooks/useDesignProfile.ts (type CustomHomepageBlockLayout)
       - server/db.ts (normalisation dans normalizeDesignProfile)
       - server/ownerRouter.ts & server/adminRouter.ts (validation Zod)
       - client/src/components/owner/OwnerCustomHomepageBlocksEditor.tsx (création, formulaires et aperçu)
       - client/src/pages/Home.tsx (rendu storefront public interactif)
       - Testé dans server/storefrontDesignProfile.test.ts (3/3 passés).
     * Attention : ces modifications sont actuellement dans les fichiers modifiés non commités localement.

20. Score qualité / accessibilité
   - État : partiel (contrôle préflight par liste d'anomalies, pas de score numérique sur 100 dans GrapesJS)
   - Fichiers : client/src/pages/admin/AdminStudioVisualBuilder.tsx (runPreflight, lignes 519-574)
   - Commit : 99e7d0f / e74407f / 7e38ec6
   - Résultat : Vérifie la présence d'un H1, les images sans alt, les textes de démonstration ("lorem ipsum", "Produit exemple") et les liens vides #, mais n'affiche pas un score chiffré (ex: 85/100).

21. Visibilité par appareil (Mobile / Desktop)
   - État : terminé dans OwnerCustomHomepageBlocksEditor.tsx / Home.tsx (visibilityDevice: "all" | "desktop" | "mobile"), absent par composant individuel dans AdminStudioVisualBuilder.tsx (qui utilise uniquement @media(max-width:767px) global à la ligne 85).
   - Test : server/storefrontDesignProfile.test.ts (passe).

22. Point focal des images & Zoom d'image
   - État : terminé
   - Fichiers : client/src/pages/admin/AdminStudioVisualBuilder.tsx (imageZoom, imageFocal, applyImageCrop ligne 812, resetImageCrop ligne 821)
   - Commit : Présent dans HEAD (3c51cb7)
   - Résultat : Contrôle object-position (left/center/right) et transform: scale(...) sur l'image sélectionnée

23. Pages multiples, 24. SEO, 25. Métadonnées sociales, 26. Favicon
   - État : terminé
   - Fichiers : client/src/pages/admin/AdminStudioVisualBuilder.tsx (pages, createPage ligne 458, duplicatePage ligne 468, deletePage ligne 479, pageTitle, pageSlug, pageDescription, pageLanguage, socialCoverUrl, faviconUrl, ligne 971)
   - Commit : Présent dans HEAD (3c51cb7)
   - Résultat : Gestion multi-pages avec titre, slug, description SEO, langue, image OpenGraph HTTPS et favicon HTTPS

27. Recherche / remplacement
   - État : terminé
   - Fichiers : client/src/pages/admin/AdminStudioVisualBuilder.tsx (findText, replaceText, replaceTextInPage, lignes 360-388)
   - Commit : Présent dans HEAD (3c51cb7)
   - Résultat : Parcourt les nœuds texte de la page active sans altérer les URLs ni les attributs catalogue

28. Animations, 29. Contrôles typographiques, 30. Contrôles vidéo, 31. Zoom du canvas
   - État : terminé
   - Fichiers : client/src/pages/admin/AdminStudioVisualBuilder.tsx :
     * Animations : animationPresets (mazighoFadeIn, mazighoRiseIn, mazighoZoomIn avec @media(prefers-reduced-motion:reduce) ligne 86, updateSelectedAnimation ligne 766)
     * Typographie : fontSize, lineHeight, letterSpacing, fontFamily, fontWeight, textAlign (lignes 981-983)
     * Vidéo : uploadVideo ligne 830, videoSettings (controls, autoplay, loop, muted, poster, ligne 781)
     * Zoom du canvas : canvasZoom (70% à 130%, boutons - / 100% / +, ligne 962)
   - Commit : Présent dans HEAD (3c51cb7)

32. Aide contextuelle
   - État : partiel
   - Fichiers : Légendes et bannières contextuelles par onglet dans AdminStudioVisualBuilder.tsx (lignes 118-126, 966-968) + guides dans shared/studioOperationalGuides.ts (affichés dans StudioStoreHandoverChecklist.tsx).

33. Préflight de publication & 34. Protection contre le HTML vide & 35. Sanitizer de publication
   - État : terminé et testé
   - Fichiers :
     * client/src/pages/admin/AdminStudioVisualBuilder.tsx (runPreflight ligne 519, getRenderableEditorHtml ligne 445)
     * client/src/lib/visualBuilderSafety.ts (normalizeBuilderHref, sanitizeBuilderAlt, isDynamicCatalogueAttributes)
     * server/visualBuilderSafety.test.ts (4 tests unitaires)
     * server/adminRouter.ts (publishVisualBuilderProject ligne 2823 : html: z.string().trim().min(1).max(500_000))
   - Résultat : server/visualBuilderSafety.test.ts -> 4/4 tests passent (5 ms).


==================================================
4. DONNÉES RÉELLES DANS L’APERÇU PROPRIÉTAIRE
==================================================

Verdict factuel : DONNÉES MIXTES (majoritairement réelles avec valeurs de repli si un champ éditorial est vide, mais sans promotions ni gestion spécifique de rupture dans la maquette d'aperçu).

Preuves détaillées :
- Composant qui affiche l'aperçu :
  * client/src/components/owner/OwnerStorefrontThemePicker.tsx (onglet activeTab === "preview", lignes 711 à 945).
  * Invoqué dans client/src/pages/OwnerStorePanel.tsx (module themes) qui lui passe categories={categories}, products={products}, profile={profile}, currencyCode={settingsSummary?.currencyCode || "CHF"}.
- Requête qui charge les produits, prix et images :
  * trpc.owner.getWorkspace.useQuery(undefined, ...) dans client/src/pages/OwnerStorePanel.tsx (ligne 230), puis const products = workspace.data?.products ?? []; (ligne 522).
  * Backend : server/ownerRouter.ts -> getWorkspace appelle db.getAllProductsForAdmin(store.id) qui lit la table MySQL products filtrée par storeId.
- Requête qui charge les catégories :
  * Même requête trpc.owner.getWorkspace.useQuery -> const categories = workspace.data?.categories ?? []; (OwnerStorePanel.tsx ligne 523), chargée via db.getAllCategories(store.id).
- Requête qui charge les textes de la boutique :
  * Hook useDesignProfile() dans OwnerStorePanel.tsx -> trpc.design.get.useQuery() qui lit le profil de design (storeSettings clé design_profile) de la boutique courante.
- Requête qui charge les promotions :
  * AUCUNE dans l'aperçu Thèmes. OwnerStorefrontThemePicker.tsx (ligne 896) affiche uniquement formatPrice(prod.price) et n'affiche ni originalPrice barré ni campagne promotionnelle dans le mockup multi-écrans.
- Mécanisme d’isolation par storeId :
  * Côté serveur, getWorkspace utilise storeStaffProcedure (server/ownerRouter.ts) qui résout la boutique active via le cookie de sélection propriétaire (ctx.store.id) et vérifie l'appartenance dans storeMemberships. Toutes les requêtes SQL (getAllProductsForAdmin(store.id), getAllCategories(store.id), getDesignProfile(store.id)) filtrent strictement par storeId.
- Comportement lorsqu’une boutique n’a aucun produit :
  * Dans OwnerStorefrontThemePicker.tsx (lignes 882-907), si activeProducts.length === 0, la grille de produits n'est pas rendue et un bloc encadré en pointillés s'affiche : "Aucun produit actif dans le catalogue pour le moment."
- Comportement lorsqu’un produit est en rupture (stock === 0) :
  * Non différencié dans l'aperçu Thèmes : le filtre ligne 718 est .filter(prod => prod && prod.status !== "archived" && Boolean(prod.name?.trim())). Un produit avec stock === 0 mais status === "active" est affiché normalement dans le mockup sans badge "Rupture".
- Comportement lorsqu’un produit est désactivé :
  * Le schéma MySQL products.status utilise enum("active", "draft", "archived"). Le filtre ligne 718 exclut uniquement prod.status !== "archived" ; un produit au statut "draft" (brouillon non publié) apparaît donc encore dans cet aperçu propriétaire, tandis qu'un produit "archived" est masqué.


==================================================
5. SECTIONS ET STYLES DE L’ESPACE PROPRIÉTAIRE
==================================================

1. Existence et fonctionnement de saveHomepageSectionLayout :
   - Fichier backend : server/ownerRouter.ts (schéma Zod lignes 439-445, procédure lignes 2368-2380)
   - Routeur : ownerRouter.saveHomepageSectionLayout (protégé par storeManagementProcedure)
   - Schéma Zod exact :
     ownerHomepageSectionLayout = z.object({
       homeOrder: z.array(z.enum(["highlight", "reassurance", "discovery", "story", "testimonials", "editorial", "featured"])).max(7),
       visibility: z.object({
         highlight: z.boolean(), reassurance: z.boolean(), discovery: z.boolean(), story: z.boolean(),
         testimonials: z.boolean(), editorial: z.boolean(), featured: z.boolean(),
       }),
     });
   - Composant frontend : client/src/components/owner/OwnerStorefrontThemePicker.tsx (saveSectionLayoutMutation = trpc.owner.saveHomepageSectionLayout.useMutation(...), ligne 164)
   - Commit : 3c51cb72be53a127e2fd5876b40c5a74106aff09 (fix(owner): persist storefront layout and styles)

2. Existence et fonctionnement de saveStorefrontStyles :
   - Fichier backend : server/ownerRouter.ts (lignes 2436-2447)
   - Routeur : ownerRouter.saveStorefrontStyles (protégé par storeManagementProcedure)
   - Schéma Zod exact :
     z.object({
       typographyId: z.enum(["editorial", "modern", "classic"]),
       primary: storefrontHexColor,
     })
   - Composant frontend : client/src/components/owner/OwnerStorefrontThemePicker.tsx (saveStylesMutation = trpc.owner.saveStorefrontStyles.useMutation(...), ligne 168)
   - Commit : 3c51cb72be53a127e2fd5876b40c5a74106aff09

3. Vérification point par point :
   - Sauvegarde de l’ordre des sections (homeOrder) : OUI, persisté dans storeSettings (clé design_profile) via db.updateDesignProfile(..., ctx.store!.id).
   - Sauvegarde du masquage et de l’affichage : PARTIEL pour highlight — saveHomepageSectionLayout persiste showReassurance, showDiscovery, showStory, showTestimonials, showEditorial, showFeatured (6 booléens), mais ignore input.visibility.highlight car DesignProfile ne possède pas de champ showHighlight.
   - Conservation des blocs libres (textBanners) : OUI, saveHomepageSectionLayout fait const current = await db.getDesignProfile(ctx.store!.id); return await db.updateDesignProfile({ ...current, ... }), ce qui conserve current.textBanners intact.
   - Sauvegarde des couleurs et typographies : OUI via saveStorefrontStyles (typographyId, customColorsEnabled: true, customPrimary).
   - Restauration après actualisation & persistance après déconnexion/reconnexion :
     * En base de données MySQL (DATABASE_URL configurée) : OUI, persisté dans la table storeSettings.
     * Sans base de données (DATABASE_URL absente) : stocké en mémoire (memoryDesignProfiles Map dans server/db.ts), donc perdu au redémarrage du processus serveur.
   - Test automatisé : server/storefrontDesignProfile.test.ts teste normalizeDesignProfile (3/3 passés), mais il n'y a PAS de test d'intégration appelant directement ownerRouter.saveHomepageSectionLayout ou ownerRouter.saveStorefrontStyles.


==================================================
6. CHECKLIST DE LIVRAISON D’UNE BOUTIQUE
==================================================

- Nom exact des fichiers :
  * Service backend : server/services/storeHandoverChecklist.ts (280 lignes)
  * Tests unitaires : server/services/storeHandoverChecklist.test.ts (131 lignes, 8 tests)
  * Routeur backend : server/adminRouter.ts (lignes 2662-2792)
  * Persistance DB : server/db.ts (getStoreHandoverSignoffRaw / setStoreHandoverSignoffRaw, lignes 5166-5180, clé studio_store_handover_signoff_v1 dans storeSettings)
  * Composant frontend : client/src/components/StudioStoreHandoverChecklist.tsx (562 lignes), affiché dans client/src/pages/admin/AdminStudioPreparationChecklist.tsx
- Nom exact des procédures backend (server/adminRouter.ts) :
  * admin.getStoreHandoverChecklist (query, ligne 2662)
  * admin.updateStoreHandoverChecklist (mutation, ligne 2674)
  * admin.confirmStoreHandoverDelivery (mutation avec garde-fou serveur, ligne 2708)
  * admin.revokeStoreHandoverDelivery (mutation, ligne 2761)
- Contrôles automatiques (buildStoreHandoverChecklist) :
  * 5 contrôles critiques (critical: true) :
    1. buyer_owner (Propriétaire final actif, non plateforme)
    2. temporary_access (Aucun ancien propriétaire ou collaborateur temporaire actif)
    3. payment_keys (Clés de paiement enregistrées par l'acheteur en BYOK)
    4. payment_mode (Mode production actif et test de paiement réussi + route Live)
    5. legal_identity (Identité légale complète et distincte de MAZIGHO Studio)
  * 1 contrôle informatif (critical: false) :
    6. domain_catalog_delivery (Domaine principal, produits vendables et livraison configurée)
- Contrôles manuels (HANDOVER_MANUAL_CHECK_DEFINITIONS, tous critical: true) :
  1. manual_domain_https_verified (Domaine principal & certificat HTTPS vérifiés en direct)
  2. manual_buyer_credentials_delivered (Accès propriétaire remis et testé par l’acheteur)
  3. manual_byok_live_tested (Encaissement réel / test de bout en bout vérifié avec les clés de l’acheteur)
  4. manual_legal_and_policies_reviewed (Mentions légales, CGV, livraison et politique de retour relues)
  5. manual_backup_version_saved (Version de sauvegarde créée dans le Constructeur visuel / profil vitrine)
- Code exact du garde-fou serveur (server/adminRouter.ts, lignes 2732-2741) :
  const preGate = evaluateStoreHandoverDeliveryGate(baseChecklist, existing);
  if (!preGate.signoff.canConfirmDelivery) {
    const automatedLabels = preGate.signoff.criticalAutomatedBlockers.map(b => b.label);
    const manualLabels = preGate.signoff.criticalManualBlockers.map(b => b.label);
    const allBlockers = [...automatedLabels, ...manualLabels];
    throw new TRPCError({
      code: "PRECONDITION_FAILED",
      message: `Livraison bloquée : ${allBlockers.length} contrôle(s) critique(s) non validé(s) (${allBlockers.join(", ")}).`,
    });
  }
- Horodatage et conservation du statut :
  * Stocké en JSON dans storeSettings sous la clé studio_store_handover_signoff_v1 avec checkedItems[key] = { checked, checkedAt, checkedBy }, deliveredAt (ISO 8601) et deliveredBy.
- Tests prouvant le blocage et l'ouverture :
  * server/services/storeHandoverChecklist.test.ts (8/8 tests passent en 9 ms), notamment "blocks formal delivery sign-off until all critical automated and manual controls pass".
- État réel du branchement : PARTIELLEMENT BRANCHÉE.
  * Pourquoi : La mutation admin.confirmStoreHandoverDelivery bloque bien l'horodatage de livraison de la checklist si un contrôle automatique ou manuel échoue (PRECONDITION_FAILED). En revanche, la mutation qui change le statut de la boutique en "active" (admin.updateStoreLifecycleStatus / storeOpeningReadiness dans server/adminRouter.ts) utilise son propre préflight (evaluateStoreOpeningReadiness) et n'appelle PAS evaluateStoreHandoverDeliveryGate. Une boutique peut donc techniquement passer au statut "active" sans que confirmStoreHandoverDelivery ait été signé.


==================================================
7. RECETTE COMMERCIALE E2E
==================================================

Fichier de test exécuté : server/commercialCheckoutRecette.test.ts (7 tests d'intégration serveur avec mocks de transport Stripe/PayPal et base de recette en mémoire, exécutés en 44 ms).
Note importante : Ces tests s'exécutent en environnement de test Node/Vitest local (storeId = 42, boutique "Atelier Kenza", produit "Sac cabas cuir" à 120.00 CHF, stock initial = 5) avec des appels réseau Stripe/PayPal interceptés/simulés. Aucune transaction réelle sur les serveurs distants api.stripe.com ou api-m.sandbox.paypal.com n'a été exécutée depuis ce conteneur (clés absentes de l'environnement).

| Scénario | Environnement | Boutique utilisée | Résultat | Commande créée ou non | Stock avant | Stock après | Journal de paiement | Livraison | Promotion | Preuve disponible |
|---|---|---|---|---|---|---|---|---|---|---|
| Paiement Stripe réussi | Vitest local (mock Stripe Test) | Atelier Kenza (#42) | Réussi | Oui (commande #501 créée au retour payé) | 5 | 3 (2 unités débitées après paiement) | Oui (paymentIntents + paymentJournal status succeeded) | 10.00 CHF (CH) | -24.00 CHF (BIENVENUE10 -10% sur 240 CHF) | server/commercialCheckoutRecette.test.ts (test 1, lignes 202-298) |
| Paiement Stripe refusé | Vitest local (mock Stripe Test) | Atelier Kenza (#42) | Réussi (refus géré) | Non (aucune commande créée) | 5 | 5 (inchangé) | Oui (status: failed, failureReason: card_declined) | 10.00 CHF | Aucune | server/commercialCheckoutRecette.test.ts (test 5, lignes 420-467) |
| Paiement PayPal Sandbox réussi | Vitest local (mock PayPal Sandbox) | Atelier Kenza (#42) | Réussi | Oui (commande créée après captureOrder) | 5 | 4 (1 unité débitée après capture) | Oui (provider: paypal, status: succeeded) | 10.00 CHF | Aucune | server/commercialCheckoutRecette.test.ts (test 2, lignes 300-366) |
| Paiement PayPal refusé | Vitest local (mock PayPal Sandbox) | Atelier Kenza (#42) | Réussi (refus géré) | Non | 5 | 5 (inchangé) | Oui (provider: paypal, status: failed) | 10.00 CHF | Aucune | server/commercialCheckoutRecette.test.ts (test 5, lignes 420-467) |
| Clé Stripe invalide | — | — | Non exécuté — aucune preuve disponible. | — | — | — | — | — | — | Testé uniquement pour l'absence de clé dans server/stripeCheckout.test.ts, pas pour une clé rejetée par Stripe 401. |
| Clé PayPal invalide | — | — | Non exécuté — aucune preuve disponible. | — | — | — | — | — | — | Non exécuté — aucune preuve disponible. |
| Panier modifié côté navigateur | Vitest local | Atelier Kenza (#42) | Réussi | Non (le serveur recalcule les prix depuis la DB et ignore tout prix client) | 5 | 5 | Oui | 10.00 CHF | -24.00 CHF | server/commercialCheckoutRecette.test.ts (test 1) & server/stripeCheckout.test.ts |
| Montant falsifié | Vitest local (/api/payment-host/orders/from-intent) | Atelier Kenza (#42) | Réussi (bloqué HTTP 409 PAYMENT_AMOUNT_MISMATCH) | Non | 5 | 5 (inchangé) | Alerte enregistrée (alertCount: 1) | 10.00 CHF | Aucune | server/commercialCheckoutRecette.test.ts (test 3, lignes 368-395) |
| Stock insuffisant | Vitest local (quantity: 6 pour stock: 5) | Atelier Kenza (#42) | Réussi (bloqué OUT_OF_STOCK avant appel Stripe) | Non | 5 | 5 (inchangé) | Oui (OUT_OF_STOCK journalisé, 0 appel Stripe) | 10.00 CHF | Aucune | server/commercialCheckoutRecette.test.ts (test 4, lignes 397-418) |
| Double clic sur le bouton de paiement | Vitest local (Promise.all de 2 créations simultanées) | Atelier Kenza (#42) | Réussi (1 acceptée, 1 bloquée CONFLICT checkout déjà en cours) | 1 seule commande créée | 5 | 4 | Oui (idempotent) | 10.00 CHF | Aucune | server/commercialCheckoutRecette.test.ts (test 6, lignes 469-520) |
| Promotion appliquée | Vitest local | Atelier Kenza (#42) | Réussi (24000 - 2400 + 1000 = 22600 cts) | Oui | 5 | 3 | Oui (22600 cts) | 10.00 CHF | BIENVENUE10 (-10%) | server/commercialCheckoutRecette.test.ts (test 1) |
| Frais de livraison | Vitest local | Atelier Kenza (#42) | Réussi (1000 cts ajoutés pour CH, pays US non desservi rejeté) | Oui pour CH / Non pour US | 5 | 3 | Oui | 10.00 CHF (CH) | Oui | server/commercialCheckoutRecette.test.ts (tests 1 et 7) |
| Adresse de livraison invalide / pays non desservi | Vitest local (countryCode: "US") | Atelier Kenza (#42) | Réussi (bloqué avant paiement) | Non | 5 | 5 | Aucun appel prestataire | Rejeté (US non desservi) | Aucune | server/commercialCheckoutRecette.test.ts (test 7, lignes 522-552) |
| Session expirée | Vitest local (checkout.session.expired) | Atelier Kenza (#42) | Réussi (session marquée expired, stock non débité) | Non | 5 | 5 (inchangé) | Oui (status: expired) | 10.00 CHF | Aucune | server/commercialCheckoutRecette.test.ts (test 5) & server/services/stripeStaleCheckout.test.ts |
| Rafraîchissement pendant le checkout | — | — | Non exécuté — aucune preuve disponible. | — | — | — | — | — | — | Aucun test Playwright/navigateur de rafraîchissement de page exécuté. |
| Création d’une seule commande (idempotence retour + webhook) | Vitest local | Atelier Kenza (#42) | Réussi (alreadyAttached: true au 2e appel) | 1 seule commande (#501) | 5 | 4 (débité 1 seule fois) | Oui (1 entrée) | 10.00 CHF | Aucune | server/commercialCheckoutRecette.test.ts (test 6, lignes 495-519) |
| Décrémentation correcte du stock | Vitest local | Atelier Kenza (#42) | Réussi | Oui | 5 | 3 (pour qté 2) et 4 (pour qté 1) | Oui | 10.00 CHF | Oui | server/commercialCheckoutRecette.test.ts (tests 1, 2, 6) |
| Confirmation de commande | Vitest local | Atelier Kenza (#42) | Réussi | Oui | 5 | 3 | Oui | 10.00 CHF | Oui | server/customerOrderReceipt.test.ts (1/1 passé) |
| Journal de paiement | Vitest local | Atelier Kenza (#42) | Réussi | Oui | 5 | 3 | Vérifié via paymentJournal (drizzle/0057_payment_journal.sql) | 10.00 CHF | Oui | server/commercialCheckoutRecette.test.ts |
| Notification client (e-mail de confirmation) | Vitest local (test unitaire isolé) | Boutique de test | Partiel (testé dans server/emails.test.ts et server/transactionalEmail.test.ts, non déclenché dans commercialCheckoutRecette.test.ts) | — | — | — | — | — | — | server/transactionalEmail.test.ts (passé) |


==================================================
8. SENTRY
==================================================

- Fichiers d’intégration frontend :
  * client/src/lib/monitoring.ts (14 lignes) : importe dynamiquement @sentry/react uniquement si import.meta.env.VITE_SENTRY_DSN est défini.
  * Appelé dans client/src/main.tsx.
- Fichiers d’intégration backend :
  * server/_core/monitoring.ts (39 lignes) : initialise @sentry/node uniquement si process.env.SENTRY_DSN est défini.
  * Filtre beforeSend (lignes 18-24) : supprime explicitement event.request.cookies, event.request.headers et event.request.data avant tout envoi à Sentry.
- Secrets et données bancaires dans les événements :
  * Dans le code (server/_core/monitoring.ts, lignes 18-24), les cookies, headers HTTP et corps de requêtes (request.data) sont purgés avant l'envoi.
- Projets Sentry utilisés, environnements surveillés, date du dernier événement, erreurs ouvertes/résolues, alertes et notifications configurées sur le compte Sentry externe :
  * Preuve indisponible / non vérifié : ni SENTRY_DSN ni VITE_SENTRY_DSN ni aucun token d'API Sentry ne sont présents dans l'environnement du conteneur AI Studio, et aucun accès réseau au tableau de bord Sentry externe n'est disponible.

--- Analyse spécifique de l’erreur : Data Too Long, field len 65535, data len 110772 ---
- Cause technique : En MySQL / TiDB, une colonne de type TEXT est limitée à 65 535 octets (64 Ko). Un projet GrapesJS ou une configuration JSON de 110 772 octets dépasse cette limite et provoque l'erreur MySQL Data too long for column 'value'.
- Est-elle corrigée ? NON CORRIGÉE EN BASE DE DONNÉES.
- Quel commit la corrige ? Aucun commit ne la corrige.
- Une migration existe-t-elle ? NON. La dernière migration dans drizzle/ et dans scripts/apply-schema-migrations.mjs (ligne 40) est 0057_payment_journal (drizzle/0057_payment_journal.sql). Aucune migration ALTER TABLE storeSettings MODIFY COLUMN value MEDIUMTEXT ou LONGTEXT n'existe.
- La colonne storeSettings.value est-elle encore TEXT ?
  * OUI : Dans drizzle/schema.ts (ligne 98), la définition est toujours : value: text("value").notNull()
  * Et dans drizzle/0000_full_schema_baseline.sql : value text NOT NULL
- La colonne est-elle passée en MEDIUMTEXT ? NON.
- Un test de projet GrapesJS volumineux (> 65 535 octets) sur MySQL/TiDB a-t-il été exécuté ? NON (non exécuté — aucune preuve disponible). Bien que server/adminRouter.ts (ligne 2810) autorise jusqu'à 3 000 000 caractères dans Zod (JSON.stringify(value).length <= 3_000_000), la colonne MySQL storeSettings.value (TEXT) rejettera tout payload dépassant 65 535 octets tant qu'une migration vers MEDIUMTEXT (16 Mo) ou LONGTEXT (4 Go) n'est pas appliquée.


==================================================
9. BASE DE DONNÉES ET MIGRATIONS
==================================================

- Nombre total de fichiers SQL dans drizzle/ : 60 fichiers (0000_full_schema_baseline.sql, 0000_great_forgotten_one.sql, puis 0001_rainy_naoko.sql jusqu'à 0057_payment_journal.sql).
- Runner de migration de déploiement : scripts/apply-schema-migrations.mjs (exécuté par vercel.json via "buildCommand": "node scripts/apply-schema-migrations.mjs && npm run build"), qui applique les migrations 0028 à 0057 et les enregistre dans la table mazighoSchemaMigrations.
- Dernières migrations présentes dans drizzle/ et scripts/apply-schema-migrations.mjs :
  * 0051_store_cms_pages.sql : création de la table storeCmsPages (blocksJson text NOT NULL).
  * 0052_default_byok_for_unsubscribed_stores.sql : migration de données sur storeSettings (payment_route = 'byok').
  * 0053_backfill_byok_store_settings.sql : backfill payment_route dans storeSettings.
  * 0054_payment_intents.sql : création de la table paymentIntents (metadata text).
  * 0055_byok_server_cart.sql : ajout de variantId int sur cartItems et orderItems.
  * 0056_byok_checkout_quote.sql : ajout de subtotalAmount, discountAmount, shippingAmount, promoCode, currency sur orders.
  * 0057_payment_journal.sql : création de la table paymentJournal (details text).
- Migrations ajoutées ou modifiées pendant cette session : Aucune (0).

- État exact des colonnes dans drizzle/schema.ts :
  * storeSettings.value (ligne 98) : TEXT (text("value").notNull()) — limité à 65 535 octets sur MySQL/TiDB.
  * storeSettings.description (ligne 99) : TEXT (text("description")).
  * Projets GrapesJS, pages secondaires du constructeur, thèmes, snapshots, configurations JSON, blocs personnalisés, textes éditoriaux et profils de boutique (design_profile, studio_visual_builder_project, studio_visual_builder_published, feature_supplier_product_drafts) :
    Tous ces objets sont sérialisés en JSON dans storeSettings.value (qui est de type TEXT) ou dans storeCmsPages.blocksJson (également de type TEXT, ligne 116 de drizzle/schema.ts).
- Preuve du schéma réellement utilisé en production :
  * Preuve directe de la base de production indisponible depuis ce conteneur (DATABASE_URL non renseignée dans l'environnement local AI Studio). Le script scripts/apply-schema-migrations.mjs applique les fichiers drizzle/*.sql où storeSettings.value est défini en TEXT.

- Limites situées avant la base de données :
  * Taille maximale du body HTTP Express (server/_core/requestLimits.ts, lignes 6-7, monté dans server/_core/index.ts lignes 59-60) :
    - JSON_BODY_LIMIT = "16mb" (express.json({ limit: "16mb" }))
    - URL_ENCODED_BODY_LIMIT = "1mb" (express.urlencoded({ limit: "1mb", extended: true }))
  * Taille maximale tRPC / Zod pour GrapesJS (server/adminRouter.ts, lignes 2810 et 2825-2826) :
    - Brouillon saveVisualBuilderProject : JSON.stringify(value).length <= 3_000_000 (~3 Mo)
    - Publication publishVisualBuilderProject : html max 500_000 caractères, css max 200_000 caractères
  * Limite serverless Vercel (standard Vercel Functions) : 4.5 Mo pour le body de requête HTTP.
  * Limite Cloud Run : 32 Mo pour HTTP/1.1 (configuration Cloud Run externe : non vérifié).
  * Limite de la colonne storeSettings.value en MySQL/TiDB : 65 535 octets (TEXT), ce qui constitue le goulot d'étranglement réel bien en-deçà des 3 Mo autorisés par Zod et des 16 Mo autorisés par Express.


==================================================
10. HUB FOURNISSEURS
==================================================

- Fichiers concernés :
  * Types et métadonnées partagés : shared/supplierHub.ts (159 lignes)
  * Routeur tRPC : server/supplierHubRouter.ts (215 lignes), monté dans server/routers.ts sous trpc.supplierHub
  * Stockage et logique : server/db/supplierHubStorage.ts (490 lignes)
  * Composant frontend : client/src/components/owner/OwnerSupplierHub.tsx
  * Tests : server/supplierHubRouter.test.ts (281 lignes, 12 tests)
- Commit : Introduit dans le commit ba2b02a (présent dans HEAD 3c51cb7).
- Routes backend (server/supplierHubRouter.ts) :
  1. supplierHub.getConnections (query, storeOwnerProcedure + requireStoreSaasFeature(ctx.store.id, "supplier_hub"))
  2. supplierHub.saveConnection (mutation)
  3. supplierHub.removeConnection (mutation)
  4. supplierHub.testConnection (mutation)
  5. supplierHub.searchCatalog (query)
  6. supplierHub.importUrl (mutation)
  7. supplierHub.getDrafts (query)
  8. supplierHub.stageCatalogItemToDraft (mutation)
  9. supplierHub.updateDraft (mutation)
  10. supplierHub.deleteDraft (mutation)
  11. supplierHub.publishDraft (mutation)
- État réel des connexions et des 4 fournisseurs (cjdropshipping, aliexpress, printful, printify) :
  SIMULÉES dans supplierHubStorage.ts (alors qu'un connecteur CJdropshipping réel existe séparément dans server/cjDropshipping.ts pour le module dropshipping historique).
  Preuves directes dans server/db/supplierHubStorage.ts :
  * Stockage des identifiants (lignes 14-22 et 96-104) : Stocké uniquement dans une Map en mémoire (const connectionRegistry = new Map(...)), indexée par `${storeId}:${provider}`. Non persisté en base de données (perdu au redémarrage du serveur).
  * Chiffrement : AUCUN chiffrement dans supplierHubStorage.ts (la clé est stockée en clair dans connectionRegistry en mémoire et masquée à l'affichage via maskApiKey(), lignes 42-46, contrairement aux clés IA qui utilisent AES-256-GCM dans server/services/ownerAiEncryption.ts).
  * Test de connexion (testStoreSupplierConnection, lignes 135-144) : Commentaire explicite à la ligne 135 : "// Simulation vérification en temps réel" — vérifie uniquement Boolean(stored.apiKey && stored.apiKey.length >= 6) sans effectuer d'appel HTTP vers CJdropshipping, AliExpress, Printful ou Printify.
  * Recherche catalogue (searchSupplierCatalog, lignes 288-428) : Filtre un tableau statique codé en dur de 8 articles (catalogPool lignes 296-417 : 2 CJ, 2 AliExpress, 2 Printful, 2 Printify).
  * Import par URL (importSupplierProductByUrl, lignes 431-489) : Extrait le slug et l'ID depuis l'URL par expression régulière et attribue un prix par défaut de 12.00 CHF + 3.90 CHF de port et deux images Unsplash génériques, sans scraper ni appeler l'API distante.
  * File de brouillons & calcul de marge (getDraftsForStore / saveDraftsForStore lignes 29-40, updateDraft dans supplierHubRouter.ts lignes 169-181) : Persistée par boutique dans storeSettings (clé feature_supplier_product_drafts) via writePersistentStoreSetting, avec recalcul dynamique de profitCents = selling - (cost + shipping) et marginPercent = Math.round((profit / totalCost) * 100).
  * Publication manuelle (publishSupplierProductDraft, lignes 218-285) : Appelle réellement db.createProduct(..., storeId) pour créer le produit dans le catalogue de la boutique.

- Sortie complète des 12 tests de server/supplierHubRouter.test.ts :
  [PASS] 1. retourne les 4 fournisseurs pris en charge (CJdropshipping, AliExpress, Printful, Printify)
  [PASS] 2. enregistre une clé API, masque la valeur et active le statut de connexion
  [PASS] 3. garantit l'isolation stricte entre boutiques : la boutique B ne voit pas les clés de la boutique A
  [PASS] 4. permet de tester en temps réel une connexion active
  [PASS] 5. permet de révoquer/supprimer une connexion
  [PASS] 6. permet de rechercher dans le catalogue agrégé avec ou sans filtre fournisseur
  [PASS] 7. importe et extrait les données produit à partir d'une URL AliExpress ou CJ
  [PASS] 8. fournit une liste de brouillons prête à l'édition
  [PASS] 9. permet d'ajouter un article du catalogue sourcing à la file de brouillons
  [PASS] 10. recalcule instantanément la marge et le profit net lors de la modification du prix de vente
  [PASS] 11. permet de supprimer un brouillon
  [PASS] 12. publie un brouillon vers les produits réels et renseigne les métadonnées fournisseur


==================================================
11. DÉPLOIEMENTS ET ENVIRONNEMENTS
==================================================

1. Conteneur de prévisualisation Google AI Studio :
   - URL Dev : https://ais-dev-xjk2fwcorwtvnxleanj4ym-593826265441.europe-west2.run.app
   - URL Shared : https://ais-pre-xjk2fwcorwtvnxleanj4ym-593826265441.europe-west2.run.app
   - Fournisseur : Google AI Studio Build (Cloud Run europe-west2)
   - Branche : main
   - Commit de base : 3c51cb72be53a127e2fd5876b40c5a74106aff09 + 23 fichiers modifiés et non commités localement
   - Statut : Serveur de développement Express + Vite actif sur le port 3000

2. studio.mazigho.ch (Vercel) / studio.mazigho.com / Cloud Run externe / Firebase / Cloudflare / Render :
   - Configuration présente dans le dépôt : vercel.json (buildCommand : "node scripts/apply-schema-migrations.mjs && npm run build", outputDirectory : "dist", routing /api/(.*) -> /api).
   - Statut en direct, date du dernier déploiement Vercel/Cloud Run, logs de build distants et DNS Cloudflare : Non vérifié / preuve indisponible depuis l'intérieur de ce conteneur (aucun accès CLI Vercel/gcloud ni credentials cloud).
   - Comparaison factuelle entre Google AI Studio et GitHub (origin/main) :
     * origin/main est au commit 3c51cb72be53a127e2fd5876b40c5a74106aff09 (mercredi 18 nov. 2026 à 00:03:53 UTC).
     * Tout environnement externe (Vercel studio.mazigho.ch ou studio.mazigho.com) branché sur origin/main sert au mieux le commit 3c51cb72be53a127e2fd5876b40c5a74106aff09 et NE CONTIENT PAS les 23 fichiers modifiés ni les 2 fichiers de code/test non suivis (shared/studioOperationalGuides.ts, server/commercialCheckoutRecette.test.ts) qui résident uniquement dans ce conteneur AI Studio tant qu'un git commit et git push n'ont pas été effectués.
   - Variables d'environnement requises (noms uniquement, sans valeurs) :
     * Base & Auth : DATABASE_URL, JWT_SECRET, OAUTH_SERVER_URL, VITE_APP_ID, OWNER_OPEN_ID
     * Chiffrement & Sécurité : OWNER_AI_ENCRYPTION_KEY, PAYMENT_HOST_BRIDGE_SECRET
     * Paiements : STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, STRIPE_LIVE_SECRET_KEY, STRIPE_LIVE_WEBHOOK_SECRET, PAYMENT_SERVICE_URL
     * Monitoring : SENTRY_DSN, VITE_SENTRY_DSN
     * E-mails & Intégrations : BREVO_API_KEY, VERCEL_API_TOKEN, VERCEL_PROJECT_ID, VERCEL_TEAM_ID


==================================================
12. TESTS AUTOMATISÉS
==================================================

Note d'environnement : pnpm n'est pas installé dans l'image Linux du conteneur (sh: 1: pnpm: not found). Les commandes équivalentes exactes ont été exécutées via npx.

1. npx vitest run --reporter=basic (équivalent de pnpm test) :
   - Fichiers de test présents dans le dépôt (find server client shared -name "*.test.ts*") : 196 fichiers
   - Fichiers de test exécutés par Vitest (vitest.config.ts cible server/**/*.test.ts, server/**/*.spec.ts, firestore.rules.test.ts, ce qui exclut shared/giftDemoLibrary.test.ts bien qu'un doublon server/giftDemoLibrary.test.ts soit exécuté) : 195 fichiers de test exécutés
   - Nombre total de tests exécutés : 784 tests
   - Tests réussis : 784
   - Tests ignorés : 0
   - Tests échoués : 0
   - Tests expirés (timeouts) : 0
   - Durée totale : 59.21 s

2. npx tsc --noEmit (équivalent de pnpm exec tsc --noEmit) :
   - Code de sortie : 0 (aucune erreur TypeScript)

3. npx vite build (équivalent de pnpm exec vite build) :
   - Code de sortie : 0 (built in 42.25s)

4. git diff --check :
   - Code de sortie : 2 (4 avertissements de ligne vide en fin de fichier sur les fichiers modifiés localement) :
     * client/src/components/StudioStoreHandoverChecklist.tsx:562: new blank line at EOF.
     * server/services/storeHandoverChecklist.test.ts:131: new blank line at EOF.
     * server/services/storeHandoverChecklist.ts:280: new blank line at EOF.
     * server/storefrontDesignProfile.test.ts:97: new blank line at EOF.


==================================================
13. PERFORMANCE
==================================================

Preuves issues de la compilation réelle npx vite build (dist/assets/) et du code :
- Découpage du bundle Vite (vite.config.ts, lignes 25-60) :
  * Configuré via manualChunks(id) en 6 chunks vendeurs : react-vendor, ui-vendor, data-vendor, charts-vendor, visual-builder-vendor, sentry-vendor.
- Tailles réelles mesurées dans dist/assets/ :
  * Bundle principal dist/assets/index-DYtTWDvq.js : 1 061.01 kB minifié (286.79 kB gzip) — dépasse encore le seuil d'avertissement Vite de 500 kB.
  * Chunk GrapesJS dist/assets/visual-builder-vendor-BdG5aRCb.js : 1 154.12 kB minifié (305.01 kB gzip) + CSS 59 kB.
  * Page Constructeur dist/assets/AdminStudioVisualBuilder-dbalO6vc.js : 147 kB minifié (chargée en lazy-loading uniquement sur /admin/studio/constructeur-visuel).
  * Page Espace Propriétaire dist/assets/OwnerStorePanel-ByRr1aYG.js : 394 kB minifié (chargée en lazy-loading).
  * Chunk Sentry dist/assets/sentry-vendor-BMdE7Y6-.js : 36 octets (car @sentry/react est importé dynamiquement uniquement si VITE_SENTRY_DSN est défini).
  * Autres chunks vendeurs : charts-vendor (438 kB), react-vendor (432 kB), ui-vendor (224 kB), data-vendor (73 kB).
- Chargement différé des modules :
  * Confirmé dans client/src/App.tsx via React.lazy(...) sur les pages Admin Studio et Propriétaire.
- Core Web Vitals, temps de réponse des vitrines en production, coûts Vercel, coûts Cloud Run, coûts Firebase et coûts du stockage :
  * Preuve indisponible / non vérifié (aucune métrique Lighthouse/CrUX ni facturation cloud accessible depuis le conteneur).


==================================================
14. DOCUMENTATION ET GUIDES
==================================================

1. shared/studioOperationalGuides.ts (créé localement le 18 nov. 2026, non commité dans Git) :
   - Format : Module TypeScript exportant des constantes structurées et un générateur Markdown (buildBuyerStoreHandoverMarkdown).
   - Contient :
     * Guide de restauration d'une version du Constructeur (STUDIO_BUILDER_RESTORE_GUIDE) -> Terminé (local, non commité)
     * Guide de diagnostic de publication (STUDIO_PUBLICATION_DIAGNOSTIC_GUIDE) -> Terminé (local, non commité)
     * Guide d'exploitation Sentry (STUDIO_SENTRY_OPERATIONS_GUIDE) -> Terminé (local, non commité)
     * Guide de rotation des clés BYOK Stripe/PayPal et secrets plateforme (STUDIO_BYOK_ROTATION_GUIDES) -> Terminé (local, non commité)
     * Générateur de Guide Acheteur en Markdown téléchargeable (buildBuyerStoreHandoverMarkdown) couvrant connexion, clés BYOK Stripe/PayPal, personnalisation vitrine et commandes/livraisons -> Terminé (local, non commité)

2. shared/ownerHelpArticles.ts (modifié localement le 18 nov. 2026, base présente dans 3c51cb7, ajouts non commités) :
   - Format : Module TypeScript d'articles d'aide intégrés à OwnerHelpCenter.tsx (testé par server/ownerHelpArticles.test.ts, 2/2 passés).
   - Contient 16 articles couvrant : préparation d'ouverture, premiers produits, variantes/stock, thèmes, vitrine, navigation, commandes, livraison/retours, marchés, équipe, paiement simulé, domaine personnalisé, clés BYOK Stripe & PayPal (byok-stripe-paypal-keys), rotation de clés (byok-key-rotation), et accueil/prise en main boutique clé en main (buyer-handover-welcome).

3. Autres fichiers Markdown à la racine et dans /memory (commités dans HEAD 3c51cb7) :
   - README.md, SECURITY.md, security_spec.md, CONTRIBUTING.md, AI_STUDIO_VALIDATION.md
   - memory/CHANGELOG.md, memory/CLONER_PRODUCTION_CONFIG.md, memory/CLONING_TERMS.md, memory/IMPORT_API.md

4. Guides spécifiques de création de boutique, transfert, vente définitive, offre définitive, suppression :
   - Il n'existe pas de fichiers Markdown autonomes dédiés pour chacun de ces 5 sujets ; ils existent uniquement sous forme d'étapes d'interface et de contrôles dans les pages Studio (AdminStudioStoreLaunchCenter.tsx, AdminStudioPreparationChecklist.tsx, StudioStoreHandoverChecklist.tsx).


==================================================
15. RAPPORT FINAL OBLIGATOIRE
==================================================

A. CONFIRMÉ ET PROUVÉ (avec fichier, commit ou test vérifié)
- Compilation TypeScript sans erreur (npx tsc --noEmit -> code 0).
- Build de production Vite fonctionnel avec découpage en chunks (npx vite build -> réussi en 42.25s).
- Exécution complète des 195 suites Vitest configurées : 784 tests passés sur 784 (npx vitest run).
- Présence intacte des 3 commits de Manus (8bf7334, c9ce572, 3c51cb7) sur HEAD et origin/main.
- Mutations saveHomepageSectionLayout et saveStorefrontStyles présentes dans server/ownerRouter.ts (commit 3c51cb7).
- Checklist de livraison (server/services/storeHandoverChecklist.ts + StudioStoreHandoverChecklist.tsx + server/services/storeHandoverChecklist.test.ts 8/8 tests passés) avec blocage PRECONDITION_FAILED sur confirmStoreHandoverDelivery.
- Suite de recette commerciale automatisée (server/commercialCheckoutRecette.test.ts, 7/7 tests passés) validant en simulation locale : calcul serveur du panier, frais de livraison, code promo, refus d'un montant falsifié (PAYMENT_AMOUNT_MISMATCH), blocage OUT_OF_STOCK, refus/expiration de paiement sans débit de stock, et anti-double-clic (CONFLICT + idempotence).
- Masquage des cookies, headers et corps de requêtes dans l'intégration Sentry serveur (server/_core/monitoring.ts).

B. PRÉSENT MAIS PARTIELLEMENT VÉRIFIÉ
- Les 23 fichiers modifiés et les 2 nouveaux fichiers (server/commercialCheckoutRecette.test.ts, shared/studioOperationalGuides.ts) sont présents et testés dans le conteneur Google AI Studio, mais ne sont ni commités ni poussés sur GitHub (origin/main).
- L'aperçu multi-écrans propriétaire (OwnerStorefrontThemePicker.tsx) utilise les vrais produits, catégories, images et textes de la boutique, mais ne filtre pas les produits en "draft", n'affiche pas les badges de rupture de stock (stock === 0) et n'affiche pas les promotions.
- La checklist de remise (confirmStoreHandoverDelivery) bloque sa propre signature si un point critique manque, mais n'est pas appelée comme condition bloquante dans la mutation d'ouverture commerciale (updateStoreLifecycleStatus).
- Le Hub Fournisseurs (server/supplierHubRouter.ts + server/db/supplierHubStorage.ts) passe ses 12 tests unitaires et publie réellement un brouillon dans la table products, mais ses connexions API sont en mémoire non chiffrée (connectionRegistry Map) et sa recherche/import d'URL utilise un catalogue simulé de 8 produits (catalogPool).
- saveHomepageSectionLayout sauvegarde l'ordre des 7 sections et la visibilité de 6 sections, mais ignore visibility.highlight.

C. ANNONCÉ MAIS SANS PREUVE (OU CONTREDIT PAR LE CODE)
- Correction de l'erreur Data Too Long, field len 65535, data len 110772 sur storeSettings.value : Non réalisée. La colonne storeSettings.value dans drizzle/schema.ts (ligne 98) et dans les migrations SQL est toujours de type TEXT (65 535 octets max), sans migration vers MEDIUMTEXT ou LONGTEXT.
- Mode "côte à côte" et blocs productGrid, countdownBanner, beforeAfter, faqAccordion, statsCounter dans l'éditeur GrapesJS Studio (AdminStudioVisualBuilder.tsx) : ces 5 blocs ont été ajoutés dans l'éditeur de blocs libres Propriétaire (OwnerCustomHomepageBlocksEditor.tsx / Home.tsx), et non comme blocs internes du canvas GrapesJS Studio, où le mode côte à côte est également absent.
- Exécution de transactions réelles sur les serveurs distants Stripe Test / PayPal Sandbox et vérification du tableau de bord Sentry externe : seules des simulations locales mockées ont été exécutées (aucune clé API externe présente dans le conteneur).

D. NON RÉALISÉ OU RESTANT À FAIRE
1. Créer et enregistrer dans scripts/apply-schema-migrations.mjs une migration SQL 0058 passant storeSettings.value et storeCmsPages.blocksJson de TEXT à MEDIUMTEXT (ou LONGTEXT) pour éliminer définitivement l'erreur Data Too Long (65535) sur les projets GrapesJS volumineux.
2. Persister en base de données et chiffrer (via AES-256-GCM) les clés API du Hub Fournisseurs (server/db/supplierHubStorage.ts) et brancher searchSupplierCatalog / importSupplierProductByUrl sur de vrais appels API fournisseurs au lieu du pool statique de 8 articles.
3. Appeler evaluateStoreHandoverDeliveryGate directement dans la procédure d'activation commerciale de la boutique (adminRouter.ts) pour empêcher toute ouverture commerciale tant que la livraison n'est pas signée.
4. Corriger les 4 lignes vides en fin de fichier signalées par git diff --check, commiter les 25 fichiers locaux et les pousser sur origin/main afin de synchroniser GitHub et Vercel avec l'état local d'AI Studio.
5. Ajouter la prise en charge de showHighlight dans DesignProfile et afficher l'état de rupture/promotion dans l'aperçu multi-écrans de OwnerStorefrontThemePicker.tsx.

--- ESTIMATION HONNÊTE DE L’AVANCEMENT GLOBAL ---
- Constructeur visuel : 82 %
- Espace propriétaire : 88 %
- Paiements BYOK : 85 %
- Recette commerciale : 75 % (100 % en tests simulés Vitest, 0 % exécuté contre les vraies APIs Stripe/PayPal en direct)
- Sécurité : 85 %
- Hub Fournisseurs : 60 % (UI, brouillons, calcul de marge et publication catalogue fonctionnels ; connexions et catalogue sourcing simulés en mémoire)
- Documentation : 85 % (présente dans le code mais non commitée sur GitHub pour les derniers ajouts)
- Performance : 78 % (lazy-loading et vendor chunks actifs, mais chunk principal index.js encore à 1.06 Mo minifié)
- Synchronisation Vercel / Google AI Studio / Cloud Run : 65 % (HEAD == origin/main sur 3c51cb7, mais 25 fichiers modifiés/créés dans AI Studio ne sont pas encore commités ni poussés)
- Projet global : 80 %
================================================================================
