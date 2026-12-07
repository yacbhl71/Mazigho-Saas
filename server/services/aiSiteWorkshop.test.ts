import { describe, it, expect } from "vitest";
import {
  AI_SITE_BRIEF_SCHEMA,
  AI_SITE_TREE_SCHEMA,
  GENERATION_AUDIT_REPORT_SCHEMA,
  SAMPLE_BRIEFS,
} from "../../shared/aiSiteWorkshop";
import { generateAiSiteTree } from "./aiSiteWorkshopGenerator";

describe("AI Site Workshop Schemas & Generator Tests", () => {
  it("validates sample briefs correctly including extended fields", () => {
    expect(AI_SITE_BRIEF_SCHEMA.safeParse(SAMPLE_BRIEFS.artisan).success).toBe(true);
    expect(AI_SITE_BRIEF_SCHEMA.safeParse(SAMPLE_BRIEFS.association).success).toBe(true);
    expect(AI_SITE_BRIEF_SCHEMA.safeParse(SAMPLE_BRIEFS.yacithe).success).toBe(true);
    expect(AI_SITE_BRIEF_SCHEMA.safeParse(SAMPLE_BRIEFS.restaurant).success).toBe(true);
    expect(AI_SITE_BRIEF_SCHEMA.safeParse(SAMPLE_BRIEFS.service_professionnel).success).toBe(true);
  });

  it("generates site tree, audit report and image placeholders for YACITHÉ hybrid boutique", async () => {
    const { tree, report } = await generateAiSiteTree(SAMPLE_BRIEFS.yacithe);

    expect(AI_SITE_TREE_SCHEMA.safeParse(tree).success).toBe(true);
    expect(GENERATION_AUDIT_REPORT_SCHEMA.safeParse(report).success).toBe(true);

    expect(tree.projectType).toBe("boutique_hybride");
    expect(tree.projectName).toBe("YACITHÉ");
    expect(tree.pages.length).toBeGreaterThan(0);
    expect(tree.pages[0].blocks[0].imagePlaceholder).toBeDefined();
    expect(report.pagesCreatedCount).toBe(tree.pages.length);
    expect(report.responsiveCheck).toBeDefined();
    expect(report.contrastCheck).toBeDefined();
    expect(report.accessibilityHints.length).toBeGreaterThan(0);
  }, 15000);

  it("generates site tree for restaurant brief", async () => {
    const { tree, report } = await generateAiSiteTree(SAMPLE_BRIEFS.restaurant);

    expect(AI_SITE_TREE_SCHEMA.safeParse(tree).success).toBe(true);
    expect(tree.projectType).toBe("restaurant");
    expect(report.blocksUsedCount).toBeGreaterThan(0);
  }, 15000);

  it("generates site tree for service professionnel brief", async () => {
    const { tree, report } = await generateAiSiteTree(SAMPLE_BRIEFS.service_professionnel);

    expect(AI_SITE_TREE_SCHEMA.safeParse(tree).success).toBe(true);
    expect(tree.projectType).toBe("service_professionnel");
    expect(report.internalLinks).toContain("/");
  }, 15000);
});
