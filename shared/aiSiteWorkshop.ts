import { z } from "zod";

export const PROJECT_TYPES = [
  "site_vitrine",
  "association",
  "artisan",
  "restaurant",
  "service_professionnel",
  "boutique",
  "portfolio",
  "evenement",
  "institutionnel",
  "boutique_hybride",
] as const;

export type ProjectType = (typeof PROJECT_TYPES)[number];

export const AI_SITE_BRIEF_SCHEMA = z.object({
  clientName: z.string().trim().min(2).max(120),
  projectType: z.enum(PROJECT_TYPES),
  activityDescription: z.string().trim().max(500).optional(),
  targetAudience: z.string().trim().max(250).optional(),
  toneAndStyle: z.string().trim().max(250).optional(),
  primaryColorHex: z.string().regex(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/).optional(),
  taglineOrSignature: z.string().trim().max(200).optional(),
  desiredPagesCount: z.number().int().min(1).max(8).optional(),
  desiredFeatures: z.array(z.string()).optional(),
  visualStyleNotes: z.string().max(500).optional(),
  customNotes: z.string().trim().max(1000).optional(),
});

export type AiSiteBrief = z.infer<typeof AI_SITE_BRIEF_SCHEMA>;

export const AUTHORIZED_BLOCK_TYPES = [
  "hero_banner",
  "story_presentation",
  "feature_grid",
  "product_collection_showcase",
  "testimonials",
  "cta_banner",
  "contact_footer",
] as const;

export type AuthorizedBlockType = (typeof AUTHORIZED_BLOCK_TYPES)[number];

export const PAGE_NODE_SCHEMA = z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(120),
  slug: z.string().min(1).max(120),
  description: z.string().max(250).optional(),
  blocks: z.array(
    z.object({
      id: z.string().min(1),
      type: z.enum(AUTHORIZED_BLOCK_TYPES),
      heading: z.string().max(160),
      contentSummary: z.string().max(600),
      callToActionLabel: z.string().max(60).optional(),
      callToActionHref: z.string().max(120).optional(),
      imagePlaceholder: z.string().max(250).optional(),
      imageUrl: z.string().url().optional(),
      imageGenerated: z.boolean().optional(),
      validated: z.boolean().optional(),
    })
  ).min(1).max(8),
});

export type PageNode = z.infer<typeof PAGE_NODE_SCHEMA>;

export const AI_SITE_TREE_SCHEMA = z.object({
  projectName: z.string().min(2).max(120),
  projectType: z.enum(PROJECT_TYPES),
  signature: z.string().max(200).optional(),
  paletteHint: z.object({
    primary: z.string(),
    secondary: z.string(),
    background: z.string(),
  }),
  pages: z.array(PAGE_NODE_SCHEMA).min(1).max(8),
});

export type AiSiteTree = z.infer<typeof AI_SITE_TREE_SCHEMA>;

export type QualityGateIssue = {
  code: string;
  message: string;
  path?: string;
};

export type QualityGateResult = {
  status: "ready" | "warning" | "blocked";
  passed: string[];
  warnings: QualityGateIssue[];
  blockers: QualityGateIssue[];
  plannedChanges: string[];
  responsiveStatus: "à vérifier";
};

const HEX_COLOR_PATTERN = /^#(?:[A-Fa-f0-9]{3}|[A-Fa-f0-9]{6})$/;
const DANGEROUS_CONTENT_PATTERN = /<\/?(script|iframe|object|embed|form)\b|\bon(?:error|load|click|mouseover)\s*=|javascript\s*:/i;
const UNVERIFIED_COMMERCIAL_PATTERN = /\b(?:\d+(?:[.,]\d{1,2})?\s?(?:CHF|€|EUR)|stock disponible|disponible immédiatement|certifi(?:é|ée|és|ées)|100\s*%\s*naturel|livraison offerte)\b/i;

