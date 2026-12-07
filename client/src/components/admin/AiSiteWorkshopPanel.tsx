import React, { useState } from "react";
import { trpc } from "@/lib/trpc";
import { SAMPLE_BRIEFS, PROJECT_TYPES, type AiSiteBrief, type AiSiteTree, type GenerationAuditReport } from "@shared/aiSiteWorkshop";
import { Sparkles, Layers, FileCheck, AlertTriangle, ArrowRight, RefreshCw, CheckCircle2 } from "lucide-react";

interface AiSiteWorkshopPanelProps {
  onOpenDraftInCanvas: (html: string, css: string, pageTitle: string) => void;
}

export function escapeWorkshopHtml(value: string): string {
  return value.replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character] ?? character);
}

export function safeWorkshopHref(value?: string): string {
  const candidate = value?.trim() || "#";
  return (candidate.startsWith("/") && !candidate.startsWith("//")) || candidate.startsWith("#") || /^https:\/\//i.test(candidate) || /^mailto:/i.test(candidate)
    ? candidate
    : "#";
}

export function AiSiteWorkshopPanel({ onOpenDraftInCanvas }: AiSiteWorkshopPanelProps) {
  const [selectedPreset, setSelectedPreset] = useState<keyof typeof SAMPLE_BRIEFS>("yacithe");
  const [clientName, setClientName] = useState(SAMPLE_BRIEFS.yacithe.clientName);
  const [projectType, setProjectType] = useState<AiSiteBrief["projectType"]>(SAMPLE_BRIEFS.yacithe.projectType);
  const [tagline, setTagline] = useState(SAMPLE_BRIEFS.yacithe.taglineOrSignature || "");
  const [tone, setTone] = useState(SAMPLE_BRIEFS.yacithe.toneAndStyle || "");
  const [customNotes, setCustomNotes] = useState(SAMPLE_BRIEFS.yacithe.customNotes || "");

  const [generatedResult, setGeneratedResult] = useState<{ tree: AiSiteTree; report: GenerationAuditReport } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const generateMutation = trpc.admin.studio.aiSiteWorkshop.generateTree.useMutation({
    onSuccess: (data: { tree: AiSiteTree; report: GenerationAuditReport }) => {
      setGeneratedResult(data);
      setErrorMsg(null);
    },
    onError: (err: { message?: string }) => {
      setErrorMsg(err.message || "Erreur lors de la génération par l'atelier IA.");
    },
  });

  const handlePresetSelect = (key: keyof typeof SAMPLE_BRIEFS) => {
    setSelectedPreset(key);
    const preset = SAMPLE_BRIEFS[key];
    setClientName(preset.clientName);
    setProjectType(preset.projectType);
    setTagline(preset.taglineOrSignature || "");
    setTone(preset.toneAndStyle || "");
    setCustomNotes(preset.customNotes || "");
  };

  const handleGenerate = () => {
    setErrorMsg(null);
    generateMutation.mutate({
      clientName,
      projectType,
      taglineOrSignature: tagline.trim() || undefined,
      toneAndStyle: tone.trim() || undefined,
      customNotes: customNotes.trim() || undefined,
    });
  };

  const handleOpenInCanvas = () => {
    if (!generatedResult) return;
    const homePage = generatedResult.tree.pages[0];
    const sectionsHtml = homePage.blocks
      .map(
        (b: { heading: string; contentSummary: string; callToActionLabel?: string; callToActionHref?: string }) => `
      <section style="padding: 4rem 2rem; border-bottom: 1px solid rgba(0,0,0,0.06);">
        <div style="max-width: 1000px; margin: 0 auto; text-align: center;">
        <h2 style="font-size: 2.25rem; font-weight: 700; margin-bottom: 1rem; color: #123F2E;">${escapeWorkshopHtml(b.heading)}</h2>
          <p style="font-size: 1.125rem; line-height: 1.6; color: #5B4638; max-width: 700px; margin: 0 auto 1.5rem auto;">${escapeWorkshopHtml(b.contentSummary)}</p>
          ${b.callToActionLabel ? `<a href="${escapeWorkshopHtml(safeWorkshopHref(b.callToActionHref))}" style="display: inline-block; background: #123F2E; color: #F4EFE5; padding: 0.75rem 1.75rem; border-radius: 8px; font-weight: 600; text-decoration: none;">${escapeWorkshopHtml(b.callToActionLabel)}</a>` : ''}
        </div>
      </section>
    `
      )
      .join("\n");

    const fullHtml = `
      <div class="ai-workshop-root" style="font-family: 'Inter', sans-serif; background: #F4EFE5; color: #123F2E; margin: 0; padding: 0;">
        <header style="background: #123F2E; color: #F4EFE5; padding: 2rem; text-align: center;">
          <h1 style="font-size: 2.5rem; margin-bottom: 0.5rem;">${escapeWorkshopHtml(generatedResult.tree.projectName)}</h1>
          <p style="font-size: 1.1rem; opacity: 0.9;">${escapeWorkshopHtml(generatedResult.tree.signature || '')}</p>
        </header>
        <main>
          ${sectionsHtml}
        </main>
        <footer style="background: #5B4638; color: #F4EFE5; padding: 2rem; text-align: center; font-size: 0.9rem;">
          <p>Généré par MAZIGHO Studio — Brouillon privé non publié</p>
        </footer>
      </div>
    `;

    const css = `
      body { background: #F4EFE5; margin: 0; }
      .ai-workshop-root { box-sizing: border-box; }
    `;

    onOpenDraftInCanvas(fullHtml, css, homePage.title);
  };

  return (
    <div className="p-4 space-y-6 text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 max-h-[85vh] overflow-y-auto">
      <div className="flex items-center justify-between border-b pb-3 border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          <h3 className="font-bold text-base">Atelier IA · Génération de Sites</h3>
        </div>
        <span className="text-xs bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 px-2.5 py-1 rounded-full font-semibold">
          MAZIGHO Studio
        </span>
      </div>

      {/* Preset selector */}
      <div className="space-y-2">
        <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Exemples de brief pré-configurés</label>
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => handlePresetSelect("yacithe")}
            className={`p-2.5 text-left rounded-lg border text-xs font-semibold transition ${
              selectedPreset === "yacithe"
                ? "border-emerald-600 bg-emerald-50/70 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
                : "border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
          >
            🌿 YACITHÉ (Boutique)
          </button>
          <button
            type="button"
            onClick={() => handlePresetSelect("artisan")}
            className={`p-2.5 text-left rounded-lg border text-xs font-semibold transition ${
              selectedPreset === "artisan"
                ? "border-emerald-600 bg-emerald-50/70 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
                : "border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
          >
            🏺 Artisan Céramiste
          </button>
          <button
            type="button"
            onClick={() => handlePresetSelect("association")}
            className={`p-2.5 text-left rounded-lg border text-xs font-semibold transition ${
              selectedPreset === "association"
                ? "border-emerald-600 bg-emerald-50/70 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
                : "border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
          >
            🌱 Association
          </button>
        </div>
      </div>

      {/* Brief Form */}
      <div className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50/50 dark:bg-slate-800/30">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">1. Saisie du Brief Client</h4>
        <div className="space-y-2">
          <label className="block text-xs font-semibold">Nom du projet / client</label>
          <input
            type="text"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-2">
            <label className="block text-xs font-semibold">Type de projet</label>
            <select
              value={projectType}
              onChange={(e) => setProjectType(e.target.value as AiSiteBrief["projectType"])}
              className="w-full px-2 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              {PROJECT_TYPES.map((pt: string) => (
                <option key={pt} value={pt}>
                  {pt}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <label className="block text-xs font-semibold">Signature / Slogan</label>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-semibold">Notes / Attentes particulières</label>
          <textarea
            value={customNotes}
            onChange={(e) => setCustomNotes(e.target.value)}
            rows={2}
            className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
        </div>

        <button
          type="button"
          disabled={generateMutation.isPending || !clientName.trim()}
          onClick={handleGenerate}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white rounded-lg font-bold text-xs transition-colors shadow-sm"
        >
          {generateMutation.isPending ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              L'IA analyse le brief et structure le site...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              Générer l'arborescence et le rapport d'audit
            </>
          )}
        </button>
      </div>

      {errorMsg && (
        <div className="p-3 bg-red-50 text-red-800 rounded-lg text-xs font-semibold">
          {errorMsg}
        </div>
      )}

      {/* Generated Result & Audit Report */}
      {generatedResult && (
        <div className="space-y-4 pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-bold text-sm">
            <CheckCircle2 className="w-5 h-5" />
            <span>Arborescence validée par l'IA</span>
          </div>

          {/* Tree preview */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 bg-slate-50 dark:bg-slate-800/50 space-y-2">
            <h5 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
              2. Arborescence proposée ({generatedResult.tree.pages.length} pages)
            </h5>
            <div className="space-y-2">
              {generatedResult.tree.pages.map((p: { id: string; title: string; slug: string; blocks: Array<{ heading: string }> }, idx: number) => (
                <div key={p.id} className="p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {idx + 1}. {p.title} <span className="font-normal text-slate-500">({p.slug})</span>
                    </span>
                    <span className="text-[10px] bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded font-medium text-slate-600 dark:text-slate-300">
                      {p.blocks.length} blocs
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Blocs : {p.blocks.map((b: { heading: string }) => b.heading).join(" · ")}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Audit report */}
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 dark:bg-amber-950/20 p-3 space-y-2 text-amber-950 dark:text-amber-200 text-xs">
            <div className="flex items-center gap-2 font-bold">
              <FileCheck className="w-4 h-4 text-amber-700 dark:text-amber-400" />
              <span>3. Rapport d'audit de génération</span>
            </div>
            <p className="text-[11px] leading-5">{generatedResult.report.generatedContentSummary}</p>
            <div className="space-y-1 text-[11px] pt-1 border-t border-amber-200/60">
              <p><strong>Éléments fictifs :</strong> {generatedResult.report.fictionalOrConfirmationElements.join("; ")}</p>
              <p><strong>Images manquantes :</strong> {generatedResult.report.missingOrPlaceholderImages.join("; ")}</p>
              <p><strong>Points de validation humaine :</strong> {generatedResult.report.humanValidationPoints.join("; ")}</p>
            </div>
          </div>

          {/* Action button */}
          <button
            type="button"
            onClick={handleOpenInCanvas}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-slate-950 hover:bg-slate-800 text-white rounded-xl font-bold text-xs transition-colors shadow-md"
          >
            <span>Ouvrir le brouillon dans le constructeur</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
