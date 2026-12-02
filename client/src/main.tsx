import { trpc } from "@/lib/trpc";
import { UNAUTHED_ERR_MSG } from '@shared/const';
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { httpBatchLink, TRPCClientError } from "@trpc/client";
import { createRoot } from "react-dom/client";
import superjson from "superjson";
import App from "./App";

const Analytics = () => null;
import { getLoginUrl } from "./const";
import { getSetupStoreIdFromSearch, setupStoreAccessHeader } from "@shared/setupStoreOwnerAccess";
import { recoverFromStaleDynamicImport } from "@/lib/dynamicImportRecovery";
import { initClientMonitoring } from "@/lib/monitoring";
import "@/lib/firebase";
import "./index.css";

// Nettoyage de compatibilité : ces clés appartenaient à l’ancien prototype local
// et ne doivent plus jamais être utilisées pour authentifier ou autoriser un utilisateur.
initClientMonitoring();

if (typeof window !== "undefined") {
  window.localStorage.removeItem("mazigho_current_user");
  window.localStorage.removeItem("mazigho_users");

  window.addEventListener("unhandledrejection", event => {
    if (recoverFromStaleDynamicImport(event.reason)) event.preventDefault();
  });

  window.addEventListener("error", event => {
    if (recoverFromStaleDynamicImport(event.error || event.message)) event.preventDefault();
  });

  // The service worker remains network-only: installation is supported, while
  // catalogues, accounts, carts and orders are never retained on this device.
  if (window.isSecureContext && "serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      void navigator.serviceWorker.register("/service-worker.js", { scope: "/" }).catch(() => {
        // Installation is optional; the storefront keeps working in the browser.
      });
    }, { once: true });
  }
}

const queryClient = new QueryClient();

// The frontend can be hosted independently from the API (for example on
// Vercel while the Express/tRPC backend stays on Railway). Public storefronts
// must use their same-origin proxy so the host header survives the CDN hop;
// Studio may continue using the configured public API origin.
const configuredApiOrigin = (import.meta.env.VITE_API_URL as string | undefined)?.trim();
const currentFrontendHostname = typeof window !== "undefined" ? window.location.hostname : "";
const isCloudflareStudioDeployment = /^[a-f0-9]{8}\.mazigho-studio-preview-2026\.pages\.dev$/.test(currentFrontendHostname);
const isCloudflareStudioPreview = [
  "mazigho-studio-preview-2026.pages.dev",
  "feat-screenshot-store-builde.mazigho-studio-preview-2026.pages.dev",
].includes(currentFrontendHostname) || isCloudflareStudioDeployment;
const isPublicStorefront = typeof window !== "undefined"
  && ![
    "studio.mazigho.com",
    "studio.mazigho.ch",
    "mazigho-studio-preview-2026.pages.dev",
    "feat-screenshot-store-builde.mazigho-studio-preview-2026.pages.dev",
  ].includes(currentFrontendHostname)
  && !isCloudflareStudioDeployment;
const previewApiOrigin = isCloudflareStudioPreview
  ? "https://mazigho-saas-staging-screenshot-builder.up.railway.app"
  : "";
const trpcUrl = isPublicStorefront
  ? "/api/trpc"
  : configuredApiOrigin || previewApiOrigin
  ? `${(configuredApiOrigin || previewApiOrigin).replace(/\/$/, "")}/api/trpc`
  : "/api/trpc";

const redirectToLoginIfUnauthorized = (error: unknown) => {
  if (!(error instanceof TRPCClientError)) return;
  if (typeof window === "undefined") return;

  const isUnauthorized = error.message === UNAUTHED_ERR_MSG;

  if (!isUnauthorized) return;
  if (window.location.pathname === "/login") return;

  window.location.href = getLoginUrl();
};

queryClient.getQueryCache().subscribe(event => {
  if (event.type === "updated" && event.action.type === "error") {
    const error = event.query.state.error;
    redirectToLoginIfUnauthorized(error);
    console.error("[API Query Error]", error);
  }
});

queryClient.getMutationCache().subscribe(event => {
  if (event.type === "updated" && event.action.type === "error") {
    const error = event.mutation.state.error;
    redirectToLoginIfUnauthorized(error);
    console.error("[API Mutation Error]", error);
  }
});

const trpcClient = trpc.createClient({
  links: [
    httpBatchLink({
      url: trpcUrl,
      transformer: superjson,
      fetch(input, init) {
        const headers = new Headers(init?.headers);
        if (typeof window !== "undefined") {
          headers.set("x-mazigho-store-host", window.location.host);
          const sessionToken = window.localStorage.getItem("mazigho_session_token");
          if (sessionToken) {
            headers.set("x-mazigho-session", sessionToken);
          }
          const setupStoreId = window.location.pathname === "/gestion-boutique"
            ? getSetupStoreIdFromSearch(window.location.search)
            : null;
          if (setupStoreId) headers.set(setupStoreAccessHeader, String(setupStoreId));
        }
        return globalThis.fetch(input, {
          ...(init ?? {}),
          credentials: "include",
          headers,
        });
      },
    }),
  ],
});

createRoot(document.getElementById("root")!).render(
  <trpc.Provider client={trpcClient} queryClient={queryClient}>
    <QueryClientProvider client={queryClient}>
      <App />
      <Analytics />
    </QueryClientProvider>
  </trpc.Provider>
);
