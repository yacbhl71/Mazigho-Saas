import { GoogleGenAI, Type, type GenerateContentResponse, type Schema } from "@google/genai";
import {
  BLUEPRINT_SECTION_TYPES,
  CARD_RADIUS_STYLES,
  DETECTED_LANGUAGES,
  FONT_PAIRING_IDS,
  PAGE_KINDS,
  SCREENSHOT_BUILDER_MAX_IMAGES,
  SCREENSHOT_BUILDER_MAX_IMAGE_BYTES,
  SCREENSHOT_BUILDER_MAX_TOTAL_BYTES,
  SECTION_ALIGNMENTS,
  SECTION_TONES,
  STYLE_DIRECTIONS,
  SUGGESTED_COMMERCE_ACTIONS,
  SUGGESTED_COMMERCE_ZONES,
  buildDraftFromScreenshotBlueprint,
  screenshotStoreBlueprintSchema,
  type GeneratedScreenshotDraft,
  type ScreenshotOutputFormat,
  type ScreenshotRole,
  type ScreenshotStoreBlueprint,
} from "../../shared/screenshotStoreDraft";

export type ScreenshotStoreGeneratorErrorCode =
  | "FEATURE_DISABLED"
  | "API_KEY_MISSING"
  | "MODEL_NOT_CONFIGURED"
  | "MODEL_NOT_ALLOWED"
  | "MODEL_DEPRECATED"
  | "INVALID_IMAGE_COUNT"
  | "INVALID_IMAGE_FORMAT"
  | "IMAGE_TOO_LARGE"
  | "TOTAL_PAYLOAD_TOO_LARGE"
  | "RATE_LIMITED"
  | "UPSTREAM_AUTH_ERROR"
  | "UPSTREAM_MODEL_UNAVAILABLE"
  | "UPSTREAM_QUOTA_EXCEEDED"
  | "UPSTREAM_TIMEOUT"
  | "UPSTREAM_INVALID_JSON"
  | "UPSTREAM_FAILED";

export class ScreenshotStoreGeneratorError extends Error {
  readonly code: ScreenshotStoreGeneratorErrorCode;
  readonly retryAfterSeconds?: number;

  constructor(
    code: ScreenshotStoreGeneratorErrorCode,
    message: string,
    options?: { retryAfterSeconds?: number }
  ) {
    super(message);
    this.name = "ScreenshotStoreGeneratorError";
    this.code = code;
    this.retryAfterSeconds = options?.retryAfterSeconds;
  }
}

const DEPRECATED_MODELS = new Set([
  "gemini-1.5-flash",
  "gemini-1.5-flash-8b",
  "gemini-1.5-pro",
  "gemini-pro",
  "gemini-pro-vision",
  "gemini-2.0-flash",
  "gemini-2.0-flash-lite",
  "gemini-2.0-pro",
  "gemini-2.0-flash-thinking",
  "gemini-2.0-flash-exp",
]);

const VALID_MODEL_NAME_REGEX = /^[a-z0-9][a-z0-9._-]{2,80}$/i;
const UPSTREAM_TIMEOUT_MS = 45_000;

export interface ScreenshotBuilderRuntimeConfig {
  enabled: boolean;
  apiKeyConfigured: boolean;
  model: string | null;
  allowedModels: string[];
  dailyLimit: number;
  monthlyLimit: number;
  burstMaxRequests: number;
  burstWindowMs: number;
  ready: boolean;
  unavailableReason: string | null;
}

