import html2canvas from "html2canvas";
import jsPDF from "jspdf";

/**
 * Collects DOM-level safe break points (top/bottom edges of cards, table rows, sections)
 * mapped into html2canvas pixel coordinates, so multi-page slicing breaks BETWEEN
 * cards/rows instead of cutting text or card headers in half.
 */
function collectSafeDomBreaks(element, scaleY) {
  const rootRect = element.getBoundingClientRect();
  const candidates = element.querySelectorAll(
    ".card, .patient-view-header, tr, .pdf-section, .row > [class*='col-']"
  );
  const breaks = new Set([0]);
  candidates.forEach((node) => {
    const rect = node.getBoundingClientRect();
    if (rect.height < 8 || rect.width < 20) return;
    const topPx = Math.round((rect.top - rootRect.top) * scaleY);
    const bottomPx = Math.round((rect.bottom - rootRect.top) * scaleY);
    if (topPx > 20) breaks.add(topPx);
    if (bottomPx > 20) breaks.add(bottomPx);
  });
  return Array.from(breaks).sort((a, b) => a - b);
}

/**
 * Fallback whitespace-row scanner when no DOM break falls within the target band.
 */
function findCleanBreakY(ctx, width, targetY, totalHeight, searchBand = 120) {
  const minY = Math.max(20, Math.floor(targetY - searchBand));
  const maxY = Math.min(totalHeight - 1, Math.floor(targetY + 8));
  if (minY >= maxY) return Math.min(targetY, totalHeight);

  const sampleHeight = maxY - minY + 1;
  const imgData = ctx.getImageData(0, minY, width, sampleHeight).data;

  let bestY = targetY;
  let bestScore = -1;
  const stepX = 4;

  for (let row = 0; row < sampleHeight; row++) {
    let whitePixels = 0;
    let totalSampled = 0;
    const rowOffset = row * width * 4;
    for (let x = 0; x < width; x += stepX) {
      const idx = rowOffset + x * 4;
      const r = imgData[idx];
      const g = imgData[idx + 1];
      const b = imgData[idx + 2];
      if (r >= 242 && g >= 242 && b >= 242) {
        whitePixels++;
      }
      totalSampled++;
    }
    const whiteness = totalSampled > 0 ? whitePixels / totalSampled : 0;
    const distPenalty = Math.abs(minY + row - targetY) * 0.00015;
    const score = whiteness - distPenalty;
    if (score > bestScore) {
      bestScore = score;
      bestY = minY + row;
    }
  }

  return bestY;
}

/**
 * Checks whether a sliced canvas page is completely blank white (> 99.8% white pixels)
 * so blank sheets are never sent to Print Preview or Download PDF.
 */
function isSliceBlank(ctx, width, height) {
  if (width <= 0 || height <= 0) return true;
  const imgData = ctx.getImageData(0, 0, width, height).data;
  const stepX = 8;
  const stepY = 8;
  let nonWhite = 0;
  let sampled = 0;
  for (let y = 0; y < height; y += stepY) {
    const rowOffset = y * width * 4;
    for (let x = 0; x < width; x += stepX) {
      const idx = rowOffset + x * 4;
      if (imgData[idx] < 245 || imgData[idx + 1] < 245 || imgData[idx + 2] < 245) {
        nonWhite++;
      }
      sampled++;
    }
  }
  return sampled > 0 && nonWhite / sampled < 0.002;
}

/**
 * Captures `element` by cloning it into an un-scrolled top-left container (100% immune
 * to modal scroll position and window.scrollY), then slices into clean A4 page JPEGs.
 */
