import { generateImage } from "../_core/imageGeneration";
import {
  buildDraftFromScreenshotBlueprint,
  type GeneratedScreenshotDraft,
  type ScreenshotOutputFormat,
  type ScreenshotStoreBlueprint,
} from "../../shared/screenshotStoreDraft";

export type ScreenshotVisualRole = "hero" | "categories" | "products" | "editorial";

export type GeneratedScreenshotVisual = {
  role: ScreenshotVisualRole;
  url: string;
  generated: true;
  slot?: number;
};

export type ScreenshotVisualGenerationResult = {
  draft: GeneratedScreenshotDraft;
  visuals: GeneratedScreenshotVisual[];
  failedRoles: ScreenshotVisualRole[];
};

type PublicRequestLike = {
  protocol?: string;
  headers?: Record<string, string | string[] | undefined>;
};

const VISUAL_ROLE_ORDER: ScreenshotVisualRole[] = ["hero", "categories", "products", "editorial"];

type VisualGenerationTask = {
  role: ScreenshotVisualRole;
  slot?: number;
  focus?: string;
};

function cleanPromptPart(value: string, fallback: string): string {
  const cleaned = String(value || "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 260);
  return cleaned || fallback;
}

function visualPrompt(
  blueprint: ScreenshotStoreBlueprint,
  role: ScreenshotVisualRole,
  focus?: string
): string {
  const theme = cleanPromptPart(
    `${blueprint.fictionalBrandName}. ${blueprint.fictionalTagline}. ${blueprint.layoutSummary}. ${blueprint.designNotes.join(" ")}`,
    "A fictional contemporary boutique with a warm, refined visual identity"
  );
  const palette = Object.values(blueprint.palette).join(", ");
  const focusText = focus ? ` Specific visual focus: ${cleanPromptPart(focus, "an original thematic variation")}.` : "";
  const common = `Create an original standalone photograph or editorial illustration for a private storefront draft. Theme: ${theme}.${focusText} Color direction: ${palette}. Style direction: ${blueprint.styleDirection}. This must be one continuous physical image scene, not a design mockup: never create a screenshot or mockup of a website, web page, mobile app, online shop, dashboard, browser window, device screen, navigation bar, menu, header, footer, cards, product grid, buttons, logo, interface or readable UI text. Never show color swatches, a color palette, a moodboard, sample tiles, a style guide, a color chart, a split-screen composition, decorative vertical bands or panels. Do not reproduce or embed any source screenshot. Use no real brand, no recognizable logo, no copied reference screenshot, no interface screenshot, no readable text, no watermark. The visual must be safe as an editable placeholder and must not depict a real catalog item or real commercial offer.`;

  switch (role) {
    case "hero":
      return `${common} Create a wide lifestyle or product-atmosphere scene only, with a clear calm area on the left and the visual subject on the right. Show physical objects, materials, landscape or a natural environment; do not show any screen, page, menu or layout. High-quality art direction, coherent lighting, 16:9 composition.`;
    case "categories":
      return `${common} Create a square atmospheric category-card photograph representing the store universe without text. Use one uninterrupted scene with natural materials and objects only, with no collage, no panels and no color samples. Strong simple composition, suitable for a category card, 1:1 composition.`;
    case "products":
      return `${common} Create a square fictional product still life suitable for a product-card placeholder. Show one coherent tabletop scene with the subject and a neutral continuous studio background; no collage, no panels, no swatch strip, no color board, no packaging text and no brand marks, 1:1 composition.`;
    case "editorial":
      return `${common} Create a horizontal editorial lifestyle image with a warm material-focused atmosphere and no people required. No text, 4:3 composition.`;
  }
}

export function resolveGeneratedVisualUrl(
  value: string | undefined,
  env: NodeJS.ProcessEnv = process.env
): string | null {
  if (!value) return null;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:") return null;
    return parsed.toString();
  } catch {
    if (!value.startsWith("/") || value.startsWith("//")) return null;
    const configuredBase = String(env.MAZIGHO_PUBLIC_URL || "").trim().replace(/\/+$/, "");
    const railwayDomain = String(env.RAILWAY_PUBLIC_DOMAIN || "").trim().replace(/^https?:\/\//i, "").replace(/\/+$/, "");
    const base = configuredBase || (railwayDomain ? `https://${railwayDomain}` : "");
    return base ? `${base}${value}` : null;
  }
}

export function resolvePublicBaseUrlFromRequest(request: PublicRequestLike): string | null {
  const rawHost = request.headers?.host;
  const host = Array.isArray(rawHost) ? rawHost[0] : rawHost;
  if (!host || !/^[a-z0-9.-]+(?::\d{1,5})?$/i.test(host)) return null;

  const forwardedProtocol = request.headers?.["x-forwarded-proto"];
  const protocolValue = Array.isArray(forwardedProtocol) ? forwardedProtocol[0] : forwardedProtocol;
  const protocol = String(protocolValue || request.protocol || "https")
    .split(",", 1)[0]
    .trim()
    .toLowerCase();
  if (protocol !== "https" && protocol !== "http") return null;
  return `${protocol}://${host}`;
}

function escapeHtmlAttribute(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function injectImagesIntoPlaceholders(
  html: string,
  selector: string,
  urls: string[],
  alt: string,
  mediaRole: string,
  repeat = false
): string {
  const escapedAlt = escapeHtmlAttribute(alt);
  let index = 0;
  const pattern = new RegExp(`(<[^>]*class="[^"]*${selector}[^"]*"[^>]*>)([\\s\\S]*?)(</(?:div|article)>)`, repeat ? "g" : "");
  return html.replace(pattern, (_match, opening, _content, closing) => {
    const url = urls[index] || urls[0];
    index += 1;
    if (!url) return `${opening}${_content}${closing}`;
    const escapedUrl = escapeHtmlAttribute(url);
    const image = `<img src="${escapedUrl}" alt="${escapedAlt}" data-mazigho-media-role="screenshot-${mediaRole}" style="display:block;width:100%;height:100%;min-height:inherit;object-fit:cover" />`;
    return `${opening}${image}${closing}`;
  });
}

function visualGenerationTasks(
  blueprint: ScreenshotStoreBlueprint,
  maxVisuals: 4 | 8
): VisualGenerationTask[] {
  const categorySection = blueprint.sections.find(section => section.type === "categories-grid");
  const productSection = blueprint.sections.find(section => section.type === "featured-products");
  const categories = (categorySection?.items ?? []).slice(0, 3).map((item, slot) => ({
    role: "categories" as const,
    slot,
    focus: item.label,
  }));
  const products = (productSection?.items ?? []).slice(0, 3).map((item, slot) => ({
    role: "products" as const,
    slot,
    focus: item.label,
  }));
  while (categories.length < 3) categories.push({ role: "categories", slot: categories.length, focus: `category universe ${categories.length + 1}` });
  while (products.length < 3) products.push({ role: "products", slot: products.length, focus: `fictional product still life ${products.length + 1}` });
  const tasks: VisualGenerationTask[] = [
    { role: "hero", focus: blueprint.fictionalTagline },
    ...(maxVisuals === 4 ? categories.slice(0, 2) : categories),
    ...(maxVisuals === 4 ? products.slice(0, 1) : products),
    { role: "editorial", focus: "the brand story and material atmosphere" },
  ];
  return maxVisuals === 4 ? tasks.filter(task => task.role !== "editorial") : tasks;
}

export async function generateScreenshotStoreVisuals(
  blueprint: ScreenshotStoreBlueprint,
  outputFormat: ScreenshotOutputFormat,
  publicBaseUrl?: string | null,
  maxVisuals: 4 | 8 = 8
): Promise<ScreenshotVisualGenerationResult> {
  const baseDraft = buildDraftFromScreenshotBlueprint(blueprint, outputFormat);
  const tasks = visualGenerationTasks(blueprint, maxVisuals);
  const settled = await Promise.allSettled(
    tasks.map(async task => {
      const generated = await generateImage({
        prompt: visualPrompt(blueprint, task.role, task.focus),
        quality: "medium",
      });
      const url = resolveGeneratedVisualUrl(generated.url, {
        ...process.env,
        ...(publicBaseUrl ? { MAZIGHO_PUBLIC_URL: publicBaseUrl } : {}),
      });
      if (!url) throw new Error(`Le service visuel n’a pas retourné d’URL sûre pour ${task.role}.`);
      return { ...task, url, generated: true as const };
    })
  );

  const visuals: GeneratedScreenshotVisual[] = [];
  const failedRoles: ScreenshotVisualRole[] = [];
  const failedRoleSet = new Set<ScreenshotVisualRole>();
  for (let index = 0; index < settled.length; index += 1) {
    const result = settled[index];
    const role = tasks[index].role;
    if (result.status === "fulfilled") visuals.push(result.value);
    else failedRoleSet.add(role);
  }
  failedRoles.push(...VISUAL_ROLE_ORDER.filter(role => failedRoleSet.has(role)));

  const urlsFor = (role: ScreenshotVisualRole) => visuals.filter(visual => visual.role === role).map(visual => visual.url);

  let html = baseDraft.html;
  html = injectImagesIntoPlaceholders(html, "mz-ss-hero-visual", urlsFor("hero"), "Visuel hero fictif généré", "hero");
  html = injectImagesIntoPlaceholders(html, "mz-ss-card-media-cat", urlsFor("categories"), "Visuel de catégorie fictif généré", "categories", true);
  html = injectImagesIntoPlaceholders(html, "mz-ss-card-media-prod", urlsFor("products"), "Visuel produit fictif généré", "products", true);
  html = injectImagesIntoPlaceholders(html, "mz-ss-story-media", urlsFor("editorial"), "Visuel éditorial fictif généré", "editorial");

  const draft: GeneratedScreenshotDraft = {
    ...baseDraft,
    html,
    fullDocumentHtml:
      outputFormat === "document"
        ? baseDraft.fullDocumentHtml.replace(baseDraft.html, html)
        : baseDraft.fullDocumentHtml,
  };

  return { draft, visuals, failedRoles };
}