function parsePositiveIntEnv(raw: string | undefined, fallback: number, max: number): number {
  const parsed = Number.parseInt(String(raw ?? "").trim(), 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
  return Math.min(parsed, max);
}

function parseAllowedModelsEnv(raw: string | undefined): string[] {
  return String(raw ?? "")
    .split(",")
    .map(entry => entry.trim())
    .filter(entry => entry.length > 0 && VALID_MODEL_NAME_REGEX.test(entry));
}

export function isDeprecatedVisionModel(modelName: string): boolean {
  const normalized = modelName.trim().toLowerCase();
  if (DEPRECATED_MODELS.has(normalized)) return true;
  if (normalized.startsWith("gemini-1.0-") || normalized.startsWith("gemini-1.5-") || normalized.startsWith("gemini-2.0-")) {
    return true;
  }
  return false;
}

export function getScreenshotBuilderRuntimeConfig(
  env: NodeJS.ProcessEnv = process.env
): ScreenshotBuilderRuntimeConfig {
  const enabled = String(env.SCREENSHOT_BUILDER_ENABLED ?? "false").trim().toLowerCase() === "true";
  const apiKey = String(env.GEMINI_API_KEY ?? "").trim();
  const apiKeyConfigured = apiKey.length > 0;
  const rawModel = String(env.SCREENSHOT_BUILDER_MODEL ?? "").trim();
  const model = rawModel.length > 0 ? rawModel : null;
  const allowedModels = parseAllowedModelsEnv(env.SCREENSHOT_BUILDER_ALLOWED_MODELS);
  const dailyLimit = parsePositiveIntEnv(env.SCREENSHOT_BUILDER_DAILY_LIMIT, 15, 500);
  const monthlyLimit = parsePositiveIntEnv(env.SCREENSHOT_BUILDER_MONTHLY_LIMIT, 150, 5000);
  const burstMaxRequests = 3;
  const burstWindowMs = 10 * 60 * 1000;

  let unavailableReason: string | null = null;
  if (!enabled) {
    unavailableReason = "La génération depuis captures est désactivée sur cet environnement (SCREENSHOT_BUILDER_ENABLED).";
  } else if (!apiKeyConfigured) {
    unavailableReason = "Aucune clé API serveur (GEMINI_API_KEY) n’est configurée côté Railway.";
  } else if (!model || !VALID_MODEL_NAME_REGEX.test(model)) {
    unavailableReason = "Aucun modèle vision autorisé n’est configuré (SCREENSHOT_BUILDER_MODEL).";
  } else if (isDeprecatedVisionModel(model)) {
    unavailableReason = `Le modèle configuré (« ${model} ») est obsolète et bloqué par politique de sécurité.`;
  } else if (allowedModels.length === 0 || !allowedModels.includes(model)) {
    unavailableReason = "Le modèle configuré ne figure pas dans la liste blanche Railway (SCREENSHOT_BUILDER_ALLOWED_MODELS).";
  }

  return {
    enabled,
    apiKeyConfigured,
    model: unavailableReason ? null : model,
    allowedModels,
    dailyLimit,
    monthlyLimit,
    burstMaxRequests,
    burstWindowMs,
    ready: unavailableReason === null,
    unavailableReason,
  };
}

export function resolveAuthorizedVisionModel(env: NodeJS.ProcessEnv = process.env): {
  apiKey: string;
  model: string;
  config: ScreenshotBuilderRuntimeConfig;
} {
  const config = getScreenshotBuilderRuntimeConfig(env);
  if (!config.enabled) {
    throw new ScreenshotStoreGeneratorError(
      "FEATURE_DISABLED",
      config.unavailableReason || "Fonctionnalité désactivée sur ce serveur."
    );
  }
  const apiKey = String(env.GEMINI_API_KEY ?? "").trim();
  if (!apiKey) {
    throw new ScreenshotStoreGeneratorError(
      "API_KEY_MISSING",
      "Clé API IA serveur absente côté Railway (GEMINI_API_KEY)."
    );
  }
  const model = String(env.SCREENSHOT_BUILDER_MODEL ?? "").trim();
  if (!model || !VALID_MODEL_NAME_REGEX.test(model)) {
    throw new ScreenshotStoreGeneratorError(
      "MODEL_NOT_CONFIGURED",
      "Variable serveur SCREENSHOT_BUILDER_MODEL absente ou invalide."
    );
  }
  if (isDeprecatedVisionModel(model)) {
    throw new ScreenshotStoreGeneratorError(
      "MODEL_DEPRECATED",
      `Le modèle « ${model} » n’est pas autorisé (modèle obsolète). Configurez un modèle actif dans Railway.`
    );
  }
  if (config.allowedModels.length === 0 || !config.allowedModels.includes(model)) {
    throw new ScreenshotStoreGeneratorError(
      "MODEL_NOT_ALLOWED",
      `Le modèle « ${model} » ne figure pas dans SCREENSHOT_BUILDER_ALLOWED_MODELS.`
    );
  }
  return { apiKey, model, config };
}

export interface ValidatedScreenshotBinary {
  mimeType: "image/png" | "image/jpeg" | "image/webp";
  buffer: Buffer;
  role: ScreenshotRole;
  byteLength: number;
}

function detectImageMimeFromMagicBytes(buffer: Buffer): "image/png" | "image/jpeg" | "image/webp" | null {
  if (buffer.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }
  // WebP: RIFF....WEBP
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

const ALLOWED_DATA_URL_REGEX = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=\s]+)$/i;

