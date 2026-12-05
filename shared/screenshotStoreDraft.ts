import { z } from "zod";
import {
  detectVisualCommerceCandidates,
  escapeVisualCommerceHtml,
  isAllowlistedVisualFontUrl,
  sanitizeImportedVisualCss,
  sanitizeImportedVisualHtml,
  type VisualCommerceDetectionResult,
} from "./visualCommerceBinding";

export const SCREENSHOT_BUILDER_MAX_IMAGES = 4;
export const SCREENSHOT_BUILDER_MAX_IMAGE_BYTES = 3 * 1024 * 1024;
export const SCREENSHOT_BUILDER_MAX_TOTAL_BYTES = 10 * 1024 * 1024;

export const SCREENSHOT_ROLES = [
  "homepage",
  "catalog",
  "product",
  "mobile",
  "detail",
] as const;
export const screenshotRoleSchema = z.enum(SCREENSHOT_ROLES);
export type ScreenshotRole = z.infer<typeof screenshotRoleSchema>;

export const SCREENSHOT_OUTPUT_FORMATS = ["fragment", "document"] as const;
export const screenshotOutputFormatSchema = z.enum(SCREENSHOT_OUTPUT_FORMATS);
export type ScreenshotOutputFormat = z.infer<typeof screenshotOutputFormatSchema>;

export const DETECTED_LANGUAGES = ["fr", "en", "de", "it", "es", "ar"] as const;
export const detectedLanguageSchema = z.enum(DETECTED_LANGUAGES);
export type DetectedLanguage = z.infer<typeof detectedLanguageSchema>;

export const STYLE_DIRECTIONS = [
  "minimal",
  "editorial",
  "luxury",
  "modern-retail",
  "craft",
  "bold",
] as const;
export const styleDirectionSchema = z.enum(STYLE_DIRECTIONS);
export type StyleDirection = z.infer<typeof styleDirectionSchema>;

export const PAGE_KINDS = [
  "storefront-home",
  "catalog-landing",
  "brand-showcase",
] as const;
export const pageKindSchema = z.enum(PAGE_KINDS);
export type PageKind = z.infer<typeof pageKindSchema>;

export const BLUEPRINT_SECTION_TYPES = [
  "announcement-bar",
  "header",
  "hero",
  "categories-grid",
  "featured-products",
  "editorial-story",
  "benefits-bar",
  "testimonials",
  "newsletter",
  "footer",
] as const;
export const blueprintSectionTypeSchema = z.enum(BLUEPRINT_SECTION_TYPES);
export type BlueprintSectionType = z.infer<typeof blueprintSectionTypeSchema>;

export const SECTION_ALIGNMENTS = ["left", "center", "split"] as const;
export const sectionAlignmentSchema = z.enum(SECTION_ALIGNMENTS);
export type SectionAlignment = z.infer<typeof sectionAlignmentSchema>;

export const SECTION_TONES = ["light", "surface", "dark", "accent"] as const;
export const sectionToneSchema = z.enum(SECTION_TONES);
export type SectionTone = z.infer<typeof sectionToneSchema>;

export const CARD_RADIUS_STYLES = ["sharp", "soft", "rounded", "pill"] as const;
export const cardRadiusStyleSchema = z.enum(CARD_RADIUS_STYLES);
export type CardRadiusStyle = z.infer<typeof cardRadiusStyleSchema>;

export const FONT_PAIRING_IDS = [
  "editorial-serif",
  "modern-sans",
  "luxury-contrast",
  "warm-humanist",
  "clean-geometric",
] as const;
export const fontPairingIdSchema = z.enum(FONT_PAIRING_IDS);
export type FontPairingId = z.infer<typeof fontPairingIdSchema>;

export const SUGGESTED_COMMERCE_ACTIONS = [
  "open-cart",
  "open-checkout",
  "add-to-cart",
  "view-product",
  "select-variant",
  "none",
] as const;
export const suggestedCommerceActionSchema = z.enum(SUGGESTED_COMMERCE_ACTIONS);
export type SuggestedCommerceAction = z.infer<typeof suggestedCommerceActionSchema>;

export const SUGGESTED_COMMERCE_ZONES = [
  "shop-categories",
  "shop-products",
  "shop-featured-products",
  "none",
] as const;
export const suggestedCommerceZoneSchema = z.enum(SUGGESTED_COMMERCE_ZONES);
export type SuggestedCommerceZone = z.infer<typeof suggestedCommerceZoneSchema>;

const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

export const hexColorSchema = z
  .string()
  .trim()
  .regex(HEX_COLOR_REGEX, "Couleur hexadécimale attendue (#RRGGBB)");

export const screenshotBlueprintPaletteSchema = z.object({
  background: hexColorSchema,
  surface: hexColorSchema,
  text: hexColorSchema,
  mutedText: hexColorSchema,
  primary: hexColorSchema,
  accent: hexColorSchema,
  border: hexColorSchema,
});

export const screenshotBlueprintItemSchema = z.object({
  label: z.string().trim().min(1).max(80),
  subtitle: z.string().trim().max(160).default(""),
  badge: z.string().trim().max(40).default(""),
  fictionalPriceLabel: z.string().trim().max(32).default(""),
  fictionalCompareAtLabel: z.string().trim().max(32).default(""),
  hasVariantSelector: z.boolean().default(false),
  variantPlaceholderLabels: z.array(z.string().trim().min(1).max(32)).max(5).default([]),
  ctaLabel: z.string().trim().max(48).default(""),
  suggestedAction: suggestedCommerceActionSchema.default("none"),
});

