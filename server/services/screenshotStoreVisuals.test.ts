import { describe, expect, it, vi } from "vitest";
import { screenshotStoreBlueprintSchema } from "../../shared/screenshotStoreDraft";

vi.mock("../_core/imageGeneration", () => ({
  generateImage: vi.fn(async ({ prompt }: { prompt: string }) => ({
    url: `https://cdn.example.test/${prompt.includes("wide editorial") ? "hero" : "visual"}.jpg`,
  })),
}));

import {
  generateScreenshotStoreVisuals,
  resolveGeneratedVisualUrl,
  resolvePublicBaseUrlFromRequest,
} from "./screenshotStoreVisuals";
import { generateImage } from "../_core/imageGeneration";

const blueprint = screenshotStoreBlueprintSchema.parse({
  detectedLanguage: "fr",
  styleDirection: "editorial",
  pageKind: "storefront-home",
  fictionalBrandName: "Atelier Exemple",
  fictionalTagline: "Un univers fictif et éditable.",
  layoutSummary: "En-tête éditorial, hero, catégories et produits fictifs.",
  navigationLabels: ["Accueil", "Univers", "Sélection"],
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
    { id: "hero", type: "hero", title: "Une collection fictive", subtitle: "Texte de démonstration" },
    { id: "categories", type: "categories-grid", title: "Univers" },
    { id: "products", type: "featured-products", title: "Sélection" },
    { id: "story", type: "editorial-story", title: "Notre histoire" },
  ],
});

describe("screenshot store visual generation", () => {
  it("resolves local fallback paths only against an explicitly configured public backend", () => {
    expect(
      resolveGeneratedVisualUrl("/generated/hero.jpg", {
        MAZIGHO_PUBLIC_URL: "https://staging.example.test/",
      })
    ).toBe("https://staging.example.test/generated/hero.jpg");
    expect(
      resolveGeneratedVisualUrl("/generated/hero.jpg", {})
    ).toBeNull();
    expect(resolveGeneratedVisualUrl("//untrusted.example.test/image.jpg", {
      MAZIGHO_PUBLIC_URL: "https://staging.example.test",
    })).toBeNull();
  });

  it("derives a safe public base URL from the forwarded staging request host", () => {
    expect(
      resolvePublicBaseUrlFromRequest({
        protocol: "http",
        headers: {
          host: "mazigho-saas-staging-screenshot-builder.up.railway.app",
          "x-forwarded-proto": "https",
        },
      })
    ).toBe("https://mazigho-saas-staging-screenshot-builder.up.railway.app");
    expect(
      resolvePublicBaseUrlFromRequest({
        protocol: "https",
        headers: { host: "https://untrusted.example.test" },
      })
    ).toBeNull();
  });

  it("injects generated visuals into placeholders without source screenshots or auto commerce bindings", async () => {
    const result = await generateScreenshotStoreVisuals(blueprint, "fragment");

    expect(result.visuals).toHaveLength(8);
    expect(result.failedRoles).toEqual([]);
    expect(result.draft.html).toContain("data-mazigho-media-role=\"screenshot-hero\"");
    expect(result.draft.html).toContain("data-mazigho-media-role=\"screenshot-categories\"");
    expect(result.draft.html).toContain("data-mazigho-media-role=\"screenshot-products\"");
    expect(result.draft.html).toContain("data-mazigho-media-role=\"screenshot-editorial\"");
    expect(result.draft.html).not.toContain("data:image");
    expect(result.draft.html).not.toContain("capture");
    expect(result.draft.containsAutoBindings).toBe(false);

    const prompts = vi.mocked(generateImage).mock.calls.map(([input]) => input.prompt);
    expect(prompts).toHaveLength(8);
    expect(prompts.every(prompt => prompt.includes("never create a screenshot or mockup of a website"))).toBe(true);
    expect(prompts.every(prompt => prompt.includes("navigation bar, menu, header, footer"))).toBe(true);
    expect(prompts.some(prompt => prompt.includes("wide lifestyle or product-atmosphere scene only"))).toBe(true);
  });

  it("supports an economical four-visual generation mode", async () => {
    vi.mocked(generateImage).mockClear();
    const result = await generateScreenshotStoreVisuals(blueprint, "fragment", null, 4);

    expect(result.visuals).toHaveLength(4);
    expect(vi.mocked(generateImage)).toHaveBeenCalledTimes(4);
    expect(result.visuals.map(visual => visual.role)).toEqual([
      "hero",
      "categories",
      "categories",
      "products",
    ]);
  });
});
