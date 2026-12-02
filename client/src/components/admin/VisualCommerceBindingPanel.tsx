import { useMemo, useState } from "react";
import type { Editor } from "grapesjs";
import {
  AlertTriangle,
  CheckCircle2,
  Code2,
  Eye,
  Link2,
  Link2Off,
  ScanSearch,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import {
  auditVisualCommerceBindings,
  classifyElementCommerceAttributes,
  detectVisualCommerceCandidates,
  formatVisualCommercePrice,
  hasAnyVisualCommerceAttributes,
  sanitizeImportedVisualCss,
  sanitizeImportedVisualHtml,
  VISUAL_COMMERCE_ACTIONS,
  VISUAL_COMMERCE_ATTRS,
  VISUAL_COMMERCE_COMPONENTS,
  VISUAL_COMMERCE_FIELDS,
  VISUAL_COMMERCE_ZONES,
  type DetectedCommerceCandidate,
  type VisualCommerceActionType,
  type VisualCommerceBindingRecord,
  type VisualCommerceCatalogSnapshot,
  type VisualCommerceComponentType,
  type VisualCommerceFieldType,
  type VisualCommerceProductSource,
  type VisualCommerceZoneType,
} from "@shared/visualCommerceBinding";
import { hydrateVisualCommerceDocument } from "@/components/PublishedVisualCommerceFrame";

interface VisualCommerceBindingPanelProps {
  editor: Editor | null;
  selectedComponent: any;
  selectedStoreId: number | null;
  commerceEnabled: boolean;
  catalogue: VisualCommerceCatalogSnapshot | null | undefined;
  catalogueLoading: boolean;
  layerRevision: number;
  onMutateCanvas: () => void;
  onSyncBindingRecords?: (records: VisualCommerceBindingRecord[]) => void;
  onSyncFontUrls?: (fontUrls: string[]) => void;
}

const ZONE_LABELS: Record<VisualCommerceZoneType, string> = {
  "shop-categories": "Zone catégories (grille d’univers)",
  "shop-products": "Zone liste de produits",
  "shop-featured-products": "Zone produits mis en avant",
  "shop-product-detail": "Zone fiche d’un produit précis",
};

const COMPONENT_LABELS: Record<VisualCommerceComponentType, string> = {
  "product-card": "Carte produit répétable",
  "category-card": "Carte catégorie répétable",
};

const FIELD_LABELS: Record<VisualCommerceFieldType, string> = {
  "product.title": "Titre du produit",
  "product.image": "Image du produit",
  "product.price": "Prix du produit",
  "product.compareAtPrice": "Prix barré (ancien prix)",
  "product.badge": "Badge / promotion",
  "product.availability": "Disponibilité / stock",
  "product.variantSelector": "Sélecteur de variante",
  "category.title": "Nom de la catégorie",
  "category.image": "Image de la catégorie",
  "category.description": "Description de la catégorie",
  "cart.count": "Compteur d’articles du panier",
};

const ACTION_LABELS: Record<VisualCommerceActionType, string> = {
  "add-to-cart": "Ajouter au panier (MAZIGHO)",
  "view-product": "Voir la fiche produit (/produit/…)",
  "open-cart": "Ouvrir le panier (/panier)",
  "open-checkout": "Aller au checkout (/commander)",
  "select-variant": "Choisir une variante",
  "update-quantity": "Modifier la quantité",
};

function findAncestorAttributes(component: any): {
  insideProductCard: boolean;
  insideCategoryCard: boolean;
  insideZone: VisualCommerceZoneType | null;
} {
  let current = component?.parent?.();
  let insideProductCard = false;
  let insideCategoryCard = false;
  let insideZone: VisualCommerceZoneType | null = null;
  let depth = 0;

  while (current && depth < 25) {
    const attrs = current.getAttributes?.() || {};
    if (attrs[VISUAL_COMMERCE_ATTRS.component] === "product-card") {
      insideProductCard = true;
    }
    if (attrs[VISUAL_COMMERCE_ATTRS.component] === "category-card") {
      insideCategoryCard = true;
    }
    if (!insideZone && attrs[VISUAL_COMMERCE_ATTRS.zone]) {
      insideZone = attrs[VISUAL_COMMERCE_ATTRS.zone] as VisualCommerceZoneType;
    }
    current = current.parent?.();
    depth += 1;
  }

  return { insideProductCard, insideCategoryCard, insideZone };
}

function findMatchingGrapesComponent(
  root: any,
  candidate: DetectedCommerceCandidate
): any | null {
  if (!root) return null;
  let seenTagCount = 0;
  let fallbackMatch: any = null;

  const visit = (node: any): any | null => {
    if (!node) return null;
    const tag = String(node.get?.("tagName") || "").toLowerCase();
    if (tag === candidate.matchHint.tagName) {
      const attrs = node.getAttributes?.() || {};
      const classes = typeof node.getClasses === "function" ? node.getClasses().join(" ") : String(attrs.class || "");
      const currentOcc = seenTagCount;
      seenTagCount += 1;

      if (
        candidate.matchHint.existingAttr &&
        attrs[candidate.matchHint.existingAttr] !== undefined
      ) {
        if (currentOcc >= candidate.matchHint.occurrenceIndex) return node;
        if (!fallbackMatch) fallbackMatch = node;
      }

      if (
        candidate.matchHint.className &&
        classes &&
        candidate.matchHint.className
          .split(/\s+/)
          .some(cls => cls && classes.includes(cls))
      ) {
        if (currentOcc >= candidate.matchHint.occurrenceIndex) return node;
        if (!fallbackMatch) fallbackMatch = node;
      }

      if (candidate.matchHint.text) {
        const html = String(node.toHTML?.() || "");
        const plain = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
        if (
          plain &&
          plain.toLowerCase().includes(candidate.matchHint.text.slice(0, 24).toLowerCase())
        ) {
          if (currentOcc >= candidate.matchHint.occurrenceIndex) return node;
          if (!fallbackMatch) fallbackMatch = node;
        }
      }
    }

    const children = node.components?.()?.models ?? [];
    for (const child of children) {
      const found = visit(child);
      if (found) return found;
    }
    return null;
  };

  return visit(root) || fallbackMatch;
}

function extractBindingRecordsFromEditor(
  editor: Editor | null
): VisualCommerceBindingRecord[] {
  if (!editor) return [];
  const records: VisualCommerceBindingRecord[] = [];
  const wrapper = editor.getWrapper?.();
  if (!wrapper) return records;

  const visit = (node: any) => {
    if (!node) return;
    const attrs = node.getAttributes?.() || {};
    if (hasAnyVisualCommerceAttributes(attrs)) {
      const kind = attrs[VISUAL_COMMERCE_ATTRS.action]
        ? "action"
        : attrs[VISUAL_COMMERCE_ATTRS.zone]
          ? "zone"
          : attrs[VISUAL_COMMERCE_ATTRS.component]
            ? "component"
            : "field";
      const value = String(
        attrs[VISUAL_COMMERCE_ATTRS.action] ||
          attrs[VISUAL_COMMERCE_ATTRS.zone] ||
          attrs[VISUAL_COMMERCE_ATTRS.component] ||
          attrs[VISUAL_COMMERCE_ATTRS.field] ||
          attrs[VISUAL_COMMERCE_ATTRS.legacyCatalogueKind] ||
          ""
      );
      if (value) {
        records.push({
          id: String(node.cid || `bind-${records.length + 1}`),
          kind,
          value,
          productSource: attrs[VISUAL_COMMERCE_ATTRS.productSource] as
            | VisualCommerceProductSource
            | undefined,
          productId: attrs[VISUAL_COMMERCE_ATTRS.productId]
            ? Number(attrs[VISUAL_COMMERCE_ATTRS.productId])
            : null,
          categorySlug: attrs[VISUAL_COMMERCE_ATTRS.categorySlug] || null,
          limit: attrs[VISUAL_COMMERCE_ATTRS.limit]
            ? Number(attrs[VISUAL_COMMERCE_ATTRS.limit])
            : null,
          protected: attrs[VISUAL_COMMERCE_ATTRS.bindingProtected] === "true",
          updatedAt: new Date().toISOString(),
        });
      }
    }
    const children = node.components?.()?.models ?? [];
    for (const child of children) visit(child);
  };

  visit(wrapper);
  return records;
}

export function VisualCommerceBindingPanel({
  editor,
  selectedComponent,
  selectedStoreId,
  commerceEnabled,
  catalogue,
  catalogueLoading,
  layerRevision,
  onMutateCanvas,
  onSyncBindingRecords,
  onSyncFontUrls,
}: VisualCommerceBindingPanelProps) {
  const [showImportBox, setShowImportBox] = useState(false);
  const [importHtml, setImportHtml] = useState("");
  const [importCss, setImportCss] = useState("");
  const [importMode, setImportMode] = useState<"replace" | "append">("replace");
  const [importFeedback, setImportFeedback] = useState<{
    warnings: string[];
    externalUrls: string[];
    imported: boolean;
  } | null>(null);

  const [detectionRan, setDetectionRan] = useState(false);
  const [manualProductChoices, setManualProductChoices] = useState<
    Record<string, number>
  >({});
  const [actionFeedback, setActionFeedback] = useState<string>("");
  const [liveCanvasPreviewActive, setLiveCanvasPreviewActive] = useState(false);

  const currentHtml = useMemo(() => {
    void layerRevision;
    return editor?.getHtml?.() || "";
  }, [editor, layerRevision]);

  const availableProductIds = useMemo(
    () => (catalogue?.products ?? []).map(product => product.id),
    [catalogue]
  );
  const availableCategorySlugs = useMemo(
    () => (catalogue?.categories ?? []).map(category => category.slug),
    [catalogue]
  );

  const auditReport = useMemo(
    () =>
      auditVisualCommerceBindings(currentHtml, {
        commerceEnabled,
        hasStore: Boolean(selectedStoreId),
        availableProductIds,
        availableCategorySlugs,
      }),
    [
      currentHtml,
      commerceEnabled,
      selectedStoreId,
      availableProductIds,
      availableCategorySlugs,
    ]
  );

  const detectionResult = useMemo(() => {
    if (!detectionRan) return null;
    return detectVisualCommerceCandidates(currentHtml);
  }, [currentHtml, detectionRan]);

  const selectedAttrs: Record<string, string> = useMemo(() => {
    void layerRevision;
    return (selectedComponent?.getAttributes?.() || {}) as Record<
      string,
      string
    >;
  }, [selectedComponent, layerRevision]);

  const selectedClassification = useMemo(() => {
    if (!selectedComponent) return null;
    const ancestor = findAncestorAttributes(selectedComponent);
    return classifyElementCommerceAttributes(selectedAttrs, {
      insideProductCard:
        ancestor.insideProductCard ||
        selectedAttrs[VISUAL_COMMERCE_ATTRS.component] === "product-card",
      insideCategoryCard:
        ancestor.insideCategoryCard ||
        selectedAttrs[VISUAL_COMMERCE_ATTRS.component] === "category-card",
      insideZone:
        (selectedAttrs[VISUAL_COMMERCE_ATTRS.zone] as VisualCommerceZoneType) ||
        ancestor.insideZone,
      commerceEnabled,
      hasStore: Boolean(selectedStoreId),
      availableProductIds: new Set(availableProductIds),
      availableCategorySlugs: new Set(availableCategorySlugs),
    });
  }, [
    selectedComponent,
    selectedAttrs,
    commerceEnabled,
    selectedStoreId,
    availableProductIds,
    availableCategorySlugs,
  ]);

  const commitBindingMutation = (message?: string) => {
    onMutateCanvas();
    if (onSyncBindingRecords) {
      onSyncBindingRecords(extractBindingRecordsFromEditor(editor));
    }
    if (message) setActionFeedback(message);
  };

  const applyAttributesToComponent = (
    component: any,
    updates: Record<string, string | null>
  ) => {
    if (!component) return;
    const current = { ...(component.getAttributes?.() || {}) };
    for (const [key, value] of Object.entries(updates)) {
      if (value === null || value === "") {
        delete current[key];
      } else {
        current[key] = value;
      }
    }
    component.setAttributes(current);
    if (current[VISUAL_COMMERCE_ATTRS.bindingProtected] === "true") {
      component.set({ removable: false });
    }
  };

  const unbindComponent = (component: any) => {
    if (!component) return;
    const current = { ...(component.getAttributes?.() || {}) };
    for (const attrName of Object.values(VISUAL_COMMERCE_ATTRS)) {
      delete current[attrName];
    }
    component.setAttributes(current);
    component.set({ removable: true });
    commitBindingMutation(
      "Élément délié : il est revenu à l’état purement visuel sans perdre ses styles."
    );
  };

  const handleImportAiComposition = () => {
    if (!editor || !importHtml.trim()) return;
    const sanitizedHtml = sanitizeImportedVisualHtml(importHtml);
    const sanitizedCss = sanitizeImportedVisualCss(importCss);
    const mergedCss = [sanitizedHtml.extractedCss, sanitizedCss.css]
      .filter(Boolean)
      .join("\n\n");

    if (!sanitizedHtml.html) {
      setImportFeedback({
        warnings: [
          ...sanitizedHtml.warnings,
          "Le HTML fourni ne contient aucun contenu exploitable après nettoyage.",
        ],
        externalUrls: sanitizedHtml.externalUrls,
        imported: false,
      });
      return;
    }

    if (importMode === "replace") {
      editor.setComponents(sanitizedHtml.html);
      if (mergedCss) {
        editor.setStyle(mergedCss);
      }
    } else {
      editor.addComponents(sanitizedHtml.html);
      if (mergedCss) {
        editor.addStyle(mergedCss);
      }
    }

    if (sanitizedHtml.extractedFontUrls.length > 0) {
      const frame = (
        editor as Editor & {
          Canvas?: { getFrameEl?: () => HTMLIFrameElement | undefined };
        }
      ).Canvas?.getFrameEl?.();
      const head = frame?.contentDocument?.head;
      if (head) {
        for (const fontUrl of sanitizedHtml.extractedFontUrls) {
          if (!head.querySelector(`link[href="${CSS.escape(fontUrl)}"]`)) {
            const link = frame!.contentDocument!.createElement("link");
            link.rel = "stylesheet";
            link.href = fontUrl;
            link.setAttribute("data-mazigho-font", "true");
            head.appendChild(link);
          }
        }
      }
      onSyncFontUrls?.(sanitizedHtml.extractedFontUrls);
    }

    setImportFeedback({
      warnings: [...sanitizedHtml.warnings, ...sanitizedCss.warnings],
      externalUrls: sanitizedHtml.externalUrls,
      imported: true,
    });
    setDetectionRan(true);
    commitBindingMutation(
      "Composition HTML/CSS importée dans le canvas privé. Lancez ou vérifiez la détection assistée ci-dessous."
    );
  };

  const handleConvertCandidate = (candidate: DetectedCommerceCandidate) => {
    if (!editor) return;
    const wrapper = editor.getWrapper?.();
    const target = findMatchingGrapesComponent(wrapper, candidate);
    if (!target) {
      setActionFeedback(
        "Élément non retrouvé automatiquement dans le canvas : cliquez dessus directement puis utilisez l’inspecteur ci-dessus."
      );
      return;
    }

    if (candidate.requiresManualProductSelection) {
      const chosenProductId = manualProductChoices[candidate.id];
      if (!chosenProductId) {
        editor.select(target);
        setActionFeedback(
          "Sélectionnez d’abord un produit précis de votre boutique avant de relier ce bouton ambigu."
        );
        return;
      }
      applyAttributesToComponent(target, {
        [VISUAL_COMMERCE_ATTRS.action]: candidate.suggestedValue,
        [VISUAL_COMMERCE_ATTRS.productSource]: "fixed-product",
        [VISUAL_COMMERCE_ATTRS.productId]: String(chosenProductId),
        [VISUAL_COMMERCE_ATTRS.storeBound]: "true",
        [VISUAL_COMMERCE_ATTRS.bindingProtected]: "true",
      });
      editor.select(target);
      commitBindingMutation(
        `Bouton relié au produit #${chosenProductId} avec protection des attributs.`
      );
      return;
    }

    const updates: Record<string, string | null> = {
      [VISUAL_COMMERCE_ATTRS.storeBound]: "true",
      [VISUAL_COMMERCE_ATTRS.bindingProtected]: "true",
    };
    if (candidate.suggestedKind === "zone") {
      updates[VISUAL_COMMERCE_ATTRS.zone] = candidate.suggestedValue;
    } else if (candidate.suggestedKind === "component") {
      updates[VISUAL_COMMERCE_ATTRS.component] = candidate.suggestedValue;
    } else if (candidate.suggestedKind === "field") {
      updates[VISUAL_COMMERCE_ATTRS.field] = candidate.suggestedValue;
    } else if (candidate.suggestedKind === "action") {
      updates[VISUAL_COMMERCE_ATTRS.action] = candidate.suggestedValue;
      if (candidate.suggestedProductSource) {
        updates[VISUAL_COMMERCE_ATTRS.productSource] =
          candidate.suggestedProductSource;
      }
    }

    applyAttributesToComponent(target, updates);
    editor.select(target);
    commitBindingMutation(
      `Conversion appliquée : ${candidate.label} relié sans modifier le CSS.`
    );
  };

  const handleToggleCanvasCataloguePreview = () => {
    const frame = (
      editor as (Editor & {
        Canvas?: { getFrameEl?: () => HTMLIFrameElement | undefined };
      }) | null
    )?.Canvas?.getFrameEl?.();
    const doc = frame?.contentDocument;
    if (!doc || !catalogue) return;

    hydrateVisualCommerceDocument(doc, {
      commerceEnabled,
      loading: false,
      error: false,
      products: catalogue.products,
      categories: catalogue.categories,
      currencyCode: catalogue.currencyCode || "CHF",
      locale: "fr-CH",
      cartItemCount: 0,
    });
    setLiveCanvasPreviewActive(true);
    setActionFeedback(
      `Aperçu hydraté avec ${catalogue.products.length} produit(s) et ${catalogue.categories.length} catégorie(s) de ${catalogue.storeName}.`
    );
  };

  const statusToneClass = (status: string) => {
    if (status === "bound-validated") {
      return "border-emerald-300 bg-emerald-50 text-emerald-900";
    }
    if (status === "bound-incomplete") {
      return "border-amber-300 bg-amber-50 text-amber-950";
    }
    return "border-slate-300 bg-slate-100 text-slate-700";
  };

  const isSelectedProtected =
    selectedAttrs[VISUAL_COMMERCE_ATTRS.bindingProtected] === "true";

  return (
    <div className="mt-4 max-h-[560px] space-y-3 overflow-y-auto pr-1">
      {/* Global binding summary */}
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3">
        <div className="flex items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-950">
            <ShoppingBag className="h-3.5 w-3.5 text-emerald-700" />
            Liaison e-commerce MAZIGHO
          </p>
          <span
            className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
              commerceEnabled && selectedStoreId
                ? "bg-emerald-200 text-emerald-950"
                : "bg-amber-100 text-amber-950"
            }`}
          >
            {commerceEnabled && selectedStoreId
              ? catalogue?.storeName || `Boutique #${selectedStoreId}`
              : "Mode purement visuel"}
          </span>
        </div>

        <div className="mt-2 grid grid-cols-3 gap-1.5 text-center text-[10px] font-bold">
          <div className="rounded-lg border border-emerald-200 bg-white px-2 py-1.5 text-emerald-900">
            <span className="block text-sm">{auditReport.summary.validatedCount}</span>
            Validés
          </div>
          <div className="rounded-lg border border-amber-200 bg-white px-2 py-1.5 text-amber-950">
            <span className="block text-sm">{auditReport.summary.incompleteCount}</span>
            Incomplets
          </div>
          <div className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-slate-700">
            <span className="block text-sm">
              {auditReport.summary.visualOnlyInteractiveCount}
            </span>
            Visuels seuls
          </div>
        </div>

        <p className="mt-2 flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[10px] font-semibold text-slate-700">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
          JavaScript importé : désactivé (sandbox sans script)
        </p>

        {!commerceEnabled && (
          <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-2 text-[11px] leading-4 text-amber-950">
            Le module e-commerce est désactivé sur ce projet. Les boutons et
            zones restent purement visuels jusqu’à l’activation d’une boutique.
          </p>
        )}

        {commerceEnabled && selectedStoreId && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            <button
              type="button"
              disabled={catalogueLoading || !catalogue}
              onClick={handleToggleCanvasCataloguePreview}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-2.5 py-1.5 text-[11px] font-bold text-emerald-900 hover:bg-emerald-100 disabled:opacity-50"
            >
              <Eye className="h-3.5 w-3.5" />
              {catalogueLoading
                ? "Chargement catalogue…"
                : liveCanvasPreviewActive
                  ? "Ré-hydrater l’aperçu"
                  : "Tester avec le catalogue réel"}
            </button>
          </div>
        )}
      </div>

      {actionFeedback && (
        <p
          role="status"
          className="rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-2 text-[11px] font-semibold text-sky-950"
        >
          {actionFeedback}
        </p>
      )}

      {/* Import AI Studio HTML/CSS */}
      <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3">
        <div className="flex items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-xs font-bold text-indigo-950">
            <Code2 className="h-3.5 w-3.5 text-indigo-600" />
            Importer HTML/CSS (AI Studio)
          </p>
          <button
            type="button"
            onClick={() => setShowImportBox(prev => !prev)}
            className="rounded-md border border-indigo-300 bg-white px-2 py-1 text-[10px] font-bold text-indigo-900 hover:bg-indigo-100"
          >
            {showImportBox ? "Masquer" : "Coller du code"}
          </button>
        </div>
        <p className="mt-1 text-[11px] leading-4 text-indigo-900/80">
          Collez le bloc HTML du <code>&lt;body&gt;</code> et le CSS pur. Les
          scripts et attributs risqués sont retirés automatiquement.
        </p>

        {showImportBox && (
          <div className="mt-2.5 space-y-2">
            <label className="block space-y-1">
              <span className="text-[11px] font-bold text-indigo-950">
                HTML pur (contenu du body)
              </span>
              <textarea
                value={importHtml}
                onChange={event => setImportHtml(event.target.value)}
                rows={4}
                placeholder="<section class='product-grid'>…</section>"
                className="w-full rounded-lg border border-indigo-200 bg-white p-2 font-mono text-[11px] outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-bold text-indigo-950">
                CSS pur (facultatif)
              </span>
              <textarea
                value={importCss}
                onChange={event => setImportCss(event.target.value)}
                rows={3}
                placeholder=".product-grid { display: grid; ... }"
                className="w-full rounded-lg border border-indigo-200 bg-white p-2 font-mono text-[11px] outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </label>
            <div className="flex items-center gap-2 text-[11px] font-semibold text-indigo-950">
              <label className="flex items-center gap-1">
                <input
                  type="radio"
                  name="mazigho-import-mode"
                  checked={importMode === "replace"}
                  onChange={() => setImportMode("replace")}
                />
                Remplacer la page
              </label>
              <label className="flex items-center gap-1">
                <input
                  type="radio"
                  name="mazigho-import-mode"
                  checked={importMode === "append"}
                  onChange={() => setImportMode("append")}
                />
                Ajouter en bas
              </label>
            </div>
            <button
              type="button"
              disabled={!editor || !importHtml.trim()}
              onClick={handleImportAiComposition}
              className="w-full rounded-lg bg-indigo-700 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-800 disabled:opacity-40"
            >
              Nettoyer et importer dans le canvas
            </button>
          </div>
        )}

        {importFeedback && (
          <div className="mt-2 space-y-1.5 rounded-lg border border-indigo-200 bg-white p-2.5 text-[11px]">
            <p className="font-bold text-indigo-950">
              {importFeedback.imported
                ? "Import sécurisé terminé"
                : "Import interrompu"}
            </p>
            {importFeedback.warnings.map(warning => (
              <p key={warning} className="text-amber-900">
                • {warning}
              </p>
            ))}
            {importFeedback.externalUrls.length > 0 && (
              <p className="text-slate-600">
                {importFeedback.externalUrls.length} URL(s) média/externe(s)
                détectée(s) et vérifiée(s) avant publication.
              </p>
            )}
          </div>
        )}
      </div>

      {/* Selected element inspector */}
      <div className="rounded-xl border border-slate-200 bg-white p-3">
        <div className="flex items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-xs font-bold text-slate-950">
            <Link2 className="h-3.5 w-3.5 text-emerald-700" />
            Élément sélectionné
          </p>
          {selectedClassification && (
            <span
              className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${statusToneClass(
                selectedClassification.status
              )}`}
            >
              {selectedClassification.statusLabel}
            </span>
          )}
        </div>

        {!selectedComponent ? (
          <p className="mt-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-2.5 text-[11px] leading-4 text-slate-600">
            Cliquez sur une section, une carte produit, un prix ou un bouton
            dans le canvas GrapesJS pour le relier au catalogue MAZIGHO ou le
            laisser purement visuel.
          </p>
        ) : (
          <div className="mt-2.5 space-y-2.5">
            <p className="text-[11px] text-slate-600">
              Balise :{" "}
              <strong className="uppercase text-slate-900">
                {String(selectedComponent.get?.("tagName") || "élément")}
              </strong>{" "}
              · {selectedClassification?.roleLabel}
            </p>

            {selectedClassification && selectedClassification.reasons.length > 0 && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-2 text-[11px] text-amber-950">
                <p className="flex items-center gap-1 font-bold">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  À compléter avant publication :
                </p>
                <ul className="mt-1 list-disc space-y-0.5 pl-4">
                  {selectedClassification.reasons.map(reason => (
                    <li key={reason}>{reason}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Zone binding */}
            <label className="block space-y-1">
              <span className="text-[11px] font-bold text-slate-800">
                1. Zone dynamique (section / grille)
              </span>
              <select
                value={selectedAttrs[VISUAL_COMMERCE_ATTRS.zone] || ""}
                onChange={event => {
                  const val = event.target.value;
                  applyAttributesToComponent(selectedComponent, {
                    [VISUAL_COMMERCE_ATTRS.zone]: val || null,
                    [VISUAL_COMMERCE_ATTRS.storeBound]: val ? "true" : null,
                  });
                  commitBindingMutation(
                    val ? `Zone reliée : ${val}` : "Attribut de zone retiré."
                  );
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
              >
                <option value="">Aucune zone catalogue</option>
                {VISUAL_COMMERCE_ZONES.map(zone => (
                  <option key={zone} value={zone}>
                    {ZONE_LABELS[zone]}
                  </option>
                ))}
              </select>
            </label>

            {selectedAttrs[VISUAL_COMMERCE_ATTRS.zone] && (
              <div className="grid grid-cols-2 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2">
                <label className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-700">
                    Catégorie filtrée
                  </span>
                  <select
                    value={selectedAttrs[VISUAL_COMMERCE_ATTRS.categorySlug] || ""}
                    onChange={event => {
                      applyAttributesToComponent(selectedComponent, {
                        [VISUAL_COMMERCE_ATTRS.categorySlug]:
                          event.target.value || null,
                      });
                      commitBindingMutation("Filtre catégorie mis à jour.");
                    }}
                    className="w-full rounded border border-slate-300 bg-white px-1.5 py-1 text-[11px]"
                  >
                    <option value="">Toutes les catégories</option>
                    {(catalogue?.categories ?? []).map(cat => (
                      <option key={cat.id} value={cat.slug}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-700">
                    Nombre max
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={24}
                    value={selectedAttrs[VISUAL_COMMERCE_ATTRS.limit] || "8"}
                    onChange={event => {
                      const num = Math.min(
                        24,
                        Math.max(1, Number(event.target.value) || 8)
                      );
                      applyAttributesToComponent(selectedComponent, {
                        [VISUAL_COMMERCE_ATTRS.limit]: String(num),
                      });
                      commitBindingMutation("Limite d’affichage mise à jour.");
                    }}
                    className="w-full rounded border border-slate-300 bg-white px-1.5 py-1 text-[11px]"
                  />
                </label>
              </div>
            )}

            {/* Component binding */}
            <label className="block space-y-1">
              <span className="text-[11px] font-bold text-slate-800">
                2. Composant répétable (carte)
              </span>
              <select
                value={selectedAttrs[VISUAL_COMMERCE_ATTRS.component] || ""}
                onChange={event => {
                  const val = event.target.value;
                  applyAttributesToComponent(selectedComponent, {
                    [VISUAL_COMMERCE_ATTRS.component]: val || null,
                  });
                  commitBindingMutation(
                    val
                      ? `Composant marqué : ${val}`
                      : "Marqueur de composant retiré."
                  );
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
              >
                <option value="">Aucun composant répétable</option>
                {VISUAL_COMMERCE_COMPONENTS.map(comp => (
                  <option key={comp} value={comp}>
                    {COMPONENT_LABELS[comp]}
                  </option>
                ))}
              </select>
            </label>

            {/* Field binding */}
            <label className="block space-y-1">
              <span className="text-[11px] font-bold text-slate-800">
                3. Champ dynamique (titre, image, prix, stock…)
              </span>
              <select
                value={selectedAttrs[VISUAL_COMMERCE_ATTRS.field] || ""}
                onChange={event => {
                  const val = event.target.value;
                  applyAttributesToComponent(selectedComponent, {
                    [VISUAL_COMMERCE_ATTRS.field]: val || null,
                  });
                  commitBindingMutation(
                    val ? `Champ relié : ${val}` : "Champ dynamique retiré."
                  );
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
              >
                <option value="">Aucun champ dynamique</option>
                {VISUAL_COMMERCE_FIELDS.map(field => (
                  <option key={field} value={field}>
                    {FIELD_LABELS[field]}
                  </option>
                ))}
              </select>
            </label>

            {/* Action binding */}
            <label className="block space-y-1">
              <span className="text-[11px] font-bold text-slate-800">
                4. Action MAZIGHO sûre (bouton / lien)
              </span>
              <select
                value={selectedAttrs[VISUAL_COMMERCE_ATTRS.action] || ""}
                onChange={event => {
                  const val = event.target.value;
                  const ancestor = findAncestorAttributes(selectedComponent);
                  const updates: Record<string, string | null> = {
                    [VISUAL_COMMERCE_ATTRS.action]: val || null,
                  };
                  if (
                    (val === "add-to-cart" || val === "view-product") &&
                    !selectedAttrs[VISUAL_COMMERCE_ATTRS.productSource]
                  ) {
                    updates[VISUAL_COMMERCE_ATTRS.productSource] =
                      ancestor.insideProductCard
                        ? "current-card"
                        : "fixed-product";
                  }
                  if (!val) {
                    updates[VISUAL_COMMERCE_ATTRS.productSource] = null;
                    updates[VISUAL_COMMERCE_ATTRS.productId] = null;
                  }
                  applyAttributesToComponent(selectedComponent, updates);
                  commitBindingMutation(
                    val ? `Action reliée : ${val}` : "Action e-commerce retirée."
                  );
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
              >
                <option value="">Purement visuel (aucune action)</option>
                {VISUAL_COMMERCE_ACTIONS.map(action => (
                  <option key={action} value={action}>
                    {ACTION_LABELS[action]}
                  </option>
                ))}
              </select>
            </label>

            {(selectedAttrs[VISUAL_COMMERCE_ATTRS.action] === "add-to-cart" ||
              selectedAttrs[VISUAL_COMMERCE_ATTRS.action] === "view-product" ||
              selectedAttrs[VISUAL_COMMERCE_ATTRS.zone] ===
                "shop-product-detail" ||
              selectedAttrs[VISUAL_COMMERCE_ATTRS.component] ===
                "product-card") && (
              <div className="space-y-2 rounded-lg border border-emerald-200 bg-emerald-50/60 p-2.5">
                {(selectedAttrs[VISUAL_COMMERCE_ATTRS.action] ===
                  "add-to-cart" ||
                  selectedAttrs[VISUAL_COMMERCE_ATTRS.action] ===
                    "view-product") && (
                  <label className="block space-y-1">
                    <span className="text-[10px] font-bold text-emerald-950">
                      Source du produit
                    </span>
                    <select
                      value={
                        selectedAttrs[VISUAL_COMMERCE_ATTRS.productSource] ||
                        "current-card"
                      }
                      onChange={event => {
                        const source = event.target.value;
                        applyAttributesToComponent(selectedComponent, {
                          [VISUAL_COMMERCE_ATTRS.productSource]: source,
                          ...(source === "current-card"
                            ? { [VISUAL_COMMERCE_ATTRS.productId]: null }
                            : {}),
                        });
                        commitBindingMutation("Source produit mise à jour.");
                      }}
                      className="w-full rounded border border-emerald-300 bg-white px-2 py-1 text-[11px]"
                    >
                      <option value="current-card">
                        Carte produit courante (current-card)
                      </option>
                      <option value="fixed-product">
                        Produit précis du catalogue (fixed-product)
                      </option>
                    </select>
                  </label>
                )}

                {(selectedAttrs[VISUAL_COMMERCE_ATTRS.productSource] ===
                  "fixed-product" ||
                  selectedAttrs[VISUAL_COMMERCE_ATTRS.zone] ===
                    "shop-product-detail" ||
                  selectedAttrs[VISUAL_COMMERCE_ATTRS.component] ===
                    "product-card") && (
                  <label className="block space-y-1">
                    <span className="text-[10px] font-bold text-emerald-950">
                      Produit réel de la boutique
                    </span>
                    <select
                      value={selectedAttrs[VISUAL_COMMERCE_ATTRS.productId] || ""}
                      onChange={event => {
                        applyAttributesToComponent(selectedComponent, {
                          [VISUAL_COMMERCE_ATTRS.productId]:
                            event.target.value || null,
                        });
                        commitBindingMutation(
                          event.target.value
                            ? `Produit #${event.target.value} associé.`
                            : "Association produit fixe retirée."
                        );
                      }}
                      className="w-full rounded border border-emerald-300 bg-white px-2 py-1 text-[11px]"
                    >
                      <option value="">
                        {catalogue?.products?.length
                          ? "Choisir un produit actif…"
                          : "Aucun produit actif dans cette boutique"}
                      </option>
                      {(catalogue?.products ?? []).map(prod => (
                        <option key={prod.id} value={String(prod.id)}>
                          {prod.name} ·{" "}
                          {formatVisualCommercePrice(
                            prod.price,
                            catalogue?.currencyCode || "CHF"
                          )}
                          {prod.stock <= 0 && prod.variants.length === 0
                            ? " (Rupture)"
                            : ""}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
            )}

            {/* Attribute protection & unbind */}
            {hasAnyVisualCommerceAttributes(selectedAttrs) && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2">
                <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={isSelectedProtected}
                    onChange={event => {
                      const next = event.target.checked;
                      applyAttributesToComponent(selectedComponent, {
                        [VISUAL_COMMERCE_ATTRS.bindingProtected]: next
                          ? "true"
                          : null,
                      });
                      selectedComponent.set({ removable: !next });
                      commitBindingMutation(
                        next
                          ? "Attributs métier protégés contre la suppression accidentelle."
                          : "Protection des attributs désactivée."
                      );
                    }}
                  />
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  Protéger les attributs
                </label>

                <button
                  type="button"
                  onClick={() => unbindComponent(selectedComponent)}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-bold text-rose-800 hover:bg-rose-100"
                >
                  <Link2Off className="h-3 w-3" />
                  Délier (visuel seul)
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Assisted detection & cautious conversion */}
      <div className="rounded-xl border border-violet-200 bg-violet-50/50 p-3">
        <div className="flex items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-xs font-bold text-violet-950">
            <ScanSearch className="h-3.5 w-3.5 text-violet-700" />
            Détection assistée (AI Studio)
          </p>
          <button
            type="button"
            disabled={!editor}
            onClick={() => setDetectionRan(true)}
            className="inline-flex items-center gap-1 rounded-lg bg-violet-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-violet-800 disabled:opacity-40"
          >
            <Sparkles className="h-3 w-3" />
            Analyser
          </button>
        </div>
        <p className="mt-1 text-[11px] leading-4 text-violet-900/80">
          Repère les grilles produits, cartes et boutons e-commerce sans jamais
          deviner un produit ambigu à votre place.
        </p>

        {detectionResult && (
          <div className="mt-3 space-y-2">
            {detectionResult.candidates.length === 0 ? (
              <p className="rounded-lg border border-dashed border-violet-300 bg-white p-2.5 text-center text-[11px] text-violet-900">
                Aucun motif e-commerce évident détecté automatiquement. Vous
                pouvez relier chaque bloc manuellement ci-dessus.
              </p>
            ) : (
              detectionResult.candidates.map(candidate => (
                <div
                  key={candidate.id}
                  className="rounded-lg border border-violet-200 bg-white p-2.5 text-[11px]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900">
                        {candidate.label}
                      </p>
                      <p className="mt-0.5 truncate text-[10px] text-slate-500">
                        &lt;{candidate.tagName}&gt;{" "}
                        {candidate.textPreview
                          ? `« ${candidate.textPreview} »`
                          : ""}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold ${
                        candidate.alreadyBound
                          ? "bg-emerald-100 text-emerald-900"
                          : candidate.ambiguous
                            ? "bg-amber-100 text-amber-950"
                            : "bg-violet-100 text-violet-900"
                      }`}
                    >
                      {candidate.alreadyBound
                        ? "Déjà relié"
                        : candidate.ambiguous
                          ? "À confirmer"
                          : "Sûr"}
                    </span>
                  </div>
                  <p className="mt-1 text-[10px] leading-4 text-slate-600">
                    {candidate.reason}
                  </p>

                  {!candidate.alreadyBound && (
                    <div className="mt-2 space-y-1.5">
                      {candidate.requiresManualProductSelection && (
                        <select
                          value={manualProductChoices[candidate.id] || ""}
                          onChange={event =>
                            setManualProductChoices(prev => ({
                              ...prev,
                              [candidate.id]: Number(event.target.value) || 0,
                            }))
                          }
                          aria-label={`Produit cible pour ${candidate.label}`}
                          className="w-full rounded border border-amber-300 bg-amber-50/40 px-2 py-1 text-[11px]"
                        >
                          <option value="">
                            Choisir le produit réel avant conversion…
                          </option>
                          {(catalogue?.products ?? []).map(prod => (
                            <option key={prod.id} value={prod.id}>
                              {prod.name}
                            </option>
                          ))}
                        </select>
                      )}
                      <button
                        type="button"
                        disabled={
                          candidate.requiresManualProductSelection &&
                          !manualProductChoices[candidate.id]
                        }
                        onClick={() => handleConvertCandidate(candidate)}
                        className="w-full rounded-md bg-emerald-700 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        {candidate.requiresManualProductSelection
                          ? "Relier au produit choisi"
                          : `Convertir en ${candidate.suggestedValue}`}
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}

            {detectionResult.unrecognizedInteractive.length > 0 && (
              <details className="rounded-lg border border-slate-200 bg-white p-2 text-[11px]">
                <summary className="cursor-pointer font-bold text-slate-700">
                  {detectionResult.unrecognizedInteractive.length} bouton(s)/lien(s)
                  non reconnus (purement visuels)
                </summary>
                <ul className="mt-1.5 space-y-1 text-[10px] text-slate-600">
                  {detectionResult.unrecognizedInteractive.map(item => (
                    <li key={item.id} className="truncate">
                      &lt;{item.tagName}&gt; « {item.textPreview} » — reste
                      purement visuel
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        )}
      </div>

      {/* Audit list of current bound elements */}
      {auditReport.items.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-3">
          <p className="text-xs font-bold text-slate-900">
            Éléments reliés sur cette page ({auditReport.items.length})
          </p>
          <div className="mt-2 space-y-1.5">
            {auditReport.items.map(item => (
              <div
                key={`${item.index}-${item.label}`}
                className={`rounded-lg border px-2.5 py-2 text-[11px] ${statusToneClass(
                  item.status
                )}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-bold">
                    {item.roleLabel}
                  </span>
                  <span className="shrink-0 text-[10px] font-bold">
                    {item.status === "bound-validated" ? (
                      <CheckCircle2 className="inline h-3.5 w-3.5" />
                    ) : (
                      <AlertTriangle className="inline h-3.5 w-3.5" />
                    )}
                  </span>
                </div>
                {item.reasons.length > 0 && (
                  <p className="mt-1 text-[10px] leading-4">
                    {item.reasons[0]}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