export const screenshotBlueprintSectionSchema = z.object({
  id: z.string().trim().min(1).max(48),
  type: blueprintSectionTypeSchema,
  eyebrow: z.string().trim().max(80).default(""),
  title: z.string().trim().max(140).default(""),
  subtitle: z.string().trim().max(320).default(""),
  alignment: sectionAlignmentSchema.default("left"),
  tone: sectionToneSchema.default("light"),
  columns: z.number().int().min(1).max(4).default(3),
  primaryCtaLabel: z.string().trim().max(48).default(""),
  secondaryCtaLabel: z.string().trim().max(48).default(""),
  suggestedZone: suggestedCommerceZoneSchema.default("none"),
  items: z.array(screenshotBlueprintItemSchema).max(6).default([]),
});

export const screenshotStoreBlueprintSchema = z.object({
  detectedLanguage: detectedLanguageSchema,
  styleDirection: styleDirectionSchema,
  pageKind: pageKindSchema,
  fictionalBrandName: z.string().trim().min(2).max(80),
  fictionalTagline: z.string().trim().max(180).default(""),
  layoutSummary: z.string().trim().min(8).max(400),
  navigationLabels: z.array(z.string().trim().min(1).max(36)).min(2).max(6),
  hasCartCounter: z.boolean().default(true),
  fontPairing: fontPairingIdSchema,
  cardRadius: cardRadiusStyleSchema.default("rounded"),
  palette: screenshotBlueprintPaletteSchema,
  sections: z.array(screenshotBlueprintSectionSchema).min(3).max(10),
  designNotes: z.array(z.string().trim().min(1).max(180)).max(6).default([]),
});

export type ScreenshotStoreBlueprint = z.infer<typeof screenshotStoreBlueprintSchema>;
export type ScreenshotBlueprintSection = z.infer<typeof screenshotBlueprintSectionSchema>;
export type ScreenshotBlueprintItem = z.infer<typeof screenshotBlueprintItemSchema>;

export interface GeneratedScreenshotDraft {
  format: ScreenshotOutputFormat;
  html: string;
  css: string;
  fullDocumentHtml: string;
  fontUrls: string[];
  sanitizationWarnings: string[];
  detectedCommerce: VisualCommerceDetectionResult;
  containsAutoBindings: false;
}

const FONT_PAIRING_PRESETS: Record<
  FontPairingId,
  { heading: string; body: string; fontUrl: string }
> = {
  "editorial-serif": {
    heading: "'Cormorant Garamond', Georgia, serif",
    body: "'Inter', system-ui, -apple-system, sans-serif",
    fontUrl:
      "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600;700&family=Inter:wght@400;500;600;700&display=swap",
  },
  "modern-sans": {
    heading: "'Plus Jakarta Sans', system-ui, sans-serif",
    body: "'Inter', system-ui, -apple-system, sans-serif",
    fontUrl:
      "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap",
  },
  "luxury-contrast": {
    heading: "'Playfair Display', Georgia, serif",
    body: "'DM Sans', system-ui, sans-serif",
    fontUrl:
      "https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&family=Playfair+Display:wght@600;700&display=swap",
  },
  "warm-humanist": {
    heading: "'Fraunces', Georgia, serif",
    body: "'Source Sans 3', system-ui, sans-serif",
    fontUrl:
      "https://fonts.googleapis.com/css2?family=Fraunces:wght@600;700&family=Source+Sans+3:wght@400;600;700&display=swap",
  },
  "clean-geometric": {
    heading: "'Outfit', system-ui, sans-serif",
    body: "'Inter', system-ui, -apple-system, sans-serif",
    fontUrl:
      "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Outfit:wght@600;700&display=swap",
  },
};

const RADIUS_VALUES: Record<CardRadiusStyle, { card: string; button: string }> = {
  sharp: { card: "4px", button: "4px" },
  soft: { card: "10px", button: "8px" },
  rounded: { card: "16px", button: "10px" },
  pill: { card: "20px", button: "999px" },
};

function sanitizeSafeHex(value: string, fallback: string): string {
  return HEX_COLOR_REGEX.test(value.trim()) ? value.trim() : fallback;
}

function sanitizeSafeText(value: string, fallback = ""): string {
  const cleaned = String(value ?? "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return escapeVisualCommerceHtml(cleaned || fallback);
}

function sanitizeSectionAnchor(raw: string, index: number): string {
  const slug = String(raw || "")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 36);
  return `mz-ss-${slug || `section-${index + 1}`}`;
}

function toneClassName(tone: SectionTone): string {
  switch (tone) {
    case "dark":
      return "mz-ss-tone-dark";
    case "surface":
      return "mz-ss-tone-surface";
    case "accent":
      return "mz-ss-tone-accent";
    default:
      return "mz-ss-tone-light";
  }
}

function normalizeGridCols(columns: number, maxCols = 4): number {
  if (!Number.isFinite(columns)) return 3;
  return Math.max(1, Math.min(maxCols, Math.round(columns)));
}

type DemoContentProfile = {
  categories: Array<{ label: string; subtitle: string; ctaLabel: string }>;
  products: Array<{ label: string; subtitle: string; price: string; variant?: boolean }>;
};

