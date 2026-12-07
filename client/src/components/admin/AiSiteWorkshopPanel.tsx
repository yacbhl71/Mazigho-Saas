import React, { useState } from "react";
import { trpc } from "@/lib/trpc";
import { SAMPLE_BRIEFS, PROJECT_TYPES, type AiSiteBrief, type AiSiteTree, type GenerationAuditReport } from "@shared/aiSiteWorkshop";
import { Sparkles, FileCheck, ArrowRight, RefreshCw, CheckCircle2, Eye, Edit3, ShieldAlert, Check } from "lucide-react";

interface AiSiteWorkshopPanelProps {
  onOpenDraftInCanvas: (html: string, css: string, pageTitle: string) => void;
}

export function AiSiteWorkshopPanel({ onOpenDraftInCanvas }: AiSiteWorkshopPanelProps) {
  const [selectedPreset, setSelectedPreset] = useState<keyof typeof SAMPLE_BRIEFS>("yacithe");
  const [clientName, setClientName] = useState(SAMPLE_BRIEFS.yacithe.clientName);
  const [projectType, setProjectType] = useState<AiSiteBrief["projectType"]>(SAMPLE_BRIEFS.yacithe.projectType);
  const [activityDescription, setActivityDescription] = useState(SAMPLE_BRIEFS.yacithe.activityDescription || "");
  const [tagline, setTagline] = useState(SAMPLE_BRIEFS.yacithe.taglineOrSignature || "");
  const [targetAudience, setTargetAudience] = useState(SAMPLE_BRIEFS.yacithe.targetAudience || "");
  const [tone, setTone] = useState(SAMPLE_BRIEFS.yacithe.toneAndStyle || "");
  const [primaryColorHex, setPrimaryColorHex] = useState(SAMPLE_BRIEFS.yacithe.primaryColorHex || "#123F2E");
  const [customNotes, setCustomNotes] = useState(SAMPLE_BRIEFS.yacithe.customNotes || "");

  const [generatedResult, setGeneratedResult] = useState<{ tree: AiSiteTree; report: GenerationAuditReport } | null>(null);
  const [editableTree, setEditableTree] = useState<AiSiteTree | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [operatorValidated, setOperatorValidated] = useState(false);

  const generateMutation = trpc.admin.studio.aiSiteWorkshop.generateTree.useMutation({
    onSuccess: (data: { tree: AiSiteTree; report: GenerationAuditReport }) => {
      setGeneratedResult(data);
      setEditableTree(JSON.parse(JSON.stringify(data.tree))); // Deep clone for editing
      setOperatorValidated(false);
      setErrorMsg(null);
    },
    onError: (err: { message?: string }) => {
      setErrorMsg(err.message || "Erreur lors de la génération par l'atelier IA. Vérifiez la connexion ou réessayez.");
    },
  });

  const handlePresetSelect = (key: keyof typeof SAMPLE_BRIEFS) => {
    setSelectedPreset(key);
    const preset = SAMPLE_BRIEFS[key];
    setClientName(preset.clientName);
    setProjectType(preset.projectType);
    setActivityDescription(preset.activityDescription || "");
    setTagline(preset.taglineOrSignature || "");
    setTargetAudience(preset.targetAudience || "");
    setTone(preset.toneAndStyle || "");
    setPrimaryColorHex(preset.primaryColorHex || "#123F2E");
    setCustomNotes(preset.customNotes || "");
  };

  const handleGenerate = () => {
    setErrorMsg(null);
    generateMutation.mutate({
      clientName,
      projectType,
      activityDescription: activityDescription.trim() || undefined,
      taglineOrSignature: tagline.trim() || undefined,
      targetAudience: targetAudience.trim() || undefined,
      toneAndStyle: tone.trim() || undefined,
      primaryColorHex: primaryColorHex.trim() || undefined,
      customNotes: customNotes.trim() || undefined,
    });
  };

  const handleBlockHeadingChange = (pageIdx: number, blockIdx: number, newHeading: string) => {
    if (!editableTree) return;
    const updated = { ...editableTree };
    updated.pages[pageIdx].blocks[blockIdx].heading = newHeading;
    setEditableTree(updated);
  };

  const handleBlockSummaryChange = (pageIdx: number, blockIdx: number, newSummary: string) => {
    if (!editableTree) return;
    const updated = { ...editableTree };
    updated.pages[pageIdx].blocks[blockIdx].contentSummary = newSummary;
    setEditableTree(updated);
  };

  const handleToggleBlockValidation = (pageIdx: number, blockIdx: number) => {
    if (!editableTree) return;
    const updated = { ...editableTree };
    const current = updated.pages[pageIdx].blocks[blockIdx].validated;
    updated.pages[pageIdx].blocks[blockIdx].validated = !current;
    setEditableTree(updated);
  };

  const handleOpenInCanvas = () => {
    if (!editableTree || !operatorValidated) return;
    const homePage = editableTree.pages[0];
    const sectionsHtml = homePage.blocks
      .map(
        (b) => `
      <section style="padding: 4rem 2rem; border-bottom: 1px solid rgba(0,0,0,0.06); background: #ffffff;">
        <div style="max-width: 1000px; margin: 0 auto; text-align: center;">
          ${b.imagePlaceholder ? `<div style="margin-bottom: 1.5rem; padding: 1rem; background: #F4EFE5; border-radius: 8px; font-size: 0.85rem; color: #5B4638; border: 1px dashed #B9653E;">[Placeholder image : ${b.imagePlaceholder}]</div>` : ''}
          <h2 style="font-size: 2.25rem; font-weight: 700; margin-bottom: 1rem; color: ${editableTree.paletteHint.primary};">${b.heading}</h2>
          <p style="font-size: 1.125rem; line-height: 1.6; color: #5B4638; max-width: 700px; margin: 0 auto 1.5rem auto;">${b.contentSummary}</p>
          ${b.callToActionLabel ? `<a href="${b.callToActionHref || '#'}" style="display: inline-block; background: ${editableTree.paletteHint.primary}; color: #F4EFE5; padding: 0.75rem 1.75rem; border-radius: 8px; font-weight: 600; text-decoration: none;">${b.callToActionLabel}</a>` : ''}
        </div>
      </section>
    `
      )
      .join("\n");

    const fullHtml = `
      <div class="ai-workshop-root" style="font-family: 'Inter', sans-serif; background: ${editableTree.paletteHint.background}; color: ${editableTree.paletteHint.primary}; margin: 0; padding: 0;">
        <header style="background: ${editableTree.paletteHint.primary}; color: ${editableTree.paletteHint.background}; padding: 2.5rem 2rem; text-align: center;">
          <h1 style="font-size: 2.5rem; margin-bottom: 0.5rem; font-weight: 800;">${editableTree.projectName}</h1>
          <p style="font-size: 1.1rem; opacity: 0.9;">${editableTree.signature || ''}</p>
        </header>
        <main>
          ${sectionsHtml}
        </main>
        <footer style="background: #222222; color: #F4EFE5; padding: 2rem; text-align: center; font-size: 0.9rem;">
          <p>Généré par MAZIGHO Studio (Atelier IA) — Brouillon privé validé par l'opérateur</p>
        </footer>
      </div>
    `;

    const css = `
      body { background: ${editableTree.paletteHint.background}; margin: 0; }
      .ai-workshop-root { box-sizing: border-box; }
    `;

    onOpenDraftInCanvas(fullHtml, css, homePage.title);
  };

  return (
    <div className="p-4 space-y-6 text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 max-h-[88vh] overflow-y-auto">
      <div className="flex items-center justify-between border-b pb-3 border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          <h3 className="font-bold text-base">Atelier IA · Assistant de Préparation</h3>
        </div>
        <span className="text-xs bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 px-2.5 py-1 rounded-full font-semibold">
          MAZIGHO Studio
        </span>
      </div>

      {/* Preset selector */}
      <div className="space-y-2">
        <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Modèles de brief professionnels</label>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
          <button
            type="button"
            onClick={() => handlePresetSelect("yacithe")}
            className={`p-2 text-left rounded-lg border text-xs font-semibold transition ${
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
            className={`p-2 text-left rounded-lg border text-xs font-semibold transition ${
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
            className={`p-2 text-left rounded-lg border text-xs font-semibold transition ${
              selectedPreset === "association"
                ? "border-emerald-600 bg-emerald-50/70 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
                : "border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
          >
            🌱 Association
          </button>
          <button
            type="button"
            onClick={() => handlePresetSelect("restaurant")}
            className={`p-2 text-left rounded-lg border text-xs font-semibold transition ${
              selectedPreset === "restaurant"
                ? "border-emerald-600 bg-emerald-50/70 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
                : "border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
          >
            🍽️ Restaurant
          </button>
          <button
            type="button"
            onClick={() => handlePresetSelect("service_professionnel")}
            className={`p-2 text-left rounded-lg border text-xs font-semibold transition ${
              selectedPreset === "service_professionnel"
                ? "border-emerald-600 bg-emerald-50/70 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
                : "border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
          >
            💼 Service Pro
          </button>
        </div>
      </div>

      {/* Brief Form */}
      <div className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50/50 dark:bg-slate-800/30">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">1. Saisie du Brief Structuré</h4>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="block text-xs font-semibold">Nom du projet / client</label>
            <input
              type="text"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-xs font-semibold">Type de projet</label>
            <select
              value={projectType}
              onChange={(e) => setProjectType(e.target.value as AiSiteBrief["projectType"])}
              className="w-full px-2 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              {PROJECT_TYPES.map((pt) => (
                <option key={pt} value={pt}>
                  {pt.replace("_", " ")}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="block text-xs font-semibold">Description de l'activité</label>
            <input
              type="text"
              value={activityDescription}
              onChange={(e) => setActivityDescription(e.target.value)}
              placeholder="Ex. Produits d'exception et rituels..."
              className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-xs font-semibold">Signature / Slogan</label>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="space-y-1">
            <label className="block text-xs font-semibold">Clientèle cible</label>
            <input
              type="text"
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-xs font-semibold">Ton et style</label>
            <input
              type="text"
              value={tone}
              onChange={(e) => setTone(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-xs font-semibold">Couleur principale (HEX)</label>
            <div className="flex gap-2">
              <input
                type="color"
                value={primaryColorHex}
                onChange={(e) => setPrimaryColorHex(e.target.value)}
                className="w-9 h-8 rounded border border-slate-300 cursor-pointer p-0.5 bg-white"
              />
              <input
                type="text"
                value={primaryColorHex}
                onChange={(e) => setPrimaryColorHex(e.target.value)}
                className="flex-1 px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
              />
            </div>
          </div>
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-semibold">Attentes ou notes complémentaires</label>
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
          className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white rounded-lg font-bold text-xs transition-colors shadow-sm"
        >
          {generateMutation.isPending ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              L'IA analyse le brief et structure le site...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              Générer la proposition complète et le rapport d'audit
            </>
          )}
        </button>
      </div>

      {errorMsg && (
        <div className="p-3 bg-red-50 text-red-800 rounded-lg text-xs font-semibold flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0 text-red-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Generated Result & Editable Tree */}
      {editableTree && generatedResult && (
        <div className="space-y-5 pt-3 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-bold text-sm">
              <CheckCircle2 className="w-5 h-5" />
              <span>Proposition de Structure & Blocs Validés</span>
            </div>
            <button
              type="button"
              onClick={() => setShowPreviewModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-lg text-xs font-semibold transition"
            >
              <Eye className="w-3.5 h-3.5" />
              Aperçu global
            </button>
          </div>

          {/* Editable Pages & Blocks */}
          <div className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-800 p-3 bg-slate-50 dark:bg-slate-800/50">
            <div className="flex items-center justify-between">
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                2. Édition et validation des pages ({editableTree.pages.length})
              </h5>
              <span className="text-[11px] text-slate-500">Modifiable avant importation</span>
            </div>

            <div className="space-y-3">
              {editableTree.pages.map((p, pageIdx) => (
                <div key={p.id} className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
                  <div className="flex items-center justify-between border-b pb-2 border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                        Page {pageIdx + 1} : {p.title}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">({p.slug})</span>
                    </div>
                    <span className="text-[10px] bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded font-medium text-slate-600 dark:text-slate-300">
                      {p.blocks.length} blocs
                    </span>
                  </div>

                  <div className="space-y-2 pt-1">
                    {p.blocks.map((b, blockIdx) => (
                      <div key={b.id} className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase tracking-wide text-violet-700 dark:text-violet-300">
                            Bloc type : {b.type}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleToggleBlockValidation(pageIdx, blockIdx)}
                            className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold transition ${
                              b.validated
                                ? "bg-emerald-600 text-white"
                                : "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200"
                            }`}
                          >
                            <Check className="w-3 h-3" />
                            {b.validated ? "Validé par l'opérateur" : "En attente de validation"}
                          </button>
                        </div>

                        <div className="space-y-1">
                          <label className="block text-[10px] font-semibold text-slate-500">Titre du bloc (Heading)</label>
                          <input
                            type="text"
                            value={b.heading}
                            onChange={(e) => handleBlockHeadingChange(pageIdx, blockIdx, e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="block text-[10px] font-semibold text-slate-500">Texte / Résumé de contenu</label>
                          <textarea
                            value={b.contentSummary}
                            onChange={(e) => handleBlockSummaryChange(pageIdx, blockIdx, e.target.value)}
                            rows={2}
                            className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>

                        {b.imagePlaceholder && (
                          <div className="text-[11px] text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 p-2 rounded border border-amber-200 dark:border-amber-900 flex items-center gap-2">
                            <span className="font-bold">📷 Emplacement image :</span>
                            <span className="italic">{b.imagePlaceholder}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Audit report */}
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 dark:bg-amber-950/20 p-3 space-y-2 text-amber-950 dark:text-amber-200 text-xs">
            <div className="flex items-center gap-2 font-bold">
              <FileCheck className="w-4 h-4 text-amber-700 dark:text-amber-400" />
              <span>3. Rapport de Contrôle & Audit de l'Atelier IA</span>
            </div>
            <p className="text-[11px] leading-5">{generatedResult.report.generatedContentSummary}</p>
            <div className="space-y-1.5 text-[11px] pt-1 border-t border-amber-200/60">
              <p><strong>Responsive :</strong> {generatedResult.report.responsiveCheck}</p>
              <p><strong>Contraste :</strong> {generatedResult.report.contrastCheck}</p>
              <p><strong>Accessibilité :</strong> {generatedResult.report.accessibilityHints.join(" · ")}</p>
              <p><strong>Éléments conceptuels / non contractuels :</strong> {generatedResult.report.fictionalOrConfirmationElements.join("; ")}</p>
              <p><strong>Points de validation humaine :</strong> {generatedResult.report.humanValidationPoints.join("; ")}</p>
            </div>
          </div>

          {/* Operator sign-off & Import button */}
          <div className="space-y-3 pt-2">
            <label className="flex items-center gap-2.5 p-3 bg-slate-100 dark:bg-slate-800/80 rounded-xl cursor-pointer border border-slate-200 dark:border-slate-700">
              <input
                type="checkbox"
                checked={operatorValidated}
                onChange={(e) => setOperatorValidated(e.target.checked)}
                className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500"
              />
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Je certifie avoir vérifié l'arborescence, les textes et les emplacements d'images. J'autorise l'importation de ce brouillon privé dans le constructeur (aucune publication automatique).
              </span>
            </label>

            <button
              type="button"
              disabled={!operatorValidated}
              onClick={handleOpenInCanvas}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-slate-950 hover:bg-slate-800 disabled:opacity-40 text-white rounded-xl font-bold text-xs transition-colors shadow-md"
            >
              <span>Importer le brouillon validé dans le constructeur</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {showPreviewModal && editableTree && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3 border-slate-100 dark:border-slate-800">
              <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">
                Aperçu de la structure · {editableTree.projectName}
              </h3>
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="px-3 py-1 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs font-bold"
              >
                Fermer
              </button>
            </div>

            <div className="space-y-4">
              <div className="p-4 rounded-xl" style={{ background: editableTree.paletteHint.background, color: editableTree.paletteHint.primary }}>
                <h1 className="text-xl font-bold">{editableTree.projectName}</h1>
                <p className="text-sm opacity-90">{editableTree.signature}</p>
              </div>

              {editableTree.pages.map((p) => (
                <div key={p.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
                  <h4 className="font-bold text-sm text-emerald-700 dark:text-emerald-400">Page : {p.title} ({p.slug})</h4>
                  <div className="space-y-2">
                    {p.blocks.map((b) => (
                      <div key={b.id} className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700 space-y-1">
                        <p className="text-xs font-bold text-slate-900 dark:text-slate-100">{b.heading}</p>
                        <p className="text-xs text-slate-600 dark:text-slate-300">{b.contentSummary}</p>
                        {b.imagePlaceholder && (
                          <p className="text-[11px] text-amber-700 dark:text-amber-300 italic">🖼️ {b.imagePlaceholder}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="px-4 py-2 bg-emerald-700 text-white rounded-lg text-xs font-bold"
              >
                Retour à l'atelier
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
