import { describe, it, expect } from "vitest";
import {
  AI_SITE_BRIEF_SCHEMA,
  AI_SITE_TREE_SCHEMA,
  GENERATION_AUDIT_REPORT_SCHEMA,
  SAMPLE_BRIEFS,
} from "../../shared/aiSiteWorkshop";
import { generateAiSiteTree } from "./aiSiteWorkshopGenerator";

describe("AI Site Workshop Schemas & Generator Tests", () => {
  it("validates sample briefs correctly", () => {
    expect(AI_SITE_BRIEF_SCHEMA.safeParse(SAMPLE_BRIEFS.artisan).success).toBe(true);
    expect(AI_SITE_BRIEF_SCHEMA.safeParse(SAMPLE_BRIEFS.association).success).toBe(true);
    expect(AI_SITE_BRIEF_SCHEMA.safeParse(SAMPLE_BRIEFS.yacithe).success).toBe(true);
  });

  it("generates site tree and audit report for YACITHÉ hybrid boutique", async () => {
    const { tree, report } = await generateAiSiteTree(SAMPLE_BRIEFS.yacithe);

    expect(AI_SITE_TREE_SCHEMA.safeParse(tree).success).toBe(true);
    expect(GENERATION_AUDIT_REPORT_SCHEMA.safeParse(report).success).toBe(true);

    expect(tree.projectType).toBe("boutique_hybride");
    expect(tree.projectName).toBe("YACITHÉ");
    expect(tree.pages.length).toBeGreaterThan(0);
    expect(report.pagesCreatedCount).toBe(tree.pages.length);
    expect(report.missingOrPlaceholderImages.length).toBeGreaterThan(0);
    expect(report.fictionalOrConfirmationElements.length).toBeGreaterThan(0);
  }, 15000);

  it("generates site tree for artisan brief", async () => {
    const { tree, report } = await generateAiSiteTree(SAMPLE_BRIEFS.artisan);

    expect(AI_SITE_TREE_SCHEMA.safeParse(tree).success).toBe(true);
    expect(tree.projectType).toBe("artisan");
    expect(report.blocksUsedCount).toBeGreaterThan(0);
  }, 15000);

  it("generates site tree for association brief", async () => {
    const { tree, report } = await generateAiSiteTree(SAMPLE_BRIEFS.association);

    expect(AI_SITE_TREE_SCHEMA.safeParse(tree).success).toBe(true);
    expect(tree.projectType).toBe("association");
    expect(report.internalLinks).toContain("/");
  }, 15000);
});