function demoContentProfile(blueprint: ScreenshotStoreBlueprint): DemoContentProfile {
  const source = [
    blueprint.fictionalBrandName,
    blueprint.fictionalTagline,
    blueprint.layoutSummary,
    ...blueprint.designNotes,
    ...blueprint.sections.map(section => `${section.title} ${section.subtitle}`),
  ]
    .join(" ")
    .toLowerCase();

  if (/pâtiss|patiss|gâteau|gateau|boulanger|dessert|sucr/.test(source)) {
    return {
      categories: [
        { label: "Ingrédients", subtitle: "Farines, chocolats et préparations fictives", ctaLabel: "Explorer" },
        { label: "Moules et ustensiles", subtitle: "Les essentiels imaginaires du pâtissier", ctaLabel: "Découvrir" },
        { label: "Décoration", subtitle: "Finitions et accessoires de création", ctaLabel: "Voir la sélection" },
      ],
      products: [
        { label: "Coffret de décoration Atelier", subtitle: "Accessoires fictifs pour créations gourmandes.", price: "39,00 CHF", variant: true },
        { label: "Moule signature en silicone", subtitle: "Format de démonstration sans stock réel.", price: "24,00 CHF" },
        { label: "Kit poche et douilles", subtitle: "Sélection fictive à relier manuellement.", price: "29,00 CHF" },
      ],
    };
  }

  if (/vélo|velo|moto|mobilité|mobilite|cycl|urbain|casque|bicyclette/.test(source)) {
    return {
      categories: [
        { label: "Vélos urbains", subtitle: "Mobilité fictive pour les trajets quotidiens", ctaLabel: "Explorer" },
        { label: "Casques et sécurité", subtitle: "Protection et accessoires de démonstration", ctaLabel: "Découvrir" },
        { label: "Bagagerie et accessoires", subtitle: "Équipements imaginaires pour la ville", ctaLabel: "Voir la sélection" },
      ],
      products: [
        { label: "Vélo urbain modèle démo", subtitle: "Fiche fictive à relier au catalogue.", price: "899,00 CHF", variant: true },
        { label: "Casque de ville minimaliste", subtitle: "Produit exemple sans stock réel.", price: "89,00 CHF" },
        { label: "Sacoche étanche guidon", subtitle: "Visuel et tarif entièrement fictifs.", price: "65,00 CHF" },
      ],
    };
  }

  return {
    categories: [
      { label: "Collection principale", subtitle: "Sélection fictive à relier au catalogue", ctaLabel: "Explorer" },
      { label: "Nouveautés", subtitle: "Contenu éditable dans MAZIGHO Studio", ctaLabel: "Découvrir" },
      { label: "Accessoires", subtitle: "Remplacez par vos propres rayons", ctaLabel: "Voir la sélection" },
    ],
    products: [
      { label: "Article sélectionné", subtitle: "Fiche fictive à relier manuellement.", price: "00,00 CHF", variant: true },
      { label: "Article essentiel", subtitle: "Produit exemple sans stock ni commande active.", price: "00,00 CHF" },
      { label: "Article signature", subtitle: "Visuel et tarif fictifs jusqu’à liaison manuelle.", price: "00,00 CHF" },
    ],
  };
}

function containsOnlyGenericLabels(
  items: ScreenshotBlueprintItem[],
  pattern: RegExp
): boolean {
  return items.length === 0 || items.every(item => pattern.test(item.label.trim()));
}

function renderDefaultCategoryItems(
  items: ScreenshotBlueprintItem[],
  blueprint: ScreenshotStoreBlueprint
): ScreenshotBlueprintItem[] {
  if (items.length > 0 && !containsOnlyGenericLabels(items, /^(?:catégorie|category)\s+(?:démo|demo)\s*\d+$/i)) {
    return items.slice(0, 6);
  }
  return demoContentProfile(blueprint).categories.map(item => ({
    label: item.label,
    subtitle: item.subtitle,
    badge: "Aperçu",
    fictionalPriceLabel: "",
    fictionalCompareAtLabel: "",
    hasVariantSelector: false,
    variantPlaceholderLabels: [],
    ctaLabel: item.ctaLabel,
    suggestedAction: "none" as const,
  }));
}

function renderDefaultProductItems(
  items: ScreenshotBlueprintItem[],
  blueprint: ScreenshotStoreBlueprint
): ScreenshotBlueprintItem[] {
  if (items.length > 0 && !containsOnlyGenericLabels(items, /^(?:article|produit|product)\s+(?:démo|demo|exemple|example)\s*\d+$/i)) {
    return items.slice(0, 6);
  }
  return demoContentProfile(blueprint).products.map((item, index) => ({
    label: item.label,
    subtitle: item.subtitle,
    badge: index === 0 ? "Nouveauté" : index === 1 ? "Sélection" : "Édition",
    fictionalPriceLabel: item.price,
    fictionalCompareAtLabel: "",
    hasVariantSelector: Boolean(item.variant),
    variantPlaceholderLabels: item.variant ? ["Option A (démo)", "Option B (démo)"] : [],
    ctaLabel: "Ajouter au panier",
    suggestedAction: "add-to-cart" as const,
  }));
}

