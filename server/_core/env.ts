import { MANUS_APP_ID } from "@shared/const";

function resolveCookieSecret() {
  const configuredSecret =
    process.env.SESSION_SECRET?.trim() ||
    process.env.JWT_SECRET?.trim() ||
    process.env.SECRET_KEY?.trim() ||
    process.env.COOKIE_SECRET?.trim();

  if (configuredSecret) return configuredSecret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET is required in production");
  }
  return "mazigho-local-development-session-secret";
}

export const ENV = {
  appId: MANUS_APP_ID,
  cookieSecret: resolveCookieSecret(),
  databaseUrl: process.env.DATABASE_URL ?? "",
  oAuthServerUrl:
    process.env.OAUTH_SERVER_URL ??
    process.env.BUILT_IN_FORGE_API_URL ??
    "https://api.manus.im",
  ownerOpenId: process.env.OWNER_OPEN_ID ?? "operator-yacbhl71",
  isProduction: process.env.NODE_ENV === "production",
  forgeApiUrl: process.env.BUILT_IN_FORGE_API_URL ?? "",
  forgeApiKey: process.env.BUILT_IN_FORGE_API_KEY ?? process.env.OPENAI_API_KEY ?? "",
  geminiApiKey: process.env.GEMINI_API_KEY ?? process.env.API_KEY ?? "",
  clonerEnabled: (process.env.CLONER_ENABLED ?? "false").toLowerCase() === "true",
  clonerServiceUrl: process.env.CLONER_SERVICE_URL ?? "",
  clonerApiKey: process.env.CLONER_API_KEY ?? "",
  screenshotBuilderEnabled: (process.env.SCREENSHOT_BUILDER_ENABLED ?? "false").toLowerCase() === "true",
  screenshotBuilderModel: process.env.SCREENSHOT_BUILDER_MODEL ?? "",
  screenshotBuilderAllowedModels: process.env.SCREENSHOT_BUILDER_ALLOWED_MODELS ?? "",
};

export function getRuntimeConfigStatus() {
  return {
    sessionSecretConfigured: Boolean(
      process.env.SESSION_SECRET?.trim() ||
        process.env.JWT_SECRET?.trim() ||
        process.env.SECRET_KEY?.trim() ||
        process.env.COOKIE_SECRET?.trim()
    ),
    databaseConfigured: Boolean(process.env.DATABASE_URL?.trim()),
  };
}

export function assertProductionRuntimeConfig() {
  const status = getRuntimeConfigStatus();
  if (process.env.NODE_ENV !== "production") return status;

  const missing: string[] = [];
  if (!status.sessionSecretConfigured) missing.push("SESSION_SECRET");
  if (!status.databaseConfigured) missing.push("DATABASE_URL");
  if (missing.length > 0) {
    throw new Error(`Missing required production configuration: ${missing.join(", ")}`);
  }
  return status;
}