export function decodeAndValidateScreenshotsInRam(
  inputs: Array<{ dataUrl: string; role: ScreenshotRole }>
): ValidatedScreenshotBinary[] {
  if (!Array.isArray(inputs) || inputs.length < 1 || inputs.length > SCREENSHOT_BUILDER_MAX_IMAGES) {
    throw new ScreenshotStoreGeneratorError(
      "INVALID_IMAGE_COUNT",
      `Téléversez entre 1 et ${SCREENSHOT_BUILDER_MAX_IMAGES} captures d’écran.`
    );
  }

  const decoded: ValidatedScreenshotBinary[] = [];
  let totalBytes = 0;

  try {
    for (let i = 0; i < inputs.length; i += 1) {
      const item = inputs[i];
      const match = ALLOWED_DATA_URL_REGEX.exec(String(item.dataUrl ?? "").trim());
      if (!match) {
        throw new ScreenshotStoreGeneratorError(
          "INVALID_IMAGE_FORMAT",
          `Capture #${i + 1} invalide : seuls les formats PNG, JPEG et WebP sont acceptés.`
        );
      }

      const declaredMime = match[1].toLowerCase() === "image/jpg" ? "image/jpeg" : match[1].toLowerCase();
      const base64Clean = match[2].replace(/\s+/g, "");
      const estimatedBytes = Math.floor((base64Clean.length * 3) / 4);
      if (estimatedBytes > SCREENSHOT_BUILDER_MAX_IMAGE_BYTES + 16) {
        throw new ScreenshotStoreGeneratorError(
          "IMAGE_TOO_LARGE",
          `Capture #${i + 1} trop lourde : maximum 3 Mo par image.`
        );
      }

      const buffer = Buffer.from(base64Clean, "base64");
      if (buffer.length === 0 || buffer.length > SCREENSHOT_BUILDER_MAX_IMAGE_BYTES) {
        buffer.fill(0);
        throw new ScreenshotStoreGeneratorError(
          "IMAGE_TOO_LARGE",
          `Capture #${i + 1} trop lourde : maximum 3 Mo par image.`
        );
      }

      const detectedMime = detectImageMimeFromMagicBytes(buffer);
      if (!detectedMime || detectedMime !== declaredMime) {
        buffer.fill(0);
        throw new ScreenshotStoreGeneratorError(
          "INVALID_IMAGE_FORMAT",
          `Capture #${i + 1} rejetée : la signature binaire ne correspond pas à une image PNG, JPEG ou WebP valide.`
        );
      }

      totalBytes += buffer.length;
      if (totalBytes > SCREENSHOT_BUILDER_MAX_TOTAL_BYTES) {
        buffer.fill(0);
        throw new ScreenshotStoreGeneratorError(
          "TOTAL_PAYLOAD_TOO_LARGE",
          "Le poids total des captures dépasse la limite autorisée (10 Mo)."
        );
      }

      decoded.push({
        mimeType: detectedMime,
        buffer,
        role: item.role,
        byteLength: buffer.length,
      });
    }
  } catch (error) {
    for (const item of decoded) {
      item.buffer.fill(0);
    }
    throw error;
  }

  return decoded;
}

type BurstEntry = { count: number; resetAt: number };
const BURST_WINDOW_MS = 10 * 60 * 1000;
const BURST_MAX_REQUESTS = 3;
const burstEntries = new Map<number, BurstEntry>();

