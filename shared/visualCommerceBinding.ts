export const VISUAL_COMMERCE_ATTRS = {
  zone: "data-mazigho-zone",
  component: "data-mazigho-component",
  field: "data-mazigho-field",
  action: "data-mazigho-action",
  productSource: "data-mazigho-product-source",
  productId: "data-mazigho-product-id",
  categorySlug: "data-mazigho-category",
  limit: "data-mazigho-limit",
  variantRequired: "data-mazigho-variant-required",
  bindingProtected: "data-mazigho-binding-protected",
  storeBound: "data-mazigho-store-bound",
  legacyDynamic: "data-mazigho-dynamic",
  legacyCatalogueKind: "data-mazigho-catalogue-kind",
  legacyStoreId: "data-mazigho-store-id",
} as const;

export const VISUAL_COMMERCE_ZONES = [
  "shop-categories",
  "shop-products",
  "shop-featured-products",
  "shop-product-detail",
] as const;
export type VisualCommerceZoneType = (typeof VISUAL_COMMERCE_ZONES)[number];

export const VISUAL_COMMERCE_COMPONENTS = [
  "product-card",
  "category-card",
] as const;
export type VisualCommerceComponentType =
  (typeof VISUAL_COMMERCE_COMPONENTS)[number];

export const VISUAL_COMMERCE_FIELDS = [
  "product.title",
  "product.image",
  "product.price",
  "product.compareAtPrice",
  "product.badge",
  "product.availability",
  "product.variantSelector",
  "category.title",
  "category.image",
  "category.description",
  "cart.count",
] as const;
export type VisualCommerceFieldType = (typeof VISUAL_COMMERCE_FIELDS)[number];

export const VISUAL_COMMERCE_ACTIONS = [
  "add-to-cart",
  "view-product",
  "open-cart",
  "open-checkout",
  "select-variant",
  "update-quantity",
] as const;
export type VisualCommerceActionType = (typeof VISUAL_COMMERCE_ACTIONS)[number];

export const VISUAL_COMMERCE_PRODUCT_SOURCES = [
  "current-card",
  "fixed-product",
] as const;
export type VisualCommerceProductSource =
  (typeof VISUAL_COMMERCE_PRODUCT_SOURCES)[number];

export type CommerceBindingStatus =
  | "visual-only"
  | "bound-incomplete"
  | "bound-validated";

export interface VisualCommerceVariant {
  id: number;
  label: string;
  priceAdjustmentCents: number;
  stock: number;
  imageUrl?: string | null;
}

export interface VisualCommerceCatalogProduct {
  id: number;
  slug: string;
  name: string;
  description?: string | null;
  price: number;
  compareAtPrice?: number | null;
  stock: number;
  featured?: boolean;
  showNewBadge?: boolean;
  categoryId?: number | null;
  categorySlug?: string | null;
  imageUrl?: string | null;
  status?: string;
  variants: VisualCommerceVariant[];
}

export interface VisualCommerceCatalogCategory {
  id: number;
  slug: string;
  name: string;
  description?: string | null;
  imageUrl?: string | null;
}

export interface VisualCommerceCatalogSnapshot {
  storeId: number;
  storeName: string;
  currencyCode: string;
  categories: VisualCommerceCatalogCategory[];
  products: VisualCommerceCatalogProduct[];
}

export interface VisualCommerceBindingRecord {
  id: string;
  kind: "zone" | "component" | "field" | "action";
  value: string;
  productSource?: VisualCommerceProductSource;
  productId?: number | null;
  categorySlug?: string | null;
  limit?: number | null;
  protected?: boolean;
  updatedAt: string;
}

export interface SanitizedHtmlResult {
  html: string;
  extractedCss: string;
  extractedFontUrls: string[];
  removedScriptsCount: number;
  removedEventHandlersCount: number;
  removedUnsafeTagsCount: number;
  neutralizedUrlsCount: number;
  externalUrls: string[];
  warnings: string[];
}

export interface SanitizedCssResult {
  css: string;
  removedDirectivesCount: number;
  warnings: string[];
}

export interface ElementCommerceClassification {
  status: CommerceBindingStatus;
  statusLabel: string;
  roleLabel: string;
  reasons: string[];
}

export interface AuditedCommerceElement {
  index: number;
  tagName: string;
  label: string;
  status: CommerceBindingStatus;
  statusLabel: string;
  roleLabel: string;
  attributes: Record<string, string>;
  reasons: string[];
}

export interface VisualCommerceAuditReport {
  summary: {
    totalZones: number;
    totalComponents: number;
    totalFields: number;
    totalActions: number;
    validatedCount: number;
    incompleteCount: number;
    visualOnlyInteractiveCount: number;
  };
  items: AuditedCommerceElement[];
  blockingIssues: string[];
  warnings: string[];
}

export interface DetectedCommerceCandidate {
  id: string;
  tagName: string;
  label: string;
  textPreview: string;
  className: string;
  suggestedKind: "zone" | "component" | "field" | "action";
  suggestedValue: string;
  suggestedProductSource?: VisualCommerceProductSource;
  confidence: "high" | "medium";
  ambiguous: boolean;
  requiresManualProductSelection: boolean;
  alreadyBound: boolean;
  reason: string;
  matchHint: {
    tagName: string;
    className?: string;
    text?: string;
    existingAttr?: string;
    occurrenceIndex: number;
  };
}

export interface DetectedUnrecognizedInteractive {
  id: string;
  tagName: string;
  textPreview: string;
  className: string;
  reason: string;
}

export interface VisualCommerceDetectionResult {
  candidates: DetectedCommerceCandidate[];
  unrecognizedInteractive: DetectedUnrecognizedInteractive[];
}

export type VisualCommerceActionExecutionResult =
  | {
      ok: true;
      kind: "navigate";
      to: string;
      label: string;
    }
  | {
      ok: true;
      kind: "add-to-cart";
      payload: {
        productId: number;
        productName: string;
        price: number;
        quantity: number;
        imageUrl?: string;
        variant?: { id: number; label: string };
      };
      message: string;
    }
  | {
      ok: false;
      code:
        | "COMMERCE_DISABLED"
        | "PRODUCT_UNBOUND"
        | "PRODUCT_NOT_FOUND"
        | "VARIANT_REQUIRED"
        | "OUT_OF_STOCK"
        | "INSUFFICIENT_STOCK"
        | "INVALID_ACTION";
      message: string;
    };