function renderSectionHtml(
  section: ScreenshotBlueprintSection,
  index: number,
  blueprint: ScreenshotStoreBlueprint
): string {
  const anchor = sanitizeSectionAnchor(section.id, index);
  const toneClass = toneClassName(section.tone);
  const alignClass = `mz-ss-align-${section.alignment}`;
  const eyebrow = section.eyebrow ? `<p class="mz-ss-eyebrow">${sanitizeSafeText(section.eyebrow)}</p>` : "";
  const title = section.title ? `<h2 class="mz-ss-h2">${sanitizeSafeText(section.title)}</h2>` : "";
  const subtitle = section.subtitle ? `<p class="mz-ss-lead">${sanitizeSafeText(section.subtitle)}</p>` : "";

  switch (section.type) {
    case "announcement-bar": {
      const text = sanitizeSafeText(
        section.title || section.subtitle,
        "Bandeau d’information fictif — personnalisez ce message dans le constructeur"
      );
      return `<div id="${anchor}" class="mz-ss-announcement ${toneClass}"><div class="mz-ss-container"><p class="mz-ss-announcement-text">${text}</p></div></div>`;
    }

    case "header": {
      const brand = sanitizeSafeText(blueprint.fictionalBrandName, "Atelier Exemple");
      const navItems = blueprint.navigationLabels
        .slice(0, 6)
        .map(
          label =>
            `<a href="#mz-ss-content" class="mz-ss-nav-link">${sanitizeSafeText(label)}</a>`
        )
        .join("");
      const cartBlock = blueprint.hasCartCounter
        ? `<a href="#panier" class="mz-ss-btn mz-ss-btn-ghost mz-ss-cart-trigger" aria-label="Ouvrir le panier"><span>Panier</span><span class="mz-ss-cart-count cart-count">0</span></a>`
        : "";
      return `<header id="${anchor}" class="mz-ss-header ${toneClass}"><div class="mz-ss-container mz-ss-header-inner"><a href="#top" class="mz-ss-brand">${brand}</a><nav class="mz-ss-nav" aria-label="Navigation principale">${navItems}</nav><div class="mz-ss-header-actions">${cartBlock}<a href="#commander" class="mz-ss-btn mz-ss-btn-primary">Commander</a></div></div></header>`;
    }

    case "hero": {
      const heroTitle = sanitizeSafeText(
        section.title,
        blueprint.fictionalBrandName
      );
      const heroSub = sanitizeSafeText(
        section.subtitle || blueprint.fictionalTagline,
        "Brouillon visuel généré depuis vos captures. Modifiez librement les textes, visuels et couleurs avant d’enregistrer."
      );
      const primaryLabel = sanitizeSafeText(section.primaryCtaLabel, "Découvrir la sélection");
      const secondaryLabel = section.secondaryCtaLabel
        ? `<a href="#mz-ss-story" class="mz-ss-btn mz-ss-btn-secondary">${sanitizeSafeText(section.secondaryCtaLabel)}</a>`
        : "";
      return `<section id="${anchor}" class="mz-ss-section mz-ss-hero ${toneClass} ${alignClass}"><div class="mz-ss-container mz-ss-hero-grid"><div class="mz-ss-hero-copy">${eyebrow}<h1 class="mz-ss-h1">${heroTitle}</h1><p class="mz-ss-hero-sub">${heroSub}</p><div class="mz-ss-actions"><a href="#mz-ss-products" class="mz-ss-btn mz-ss-btn-primary">${primaryLabel}</a>${secondaryLabel}</div></div><div class="mz-ss-hero-visual" role="img" aria-label="Emplacement visuel principal à remplacer"><div class="mz-ss-media-placeholder"><span>Visuel principal fictif</span><small>Remplacez depuis l’onglet Médias</small></div></div></div></section>`;
    }

    case "categories-grid": {
      const cols = normalizeGridCols(section.columns, 4);
      const items = renderDefaultCategoryItems(section.items, blueprint);
      const cards = items
        .map(
          (item, itemIdx) =>
            `<article class="mz-ss-cat-card category-card"><div class="mz-ss-card-media mz-ss-card-media-cat" aria-hidden="true"><span>Visuel catégorie ${itemIdx + 1}</span></div><div class="mz-ss-card-body"><h3 class="mz-ss-card-title">${sanitizeSafeText(item.label)}</h3>${item.subtitle ? `<p class="mz-ss-card-desc">${sanitizeSafeText(item.subtitle)}</p>` : ""}<a href="#mz-ss-products" class="mz-ss-link">${sanitizeSafeText(item.ctaLabel, "Explorer")} →</a></div></article>`
        )
        .join("");
      return `<section id="${anchor}" class="mz-ss-section ${toneClass}"><div class="mz-ss-container"><div class="mz-ss-section-head ${alignClass}">${eyebrow}${title || '<h2 class="mz-ss-h2">Nos univers (exemple)</h2>'}${subtitle}</div><div class="mz-ss-cat-grid category-grid mz-ss-cols-${cols}">${cards}</div></div></section>`;
    }

    case "featured-products": {
      const cols = normalizeGridCols(section.columns, 4);
      const items = renderDefaultProductItems(section.items, blueprint);
      const cards = items
        .map((item, itemIdx) => {
          const badge = item.badge
            ? `<span class="mz-ss-badge">${sanitizeSafeText(item.badge)}</span>`
            : "";
          const comparePrice = item.fictionalCompareAtLabel
            ? `<span class="mz-ss-price-compare">${sanitizeSafeText(item.fictionalCompareAtLabel)}</span>`
            : "";
          const price = `<span class="mz-ss-price">${sanitizeSafeText(item.fictionalPriceLabel, "00,00 CHF")}</span>`;
          const variantOptions =
            item.variantPlaceholderLabels.length > 0
              ? item.variantPlaceholderLabels
              : ["Option A (démo)", "Option B (démo)"];
          const variantSelect = item.hasVariantSelector
            ? `<label class="mz-ss-variant-field"><span class="mz-ss-variant-label">Variante (exemple)</span><select class="mz-ss-variant-select" aria-label="Choisir une variante"><option value="">Choisir une option</option>${variantOptions
                .map(
                  opt =>
                    `<option value="${sanitizeSafeText(opt)}">${sanitizeSafeText(opt)}</option>`
                )
                .join("")}</select></label>`
            : "";
          const addLabel = sanitizeSafeText(item.ctaLabel, "Ajouter au panier");
          return `<article class="mz-ss-product-card product-card"><div class="mz-ss-card-media mz-ss-card-media-prod" aria-hidden="true">${badge}<span>Visuel produit ${itemIdx + 1}</span></div><div class="mz-ss-card-body"><h3 class="mz-ss-card-title">${sanitizeSafeText(item.label)}</h3>${item.subtitle ? `<p class="mz-ss-card-desc">${sanitizeSafeText(item.subtitle)}</p>` : ""}<div class="mz-ss-price-row">${price}${comparePrice}</div>${variantSelect}<div class="mz-ss-card-actions"><button type="button" class="mz-ss-btn mz-ss-btn-primary mz-ss-btn-add-cart">${addLabel}</button><a href="#produit-demo" class="mz-ss-btn mz-ss-btn-secondary">Voir le produit</a></div></div></article>`;
        })
        .join("");
      return `<section id="${anchor}" class="mz-ss-section ${toneClass}"><div class="mz-ss-container"><div class="mz-ss-section-head ${alignClass}">${eyebrow}${title || '<h2 class="mz-ss-h2">Sélection vedette (exemple fictif)</h2>'}${subtitle}</div><div class="mz-ss-product-grid product-grid mz-ss-cols-${cols}">${cards}</div></div></section>`;
    }

    case "editorial-story": {
      const storyTitle = sanitizeSafeText(section.title, "Notre démarche (texte fictif)");
      const storyText = sanitizeSafeText(
        section.subtitle,
        "Utilisez cette section éditoriale pour présenter l’histoire de votre marque, vos matières et vos engagements. Tous les textes sont fictifs et éditables."
      );
      const cta = section.primaryCtaLabel
        ? `<a href="#mz-ss-contact" class="mz-ss-btn mz-ss-btn-secondary">${sanitizeSafeText(section.primaryCtaLabel)}</a>`
        : "";
      return `<section id="${anchor}" class="mz-ss-section ${toneClass}"><div class="mz-ss-container mz-ss-story-grid"><div class="mz-ss-story-media" role="img" aria-label="Emplacement photo éditoriale"><div class="mz-ss-media-placeholder"><span>Visuel éditorial fictif</span><small>Format 4:3 recommandé</small></div></div><div class="mz-ss-story-copy">${eyebrow}<h2 class="mz-ss-h2">${storyTitle}</h2><p class="mz-ss-lead">${storyText}</p>${cta}</div></div></section>`;
    }

    case "benefits-bar": {
      const items =
        section.items.length > 0
          ? section.items.slice(0, 4)
          : [
              { label: "Savoir-faire soigné", subtitle: "Avantage fictif personnalisable", badge: "", fictionalPriceLabel: "", fictionalCompareAtLabel: "", hasVariantSelector: false, variantPlaceholderLabels: [], ctaLabel: "", suggestedAction: "none" as const },
              { label: "Expédition suivie", subtitle: "Adaptez à vos conditions réelles", badge: "", fictionalPriceLabel: "", fictionalCompareAtLabel: "", hasVariantSelector: false, variantPlaceholderLabels: [], ctaLabel: "", suggestedAction: "none" as const },
              { label: "Accompagnement dédié", subtitle: "Service client à préciser", badge: "", fictionalPriceLabel: "", fictionalCompareAtLabel: "", hasVariantSelector: false, variantPlaceholderLabels: [], ctaLabel: "", suggestedAction: "none" as const },
            ];
      const cols = normalizeGridCols(Math.min(items.length, section.columns), 4);
      return `<section id="${anchor}" class="mz-ss-section mz-ss-compact ${toneClass}"><div class="mz-ss-container"><div class="mz-ss-benefits-grid mz-ss-cols-${cols}">${items
        .map(
          item =>
            `<div class="mz-ss-benefit-card"><h3 class="mz-ss-benefit-title">${sanitizeSafeText(item.label)}</h3>${item.subtitle ? `<p class="mz-ss-card-desc">${sanitizeSafeText(item.subtitle)}</p>` : ""}</div>`
        )
        .join("")}</div></div></section>`;
    }

    case "testimonials": {
      const items =
        section.items.length > 0
          ? section.items.slice(0, 3)
          : [
              { label: "Avis exemple 01", subtitle: "« Témoignage fictif à remplacer par de vrais retours clients vérifiés. »", badge: "Client démo", fictionalPriceLabel: "", fictionalCompareAtLabel: "", hasVariantSelector: false, variantPlaceholderLabels: [], ctaLabel: "", suggestedAction: "none" as const },
              { label: "Avis exemple 02", subtitle: "« Structure inspirée de votre capture, entièrement modifiable dans MAZIGHO. »", badge: "Client démo", fictionalPriceLabel: "", fictionalCompareAtLabel: "", hasVariantSelector: false, variantPlaceholderLabels: [], ctaLabel: "", suggestedAction: "none" as const },
            ];
      const cols = normalizeGridCols(Math.min(items.length, 3), 3);
      return `<section id="${anchor}" class="mz-ss-section ${toneClass}"><div class="mz-ss-container"><div class="mz-ss-section-head ${alignClass}">${eyebrow}${title || '<h2 class="mz-ss-h2">Retours d’expérience (exemples)</h2>'}${subtitle}</div><div class="mz-ss-testimonials-grid mz-ss-cols-${cols}">${items
        .map(
          item =>
            `<blockquote class="mz-ss-quote-card"><p class="mz-ss-quote-text">${sanitizeSafeText(item.subtitle || item.label)}</p><footer class="mz-ss-quote-author">${sanitizeSafeText(item.label)}</footer></blockquote>`
        )
        .join("")}</div></div></section>`;
    }

    case "newsletter": {
      const newsTitle = sanitizeSafeText(section.title, "Restez informé des nouveautés");
      const newsSub = sanitizeSafeText(
        section.subtitle,
        "Bloc d’inscription visuel (exemple) — connectez votre outil d’e-mailing avant publication."
      );
      const cta = sanitizeSafeText(section.primaryCtaLabel, "S’inscrire");
      return `<section id="${anchor}" class="mz-ss-section ${toneClass}"><div class="mz-ss-container mz-ss-newsletter-box"><div>${eyebrow}<h2 class="mz-ss-h2">${newsTitle}</h2><p class="mz-ss-lead">${newsSub}</p></div><div class="mz-ss-newsletter-mock"><span class="mz-ss-input-mock">exemple@domaine.ch</span><button type="button" class="mz-ss-btn mz-ss-btn-primary">${cta}</button></div></div></section>`;
    }

    case "footer": {
      const brand = sanitizeSafeText(blueprint.fictionalBrandName, "Atelier Exemple");
      const tagline = sanitizeSafeText(
        section.subtitle || blueprint.fictionalTagline,
        "Brouillon généré dans MAZIGHO Studio — informations légales et coordonnées à compléter avant publication."
      );
      const links = blueprint.navigationLabels
        .slice(0, 5)
        .map(
          label =>
            `<a href="#mz-ss-content" class="mz-ss-footer-link">${sanitizeSafeText(label)}</a>`
        )
        .join("");
      return `<footer id="${anchor}" class="mz-ss-footer ${toneClass}"><div class="mz-ss-container mz-ss-footer-grid"><div><p class="mz-ss-brand">${brand}</p><p class="mz-ss-footer-text">${tagline}</p></div><div class="mz-ss-footer-links"><p class="mz-ss-footer-heading">Navigation</p>${links}</div><div class="mz-ss-footer-links"><p class="mz-ss-footer-heading">Informations</p><a href="#mentions" class="mz-ss-footer-link">Mentions légales</a><a href="#cgv" class="mz-ss-footer-link">Conditions de vente</a><a href="#contact" class="mz-ss-footer-link">Contact</a></div></div><div class="mz-ss-container mz-ss-footer-bottom"><p>© ${brand} — Brouillon privé MAZIGHO Studio</p></div></footer>`;
    }
  }
}