export function consumeScreenshotBuilderBurstLimit(
  userId: number,
  now = Date.now()
): { allowed: boolean; retryAfterSeconds: number } {
  const current = burstEntries.get(userId);
  if (!current || current.resetAt <= now) {
    burstEntries.set(userId, { count: 1, resetAt: now + BURST_WINDOW_MS });
    return { allowed: true, retryAfterSeconds: 0 };
  }
  if (current.count >= BURST_MAX_REQUESTS) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
    };
  }
  current.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

export function resetScreenshotBuilderBurstLimitForTests() {
  burstEntries.clear();
}

const BLUEPRINT_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    detectedLanguage: { type: Type.STRING, enum: [...DETECTED_LANGUAGES] },
    styleDirection: { type: Type.STRING, enum: [...STYLE_DIRECTIONS] },
    pageKind: { type: Type.STRING, enum: [...PAGE_KINDS] },
    fictionalBrandName: { type: Type.STRING },
    fictionalTagline: { type: Type.STRING },
    layoutSummary: { type: Type.STRING },
    navigationLabels: { type: Type.ARRAY, items: { type: Type.STRING } },
    hasCartCounter: { type: Type.BOOLEAN },
    fontPairing: { type: Type.STRING, enum: [...FONT_PAIRING_IDS] },
    cardRadius: { type: Type.STRING, enum: [...CARD_RADIUS_STYLES] },
    palette: {
      type: Type.OBJECT,
      properties: {
        background: { type: Type.STRING },
        surface: { type: Type.STRING },
        text: { type: Type.STRING },
        mutedText: { type: Type.STRING },
        primary: { type: Type.STRING },
        accent: { type: Type.STRING },
        border: { type: Type.STRING },
      },
      required: ["background", "surface", "text", "mutedText", "primary", "accent", "border"],
    },
    sections: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          type: { type: Type.STRING, enum: [...BLUEPRINT_SECTION_TYPES] },
          eyebrow: { type: Type.STRING },
          title: { type: Type.STRING },
          subtitle: { type: Type.STRING },
          alignment: { type: Type.STRING, enum: [...SECTION_ALIGNMENTS] },
          tone: { type: Type.STRING, enum: [...SECTION_TONES] },
          columns: { type: Type.INTEGER },
          primaryCtaLabel: { type: Type.STRING },
          secondaryCtaLabel: { type: Type.STRING },
          suggestedZone: { type: Type.STRING, enum: [...SUGGESTED_COMMERCE_ZONES] },
          items: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                label: { type: Type.STRING },
                subtitle: { type: Type.STRING },
                badge: { type: Type.STRING },
                fictionalPriceLabel: { type: Type.STRING },
                fictionalCompareAtLabel: { type: Type.STRING },
                hasVariantSelector: { type: Type.BOOLEAN },
                variantPlaceholderLabels: { type: Type.ARRAY, items: { type: Type.STRING } },
                ctaLabel: { type: Type.STRING },
                suggestedAction: { type: Type.STRING, enum: [...SUGGESTED_COMMERCE_ACTIONS] },
              },
              required: ["label"],
            },
          },
        },
        required: ["id", "type"],
      },
    },
    designNotes: { type: Type.ARRAY, items: { type: Type.STRING } },
  },
  required: [
    "detectedLanguage",
    "styleDirection",
    "pageKind",
    "fictionalBrandName",
    "layoutSummary",
    "navigationLabels",
    "hasCartCounter",
    "fontPairing",
    "cardRadius",
    "palette",
    "sections",
  ],
};

const SYSTEM_INSTRUCTION = [
  "Tu es un architecte UI e-commerce pour MAZIGHO Studio.",
  "À partir de 1 à 4 captures d’écran d’une boutique de référence, renvoie uniquement un objet JSON strict conforme au schéma demandé.",
  "Règles impératives :",
  "1. Reproduis uniquement l’architecture visuelle, la hiérarchie de sections, la palette de couleurs hexadécimales (#RRGGBB), le style typographique et les grilles.",
  "2. Ne copie jamais une marque réelle déposée, ni un numéro de téléphone, ni un e-mail, ni une adresse postale, ni des prix/stocks réels : génère uniquement un nom de marque fictif et des contenus d’exemple neutres (ex. « Atelier Exemple », « Article démo 01 », « 00,00 CHF »).",
  "3. N’émets aucun HTML, aucun CSS, aucun script et aucune URL externe dans les valeurs JSON.",
  "4. Propose entre 4 et 8 sections équilibrées incluant généralement header, hero, categories-grid, featured-products, editorial-story ou benefits-bar, et footer.",
  "5. Pour la section featured-products, propose 3 à 4 cartes produits fictives avec au moins un exemple disposant d’un sélecteur de variante (hasVariantSelector: true).",
].join("\n");

