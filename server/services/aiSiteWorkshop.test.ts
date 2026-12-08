import { describe, it, expect } from "vitest";
import {
  AI_SITE_BRIEF_SCHEMA,
  AI_SITE_VARIANTS_RESPONSE_SCHEMA,
  SAMPLE_BRIEFS,
} from "../../shared/aiSiteWorkshop";
import { generateAiSiteTreeVariants } from "./aiSiteWorkshopGenerator";

describe("AI Site Workshop Advanced A/B & Generator Tests", () => {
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
});
