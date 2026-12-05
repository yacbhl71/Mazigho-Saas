import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { trpc } from "@/lib/trpc";
import {
  SCREENSHOT_BUILDER_MAX_IMAGES,
  SCREENSHOT_BUILDER_MAX_IMAGE_BYTES,
  SCREENSHOT_BUILDER_MAX_TOTAL_BYTES,
  type GeneratedScreenshotDraft,
  type ScreenshotOutputFormat,
  type ScreenshotRole,
  type ScreenshotStoreBlueprint,
} from "@shared/screenshotStoreDraft";
import { AlertCircle, CheckCircle2, ImagePlus, Layers3, Sparkles, Trash2 } from "lucide-react";

type QueuedScreenshot = {
  id: string;
  file: File;
  fileName: string;
  sizeBytes: number;
  previewUrl: string;
  role: ScreenshotRole;
};

export interface OpenScreenshotDraftPayload {
  format: ScreenshotOutputFormat;
  placement: "replace" | "append";
  html: string;
  css: string;
  fullDocumentHtml: string;
  fontUrls: string[];
}

interface ScreenshotToStorePanelProps {
  selectedStoreId: number | null;
  editorReady: boolean;
  onOpenDraft: (payload: OpenScreenshotDraftPayload) => void;
  onOpenCommerceTab: () => void;
  onOpenCodeEditorTab: () => void;
}

const ALLOWED_MIME_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
const MAX_DIMENSION_PX = 1600;

const ROLE_LABELS: Record<ScreenshotRole, string> = {
  homepage: "Page d’accueil",
  catalog: "Grille catalogue",
  product: "Fiche / carte produit",
  mobile: "Vue mobile",
  detail: "Section / détail",
};

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Impossible de lire l’image sélectionnée."));
    reader.readAsDataURL(file);
  });
}

function friendlyGenerationError(message: string, hasDraft: boolean): string {
  if (/quota|satur|resource_exhausted|rate limit/i.test(message)) {
    return `Quota IA temporairement saturé. ${hasDraft ? "Votre dernier brouillon reste conservé dans GrapesJS ; aucune donnée n’a été perdue. " : "Aucun brouillon n’a été remplacé. "}Réessayez plus tard, sans cliquer plusieurs fois.`;
  }
  return message;
}

async function prepareOptimizedScreenshotDataUrl(file: File): Promise<string> {
  const originalDataUrl = await readFileAsDataUrl(file);
  if (typeof window === "undefined" || typeof document === "undefined") {
    return originalDataUrl;
  }

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Chargement image impossible"));
      el.src = originalDataUrl;
    });

    const maxSide = Math.max(img.naturalWidth || 0, img.naturalHeight || 0);
    if (maxSide <= MAX_DIMENSION_PX && file.size <= SCREENSHOT_BUILDER_MAX_IMAGE_BYTES) {
      return originalDataUrl;
    }

    const scale = maxSide > MAX_DIMENSION_PX ? MAX_DIMENSION_PX / maxSide : 1;
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return originalDataUrl;
    ctx.drawImage(img, 0, 0, width, height);

    const targetMime =
      file.type === "image/png" || file.type === "image/webp" ? file.type : "image/jpeg";
    const resized = canvas.toDataURL(targetMime, 0.86);
    return resized.length < originalDataUrl.length ? resized : originalDataUrl;
  } catch {
    return originalDataUrl;
  }
}

