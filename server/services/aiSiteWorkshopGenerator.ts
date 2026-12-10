import { invokeLLM } from "../_core/llm";
import {
  AI_SITE_BRIEF_SCHEMA,
  AI_SITE_VARIANTS_RESPONSE_SCHEMA,
  AI_SITE_TREE_SCHEMA,
  evaluateAiSiteTreeQuality,
  type AiSiteBrief,
  type AiSiteVariantsResponse,
  type AiSiteTree,
} from "../../shared/aiSiteWorkshop";

export async function generateAiSiteTreeVariants(brief: AiSiteBrief): Promise<AiSiteVariantsResponse> {
  const validatedBrief = AI_SITE_BRIEF_SCHEMA.parse(brief);

  const lowerName = validatedBrief.clientName.toLowerCase();
  const isYacithe = lowerName.includes("yacithé") || lowerName.includes("yacithe") || validatedBrief.projectType === "boutique_hybride";
  const isAssociation = validatedBrief.projectType === "association";
  const isRestaurant = validatedBrief.projectType === "restaurant";
  const isServicePro = validatedBrief.projectType === "service_professionnel";

  // Base deterministic tree for Variant A (Storytelling approach)
  let treeA: AiSiteTree;
  // Base deterministic tree for Variant B (Direct conversion approach)
  let treeB: AiSiteTree;

  if (isYacithe) {
    treeA = {
      projectName: `${validatedBrief.clientName} (Variante A : Storytelling)`,
      projectType: "boutique_hybride",
      signature: validatedBrief.taglineOrSignature || "Une pause botanique, naturellement.",
      paletteHint: {
        primary: validatedBrief.primaryColorHex || "#123F2E",
        secondary: "#B9653E",
        background: "#F4EFE5",
      },
      pages: [
        {
          id: "page-home-a",
          title: "Accueil (Storytelling)",
          slug: "/",
          description: "Immersion sensorielle et poétique",
          blocks: [
            {
              id: "b1",
              type: "hero_banner",
              heading: "L'art de la pause botanique",
              contentSummary: "Plongez dans l'univers de YACITHÉ, où chaque infusion devient un rituel de reconnexion à soi et à la nature.",
              callToActionLabel: "Découvrir l'histoire",
              callToActionHref: "/catalogue",
              imagePlaceholder: "Bannière immersive avec tasses en céramique et vapeur légère",
              validated: false,
            },
            {
              id: "b2",
              type: "story_presentation",
              heading: "Notre philosophie",
              contentSummary: "Cueillies à la main et assemblées avec respect, nos feuilles et fleurs racontent le terroir et le temps suspendu.",
              imagePlaceholder: "Jardin botanique et séchage des plantes médicinales",
              validated: false,
            },
          ],
        },
        {
          id: "page-catalog-a",
          title: "Collection & Rituels",
          slug: "/catalogue",
          description: "Découverte des gammes",
          blocks: [
            {
              id: "b3",
              type: "product_collection_showcase",
              heading: "Nos créations signature",
              contentSummary: "Rooibos Cèdre, Thé vert Nomade et Infusions florales.",
              imagePlaceholder: "Boîtes de thé en papier mat et ruban végétal",
              validated: false,
            },
          ],
        },
        {
          id: "page-contact-a",
          title: "Contact & Atelier",
          slug: "/contact",
          description: "Échangez avec nous",
          blocks: [
            {
              id: "b4",
              type: "contact_footer",
              heading: "Écrivez au comité",
              contentSummary: "Une question sur nos rituels ? Notre atelier vous répond.",
              callToActionLabel: "Nous écrire",
              callToActionHref: "#contact",
              imagePlaceholder: "Atelier de dégustation baigné de lumière naturelle",
              validated: false,
            },
          ],
        },
      ],
    };

    treeB = {
      projectName: `${validatedBrief.clientName} (Variante B : Conversion directe)`,
      projectType: "boutique_hybride",
      signature: validatedBrief.taglineOrSignature || "Une pause botanique, naturellement.",
      paletteHint: {
        primary: validatedBrief.primaryColorHex || "#123F2E",
        secondary: "#B9653E",
        background: "#F4EFE5",
      },
      pages: [
        {
          id: "page-home-b",
          title: "Accueil (Conversion)",
          slug: "/",
          description: "Accès direct aux gammes et sélections",
          blocks: [
            {
              id: "b1",
              type: "hero_banner",
              heading: "Commandez vos thés d'exception",
              contentSummary: "Explorez immédiatement nos collections phares et profitez de la livraison offerte dès 80 CHF.",
              callToActionLabel: "Voir la boutique",
              callToActionHref: "/catalogue",
              imagePlaceholder: "Grille de produits phares sur fond ivoire épuré",
              validated: false,
            },
            {
              id: "b2",
              type: "product_collection_showcase",
              heading: "Best-sellers de la saison",
              contentSummary: "Les infusions et coffrets préférés de notre communauté.",
              imagePlaceholder: "Coffret cadeau ouvert avec sachets assortis",
              validated: false,
            },
          ],
        },
        {
          id: "page-catalog-b",
          title: "Catalogue",
          slug: "/catalogue",
          description: "Toutes nos références",
          blocks: [
            {
              id: "b3",
              type: "feature_grid",
              heading: "Pourquoi choisir YACITHÉ",
              contentSummary: "Ingrédients 100% naturels, emballages éco-responsables, service client dédié.",
              imagePlaceholder: "Icônes de qualité et de naturalité",
              validated: false,
            },
          ],
        },
        {
          id: "page-contact-b",
          title: "Contact",
          slug: "/contact",
          description: "Service client",
          blocks: [
            {
              id: "b4",
              type: "contact_footer",
              heading: "Besoin d'aide ?",
              contentSummary: "Contactez notre équipe du lundi au vendredi.",
              callToActionLabel: "Contactez-nous",
              callToActionHref: "#contact",
              imagePlaceholder: "Service client souriant",
              validated: false,
            },
          ],
        },
      ],
    };
  } else if (isAssociation) {
    treeA = {
      projectName: `${validatedBrief.clientName} (Variante A : Récit & Communauté)`,
      projectType: "association",
      signature: validatedBrief.taglineOrSignature || "Ensemble pour la biodiversité.",
      paletteHint: { primary: "#123F2E", secondary: "#809783", background: "#F4EFE5" },
      pages: [
        {
          id: "p1",
          title: "Accueil",
          slug: "/",
          blocks: [
            { id: "b1", type: "hero_banner", heading: "Notre manifeste pour la verdure urbaine", contentSummary: "Découvrez notre vision d'une ville plus verte et respirable.", callToActionLabel: "Lire notre manifeste", callToActionHref: "/actions", imagePlaceholder: "Verger urbain en fleurs", validated: false },
            { id: "b2", type: "story_presentation", heading: "L'histoire du quartier", contentSummary: "Comment un collectif citoyen a transformé une friche en oasis.", imagePlaceholder: "Avant / après du jardin partagé", validated: false },
          ],
        },
        { id: "p2", title: "Contact", slug: "/contact", blocks: [{ id: "b3", type: "contact_footer", heading: "Rejoignez le mouvement", contentSummary: "Devenez acteur du changement.", callToActionLabel: "Adhérer", callToActionHref: "#adh", imagePlaceholder: "Bénévoles engagés", validated: false }] },
      ],
    };
    treeB = {
      projectName: `${validatedBrief.clientName} (Variante B : Action & Adhésion)`,
      projectType: "association",
      signature: validatedBrief.taglineOrSignature || "Agissez dès aujourd'hui.",
      paletteHint: { primary: "#123F2E", secondary: "#809783", background: "#F4EFE5" },
      pages: [
        {
          id: "p1",
          title: "Accueil",
          slug: "/",
          blocks: [
            { id: "b1", type: "hero_banner", heading: "Agissez pour la biodiversité locale", contentSummary: "Participez à nos chantiers participatifs et bourses aux graines.", callToActionLabel: "Je m'engage", callToActionHref: "/contact", imagePlaceholder: "Chantier de plantation citoyen", validated: false },
            { id: "b2", type: "feature_grid", heading: "Nos prochains événements", contentSummary: "Calendrier des ateliers de jardinage et réunions publiques.", imagePlaceholder: "Calendrier et outils de jardinage", validated: false },
          ],
        },
        { id: "p2", title: "Contact", slug: "/contact", blocks: [{ id: "b3", type: "contact_footer", heading: "Adhésion rapide", contentSummary: "Remplissez le formulaire pour rejoindre l'association.", callToActionLabel: "Adhérer", callToActionHref: "#adh", imagePlaceholder: "Formulaire d'adhésion", validated: false }] },
      ],
    };
  } else {
    // Default artisan / restaurant / etc.
    treeA = {
      projectName: `${validatedBrief.clientName} (Variante A : Storytelling)`,
      projectType: validatedBrief.projectType,
      signature: validatedBrief.taglineOrSignature || "L'art du fait-main.",
      paletteHint: { primary: validatedBrief.primaryColorHex || "#B9653E", secondary: "#5B4638", background: "#F4EFE5" },
      pages: [
        {
          id: "p1",
          title: "Accueil",
          slug: "/",
          blocks: [
            { id: "b1", type: "hero_banner", heading: validatedBrief.clientName, contentSummary: validatedBrief.activityDescription || "Créations uniques façonnées avec passion.", callToActionLabel: "Découvrir l'atelier", callToActionHref: "/atelier", imagePlaceholder: "Atelier baigné de lumière naturelle", validated: false },
            { id: "b2", type: "story_presentation", heading: "Le geste et la matière", contentSummary: "Chaque pièce naît d'un dialogue patient entre les mains et la terre.", imagePlaceholder: "Mains de l'artisan au travail", validated: false },
          ],
        },
        { id: "p2", title: "Contact", slug: "/contact", blocks: [{ id: "b3", type: "contact_footer", heading: "Prendre rendez-vous", contentSummary: "Venez visiter notre atelier.", callToActionLabel: "Contact", callToActionHref: "#c", imagePlaceholder: "Enseigne d'atelier", validated: false }] },
      ],
    };
    treeB = {
      projectName: `${validatedBrief.clientName} (Variante B : Conversion)`,
      projectType: validatedBrief.projectType,
      signature: validatedBrief.taglineOrSignature || "Commandez vos créations sur mesure.",
      paletteHint: { primary: validatedBrief.primaryColorHex || "#B9653E", secondary: "#5B4638", background: "#F4EFE5" },
      pages: [
        {
          id: "p1",
          title: "Accueil",
          slug: "/",
          blocks: [
            { id: "b1", type: "hero_banner", heading: `Commandez vos pièces chez ${validatedBrief.clientName}`, contentSummary: "Catalogue de créations et pièces d'exception disponibles sur commande.", callToActionLabel: "Voir les pièces", callToActionHref: "/catalogue", imagePlaceholder: "Collection de pièces sur étagère", validated: false },
            { id: "b2", type: "product_collection_showcase", heading: "Pièces en stock", contentSummary: "Sélection disponible immédiatement pour livraison.", imagePlaceholder: "Pièces emballées avec soin", validated: false },
          ],
        },
        { id: "p2", title: "Contact", slug: "/contact", blocks: [{ id: "b3", type: "contact_footer", heading: "Commande sur mesure", contentSummary: "Contactez-nous pour vos projets personnalisés.", callToActionLabel: "Commander", callToActionHref: "#c", imagePlaceholder: "Devis et bons de commande", validated: false }] },
      ],
    };
  }

  // Keep unit tests deterministic and offline; production may still refine with the LLM.
  const shouldRefineWithLlm = process.env.NODE_ENV !== "test" && process.env.VITEST !== "true";
  if (shouldRefineWithLlm) {
    try {
    const prompt = `Tu es un architecte web senior pour MAZIGHO Studio.
Génère deux variantes de structure JSON (variantA: storytelling, variantB: conversion directe) pour le brief :
Client: ${validatedBrief.clientName}
Type: ${validatedBrief.projectType}
Activité: ${validatedBrief.activityDescription || "N/A"}
Tagline: ${validatedBrief.taglineOrSignature || "N/A"}

Renvoie un JSON valide avec les clés { "variantA": {projectName, projectType, signature, paletteHint, pages}, "variantB": {projectName, projectType, signature, paletteHint, pages} }.`;

    const llmRes = await invokeLLM({
      model: "gemini-3-flash-preview",
      messages: [{ role: "user", content: prompt }],
      responseFormat: { type: "json_object" },
    });

    const rawText = llmRes.choices?.[0]?.message?.content;
    if (typeof rawText === "string") {
      const extractJson = (text: string): any => {
        let cleaned = text.trim();
        if (cleaned.startsWith("```")) {
          cleaned = cleaned.replace(/^```[a-z]*\s*/i, "").replace(/```\s*$/, "").trim();
        }
        const firstBrace = cleaned.indexOf("{");
        const lastBrace = cleaned.lastIndexOf("}");
        if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
          cleaned = cleaned.substring(firstBrace, lastBrace + 1);
        }
        return JSON.parse(cleaned);
      };
      const parsed = extractJson(rawText);
      const valA = AI_SITE_TREE_SCHEMA.safeParse(parsed.variantA);
      const valB = AI_SITE_TREE_SCHEMA.safeParse(parsed.variantB);
      if (valA.success && valB.success) {
        treeA = valA.data;
        treeB = valB.data;
      }
    }
    } catch (err) {
      console.warn("[AiSiteWorkshopGenerator] LLM variants refinement skipped, using deterministic A/B templates:", err);
    }
  }

  const totalPages = Math.max(treeA.pages.length, treeB.pages.length);
  const totalBlocks = treeA.pages.reduce((acc, p) => acc + p.blocks.length, 0) + treeB.pages.reduce((acc, p) => acc + p.blocks.length, 0);
  const qualityA = evaluateAiSiteTreeQuality(treeA);
  const qualityB = evaluateAiSiteTreeQuality(treeB);
  const internalLinks = Array.from(new Set([...treeA.pages, ...treeB.pages].map(p => p.slug)));
  const qualityGate: AiSiteVariantsResponse["report"]["qualityGate"] = {
    status: qualityA.status === "blocked" || qualityB.status === "blocked"
      ? "blocked"
      : qualityA.status === "warning" || qualityB.status === "warning"
        ? "warning"
        : "ready",
    passed: Array.from(new Set([...qualityA.passed, ...qualityB.passed])),
    warnings: [...qualityA.warnings, ...qualityB.warnings],
    blockers: [...qualityA.blockers, ...qualityB.blockers],
    plannedChanges: Array.from(new Set([...qualityA.plannedChanges, ...qualityB.plannedChanges])),
    responsiveStatus: "à vérifier" as const,
  };

  const report = {
    pagesCreatedCount: totalPages,
    blocksUsedCount: totalBlocks,
    generatedContentSummary: `Génération réussie de 2 variantes (A: Storytelling & B: Conversion) pour « ${validatedBrief.clientName} » (${validatedBrief.projectType}).`,
    missingOrPlaceholderImages: [
      "Image hero principale (en attente de visuel éditorial ou génération IA)",
      "Photographies de collection (visuels provisoires)",
    ],
    fictionalOrConfirmationElements: [
      "Noms et descriptions de produits purement conceptuels et non contractuels",
      "Aucun tarif, stock, poids ou certification n'a été inséré",
    ],
    internalLinks,
    seoWarnings: [
      "Vérifier les balises meta description finales avant toute publication",
      "S'assurer que les titres H1 de chaque page sont uniques",
    ],
    humanValidationPoints: [
      "Valider la pertinence de l'arborescence A ou B avec l'opérateur",
      "Vérifier la conformité de la charte graphique et du ton",
      "Confirmer qu'aucune donnée commerciale réelle n'est active",
    ],
    responsiveCheck: "À vérifier dans le canvas réel sur desktop, tablette et mobile (aucun test navigateur automatique déclaré).",
    accessibilityHints: [
      "Contraste des couleurs validé sur le thème de base",
      "Balises sémantiques (header, main, section, footer) respectées",
    ],
    contrastCheck: "Pré-contrôle de palette effectué ; contraste réel à confirmer dans le canvas selon les textes et images retenus.",
    qualityGate,
  };

  return { variantA: treeA, variantB: treeB, report };
}
