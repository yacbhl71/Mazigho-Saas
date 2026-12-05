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

function cleanPromptPart(value: string, fallback: string): string {
  const cleaned = String(value || "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 260);
  return cleaned || fallback;
}

function visualPrompt(blueprint: ScreenshotStoreBlueprint, role: ScreenshotVisualRole): string {
  const theme = cleanPromptPart(
    `${blueprint.fictionalBrandName}. ${blueprint.fictionalTagline}. ${blueprint.layoutSummary}. ${blueprint.designNotes.join(" ")}`,
    "A fictional contemporary boutique with a warm, refined visual identity"
  );
  const palette = Object.values(blueprint.palette).join(", ");
  const common = `Create an original standalone photograph or editorial illustration for a private storefront draft. Theme: ${theme}. Color direction: ${palette}. Style direction: ${blueprint.styleDirection}. This must be an image scene, not a design mockup: never create a screenshot or mockup of a website, web page, mobile app, online shop, dashboard, browser window, device screen, navigation bar, menu, header, footer, cards, product grid, buttons, logo, interface or readable UI text. Do not reproduce or embed any source screenshot. Use no real brand, no recognizable logo, no copied reference screenshot, no interface screenshot, no readable text, no watermark. The visual must be safe as an editable placeholder and must not depict a real catalog item or real commercial offer.`;

  switch (role) {
    case "hero":
      return `${common} Create a wide lifestyle or product-atmosphere scene only, with a clear calm area on the left and the visual subject on the right. Show physical objects, materials, landscape or a natural environment; do not show any screen, page, menu or layout. High-quality art direction, coherent lighting, 16:9 composition.`;
    case "categories":
      return `${common} Create a square atmospheric category-card image representing the store universe without text. Strong simple composition, suitable for repeating across category cards, 1:1 composition.`;
    case "products":
      return `${common} Create a square fictional product still life suitable for a product-card placeholder. Neutral studio background, no packaging text, no brand marks, 1:1 composition.`;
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

function injectImageIntoFirstPlaceholder(
  html: string,
  selector: string,
  url: string,
  alt: string,
  repeat = false,
  mediaRole = selector
): string {
  const escapedUrl = escapeHtmlAttribute(url);
  const escapedAlt = escapeHtmlAttribute(alt);
  const image = `<img src="${escapedUrl}" alt="${escapedAlt}" data-mazigho-media-role="screenshot-${mediaRole}" style="display:block;width:100%;height:100%;min-height:inherit;object-fit:cover" />`;
  const pattern = new RegExp(`(<[^>]*class="[^"]*${selector}[^"]*"[^>]*>)([\\s\\S]*?)(</(?:div|article)>)`, repeat ? "g" : "");
  return html.replace(pattern, (_match, opening, _content, closing) => `${opening}${image}${closing}`);
}

export async function generateScreenshotStoreVisuals(
  blueprint: ScreenshotStoreBlueprint,
  outputFormat: ScreenshotOutputFormat,
  publicBaseUrl?: string | null
): Promise<ScreenshotVisualGenerationResult> {
  const baseDraft = buildDraftFromScreenshotBlueprint(blueprint, outputFormat);
  const settled = await Promise.allSettled(
    VISUAL_ROLE_ORDER.map(async role => {
      const generated = await generateImage({
        prompt: visualPrompt(blueprint, role),
        quality: "medium",
      });
      const url = resolveGeneratedVisualUrl(generated.url, {
        ...process.env,
        ...(publicBaseUrl ? { MAZIGHO_PUBLIC_URL: publicBaseUrl } : {}),
      });
      if (!url) throw new Error(`Le service visuel n’a pas retourné d’URL sûre pour ${role}.`);
      return { role, url, generated: true as const };
    })
  );

  const visuals: GeneratedScreenshotVisual[] = [];
  const failedRoles: ScreenshotVisualRole[] = [];
  for (let index = 0; index < settled.length; index += 1) {
    const result = settled[index];
    const role = VISUAL_ROLE_ORDER[index];
    if (result.status === "fulfilled") visuals.push(result.value);
    else failedRoles.push(role);
  }

  let html = baseDraft.html;
  for (const visual of visuals) {
    if (visual.role === "hero") {
      html = injectImageIntoFirstPlaceholder(html, "mz-ss-hero-visual", visual.url, "Visuel hero fictif généré", false, "hero");
    } else if (visual.role === "categories") {
      html = injectImageIntoFirstPlaceholder(html, "mz-ss-card-media-cat", visual.url, "Visuel de catégorie fictif généré", true, "categories");
    } else if (visual.role === "products") {
      html = injectImageIntoFirstPlaceholder(html, "mz-ss-card-media-prod", visual.url, "Visuel produit fictif généré", true, "products");
    } else {
      html = injectImageIntoFirstPlaceholder(html, "mz-ss-story-media", visual.url, "Visuel éditorial fictif généré", false, "editorial");
    }
  }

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
