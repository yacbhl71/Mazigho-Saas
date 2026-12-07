import { invokeLLM } from "../_core/llm";
import {
  AI_SITE_BRIEF_SCHEMA,
  AI_SITE_TREE_SCHEMA,
  type AiSiteBrief,
  type AiSiteTree,
  type GenerationAuditReport,
} from "../../shared/aiSiteWorkshop";

const LLM_REFINEMENT_TIMEOUT_MS = 2500;

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) => {
      const timer = setTimeout(() => reject(new Error(`LLM refinement timed out after ${timeoutMs}ms`)), timeoutMs);
      timer.unref?.();
    }),
  ]);
}

export async function generateAiSiteTree(brief: AiSiteBrief): Promise<{ tree: AiSiteTree; report: GenerationAuditReport }> {
  const validatedBrief = AI_SITE_BRIEF_SCHEMA.parse(brief);

  // Fallback templates based on project type or client name for robust deterministic generation
  const lowerName = validatedBrief.clientName.toLowerCase();
  const isYacithe = lowerName.includes("yacithé") || lowerName.includes("yacithe");
  const isAssociation = validatedBrief.projectType === "association";
  const isArtisan = validatedBrief.projectType === "artisan" || lowerName.includes("atelier") || lowerName.includes("céramique");

  let defaultTree: AiSiteTree;

  if (isYacithe || validatedBrief.projectType === "boutique_hybride") {
    defaultTree = {
      projectName: validatedBrief.clientName,
      projectType: "boutique_hybride",
      signature: validatedBrief.taglineOrSignature || "Une pause botanique, naturellement.",
      paletteHint: {
        primary: validatedBrief.primaryColorHex || "#123F2E",
        secondary: "#B9653E",
        background: "#F4EFE5",
      },
      pages: [
        {
          id: "page-home",
          title: "Accueil",
          slug: "/",
          description: "Page d'accueil sensorielle et sensorielle de YACITHÉ",
          blocks: [
            {
              id: "b1",
              type: "hero_banner",
              heading: "Une pause botanique, naturellement.",
              contentSummary: "Découvrez notre sélection de thés d'exception, rooibos et infusions florales façonnés pour le rituel de dégustation.",
              callToActionLabel: "Découvrir la collection",
              callToActionHref: "/catalogue",
            },
            {
              id: "b2",
              type: "product_collection_showcase",
              heading: "Nos familles botaniques",
              contentSummary: "Thés verts, thés blancs, rooibos boisés et infusions cueillies avec soin.",
              callToActionLabel: "Explorer les gammes",
              callToActionHref: "/catalogue",
            },
          ],
        },
        {
          id: "page-catalog",
          title: "Collection & Rituels",
          slug: "/catalogue",
          description: "Présentation de la gamme de thés et infusions en format conceptuel",
          blocks: [
            {
              id: "b3",
              type: "story_presentation",
              heading: "L'art de l'infusion",
              contentSummary: "Chaque création YACITHÉ associe des feuilles nobles, des fleurs séchées et des notes d'agrumes pour un moment de calme absolu.",
            },
            {
              id: "b4",
              type: "product_collection_showcase",
              heading: "Sélection de saison (Fictif)",
              contentSummary: "Rooibos Lueur de Cèdre, Thé vert Feuille Nomade, Infusion Jardin d’Atlas.",
            },
          ],
        },
        {
          id: "page-contact",
          title: "Contact & Boutiques",
          slug: "/contact",
          description: "Échangez avec notre atelier",
          blocks: [
            {
              id: "b5",
              type: "contact_footer",
              heading: "Rejoignez le rituel YACITHÉ",
              contentSummary: "Une question sur nos coffrets ou nos infusions ? Écrivez à notre comité de dégustation.",
              callToActionLabel: "Envoyer un message",
              callToActionHref: "#contact-form",
            },
          ],
        },
      ],
    };
  } else if (isAssociation) {
    defaultTree = {
      projectName: validatedBrief.clientName,
      projectType: "association",
      signature: validatedBrief.taglineOrSignature || "Ensemble pour la biodiversité locale.",
      paletteHint: {
        primary: validatedBrief.primaryColorHex || "#123F2E",
        secondary: "#809783",
        background: "#F4EFE5",
      },
      pages: [
        {
          id: "page-home",
          title: "Accueil",
          slug: "/",
          description: "Page principale de l'association",
          blocks: [
            {
              id: "b1",
              type: "hero_banner",
              heading: validatedBrief.clientName,
              contentSummary: validatedBrief.taglineOrSignature || "Agissons ensemble pour un avenir verdoyant et solidaire.",
              callToActionLabel: "Découvrir nos actions",
              callToActionHref: "/actions",
            },
            {
              id: "b2",
              type: "feature_grid",
              heading: "Nos piliers d'engagement",
              contentSummary: "Jardins partagés, ateliers pédagogiques et sensibilisation citoyenne.",
            },
          ],
        },
        {
          id: "page-actions",
          title: "Nos Actions",
          slug: "/actions",
          description: "Projets et calendrier",
          blocks: [
            {
              id: "b3",
              type: "story_presentation",
              heading: "Projets de quartier",
              contentSummary: "Découvrez nos implantations de vergers urbains et nos bourses aux graines.",
            },
          ],
        },
        {
          id: "page-contact",
          title: "Nous rejoindre",
          slug: "/contact",
          description: "Adhésion et bénévolat",
          blocks: [
            {
              id: "b4",
              type: "contact_footer",
              heading: "Devenez bénévole",
              contentSummary: "Participez à nos prochains chantiers participatifs au cœur de la ville.",
            },
          ],
        },
      ],
    };
  } else {
    // General-purpose fallback: keep the client's requested type even when
    // the brief does not have a dedicated deterministic template yet.
    defaultTree = {
      projectName: validatedBrief.clientName,
      projectType: validatedBrief.projectType,
      signature: validatedBrief.taglineOrSignature || "Créations façonnées à la main avec passion.",
      paletteHint: {
        primary: validatedBrief.primaryColorHex || "#B9653E",
        secondary: "#5B4638",
        background: "#F4EFE5",
      },
      pages: [
        {
          id: "page-home",
          title: "Accueil",
          slug: "/",
          description: "Vitrine de l'artisan",
          blocks: [
            {
              id: "b1",
              type: "hero_banner",
              heading: validatedBrief.clientName,
              contentSummary: validatedBrief.taglineOrSignature || "Pièces uniques et savoir-faire d'atelier.",
              callToActionLabel: "Voir les pièces",
              callToActionHref: "/atelier",
            },
            {
              id: "b2",
              type: "story_presentation",
              heading: "L'esprit de l'atelier",
              contentSummary: "Un travail patient de la matière, guidé par l'amour du geste juste et durable.",
            },
          ],
        },
        {
          id: "page-atelier",
          title: "L'Atelier & Œuvres",
          slug: "/atelier",
          description: "Galerie de créations",
          blocks: [
            {
              id: "b3",
              type: "product_collection_showcase",
              heading: "Galerie de pièces",
              contentSummary: "Séries limitées, commandes sur mesure et pièces d'exposition.",
            },
          ],
        },
        {
          id: "page-contact",
          title: "Contact",
          slug: "/contact",
          description: "Prendre rendez-vous ou commander",
          blocks: [
            {
              id: "b4",
              type: "contact_footer",
              heading: "Visiter l'atelier",
              contentSummary: "Sur rendez-vous du mardi au samedi. Écrivez-nous pour toute demande personnalisée.",
            },
          ],
        },
      ],
    };
  }

  // Try LLM enhancement if possible
  try {
    const prompt = `Tu es un architecte web et designer senior pour MAZIGHO Studio.
Génère une structure de site JSON conforme au schéma Zod demandé pour le brief suivant :
Client: ${validatedBrief.clientName}
Type: ${validatedBrief.projectType}
Tagline: ${validatedBrief.taglineOrSignature || "N/A"}
Ton: ${validatedBrief.toneAndStyle || "N/A"}
Notes: ${validatedBrief.customNotes || "N/A"}

Renvoie un JSON valide correspondant exactement à l'arborescence (pages, titres, slugs, blocs autorisés: hero_banner, story_presentation, feature_grid, product_collection_showcase, testimonials, cta_banner, contact_footer).`;

    const llmRes = await withTimeout(invokeLLM({
      model: "gemini-3-flash-preview",
      messages: [{ role: "user", content: prompt }],
      responseFormat: { type: "json_object" },
    }), LLM_REFINEMENT_TIMEOUT_MS);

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
      const validated = AI_SITE_TREE_SCHEMA.safeParse(parsed);
      if (validated.success) {
        // The operator's brief is authoritative for identity and classification.
        // Do not let an LLM relabel a site (e.g. site_vitrine -> artisan).
        defaultTree = {
          ...validated.data,
          projectName: validatedBrief.clientName,
          projectType: validatedBrief.projectType,
        };
      }
    }
  } catch (err) {
    console.warn("[AiSiteWorkshopGenerator] LLM refinement skipped, using deterministic structured template:", err);
  }

  // Build audit report
  const totalPages = defaultTree.pages.length;
  const totalBlocks = defaultTree.pages.reduce((acc, p) => acc + p.blocks.length, 0);
  const internalLinks = defaultTree.pages.map(p => p.slug);

  const report: GenerationAuditReport = {
    pagesCreatedCount: totalPages,
    blocksUsedCount: totalBlocks,
    generatedContentSummary: `Génération réussie pour « ${defaultTree.projectName} » (${defaultTree.projectType}) : ${totalPages} page(s) structurée(s) avec ${totalBlocks} blocs MAZIGHO validés.`,
    missingOrPlaceholderImages: [
      "Image hero principale (en attente de visuel éditorial)",
      "Photographies de collection / galerie (visuels provisoires Unsplash / SVG)",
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
      "Valider la pertinence de l'arborescence avec l'opérateur",
      "Vérifier la conformité de la charte graphique et du ton",
      "Confirmer qu'aucune donnée commerciale réelle n'est active",
    ],
  };

  return { tree: defaultTree, report };
}
