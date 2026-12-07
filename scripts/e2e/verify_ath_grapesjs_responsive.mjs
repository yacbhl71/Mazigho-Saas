#!/usr/bin/env node
/**
 * Vérification Playwright du rendu réel dans l'iframe GrapesJS du constructeur
 * indépendant (Association familiale ATH VAHLOUL) sur les 5 profils responsive :
 * 1440px, 1024px, 768px, 414px et 320px.
 *
 * Variables d'environnement optionnelles :
 * - ATH_BUILDER_URL (défaut: http://localhost:3000/constructeur-sites)
 * - ATH_SESSION_COOKIE (valeur du cookie app_session_id si authentification requise)
 * - ATH_SCREENSHOT_DIR (dossier de sortie des captures PNG, si renseigné)
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

function loadPlaywright() {
  const candidates = [
    "playwright",
    "/usr/local/share/bun-global/node_modules/playwright",
  ];
  for (const candidate of candidates) {
    try {
      return require(candidate);
    } catch {
      // try next candidate
    }
  }
  throw new Error("Playwright introuvable (installez 'playwright' ou utilisez l'image E2E).");
}

const PRESETS = [
  { id: "desktop", expectedWidth: 1440, expectedCardCols: 3, expectedFooterCols: 4 },
  { id: "tablet-landscape", expectedWidth: 1024, expectedCardCols: 3, expectedFooterCols: 4 },
  { id: "tablet-portrait", expectedWidth: 768, expectedCardCols: 2, expectedFooterCols: 2 },
  { id: "wide-phone", expectedWidth: 414, expectedCardCols: 1, expectedFooterCols: 1 },
  { id: "narrow-phone", expectedWidth: 320, expectedCardCols: 1, expectedFooterCols: 1 },
];

async function main() {
  const { chromium } = loadPlaywright();
  const builderUrl = process.env.ATH_BUILDER_URL || "http://localhost:3000/constructeur-sites";
  const sessionCookie = process.env.ATH_SESSION_COOKIE || "";
  const screenshotDir = process.env.ATH_SCREENSHOT_DIR || "";

  if (screenshotDir) {
    fs.mkdirSync(screenshotDir, { recursive: true });
  }

  const parsedUrl = new URL(builderUrl);
  const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
  const context = await browser.newContext({ viewport: { width: 1680, height: 1100 } });

  if (sessionCookie) {
    await context.addCookies([
      {
        name: "app_session_id",
        value: sessionCookie,
        domain: parsedUrl.hostname,
        path: "/",
        httpOnly: true,
        sameSite: "Lax",
      },
    ]);
  }

  const page = await context.newPage();
  await page.goto(builderUrl, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("iframe.gjs-frame", { timeout: 25000 });
  await page.waitForTimeout(2000);

  const dismissBanner = page
    .locator('button[aria-label="Fermer"], button:has-text("Refuser"), button:has-text("Accepter")')
    .first();
  if (await dismissBanner.isVisible().catch(() => false)) {
    await dismissBanner.click().catch(() => {});
    await page.waitForTimeout(250);
  }

  await page.waitForFunction(
    () => {
      const f = document.querySelector("iframe.gjs-frame");
      return (
        f &&
        f.contentDocument &&
        f.contentDocument.querySelectorAll('[data-site-visual-card="true"]').length >= 3
      );
    },
    { timeout: 20000 }
  );

  const report = {};
  const failures = [];

  for (const preset of PRESETS) {
    await page.selectOption('select[aria-label="Format d\'écran précis"]', preset.id);
    await page.waitForTimeout(700);

    const metrics = await page.evaluate(() => {
      const iframe = document.querySelector("iframe.gjs-frame");
      const doc = iframe.contentDocument;
      const win = iframe.contentWindow;
      const cvCanvas = document.querySelector(".gjs-cv-canvas");
      const frameWrapper = document.querySelector(".gjs-frame-wrapper");
      const canvasFrames = document.querySelector(".gjs-cv-canvas__frames");

      let zoomScale = 1;
      let cssTransform = "none";
      if (canvasFrames) {
        cssTransform = getComputedStyle(canvasFrames).transform;
        const match = cssTransform.match(/^matrix\(([^,]+),/);
        if (match) zoomScale = Number(parseFloat(match[1]).toFixed(4));
      }

      const iframeRect = iframe.getBoundingClientRect();
      const frameWrapperRect = frameWrapper ? frameWrapper.getBoundingClientRect() : null;
      const cvCanvasRect = cvCanvas ? cvCanvas.getBoundingClientRect() : null;
      const docEl = doc.documentElement;
      const bodyRect = doc.body.getBoundingClientRect();

      const grid = doc.querySelector('[data-site-card-grid-items="true"]');
      const gridRect = grid ? grid.getBoundingClientRect() : null;
      const cards = Array.from(doc.querySelectorAll('[data-site-visual-card="true"]'));

      const cardDetails = cards.map((card, idx) => {
        const r = card.getBoundingClientRect();
        const img = card.querySelector("img");
        const imgR = img ? img.getBoundingClientRect() : null;
        const txt = card.querySelector("[data-site-card-text]");
        const txtR = txt ? txt.getBoundingClientRect() : null;
        return {
          index: idx,
          widthPx: Number(r.width.toFixed(1)),
          heightPx: Number(r.height.toFixed(1)),
          visualWidthAfterZoomPx: Number((r.width * zoomScale).toFixed(1)),
          leftPx: Number(r.left.toFixed(1)),
          rightPx: Number(r.right.toFixed(1)),
          exceedsIframeViewport: r.right > win.innerWidth + 0.5 || r.width > win.innerWidth + 0.5,
          imgHeightPx: imgR ? Number(imgR.height.toFixed(1)) : 0,
          mediaToTextGapPx: imgR && txtR ? Number((txtR.top - imgR.bottom).toFixed(1)) : null,
        };
      });

      const firstRowTop = cards.length
        ? Math.min(...cards.map((c) => c.getBoundingClientRect().top))
        : 0;
      const cardsRenderedCols = cards.filter(
        (c) => Math.abs(c.getBoundingClientRect().top - firstRowTop) < 5
      ).length;

      const footer = doc.querySelector('[data-site-block="footer"]');
      const footerRect = footer ? footer.getBoundingClientRect() : null;
      const footerGrid =
        footer?.querySelector(".ath-footer-grid") ??
        footer?.querySelector(":scope > div > div:first-child");
      const footerBottom =
        footer?.querySelector(".ath-footer-bottom") ??
        footer?.querySelector(":scope > div > div:last-child");
      const footerColNodes = footerGrid ? Array.from(footerGrid.children) : [];
      const footerFirstTop = footerColNodes.length
        ? Math.min(...footerColNodes.map((n) => n.getBoundingClientRect().top))
        : 0;
      const footerRenderedCols = footerColNodes.filter(
        (n) => Math.abs(n.getBoundingClientRect().top - footerFirstTop) < 5
      ).length;

      let hasConcatenatedFooterLinks = false;
      for (const col of footerColNodes) {
        const colLinks = Array.from(col.querySelectorAll("a")).map((a) =>
          a.getBoundingClientRect()
        );
        for (let i = 1; i < colLinks.length; i += 1) {
          if (Math.abs(colLinks[i].top - colLinks[i - 1].top) < 4) {
            hasConcatenatedFooterLinks = true;
          }
        }
      }

      let maxChildRightPx = 0;
      for (const el of Array.from(doc.body.querySelectorAll("*"))) {
        const r = el.getBoundingClientRect();
        if (r.right > maxChildRightPx) maxChildRightPx = r.right;
      }

      return {
        windowInnerWidth: win.innerWidth,
        iframeDocumentRealWidthPx: Number(bodyRect.width.toFixed(1)),
        gjsCvCanvasWidthPx: cvCanvasRect ? Number(cvCanvasRect.width.toFixed(1)) : null,
        renderedElementRects: {
          iframeElRenderedWidthPx: Number(iframeRect.width.toFixed(1)),
          frameWrapperRenderedWidthPx: frameWrapperRect
            ? Number(frameWrapperRect.width.toFixed(1))
            : null,
          frameWrapperStyleWidth: frameWrapper ? frameWrapper.style.width : null,
          cardGridRenderedWidthPx: gridRect ? Number(gridRect.width.toFixed(1)) : null,
          footerRenderedWidthPx: footerRect ? Number(footerRect.width.toFixed(1)) : null,
        },
        documentMetrics: {
          scrollWidth: docEl.scrollWidth,
          clientWidth: docEl.clientWidth,
        },
        grapesJsZoom: {
          zoomPercent: Math.round(zoomScale * 100),
          zoomScale,
          cssTransform,
        },
        columns: {
          cardsRenderedCols,
          cardsGridTemplateColumns: grid ? win.getComputedStyle(grid).gridTemplateColumns : null,
          footerRenderedCols,
          footerGridTemplateColumns: footerGrid
            ? win.getComputedStyle(footerGrid).gridTemplateColumns
            : null,
        },
        cards: cardDetails,
        horizontalOverflow: {
          scrollMinusClientPx: docEl.scrollWidth - docEl.clientWidth,
          scrollMinusInnerWidthPx: docEl.scrollWidth - win.innerWidth,
          maxChildRightPx: Number(maxChildRightPx.toFixed(1)),
          hasRealHorizontalOverflow:
            docEl.scrollWidth > docEl.clientWidth ||
            docEl.scrollWidth > win.innerWidth ||
            cardDetails.some((c) => c.exceedsIframeViewport),
        },
        footer: {
          hasConcatenatedFooterLinks,
          footerBottomDisplay: footerBottom ? win.getComputedStyle(footerBottom).display : null,
        },
      };
    });

    report[preset.id] = metrics;

    if (metrics.windowInnerWidth !== preset.expectedWidth) {
      failures.push(
        `${preset.id}: window.innerWidth=${metrics.windowInnerWidth} !== ${preset.expectedWidth}`
      );
    }
    if (metrics.horizontalOverflow.hasRealHorizontalOverflow) {
      failures.push(`${preset.id}: débordement horizontal détecté`);
    }
    if (metrics.columns.cardsRenderedCols !== preset.expectedCardCols) {
      failures.push(
        `${preset.id}: colonnes cartes=${metrics.columns.cardsRenderedCols} !== ${preset.expectedCardCols}`
      );
    }
    if (metrics.columns.footerRenderedCols !== preset.expectedFooterCols) {
      failures.push(
        `${preset.id}: colonnes footer=${metrics.columns.footerRenderedCols} !== ${preset.expectedFooterCols}`
      );
    }
    if (metrics.footer.hasConcatenatedFooterLinks) {
      failures.push(`${preset.id}: liens du footer concaténés sur une même ligne`);
    }
    for (const card of metrics.cards) {
      if (card.widthPx > preset.expectedWidth) {
        failures.push(
          `${preset.id}: carte #${card.index} largeur=${card.widthPx}px > ${preset.expectedWidth}px`
        );
      }
      if (card.mediaToTextGapPx !== null && Math.abs(card.mediaToTextGapPx) > 1) {
        failures.push(
          `${preset.id}: carte #${card.index} écart image/texte=${card.mediaToTextGapPx}px`
        );
      }
    }

    if (screenshotDir) {
      const canvasHost = page.locator(".gjs-editor-cont");
      await page.evaluate(() => {
        const f = document.querySelector("iframe.gjs-frame");
        f.contentDocument
          .querySelector('[data-site-card-grid="true"]')
          ?.scrollIntoView({ block: "start" });
      });
      await page.waitForTimeout(300);
      await canvasHost.screenshot({
        path: path.join(screenshotDir, `ath-${preset.expectedWidth}-cards.png`),
      });

      await page.evaluate(() => {
        const f = document.querySelector("iframe.gjs-frame");
        f.contentDocument
          .querySelector('[data-site-block="footer"]')
          ?.scrollIntoView({ block: "end" });
      });
      await page.waitForTimeout(300);
      await canvasHost.screenshot({
        path: path.join(screenshotDir, `ath-${preset.expectedWidth}-footer.png`),
      });
    }
  }

  await browser.close();
  console.log(JSON.stringify({ ok: failures.length === 0, failures, report }, null, 2));
  if (failures.length > 0) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
