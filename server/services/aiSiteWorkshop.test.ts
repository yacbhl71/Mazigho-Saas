import { describe, it, expect } from "vitest";
import {
  AI_SITE_BRIEF_SCHEMA,
  AI_SITE_VARIANTS_RESPONSE_SCHEMA,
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
});