function classifyUpstreamError(error: unknown): ScreenshotStoreGeneratorError {
  if (error instanceof ScreenshotStoreGeneratorError) return error;
  const rawMessage = error instanceof Error ? error.message : String(error ?? "");
  const status = Number((error as { status?: unknown; statusCode?: unknown })?.status ?? (error as { statusCode?: unknown })?.statusCode ?? 0);

  if (status === 401 || status === 403 || /PERMISSION_DENIED|API_KEY_INVALID|invalid api key/i.test(rawMessage)) {
    return new ScreenshotStoreGeneratorError(
      "UPSTREAM_AUTH_ERROR",
      "La clé API IA configurée côté Railway a été refusée par le fournisseur."
    );
  }
  if (status === 404 || /NOT_FOUND|model.*not found|unsupported model/i.test(rawMessage)) {
    return new ScreenshotStoreGeneratorError(
      "UPSTREAM_MODEL_UNAVAILABLE",
      "Le modèle vision configuré dans SCREENSHOT_BUILDER_MODEL n’est pas disponible chez le fournisseur."
    );
  }
  if (status === 429 || /RESOURCE_EXHAUSTED|quota|rate limit/i.test(rawMessage)) {
    return new ScreenshotStoreGeneratorError(
      "UPSTREAM_QUOTA_EXCEEDED",
      "Le quota API du fournisseur IA est temporairement saturé. Réessayez plus tard."
    );
  }
  if (/abort|timeout|timed out/i.test(rawMessage)) {
    return new ScreenshotStoreGeneratorError(
      "UPSTREAM_TIMEOUT",
      "L’analyse des captures a dépassé le délai maximal autorisé (45 s)."
    );
  }
  return new ScreenshotStoreGeneratorError(
    "UPSTREAM_FAILED",
    "L’analyse des captures n’a pas pu aboutir. Aucune modification n’a été enregistrée."
  );
}

export type VisionBlueprintCaller = (params: {
  apiKey: string;
  model: string;
  screenshots: ValidatedScreenshotBinary[];
  brandHint?: string;
}) => Promise<string>;

async function defaultGeminiVisionCaller(params: {
  apiKey: string;
  model: string;
  screenshots: ValidatedScreenshotBinary[];
  brandHint?: string;
}): Promise<string> {
  const ai = new GoogleGenAI({
    apiKey: params.apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });

  const roleSummary = params.screenshots
    .map((shot, idx) => `Capture ${idx + 1} : ${shot.role}`)
    .join(" ; ");
  const safeHint = params.brandHint?.replace(/[\r\n<>]+/g, " ").trim().slice(0, 80);
  const promptLines = [
    `Analyse ces ${params.screenshots.length} capture(s) (${roleSummary}) et produis le blueprint JSON d’une boutique inspirée de cette mise en page.`,
    safeHint
      ? `Indication facultative de thématique fictive : ${safeHint}.`
      : "Utilise une marque fictive neutre cohérente avec le secteur visuel observé.",
    "Toutes les données (titres, articles, prix, avis) doivent rester strictement fictives.",
  ];

  const parts = [
    ...params.screenshots.map(shot => ({
      inlineData: {
        mimeType: shot.mimeType,
        data: shot.buffer.toString("base64"),
      },
    })),
    { text: promptLines.join("\n") },
  ];

  const timeoutPromise = new Promise<never>((_resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new ScreenshotStoreGeneratorError("UPSTREAM_TIMEOUT", "Délai dépassé lors de l’analyse vision."));
    }, UPSTREAM_TIMEOUT_MS);
    timer.unref?.();
  });

  const response: GenerateContentResponse = await Promise.race([
    ai.models.generateContent({
      model: params.model,
      contents: { parts },
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: BLUEPRINT_RESPONSE_SCHEMA,
      },
    }),
    timeoutPromise,
  ]);

  const rawText = (response.text ?? "").trim();
  if (!rawText) {
    throw new ScreenshotStoreGeneratorError(
      "UPSTREAM_INVALID_JSON",
      "Le modèle IA n’a renvoyé aucune structure JSON exploitable."
    );
  }
  return rawText;
}