function buildResponsiveDraftCss(blueprint: ScreenshotStoreBlueprint): string {
  const palette = {
    background: sanitizeSafeHex(blueprint.palette.background, "#faf8f5"),
    surface: sanitizeSafeHex(blueprint.palette.surface, "#ffffff"),
    text: sanitizeSafeHex(blueprint.palette.text, "#172033"),
    mutedText: sanitizeSafeHex(blueprint.palette.mutedText, "#5b6470"),
    primary: sanitizeSafeHex(blueprint.palette.primary, "#172033"),
    accent: sanitizeSafeHex(blueprint.palette.accent, "#9b563e"),
    border: sanitizeSafeHex(blueprint.palette.border, "#e5ddd2"),
  };
  const fonts = FONT_PAIRING_PRESETS[blueprint.fontPairing] ?? FONT_PAIRING_PRESETS["editorial-serif"];
  const radii = RADIUS_VALUES[blueprint.cardRadius] ?? RADIUS_VALUES.rounded;

  return `
.mz-ss-root {
  --mz-ss-bg: ${palette.background};
  --mz-ss-surface: ${palette.surface};
  --mz-ss-text: ${palette.text};
  --mz-ss-muted: ${palette.mutedText};
  --mz-ss-primary: ${palette.primary};
  --mz-ss-accent: ${palette.accent};
  --mz-ss-border: ${palette.border};
  --mz-ss-font-heading: ${fonts.heading};
  --mz-ss-font-body: ${fonts.body};
  --mz-ss-radius-card: ${radii.card};
  --mz-ss-radius-btn: ${radii.button};
  box-sizing: border-box;
  width: 100%;
  max-width: 100%;
  overflow-x: hidden;
  background: var(--mz-ss-bg);
  color: var(--mz-ss-text);
  font-family: var(--mz-ss-font-body);
  line-height: 1.6;
  overflow-wrap: anywhere;
}
.mz-ss-root *, .mz-ss-root *::before, .mz-ss-root *::after {
  box-sizing: border-box;
}
.mz-ss-root img, .mz-ss-root svg, .mz-ss-root video {
  max-width: 100%;
  height: auto;
}
.mz-ss-container {
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 24px;
}
.mz-ss-tone-light { background: var(--mz-ss-bg); color: var(--mz-ss-text); }
.mz-ss-tone-surface { background: var(--mz-ss-surface); color: var(--mz-ss-text); }
.mz-ss-tone-dark { background: var(--mz-ss-primary); color: #ffffff; }
.mz-ss-tone-accent { background: var(--mz-ss-accent); color: #ffffff; }
.mz-ss-announcement {
  padding: 10px 0;
  text-align: center;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.04em;
}
.mz-ss-announcement-text { margin: 0; }
.mz-ss-header {
  border-bottom: 1px solid var(--mz-ss-border);
  padding: 16px 0;
}
.mz-ss-header-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}
.mz-ss-brand {
  font-family: var(--mz-ss-font-heading);
  font-size: 22px;
  font-weight: 700;
  color: inherit;
  text-decoration: none;
  margin: 0;
}
.mz-ss-nav {
  display: flex;
  align-items: center;
  gap: 18px;
  flex-wrap: wrap;
}
.mz-ss-nav-link {
  color: inherit;
  text-decoration: none;
  font-size: 14px;
  font-weight: 500;
  opacity: 0.9;
}
.mz-ss-header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.mz-ss-cart-trigger {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.mz-ss-cart-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 22px;
  height: 22px;
  padding: 0 6px;
  border-radius: 999px;
  background: var(--mz-ss-accent);
  color: #ffffff;
  font-size: 11px;
  font-weight: 700;
}
.mz-ss-section {
  padding: 64px 0;
}
.mz-ss-compact {
  padding: 36px 0;
}
.mz-ss-section-head {
  margin-bottom: 32px;
  max-width: 720px;
}
.mz-ss-align-center {
  text-align: center;
  margin-left: auto;
  margin-right: auto;
}
.mz-ss-eyebrow {
  margin: 0 0 8px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--mz-ss-accent);
}
.mz-ss-tone-dark .mz-ss-eyebrow,
.mz-ss-tone-accent .mz-ss-eyebrow {
  color: rgba(255, 255, 255, 0.85);
}
.mz-ss-h1 {
  margin: 0 0 16px;
  font-family: var(--mz-ss-font-heading);
  font-size: clamp(32px, 5vw, 52px);
  line-height: 1.1;
  font-weight: 700;
}
.mz-ss-h2 {
  margin: 0 0 12px;
  font-family: var(--mz-ss-font-heading);
  font-size: clamp(24px, 3.2vw, 36px);
  line-height: 1.2;
  font-weight: 700;
}
.mz-ss-lead, .mz-ss-hero-sub {
  margin: 0 0 24px;
  font-size: 16px;
  color: var(--mz-ss-muted);
  max-width: 62ch;
}
.mz-ss-tone-dark .mz-ss-lead,
.mz-ss-tone-dark .mz-ss-hero-sub,
.mz-ss-tone-accent .mz-ss-lead,
.mz-ss-tone-accent .mz-ss-hero-sub {
  color: rgba(255, 255, 255, 0.85);
}
.mz-ss-hero-grid,
.mz-ss-story-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 36px;
  align-items: center;
}
.mz-ss-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}
.mz-ss-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  padding: 10px 20px;
  border-radius: var(--mz-ss-radius-btn);
  border: 1px solid transparent;
  font-size: 14px;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
}
.mz-ss-btn-primary {
  background: var(--mz-ss-accent);
  color: #ffffff;
}
.mz-ss-btn-primary:hover,
.mz-ss-btn-primary:focus-visible {
  background: var(--mz-ss-primary);
}
.mz-ss-tone-dark .mz-ss-btn-primary {
  background: #ffffff;
  color: var(--mz-ss-primary);
}
.mz-ss-btn-secondary {
  background: transparent;
  color: var(--mz-ss-accent);
  border-color: var(--mz-ss-accent);
}
.mz-ss-btn-ghost {
  background: var(--mz-ss-surface);
  color: var(--mz-ss-text);
  border-color: var(--mz-ss-border);
}
.mz-ss-media-placeholder {
  min-height: 320px;
  border-radius: var(--mz-ss-radius-card);
  border: 1px dashed var(--mz-ss-border);
  background: linear-gradient(135deg, rgba(23, 32, 51, 0.06), rgba(155, 86, 62, 0.12));
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 24px;
  text-align: center;
  font-weight: 600;
}
.mz-ss-cat-grid,
.mz-ss-product-grid,
.mz-ss-benefits-grid,
.mz-ss-testimonials-grid {
  display: grid;
  gap: 20px;
}
.mz-ss-cols-1 { grid-template-columns: minmax(0, 1fr); }
.mz-ss-cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.mz-ss-cols-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.mz-ss-cols-4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
.mz-ss-cat-card,
.mz-ss-product-card,
.mz-ss-benefit-card,
.mz-ss-quote-card {
  background: var(--mz-ss-surface);
  color: var(--mz-ss-text);
  border: 1px solid var(--mz-ss-border);
  border-radius: var(--mz-ss-radius-card);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
.mz-ss-benefit-card,
.mz-ss-quote-card {
  padding: 20px;
  margin: 0;
}
.mz-ss-card-media {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, rgba(23, 32, 51, 0.05), rgba(155, 86, 62, 0.1));
  color: var(--mz-ss-muted);
  font-size: 13px;
  font-weight: 600;
}
.mz-ss-card-media-cat { min-height: 150px; }
.mz-ss-card-media-prod { min-height: 220px; }
.mz-ss-badge {
  position: absolute;
  top: 12px;
  left: 12px;
  padding: 4px 10px;
  border-radius: 999px;
  background: var(--mz-ss-primary);
  color: #ffffff;
  font-size: 11px;
  font-weight: 700;
}
.mz-ss-card-body {
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  flex: 1;
}
.mz-ss-card-title,
.mz-ss-benefit-title {
  margin: 0;
  font-family: var(--mz-ss-font-heading);
  font-size: 18px;
  font-weight: 700;
}
.mz-ss-card-desc {
  margin: 0;
  font-size: 14px;
  color: var(--mz-ss-muted);
}
.mz-ss-price-row {
  display: flex;
  align-items: baseline;
  gap: 10px;
}
.mz-ss-price {
  font-size: 17px;
  font-weight: 700;
}
.mz-ss-price-compare {
  font-size: 13px;
  color: var(--mz-ss-muted);
  text-decoration: line-through;
}
.mz-ss-variant-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.mz-ss-variant-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--mz-ss-muted);
}
.mz-ss-variant-select {
  min-height: 40px;
  padding: 6px 10px;
  border: 1px solid var(--mz-ss-border);
  border-radius: 8px;
  background: #ffffff;
  color: var(--mz-ss-text);
  font-size: 13px;
}
.mz-ss-card-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: auto;
  padding-top: 8px;
}
.mz-ss-link {
  color: var(--mz-ss-accent);
  font-size: 14px;
  font-weight: 600;
  text-decoration: none;
}
.mz-ss-quote-text {
  margin: 0 0 12px;
  font-size: 15px;
  line-height: 1.6;
}
.mz-ss-quote-author {
  font-size: 13px;
  font-weight: 700;
  color: var(--mz-ss-muted);
}
.mz-ss-newsletter-box {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  flex-wrap: wrap;
}
.mz-ss-newsletter-mock {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.mz-ss-input-mock {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  min-width: 240px;
  padding: 0 14px;
  border-radius: var(--mz-ss-radius-btn);
  border: 1px solid var(--mz-ss-border);
  background: #ffffff;
  color: var(--mz-ss-muted);
  font-size: 14px;
}
.mz-ss-footer {
  border-top: 1px solid var(--mz-ss-border);
  padding: 48px 0 28px;
}
.mz-ss-footer-grid {
  display: grid;
  grid-template-columns: 2fr 1fr 1fr;
  gap: 28px;
}
.mz-ss-footer-text {
  margin: 10px 0 0;
  font-size: 14px;
  opacity: 0.85;
  max-width: 44ch;
}
.mz-ss-footer-links {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.mz-ss-footer-heading {
  margin: 0 0 4px;
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.1em;
}
.mz-ss-footer-link {
  color: inherit;
  text-decoration: none;
  font-size: 14px;
  opacity: 0.85;
}
.mz-ss-footer-bottom {
  margin-top: 28px;
  padding-top: 16px;
  border-top: 1px solid var(--mz-ss-border);
  font-size: 12px;
  opacity: 0.75;
}
@media(max-width:1024px) {
  .mz-ss-cols-4 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .mz-ss-cols-3 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media(max-width:767px) {
  .mz-ss-container { padding: 0 16px; }
  .mz-ss-section { padding: 40px 0; }
  .mz-ss-hero-grid,
  .mz-ss-story-grid,
  .mz-ss-footer-grid,
  .mz-ss-cols-2,
  .mz-ss-cols-3,
  .mz-ss-cols-4 {
    grid-template-columns: minmax(0, 1fr);
  }
  .mz-ss-header-inner { flex-direction: column; align-items: flex-start; }
  .mz-ss-input-mock { min-width: 0; width: 100%; }
}
`.trim();
}

