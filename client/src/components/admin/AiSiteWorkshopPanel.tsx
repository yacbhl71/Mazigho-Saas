import React, { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { SAMPLE_BRIEFS, PROJECT_TYPES, evaluateAiSiteTreeQuality, type AiSiteBrief, type AiSiteVariantsResponse, type AiSiteTree } from "@shared/aiSiteWorkshop";
import { Sparkles, FileCheck, ArrowRight, RefreshCw, CheckCircle2, Eye, ShieldAlert, Check, Image as ImageIcon, Download, FileText, History, Trash2, Split } from "lucide-react";

interface AiSiteWorkshopPanelProps {
  onOpenDraftInCanvas: (html: string, css: string, pageTitle: string) => void;
}

const BRIEF_HISTORY_STORAGE_KEY = "mazigho_studio_ai_brief_history_v1";

interface BriefHistoryItem {
  id: string;
  timestamp: number;
  brief: AiSiteBrief;
  projectName: string;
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

  const [variantsResult, setVariantsResult] = useState<AiSiteVariantsResponse | null>(null);
  const [activeVariantTab, setActiveVariantTab] = useState<"variantA" | "variantB">("variantA");
  const [editableTreeA, setEditableTreeA] = useState<AiSiteTree | null>(null);
  const [editableTreeB, setEditableTreeB] = useState<AiSiteTree | null>(null);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [imageLoadingState, setImageLoadingState] = useState<Record<string, boolean>>({});
  const [imageErrorState, setImageErrorState] = useState<Record<string, string>>({});

  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [operatorValidated, setOperatorValidated] = useState(false);
  const [briefHistory, setBriefHistory] = useState<BriefHistoryItem[]>([]);

  // Load history on mount with robust error handling
  useEffect(() => {
    try {
      const saved = localStorage.getItem(BRIEF_HISTORY_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setBriefHistory(parsed);
        }
      }
    } catch (err) {
      console.warn("[AiSiteWorkshopPanel] Failed to load brief history from localStorage:", err);
    }
  }, []);

  const saveBriefToHistory = (brief: AiSiteBrief, projectName: string) => {
    try {
      const newItem: BriefHistoryItem = {
        id: Math.random().toString(36).substring(2, 9),
        timestamp: Date.now(),
        brief,
        projectName,
      };
      const updated = [newItem, ...briefHistory.filter(h => h.brief.clientName !== brief.clientName)].slice(0, 6);
      setBriefHistory(updated);
      localStorage.setItem(BRIEF_HISTORY_STORAGE_KEY, JSON.stringify(updated));
    } catch (err) {
      console.warn("[AiSiteWorkshopPanel] Failed to save brief history:", err);
    }
  };

  const removeHistoryItem = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const updated = briefHistory.filter(h => h.id !== id);
      setBriefHistory(updated);
      localStorage.setItem(BRIEF_HISTORY_STORAGE_KEY, JSON.stringify(updated));
    } catch (err) {
      console.warn("[AiSiteWorkshopPanel] Failed to remove history item:", err);
    }
  };

  const generateMutation = trpc.admin.studio.aiSiteWorkshop.generateTree.useMutation({
    onSuccess: (data: AiSiteVariantsResponse) => {
      setVariantsResult(data);
      setEditableTreeA(JSON.parse(JSON.stringify(data.variantA)));
      setEditableTreeB(JSON.parse(JSON.stringify(data.variantB)));
      setOperatorValidated(false);
      setErrorMsg(null);

      const briefObj: AiSiteBrief = {
        clientName,
        projectType,
        activityDescription: activityDescription.trim() || undefined,
        taglineOrSignature: tagline.trim() || undefined,
        targetAudience: targetAudience.trim() || undefined,
        toneAndStyle: tone.trim() || undefined,
        primaryColorHex: primaryColorHex.trim() || undefined,
        customNotes: customNotes.trim() || undefined,
      };
      saveBriefToHistory(briefObj, clientName);
    },
    onError: (err: { message?: string }) => {
      setErrorMsg(err.message || "Erreur lors de la génération par l'atelier IA.");
    },
  });

  const generateImageMutation = trpc.admin.studio.aiSiteWorkshop.generateBlockImage.useMutation();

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

  const handleReloadHistory = (item: BriefHistoryItem) => {
    setClientName(item.brief.clientName);
    setProjectType(item.brief.projectType);
    setActivityDescription(item.brief.activityDescription || "");
    setTagline(item.brief.taglineOrSignature || "");
    setTargetAudience(item.brief.targetAudience || "");
    setTone(item.brief.toneAndStyle || "");
    setPrimaryColorHex(item.brief.primaryColorHex || "#123F2E");
    setCustomNotes(item.brief.customNotes || "");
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

  const activeEditableTree = activeVariantTab === "variantA" ? editableTreeA : editableTreeB;
  const activeQualityGate = activeEditableTree ? evaluateAiSiteTreeQuality(activeEditableTree) : null;
  const hasStructuralBlockers = Boolean(activeQualityGate?.blockers.some((issue) => issue.code !== "human_validation_required"));

  const setActiveEditableTree = (updater: (prev: AiSiteTree | null) => AiSiteTree | null) => {
    if (activeVariantTab === "variantA") {
      setEditableTreeA(updater);
    } else {
      setEditableTreeB(updater);
    }
  };

  const handleBlockHeadingChange = (pageIdx: number, blockIdx: number, newHeading: string) => {
    setActiveEditableTree((prev) => {
      if (!prev) return null;
      const updated = { ...prev };
      updated.pages[pageIdx].blocks[blockIdx].heading = newHeading;
      return updated;
    });
  };

  const handleBlockSummaryChange = (pageIdx: number, blockIdx: number, newSummary: string) => {
    setActiveEditableTree((prev) => {
      if (!prev) return null;
      const updated = { ...prev };
      updated.pages[pageIdx].blocks[blockIdx].contentSummary = newSummary;
      return updated;
    });
  };

  const handleToggleBlockValidation = (pageIdx: number, blockIdx: number) => {
    setActiveEditableTree((prev) => {
      if (!prev) return null;
      const updated = { ...prev };
      const current = updated.pages[pageIdx].blocks[blockIdx].validated;
      updated.pages[pageIdx].blocks[blockIdx].validated = !current;
      return updated;
    });
  };

  const handleGenerateBlockImage = async (pageIdx: number, blockIdx: number, placeholderText?: string) => {
    const blockKey = `${activeVariantTab}-${pageIdx}-${blockIdx}`;
    setImageLoadingState((prev) => ({ ...prev, [blockKey]: true }));
    setImageErrorState((prev) => ({ ...prev, [blockKey]: "" }));

    const block = activeEditableTree?.pages[pageIdx]?.blocks[blockIdx];
    const prompt = [
      "Créer une illustration éditoriale cohérente avec l’identité visuelle du projet, sans texte, sans logo et sans interface.",
      `Projet : ${clientName}.`,
      `Activité : ${activityDescription || projectType}.`,
      `Bloc : ${block?.heading || "section principale"}.`,
      `Contenu du bloc : ${block?.contentSummary || "présentation de l’offre"}.`,
      placeholderText ? `Intention visuelle : ${placeholderText}.` : "",
      `Direction artistique : ${tone || "premium, chaleureux et éditorial"}.`,
      `Palette dominante : ${primaryColorHex}.`,
      "L’image doit représenter concrètement l’activité et rester adaptée à une page web professionnelle.",
    ].filter(Boolean).join(" ").slice(0, 500);

    try {
      const res = await generateImageMutation.mutateAsync({ prompt });
      if (res?.url) {
        setActiveEditableTree((prev) => {
          if (!prev) return null;
          const updated = { ...prev };
          updated.pages[pageIdx].blocks[blockIdx].imageUrl = res.url;
          updated.pages[pageIdx].blocks[blockIdx].imageGenerated = true;
          return updated;
        });
      }
    } catch (err: any) {
      setImageErrorState((prev) => ({ ...prev, [blockKey]: err?.message || "Échec génération image IA" }));
    } finally {
      setImageLoadingState((prev) => ({ ...prev, [blockKey]: false }));
    }
  };

  const handleRemoveBlockImage = (pageIdx: number, blockIdx: number) => {
    setActiveEditableTree((prev) => {
      if (!prev) return null;
      const updated = { ...prev };
      updated.pages[pageIdx].blocks[blockIdx].imageUrl = undefined;
      updated.pages[pageIdx].blocks[blockIdx].imageGenerated = false;
      return updated;
    });
  };

  const handleExportJson = () => {
    if (!variantsResult || !editableTreeA || !editableTreeB) return;
    const dossier = {
      exportedAt: new Date().toISOString(),
      clientName,
      projectType,
      variants: {
        variantA: editableTreeA,
        variantB: editableTreeB,
      },
      auditReport: variantsResult.report,
      disclaimer: "Proposition conceptuelle - non publiée et non contractuelle. Générée par MAZIGHO Studio Atelier IA.",
    };
    const blob = new Blob([JSON.stringify(dossier, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `dossier-proposition-${clientName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPdf = () => {
    if (!variantsResult || !editableTreeA || !editableTreeB) return;
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      alert("Veuillez autoriser les fenêtres popup pour exporter le dossier PDF.");
      return;
    }

    const htmlContent = `
      <!DOCTYPE html>
      <html lang="fr">
      <head>
        <meta charset="utf-8">
        <title>Dossier de Proposition · ${clientName}</title>
        <style>
          body { font-family: system-ui, -apple-system, sans-serif; color: #1e293b; padding: 2rem; max-width: 900px; margin: 0 auto; line-height: 1.5; }
          h1 { color: #123F2E; border-bottom: 2px solid #123F2E; padding-bottom: 0.5rem; }
          h2 { color: #5B4638; margin-top: 1.5rem; border-bottom: 1px solid #e2e8f0; padding-bottom: 0.3rem; }
          .meta { background: #F4EFE5; padding: 1rem; border-radius: 8px; margin: 1rem 0; }
          .page-box { background: #fafafa; border: 1px solid #e2e8f0; padding: 1rem; border-radius: 6px; margin: 0.75rem 0; }
          .disclaimer { margin-top: 3rem; padding: 1rem; background: #fffbeb; border: 1px solid #fde68a; border-radius: 6px; font-size: 0.85rem; color: #92400e; }
        </style>
      </head>
      <body>
        <h1>Dossier de Proposition Stratégique & Créative</h1>
        <div class="meta">
          <p><strong>Client / Projet :</strong> ${clientName}</p>
          <p><strong>Type de projet :</strong> ${projectType}</p>
          <p><strong>Signature :</strong> ${tagline || "N/A"}</p>
          <p><strong>Date d'export :</strong> ${new Date().toLocaleString("fr-FR")}</p>
        </div>

        <h2>Variante A : Approche Storytelling</h2>
        <p><strong>Nom :</strong> ${editableTreeA.projectName}</p>
        ${editableTreeA.pages.map(p => `
          <div class="page-box">
            <h3>Page : ${p.title} (${p.slug})</h3>
            <ul>
              ${p.blocks.map(b => `<li><strong>${b.heading}</strong> (${b.type}) : ${b.contentSummary}</li>`).join("")}
            </ul>
          </div>
        `).join("")}

        <h2>Variante B : Approche Conversion Directe</h2>
        <p><strong>Nom :</strong> ${editableTreeB.projectName}</p>
        ${editableTreeB.pages.map(p => `
          <div class="page-box">
            <h3>Page : ${p.title} (${p.slug})</h3>
            <ul>
              ${p.blocks.map(b => `<li><strong>${b.heading}</strong> (${b.type}) : ${b.contentSummary}</li>`).join("")}
            </ul>
          </div>
        `).join("")}

        <h2>Rapport d'Audit & Contrôle Qualité</h2>
        <p>${variantsResult.report.generatedContentSummary}</p>
        <p><strong>Responsive :</strong> ${variantsResult.report.responsiveCheck}</p>
        <p><strong>Contraste :</strong> ${variantsResult.report.contrastCheck}</p>

        <div class="disclaimer">
          <strong>Mention légale et contractuelle :</strong> Proposition conceptuelle - non publiée et non contractuelle. Générée par MAZIGHO Studio Atelier IA.
        </div>
        <script>
          window.onload = function() { window.print(); };
        </script>
      </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  const escapeHtml = (value: string) => value.replace(/[&<>'"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[character] || character);
  const safeHref = (value?: string) => {
    const href = (value || "#").trim();
    return href.startsWith("/") && !href.startsWith("//") || href.startsWith("#") ? href : "#";
  };
  const safeColor = (value: string, fallback: string) => /^#(?:[A-Fa-f0-9]{3}|[A-Fa-f0-9]{6})$/.test(value) ? value : fallback;

  const handleOpenInCanvas = () => {
    if (!activeEditableTree || !operatorValidated || activeQualityGate?.status === "blocked") return;
    const primaryColor = safeColor(activeEditableTree.paletteHint.primary, "#123F2E");
    const backgroundColor = safeColor(activeEditableTree.paletteHint.background, "#F4EFE5");
    const homePage = activeEditableTree.pages[0];
    const sectionsHtml = homePage.blocks
      .map(
        (b) => `
      <section style="padding: 4rem 2rem; border-bottom: 1px solid rgba(0,0,0,0.06); background: #ffffff;">
        <div style="max-width: 1000px; margin: 0 auto; text-align: center;">
          ${b.imageUrl ? `<div style="margin-bottom: 1.5rem;"><img src="${escapeHtml(b.imageUrl)}" alt="${escapeHtml(b.heading)}" style="max-width: 100%; height: auto; border-radius: 12px; box-shadow: 0 10px 25px rgba(0,0,0,0.08);" /></div>` : b.imagePlaceholder ? `<div style="margin-bottom: 1.5rem; padding: 1rem; background: #F4EFE5; border-radius: 8px; font-size: 0.85rem; color: #5B4638; border: 1px dashed #B9653E;">[Placeholder image : ${escapeHtml(b.imagePlaceholder)}]</div>` : ''}
          <h2 style="font-size: 2.25rem; font-weight: 700; margin-bottom: 1rem; color: ${primaryColor};">${escapeHtml(b.heading)}</h2>
          <p style="font-size: 1.125rem; line-height: 1.6; color: #5B4638; max-width: 700px; margin: 0 auto 1.5rem auto;">${escapeHtml(b.contentSummary)}</p>
          ${b.callToActionLabel ? `<a href="${escapeHtml(safeHref(b.callToActionHref))}" style="display: inline-block; background: ${primaryColor}; color: #F4EFE5; padding: 0.75rem 1.75rem; border-radius: 8px; font-weight: 600; text-decoration: none;">${escapeHtml(b.callToActionLabel)}</a>` : ''}
        </div>
      </section>
    `
      )
      .join("\n");

    const fullHtml = `
      <div class="ai-workshop-root" style="font-family: 'Inter', sans-serif; background: ${backgroundColor}; color: ${primaryColor}; margin: 0; padding: 0;">
        <header style="background: ${primaryColor}; color: ${backgroundColor}; padding: 2.5rem 2rem; text-align: center;">
          <h1 style="font-size: 2.5rem; margin-bottom: 0.5rem; font-weight: 800;">${escapeHtml(activeEditableTree.projectName)}</h1>
          <p style="font-size: 1.1rem; opacity: 0.9;">${escapeHtml(activeEditableTree.signature || '')}</p>
        </header>
        <main>
          ${sectionsHtml}
        </main>
        <footer style="background: #222222; color: #F4EFE5; padding: 2rem; text-align: center; font-size: 0.9rem;">
          <p>Généré par MAZIGHO Studio (Atelier IA) — Brouillon privé validé par l'opérateur (${activeVariantTab === "variantA" ? "Variante A" : "Variante B"})</p>
        </footer>
      </div>
    `;

    const css = `
      body { background: ${backgroundColor}; margin: 0; }
      .ai-workshop-root { box-sizing: border-box; }
    `;

    onOpenDraftInCanvas(fullHtml, css, homePage.title);
  };

  return (
    <div className="p-4 space-y-6 text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 max-h-[88vh] overflow-y-auto">
      <div className="flex items-center justify-between border-b pb-3 border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          <h3 className="font-bold text-base">Atelier IA · Assistant Professionnel & Variantes A/B</h3>
        </div>
        <span className="text-xs bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 px-2.5 py-1 rounded-full font-semibold">
          MAZIGHO Studio
        </span>
      </div>

      {/* History dropdown / chips */}
      {briefHistory.length > 0 && (
        <div className="space-y-1.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <History className="w-3.5 h-3.5 text-emerald-600" /> Briefs récents enregistrés
            </span>
            <span className="text-[10px] text-slate-400">LocalStorage</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {briefHistory.map((item) => (
              <div
                key={item.id}
                onClick={() => handleReloadHistory(item)}
                className="group flex items-center gap-2 px-2.5 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold cursor-pointer hover:border-emerald-500 transition shadow-xs"
              >
                <span>{item.projectName}</span>
                <span className="text-[10px] opacity-60">({item.brief.projectType})</span>
                <button
                  type="button"
                  onClick={(e) => removeHistoryItem(item.id, e)}
                  className="opacity-0 group-hover:opacity-100 hover:text-red-600 transition"
                  title="Supprimer de l'historique"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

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
              Génération des variantes A/B et analyse par l'IA...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              Générer les 2 variantes (A/B) et le dossier stratégique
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

      {/* Generated Variants & Dossier Export */}
      {editableTreeA && editableTreeB && variantsResult && (
        <div className="space-y-5 pt-3 border-t border-slate-200 dark:border-slate-800">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-bold text-sm">
              <CheckCircle2 className="w-5 h-5" />
              <span>Variantes A/B & Dossier de Proposition Prêts</span>
            </div>

            {/* Export buttons */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportJson}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-lg text-xs font-semibold transition"
                title="Exporter le dossier complet en JSON"
              >
                <Download className="w-3.5 h-3.5" />
                Exporter JSON
              </button>
              <button
                type="button"
                onClick={handleExportPdf}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-violet-50 hover:bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300 rounded-lg text-xs font-semibold transition"
                title="Exporter le dossier de proposition au format PDF (impression)"
              >
                <FileText className="w-3.5 h-3.5" />
                Dossier PDF
              </button>
            </div>
          </div>

          {/* Variant A / B Switcher Tabs */}
          <div className="flex items-center justify-between bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveVariantTab("variantA")}
              className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold transition ${
                activeVariantTab === "variantA"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
              }`}
            >
              <Split className="w-4 h-4 text-emerald-600" />
              <span>Variante A · Storytelling & Émotion</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveVariantTab("variantB")}
              className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold transition ${
                activeVariantTab === "variantB"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
              }`}
            >
              <Split className="w-4 h-4 text-violet-600" />
              <span>Variante B · Conversion & Direct</span>
            </button>
          </div>

          {/* Active Editable Tree */}
          {activeEditableTree && (
            <div className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-800 p-3 bg-slate-50 dark:bg-slate-800/50">
              <div className="flex items-center justify-between">
                <h5 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  2. Édition de la {activeVariantTab === "variantA" ? "Variante A" : "Variante B"} ({activeEditableTree.pages.length} pages)
                </h5>
                <button
                  type="button"
                  onClick={() => setShowPreviewModal(true)}
                  className="flex items-center gap-1.5 px-3 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold"
                >
                  <Eye className="w-3.5 h-3.5" /> Aperçu
                </button>
              </div>

              <div className="space-y-3">
                {activeEditableTree.pages.map((p, pageIdx) => (
                  <div key={p.id} className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
                    <div className="flex items-center justify-between border-b pb-2 border-slate-100 dark:border-slate-800">
                      <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                        Page {pageIdx + 1} : {p.title} <span className="font-mono text-[10px] text-slate-400">({p.slug})</span>
                      </span>
                      <span className="text-[10px] bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded font-medium text-slate-600 dark:text-slate-300">
                        {p.blocks.length} blocs
                      </span>
                    </div>

                    <div className="space-y-3 pt-1">
                      {p.blocks.map((b, blockIdx) => {
                        const blockKey = `${activeVariantTab}-${pageIdx}-${blockIdx}`;
                        const isLoadingImg = imageLoadingState[blockKey];
                        const imgErr = imageErrorState[blockKey];

                        return (
                          <div key={b.id} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2.5">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-bold uppercase tracking-wide text-violet-700 dark:text-violet-300">
                                Bloc : {b.type}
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
                                {b.validated ? "Validé par l'opérateur" : "En attente"}
                              </button>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                              <div className="space-y-1">
                                <label className="block text-[10px] font-semibold text-slate-500">Titre du bloc</label>
                                <input
                                  type="text"
                                  value={b.heading}
                                  onChange={(e) => handleBlockHeadingChange(pageIdx, blockIdx, e.target.value)}
                                  className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="block text-[10px] font-semibold text-slate-500">Résumé de contenu</label>
                                <input
                                  type="text"
                                  value={b.contentSummary}
                                  onChange={(e) => handleBlockSummaryChange(pageIdx, blockIdx, e.target.value)}
                                  className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                                />
                              </div>
                            </div>

                            {/* AI Image Generation Section */}
                            <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                                  <ImageIcon className="w-4 h-4 text-violet-600" />
                                  <span>Illustration visuelle par IA</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={isLoadingImg}
                                    onClick={() => handleGenerateBlockImage(pageIdx, blockIdx, b.imagePlaceholder)}
                                    className="flex items-center gap-1 px-2.5 py-1 bg-violet-600 hover:bg-violet-700 text-white rounded text-[11px] font-bold transition disabled:opacity-50"
                                  >
                                    {isLoadingImg ? (
                                      <>
                                        <RefreshCw className="w-3 h-3 animate-spin" />
                                        Génération...
                                      </>
                                    ) : (
                                      <>
                                        <Sparkles className="w-3 h-3" />
                                        Générer l'illustration
                                      </>
                                    )}
                                  </button>
                                  {b.imageUrl && (
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveBlockImage(pageIdx, blockIdx)}
                                      className="px-2 py-1 bg-red-50 text-red-700 hover:bg-red-100 rounded text-[11px] font-bold"
                                    >
                                      Retirer
                                    </button>
                                  )}
                                </div>
                              </div>

                              {b.imagePlaceholder && !b.imageUrl && (
                                <p className="text-[11px] text-amber-800 dark:text-amber-300 italic">
                                  Placeholder : {b.imagePlaceholder}
                                </p>
                              )}

                              {imgErr && (
                                <p className="text-[11px] text-red-600 font-semibold">{imgErr}</p>
                              )}

                              {b.imageUrl && (
                                <div className="relative rounded-lg overflow-hidden border border-slate-200 max-h-40 bg-slate-100 flex items-center justify-center">
                                  <img src={b.imageUrl} alt={b.heading} className="object-cover w-full h-32" />
                                  <span className="absolute bottom-1 right-1 bg-black/70 text-white text-[9px] px-1.5 py-0.5 rounded">Généré par IA · à valider</span>
                                </div>
                              )}
                              {b.imageUrl && (
                                <p className="text-[10px] text-slate-500 italic">
                                  Image présente dans le brouillon local. Elle apparaîtra dans le canvas après validation humaine et importation du brouillon.
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Audit report */}
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 dark:bg-amber-950/20 p-3 space-y-2 text-amber-950 dark:text-amber-200 text-xs">
            <div className="flex items-center gap-2 font-bold">
              <FileCheck className="w-4 h-4 text-amber-700 dark:text-amber-400" />
              <span>3. Rapport de Contrôle & Audit Stratégique (Variantes A & B)</span>
            </div>
              <p className="text-[11px] leading-5">{variantsResult.report.generatedContentSummary}</p>
              <div className="space-y-1.5 text-[11px] pt-1 border-t border-amber-200/60">
                <p><strong>Responsive :</strong> {variantsResult.report.responsiveCheck}</p>
                <p><strong>Contraste :</strong> {variantsResult.report.contrastCheck}</p>
                <p><strong>Accessibilité :</strong> {variantsResult.report.accessibilityHints.join(" · ")}</p>
              </div>
              {activeQualityGate && (
                <div className="space-y-2 pt-2 border-t border-amber-200/60">
                  <p className={`font-bold ${activeQualityGate.status === "blocked" ? "text-red-700" : activeQualityGate.status === "warning" ? "text-amber-800" : "text-emerald-700"}`}>
                    Quality gate : {activeQualityGate.status === "blocked" ? "IMPORT BLOQUÉ" : activeQualityGate.status === "warning" ? "AVERTISSEMENTS À RELIRE" : "PRÊT POUR LA REVUE HUMAINE"}
                  </p>
                  {activeQualityGate.passed.length > 0 && <p><strong>Contrôles réussis :</strong> {activeQualityGate.passed.join(" · ")}</p>}
                  {activeQualityGate.warnings.length > 0 && <p className="text-amber-800"><strong>Avertissements :</strong> {activeQualityGate.warnings.map((issue) => issue.message).join(" · ")}</p>}
                  {activeQualityGate.blockers.length > 0 && <p className="text-red-700"><strong>Blocages :</strong> {activeQualityGate.blockers.map((issue) => issue.message).join(" · ")}</p>}
                  <p><strong>Modifications prévues :</strong> {activeQualityGate.plannedChanges.join(" · ")}</p>
                </div>
              )}
          </div>

          {/* Operator sign-off & Import button */}
          <div className="space-y-3 pt-2">
            <label className="flex items-center gap-2.5 p-3 bg-slate-100 dark:bg-slate-800/80 rounded-xl cursor-pointer border border-slate-200 dark:border-slate-700">
              <input
                type="checkbox"
                checked={operatorValidated}
                disabled={hasStructuralBlockers}
                onChange={(e) => setOperatorValidated(e.target.checked)}
                className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500"
              />
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Je certifie avoir vérifié l'arborescence de la {activeVariantTab === "variantA" ? "Variante A" : "Variante B"}, les textes et les illustrations générées, ainsi que le rendu responsive dans le canvas. J'autorise l'importation de ce brouillon (aucune publication automatique).
              </span>
            </label>

            <button
              type="button"
              disabled={!operatorValidated || hasStructuralBlockers || activeQualityGate?.blockers.some((issue) => issue.code === "human_validation_required")}
              onClick={handleOpenInCanvas}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-slate-950 hover:bg-slate-800 disabled:opacity-40 text-white rounded-xl font-bold text-xs transition-colors shadow-md"
            >
              <span>Importer la {activeVariantTab === "variantA" ? "Variante A" : "Variante B"} validée dans le constructeur</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {showPreviewModal && activeEditableTree && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3 border-slate-100 dark:border-slate-800">
              <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">
                Aperçu de la {activeVariantTab === "variantA" ? "Variante A (Storytelling)" : "Variante B (Conversion)"} · {activeEditableTree.projectName}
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
              <div className="p-4 rounded-xl" style={{ background: activeEditableTree.paletteHint.background, color: activeEditableTree.paletteHint.primary }}>
                <h1 className="text-xl font-bold">{activeEditableTree.projectName}</h1>
                <p className="text-sm opacity-90">{activeEditableTree.signature}</p>
              </div>

              {activeEditableTree.pages.map((p) => (
                <div key={p.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
                  <h4 className="font-bold text-sm text-emerald-700 dark:text-emerald-400">Page : {p.title} ({p.slug})</h4>
                  <div className="space-y-2">
                    {p.blocks.map((b) => (
                      <div key={b.id} className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700 space-y-1">
                        <p className="text-xs font-bold text-slate-900 dark:text-slate-100">{b.heading}</p>
                        <p className="text-xs text-slate-600 dark:text-slate-300">{b.contentSummary}</p>
                        {b.imageUrl && (
                          <div className="mt-2"><img src={b.imageUrl} alt={b.heading} className="w-full h-24 object-cover rounded" /></div>
                        )}
                        {b.imagePlaceholder && !b.imageUrl && (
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