export interface GenerateStoreDraftFromScreenshotsResult {
  modelUsed: string;
  analysis: ScreenshotStoreBlueprint;
  draft: GeneratedScreenshotDraft;
  publicationExecuted: false;
  autoSaved: false;
  autoCommerceBound: false;
}

type UnknownRecord = Record<string, unknown>;

function recordOf(value: unknown): UnknownRecord {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as UnknownRecord) : {};
}

function textOf(value: unknown, fallback: string, max: number): string {
  const text = String(value ?? "").replace(/\s+/g, " ").trim();
  return (text || fallback).slice(0, max);
}

function enumOf<T extends string>(value: unknown, aliases: Record<string, T>, fallback: T): T {
  return aliases[String(value ?? "").trim().toLowerCase()] ?? fallback;
}

function hexOf(value: unknown, fallback: string): string {
  const text = String(value ?? "").trim();
  return /^#[0-9a-f]{6}$/i.test(text) ? text : fallback;
}

function applyExplicitPaletteHint(
  blueprint: ScreenshotStoreBlueprint,
  brandHint?: string
): ScreenshotStoreBlueprint {
  const hint = String(brandHint ?? "").toLowerCase();
  const requestsGraphite = /noir|graphite|anthracite|black/.test(hint);
  const requestsOrange = /orange|mandarine|tangerine/.test(hint);
  const requestsGold = /dor[ée]|or\b|gold|golden/.test(hint);
  if (!requestsGraphite || !requestsOrange || !requestsGold) return blueprint;

  return {
    ...blueprint,
    palette: {
      background: "#f7f4ee",
      surface: "#ffffff",
      text: "#191919",
      mutedText: "#5f5a52",
      primary: "#202020",
      accent: "#e07819",
      border: "#e7d8bd",
    },
    designNotes: Array.from(
      new Set([...blueprint.designNotes, "Palette imposée : noir graphite, blanc, doré et orange énergique."])
    ).slice(0, 6),
  };
}

