import { beforeEach, describe, expect, it } from "vitest";
import {
  buildDraftFromScreenshotBlueprint,
  screenshotStoreBlueprintSchema,
  type ScreenshotStoreBlueprint,
} from "../shared/screenshotStoreDraft";
import {
  auditVisualCommerceBindings,
  isAllowlistedVisualFontUrl,
} from "../shared/visualCommerceBinding";
import {
  ScreenshotStoreGeneratorError,
  consumeScreenshotBuilderBurstLimit,
  decodeAndValidateScreenshotsInRam,
  generateStoreDraftFromScreenshots,
  getScreenshotBuilderRuntimeConfig,
  isDeprecatedVisionModel,
  normalizeScreenshotBlueprintPayload,
  resetScreenshotBuilderBurstLimitForTests,
  resolveAuthorizedVisionModel,
} from "./services/screenshotStoreGenerator";

const VALID_PNG_BYTES = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
]);
const VALID_PNG_DATA_URL = `data:image/png;base64,${VALID_PNG_BYTES.toString("base64")}`;

const VALID_JPEG_BYTES = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46,
  0x49, 0x46, 0x00, 0x01, 0x01, 0x01,
]);
const VALID_JPEG_DATA_URL = `data:image/jpeg;base64,${VALID_JPEG_BYTES.toString("base64")}`;

const VALID_WEBP_BYTES = Buffer.from([
  0x52, 0x49, 0x46, 0x46, 0x1a, 0x00, 0x00, 0x00,
  0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x20,
]);
const VALID_WEBP_DATA_URL = `data:image/webp;base64,${VALID_WEBP_BYTES.toString("base64")}`;

function makeValidBlueprint(overrides: Partial<ScreenshotStoreBlueprint> = {}): ScreenshotStoreBlueprint {
  return {
    detectedLanguage: "fr",
    styleDirection: "editorial",
    pageKind: "storefront-home",
    fictionalBrandName: "Atelier Exemple Céramique",
    fictionalTagline: "Pièces de démonstration fictives inspirées de votre capture.",
    layoutSummary: "En-tête épuré, bannière éditoriale, grille de catégories et sélection produits fictive.",
    navigationLabels: ["Accueil", "Univers", "Sélection", "Histoire"],
    hasCartCounter: true,
    fontPairing: "editorial-serif",
    cardRadius: "rounded",
    palette: {
      background: "#faf8f5",
      surface: "#ffffff",
      text: "#172033",
      mutedText: "#5b6470",
      primary: "#172033",
      accent: "#9b563e",
      border: "#e5ddd2",
    },
    sections: [
      {
        id: "hero-main",
        type: "hero",
        eyebrow: "Collection démo",
        title: "Céramique de table fictive",
        subtitle: "Brouillon responsive généré sans données métier réelles.",
        alignment: "left",
        tone: "light",
        columns: 2,
        primaryCtaLabel: "Explorer la sélection",
        secondaryCtaLabel: "Notre démarche",
        suggestedZone: "none",
        items: [],
      },
      {
        id: "cats-main",
        type: "categories-grid",
        eyebrow: "Univers",
        title: "Nos catégories exemples",
        subtitle: "Reliez ces cartes à votre catalogue dans l’onglet Commerce.",
        alignment: "left",
        tone: "surface",
        columns: 3,
        primaryCtaLabel: "",
        secondaryCtaLabel: "",
        suggestedZone: "shop-categories",
        items: [
          {
            label: "Arts de la table (démo)",
            subtitle: "Catégorie fictive",
            badge: "",
            fictionalPriceLabel: "",
            fictionalCompareAtLabel: "",
            hasVariantSelector: false,
            variantPlaceholderLabels: [],
            ctaLabel: "Voir",
            suggestedAction: "none",
          },
          {
            label: "Objets décoratifs (démo)",
            subtitle: "Catégorie fictive",
            badge: "",
            fictionalPriceLabel: "",
            fictionalCompareAtLabel: "",
            hasVariantSelector: false,
            variantPlaceholderLabels: [],
            ctaLabel: "Voir",
            suggestedAction: "none",
          },
        ],
      },
      {
        id: "products-main",
        type: "featured-products",
        eyebrow: "Sélection fictive",
        title: "Articles de démonstration",
        subtitle: "Tarifs et options fictifs jusqu’à liaison manuelle.",
        alignment: "left",
        tone: "light",
        columns: 3,
        primaryCtaLabel: "",
        secondaryCtaLabel: "",
        suggestedZone: "shop-featured-products",
        items: [
          {
            label: "Vase Exemple 01",
            subtitle: "Fiche fictive avec variantes de démonstration.",
            badge: "Nouveauté",
            fictionalPriceLabel: "00,00 CHF",
            fictionalCompareAtLabel: "00,00 CHF",
            hasVariantSelector: true,
            variantPlaceholderLabels: ["Format S (démo)", "Format M (démo)"],
            ctaLabel: "Ajouter au panier",
            suggestedAction: "add-to-cart",
          },
          {
            label: "Bol Exemple 02",
            subtitle: "Fiche fictive simple.",
            badge: "",
            fictionalPriceLabel: "00,00 CHF",
            fictionalCompareAtLabel: "",
            hasVariantSelector: false,
            variantPlaceholderLabels: [],
            ctaLabel: "Ajouter au panier",
            suggestedAction: "add-to-cart",
          },
        ],
      },
      {
        id: "footer-main",
        type: "footer",
        eyebrow: "",
        title: "Atelier Exemple Céramique",
        subtitle: "Brouillon privé MAZIGHO Studio.",
        alignment: "left",
        tone: "dark",
        columns: 3,
        primaryCtaLabel: "",
        secondaryCtaLabel: "",
        suggestedZone: "none",
        items: [],
      },
    ],
    designNotes: ["Palette chaude détectée sur fond clair."],
    ...overrides,
  };
}

