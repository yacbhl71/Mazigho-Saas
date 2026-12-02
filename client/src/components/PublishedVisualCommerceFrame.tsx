import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useCart } from "@/hooks/useCart";
import { useLocale } from "@/contexts/LocaleContext";
import { useStorePrice } from "@/hooks/useStorePrice";
import {
  buildProductAvailabilitySummary,
  buildProductPromoBadge,
  formatVisualCommercePrice,
  isAllowlistedVisualFontUrl,
  resolveVisualCommerceActionExecution,
  VISUAL_COMMERCE_ATTRS,
  type VisualCommerceCatalogCategory,
  type VisualCommerceCatalogProduct,
} from "@shared/visualCommerceBinding";

export interface PublishedVisualBuilderData {
  html: string;
  css: string;
  commerceEnabled?: boolean;
  metadata?: {
    title?: string;
    description?: string;
    language?: string;
    socialCoverUrl?: string;
    faviconUrl?: string;
    fontUrls?: string[];
  };
}

function escapePublishedMeta(value: unknown) {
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

function safePublishedUrl(value: unknown): string {
  const url = String(value ?? "").trim();
  if (/^https:\/\//i.test(url) || /^\/(?!\/)/.test(url)) return url;
  return "";
}

function setFieldImage(element: Element, imageUrl: string | null | undefined, altText: string) {
  const safeUrl = safePublishedUrl(imageUrl);
  if (element.tagName.toLowerCase() === "img") {
    if (safeUrl) {
      element.setAttribute("src", safeUrl);
    }
    element.setAttribute("alt", altText);
    return;
  }
  const nestedImg = element.querySelector("img");
  if (nestedImg) {
    if (safeUrl) nestedImg.setAttribute("src", safeUrl);
    nestedImg.setAttribute("alt", altText);
    return;
  }
  if (safeUrl && element instanceof HTMLElement) {
    element.style.backgroundImage = `url("${safeUrl.replace(/"/g, "%22")}")`;
    element.style.backgroundSize = "cover";
    element.style.backgroundPosition = "center";
  }
}

function hydrateSingleProductNode(
  node: Element,
  product: VisualCommerceCatalogProduct,
  currencyCode: string,
  locale: string
) {
  node.setAttribute("data-mazigho-hydrated-product-id", String(product.id));
  node.setAttribute("data-mazigho-hydrated-product-slug", product.slug);

  const availability = buildProductAvailabilitySummary(product);
  const badgeText = buildProductPromoBadge(product);

  node
    .querySelectorAll(`[${VISUAL_COMMERCE_ATTRS.field}="product.title"]`)
    .forEach(el => {
      el.textContent = product.name;
    });

  node
    .querySelectorAll(`[${VISUAL_COMMERCE_ATTRS.field}="product.image"]`)
    .forEach(el => {
      setFieldImage(el, product.imageUrl, product.name);
    });

  node
    .querySelectorAll(`[${VISUAL_COMMERCE_ATTRS.field}="product.price"]`)
    .forEach(el => {
      el.textContent = formatVisualCommercePrice(product.price, currencyCode, locale);
    });

  node
    .querySelectorAll(`[${VISUAL_COMMERCE_ATTRS.field}="product.compareAtPrice"]`)
    .forEach(compareEl => {
      if (
        typeof product.compareAtPrice === "number" &&
        product.compareAtPrice > product.price
      ) {
        compareEl.textContent = formatVisualCommercePrice(
          product.compareAtPrice,
          currencyCode,
          locale
        );
        if (compareEl instanceof HTMLElement) compareEl.style.display = "";
      } else {
        compareEl.textContent = "";
        if (compareEl instanceof HTMLElement) compareEl.style.display = "none";
      }
    });

  node
    .querySelectorAll(`[${VISUAL_COMMERCE_ATTRS.field}="product.badge"]`)
    .forEach(badgeEl => {
      badgeEl.textContent = badgeText;
      if (badgeEl instanceof HTMLElement) {
        badgeEl.style.display = badgeText ? "" : "none";
      }
    });

  node
    .querySelectorAll(`[${VISUAL_COMMERCE_ATTRS.field}="product.availability"]`)
    .forEach(availabilityEl => {
      availabilityEl.textContent = availability.label;
      availabilityEl.setAttribute(
        "data-mazigho-in-stock",
        availability.inStock ? "true" : "false"
      );
    });

  const variantTarget = node.querySelector(
    `[${VISUAL_COMMERCE_ATTRS.field}="product.variantSelector"], [${VISUAL_COMMERCE_ATTRS.action}="select-variant"]`
  );
  if (variantTarget) {
    const doc = node.ownerDocument;
    if (product.variants.length === 0) {
      if (variantTarget instanceof HTMLElement) variantTarget.style.display = "none";
      node.removeAttribute("data-mazigho-selected-variant-id");
    } else {
      if (variantTarget instanceof HTMLElement) variantTarget.style.display = "";
      let selectEl: HTMLSelectElement;
      if (variantTarget.tagName.toLowerCase() === "select") {
        selectEl = variantTarget as HTMLSelectElement;
      } else {
        let existingSelect = variantTarget.querySelector("select");
        if (!existingSelect) {
          existingSelect = doc.createElement("select");
          existingSelect.setAttribute(VISUAL_COMMERCE_ATTRS.action, "select-variant");
          existingSelect.setAttribute("aria-label", `Variante pour ${product.name}`);
          existingSelect.style.cssText =
            "width:100%;min-height:38px;padding:6px 10px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;font-size:13px;color:inherit;";
          variantTarget.textContent = "";
          variantTarget.appendChild(existingSelect);
        }
        selectEl = existingSelect;
      }
      selectEl.textContent = "";
      const placeholder = doc.createElement("option");
      placeholder.value = "";
      placeholder.textContent = "Choisir une variante…";
      selectEl.appendChild(placeholder);
      for (const variant of product.variants) {
        const option = doc.createElement("option");
        option.value = String(variant.id);
        const adjusted = product.price + variant.priceAdjustmentCents;
        const stockSuffix = variant.stock <= 0 ? " (Rupture)" : "";
        option.textContent = `${variant.label} — ${formatVisualCommercePrice(adjusted, currencyCode, locale)}${stockSuffix}`;
        if (variant.stock <= 0) option.disabled = true;
        selectEl.appendChild(option);
      }
      node.setAttribute(VISUAL_COMMERCE_ATTRS.variantRequired, "true");
    }
  }

  node
    .querySelectorAll(`[${VISUAL_COMMERCE_ATTRS.action}="add-to-cart"]`)
    .forEach(addButton => {
      if (!availability.inStock) {
        addButton.setAttribute("aria-disabled", "true");
        if (addButton instanceof HTMLButtonElement) addButton.disabled = true;
      } else {
        addButton.removeAttribute("aria-disabled");
        if (addButton instanceof HTMLButtonElement) addButton.disabled = false;
      }
    });

  const viewLinks = node.querySelectorAll(`[${VISUAL_COMMERCE_ATTRS.action}="view-product"]`);
  viewLinks.forEach(link => {
    if (link.tagName.toLowerCase() === "a") {
      link.setAttribute("href", `/produit/${encodeURIComponent(product.slug)}`);
    }
  });
}

function hydrateSingleCategoryNode(
  node: Element,
  category: VisualCommerceCatalogCategory
) {
  node.setAttribute("data-mazigho-hydrated-category-slug", category.slug);

  const titleEl = node.querySelector(`[${VISUAL_COMMERCE_ATTRS.field}="category.title"]`);
  if (titleEl) titleEl.textContent = category.name;

  const descEl = node.querySelector(`[${VISUAL_COMMERCE_ATTRS.field}="category.description"]`);
  if (descEl) descEl.textContent = category.description || "";

  const imageEl = node.querySelector(`[${VISUAL_COMMERCE_ATTRS.field}="category.image"]`);
  if (imageEl) setFieldImage(imageEl, category.imageUrl, category.name);

  if (node.tagName.toLowerCase() === "a") {
    node.setAttribute("href", `/categorie/${encodeURIComponent(category.slug)}`);
  } else {
    const anchor = node.querySelector("a");
    if (anchor) {
      anchor.setAttribute("href", `/categorie/${encodeURIComponent(category.slug)}`);
    }
  }
}

function renderZoneStateNotice(doc: Document, container: Element, message: string, tone: "loading" | "empty" | "error") {
  let notice = container.querySelector('[data-mazigho-zone-state="true"]');
  if (!notice) {
    notice = doc.createElement("p");
    notice.setAttribute("data-mazigho-zone-state", "true");
    notice.setAttribute("role", tone === "error" ? "alert" : "status");
    if (notice instanceof HTMLElement) {
      notice.style.cssText =
        tone === "error"
          ? "padding:14px 16px;border-radius:12px;border:1px solid #fecaca;background:#fef2f2;color:#991b1b;font-size:14px;text-align:center;margin:12px 0;"
          : "padding:16px;border-radius:12px;border:1px dashed #cbd5e1;background:#f8fafc;color:#475569;font-size:14px;text-align:center;margin:12px 0;";
    }
    container.appendChild(notice);
  }
  notice.textContent = message;
}

function clearZoneStateNotice(container: Element) {
  container.querySelectorAll('[data-mazigho-zone-state="true"]').forEach(el => el.remove());
}

/**
 * Hydrates all `data-mazigho-zone` and `data-mazigho-component` nodes inside a
 * target Document while preserving original CSS classes, styles, and layout structure.
 * Uses only safe DOM APIs (textContent, setAttribute, createElement).
 */
export function hydrateVisualCommerceDocument(
  doc: Document,
  options: {
    commerceEnabled: boolean;
    loading: boolean;
    error: boolean;
    products: VisualCommerceCatalogProduct[];
    categories: VisualCommerceCatalogCategory[];
    currencyCode: string;
    locale: string;
    cartItemCount: number;
  }
) {
  // Always sync cart count badges when commerce is enabled
  const countNodes = doc.querySelectorAll(
    `[${VISUAL_COMMERCE_ATTRS.field}="cart.count"], [data-cart-count]`
  );
  countNodes.forEach(node => {
    node.textContent = String(options.commerceEnabled ? options.cartItemCount : 0);
  });

  if (!options.commerceEnabled) return;

  // 1. Hydrate product zones
  const productZones = doc.querySelectorAll(
    `[${VISUAL_COMMERCE_ATTRS.zone}="shop-products"], [${VISUAL_COMMERCE_ATTRS.zone}="shop-featured-products"]`
  );
  productZones.forEach(zone => {
    const zoneType = zone.getAttribute(VISUAL_COMMERCE_ATTRS.zone);
    const categoryFilter = zone.getAttribute(VISUAL_COMMERCE_ATTRS.categorySlug)?.trim();
    const rawLimit = Number(zone.getAttribute(VISUAL_COMMERCE_ATTRS.limit) || "8");
    const limit = Number.isFinite(rawLimit) ? Math.min(24, Math.max(1, Math.floor(rawLimit))) : 8;

    const templateCard = zone.querySelector(
      `[${VISUAL_COMMERCE_ATTRS.component}="product-card"]`
    );
    const cardsHost = templateCard?.parentElement ?? zone;

    if (options.loading) {
      zone.setAttribute("aria-busy", "true");
      renderZoneStateNotice(doc, zone, "Chargement du catalogue de la boutique…", "loading");
      return;
    }
    zone.removeAttribute("aria-busy");

    if (options.error) {
      renderZoneStateNotice(
        doc,
        zone,
        "Impossible de charger le catalogue pour le moment. Veuillez réessayer.",
        "error"
      );
      return;
    }

    let matching = options.products.filter(product => {
      if (categoryFilter && product.categorySlug !== categoryFilter) return false;
      return true;
    });
    if (zoneType === "shop-featured-products") {
      const featured = matching.filter(product => product.featured);
      if (featured.length > 0) matching = featured;
    }
    matching = matching.slice(0, limit);

    if (matching.length === 0) {
      if (templateCard) {
        cardsHost
          .querySelectorAll(`[${VISUAL_COMMERCE_ATTRS.component}="product-card"]`)
          .forEach(card => {
            if (card instanceof HTMLElement) card.style.display = "none";
          });
      }
      renderZoneStateNotice(
        doc,
        zone,
        "Aucun produit actif n’est disponible dans cette sélection pour le moment.",
        "empty"
      );
      return;
    }

    clearZoneStateNotice(zone);

    if (templateCard) {
      // Preserve first card as hidden blueprint on first hydration so re-hydrations stay idempotent
      let blueprint = (zone as Element & { __mazighoCardBlueprint?: Element }).__mazighoCardBlueprint;
      if (!blueprint) {
        blueprint = templateCard.cloneNode(true) as Element;
        if (blueprint instanceof HTMLElement) blueprint.style.display = "";
        (zone as Element & { __mazighoCardBlueprint?: Element }).__mazighoCardBlueprint = blueprint;
      }

      // Remove existing card instances inside cardsHost while preserving sibling non-card elements
      const existingCards = Array.from(cardsHost.children).filter(
        child => child.getAttribute(VISUAL_COMMERCE_ATTRS.component) === "product-card"
      );
      const anchorNextSibling =
        existingCards.length > 0
          ? existingCards[existingCards.length - 1].nextSibling
          : null;
      existingCards.forEach(card => card.remove());

      for (const product of matching) {
        const clone = blueprint.cloneNode(true) as Element;
        hydrateSingleProductNode(clone, product, options.currencyCode, options.locale);
        cardsHost.insertBefore(clone, anchorNextSibling);
      }
    }
  });

  // 2. Hydrate category zones
  const categoryZones = doc.querySelectorAll(
    `[${VISUAL_COMMERCE_ATTRS.zone}="shop-categories"]`
  );
  categoryZones.forEach(zone => {
    const rawLimit = Number(zone.getAttribute(VISUAL_COMMERCE_ATTRS.limit) || "8");
    const limit = Number.isFinite(rawLimit) ? Math.min(24, Math.max(1, Math.floor(rawLimit))) : 8;
    const templateCard = zone.querySelector(
      `[${VISUAL_COMMERCE_ATTRS.component}="category-card"]`
    );
    const cardsHost = templateCard?.parentElement ?? zone;

    if (options.loading) {
      zone.setAttribute("aria-busy", "true");
      renderZoneStateNotice(doc, zone, "Chargement des catégories…", "loading");
      return;
    }
    zone.removeAttribute("aria-busy");

    if (options.error) {
      renderZoneStateNotice(
        doc,
        zone,
        "Impossible de charger les catégories pour le moment.",
        "error"
      );
      return;
    }

    const matching = options.categories.slice(0, limit);
    if (matching.length === 0) {
      if (templateCard) {
        cardsHost
          .querySelectorAll(`[${VISUAL_COMMERCE_ATTRS.component}="category-card"]`)
          .forEach(card => {
            if (card instanceof HTMLElement) card.style.display = "none";
          });
      }
      renderZoneStateNotice(doc, zone, "Aucune catégorie publiée pour le moment.", "empty");
      return;
    }

    clearZoneStateNotice(zone);

    if (templateCard) {
      let blueprint = (zone as Element & { __mazighoCatBlueprint?: Element }).__mazighoCatBlueprint;
      if (!blueprint) {
        blueprint = templateCard.cloneNode(true) as Element;
        if (blueprint instanceof HTMLElement) blueprint.style.display = "";
        (zone as Element & { __mazighoCatBlueprint?: Element }).__mazighoCatBlueprint = blueprint;
      }

      const existingCards = Array.from(cardsHost.children).filter(
        child => child.getAttribute(VISUAL_COMMERCE_ATTRS.component) === "category-card"
      );
      const anchorNextSibling =
        existingCards.length > 0
          ? existingCards[existingCards.length - 1].nextSibling
          : null;
      existingCards.forEach(card => card.remove());

      for (const category of matching) {
        const clone = blueprint.cloneNode(true) as Element;
        hydrateSingleCategoryNode(clone, category);
        cardsHost.insertBefore(clone, anchorNextSibling);
      }
    }
  });

  // 3. Hydrate standalone fixed product detail zones / cards
  const fixedProductNodes = doc.querySelectorAll(
    `[${VISUAL_COMMERCE_ATTRS.zone}="shop-product-detail"], [${VISUAL_COMMERCE_ATTRS.component}="product-card"][${VISUAL_COMMERCE_ATTRS.productId}]`
  );
  fixedProductNodes.forEach(node => {
    const pid = Number(node.getAttribute(VISUAL_COMMERCE_ATTRS.productId) || "0");
    if (!Number.isInteger(pid) || pid <= 0) return;
    const product = options.products.find(item => item.id === pid);
    if (!product) {
      renderZoneStateNotice(
        doc,
        node,
        "Ce produit n’est plus disponible dans cette boutique.",
        "empty"
      );
      return;
    }
    clearZoneStateNotice(node);
    hydrateSingleProductNode(node, product, options.currencyCode, options.locale);
  });
}

export function PublishedVisualCommerceFrame({
  data,
}: {
  data: PublishedVisualBuilderData;
}) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [frameReady, setFrameReady] = useState(false);
  const [, setLocation] = useLocation();
  const { locale } = useLocale();
  const { currencyCode } = useStorePrice();
  const { cart, addToCart } = useCart();
  const totalItems = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const storeAvailability = trpc.storefront.getAvailability.useQuery(undefined, {
    retry: false,
    refetchOnWindowFocus: false,
  });

  const effectiveCommerceEnabled =
    data.commerceEnabled !== false &&
    storeAvailability.data?.commerceEnabled !== false;

  const productsQuery = trpc.products.getAll.useQuery(locale, {
    enabled: effectiveCommerceEnabled,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const categoriesQuery = trpc.categories.getAll.useQuery(locale, {
    enabled: effectiveCommerceEnabled,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const categories: VisualCommerceCatalogCategory[] = useMemo(
    () =>
      (categoriesQuery.data || []).map(cat => ({
        id: cat.id,
        slug: cat.slug,
        name: cat.name,
        description: cat.description ?? null,
        imageUrl: cat.imageUrl ?? null,
      })),
    [categoriesQuery.data]
  );

  const categorySlugById = useMemo(
    () => new Map(categories.map(cat => [cat.id, cat.slug])),
    [categories]
  );

  const products: VisualCommerceCatalogProduct[] = useMemo(
    () =>
      (productsQuery.data || []).map((prod: any) => ({
        id: Number(prod.id),
        slug: String(prod.slug || prod.id),
        name: String(prod.name || ""),
        description: prod.description ?? null,
        price: Number(prod.price || 0),
        compareAtPrice:
          typeof prod.compareAtPrice === "number"
            ? prod.compareAtPrice
            : typeof prod.originalPrice === "number"
              ? prod.originalPrice
              : null,
        stock: Number(prod.stock || 0),
        featured: Boolean(prod.featured),
        showNewBadge: Boolean(prod.showNewBadge),
        categoryId: prod.categoryId ?? null,
        categorySlug:
          prod.categoryId != null
            ? categorySlugById.get(prod.categoryId) ?? null
            : null,
        imageUrl:
          Array.isArray(prod.images) && prod.images.length > 0
            ? typeof prod.images[0] === "string"
              ? prod.images[0]
              : prod.images[0]?.imageUrl ?? null
            : null,
        status: prod.status,
        variants: Array.isArray(prod.variants)
          ? prod.variants.map((variant: any) => ({
              id: Number(variant.id),
              label: String(variant.label || ""),
              priceAdjustmentCents: Number(variant.priceAdjustmentCents || 0),
              stock: Number(variant.stock || 0),
              imageUrl: variant.imageUrl ?? null,
            }))
          : [],
      })),
    [productsQuery.data, categorySlugById]
  );

  const metadata = data.metadata || {
    title: "Votre boutique",
    description: "",
    language: "fr",
    socialCoverUrl: "",
    faviconUrl: "",
  };

  const publishedDocument = useMemo(() => {
    const socialCoverUrl = safePublishedUrl(metadata.socialCoverUrl);
    const faviconUrl = safePublishedUrl(metadata.faviconUrl);
    const metaTags = `${
      metadata.description
        ? `<meta name="description" content="${escapePublishedMeta(metadata.description)}">`
        : ""
    }${
      socialCoverUrl
        ? `<meta property="og:image" content="${escapePublishedMeta(socialCoverUrl)}"><meta name="twitter:card" content="summary_large_image">`
        : ""
    }${
      faviconUrl
        ? `<link rel="icon" href="${escapePublishedMeta(faviconUrl)}">`
        : ""
    }`;

    const safeFontLinks = Array.isArray(metadata.fontUrls)
      ? metadata.fontUrls
          .filter(url => typeof url === "string" && isAllowlistedVisualFontUrl(url))
          .slice(0, 12)
          .map(url => `<link rel="stylesheet" href="${escapePublishedMeta(url)}">`)
          .join("")
      : "";

    return `<!doctype html><html lang="${escapePublishedMeta(
      metadata.language || "fr"
    )}"><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapePublishedMeta(
      metadata.title || "Votre boutique"
    )}</title>${metaTags}${safeFontLinks}<style>*,*::before,*::after{box-sizing:border-box}html,body{margin:0;min-height:100%;font-family:system-ui,sans-serif;overflow-x:hidden}img,video{max-width:100%;height:auto}a{color:inherit}[data-mazigho-action]{cursor:pointer}[data-mazigho-action][aria-disabled="true"]{opacity:.55;cursor:not-allowed}</style><style>${
      data.css
    }</style></head><body>${data.html}</body></html>`;
  }, [data.html, data.css, metadata]);

  const syncIframeHeight = useCallback(() => {
    const iframe = iframeRef.current;
    const doc = iframe?.contentDocument;
    if (!iframe || !doc?.body) return;
    const nextHeight = Math.max(
      window.innerHeight || 720,
      doc.documentElement?.scrollHeight || 0,
      doc.body.scrollHeight || 0
    );
    iframe.style.height = `${nextHeight}px`;
  }, []);

  // Hydrate zones and cart counts whenever frame is ready or catalogue/cart updates
  useEffect(() => {
    if (!frameReady) return;
    const doc = iframeRef.current?.contentDocument;
    if (!doc) return;
    hydrateVisualCommerceDocument(doc, {
      commerceEnabled: effectiveCommerceEnabled,
      loading: productsQuery.isLoading || categoriesQuery.isLoading,
      error: Boolean(productsQuery.isError || categoriesQuery.isError),
      products,
      categories,
      currencyCode: currencyCode || "CHF",
      locale: locale === "fr" ? "fr-CH" : locale,
      cartItemCount: totalItems,
    });
    syncIframeHeight();
  }, [
    frameReady,
    effectiveCommerceEnabled,
    productsQuery.isLoading,
    productsQuery.isError,
    categoriesQuery.isLoading,
    categoriesQuery.isError,
    products,
    categories,
    currencyCode,
    locale,
    totalItems,
    syncIframeHeight,
  ]);

  // Attach controlled event delegation from trusted React parent into sandboxed iframe DOM
  useEffect(() => {
    if (!frameReady) return;
    const doc = iframeRef.current?.contentDocument;
    if (!doc) return;

    const handleChange = (event: Event) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      const variantTrigger = target.closest(
        `[${VISUAL_COMMERCE_ATTRS.action}="select-variant"], [${VISUAL_COMMERCE_ATTRS.field}="product.variantSelector"]`
      );
      if (variantTrigger && target instanceof HTMLSelectElement) {
        const card = target.closest(
          `[${VISUAL_COMMERCE_ATTRS.component}="product-card"], [${VISUAL_COMMERCE_ATTRS.zone}="shop-product-detail"]`
        );
        if (!card) return;
        const selectedVariantId = Number(target.value) || 0;
        if (selectedVariantId > 0) {
          card.setAttribute("data-mazigho-selected-variant-id", String(selectedVariantId));
        } else {
          card.removeAttribute("data-mazigho-selected-variant-id");
        }
        const productId = Number(
          card.getAttribute("data-mazigho-hydrated-product-id") ||
            card.getAttribute(VISUAL_COMMERCE_ATTRS.productId) ||
            "0"
        );
        const product = products.find(item => item.id === productId);
        if (product) {
          const variant = product.variants.find(v => v.id === selectedVariantId);
          card
            .querySelectorAll(`[${VISUAL_COMMERCE_ATTRS.field}="product.price"]`)
            .forEach(priceEl => {
              const effectivePrice = product.price + (variant?.priceAdjustmentCents ?? 0);
              priceEl.textContent = formatVisualCommercePrice(
                effectivePrice,
                currencyCode || "CHF",
                locale === "fr" ? "fr-CH" : locale
              );
            });
          const variantAvailability = variant
            ? variant.stock <= 0
              ? { inStock: false, label: "Rupture de stock" }
              : variant.stock <= 5
                ? { inStock: true, label: `Plus que ${variant.stock} en stock` }
                : { inStock: true, label: "En stock" }
            : buildProductAvailabilitySummary(product);
          card
            .querySelectorAll(`[${VISUAL_COMMERCE_ATTRS.field}="product.availability"]`)
            .forEach(el => {
              el.textContent = variantAvailability.label;
              el.setAttribute(
                "data-mazigho-in-stock",
                variantAvailability.inStock ? "true" : "false"
              );
            });
          card
            .querySelectorAll(`[${VISUAL_COMMERCE_ATTRS.action}="add-to-cart"]`)
            .forEach(addButton => {
              if (!variantAvailability.inStock) {
                addButton.setAttribute("aria-disabled", "true");
                if (addButton instanceof HTMLButtonElement) addButton.disabled = true;
              } else {
                addButton.removeAttribute("aria-disabled");
                if (addButton instanceof HTMLButtonElement) addButton.disabled = false;
              }
            });
          if (variant?.imageUrl) {
            card
              .querySelectorAll(`[${VISUAL_COMMERCE_ATTRS.field}="product.image"]`)
              .forEach(imageEl => {
                setFieldImage(imageEl, variant.imageUrl, `${product.name} — ${variant.label}`);
              });
          }
        }
      }
    };

    const handleClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;

      // 1. Controlled data-mazigho-action handler
      const actionEl = target.closest(`[${VISUAL_COMMERCE_ATTRS.action}]`);
      if (actionEl) {
        const action = actionEl.getAttribute(VISUAL_COMMERCE_ATTRS.action) || "";
        if (action === "select-variant" || action === "update-quantity") return;

        event.preventDefault();
        const card = actionEl.closest(
          `[${VISUAL_COMMERCE_ATTRS.component}="product-card"], [${VISUAL_COMMERCE_ATTRS.zone}="shop-product-detail"]`
        );
        const productSource = actionEl.getAttribute(VISUAL_COMMERCE_ATTRS.productSource);
        const fixedProductId = Number(actionEl.getAttribute(VISUAL_COMMERCE_ATTRS.productId) || "0") || null;
        const cardProductId =
          Number(
            card?.getAttribute("data-mazigho-hydrated-product-id") ||
              card?.getAttribute(VISUAL_COMMERCE_ATTRS.productId) ||
              "0"
          ) || null;
        const selectedVariantId =
          Number(card?.getAttribute("data-mazigho-selected-variant-id") || "0") || null;
        const quantityInput = card?.querySelector(
          `input[${VISUAL_COMMERCE_ATTRS.action}="update-quantity"]`
        ) as HTMLInputElement | null;
        const quantity = Math.max(1, Number(quantityInput?.value || "1") || 1);

        const result = resolveVisualCommerceActionExecution({
          action,
          productSource,
          productId: fixedProductId,
          cardProductId,
          selectedVariantId,
          quantity,
          commerceEnabled: effectiveCommerceEnabled,
          catalogue: products,
        });

        if (!result.ok) {
          if (result.code === "VARIANT_REQUIRED" && card) {
            const selectEl = card.querySelector(
              `select[${VISUAL_COMMERCE_ATTRS.action}="select-variant"], [${VISUAL_COMMERCE_ATTRS.field}="product.variantSelector"] select, select[${VISUAL_COMMERCE_ATTRS.field}="product.variantSelector"]`
            ) as HTMLSelectElement | null;
            selectEl?.focus();
          }
          if (result.code === "COMMERCE_DISABLED") {
            toast.info(result.message);
          } else {
            toast.error(result.message);
          }
          return;
        }

        if (result.kind === "navigate") {
          setLocation(result.to);
          return;
        }

        if (result.kind === "add-to-cart") {
          addToCart(
            result.payload.productId,
            result.payload.productName,
            result.payload.price,
            result.payload.quantity,
            undefined,
            result.payload.imageUrl,
            result.payload.variant
          );
          toast.success(result.message);
        }
        return;
      }

      // 2. Intercept internal links so storefront routes navigate the top-level SPA cleanly
      const anchor = target.closest("a[href]") as HTMLAnchorElement | null;
      if (anchor) {
        const href = anchor.getAttribute("href")?.trim() || "";
        if (href.startsWith("/") && !href.startsWith("//")) {
          event.preventDefault();
          setLocation(href);
        }
      }
    };

    doc.addEventListener("change", handleChange);
    doc.addEventListener("click", handleClick);
    return () => {
      doc.removeEventListener("change", handleChange);
      doc.removeEventListener("click", handleClick);
    };
  }, [
    frameReady,
    effectiveCommerceEnabled,
    products,
    currencyCode,
    locale,
    addToCart,
    setLocation,
  ]);

  return (
    <iframe
      ref={iframeRef}
      title={metadata.title || "Vitrine publiée"}
      srcDoc={publishedDocument}
      sandbox="allow-same-origin"
      onLoad={() => {
        setFrameReady(true);
        syncIframeHeight();
      }}
      className="min-h-screen w-full border-0"
    />
  );
}
