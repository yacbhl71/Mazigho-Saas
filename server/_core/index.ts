import "dotenv/config";
import express, { type Express } from "express";
import { createServer } from "http";
import net from "net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic } from "./static";
import { stripeLiveWebhookHandler, stripeWebhookHandler } from "../stripeWebhook";
import { lemonSqueezyWebhookHandler } from "../lemonSqueezyWebhook";
import { securityHeaders } from "./securityHeaders";
import { captureServerError, initServerMonitoring } from "./monitoring";
import path from "path";
import { JSON_BODY_LIMIT, payloadTooLargeHandler, URL_ENCODED_BODY_LIMIT } from "./requestLimits";
import { configuredOwnerAccessRepair } from "../ownerAccessRepair";
import { registerCloneImportRoute } from "../services/import-router";
import { registerPaymentHostBridgeRoute } from "../paymentHostBridge";
import { registerInventorySyncRoute } from "../inventorySyncRoute";
import { assertProductionRuntimeConfig, getRuntimeConfigStatus } from "./env";

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

export async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

const app = express();
export { app };

function configureFrontendCors(targetApp: Express) {
  const configuredOrigins = (process.env.FRONTEND_ORIGINS ?? "")
    .split(",")
    .map(origin => origin.trim().replace(/\/$/, ""))
    .filter(Boolean);
  const cloudflarePreviewOrigin = "mazigho-studio-preview-2026.pages.dev";
  // These are the first-party frontend origins. Keep this explicit so the
  // independently hosted Studio frontend continues to reach Railway even if
  // an environment variable is temporarily stale during a domain cutover.
  const firstPartyOrigins = [
    "https://studio.mazigho.ch",
    "https://studio.mazigho.com",
    "https://mazigho-studio-preview-2026.pages.dev",
  ];
  const developmentOrigins = process.env.NODE_ENV === "production"
    ? []
    : ["http://localhost:3000", "http://localhost:5173"];
  const allowedOrigins = new Set([...configuredOrigins, ...firstPartyOrigins, ...developmentOrigins]);

  targetApp.use((req, res, next) => {
    const requestOrigin = req.headers.origin?.replace(/\/$/, "");
    let isAllowedOrigin = typeof requestOrigin === "string" && allowedOrigins.has(requestOrigin);
    if (typeof requestOrigin === "string") {
      try {
        const parsedOrigin = new URL(requestOrigin);
        const isCloudflarePreview =
          parsedOrigin.protocol === "https:" &&
          (parsedOrigin.hostname === cloudflarePreviewOrigin ||
            parsedOrigin.hostname.endsWith(`.${cloudflarePreviewOrigin}`));
        isAllowedOrigin ||= isCloudflarePreview;
      } catch {
        isAllowedOrigin = false;
      }
    }
    if (isAllowedOrigin && typeof requestOrigin === "string") {
      res.setHeader("Access-Control-Allow-Origin", requestOrigin);
      res.setHeader("Access-Control-Allow-Credentials", "true");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Mazigho-Session, X-Mazigho-Setup-Store-Id, X-Mazigho-Store-Host");
      res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
      res.setHeader("Vary", "Origin");
    }
    if (req.method === "OPTIONS") {
      res.sendStatus(204);
      return;
    }
    next();
  });
}

export function configureApi(targetApp: Express = app) {
  initServerMonitoring();
  targetApp.disable("x-powered-by");
  configureFrontendCors(targetApp);
  targetApp.use(securityHeaders);
  targetApp.get("/health", (_req, res) => {
    const config = getRuntimeConfigStatus();
    const ok = config.sessionSecretConfigured && config.databaseConfigured;
    res.status(ok || process.env.NODE_ENV !== "production" ? 200 : 503).json({
      ok,
      service: "mazigho-backend",
      config,
    });
  });
  targetApp.use(configuredOwnerAccessRepair);
  targetApp.use("/generated", express.static(path.join(process.cwd(), "public/generated")));
  // Stripe requires the raw request body for signature verification.
  targetApp.post("/api/stripe/webhook", express.raw({ type: "application/json" }), stripeWebhookHandler);
  // Production uses a dedicated endpoint and webhook secret. It is inactive
  // until the explicit live Stripe configuration is present server-side.
  targetApp.post("/api/stripe/live-webhook", express.raw({ type: "application/json" }), stripeLiveWebhookHandler);
  // Lemon Squeezy signs raw webhook bodies. This endpoint is limited to
  // MAZIGHO SaaS Test billing and is isolated from storefront checkout.
  targetApp.post("/api/lemon-squeezy/webhook", express.raw({ type: "application/json" }), lemonSqueezyWebhookHandler);
  // Base64 uploads have dedicated schema limits; this parser limit keeps room
  // for the largest allowed accounting document without accepting 50 MiB.
  targetApp.use(express.json({ limit: JSON_BODY_LIMIT }));
  targetApp.use(express.urlencoded({ limit: URL_ENCODED_BODY_LIMIT, extended: true }));
  registerCloneImportRoute(targetApp);
  registerPaymentHostBridgeRoute(targetApp);
  registerInventorySyncRoute(targetApp);
  // OAuth callback under /api/oauth/callback.
  registerOAuthRoutes(targetApp);
  // tRPC API.
  targetApp.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
      onError: ({ error, path }) => {
        if (error.code === "INTERNAL_SERVER_ERROR") captureServerError(error.cause ?? error, { trpcPath: path ?? "unknown" });
      },
    })
  );
  initServerMonitoring(targetApp);
  targetApp.use(payloadTooLargeHandler);
}

export async function startProductionServer() {
  assertProductionRuntimeConfig();
  const server = createServer(app);
  configureApi(app);
  serveStatic(app);

  const port = parseInt(process.env.PORT || "8080", 10);

  server.listen(port, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${port}/`);
  });
}

export async function startDevServer() {
  const server = createServer(app);
  configureApi(app);
  // Keep the development-only Vite stack out of the production/serverless
  // bundle. Its native lightningcss binary is not needed by API functions.
  const viteModulePath = "./vite";
  const { setupVite } = await import(/* @vite-ignore */ viteModulePath);
  await setupVite(app, server);

  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);

  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }

  server.listen(port, "0.0.0.0", () => {
    console.log(`Dev server running on http://0.0.0.0:${port}/`);
  });
}

if (!process.env.VERCEL && !process.env.VITEST) {
  if (process.env.NODE_ENV === "development") {
    startDevServer().catch(console.error);
  } else {
    startProductionServer().catch(console.error);
  }
}