describe("screenshot-to-store strict Zod blueprint & deterministic generator", () => {
  it("enforces strict Zod enums and rejects invalid enum values or non-hex colors", () => {
    const valid = makeValidBlueprint();
    expect(screenshotStoreBlueprintSchema.safeParse(valid).success).toBe(true);

    expect(
      screenshotStoreBlueprintSchema.safeParse({ ...valid, detectedLanguage: "fr | en" }).success
    ).toBe(false);
    expect(
      screenshotStoreBlueprintSchema.safeParse({ ...valid, styleDirection: "minimal | luxury" }).success
    ).toBe(false);
    expect(
      screenshotStoreBlueprintSchema.safeParse({ ...valid, fontPairing: "comic-sans" }).success
    ).toBe(false);
    expect(
      screenshotStoreBlueprintSchema.safeParse({
        ...valid,
        palette: { ...valid.palette, primary: "red" },
      }).success
    ).toBe(false);
  });

  it("generates sanitized responsive fragment and document HTML/CSS with zero auto commerce bindings", () => {
    const blueprint = makeValidBlueprint({
      fictionalBrandName: "Atelier <script>alert(1)</script> Exemple",
    });

    const fragmentDraft = buildDraftFromScreenshotBlueprint(blueprint, "fragment");
    expect(fragmentDraft.format).toBe("fragment");
    expect(fragmentDraft.containsAutoBindings).toBe(false);
    expect(fragmentDraft.html).not.toContain("<script");
    expect(fragmentDraft.html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(fragmentDraft.html).not.toMatch(/data-mazigho-(?:zone|component|field|action)=/i);

    // Audit confirms 0 auto-bound commerce elements
    const audit = auditVisualCommerceBindings(fragmentDraft.html, {
      commerceEnabled: true,
      hasStore: true,
    });
    expect(audit.summary.totalZones).toBe(0);
    expect(audit.summary.totalComponents).toBe(0);
    expect(audit.summary.totalFields).toBe(0);
    expect(audit.summary.totalActions).toBe(0);

    // Detection surfaces manual binding candidates for Commerce tab
    const detectedKinds = fragmentDraft.detectedCommerce.candidates.map(
      c => `${c.suggestedKind}:${c.suggestedValue}`
    );
    expect(detectedKinds).toContain("zone:shop-categories");
    expect(detectedKinds).toContain("zone:shop-products");
    expect(detectedKinds).toContain("component:product-card");
    expect(detectedKinds).toContain("component:category-card");
    expect(detectedKinds).toContain("field:cart.count");
    expect(detectedKinds).toContain("field:product.variantSelector");
    expect(detectedKinds).toContain("action:add-to-cart");
    expect(detectedKinds).toContain("action:view-product");
    expect(detectedKinds).toContain("action:open-cart");
    expect(detectedKinds).toContain("action:open-checkout");

    // Responsive CSS & allowlisted font URLs
    expect(fragmentDraft.css).toContain("@media(max-width:767px)");
    expect(fragmentDraft.css).toContain("@media(max-width:1024px)");
    expect(fragmentDraft.css).toContain("box-sizing: border-box");
    expect(fragmentDraft.fontUrls.length).toBeGreaterThan(0);
    expect(fragmentDraft.fontUrls.every(url => isAllowlistedVisualFontUrl(url))).toBe(true);

    // Document mode wraps complete valid HTML document
    const documentDraft = buildDraftFromScreenshotBlueprint(blueprint, "document");
    expect(documentDraft.format).toBe("document");
    expect(documentDraft.fullDocumentHtml).toMatch(/^<!doctype html><html lang="fr">/i);
    expect(documentDraft.fullDocumentHtml).toContain("<style>");
    expect(documentDraft.fullDocumentHtml).not.toContain("<script");
  });

  it("uses thematic fictional fallback content when the blueprint has no card items", () => {
    const base = makeValidBlueprint();
    const blueprint = makeValidBlueprint({
      fictionalBrandName: "Atelier Pâtisserie",
      fictionalTagline: "Ingrédients et ustensiles pour pâtisser.",
      layoutSummary: "Boutique fictive de produits pour gâteaux et pâtisserie.",
      sections: base.sections.map(section =>
        section.type === "categories-grid" || section.type === "featured-products"
          ? { ...section, items: [] }
          : section
      ),
    });

    const draft = buildDraftFromScreenshotBlueprint(blueprint, "fragment");
    expect(draft.html).toContain("Ingrédients");
    expect(draft.html).toContain("Moules et ustensiles");
    expect(draft.html).toContain("Coffret de décoration Atelier");
    expect(draft.html).not.toContain("Catégorie démo 01");
    expect(draft.html).not.toContain("Article démo 01");
  });
});

describe("screenshot-to-store Railway model policy, binary security and burst limits", () => {
  beforeEach(() => {
    resetScreenshotBuilderBurstLimitForTests();
  });

  it("fails closed when feature is disabled, API key missing, model missing, deprecated or outside allowlist", () => {
    expect(getScreenshotBuilderRuntimeConfig({}).ready).toBe(false);
    expect(() => resolveAuthorizedVisionModel({})).toThrowError(ScreenshotStoreGeneratorError);

    expect(() =>
      resolveAuthorizedVisionModel({
        SCREENSHOT_BUILDER_ENABLED: "true",
      })
    ).toThrowError(/GEMINI_API_KEY/);

    expect(() =>
      resolveAuthorizedVisionModel({
        SCREENSHOT_BUILDER_ENABLED: "true",
        GEMINI_API_KEY: "test-key",
      })
    ).toThrowError(/SCREENSHOT_BUILDER_MODEL/);

    expect(isDeprecatedVisionModel("gemini-1.5-flash")).toBe(true);
    expect(isDeprecatedVisionModel("gemini-2.0-flash")).toBe(true);
    expect(() =>
      resolveAuthorizedVisionModel({
        SCREENSHOT_BUILDER_ENABLED: "true",
        GEMINI_API_KEY: "test-key",
        SCREENSHOT_BUILDER_MODEL: "gemini-2.0-flash",
        SCREENSHOT_BUILDER_ALLOWED_MODELS: "gemini-2.0-flash",
      })
    ).toThrowError(/obsolète/);

    expect(() =>
      resolveAuthorizedVisionModel({
        SCREENSHOT_BUILDER_ENABLED: "true",
        GEMINI_API_KEY: "test-key",
        SCREENSHOT_BUILDER_MODEL: "gemini-4-hydrogen",
        SCREENSHOT_BUILDER_ALLOWED_MODELS: "gemini-3.1-flash-lite",
      })
    ).toThrowError(/SCREENSHOT_BUILDER_ALLOWED_MODELS/);

    const resolved = resolveAuthorizedVisionModel({
      SCREENSHOT_BUILDER_ENABLED: "true",
      GEMINI_API_KEY: "test-key",
      SCREENSHOT_BUILDER_MODEL: "gemini-4-hydrogen",
      SCREENSHOT_BUILDER_ALLOWED_MODELS: "gemini-4-hydrogen,gemini-3.1-flash-lite",
    });
    expect(resolved.model).toBe("gemini-4-hydrogen");
    expect(resolved.config.ready).toBe(true);
  });

  it("validates PNG/JPEG/WebP magic bytes in RAM and rejects spoofed, SVG or oversized inputs", () => {
    const valid = decodeAndValidateScreenshotsInRam([
      { dataUrl: VALID_PNG_DATA_URL, role: "homepage" },
      { dataUrl: VALID_JPEG_DATA_URL, role: "catalog" },
      { dataUrl: VALID_WEBP_DATA_URL, role: "product" },
    ]);
    expect(valid.map(item => item.mimeType)).toEqual([
      "image/png",
      "image/jpeg",
      "image/webp",
    ]);

    const svgDataUrl = `data:image/svg+xml;base64,${Buffer.from("<svg><script>alert(1)</script></svg>").toString("base64")}`;
    expect(() =>
      decodeAndValidateScreenshotsInRam([{ dataUrl: svgDataUrl, role: "homepage" }])
    ).toThrowError(/PNG, JPEG et WebP/);

    const spoofedPng = `data:image/png;base64,${Buffer.from("<html><body>not a png</body></html>").toString("base64")}`;
    expect(() =>
      decodeAndValidateScreenshotsInRam([{ dataUrl: spoofedPng, role: "homepage" }])
    ).toThrowError(/signature binaire/);

    expect(() =>
      decodeAndValidateScreenshotsInRam([
        { dataUrl: VALID_PNG_DATA_URL, role: "homepage" },
        { dataUrl: VALID_PNG_DATA_URL, role: "catalog" },
        { dataUrl: VALID_PNG_DATA_URL, role: "product" },
        { dataUrl: VALID_PNG_DATA_URL, role: "mobile" },
        { dataUrl: VALID_PNG_DATA_URL, role: "detail" },
      ])
    ).toThrowError(/1 et 4/);
  });

  it("executes end-to-end generation with injected vision caller, clears RAM buffers and enforces safety flags", async () => {
    let capturedBuffer: Buffer | null = null;
    const blueprint = makeValidBlueprint();
    const result = await generateStoreDraftFromScreenshots(
      {
        screenshots: [{ dataUrl: VALID_PNG_DATA_URL, role: "homepage" }],
        outputFormat: "fragment",
        brandHint: "Boutique fictive noir graphite, blanc doré et orange énergique",
      },
      {
        env: {
          SCREENSHOT_BUILDER_ENABLED: "true",
          GEMINI_API_KEY: "test-server-only-key",
          SCREENSHOT_BUILDER_MODEL: "gemini-4-hydrogen",
          SCREENSHOT_BUILDER_ALLOWED_MODELS: "gemini-4-hydrogen",
        },
        visionCaller: async ({ screenshots }) => {
          capturedBuffer = screenshots[0].buffer;
          expect(capturedBuffer[0]).toBe(0x89);
          return JSON.stringify(blueprint);
        },
      }
    );

    expect(result.modelUsed).toBe("gemini-4-hydrogen");
    expect(result.publicationExecuted).toBe(false);
    expect(result.autoSaved).toBe(false);
    expect(result.autoCommerceBound).toBe(false);
    expect(result.draft.containsAutoBindings).toBe(false);
    expect(result.analysis.palette.primary).toBe("#202020");
    expect(result.analysis.palette.accent).toBe("#e07819");
    // Buffer was zeroed in finally block
    expect(capturedBuffer).not.toBeNull();
    expect(Array.from(capturedBuffer!).every(byte => byte === 0)).toBe(true);
  });

  it("normalizes close Gemini blueprint variants before strict validation", () => {
    const normalized = normalizeScreenshotBlueprintPayload({
      detectedLanguage: "fr-FR",
      styleDirection: "contemporary",
      pageKind: "category",
      fictionalBrandName: "",
      layoutSummary: "",
      navigationLabels: ["Accueil"],
      palette: {
        background: "rgb(255,255,255)",
        surface: "#ffffff",
        text: "#172033",
        mutedText: "#5b6470",
        primary: "#172033",
        accent: "#9b563e",
        border: "#e5ddd2",
      },
      sections: [
        {
          id: "categories",
          type: "category-grid",
          alignment: "right",
          tone: "warm",
          columns: "3",
          items: [],
        },
      ],
    });

    expect(screenshotStoreBlueprintSchema.safeParse(normalized).success).toBe(true);
    expect(normalized.pageKind).toBe("catalog-landing");
    expect(normalized.sections.length).toBeGreaterThanOrEqual(3);
    expect(normalized.sections[0]?.type).toBe("categories-grid");
    expect(normalized.navigationLabels.length).toBeGreaterThanOrEqual(2);
  });

  it("enforces burst rate limiting (3 requests per 10 minutes per operator)", () => {
    const baseTime = 1_700_000_000_000;
    expect(consumeScreenshotBuilderBurstLimit(99, baseTime).allowed).toBe(true);
    expect(consumeScreenshotBuilderBurstLimit(99, baseTime + 1000).allowed).toBe(true);
    expect(consumeScreenshotBuilderBurstLimit(99, baseTime + 2000).allowed).toBe(true);
    const fourth = consumeScreenshotBuilderBurstLimit(99, baseTime + 3000);
    expect(fourth.allowed).toBe(false);
    expect(fourth.retryAfterSeconds).toBeGreaterThan(0);

    // Different user unaffected
    expect(consumeScreenshotBuilderBurstLimit(100, baseTime + 3000).allowed).toBe(true);
    // Allowed again after window expires
    expect(consumeScreenshotBuilderBurstLimit(99, baseTime + 10 * 60 * 1000 + 1).allowed).toBe(true);
  });
});