export const COMMERCE_STATUS_LABELS: Record<CommerceBindingStatus, string> = {
  "visual-only": "Purement visuel",
  "bound-incomplete": "Relié mais incomplet",
  "bound-validated": "Relié et validé",
};

const ALL_COMMERCE_ATTR_NAMES: readonly string[] = Object.values(
  VISUAL_COMMERCE_ATTRS
);

const VOID_HTML_TAGS = new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "param",
  "source",
  "track",
  "wbr",
]);

export function escapeVisualCommerceHtml(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, character => {
    switch (character) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      case "'":
        return "&#39;";
      default:
        return character;
    }
  });
}

export function isValidVisualCommerceZone(
  value: unknown
): value is VisualCommerceZoneType {
  return (
    typeof value === "string" &&
    (VISUAL_COMMERCE_ZONES as readonly string[]).includes(value)
  );
}

export function isValidVisualCommerceComponent(
  value: unknown
): value is VisualCommerceComponentType {
  return (
    typeof value === "string" &&
    (VISUAL_COMMERCE_COMPONENTS as readonly string[]).includes(value)
  );
}

export function isValidVisualCommerceField(
  value: unknown
): value is VisualCommerceFieldType {
  return (
    typeof value === "string" &&
    (VISUAL_COMMERCE_FIELDS as readonly string[]).includes(value)
  );
}

export function isValidVisualCommerceAction(
  value: unknown
): value is VisualCommerceActionType {
  return (
    typeof value === "string" &&
    (VISUAL_COMMERCE_ACTIONS as readonly string[]).includes(value)
  );
}

export function hasAnyVisualCommerceAttributes(
  attrs: Record<string, unknown> | undefined | null
): boolean {
  if (!attrs) return false;
  return ALL_COMMERCE_ATTR_NAMES.some(name => {
    const val = attrs[name];
    return val !== undefined && val !== null && String(val).trim() !== "";
  });
}

function decodeHtmlEntitiesForSchemeCheck(value: string): string {
  return value
    .replace(/&#x([0-9a-f]+);?/gi, (_m, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&#([0-9]+);?/g, (_m, dec) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/[\u0000-\u0020]+/g, "")
    .toLowerCase();
}

function isDangerousUriScheme(rawValue: string): boolean {
  const normalized = decodeHtmlEntitiesForSchemeCheck(rawValue);
  return (
    normalized.startsWith("javascript:") ||
    normalized.startsWith("vbscript:") ||
    normalized.startsWith("data:text/html") ||
    normalized.startsWith("data:application/xhtml")
  );
}

export function isAllowlistedVisualFontUrl(url: string): boolean {
  const trimmed = String(url ?? "").trim();
  return (
    /^https:\/\/fonts\.googleapis\.com\/css2?\?/i.test(trimmed) ||
    /^https:\/\/fonts\.bunny\.net\/css2?\?/i.test(trimmed)
  );
}

export function sanitizeImportedVisualHtml(rawHtml: string): SanitizedHtmlResult {
  let html = String(rawHtml ?? "");
  let removedScriptsCount = 0;
  let removedEventHandlersCount = 0;
  let removedUnsafeTagsCount = 0;
  let neutralizedUrlsCount = 0;

  // Preserve allowlisted Google/Bunny Fonts stylesheets before stripping <link> tags
  const extractedFontUrlSet = new Set<string>();
  const fontLinkRegex =
    /<link\b[^>]*\bhref\s*=\s*(?:"([^"]+)"|'([^']+)')[^>]*>/gi;
  let fontLinkMatch: RegExpExecArray | null;
  while ((fontLinkMatch = fontLinkRegex.exec(html)) !== null) {
    const tagStr = fontLinkMatch[0];
    const href = (fontLinkMatch[1] || fontLinkMatch[2] || "").trim();
    if (/\brel\s*=\s*(?:"stylesheet"|'stylesheet'|stylesheet\b)/i.test(tagStr) && isAllowlistedVisualFontUrl(href)) {
      extractedFontUrlSet.add(href);
    }
  }

  // Extract inline <style> blocks (from <head> or <body>) so full documents like NORIA preserve CSS
  const rawStyleBlocks: string[] = [];
  html = html.replace(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi, (_match, cssContent) => {
    if (typeof cssContent === "string" && cssContent.trim()) {
      rawStyleBlocks.push(cssContent);
    }
    return "";
  });

  // Extract <body> inner content if a full document was pasted
  const bodyMatch = html.match(/<body\b[^>]*>([\s\S]*?)<\/body\s*>/i);
  if (bodyMatch) {
    html = bodyMatch[1];
  } else {
    html = html
      .replace(/<!doctype\b[^>]*>/gi, "")
      .replace(/<head\b[^>]*>[\s\S]*?<\/head\s*>/gi, "")
      .replace(/<\/?(?:html|head|body)\b[^>]*>/gi, "");
  }

  // Iteratively strip full <script>...</script> blocks including contents and any nested reconstruction
  let prevHtml: string;
  do {
    prevHtml = html;
    html = html.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, () => {
      removedScriptsCount += 1;
      return "";
    });
    html = html.replace(/<\/?script\b[^>]*>/gi, () => {
      removedScriptsCount += 1;
      return "";
    });
  } while (html !== prevHtml);

  // Strip dangerous container tags with their bodies (iframe, object, embed, applet, base, meta, link)
  do {
    prevHtml = html;
    html = html.replace(
      /<(iframe|object|embed|applet|base|meta|link)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,
      () => {
        removedUnsafeTagsCount += 1;
        return "";
      }
    );
    html = html.replace(
      /<\/?(iframe|object|embed|applet|base|meta|link|form)\b[^>]*>/gi,
      () => {
        removedUnsafeTagsCount += 1;
        return "";
      }
    );
  } while (html !== prevHtml);

  // Strip inline event handlers (quoted and unquoted, whitespace or slash separated)
  html = html.replace(
    /([\s/]+)on[a-z][a-z0-9_-]*\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi,
    () => {
      removedEventHandlersCount += 1;
      return " ";
    }
  );

  // Strip srcdoc attributes (quoted or unquoted, whitespace or slash separated)
  html = html.replace(
    /([\s/]+)srcdoc\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi,
    () => {
      removedUnsafeTagsCount += 1;
      return " ";
    }
  );

  // Neutralize javascript:, vbscript:, data:text/html URLs (quoted, unquoted, or entity-obfuscated)
  html = html.replace(
    /\b(href|src|action|formaction|xlink:href|poster)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi,
    (fullMatch, attr, dqVal, sqVal, uqVal) => {
      const value = dqVal ?? sqVal ?? uqVal ?? "";
      if (!isDangerousUriScheme(value)) return fullMatch;
      neutralizedUrlsCount += 1;
      const quote = sqVal !== undefined ? "'" : '"';
      return `${attr}=${quote}#${quote}`;
    }
  );

  const sanitizedExtractedCss = rawStyleBlocks.length
    ? sanitizeImportedVisualCss(rawStyleBlocks.join("\n\n"))
    : { css: "", removedDirectivesCount: 0, warnings: [] };

  // Collect external URLs for transparency audit
  const externalUrlSet = new Set<string>();
  const urlRegex = /\b(?:src|href|poster)\s*=\s*["'](https?:\/\/[^"']+)["']/gi;
  let urlMatch: RegExpExecArray | null;
  while ((urlMatch = urlRegex.exec(html)) !== null) {
    if (urlMatch[1]) externalUrlSet.add(urlMatch[1]);
  }

  const warnings: string[] = [];
  if (removedScriptsCount > 0) {
    warnings.push(
      `${removedScriptsCount} bloc(s) <script> retiré(s) pour isoler le code importé. Les interactions e-commerce sont gérées exclusivement par MAZIGHO.`
    );
  }
  if (removedEventHandlersCount > 0) {
    warnings.push(
      `${removedEventHandlersCount} gestionnaire(s) JS inline (onclick, onload…) retiré(s) par sécurité.`
    );
  }
  if (removedUnsafeTagsCount > 0) {
    warnings.push(
      `${removedUnsafeTagsCount} balise(s) ou attribut(s) non autorisé(s) (iframe, object, embed, form, srcdoc…) retiré(s).`
    );
  }
  if (neutralizedUrlsCount > 0) {
    warnings.push(
      `${neutralizedUrlsCount} lien(s) au protocole non autorisé (javascript:, vbscript:, data:text/html) neutralisé(s).`
    );
  }
  if (sanitizedExtractedCss.warnings.length > 0) {
    warnings.push(...sanitizedExtractedCss.warnings);
  }

  return {
    html: html.trim(),
    extractedCss: sanitizedExtractedCss.css,
    extractedFontUrls: Array.from(extractedFontUrlSet).slice(0, 12),
    removedScriptsCount,
    removedEventHandlersCount,
    removedUnsafeTagsCount,
    neutralizedUrlsCount,
    externalUrls: Array.from(externalUrlSet).slice(0, 50),
    warnings,
  };
}