function relativeLuminance(hex: string): number {
  const normalized = hex.length === 4
    ? hex.slice(1).split("").map((value) => `${value}${value}`).join("")
    : hex.slice(1);
  const channels = [0, 2, 4].map((index) => parseInt(normalized.slice(index, index + 2), 16) / 255);
  const linear = channels.map((channel) => channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrastRatio(first: string, second: string): number {
  const firstLuminance = relativeLuminance(first);
  const secondLuminance = relativeLuminance(second);
  const lighter = Math.max(firstLuminance, secondLuminance);
  const darker = Math.min(firstLuminance, secondLuminance);
  return (lighter + 0.05) / (darker + 0.05);
}

function isSafeImageUrl(value: string): boolean {
  return /^(?:https?:\/\/|data:image\/|blob:)/i.test(value.trim());
}

/**
 * Pure pre-import validation. It intentionally does not claim browser-responsive
 * validation: that remains a human/browser check in the canvas.
 */
export function evaluateAiSiteTreeQuality(tree: AiSiteTree): QualityGateResult {
  const blockers: QualityGateIssue[] = [];
  const warnings: QualityGateIssue[] = [];
  const passed: string[] = [];
  const plannedChanges = [
    "Sanitiser les textes, URLs et couleurs avant l’insertion dans le canvas.",
    "Vérifier le rendu réel sur desktop, tablette et mobile dans le canvas.",
  ];
  const addBlocker = (code: string, message: string, path?: string) => blockers.push({ code, message, path });
  const addWarning = (code: string, message: string, path?: string) => warnings.push({ code, message, path });

  const pageSlugs = new Set(tree.pages.map((page) => page.slug));
  const seenSlugs = new Set<string>();
  const pageIds = new Set<string>();
  for (let pageIndex = 0; pageIndex < tree.pages.length; pageIndex += 1) {
    const page = tree.pages[pageIndex];
    const pagePath = `pages[${pageIndex}]`;
    if (pageIds.has(page.id)) addBlocker("duplicate_page_id", `Identifiant de page dupliqué : ${page.id}.`, pagePath);
    pageIds.add(page.id);
    if (seenSlugs.has(page.slug)) addBlocker("duplicate_slug", `Slug de page dupliqué : ${page.slug}.`, pagePath);
    seenSlugs.add(page.slug);
    if (!page.title.trim()) addBlocker("empty_page_title", "Le titre de page est vide.", pagePath);
    if (!page.blocks.length) addBlocker("empty_page", "La page ne contient aucun bloc.", pagePath);

    for (let blockIndex = 0; blockIndex < page.blocks.length; blockIndex += 1) {
      const block = page.blocks[blockIndex];
      const blockPath = `${pagePath}.blocks[${blockIndex}]`;
      if (!block.heading.trim()) addBlocker("empty_heading", "Le titre de section est vide.", blockPath);
      if (!block.contentSummary.trim()) addBlocker("empty_content", "Le contenu de section est vide.", blockPath);
      if (block.validated !== true) addBlocker("human_validation_required", "Validation humaine explicite requise pour ce bloc avant import.", blockPath);
      if (!block.imageUrl && !block.imagePlaceholder) {
        addWarning("missing_image", "Aucune image ni placeholder explicite.", blockPath);
      } else if (!block.imageUrl) {
        addWarning("placeholder_image", "Image encore au stade de placeholder.", blockPath);
      }
      if (block.imageUrl && !isSafeImageUrl(block.imageUrl)) {
        addBlocker("unsafe_image_url", "URL d’image non autorisée : seuls HTTP(S), data:image et blob sont acceptés.", `${blockPath}.imageUrl`);
      }
      const searchableContent = [block.heading, block.contentSummary, block.callToActionLabel || "", block.imagePlaceholder || ""].join(" ");
      if (DANGEROUS_CONTENT_PATTERN.test(searchableContent)) {
        addBlocker("dangerous_content", "Contenu HTML, script ou attribut dangereux détecté.", blockPath);
      }
      if (UNVERIFIED_COMMERCIAL_PATTERN.test(searchableContent)) {
        addWarning("commercial_claim_review", "Affirmation commerciale à confirmer avec une donnée réelle avant publication.", blockPath);
      }
      if (block.callToActionHref) {
        const href = block.callToActionHref.trim();
        const isFragment = href.startsWith("#") && href.length > 1;
        const isInternal = href.startsWith("/") && !href.startsWith("//");
        if (!isFragment && !isInternal) {
          addBlocker("unsafe_link", `Lien non autorisé : ${href}.`, `${blockPath}.callToActionHref`);
        } else if (isInternal && !pageSlugs.has(href)) {
          addBlocker("unknown_internal_link", `Lien interne sans page correspondante : ${href}.`, `${blockPath}.callToActionHref`);
        } else if (isFragment) {
          addWarning("fragment_link_review", `Ancre à vérifier dans le canvas : ${href}.`, `${blockPath}.callToActionHref`);
        }
      }
    }
  }

  const colors = [
    ["paletteHint.primary", tree.paletteHint.primary],
    ["paletteHint.secondary", tree.paletteHint.secondary],
    ["paletteHint.background", tree.paletteHint.background],
  ] as const;
  for (const [path, value] of colors) {
    if (!HEX_COLOR_PATTERN.test(value)) addBlocker("invalid_color", `Couleur HEX invalide : ${value}.`, path);
  }
  if (colors.every(([, value]) => HEX_COLOR_PATTERN.test(value))) {
    const ratio = contrastRatio(tree.paletteHint.primary, tree.paletteHint.background);
    if (ratio < 4.5) {
      addWarning("low_contrast", `Contraste primaire/fond insuffisant pour un texte courant (${ratio.toFixed(2)}:1 ; cible 4.5:1).`, "paletteHint");
    } else {
      passed.push(`Contraste primaire/fond de base acceptable (${ratio.toFixed(2)}:1)`);
    }
  }
  if (tree.pages.length > 0 && tree.pages.every((page) => page.title.trim() && page.blocks.every((block) => block.heading.trim() && block.contentSummary.trim()))) {
    passed.push("Pages, titres de sections et contenus non vides");
  }
  if (new Set(tree.pages.map((page) => page.slug)).size === tree.pages.length) passed.push("Slugs de pages uniques");
  if (colors.every(([, value]) => HEX_COLOR_PATTERN.test(value))) passed.push("Palette HEX valide");
  if (!blockers.some((issue) => issue.code === "dangerous_content" || issue.code === "unsafe_link")) passed.push("Aucun script, iframe ou lien dangereux détecté");
  passed.push("Contrôle responsive réel réservé à la vérification du canvas");

  return {
    status: blockers.length ? "blocked" : warnings.length ? "warning" : "ready",
    passed,
    warnings,
    blockers,
    plannedChanges,
    responsiveStatus: "à vérifier",
  };
}

export const AI_SITE_VARIANTS_RESPONSE_SCHEMA = z.object({
  variantA: AI_SITE_TREE_SCHEMA, // Storytelling approach
  variantB: AI_SITE_TREE_SCHEMA, // Direct conversion approach
  report: z.object({
    pagesCreatedCount: z.number().int().nonnegative(),
    blocksUsedCount: z.number().int().nonnegative(),
    generatedContentSummary: z.string(),
    missingOrPlaceholderImages: z.array(z.string()),
    fictionalOrConfirmationElements: z.array(z.string()),
    internalLinks: z.array(z.string()),
    seoWarnings: z.array(z.string()),
    humanValidationPoints: z.array(z.string()),
    responsiveCheck: z.string(),
    accessibilityHints: z.array(z.string()),
    contrastCheck: z.string(),
    qualityGate: z.object({
      status: z.enum(["ready", "warning", "blocked"]),
      passed: z.array(z.string()),
      warnings: z.array(z.object({ code: z.string(), message: z.string(), path: z.string().optional() })),
      blockers: z.array(z.object({ code: z.string(), message: z.string(), path: z.string().optional() })),
      plannedChanges: z.array(z.string()),
      responsiveStatus: z.literal("à vérifier"),
    }),
  }),
});

export type AiSiteVariantsResponse = z.infer<typeof AI_SITE_VARIANTS_RESPONSE_SCHEMA>;
export type GenerationAuditReport = AiSiteVariantsResponse["report"];

export const SAMPLE_BRIEFS: Record<string, AiSiteBrief> = {
  yacithe: {
    clientName: "YACITHÉ",
    projectType: "boutique_hybride",
    activityDescription: "Maison de thés d'exception, rooibos et infusions botaniques.",
    taglineOrSignature: "Une pause botanique, naturellement.",
    targetAudience: "Amateurs de thés d'exception, d'infusions et de rituels de dégustation.",
    toneAndStyle: "Premium, botanique, chaleureux et sensoriel.",
    primaryColorHex: "#123F2E",
    desiredPagesCount: 3,
    desiredFeatures: ["Catalogue de thés", "Formulaire de contact", "Galerie d'infusion"],
    visualStyleNotes: "Papier mat, teintes vertes profondes et ivoire naturel.",
    customNotes: "Gamme de thés et infusions botaniques, coffrets cadeaux, présentation poétique sans prix ni stocks réels.",
  },
  artisan: {
    clientName: "Atelier Céramique Solis",
    projectType: "artisan",
    activityDescription: "Création de pièces uniques en céramique façonnées à la main en Provence.",
    taglineOrSignature: "L'art de la terre, façonné à la main.",
    targetAudience: "Amateurs d'art de la table et de décoration épurée.",
    toneAndStyle: "Chaleureux, minéral, authentique et élégant.",
    primaryColorHex: "#B9653E",
    desiredPagesCount: 3,
    desiredFeatures: ["Galerie d'atelier", "Ateliers découverte", "Contact et accès"],
    visualStyleNotes: "Ton terracotta et terre cuite, mise en valeur des textures brutes.",
    customNotes: "Mettre en avant les pièces uniques tournées à la main et les ateliers découverte.",
  },
  association: {
    clientName: "Association Graines de Vie",
    projectType: "association",
    activityDescription: "Promotion de la biodiversité urbaine et des jardins partagés.",
    taglineOrSignature: "Ensemble pour la biodiversité et les jardins partagés urbains.",
    targetAudience: "Citadins, bénévoles, amoureux de nature et d'écologie locale.",
    toneAndStyle: "Engagé, bienveillant, clair et participatif.",
    primaryColorHex: "#123F2E",
    desiredPagesCount: 3,
    desiredFeatures: ["Calendrier des chantiers", "Adhésion", "Actualités de quartier"],
    visualStyleNotes: "Vert sauge et ivoire, illustrations botaniques.",
    customNotes: "Présentation de la quartier, calendrier des ateliers et formulaire d'adhésion.",
  },
  restaurant: {
    clientName: "Le Bistrot Botanique",
    projectType: "restaurant",
    activityDescription: "Restaurant bistronomique aux saveurs sauvages et locales.",
    taglineOrSignature: "Cuisine de saison inspirée par la nature.",
    targetAudience: "Gourmets, épicuriens et amateurs de cuisine locale.",
    toneAndStyle: "Gourmand, raffiné, chaleureux et contemporain.",
    primaryColorHex: "#5B4638",
    desiredPagesCount: 3,
    desiredFeatures: ["Menu de saison", "Réservation en ligne", "Carte des vins et infusions"],
    visualStyleNotes: "Bois chaleureux, teintes brunes et assiettes épurées.",
    customNotes: "Présentation de la carte, des producteurs locaux et des horaires d'ouverture.",
  },
  service_professionnel: {
    clientName: "Aura Conseil & Stratégie",
    projectType: "service_professionnel",
    activityDescription: "Cabinet de conseil en stratégie durable pour entreprises.",
    taglineOrSignature: "Éclairer vos décisions pour un impact durable.",
    targetAudience: "Dirigeants, directeurs RSE et entrepreneurs.",
    toneAndStyle: "Professionnel, inspirant, rigoureux et moderne.",
    primaryColorHex: "#123F2E",
    desiredPagesCount: 3,
    desiredFeatures: ["Nos expertises", "Études de cas", "Prise de contact"],
    visualStyleNotes: "Minimalisme élégant, typographie éditoriale claire.",
    customNotes: "Présentation des missions de conseil, de l'équipe et des publications.",
  },
};
