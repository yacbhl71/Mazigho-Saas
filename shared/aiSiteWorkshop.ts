import { z } from "zod";

export const PROJECT_TYPES = [
  "artisan",
  "association",
  "boutique_hybride",
  "site_vitrine",
  "restaurant",
  "portfolio",
  "evenement",
  "institutionnel",
] as const;

export type ProjectType = (typeof PROJECT_TYPES)[number];

export const AI_SITE_BRIEF_SCHEMA = z.object({
  clientName: z.string().trim().min(2).max(120),
  projectType: z.enum(PROJECT_TYPES),
  taglineOrSignature: z.string().trim().max(200).optional(),
  targetAudience: z.string().trim().max(250).optional(),
  toneAndStyle: z.string().trim().max(250).optional(),
  primaryColorHex: z.string().regex(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/).optional(),
  customNotes: z.string().trim().max(1000).optional(),
}).strict();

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

const SAFE_WORKSHOP_HREF_SCHEMA = z.string().max(120).refine(
  value => (value.startsWith("/") && !value.startsWith("//")) || value.startsWith("#") || /^https:\/\//i.test(value) || /^mailto:/i.test(value),
  "Les liens de l’atelier doivent être des chemins relatifs, des ancres, des URL HTTPS ou des adresses e-mail.",
);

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
      contentSummary: z.string().max(400),
      callToActionLabel: z.string().max(60).optional(),
      callToActionHref: SAFE_WORKSHOP_HREF_SCHEMA.optional(),
    }).strict()
  ).min(1).max(6),
}).strict();

export type PageNode = z.infer<typeof PAGE_NODE_SCHEMA>;

export const AI_SITE_TREE_SCHEMA = z.object({
  projectName: z.string().min(2).max(120),
  projectType: z.enum(PROJECT_TYPES),
  signature: z.string().max(200).optional(),
  paletteHint: z.object({
    primary: z.string(),
    secondary: z.string(),
    background: z.string(),
  }).strict(),
  pages: z.array(PAGE_NODE_SCHEMA).min(1).max(8),
}).strict();

export type AiSiteTree = z.infer<typeof AI_SITE_TREE_SCHEMA>;

export const GENERATION_AUDIT_REPORT_SCHEMA = z.object({
  pagesCreatedCount: z.number().int().nonnegative(),
  blocksUsedCount: z.number().int().nonnegative(),
  generatedContentSummary: z.string(),
  missingOrPlaceholderImages: z.array(z.string()),
  fictionalOrConfirmationElements: z.array(z.string()),
  internalLinks: z.array(z.string()),
  seoWarnings: z.array(z.string()),
  humanValidationPoints: z.array(z.string()),
}).strict();

export type GenerationAuditReport = z.infer<typeof GENERATION_AUDIT_REPORT_SCHEMA>;

export const SAMPLE_BRIEFS: Record<string, AiSiteBrief> = {
  artisan: {
    clientName: "Atelier Céramique Solis",
    projectType: "artisan",
    taglineOrSignature: "L'art de la terre, façonné à la main en Provence.",
    targetAudience: "Amateurs d'art de la table et de décoration épurée.",
    toneAndStyle: "Chaleureux, minéral, authentique et élégant.",
    primaryColorHex: "#B9653E",
    customNotes: "Mettre en avant les pièces uniques tournées à la main et les ateliers découverte.",
  },
  association: {
    clientName: "Association Graines de Vie",
    projectType: "association",
    taglineOrSignature: "Ensemble pour la biodiversité et les jardins partagés urbains.",
    targetAudience: "Citadins, bénévoles, amoureux de nature et d'écologie locale.",
    toneAndStyle: "Engagé, bienveillant, clair et participatif.",
    primaryColorHex: "#123F2E",
    customNotes: "Présentation des actions de quartier, calendrier des ateliers et formulaire d'adhésion.",
  },
  yacithe: {
    clientName: "YACITHÉ",
    projectType: "boutique_hybride",
    taglineOrSignature: "Une pause botanique, naturellement.",
    targetAudience: "Amateurs de thés d'exception, d'infusions et de rituels de dégustation.",
    toneAndStyle: "Premium, botanique, chaleureux et sensoriel.",
    primaryColorHex: "#123F2E",
    customNotes: "Gamme de thés et infusions botaniques, coffrets cadeaux, présentation poétique sans prix ni stocks réels.",
  },
};