/**
 * Generates a responsive, sanitized, fictional HTML/CSS draft from a validated
 * screenshot blueprint. Never injects automatic data-mazigho-* commerce bindings
 * and never reads real store catalog data.
 */
export function buildDraftFromScreenshotBlueprint(
  rawBlueprint: ScreenshotStoreBlueprint,
  format: ScreenshotOutputFormat
): GeneratedScreenshotDraft {
  const blueprint = screenshotStoreBlueprintSchema.parse(rawBlueprint);
  const hasHeader = blueprint.sections.some(section => section.type === "header");
  const hasFooter = blueprint.sections.some(section => section.type === "footer");

  const normalizedSections: ScreenshotBlueprintSection[] = [
    ...(hasHeader
      ? []
      : [
          {
            id: "header",
            type: "header" as const,
            eyebrow: "",
            title: blueprint.fictionalBrandName,
            subtitle: "",
            alignment: "left" as const,
            tone: "surface" as const,
            columns: 1,
            primaryCtaLabel: "",
            secondaryCtaLabel: "",
            suggestedZone: "none" as const,
            items: [],
          },
        ]),
    ...blueprint.sections,
    ...(hasFooter
      ? []
      : [
          {
            id: "footer",
            type: "footer" as const,
            eyebrow: "",
            title: blueprint.fictionalBrandName,
            subtitle: blueprint.fictionalTagline,
            alignment: "left" as const,
            tone: "dark" as const,
            columns: 3,
            primaryCtaLabel: "",
            secondaryCtaLabel: "",
            suggestedZone: "none" as const,
            items: [],
          },
        ]),
  ];

  const sectionsMarkup = normalizedSections
    .map((section, idx) => renderSectionHtml(section, idx, blueprint))
    .join("\n");

  const rawFragmentHtml = `<div id="top" class="mz-ss-root"><main id="mz-ss-content">${sectionsMarkup}</main></div>`;
  const rawCss = buildResponsiveDraftCss(blueprint);

  const sanitizedHtml = sanitizeImportedVisualHtml(rawFragmentHtml);
  const sanitizedCss = sanitizeImportedVisualCss(rawCss);

  const fontPreset = FONT_PAIRING_PRESETS[blueprint.fontPairing];
  const fontUrls =
    fontPreset && isAllowlistedVisualFontUrl(fontPreset.fontUrl)
      ? [fontPreset.fontUrl]
      : [];

  const fontLinksHtml = fontUrls
    .map(url => `<link rel="stylesheet" href="${escapeVisualCommerceHtml(url)}" />`)
    .join("");
  const pageTitle = sanitizeSafeText(blueprint.fictionalBrandName, "Brouillon boutique");
  const fullDocumentHtml = `<!doctype html><html lang="${blueprint.detectedLanguage}"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><title>${pageTitle}</title>${fontLinksHtml}<style>${sanitizedCss.css}</style></head><body>${sanitizedHtml.html}</body></html>`;

  const detectedCommerce = detectVisualCommerceCandidates(sanitizedHtml.html);

  return {
    format,
    html: sanitizedHtml.html,
    css: sanitizedCss.css,
    fullDocumentHtml,
    fontUrls,
    sanitizationWarnings: [...sanitizedHtml.warnings, ...sanitizedCss.warnings],
    detectedCommerce,
    containsAutoBindings: false,
  };
}
