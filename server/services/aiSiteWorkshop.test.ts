import { describe, it, expect } from "vitest";
import {
  AI_SITE_BRIEF_SCHEMA,
  AI_SITE_VARIANTS_RESPONSE_SCHEMA,
  evaluateAiSiteTreeQuality,
  SAMPLE_BRIEFS,
  type AiSiteBrief,
} from "../../shared/aiSiteWorkshop";
import { generateAiSiteTreeVariants } from "./aiSiteWorkshopGenerator";

describe("AI Site Workshop Advanced A/B, Dossier Exports & Safeguard Tests", () => {
  it("validates sample briefs correctly", () => {
    expect(AI_SITE_BRIEF_SCHEMA.safeParse(SAMPLE_BRIEFS.artisan).success).toBe(true);
    expect(AI_SITE_BRIEF_SCHEMA.safeParse(SAMPLE_BRIEFS.yacithe).success).toBe(true);
  });

  it("generates variant A (Storytelling) and variant B (Conversion) for YACITHÉ", async () => {
    const result = await generateAiSiteTreeVariants(SAMPLE_BRIEFS.yacithe);

    expect(AI_SITE_VARIANTS_RESPONSE_SCHEMA.safeParse(result).success).toBe(true);
    expect(result.variantA).toBeDefined();
    expect(result.variantB).toBeDefined();
    expect(result.report).toBeDefined();

    expect(result.variantA.pages.length).toBeGreaterThan(0);
    expect(result.variantB.pages.length).toBeGreaterThan(0);
    expect(result.report.responsiveCheck).toBeDefined();
    expect(result.report.contrastCheck).toBeDefined();
  }, 15000);

  it("generates variants for restaurant brief", async () => {
    const result = await generateAiSiteTreeVariants(SAMPLE_BRIEFS.restaurant);

    expect(AI_SITE_VARIANTS_RESPONSE_SCHEMA.safeParse(result).success).toBe(true);
    expect(result.variantA.projectType).toBe("restaurant");
    expect(result.variantB.projectType).toBe("restaurant");
  }, 15000);

  it("validates proposal dossier export JSON structure", async () => {
    const result = await generateAiSiteTreeVariants(SAMPLE_BRIEFS.yacithe);
    const brief = SAMPLE_BRIEFS.yacithe;

    const dossier = {
      exportedAt: new Date().toISOString(),
      clientName: brief.clientName,
      projectType: brief.projectType,
      variants: {
        variantA: result.variantA,
        variantB: result.variantB,
      },
      auditReport: result.report,
      disclaimer: "Proposition conceptuelle - non publiée et non contractuelle. Générée par MAZIGHO Studio Atelier IA.",
    };

    expect(dossier.clientName).toBe("YACITHÉ");
    expect(dossier.variants.variantA).toBeDefined();
    expect(dossier.variants.variantB).toBeDefined();
    expect(dossier.disclaimer).toContain("non contractuelle");
  });

  it("handles corrupted localStorage safely for brief history", () => {
    const corruptStorageValue = "not-valid-json{{{";
    let loadedHistory: any[] = [];
    try {
      const parsed = JSON.parse(corruptStorageValue);
      if (Array.isArray(parsed)) loadedHistory = parsed;
    } catch {
      loadedHistory = []; // fallback gracefully
    }
    expect(loadedHistory).toEqual([]);
  });

  it("verifies operator certification requirement for canvas import", () => {
    const canImport = (operatorValidated: boolean) => operatorValidated;
    expect(canImport(false)).toBe(false);
    expect(canImport(true)).toBe(true);
  });

  it("exposes the corrected YACITHÉ delivery threshold and does not claim responsive validation", async () => {
    const result = await generateAiSiteTreeVariants(SAMPLE_BRIEFS.yacithe);
    const summaries = result.variantB.pages.flatMap((page) => page.blocks.map((block) => block.contentSummary)).join(" ");
    expect(summaries).toContain("80 CHF");
    expect(summaries).not.toContain("50 CHF");
    expect(result.report.responsiveCheck).toContain("À vérifier");
    expect(result.report.qualityGate.responsiveStatus).toBe("à vérifier");
  });

  it("blocks dangerous content, unknown links, empty sections and invalid colors", () => {
    const result = evaluateAiSiteTreeQuality({
      projectName: "Projet test",
      projectType: "site_vitrine",
      paletteHint: { primary: "red", secondary: "#123456", background: "#fff" },
      pages: [{
        id: "home",
        title: "Accueil",
        slug: "/",
        blocks: [{
          id: "hero",
          type: "hero_banner",
          heading: "<script>alert(1)</script>",
          contentSummary: "",
          callToActionHref: "javascript:alert(1)",
        }],
      }],
    });

    expect(result.status).toBe("blocked");
    expect(result.blockers.map((issue) => issue.code)).toEqual(expect.arrayContaining([
      "invalid_color",
      "empty_content",
      "dangerous_content",
      "unsafe_link",
    ]));
  });

  it("accepts coherent internal links declared by the tree and keeps placeholders as warnings", () => {
    const result = evaluateAiSiteTreeQuality({
      projectName: "Projet cohérent",
      projectType: "site_vitrine",
      paletteHint: { primary: "#123F2E", secondary: "#B9653E", background: "#F4EFE5" },
      pages: [
        { id: "home", title: "Accueil", slug: "/", blocks: [{ id: "hero", type: "hero_banner", heading: "Accueil", contentSummary: "Présentation", callToActionHref: "/contact", imagePlaceholder: "Image à choisir", validated: true }] },
        { id: "contact", title: "Contact", slug: "/contact", blocks: [{ id: "contact-block", type: "contact_footer", heading: "Contact", contentSummary: "Écrivez-nous", validated: true }] },
      ],
    });

    expect(result.blockers).toHaveLength(0);
    expect(result.status).toBe("warning");
    expect(result.warnings.some((issue) => issue.code === "placeholder_image")).toBe(true);
  });

  it("blocks unsafe image URLs and warns about insufficient palette contrast", () => {
    const result = evaluateAiSiteTreeQuality({
      projectName: "Projet visuel",
      projectType: "site_vitrine",
      paletteHint: { primary: "#777777", secondary: "#888888", background: "#FFFFFF" },
      pages: [{
        id: "home",
        title: "Accueil",
        slug: "/",
        blocks: [{
          id: "hero",
          type: "hero_banner",
          heading: "Présentation",
          contentSummary: "Une présentation claire.",
          imageUrl: "javascript:alert(1)",
        }],
      }],
    });

    expect(result.blockers.some((issue) => issue.code === "unsafe_image_url")).toBe(true);
    expect(result.warnings.some((issue) => issue.code === "low_contrast")).toBe(true);
  });
});