export function ScreenshotToStorePanel({
  selectedStoreId,
  editorReady,
  onOpenDraft,
  onOpenCommerceTab,
  onOpenCodeEditorTab,
}: ScreenshotToStorePanelProps) {
  const [items, setItems] = useState<QueuedScreenshot[]>([]);
  const [outputFormat, setOutputFormat] = useState<ScreenshotOutputFormat>("fragment");
  const [placement, setPlacement] = useState<"replace" | "append">("replace");
  const [brandHint, setBrandHint] = useState("");
  const [maxVisuals, setMaxVisuals] = useState<4 | 8>(4);
  const [localError, setLocalError] = useState("");
  const [lastResult, setLastResult] = useState<{
    analysis: ScreenshotStoreBlueprint;
    draft: GeneratedScreenshotDraft;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewUrlsRef = useRef<Set<string>>(new Set());

  const quotaQuery = trpc.admin.studio.getScreenshotBuilderQuota.useQuery(undefined, {
    refetchOnWindowFocus: false,
  });

  const generateMutation = trpc.admin.studio.generateVisualDraftFromScreenshots.useMutation({
    onSuccess: result => {
      setLocalError("");
      setLastResult({
        analysis: result.analysis,
        draft: result.draft,
      });
      onOpenDraft({
        format: result.draft.format,
        placement,
        html: result.draft.html,
        css: result.draft.css,
        fullDocumentHtml: result.draft.fullDocumentHtml,
        fontUrls: result.draft.fontUrls,
      });
      void quotaQuery.refetch();
    },
    onError: error => {
      setLocalError(
        friendlyGenerationError(error.message || "La génération depuis captures n’a pas abouti.", Boolean(lastResult))
      );
    },
  });

  const generateVisualsMutation = trpc.admin.studio.generateScreenshotDraftVisuals.useMutation({
    onSuccess: result => {
      setLocalError("");
      setLastResult(previous => (previous ? { ...previous, draft: result.draft } : previous));
      onOpenDraft({
        format: result.draft.format,
        placement,
        html: result.draft.html,
        css: result.draft.css,
        fullDocumentHtml: result.draft.fullDocumentHtml,
        fontUrls: result.draft.fontUrls,
      });
      if (result.failedRoles.length > 0) {
        setLocalError(
          `Visuels générés partiellement. Placeholder conservé pour : ${result.failedRoles.join(", ")}.`
        );
      }
    },
    onError: error => {
      setLocalError(
        friendlyGenerationError(error.message || "La génération des visuels fictifs n’a pas abouti.", Boolean(lastResult))
      );
    },
  });

  useEffect(() => {
    return () => {
      Array.from(previewUrlsRef.current).forEach(url => {
        URL.revokeObjectURL(url);
      });
      previewUrlsRef.current.clear();
    };
  }, []);

  const totalBytes = items.reduce((acc, item) => acc + item.sizeBytes, 0);

  const handleSelectFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (selectedFiles.length === 0) return;

    setLocalError("");
    const nextItems: QueuedScreenshot[] = [...items];
    let runningBytes = totalBytes;

    for (const file of selectedFiles) {
      if (nextItems.length >= SCREENSHOT_BUILDER_MAX_IMAGES) {
        setLocalError(`Maximum ${SCREENSHOT_BUILDER_MAX_IMAGES} captures par génération.`);
        break;
      }
      if (!ALLOWED_MIME_TYPES.has(file.type)) {
        setLocalError(`Format non accepté (${file.name}) : utilisez uniquement PNG, JPEG ou WebP.`);
        continue;
      }
      if (file.size > SCREENSHOT_BUILDER_MAX_IMAGE_BYTES) {
        setLocalError(`Image trop lourde (${file.name}) : maximum 3 Mo par capture.`);
        continue;
      }
      if (runningBytes + file.size > SCREENSHOT_BUILDER_MAX_TOTAL_BYTES) {
        setLocalError("Le poids total des captures dépasse 10 Mo.");
        break;
      }

      const previewUrl = URL.createObjectURL(file);
      previewUrlsRef.current.add(previewUrl);
      const defaultRole: ScreenshotRole =
        nextItems.length === 0
          ? "homepage"
          : nextItems.length === 1
            ? "catalog"
            : nextItems.length === 2
              ? "product"
              : "mobile";
      nextItems.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        fileName: file.name,
        sizeBytes: file.size,
        previewUrl,
        role: defaultRole,
      });
      runningBytes += file.size;
    }

    setItems(nextItems);
  };

  const removeScreenshot = (id: string) => {
    setItems(previous => {
      const target = previous.find(item => item.id === id);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
        previewUrlsRef.current.delete(target.previewUrl);
      }
      return previous.filter(item => item.id !== id);
    });
  };

  const clearScreenshots = () => {
    for (const item of items) {
      URL.revokeObjectURL(item.previewUrl);
      previewUrlsRef.current.delete(item.previewUrl);
    }
    setItems([]);
    setLocalError("");
  };

  const updateScreenshotRole = (id: string, role: ScreenshotRole) => {
    setItems(previous => previous.map(item => (item.id === id ? { ...item, role } : item)));
  };

  const handleGenerate = async () => {
    if (items.length === 0 || !editorReady || generateMutation.isPending) return;
    setLocalError("");
    try {
      const encoded = await Promise.all(
        items.map(async item => ({
          role: item.role,
          dataUrl: await prepareOptimizedScreenshotDataUrl(item.file),
        }))
      );
      generateMutation.mutate({
        storeId: selectedStoreId,
        outputFormat,
        brandHint: brandHint.trim() || undefined,
        screenshots: encoded,
      });
    } catch (error) {
      setLocalError(
        error instanceof Error
          ? error.message
          : "Impossible de préparer les captures pour l’envoi."
      );
    }
  };

  const reopenInFormat = (targetFormat: ScreenshotOutputFormat) => {
    if (!lastResult) return;
    onOpenDraft({
      format: targetFormat,
      placement,
      html: lastResult.draft.html,
      css: lastResult.draft.css,
      fullDocumentHtml: lastResult.draft.fullDocumentHtml,
      fontUrls: lastResult.draft.fontUrls,
    });
    if (targetFormat === "document") {
      onOpenCodeEditorTab();
    }
  };

  const handleGenerateVisuals = () => {
    if (!lastResult || generateVisualsMutation.isPending) return;
    setLocalError("");
    generateVisualsMutation.mutate({
      storeId: selectedStoreId,
      outputFormat: lastResult.draft.format,
      blueprint: lastResult.analysis,
      maxVisuals,
    });
  };

  const quota = quotaQuery.data;
  const serviceReady = Boolean(quota?.ready);

  return (
    <div className="mt-4 max-h-[560px] space-y-3 overflow-y-auto pr-1" data-testid="screenshot-to-store-panel">
      <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-bold text-indigo-950">Créer une boutique depuis des captures</p>
          <span
            className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
              serviceReady
                ? "bg-emerald-100 text-emerald-900"
                : "bg-amber-100 text-amber-950"
            }`}
          >
            {quotaQuery.isLoading ? "Vérification…" : serviceReady ? "Service prêt" : "Non activé"}
          </span>
        </div>
        <p className="mt-1 text-[11px] leading-5 text-indigo-900/90">
          Téléversez 1 à 4 captures (PNG, JPEG, WebP). Le serveur MAZIGHO analyse la mise en page
          en mémoire temporaire, génère un brouillon HTML/CSS responsive à données 100 % fictives,
          puis l’ouvre dans GrapesJS sans sauvegarde, publication ni liaison e-commerce automatique.
        </p>
        {quota && (
          <div className="mt-2 grid grid-cols-2 gap-1.5 text-[10px] font-semibold">
            <span className="rounded-md border border-indigo-200 bg-white px-2 py-1 text-indigo-900">
              Jour : {quota.dailyUsed}/{quota.dailyLimit}
            </span>
            <span className="rounded-md border border-indigo-200 bg-white px-2 py-1 text-indigo-900">
              Mois : {quota.monthlyUsed}/{quota.monthlyLimit}
            </span>
          </div>
        )}
        {quota && !quota.ready && quota.unavailableReason && (
          <p
            role="note"
            className="mt-2 flex items-start gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-2 text-[11px] leading-4 text-amber-950"
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
            <span>{quota.unavailableReason}</span>
          </p>
        )}
      </div>

      <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-900">
            1. Captures d’écran ({items.length}/{SCREENSHOT_BUILDER_MAX_IMAGES})
          </span>
          {items.length > 0 && (
            <button
              type="button"
              onClick={clearScreenshots}
              className="text-[11px] font-semibold text-rose-700 hover:underline"
            >
              Tout effacer
            </button>
          )}
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          multiple
          className="hidden"
          onChange={handleSelectFiles}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={items.length >= SCREENSHOT_BUILDER_MAX_IMAGES || generateMutation.isPending}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-indigo-300 bg-indigo-50/50 px-3 py-3 text-xs font-bold text-indigo-900 hover:bg-indigo-100/70 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ImagePlus className="h-4 w-4" />
          Ajouter des captures (PNG, JPEG, WebP · max 3 Mo)
        </button>

        {items.length > 0 && (
          <div className="space-y-2 pt-1">
            {items.map((item, idx) => (
              <div
                key={item.id}
                className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2"
              >
                <img
                  src={item.previewUrl}
                  alt={`Capture ${idx + 1}`}
                  className="h-12 w-16 shrink-0 rounded border border-slate-200 object-cover"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="truncate text-[11px] font-bold text-slate-900">{item.fileName}</p>
                  <select
                    value={item.role}
                    onChange={event =>
                      updateScreenshotRole(item.id, event.target.value as ScreenshotRole)
                    }
                    aria-label={`Rôle de la capture ${idx + 1}`}
                    className="w-full rounded border border-slate-300 bg-white px-1.5 py-1 text-[10px] font-semibold text-slate-700"
                  >
                    {(Object.keys(ROLE_LABELS) as ScreenshotRole[]).map(role => (
                      <option key={role} value={role}>
                        {ROLE_LABELS[role]}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => removeScreenshot(item.id)}
                  aria-label={`Retirer ${item.fileName}`}
                  className="rounded-md border border-red-200 bg-white p-1.5 text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3">
        <p className="text-xs font-bold text-slate-900">2. Options du brouillon GrapesJS</p>
        <label className="block space-y-1">
          <span className="text-[11px] font-semibold text-slate-700">Format d’ouverture</span>
          <select
            value={outputFormat}
            onChange={event => setOutputFormat(event.target.value as ScreenshotOutputFormat)}
            className="w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs font-semibold text-slate-800"
          >
            <option value="fragment">Fragment HTML éditable (sections + liaison Commerce)</option>
            <option value="document">Document HTML complet (bloc Code personnalisé HTML/CSS)</option>
          </select>
        </label>
        <label className="block space-y-1">
          <span className="text-[11px] font-semibold text-slate-700">Insertion dans le canvas</span>
          <select
            value={placement}
            onChange={event => setPlacement(event.target.value as "replace" | "append")}
            className="w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs font-semibold text-slate-800"
          >
            <option value="replace">Remplacer le canvas courant (non sauvegardé)</option>
            <option value="append">Ajouter à la suite de la page courante</option>
          </select>
        </label>
        <label className="block space-y-1">
          <span className="text-[11px] font-semibold text-slate-700">
            Thématique fictive souhaitée (facultatif)
          </span>
          <input
            value={brandHint}
            onChange={event => setBrandHint(event.target.value)}
            maxLength={80}
            placeholder="Ex. Boutique céramique artisanale (données fictives)"
            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
          />
        </label>
        <button
          type="button"
          onClick={handleGenerate}
          disabled={!serviceReady || !editorReady || items.length === 0 || generateMutation.isPending}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-700 px-3 py-2.5 text-xs font-bold text-white hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Sparkles className="h-4 w-4" />
          {generateMutation.isPending
            ? "Analyse des captures en cours…"
            : "Générer le brouillon HTML/CSS"}
        </button>
      </div>

      {localError && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-800"
        >
          {localError}
        </p>
      )}

      {lastResult && (
        <div
          className="space-y-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3"
          data-testid="screenshot-draft-summary"
        >
          <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-950">
            <CheckCircle2 className="h-4 w-4 text-emerald-700" />
            <span>Brouillon ouvert dans GrapesJS (non enregistré)</span>
          </div>
          <p className="text-[11px] leading-5 text-emerald-900">
            <strong>{lastResult.analysis.fictionalBrandName}</strong> · style{" "}
            <span className="font-semibold">{lastResult.analysis.styleDirection}</span> ·{" "}
            {lastResult.analysis.sections.length} section(s).{" "}
            {lastResult.analysis.layoutSummary}
          </p>
          <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold">
            <span className="rounded bg-white px-2 py-0.5 text-emerald-900">
              {lastResult.draft.detectedCommerce.candidates.length} élément(s) commerce à relier manuellement
            </span>
            <span className="rounded bg-white px-2 py-0.5 text-amber-900">
              0 liaison auto · 0 publication
            </span>
          </div>
          <div className="rounded-lg border border-violet-200 bg-violet-50 px-2.5 py-2 text-[11px] leading-4 text-violet-950">
            <strong>Visuels fictifs optionnels.</strong> Cette action génère des images originales à partir
            du thème analysé, sans réutiliser les captures et sans les connecter au catalogue réel. Jusqu’à
            8 images peuvent être demandées pour une génération ; un quota saturé conserve le brouillon actuel.
          </div>
          <label className="block space-y-1">
            <span className="text-[11px] font-semibold text-violet-950">Nombre maximal de visuels</span>
            <select
              value={maxVisuals}
              onChange={event => setMaxVisuals(Number(event.target.value) as 4 | 8)}
              className="w-full rounded-lg border border-violet-300 bg-white px-2 py-2 text-xs font-semibold text-violet-950"
            >
              <option value={4}>Mode économique · 4 visuels</option>
              <option value={8}>Mode complet · 8 visuels</option>
            </select>
          </label>
          <button
            type="button"
            onClick={handleGenerateVisuals}
            disabled={generateVisualsMutation.isPending}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-violet-300 bg-white px-3 py-2 text-xs font-bold text-violet-900 hover:bg-violet-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {generateVisualsMutation.isPending
              ? "Génération des visuels en cours…"
              : "Générer des visuels fictifs"}
          </button>
          <div className="grid grid-cols-2 gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => reopenInFormat("fragment")}
              className="rounded-lg border border-emerald-300 bg-white px-2 py-1.5 text-[11px] font-bold text-emerald-900 hover:bg-emerald-100"
            >
              Ouvrir en fragment
            </button>
            <button
              type="button"
              onClick={() => reopenInFormat("document")}
              className="rounded-lg border border-fuchsia-300 bg-white px-2 py-1.5 text-[11px] font-bold text-fuchsia-900 hover:bg-fuchsia-100"
            >
              Ouvrir en document HTML
            </button>
          </div>
          <button
            type="button"
            onClick={onOpenCommerceTab}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-800"
          >
            <Layers3 className="h-3.5 w-3.5" />
            Relier au catalogue dans l’onglet Commerce
          </button>
        </div>
      )}
    </div>
  );
}