export function normalizeScreenshotBlueprintPayload(raw: unknown): ScreenshotStoreBlueprint {
  const input = recordOf(raw);
  const palette = recordOf(input.palette ?? input.colors);
  const rawNavigation = Array.isArray(input.navigationLabels)
    ? input.navigationLabels
    : Array.isArray(input.navigation)
      ? input.navigation
      : [];
  const navigation = rawNavigation.map((entry: unknown) =>
    textOf(recordOf(entry).label ?? entry, "", 36)
  ).filter(Boolean).slice(0, 6);
  while (navigation.length < 2) navigation.push(navigation.length === 0 ? "Accueil" : "Collections");

  const itemsOf = (section: UnknownRecord): UnknownRecord[] => {
    const rawItems = Array.isArray(section.items) ? section.items : Array.isArray(section.cards) ? section.cards : [];
    return rawItems.slice(0, 6).map((rawItem, index) => {
      const item = recordOf(rawItem);
      const variants = Array.isArray(item.variantPlaceholderLabels)
        ? item.variantPlaceholderLabels
        : Array.isArray(item.variants) ? item.variants : [];
      return {
        label: textOf(item.label ?? item.title ?? item.name, `Article démo ${String(index + 1).padStart(2, "0")}`, 80),
        subtitle: textOf(item.subtitle ?? item.description, "Contenu fictif éditable dans MAZIGHO Studio.", 160),
        badge: textOf(item.badge, "", 40),
        fictionalPriceLabel: textOf(item.fictionalPriceLabel ?? item.price, "", 32),
        fictionalCompareAtLabel: textOf(item.fictionalCompareAtLabel ?? item.compareAt, "", 32),
        hasVariantSelector: Boolean(item.hasVariantSelector ?? item.hasVariants),
        variantPlaceholderLabels: variants.map(entry => textOf(recordOf(entry).label ?? entry, "Option démo", 32)).filter(Boolean).slice(0, 5),
        ctaLabel: textOf(item.ctaLabel ?? item.cta, "Découvrir", 48),
        suggestedAction: enumOf(item.suggestedAction ?? item.action, {
          "open_cart": "open-cart", "open-cart": "open-cart", "open_checkout": "open-checkout", "open-checkout": "open-checkout",
          "add_to_cart": "add-to-cart", "add-to-cart": "add-to-cart", "view_product": "view-product", "view-product": "view-product",
          "select_variant": "select-variant", "select-variant": "select-variant", none: "none",
        }, "none"),
      };
    });
  };

  const sections = (Array.isArray(input.sections) ? input.sections : Array.isArray(input.blocks) ? input.blocks : [])
    .map((rawSection, index): UnknownRecord => {
      const section = recordOf(rawSection);
      const rawColumns = Number(section.columns ?? section.columnCount ?? 3);
      return {
        id: textOf(section.id ?? section.slug, `section-${index + 1}`, 48),
        type: enumOf(section.type ?? section.kind, {
          announcement: "announcement-bar", topbar: "announcement-bar", "announcement-bar": "announcement-bar",
          navigation: "header", nav: "header", header: "header", banner: "hero", hero: "hero",
          "category-grid": "categories-grid", categories: "categories-grid", "categories-grid": "categories-grid",
          "product-grid": "featured-products", products: "featured-products", "featured-products": "featured-products",
          editorial: "editorial-story", story: "editorial-story", "editorial-story": "editorial-story",
          benefits: "benefits-bar", "benefits-bar": "benefits-bar", reviews: "testimonials", testimonials: "testimonials",
          newsletter: "newsletter", footer: "footer",
        }, "hero"),
        eyebrow: textOf(section.eyebrow ?? section.kicker, "", 80),
        title: textOf(section.title ?? section.heading, "", 140),
        subtitle: textOf(section.subtitle ?? section.description, "", 320),
        alignment: enumOf(section.alignment ?? section.align, { left: "left", center: "center", split: "split", right: "split" }, "left"),
        tone: enumOf(section.tone ?? section.background, { light: "light", surface: "surface", dark: "dark", accent: "accent", neutral: "surface", warm: "light" }, "light"),
        columns: Number.isFinite(rawColumns) ? Math.max(1, Math.min(4, Math.round(rawColumns))) : 3,
        primaryCtaLabel: textOf(section.primaryCtaLabel ?? section.cta, "", 48),
        secondaryCtaLabel: textOf(section.secondaryCtaLabel, "", 48),
        suggestedZone: enumOf(section.suggestedZone ?? section.commerceZone, { categories: "shop-categories", "shop-categories": "shop-categories", products: "shop-products", "shop-products": "shop-products", featured: "shop-featured-products", "shop-featured-products": "shop-featured-products", none: "none" }, "none"),
        items: itemsOf(section),
      };
    });
  for (const fallback of [{ id: "header", type: "header" }, { id: "hero", type: "hero" }, { id: "footer", type: "footer" }]) {
    if (sections.length >= 3) break;
    sections.push({ ...fallback, eyebrow: "", title: "", subtitle: "", alignment: "left", tone: "light", columns: 3, primaryCtaLabel: "", secondaryCtaLabel: "", suggestedZone: "none", items: [] });
  }

  return {
    detectedLanguage: enumOf(input.detectedLanguage ?? input.language, { "fr-fr": "fr", fr: "fr", en: "en", de: "de", it: "it", es: "es", ar: "ar" }, "fr"),
    styleDirection: enumOf(input.styleDirection ?? input.style, { contemporary: "modern-retail", "modern-retail": "modern-retail", minimal: "minimal", editorial: "editorial", luxury: "luxury", elegant: "luxury", craft: "craft", bold: "bold" }, "modern-retail"),
    pageKind: enumOf(input.pageKind ?? input.pageType, { category: "catalog-landing", catalog: "catalog-landing", "catalog-landing": "catalog-landing", homepage: "storefront-home", home: "storefront-home", "storefront-home": "storefront-home", brand: "brand-showcase", "brand-showcase": "brand-showcase" }, "catalog-landing"),
    fictionalBrandName: textOf(input.fictionalBrandName ?? input.brandName ?? input.brand, "Atelier Exemple", 80),
    fictionalTagline: textOf(input.fictionalTagline ?? input.tagline, "Brouillon visuel fictif à personnaliser.", 180),
    layoutSummary: textOf(input.layoutSummary ?? input.summary, "Structure visuelle fictive inspirée de la capture.", 400),
    navigationLabels: navigation,
    hasCartCounter: input.hasCartCounter === undefined ? true : Boolean(input.hasCartCounter),
    fontPairing: enumOf(input.fontPairing ?? input.typography, { serif: "editorial-serif", "editorial-serif": "editorial-serif", sans: "modern-sans", "modern-sans": "modern-sans", "luxury-contrast": "luxury-contrast", "warm-humanist": "warm-humanist", "clean-geometric": "clean-geometric" }, "modern-sans"),
    cardRadius: enumOf(input.cardRadius ?? input.radius, { sharp: "sharp", soft: "soft", rounded: "rounded", pill: "pill" }, "soft"),
    palette: {
      background: hexOf(palette.background, "#faf8f5"), surface: hexOf(palette.surface, "#ffffff"), text: hexOf(palette.text, "#172033"),
      mutedText: hexOf(palette.mutedText ?? palette.muted, "#5b6470"), primary: hexOf(palette.primary, "#172033"), accent: hexOf(palette.accent, "#9b563e"), border: hexOf(palette.border, "#e5ddd2"),
    },
    sections: sections as ScreenshotStoreBlueprint["sections"],
    designNotes: Array.isArray(input.designNotes) ? input.designNotes.map(note => textOf(note, "", 180)).filter(Boolean).slice(0, 6) : [],
  };
}

