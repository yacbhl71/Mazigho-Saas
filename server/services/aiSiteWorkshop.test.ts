import { describe, it, expect, vi, beforeEach } from "vitest";

const invokeLLMMock = vi.hoisted(() => vi.fn());
vi.mock("../_core/llm", () => ({ invokeLLM: invokeLLMMock }));

import {
  AI_SITE_BRIEF_SCHEMA,
  AI_SITE_TREE_SCHEMA,
  GENERATION_AUDIT_REPORT_SCHEMA,
  SAMPLE_BRIEFS,
} from "../../shared/aiSiteWorkshop";
import { generateAiSiteTree } from "./aiSiteWorkshopGenerator";

describe("AI Site Workshop Schemas & Generator Tests", () => {
  beforeEach(() => {
    invokeLLMMock.mockRejectedValue(new Error("network unavailable in deterministic test"));
  });

  it("validates sample briefs correctly", () => {
    expect(AI_SITE_BRIEF_SCHEMA.safeParse(SAMPLE_BRIEFS.artisan).success).toBe(true);
    expect(AI_SITE_BRIEF_SCHEMA.safeParse(SAMPLE_BRIEFS.association).success).toBe(true);
    expect(AI_SITE_BRIEF_SCHEMA.safeParse(SAMPLE_BRIEFS.yacithe).success).toBe(true);
  });

  it("rejects dangerous call-to-action URLs and unknown block fields", () => {
    const result = AI_SITE_TREE_SCHEMA.safeParse({
      projectName: "Projet sûr",
      projectType: "site_vitrine",
      paletteHint: { primary: "#123456", secondary: "#654321", background: "#ffffff" },
      pages: [{
        id: "home",
        title: "Accueil",
        slug: "/",
        blocks: [{
          id: "hero",
          type: "hero_banner",
          heading: "Titre",
          contentSummary: "Résumé",
          callToActionLabel: "Ouvrir",
          callToActionHref: "javascript:alert(1)",
        }],
      }],
    });
    expect(result.success).toBe(false);

    const strictResult = AI_SITE_TREE_SCHEMA.safeParse({
      projectName: "Projet sûr",
      projectType: "site_vitrine",
      paletteHint: { primary: "#123456", secondary: "#654321", background: "#ffffff" },
      pages: [{ id: "home", title: "Accueil", slug: "/", unexpected: true, blocks: [{ id: "hero", type: "hero_banner", heading: "Titre", contentSummary: "Résumé" }] }],
    });
    expect(strictResult.success).toBe(false);
  });

  it("uses the deterministic fallback when no LLM network is available", async () => {
    const { tree } = await generateAiSiteTree(SAMPLE_BRIEFS.artisan);
    expect(tree.pages.length).toBeGreaterThan(0);
    expect(invokeLLMMock).toHaveBeenCalled();
  });

  it("returns the fallback quickly when the LLM provider times out", async () => {
    invokeLLMMock.mockImplementation(() => new Promise(() => undefined));
    const startedAt = Date.now();
    const { tree } = await generateAiSiteTree(SAMPLE_BRIEFS.association);
    expect(tree.projectType).toBe("association");
    expect(Date.now() - startedAt).toBeLessThan(4000);
  }, 6000);

  it("is idempotent for the same deterministic brief", async () => {
    const first = await generateAiSiteTree(SAMPLE_BRIEFS.artisan);
    const second = await generateAiSiteTree(SAMPLE_BRIEFS.artisan);
    expect(second).toEqual(first);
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

  it("preserves a generic site_vitrine classification in the fallback", async () => {
    const brief = {
      clientName: "Cycle Horizon",
      projectType: "site_vitrine" as const,
      taglineOrSignature: "Rouler plus loin, simplement.",
      targetAudience: "Cyclistes urbains et amateurs de mobilité légère",
      toneAndStyle: "Clair, dynamique et accessible",
      primaryColorHex: "#176B87",
      customNotes: "Vélos urbains, vélos électriques et motos légères. Aucun prix ni stock réel.",
    };

    const { tree } = await generateAiSiteTree(brief);

    expect(tree.projectType).toBe("site_vitrine");
    expect(tree.projectName).toBe("Cycle Horizon");
    expect(tree.pages.length).toBeGreaterThan(0);
  }, 15000);
});
