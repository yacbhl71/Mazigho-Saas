# Feuille de Route — Constructeur Visuel MAZIGHO 2.0 (100 % Terminé)

Cette feuille de route structure toutes les améliorations livrées pour faire du **Constructeur Visuel** (Panneau Propriétaire & MAZIGHO Studio) un outil de niveau Shopify / Webflow, 100 % isolé par boutique et sans risque technique pour les commerçants.

---

## ✅ Phase 1 — Consolidation & Fiabilisation (Terminé)
*Objectif : Assurer que tous les onglets existants du Constructeur Visuel lisent et écrivent exactement les mêmes données sans perte.*

1. **Synchronisation sans perte du Glisser-Déposer (`OwnerStorefrontThemePicker.tsx`)**
   - Conservation des blocs libres existants (`profile.textBanners`) lors de l’enregistrement de l’ordre des sections (`homeOrder`).
   - Alignement des clés de sections entre `OwnerStorefrontThemePicker`, `OwnerCustomHomepageBlocksEditor` et `Home.tsx` (`highlight`, `reassurance`, `discovery`, `story`, `testimonials`, `editorial`, `featured` + tous les blocs libres `text:<id>`).
   - Connexion du bouton « Œil » (Visibilité) du Glisser-Déposer aux vrais booléens du profil (`showReassurance`, `showDiscovery`, `showStory`, `showTestimonials`, `showEditorial`, `showFeatured`).
2. **Branchement serveur de l’onglet « Styles & Polices »**
   - Connexion du bouton « Appliquer les styles » aux mutations tRPC (`saveStorefrontStyles`, `saveStorefrontPalette`, `saveStorefrontCustomColors`) pour persister immédiatement les choix en base de données (`storeSettings`).
3. **Aperçu Multi-Écrans branché aux vraies données de la boutique**
   - Simulation Ordinateur / Tablette / Mobile branchée sur le vrai `DesignProfile`, les vraies catégories et les vrais produits actifs de la boutique.

---

## ✅ Phase 2 — Confort d’Édition & Productivité (« Split-Screen » & Presets) (Terminé)
*Objectif : Faire gagner un maximum de temps au commerçant et supprimer l’édition à l’aveugle.*

1. **Mode Édition « Côte à Côte » (Split-Screen en Temps Réel)**
   - Colonne de gauche : les contrôles et formulaires du bloc sélectionné.
   - Colonne de droite : l’aperçu visuel interactif (avec bascule **Mobile 375px / Tablette 768px / Desktop 1440px**) mis à jour en direct à chaque frappe clavier.
2. **Interaction « Click-to-Edit » (Cliquer pour modifier)**
   - Cliquer directement sur un bloc dans l’aperçu visuel cible et fait défiler automatiquement le formulaire d’édition correspondant à gauche.
3. **Duplication en 1 clic & Bibliothèque de Modèles (« Presets » de blocs)**
   - Bouton **« Dupliquer »** sur chaque bloc libre dans `OwnerCustomHomepageBlocksEditor`.
   - Sélecteur de **6 modèles pré-remplis en 1 clic** (*Lancement de Collection*, *Offre Flash / Compte à rebours*, *Sélection Produits Phares*, *Comparateur Avant / Après*, *Questions Fréquentes (FAQ)*, *Chiffres Clés & Engagements*).

---

## ✅ Phase 3 — Nouveaux Formats de Blocs Libres (Orientés Vente & Conversion) (Terminé)
*Objectif : Transformer les blocs libres éditoriaux en véritables leviers de vente sur la page d’accueil.*

Extension du schéma `HomeTextBanner` (`useDesignProfile.ts`, `server/db.ts`, `server/ownerRouter.ts`, `OwnerCustomHomepageBlocksEditor.tsx`, `Home.tsx`, `OwnerStorefrontThemePicker.tsx`) avec **5 nouveaux layouts** :

1. **Format `productGrid` (« Sélection Produits / Mini-Collection »)**
   - Sélection de 2 à 4 produits précis du catalogue de la boutique affichés avec photo, prix dynamique, prix barré promo et lien direct.
2. **Format `countdownBanner` (« Compte à rebours / Offre limitée »)**
   - Bannière promotionnelle avec date et heure de fin (`countdownEndsAt`), affichant un compteur temps réel (`Jours : Heures : Minutes : Secondes`).
3. **Format `beforeAfter` (« Curseur Avant / Après »)**
   - Deux images superposées (`imageUrl` & `secondaryImageUrl`) avec libellés personnalisables (`beforeLabel`, `afterLabel`) et curseur glissant interactif.
4. **Format `faqAccordion` (« Questions Fréquentes »)**
   - Accordéon interactif de questions/réponses (`faqItems`) sur l’accueil pour lever les freins à l’achat.
5. **Format `statsCounter` (« Chiffres Clés & Preuve Sociale »)**
   - Bandeau d’indicateurs clés (`statItems`) pour mettre en valeur les chiffres marquants de la boutique.

---

## ✅ Phase 4 — Sécurité d’Édition : Mode Brouillon, Historique & Score Qualité (Terminé)
*Objectif : Permettre de modifier une boutique déjà ouverte en toute sérénité.*

1. **Séparation « Brouillon » vs « Publié en direct »**
   - Enregistrement d’un brouillon privé (`saveCustomHomepageBlocksDraft` / `getCustomHomepageBlocksDraft`) sans impacter les visiteurs publics, et publication en 1 clic.
2. **Historique des 5 dernières versions (Bouton « Restaurer »)**
   - Sauvegarde automatique des 5 derniers snapshots du `DesignProfile` par boutique (`getDesignProfileHistory` & `restoreDesignProfileVersion`) avec horodatage et restauration en 1 clic.
3. **Score de Qualité Visuelle & Accessibilité (0–100 %)**
   - Calcul en temps réel du score de qualité visuelle dans `OwnerCustomHomepageBlocksEditor` avec alertes ciblées (lien de bouton manquant, texte alternatif d’image manquant, éléments requis par format).

---

## ✅ Phase 5 — Performance & Mobile-First (Terminé)
*Objectif : Garantir un chargement ultra-rapide et un cadrage parfait sur smartphone.*

1. **Visibilité conditionnelle par appareil (`visibilityDevice`)**
   - Option par bloc libre : *« Tous les écrans »*, *« Mobile uniquement »* ou *« Ordinateur uniquement »*.
2. **Point Focal d’image (`imageFocalPoint`)**
   - Choix du point focal (*Centré*, *Haut*, *Bas*) appliqué au cadrage CSS (`object-center`, `object-top`, `object-bottom`) pour éviter les visuels mal recadrés sur écran mobile.