async function captureElementAsA4Pages(element, options = {}) {
  const {
    marginMm = 8,
    singlePageFitThreshold = 1.18,
  } = options;

  const origWidth = Math.max(element.offsetWidth || 0, element.scrollWidth || 0, 960);

  // Clone into a fresh off-screen container anchored at top:0 so modal scroll & window.scrollY
  // NEVER push the top of the report into blank white space.
  const cloneHost = document.createElement("div");
  cloneHost.style.position = "absolute";
  cloneHost.style.top = "0";
  cloneHost.style.left = "-99999px";
  cloneHost.style.width = `${origWidth}px`;
  cloneHost.style.background = "#ffffff";
  cloneHost.style.overflow = "visible";
  cloneHost.style.height = "auto";
  cloneHost.style.maxHeight = "none";
  cloneHost.style.zIndex = "-1";
  cloneHost.setAttribute("aria-hidden", "true");

  const cloneEl = element.cloneNode(true);
  cloneEl.classList.add("pdf-scale");
  cloneEl.style.width = `${origWidth}px`;
  cloneEl.style.maxHeight = "none";
  cloneEl.style.height = "auto";
  cloneEl.style.overflow = "visible";
  cloneEl.style.margin = "0";
  cloneHost.appendChild(cloneEl);
  document.body.appendChild(cloneHost);

  let canvas;
  let domBreaks = [];
  try {
    // Allow layout to settle on the cloned tree
    await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));

    const captureW = Math.max(cloneEl.scrollWidth, cloneEl.offsetWidth, origWidth);
    const captureH = Math.max(cloneEl.scrollHeight, cloneEl.offsetHeight, 100);

    canvas = await html2canvas(cloneEl, {
      scale: 2,
      useCORS: true,
      allowTaint: false,
      x: 0,
      y: 0,
      scrollX: 0,
      scrollY: 0,
      width: captureW,
      height: captureH,
      windowWidth: captureW,
      windowHeight: captureH,
      backgroundColor: "#ffffff",
      logging: false,
      ignoreElements: (el) => {
        if (!el) return false;
        if (el.getAttribute && el.getAttribute("data-html2canvas-ignore") === "true") return true;
        if (el.classList && el.classList.contains("no-print")) return true;
        if (el.tagName === "BUTTON") return true;
        if (el.tagName === "A" && el.classList && el.classList.contains("btn")) return true;
        return false;
      },
    });

    const scaleY = captureH > 0 ? canvas.height / captureH : 2;
    domBreaks = collectSafeDomBreaks(cloneEl, scaleY);
  } finally {
    if (cloneHost.parentNode) {
      cloneHost.parentNode.removeChild(cloneHost);
    }
  }

  const pageWidthMm = 210;
  const pageHeightMm = 297;
  const printableWidthMm = pageWidthMm - marginMm * 2;
  const printableHeightMm = pageHeightMm - marginMm * 2;
  const a4Aspect = printableHeightMm / printableWidthMm;

  const canvasWidth = canvas.width;
  const canvasHeight = canvas.height;
  const singlePageHeightPx = Math.floor(canvasWidth * a4Aspect);

  const pageImages = [];

  if (canvasHeight <= singlePageHeightPx * singlePageFitThreshold) {
    pageImages.push({
      dataUrl: canvas.toDataURL("image/jpeg", 0.96),
      widthPx: canvasWidth,
      heightPx: canvasHeight,
    });
  } else {
    const fullCtx = canvas.getContext("2d", { willReadFrequently: true });
    let currentY = 0;

    while (currentY < canvasHeight) {
      const remaining = canvasHeight - currentY;
      let sliceHeight;

      if (remaining <= singlePageHeightPx * 1.03) {
        sliceHeight = remaining;
      } else {
        const idealEndY = currentY + singlePageHeightPx;
        const minAllowedY = currentY + Math.floor(singlePageHeightPx * 0.45);

        // Prefer a clean DOM element boundary (card/row edge) just above idealEndY
        let chosenEndY = null;
        for (let i = domBreaks.length - 1; i >= 0; i--) {
          const b = domBreaks[i];
          if (b <= idealEndY && b >= minAllowedY) {
            chosenEndY = b;
            break;
          }
        }

        if (chosenEndY === null) {
          chosenEndY = findCleanBreakY(fullCtx, canvasWidth, idealEndY, canvasHeight, 140);
        }

        sliceHeight = Math.max(Math.floor(singlePageHeightPx * 0.35), chosenEndY - currentY);
        if (currentY + sliceHeight > canvasHeight) {
          sliceHeight = canvasHeight - currentY;
        }
      }

      const sliceCanvas = document.createElement("canvas");
      sliceCanvas.width = canvasWidth;
      sliceCanvas.height = sliceHeight;
      const sliceCtx = sliceCanvas.getContext("2d", { willReadFrequently: true });
      sliceCtx.fillStyle = "#ffffff";
      sliceCtx.fillRect(0, 0, canvasWidth, sliceHeight);
      sliceCtx.drawImage(
        canvas,
        0,
        currentY,
        canvasWidth,
        sliceHeight,
        0,
        0,
        canvasWidth,
        sliceHeight
      );

      if (!isSliceBlank(sliceCtx, canvasWidth, sliceHeight)) {
        pageImages.push({
          dataUrl: sliceCanvas.toDataURL("image/jpeg", 0.96),
          widthPx: canvasWidth,
          heightPx: sliceHeight,
        });
      }
      currentY += sliceHeight;
    }
  }

  return { pageImages, marginMm, pageWidthMm, pageHeightMm, printableWidthMm, printableHeightMm };
}