export async function generateStoreDraftFromScreenshots(
  input: {
    screenshots: Array<{ dataUrl: string; role: ScreenshotRole }>;
    outputFormat: ScreenshotOutputFormat;
    brandHint?: string;
  },
  options?: {
    env?: NodeJS.ProcessEnv;
    visionCaller?: VisionBlueprintCaller;
  }
): Promise<GenerateStoreDraftFromScreenshotsResult> {
  const { apiKey, model } = resolveAuthorizedVisionModel(options?.env ?? process.env);
  const validatedBinaries = decodeAndValidateScreenshotsInRam(input.screenshots);
  const caller = options?.visionCaller ?? defaultGeminiVisionCaller;

  try {
    let rawJsonText: string;
    try {
      rawJsonText = await caller({
        apiKey,
        model,
        screenshots: validatedBinaries,
        brandHint: input.brandHint,
      });
    } catch (error) {
      throw classifyUpstreamError(error);
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawJsonText);
    } catch {
      throw new ScreenshotStoreGeneratorError(
        "UPSTREAM_INVALID_JSON",
        "La réponse du modèle IA n’est pas un JSON valide."
      );
    }

    const normalizedBlueprint = normalizeScreenshotBlueprintPayload(parsedJson);
    const blueprintResult = screenshotStoreBlueprintSchema.safeParse(
      applyExplicitPaletteHint(normalizedBlueprint, input.brandHint)
    );
    if (!blueprintResult.success) {
      throw new ScreenshotStoreGeneratorError(
        "UPSTREAM_INVALID_JSON",
        "La structure JSON renvoyée par le modèle IA ne respecte pas le schéma strict MAZIGHO."
      );
    }

    const draft = buildDraftFromScreenshotBlueprint(blueprintResult.data, input.outputFormat);

    return {
      modelUsed: model,
      analysis: blueprintResult.data,
      draft,
      publicationExecuted: false,
      autoSaved: false,
      autoCommerceBound: false,
    };
  } finally {
    // Explicitly zero out temporary screenshot buffers in RAM immediately after analysis.
    for (const item of validatedBinaries) {
      item.buffer.fill(0);
    }
  }
}