function stripCssFunctionCalls(css: string, fnPattern: RegExp): { css: string; count: number } {
  let result = "";
  let index = 0;
  let count = 0;
  fnPattern.lastIndex = 0;

  while (index < css.length) {
    fnPattern.lastIndex = index;
    const match = fnPattern.exec(css);
    if (!match) {
      result += css.slice(index);
      break;
    }
    result += css.slice(index, match.index);
    let cursor = match.index + match[0].length;
    let depth = 1;
    while (cursor < css.length && depth > 0) {
      if (css[cursor] === "(") depth += 1;
      else if (css[cursor] === ")") depth -= 1;
      cursor += 1;
    }
    count += 1;
    index = cursor;
  }

  return { css: result, count };
}

export function sanitizeImportedVisualCss(rawCss: string): SanitizedCssResult {
  let css = String(rawCss ?? "");
  let removedDirectivesCount = 0;

  // Strip surrounding <style> tags if pasted together
  css = css.replace(/<\/?style\b[^>]*>/gi, "");

  // Block @import directives (single or multi-line, with or without semicolon)
  css = css.replace(/@import\b[^;{}\n]*(?:;|$)/gim, () => {
    removedDirectivesCount += 1;
    return "";
  });

  // Block IE expression(...) including nested parentheses such as expression(alert(1))
  const exprStripped = stripCssFunctionCalls(
    css,
    /(?:e|\\0*65\s?)(?:x|\\0*78\s?)(?:p|\\0*70\s?)(?:r|\\0*72\s?)(?:e|\\0*65\s?)(?:s|\\0*73\s?){2}(?:i|\\0*69\s?)(?:o|\\0*6f\s?)(?:n|\\0*6e\s?)\s*\(/gi
  );
  css = exprStripped.css;
  removedDirectivesCount += exprStripped.count;

  // Block javascript:, vbscript:, data:text/html inside url(...)
  css = css.replace(
    /url\s*\(\s*["']?\s*(?:(?:javascript|vbscript)\s*:|data\s*:\s*text\/html\b|data\s*:\s*application\/xhtml\b)[^)]*\)/gi,
    () => {
      removedDirectivesCount += 1;
      return "none";
    }
  );
  css = css.replace(/behavior\s*:[^;{}]+;?/gi, () => {
    removedDirectivesCount += 1;
    return "";
  });
  css = css.replace(/-moz-binding\s*:[^;{}]+;?/gi, () => {
    removedDirectivesCount += 1;
    return "";
  });

  const warnings: string[] = [];
  if (removedDirectivesCount > 0) {
    warnings.push(
      `${removedDirectivesCount} directive(s) CSS non autorisée(s) (@import, expression, javascript:, data:text/html) retirée(s).`
    );
  }

  return {
    css: css.trim(),
    removedDirectivesCount,
    warnings,
  };
}

export function stripAllVisualCommerceAttributes(html: string): string {
  if (!html) return "";
  let cleaned = html;
  for (const attr of ALL_COMMERCE_ATTR_NAMES) {
    const escaped = attr.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    cleaned = cleaned.replace(
      new RegExp(`\\s+${escaped}(?:\\s*=\\s*(?:"[^"]*"|'[^']*'|[^\\s>]+))?`, "gi"),
      ""
    );
  }
  return cleaned;
}

function parseAttributes(rawAttrs: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrRegex =
    /([a-zA-Z_:][a-zA-Z0-9_.:-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let match: RegExpExecArray | null;
  while ((match = attrRegex.exec(rawAttrs)) !== null) {
    const key = match[1].toLowerCase();
    const value = match[2] ?? match[3] ?? match[4] ?? "";
    attrs[key] = value;
  }
  return attrs;
}

function stripTagsToText(fragment: string): string {
  return fragment
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function classifyElementCommerceAttributes(
  attrs: Record<string, string | undefined>,
  context: {
    insideProductCard?: boolean;
    insideCategoryCard?: boolean;
    insideZone?: VisualCommerceZoneType | null;
    commerceEnabled: boolean;
    hasStore: boolean;
    availableProductIds?: Set<number>;
    availableCategorySlugs?: Set<string>;
  }
): ElementCommerceClassification {
  const zone = attrs[VISUAL_COMMERCE_ATTRS.zone]?.trim();
  const component = attrs[VISUAL_COMMERCE_ATTRS.component]?.trim();
  const field = attrs[VISUAL_COMMERCE_ATTRS.field]?.trim();
  const action = attrs[VISUAL_COMMERCE_ATTRS.action]?.trim();
  const legacyDynamic = attrs[VISUAL_COMMERCE_ATTRS.legacyDynamic]?.trim();
  const productSource = attrs[VISUAL_COMMERCE_ATTRS.productSource]?.trim();
  const productIdRaw = attrs[VISUAL_COMMERCE_ATTRS.productId]?.trim();
  const categorySlug = attrs[VISUAL_COMMERCE_ATTRS.categorySlug]?.trim();

  if (!zone && !component && !field && !action && legacyDynamic !== "catalogue") {
    return {
      status: "visual-only",
      statusLabel: COMMERCE_STATUS_LABELS["visual-only"],
      roleLabel: "Contenu visuel libre",
      reasons: [],
    };
  }

  const reasons: string[] = [];
  const roles: string[] = [];

  if (!context.commerceEnabled) {
    reasons.push(
      "Le module e-commerce est désactivé sur ce projet : l’élément restera purement visuel tant que la boutique n’est pas activée."
    );
  }
  if (!context.hasStore) {
    reasons.push("Aucune boutique MAZIGHO cible n’est sélectionnée.");
  }

  if (legacyDynamic === "catalogue") {
    roles.push("Zone catalogue dynamique");
  }

  if (zone) {
    roles.push(`Zone : ${zone}`);
    if (!isValidVisualCommerceZone(zone)) {
      reasons.push(`Type de zone inconnu (« ${zone} »).`);
    } else if (
      categorySlug &&
      context.availableCategorySlugs &&
      context.availableCategorySlugs.size > 0 &&
      !context.availableCategorySlugs.has(categorySlug)
    ) {
      reasons.push(
        `La catégorie filtrée « ${categorySlug} » n’existe pas dans le catalogue de la boutique sélectionnée.`
      );
    }
    if (zone === "shop-product-detail") {
      const pid = productIdRaw ? Number(productIdRaw) : NaN;
      if (!Number.isInteger(pid) || pid <= 0) {
        reasons.push(
          "La zone fiche produit requiert un produit précis (data-mazigho-product-id)."
        );
      } else if (
        context.availableProductIds &&
        context.availableProductIds.size > 0 &&
        !context.availableProductIds.has(pid)
      ) {
        reasons.push(
          `Le produit relié (#${pid}) n’appartient pas au catalogue actif de cette boutique.`
        );
      }
    }
  }

  if (component) {
    roles.push(`Composant : ${component}`);
    if (!isValidVisualCommerceComponent(component)) {
      reasons.push(`Composant e-commerce inconnu (« ${component} »).`);
    } else if (
      component === "product-card" &&
      !context.insideZone &&
      !productIdRaw
    ) {
      reasons.push(
        "Une carte produit hors zone catalogue doit être associée à un produit fixe ou placée dans une zone produits."
      );
    } else if (
      component === "category-card" &&
      !context.insideZone &&
      !categorySlug
    ) {
      reasons.push(
        "Une carte catégorie hors zone catégories doit préciser une catégorie cible ou être placée dans une zone catégories."
      );
    }
  }

  if (field) {
    roles.push(`Champ : ${field}`);
    if (!isValidVisualCommerceField(field)) {
      reasons.push(`Champ dynamique inconnu (« ${field} »).`);
    } else if (
      field.startsWith("product.") &&
      !context.insideProductCard &&
      context.insideZone !== "shop-product-detail" &&
      !productIdRaw
    ) {
      reasons.push(
        `Le champ « ${field} » doit être placé dans une carte produit ou relié à un produit précis.`
      );
    } else if (
      field.startsWith("category.") &&
      !context.insideCategoryCard &&
      context.insideZone !== "shop-categories" &&
      !categorySlug
    ) {
      reasons.push(
        `Le champ « ${field} » doit être placé dans une carte ou zone catégorie.`
      );
    }
  }

  if (action) {
    roles.push(`Action : ${action}`);
    if (!isValidVisualCommerceAction(action)) {
      reasons.push(`Action e-commerce inconnue (« ${action} »).`);
    } else if (action === "add-to-cart" || action === "view-product") {
      const effectiveSource =
        productSource || (context.insideProductCard ? "current-card" : "");
      if (effectiveSource === "current-card") {
        if (
          !context.insideProductCard &&
          context.insideZone !== "shop-product-detail"
        ) {
          reasons.push(
            `L’action « ${action} » utilise la source current-card mais n’est pas dans une carte produit reliée.`
          );
        }
      } else if (effectiveSource === "fixed-product") {
        const pid = productIdRaw ? Number(productIdRaw) : NaN;
        if (!Number.isInteger(pid) || pid <= 0) {
          reasons.push(
            `L’action « ${action} » est configurée en produit fixe mais aucun produit réel n’est sélectionné.`
          );
        } else if (
          context.availableProductIds &&
          context.availableProductIds.size > 0 &&
          !context.availableProductIds.has(pid)
        ) {
          reasons.push(
            `Le produit relié (#${pid}) est introuvable dans la boutique sélectionnée.`
          );
        }
      } else {
        reasons.push(
          `L’action « ${action} » n’a aucune source produit (carte courante ou produit précis).`
        );
      }
    } else if (action === "select-variant" || action === "update-quantity") {
      if (
        !context.insideProductCard &&
        context.insideZone !== "shop-product-detail" &&
        !productIdRaw
      ) {
        reasons.push(
          `L’action « ${action} » doit être placée dans une carte produit ou reliée à un produit précis.`
        );
      }
    }
  }

  const status: CommerceBindingStatus =
    reasons.length > 0 ? "bound-incomplete" : "bound-validated";

  return {
    status,
    statusLabel: COMMERCE_STATUS_LABELS[status],
    roleLabel: roles.join(" · ") || "Élément relié",
    reasons,
  };
}

interface StackEntry {
  tagName: string;
  zone: VisualCommerceZoneType | null;
  isProductCard: boolean;
  isCategoryCard: boolean;
}

export function auditVisualCommerceBindings(
  html: string,
  options: {
    commerceEnabled: boolean;
    hasStore: boolean;
    availableProductIds?: number[];
    availableCategorySlugs?: string[];
  }
): VisualCommerceAuditReport {
  const source = String(html ?? "");
  const availableProductIdSet = options.availableProductIds
    ? new Set(options.availableProductIds)
    : undefined;
  const availableCategorySlugSet = options.availableCategorySlugs
    ? new Set(options.availableCategorySlugs)
    : undefined;

  const stack: StackEntry[] = [];
  const items: AuditedCommerceElement[] = [];
  const blockingIssues: string[] = [];
  const warnings: string[] = [];

  let totalZones = 0;
  let totalComponents = 0;
  let totalFields = 0;
  let totalActions = 0;
  let validatedCount = 0;
  let incompleteCount = 0;
  let visualOnlyInteractiveCount = 0;

  const tagRegex = /<(\/?)([a-zA-Z][a-zA-Z0-9:-]*)([^>]*?)(\/?)>/g;
  let match: RegExpExecArray | null;
  let elementIndex = 0;

  while ((match = tagRegex.exec(source)) !== null) {
    const isClosing = match[1] === "/";
    const tagName = match[2].toLowerCase();
    const rawAttrs = match[3] || "";
    const isSelfClosing = match[4] === "/" || VOID_HTML_TAGS.has(tagName);

    if (isClosing) {
      for (let i = stack.length - 1; i >= 0; i -= 1) {
        if (stack[i].tagName === tagName) {
          stack.splice(i);
          break;
        }
      }
      continue;
    }

    const attrs = parseAttributes(rawAttrs);
    const currentZone =
      [...stack].reverse().find(entry => entry.zone)?.zone ?? null;
    const insideProductCard = stack.some(entry => entry.isProductCard);
    const insideCategoryCard = stack.some(entry => entry.isCategoryCard);

    const ownZone = isValidVisualCommerceZone(attrs[VISUAL_COMMERCE_ATTRS.zone])
      ? (attrs[VISUAL_COMMERCE_ATTRS.zone] as VisualCommerceZoneType)
      : null;
    const ownProductCard =
      attrs[VISUAL_COMMERCE_ATTRS.component] === "product-card";
    const ownCategoryCard =
      attrs[VISUAL_COMMERCE_ATTRS.component] === "category-card";

    if (hasAnyVisualCommerceAttributes(attrs)) {
      elementIndex += 1;
      if (
        attrs[VISUAL_COMMERCE_ATTRS.zone] ||
        attrs[VISUAL_COMMERCE_ATTRS.legacyDynamic] === "catalogue"
      ) {
        totalZones += 1;
      }
      if (attrs[VISUAL_COMMERCE_ATTRS.component]) totalComponents += 1;
      if (attrs[VISUAL_COMMERCE_ATTRS.field]) totalFields += 1;
      if (attrs[VISUAL_COMMERCE_ATTRS.action]) totalActions += 1;

      const classification = classifyElementCommerceAttributes(attrs, {
        insideProductCard: insideProductCard || ownProductCard,
        insideCategoryCard: insideCategoryCard || ownCategoryCard,
        insideZone: ownZone || currentZone,
        commerceEnabled: options.commerceEnabled,
        hasStore: options.hasStore,
        availableProductIds: availableProductIdSet,
        availableCategorySlugs: availableCategorySlugSet,
      });

      if (classification.status === "bound-validated") validatedCount += 1;
      if (classification.status === "bound-incomplete") incompleteCount += 1;

      const label =
        attrs[VISUAL_COMMERCE_ATTRS.action] ||
        attrs[VISUAL_COMMERCE_ATTRS.zone] ||
        attrs[VISUAL_COMMERCE_ATTRS.component] ||
        attrs[VISUAL_COMMERCE_ATTRS.field] ||
        attrs[VISUAL_COMMERCE_ATTRS.legacyCatalogueKind] ||
        tagName;

      items.push({
        index: elementIndex,
        tagName,
        label,
        status: classification.status,
        statusLabel: classification.statusLabel,
        roleLabel: classification.roleLabel,
        attributes: attrs,
        reasons: classification.reasons,
      });

      if (
        classification.status === "bound-incomplete" &&
        options.commerceEnabled
      ) {
        for (const reason of classification.reasons) {
          blockingIssues.push(`[${tagName} · ${label}] ${reason}`);
        }
      }
    } else if (tagName === "button" || tagName === "a") {
      // Check if an unbound button looks like an e-commerce CTA to warn clearly (never auto-bind!)
      const afterTag = source.slice(
        match.index + match[0].length,
        match.index + match[0].length + 240
      );
      const closingIdx = afterTag.search(new RegExp(`<\\/${tagName}\\s*>`, "i"));
      const innerText = stripTagsToText(
        closingIdx >= 0 ? afterTag.slice(0, closingIdx) : afterTag
      );
      if (
        /(ajouter au panier|add to cart|passer commande|commander maintenant|voir le panier)/i.test(
          innerText
        )
      ) {
        visualOnlyInteractiveCount += 1;
      }
    }

    if (!isSelfClosing) {
      stack.push({
        tagName,
        zone: ownZone,
        isProductCard: ownProductCard,
        isCategoryCard: ownCategoryCard,
      });
    }
  }

  if (visualOnlyInteractiveCount > 0 && options.commerceEnabled) {
    warnings.push(
      `${visualOnlyInteractiveCount} bouton(s) visuel(s) ressemblant à une action boutique ne sont pas encore reliés à MAZIGHO et resteront purement visuels.`
    );
  }

  return {
    summary: {
      totalZones,
      totalComponents,
      totalFields,
      totalActions,
      validatedCount,
      incompleteCount,
      visualOnlyInteractiveCount,
    },
    items,
    blockingIssues: Array.from(new Set(blockingIssues)),
    warnings,
  };
}

export function assertValidVisualCommerceForPublish(
  html: string,
  options: {
    commerceEnabled: boolean;
    hasStore: boolean;
    availableProductIds?: number[];
    availableCategorySlugs?: string[];
  }
): VisualCommerceAuditReport {
  const report = auditVisualCommerceBindings(html, options);
  if (options.commerceEnabled && report.summary.incompleteCount > 0) {
    const error = new Error("VISUAL_BUILDER_COMMERCE_BINDING_INCOMPLETE");
    (error as Error & { details?: string[] }).details = report.blockingIssues;
    throw error;
  }
  return report;
}

export function detectVisualCommerceCandidates(
  html: string
): VisualCommerceDetectionResult {
  const source = String(html ?? "");
  const candidates: DetectedCommerceCandidate[] = [];
  const unrecognizedInteractive: DetectedUnrecognizedInteractive[] = [];
  const seenKeys = new Set<string>();
  const tagOccurrences = new Map<string, number>();

  const nextOccurrence = (tagName: string) => {
    const count = (tagOccurrences.get(tagName) ?? 0) + 1;
    tagOccurrences.set(tagName, count);
    return count - 1;
  };

  // Detect sections & containers first
  const tagRegex = /<([a-zA-Z][a-zA-Z0-9:-]*)([^>]*?)(\/?)>/g;
  let match: RegExpExecArray | null;

  // Pre-track product-card ranges so we know if a button sits inside a card
  const productCardRanges: Array<{ start: number; end: number }> = [];
  const cardOpenRegex =
    /<(article|div|li)\b([^>]*(?:data-mazigho-component=["']product-card["']|class=["'][^"']*(?:product-card|produit-card|card-product|item-card)[^"']*["'])[^>]*)>/gi;
  let cardMatch: RegExpExecArray | null;
  while ((cardMatch = cardOpenRegex.exec(source)) !== null) {
    const tag = cardMatch[1].toLowerCase();
    const closePattern = new RegExp(`<\\/${tag}\\s*>`, "i");
    const rest = source.slice(cardMatch.index + cardMatch[0].length);
    const closeIdx = rest.search(closePattern);
    productCardRanges.push({
      start: cardMatch.index,
      end:
        closeIdx >= 0
          ? cardMatch.index + cardMatch[0].length + closeIdx
          : Math.min(source.length, cardMatch.index + 1500),
    });
  }

  const isInsideDetectedCard = (offset: number) =>
    productCardRanges.some(range => offset >= range.start && offset <= range.end);

  while ((match = tagRegex.exec(source)) !== null) {
    const tagName = match[1].toLowerCase();
    const rawAttrs = match[2] || "";
    const occurrenceIndex = nextOccurrence(tagName);
    const attrs = parseAttributes(rawAttrs);
    const className = attrs.class || "";
    const alreadyBound = hasAnyVisualCommerceAttributes(attrs);

    const snippetWindow = source.slice(
      match.index + match[0].length,
      Math.min(source.length, match.index + match[0].length + 450)
    );
    const closePos = snippetWindow.search(new RegExp(`<\\/${tagName}\\s*>`, "i"));
    const innerFragment =
      closePos >= 0 ? snippetWindow.slice(0, closePos) : snippetWindow;
    const textPreview = stripTagsToText(innerFragment).slice(0, 80);

    // 1. Category zone / grid
    if (
      (tagName === "section" || tagName === "div") &&
      (/(cat-grid|category-grid|categories-grid|mz-cat-grid|univers-grid)/i.test(
        className
      ) ||
        innerFragment.includes("data-category-card"))
    ) {
      const key = `zone:shop-categories:${occurrenceIndex}`;
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        candidates.push({
          id: `cand-cat-zone-${candidates.length + 1}`,
          tagName,
          label: "Zone catégories détectée",
          textPreview: textPreview || "Grille de catégories",
          className,
          suggestedKind: "zone",
          suggestedValue: "shop-categories",
          confidence: "high",
          ambiguous: false,
          requiresManualProductSelection: false,
          alreadyBound,
          reason:
            "Structure de grille ou marqueur data-category-card détecté dans le HTML importé.",
          matchHint: {
            tagName,
            className: className || undefined,
            occurrenceIndex,
          },
        });
      }
    }

    // 2. Product list zone
    if (
      (tagName === "section" || tagName === "div") &&
      /(product-grid|products-grid|featured-products|shop-grid|mz-products|grille-produits)/i.test(
        className
      )
    ) {
      const key = `zone:shop-products:${occurrenceIndex}`;
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        candidates.push({
          id: `cand-prod-zone-${candidates.length + 1}`,
          tagName,
          label: "Zone produits détectée",
          textPreview: textPreview || "Grille de produits",
          className,
          suggestedKind: "zone",
          suggestedValue: /featured|tendance|vedette/i.test(
            `${className} ${textPreview}`
          )
            ? "shop-featured-products"
            : "shop-products",
          confidence: "high",
          ambiguous: false,
          requiresManualProductSelection: false,
          alreadyBound,
          reason:
            "Conteneur de grille produit repéré par ses classes CSS importées.",
          matchHint: {
            tagName,
            className: className || undefined,
            occurrenceIndex,
          },
        });
      }
    }

    // 3. Product card component
    if (
      (tagName === "article" || tagName === "div" || tagName === "li") &&
      /(product-card|produit-card|card-product|item-card)/i.test(className)
    ) {
      candidates.push({
        id: `cand-prod-card-${candidates.length + 1}`,
        tagName,
        label: "Carte produit détectée",
        textPreview: textPreview || "Carte produit",
        className,
        suggestedKind: "component",
        suggestedValue: "product-card",
        confidence: "high",
        ambiguous: false,
        requiresManualProductSelection: false,
        alreadyBound,
        reason: "Classe de carte produit reconnue.",
        matchHint: {
          tagName,
          className: className || undefined,
          occurrenceIndex,
        },
      });
    }

    // 4. Category card component
    if (
      attrs["data-category-card"] !== undefined ||
      /(category-card|mz-cat-card|card-category)/i.test(className)
    ) {
      candidates.push({
        id: `cand-cat-card-${candidates.length + 1}`,
        tagName,
        label: "Carte catégorie détectée",
        textPreview: textPreview || "Carte catégorie",
        className,
        suggestedKind: "component",
        suggestedValue: "category-card",
        confidence: "high",
        ambiguous: false,
        requiresManualProductSelection: false,
        alreadyBound,
        reason:
          attrs["data-category-card"] !== undefined
            ? "Attribut data-category-card détecté."
            : "Classe de carte catégorie détectée.",
        matchHint: {
          tagName,
          className: className || undefined,
          existingAttr:
            attrs["data-category-card"] !== undefined
              ? "data-category-card"
              : undefined,
          occurrenceIndex,
        },
      });
    }

    // 5. Cart counter badge
    if (
      attrs["data-cart-count"] !== undefined ||
      /(cart-count|cart-badge|mz-cart-count)/i.test(className)
    ) {
      candidates.push({
        id: `cand-cart-count-${candidates.length + 1}`,
        tagName,
        label: "Compteur de panier détecté",
        textPreview: textPreview || "0",
        className,
        suggestedKind: "field",
        suggestedValue: "cart.count",
        confidence: "high",
        ambiguous: false,
        requiresManualProductSelection: false,
        alreadyBound,
        reason: "Marqueur de compteur panier (data-cart-count ou classe dédiée).",
        matchHint: {
          tagName,
          className: className || undefined,
          existingAttr:
            attrs["data-cart-count"] !== undefined
              ? "data-cart-count"
              : undefined,
          occurrenceIndex,
        },
      });
    }

    // 5b. Variant selector inside a product card
    if (
      tagName === "select" &&
      (isInsideDetectedCard(match.index) ||
        /(variant|variante|taille|size|color|couleur|format)/i.test(
          `${className} ${attrs.name || ""} ${attrs["aria-label"] || ""} ${textPreview}`
        ))
    ) {
      candidates.push({
        id: `cand-variant-select-${candidates.length + 1}`,
        tagName,
        label: "Sélecteur de variante détecté",
        textPreview: textPreview || "Sélecteur de variante",
        className,
        suggestedKind: "field",
        suggestedValue: "product.variantSelector",
        confidence: isInsideDetectedCard(match.index) ? "high" : "medium",
        ambiguous: !isInsideDetectedCard(match.index),
        requiresManualProductSelection: false,
        alreadyBound,
        reason: isInsideDetectedCard(match.index)
          ? "Liste déroulante de variante repérée dans une carte produit."
          : "Liste déroulante hors carte produit : vérifiez sa liaison avant validation.",
        matchHint: {
          tagName,
          className: className || undefined,
          occurrenceIndex,
        },
      });
    }

    // 6. Interactive buttons & links
    if (tagName === "button" || tagName === "a") {
      const combined = `${textPreview} ${className} ${attrs["aria-label"] || ""} ${attrs.href || ""}`;
      if (
        /(ajouter au panier|add to cart|add-to-cart|btn-add-cart|j['’]ach[èe]te)/i.test(
          combined
        )
      ) {
        const insideCard = isInsideDetectedCard(match.index);
        candidates.push({
          id: `cand-add-cart-${candidates.length + 1}`,
          tagName,
          label: insideCard
            ? "Bouton « Ajouter au panier » (dans une carte)"
            : "Bouton « Ajouter au panier » (produit à confirmer)",
          textPreview: textPreview || "Ajouter au panier",
          className,
          suggestedKind: "action",
          suggestedValue: "add-to-cart",
          suggestedProductSource: insideCard ? "current-card" : "fixed-product",
          confidence: insideCard ? "high" : "medium",
          ambiguous: !insideCard,
          requiresManualProductSelection: !insideCard,
          alreadyBound,
          reason: insideCard
            ? "Bouton situé dans une carte produit : liaison sûre vers current-card proposée."
            : "Bouton isolé hors carte produit : aucun produit n’est deviné automatiquement, choisissez un produit précis avant validation.",
          matchHint: {
            tagName,
            className: className || undefined,
            text: textPreview || undefined,
            occurrenceIndex,
          },
        });
      } else if (
        /(commander|passer commande|checkout|finaliser la commande)/i.test(
          combined
        )
      ) {
        candidates.push({
          id: `cand-checkout-${candidates.length + 1}`,
          tagName,
          label: "Bouton d’accès au checkout",
          textPreview: textPreview || "Commander",
          className,
          suggestedKind: "action",
          suggestedValue: "open-checkout",
          confidence: "high",
          ambiguous: false,
          requiresManualProductSelection: false,
          alreadyBound,
          reason: "Libellé ou classe orienté vers le tunnel de commande MAZIGHO (/commander).",
          matchHint: {
            tagName,
            className: className || undefined,
            text: textPreview || undefined,
            occurrenceIndex,
          },
        });
      } else if (
        /(mon panier|voir le panier|open-cart|btn-cart|\/panier)/i.test(
          combined
        ) ||
        /\bpanier\b/i.test(textPreview)
      ) {
        candidates.push({
          id: `cand-open-cart-${candidates.length + 1}`,
          tagName,
          label: "Bouton d’ouverture du panier",
          textPreview: textPreview || "Panier",
          className,
          suggestedKind: "action",
          suggestedValue: "open-cart",
          confidence: "high",
          ambiguous: false,
          requiresManualProductSelection: false,
          alreadyBound,
          reason: "Libellé ou lien correspondant à l’ouverture du panier MAZIGHO (/panier).",
          matchHint: {
            tagName,
            className: className || undefined,
            text: textPreview || undefined,
            occurrenceIndex,
          },
        });
      } else if (
        isInsideDetectedCard(match.index) &&
        /(voir le produit|d[ée]couvrir|voir les d[ée]tails|view-product)/i.test(
          combined
        )
      ) {
        candidates.push({
          id: `cand-view-prod-${candidates.length + 1}`,
          tagName,
          label: "Bouton « Voir le produit » (dans une carte)",
          textPreview: textPreview || "Voir le produit",
          className,
          suggestedKind: "action",
          suggestedValue: "view-product",
          suggestedProductSource: "current-card",
          confidence: "high",
          ambiguous: false,
          requiresManualProductSelection: false,
          alreadyBound,
          reason: "Bouton de consultation placé dans une carte produit.",
          matchHint: {
            tagName,
            className: className || undefined,
            text: textPreview || undefined,
            occurrenceIndex,
          },
        });
      } else if (!alreadyBound && textPreview) {
        unrecognizedInteractive.push({
          id: `unrec-${unrecognizedInteractive.length + 1}`,
          tagName,
          textPreview,
          className,
          reason:
            "Élément interactif non reconnu automatiquement : reste purement visuel sauf liaison manuelle.",
        });
      }
    }
  }

  return {
    candidates: candidates.slice(0, 60),
    unrecognizedInteractive: unrecognizedInteractive.slice(0, 40),
  };
}

export function formatVisualCommercePrice(
  priceCents: number,
  currencyCode = "CHF",
  locale = "fr-CH"
): string {
  const safeAmount = Number.isFinite(priceCents) ? priceCents / 100 : 0;
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: currencyCode || "CHF",
    }).format(safeAmount);
  } catch {
    return `${safeAmount.toFixed(2)} ${currencyCode || "CHF"}`;
  }
}

export function resolveVisualCommerceActionExecution(input: {
  action: string;
  productSource?: string | null;
  productId?: number | null;
  cardProductId?: number | null;
  selectedVariantId?: number | null;
  quantity?: number;
  commerceEnabled: boolean;
  catalogue: VisualCommerceCatalogProduct[];
}): VisualCommerceActionExecutionResult {
  if (!input.commerceEnabled) {
    return {
      ok: false,
      code: "COMMERCE_DISABLED",
      message:
        "Cette vitrine n’a pas encore activé les commandes en ligne.",
    };
  }

  if (input.action === "open-cart") {
    return {
      ok: true,
      kind: "navigate",
      to: "/panier",
      label: "Ouverture du panier",
    };
  }

  if (input.action === "open-checkout") {
    return {
      ok: true,
      kind: "navigate",
      to: "/commander",
      label: "Ouverture du paiement sécurisé",
    };
  }

  const resolvedProductId =
    input.productSource === "fixed-product"
      ? input.productId ?? null
      : input.cardProductId ?? input.productId ?? null;

  if (input.action === "view-product") {
    if (!resolvedProductId) {
      return {
        ok: false,
        code: "PRODUCT_UNBOUND",
        message: "Ce bouton n’est relié à aucun produit du catalogue.",
      };
    }
    const product = input.catalogue.find(item => item.id === resolvedProductId);
    if (!product) {
      return {
        ok: false,
        code: "PRODUCT_NOT_FOUND",
        message: "Ce produit n’est plus disponible dans cette boutique.",
      };
    }
    return {
      ok: true,
      kind: "navigate",
      to: `/produit/${encodeURIComponent(product.slug || String(product.id))}`,
      label: product.name,
    };
  }

  if (input.action === "add-to-cart") {
    if (!resolvedProductId) {
      return {
        ok: false,
        code: "PRODUCT_UNBOUND",
        message:
          "Action incomplète : aucun produit réel n’est relié à ce bouton.",
      };
    }
    const product = input.catalogue.find(item => item.id === resolvedProductId);
    if (!product) {
      return {
        ok: false,
        code: "PRODUCT_NOT_FOUND",
        message: "Ce produit est introuvable dans le catalogue de la boutique.",
      };
    }
    const variants = Array.isArray(product.variants) ? product.variants : [];
    const hasVariants = variants.length > 0;
    const selectedVariant =
      input.selectedVariantId != null
        ? variants.find(v => v.id === input.selectedVariantId) ?? null
        : null;

    if (hasVariants && !selectedVariant) {
      return {
        ok: false,
        code: "VARIANT_REQUIRED",
        message:
          "Veuillez choisir une variante avant d’ajouter ce produit au panier.",
      };
    }

    const quantity = Math.max(1, Math.floor(Number(input.quantity || 1)));
    const effectiveStock = hasVariants
      ? Number(selectedVariant?.stock ?? 0)
      : Number(product.stock ?? 0);

    if (effectiveStock <= 0) {
      return {
        ok: false,
        code: "OUT_OF_STOCK",
        message: "Ce produit est actuellement en rupture de stock.",
      };
    }

    if (quantity > effectiveStock) {
      return {
        ok: false,
        code: "INSUFFICIENT_STOCK",
        message: `Stock insuffisant : ${effectiveStock} exemplaire(s) disponible(s).`,
      };
    }

    const effectivePrice =
      Number(product.price) + Number(selectedVariant?.priceAdjustmentCents ?? 0);

    return {
      ok: true,
      kind: "add-to-cart",
      payload: {
        productId: product.id,
        productName: product.name,
        price: effectivePrice,
        quantity,
        imageUrl: selectedVariant?.imageUrl || product.imageUrl || undefined,
        variant: selectedVariant
          ? { id: selectedVariant.id, label: selectedVariant.label }
          : undefined,
      },
      message: `${product.name}${selectedVariant ? ` (${selectedVariant.label})` : ""} ajouté au panier.`,
    };
  }

  return {
    ok: false,
    code: "INVALID_ACTION",
    message: "Action e-commerce non reconnue.",
  };
}

export function buildProductAvailabilitySummary(
  product: VisualCommerceCatalogProduct
): { inStock: boolean; label: string; totalStock: number } {
  const variants = Array.isArray(product.variants) ? product.variants : [];
  const totalStock =
    variants.length > 0
      ? variants.reduce((sum, variant) => sum + Math.max(0, Number(variant.stock || 0)), 0)
      : Math.max(0, Number(product.stock || 0));
  if (totalStock <= 0) {
    return { inStock: false, label: "Rupture de stock", totalStock: 0 };
  }
  if (totalStock <= 5) {
    return {
      inStock: true,
      label: `Plus que ${totalStock} en stock`,
      totalStock,
    };
  }
  return { inStock: true, label: "En stock", totalStock };
}

export function buildProductPromoBadge(
  product: VisualCommerceCatalogProduct
): string {
  if (
    typeof product.compareAtPrice === "number" &&
    product.compareAtPrice > product.price &&
    product.compareAtPrice > 0
  ) {
    const discountPct = Math.round(
      ((product.compareAtPrice - product.price) / product.compareAtPrice) * 100
    );
    if (discountPct >= 5) return `-${discountPct}%`;
    return "Promo";
  }
  if (product.showNewBadge) return "Nouveau";
  if (product.featured) return "Populaire";
  return "";
}