/**
 * Downloads any DOM ref element as a clean, multi-page A4 PDF without slicing through
 * card headers or text lines.
 */
export async function downloadElementAsPdf(element, filename = "report.pdf", options = {}) {
  if (!element) return;

  const {
    pageImages,
    marginMm,
    printableWidthMm,
    printableHeightMm,
  } = await captureElementAsA4Pages(element, options);

  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });

  pageImages.forEach((page, index) => {
    if (index > 0) {
      pdf.addPage();
    }
    const aspect = page.heightPx / page.widthPx;
    let drawW = printableWidthMm;
    let drawH = drawW * aspect;

    if (drawH > printableHeightMm) {
      drawH = printableHeightMm;
      drawW = drawH / aspect;
    }

    const offsetX = marginMm + (printableWidthMm - drawW) / 2;
    pdf.addImage(page.dataUrl, "JPEG", offsetX, marginMm, drawW, drawH, undefined, "FAST");
  });

  pdf.save(filename.endsWith(".pdf") ? filename : `${filename}.pdf`);
}

/**
 * Prints any DOM ref element cleanly across A4 pages with zero blank pages
 * (renders into an off-screen full-size A4 iframe and awaits image decoding before print()).
 */
export async function printElementAsPdf(element, options = {}) {
  if (!element) return;

  const { title = document.title || "GKS Rehab Portal Report" } = options;
  const {
    pageImages,
    marginMm,
    printableWidthMm,
    printableHeightMm,
  } = await captureElementAsA4Pages(element, options);

  const safeTitle = String(title).replace(/[<>&"]/g, "");

  return new Promise((resolve) => {
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.left = "-10000px";
    iframe.style.top = "0";
    iframe.style.width = "210mm";
    iframe.style.height = "297mm";
    iframe.style.border = "0";
    iframe.style.opacity = "0.01";
    iframe.style.pointerEvents = "none";
    iframe.setAttribute("aria-hidden", "true");
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow.document;
    doc.open();
    doc.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${safeTitle}</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 0;
    }
    * {
      box-sizing: border-box;
    }
    html, body {
      margin: 0;
      padding: 0;
      width: 210mm;
      background: #ffffff;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .print-pdf-page {
      width: 210mm;
      height: 296mm;
      padding: ${marginMm}mm;
      margin: 0 auto;
      background: #ffffff;
      display: flex;
      align-items: flex-start;
      justify-content: center;
      overflow: hidden;
      page-break-after: always;
      break-after: page;
    }
    .print-pdf-page:last-child {
      page-break-after: auto;
      break-after: auto;
    }
    .print-pdf-page img {
      max-width: ${printableWidthMm}mm;
      max-height: ${printableHeightMm - 1}mm;
      width: auto;
      height: auto;
      display: block;
      object-fit: contain;
    }
  </style>
</head>
<body>
  ${pageImages
    .map((p) => `<div class="print-pdf-page"><img src="${p.dataUrl}" alt="Report Page" /></div>`)
    .join("")}
</body>
</html>`);
    doc.close();

    const cleanup = () => {
      setTimeout(() => {
        if (iframe.parentNode) {
          iframe.parentNode.removeChild(iframe);
        }
      }, 1500);
      resolve();
    };

    const imgs = Array.from(doc.querySelectorAll("img"));
    let printTriggered = false;

    const triggerPrint = () => {
      if (printTriggered) return;
      printTriggered = true;
      setTimeout(() => {
        try {
          iframe.contentWindow.focus();
          iframe.contentWindow.onafterprint = cleanup;
          iframe.contentWindow.print();
          setTimeout(cleanup, 60000);
        } catch (err) {
          console.error("Print trigger error:", err);
          cleanup();
        }
      }, 200);
    };

    Promise.all(
      imgs.map((img) =>
        typeof img.decode === "function"
          ? img.decode().catch(() => {})
          : new Promise((res) => {
              if (img.complete) return res();
              img.onload = res;
              img.onerror = res;
            })
      )
    ).then(triggerPrint);

    setTimeout(triggerPrint, 1200);
  });
}
