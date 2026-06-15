const { pdfjsLib, PDFLib } = window;
const { PDFDocument } = PDFLib;

pdfjsLib.GlobalWorkerOptions.workerSrc =
  "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js";

const PDF_RENDER_SCALE = 2;
const MAX_OUTPUT_EDGE = 3600;
const CORNERS = ["tl", "tr", "br", "bl"];
const locale = (navigator.language || "").toLowerCase().startsWith("ja") ? "ja" : "en";
const messages = {
  en: {
    appName: "PDFRectify",
    tagline: "Select the four corners of a PDF page or image to correct perspective distortion.",
    selectFile: "Select PDF/Image",
    exportPdf: "Export PDF",
    settingsAria: "Correction settings",
    pagePanel: "Page",
    notLoaded: "Not loaded",
    prevPage: "Previous page",
    nextPage: "Next page",
    applyAll: "Apply current corners to all pages",
    outputPanel: "Output",
    resolution: "Resolution",
    qualityStandard: "Standard",
    qualityFine: "Fine",
    qualityBest: "Best",
    background: "Background",
    bgWhite: "White",
    bgLightGray: "Light gray",
    bgBlack: "Black",
    statusPanel: "Status",
    initialStatus: "Select a PDF or image.",
    localPanel: "Local processing",
    localProcessing: "Files are not uploaded. Loading, correction, and PDF generation all happen in your browser.",
    editorAria: "Editor",
    dropTitle: "Drag and drop a PDF/image",
    dropHelp: "Or select one from the button above, then move the white handles to the four document corners.",
    previewAria: "Corrected preview",
    previewPanel: "Preview",
    refresh: "Refresh",
    loadingFile: "Loading file.",
    chooseSupportedFile: "Select a PDF or image file.",
    fileLoaded: "{fileName} loaded. Move the white handles to the document corners.",
    loadFailed: "Loading failed.",
    dropSupportedFile: "Drop a PDF or image file.",
    renderingPage: "Rendering page {pageNumber}.",
    editingPage: "Editing page {pageNumber} / {pageCount}.",
    renderPageFailed: "Failed to render the page.",
    applyAllDone: "Applied the current corner ratios to all pages. You can still fine-tune each page.",
    exportingPdf: "Exporting corrected PDF.",
    preparingPage: "Preparing page {pageNumber} / {pageCount}.",
    correctingPage: "Correcting page {pageNumber} / {pageCount}.",
    exportDone: "Exported corrected PDF: {fileName}",
    exportFailed: "Failed to export the PDF. If a page is too large, lower the resolution.",
    cornerTooClose: "The corner positions are too close together. Move the corners farther apart.",
    pngFailed: "Failed to convert the canvas to PNG.",
  },
  ja: {
    appName: "PDFRectify",
    tagline: "PDFのページ四隅を指定して、台形歪みを長方形に補正します。",
    selectFile: "PDF/画像を選択",
    exportPdf: "PDFを書き出し",
    settingsAria: "補正設定",
    pagePanel: "ページ",
    notLoaded: "未読み込み",
    prevPage: "前のページ",
    nextPage: "次のページ",
    applyAll: "現在の四隅を全ページに適用",
    outputPanel: "出力",
    resolution: "解像度",
    qualityStandard: "標準",
    qualityFine: "高精細",
    qualityBest: "最高",
    background: "背景",
    bgWhite: "白",
    bgLightGray: "薄いグレー",
    bgBlack: "黒",
    statusPanel: "状態",
    initialStatus: "PDFまたは画像を選択してください。",
    localPanel: "ローカル処理",
    localProcessing: "ファイルはアップロードされません。読み込み、補正、PDF生成はブラウザ内で完結します。",
    editorAria: "編集画面",
    dropTitle: "PDF/画像をドラッグ＆ドロップ",
    dropHelp: "または上部のボタンから選択し、読み込み後に白いハンドルを書類の4隅へ合わせます。",
    previewAria: "補正プレビュー",
    previewPanel: "プレビュー",
    refresh: "更新",
    loadingFile: "ファイルを読み込んでいます。",
    chooseSupportedFile: "PDFまたは画像ファイルを選択してください。",
    fileLoaded: "{fileName} を読み込みました。四隅の白いハンドルを書類の角へ合わせてください。",
    loadFailed: "読み込みに失敗しました。",
    dropSupportedFile: "PDFまたは画像ファイルをドロップしてください。",
    renderingPage: "ページ {pageNumber} を描画しています。",
    editingPage: "ページ {pageNumber} / {pageCount} を編集中です。",
    renderPageFailed: "ページの描画に失敗しました。",
    applyAllDone: "現在の四隅の比率を全ページへ適用しました。ページごとの微調整もできます。",
    exportingPdf: "補正済みPDFを書き出しています。",
    preparingPage: "ページ {pageNumber} / {pageCount} を準備しています。",
    correctingPage: "ページ {pageNumber} / {pageCount} を補正しています。",
    exportDone: "補正済みPDFを書き出しました: {fileName}",
    exportFailed: "PDFの書き出しに失敗しました。ページが大きすぎる場合は解像度を下げてください。",
    cornerTooClose: "四隅の位置が近すぎます。角を離して指定してください。",
    pngFailed: "CanvasのPNG化に失敗しました。",
  },
};

function t(key, values = {}) {
  const template = messages[locale][key] || messages.en[key] || key;
  return template.replace(/\{(\w+)\}/g, (_, name) => values[name] ?? "");
}

const fileInput = document.querySelector("#fileInput");
const exportButton = document.querySelector("#exportButton");
const prevPageButton = document.querySelector("#prevPage");
const nextPageButton = document.querySelector("#nextPage");
const pageStatus = document.querySelector("#pageStatus");
const applyAllButton = document.querySelector("#applyAllButton");
const previewButton = document.querySelector("#previewButton");
const qualitySelect = document.querySelector("#qualitySelect");
const backgroundSelect = document.querySelector("#backgroundSelect");
const statusText = document.querySelector("#statusText");
const stage = document.querySelector("#stage");
const sourceCanvas = document.querySelector("#sourceCanvas");
const previewCanvas = document.querySelector("#previewCanvas");
const overlay = document.querySelector("#cornerOverlay");
const selectionPolygon = document.querySelector("#selectionPolygon");
const emptyState = document.querySelector("#emptyState");
const handles = [...document.querySelectorAll(".handle")];

const edges = {
  top: document.querySelector("#edgeTop"),
  right: document.querySelector("#edgeRight"),
  bottom: document.querySelector("#edgeBottom"),
  left: document.querySelector("#edgeLeft"),
};

applyTranslations();

let state = {
  fileName: "rectified.pdf",
  fileType: null,
  pdf: null,
  imageBitmap: null,
  pageCount: 0,
  pageNumber: 1,
  selectedCorner: "tl",
  globalCornerRatios: null,
  pages: new Map(),
  isBusy: false,
};

fileInput.addEventListener("change", handleFileSelect);
prevPageButton.addEventListener("click", () => goToPage(state.pageNumber - 1));
nextPageButton.addEventListener("click", () => goToPage(state.pageNumber + 1));
applyAllButton.addEventListener("click", applyCurrentCornersToAllPages);
previewButton.addEventListener("click", updatePreview);
exportButton.addEventListener("click", exportRectifiedPdf);
qualitySelect.addEventListener("change", updatePreview);
backgroundSelect.addEventListener("change", updatePreview);
window.addEventListener("resize", scheduleOverlayUpdate);

if ("ResizeObserver" in window) {
  const overlayResizeObserver = new ResizeObserver(scheduleOverlayUpdate);
  overlayResizeObserver.observe(stage);
  overlayResizeObserver.observe(sourceCanvas);
}

window.addEventListener("dragover", preventDefaultFileDrop);
window.addEventListener("drop", preventDefaultFileDrop);
stage.addEventListener("dragenter", handleDragEnter);
stage.addEventListener("dragover", handleDragOver);
stage.addEventListener("dragleave", handleDragLeave);
stage.addEventListener("drop", handleDrop);

handles.forEach((handle) => {
  handle.addEventListener("pointerdown", (event) => {
    if (!currentPage()) return;
    state.selectedCorner = handle.dataset.corner;
    handle.setPointerCapture(event.pointerId);
    dragCorner(event);

    const move = (moveEvent) => dragCorner(moveEvent);
    const up = () => {
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", up);
      handle.removeEventListener("pointercancel", up);
      updatePreview();
    };

    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", up);
    handle.addEventListener("pointercancel", up);
  });
});

async function handleFileSelect(event) {
  const [file] = event.target.files;
  await loadFile(file);
}

async function loadFile(file) {
  if (!file) return;

  setBusy(true, t("loadingFile"));
  clearError();

  try {
    resetStateForFile(file);

    if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
      state.fileType = "pdf";
      const data = await file.arrayBuffer();
      state.pdf = await pdfjsLib.getDocument({ data }).promise;
      state.pageCount = state.pdf.numPages;
      await renderPdfPage(1);
    } else if (file.type.startsWith("image/")) {
      state.fileType = "image";
      const bitmap = await createImageBitmap(file);
      state.imageBitmap = bitmap;
      state.pageCount = 1;
      renderImagePage(bitmap);
    } else {
      throw new Error(t("chooseSupportedFile"));
    }

    state.pageNumber = 1;
    drawCurrentPage();
    updateControls();
    updatePreview({ force: true });
    setStatus(t("fileLoaded", { fileName: file.name }));
  } catch (error) {
    console.error(error);
    showError(error.message || t("loadFailed"));
  } finally {
    setBusy(false);
  }
}

function preventDefaultFileDrop(event) {
  if (![...event.dataTransfer?.types || []].includes("Files")) return;
  event.preventDefault();
  if (event.type === "drop") {
    stage.classList.remove("drag-over");
  }
}

function handleDragEnter(event) {
  if (!hasSupportedDropFile(event)) return;
  event.preventDefault();
  stage.classList.add("drag-over");
}

function handleDragOver(event) {
  if (!hasSupportedDropFile(event)) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = "copy";
  stage.classList.add("drag-over");
}

function handleDragLeave(event) {
  if (stage.contains(event.relatedTarget)) return;
  stage.classList.remove("drag-over");
}

async function handleDrop(event) {
  if (![...event.dataTransfer?.types || []].includes("Files")) return;
  event.preventDefault();
  stage.classList.remove("drag-over");
  const [file] = event.dataTransfer.files;
  if (!isSupportedFile(file)) {
    showError(t("dropSupportedFile"));
    return;
  }
  await loadFile(file);
}

function hasSupportedDropFile(event) {
  const files = event.dataTransfer?.files;
  if (!files || files.length === 0) {
    return [...event.dataTransfer?.types || []].includes("Files");
  }

  const [file] = files;
  return isSupportedFile(file);
}

function isSupportedFile(file) {
  if (!file) return false;
  return file.type === "application/pdf" || file.type.startsWith("image/") || file.name.toLowerCase().endsWith(".pdf");
}

function resetStateForFile(file) {
  state.fileName = file.name.replace(/\.[^.]+$/, "") + "-rectified.pdf";
  state.pdf = null;
  state.imageBitmap = null;
  state.pageCount = 0;
  state.pageNumber = 1;
  state.globalCornerRatios = null;
  state.pages = new Map();
  sourceCanvas.getContext("2d").clearRect(0, 0, sourceCanvas.width, sourceCanvas.height);
  previewCanvas.getContext("2d").clearRect(0, 0, previewCanvas.width, previewCanvas.height);
}

async function goToPage(pageNumber) {
  if (state.isBusy || pageNumber < 1 || pageNumber > state.pageCount) return;
  setBusy(true, t("renderingPage", { pageNumber }));
  try {
    if (state.fileType === "pdf" && !state.pages.has(pageNumber)) {
      await renderPdfPage(pageNumber);
    }
    state.pageNumber = pageNumber;
    drawCurrentPage();
    updateControls();
    updatePreview({ force: true });
    setStatus(t("editingPage", { pageNumber, pageCount: state.pageCount }));
  } catch (error) {
    console.error(error);
    showError(t("renderPageFailed"));
  } finally {
    setBusy(false);
  }
}

async function renderPdfPage(pageNumber) {
  const page = await state.pdf.getPage(pageNumber);
  const viewport = page.getViewport({ scale: PDF_RENDER_SCALE });
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);

  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvasContext: context, viewport }).promise;

  state.pages.set(pageNumber, {
    canvas,
    corners: state.globalCornerRatios
      ? cornersFromRatios(state.globalCornerRatios, canvas.width, canvas.height)
      : defaultCorners(canvas.width, canvas.height),
  });
}

function renderImagePage(bitmap) {
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(bitmap, 0, 0);
  state.pages.set(1, {
    canvas,
    corners: defaultCorners(canvas.width, canvas.height),
  });
}

function drawCurrentPage() {
  const page = currentPage();
  if (!page) return;

  sourceCanvas.width = page.canvas.width;
  sourceCanvas.height = page.canvas.height;
  sourceCanvas.getContext("2d").drawImage(page.canvas, 0, 0);
  sourceCanvas.style.display = "block";
  overlay.style.display = "block";
  emptyState.style.display = "none";
  updateOverlay();
}

function defaultCorners(width, height) {
  return {
    tl: { x: 0, y: 0 },
    tr: { x: width, y: 0 },
    br: { x: width, y: height },
    bl: { x: 0, y: height },
  };
}

function resetCurrentCorners() {
  const page = currentPage();
  if (!page) return;
  page.corners = defaultCorners(page.canvas.width, page.canvas.height);
  updateOverlay();
  updatePreview();
}

function applyCurrentCornersToAllPages() {
  const page = currentPage();
  if (!page) return;

  state.globalCornerRatios = CORNERS.reduce((result, corner) => {
    result[corner] = {
      x: page.corners[corner].x / page.canvas.width,
      y: page.corners[corner].y / page.canvas.height,
    };
    return result;
  }, {});

  for (let pageNumber = 1; pageNumber <= state.pageCount; pageNumber += 1) {
    const target = state.pages.get(pageNumber);
    if (!target) continue;
    if (pageNumber === state.pageNumber) continue;
    target.corners = cornersFromRatios(state.globalCornerRatios, target.canvas.width, target.canvas.height);
  }

  updateOverlay();
  updatePreview();
  setStatus(t("applyAllDone"));
}

function cornersFromRatios(ratios, width, height) {
  return CORNERS.reduce((result, corner) => {
    result[corner] = {
      x: ratios[corner].x * width,
      y: ratios[corner].y * height,
    };
    return result;
  }, {});
}

function updateOverlay() {
  const page = currentPage();
  const rect = sourceCanvas.getBoundingClientRect();
  const stageRect = stage.getBoundingClientRect();
  if (!page || rect.width === 0 || rect.height === 0) return;

  const displayCorners = CORNERS.reduce((result, corner) => {
    result[corner] = canvasToStagePoint(page.corners[corner], rect, stageRect, page.canvas);
    return result;
  }, {});

  const points = CORNERS.map((corner) => `${displayCorners[corner].x},${displayCorners[corner].y}`).join(" ");
  selectionPolygon.setAttribute("points", points);

  setLine(edges.top, displayCorners.tl, displayCorners.tr);
  setLine(edges.right, displayCorners.tr, displayCorners.br);
  setLine(edges.bottom, displayCorners.br, displayCorners.bl);
  setLine(edges.left, displayCorners.bl, displayCorners.tl);

  handles.forEach((handle) => {
    const point = displayCorners[handle.dataset.corner];
    handle.setAttribute("cx", point.x);
    handle.setAttribute("cy", point.y);
  });
}

let overlayUpdateScheduled = false;

function scheduleOverlayUpdate() {
  if (overlayUpdateScheduled) return;
  overlayUpdateScheduled = true;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      overlayUpdateScheduled = false;
      updateOverlay();
    });
  });
}

function setLine(line, from, to) {
  line.setAttribute("x1", from.x);
  line.setAttribute("y1", from.y);
  line.setAttribute("x2", to.x);
  line.setAttribute("y2", to.y);
}

function canvasToStagePoint(point, canvasRect, stageRect, canvas) {
  return {
    x: canvasRect.left - stageRect.left + (point.x / canvas.width) * canvasRect.width,
    y: canvasRect.top - stageRect.top + (point.y / canvas.height) * canvasRect.height,
  };
}

function pointerToCanvasPoint(event, { requireInside = true } = {}) {
  const page = currentPage();
  if (!page) return null;

  const rect = sourceCanvas.getBoundingClientRect();
  const outside =
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom;

  if (requireInside && outside) {
    return null;
  }

  return {
    x: clamp(((event.clientX - rect.left) / rect.width) * page.canvas.width, 0, page.canvas.width),
    y: clamp(((event.clientY - rect.top) / rect.height) * page.canvas.height, 0, page.canvas.height),
  };
}

function dragCorner(event) {
  const page = currentPage();
  const point = pointerToCanvasPoint(event, { requireInside: false });
  if (!page || !point) return;
  page.corners[state.selectedCorner] = point;
  updateOverlay();
}

async function updatePreview({ force = false } = {}) {
  const page = currentPage();
  if (!page || (state.isBusy && !force)) return;

  await new Promise((resolve) => requestAnimationFrame(resolve));
  const output = rectifyPage(page, {
    quality: Number(qualitySelect.value),
    background: backgroundSelect.value,
    maxEdge: 1100,
  });

  previewCanvas.width = output.width;
  previewCanvas.height = output.height;
  previewCanvas.getContext("2d").drawImage(output, 0, 0);
  scheduleOverlayUpdate();
}

async function exportRectifiedPdf() {
  if (!state.pageCount || state.isBusy) return;
  setBusy(true, t("exportingPdf"));

  try {
    const pdf = await PDFDocument.create();
    const quality = Number(qualitySelect.value);
    const background = backgroundSelect.value;

    for (let pageNumber = 1; pageNumber <= state.pageCount; pageNumber += 1) {
      if (state.fileType === "pdf" && !state.pages.has(pageNumber)) {
        setStatus(t("preparingPage", { pageNumber, pageCount: state.pageCount }));
        await renderPdfPage(pageNumber);
      }

      const pageData = state.pages.get(pageNumber);
      setStatus(t("correctingPage", { pageNumber, pageCount: state.pageCount }));
      await yieldToBrowser();
      const rectified = rectifyPage(pageData, {
        quality,
        background,
        maxEdge: MAX_OUTPUT_EDGE,
      });

      const imageBytes = await canvasToPngBytes(rectified);
      const pngImage = await pdf.embedPng(imageBytes);
      const page = pdf.addPage([pngImage.width, pngImage.height]);
      page.drawImage(pngImage, {
        x: 0,
        y: 0,
        width: pngImage.width,
        height: pngImage.height,
      });
    }

    const bytes = await pdf.save();
    downloadBlob(new Blob([bytes], { type: "application/pdf" }), state.fileName);
    setStatus(t("exportDone", { fileName: state.fileName }));
  } catch (error) {
    console.error(error);
    showError(t("exportFailed"));
  } finally {
    setBusy(false);
  }
}

function rectifyPage(page, options) {
  const source = page.canvas;
  const corners = page.corners;
  const targetSize = getTargetSize(corners, options.quality, options.maxEdge);
  const output = document.createElement("canvas");
  output.width = targetSize.width;
  output.height = targetSize.height;

  const sourceContext = source.getContext("2d", { willReadFrequently: true });
  const sourceData = sourceContext.getImageData(0, 0, source.width, source.height);
  const outputContext = output.getContext("2d", { willReadFrequently: true });
  const outputData = outputContext.createImageData(output.width, output.height);
  const matrix = computeHomography(
    [
      { x: 0, y: 0 },
      { x: output.width - 1, y: 0 },
      { x: output.width - 1, y: output.height - 1 },
      { x: 0, y: output.height - 1 },
    ],
    [corners.tl, corners.tr, corners.br, corners.bl],
  );
  const bg = hexToRgb(options.background);

  for (let y = 0; y < output.height; y += 1) {
    for (let x = 0; x < output.width; x += 1) {
      const mapped = applyHomography(matrix, x, y);
      const color = sampleBilinear(sourceData, source.width, source.height, mapped.x, mapped.y, bg);
      const index = (y * output.width + x) * 4;
      outputData.data[index] = color.r;
      outputData.data[index + 1] = color.g;
      outputData.data[index + 2] = color.b;
      outputData.data[index + 3] = 255;
    }
  }

  outputContext.putImageData(outputData, 0, 0);
  return output;
}

function getTargetSize(corners, quality, maxEdge) {
  const top = distance(corners.tl, corners.tr);
  const bottom = distance(corners.bl, corners.br);
  const left = distance(corners.tl, corners.bl);
  const right = distance(corners.tr, corners.br);
  let width = Math.max(40, Math.round(Math.max(top, bottom) * quality));
  let height = Math.max(40, Math.round(Math.max(left, right) * quality));
  const scale = Math.min(1, maxEdge / Math.max(width, height));

  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

function computeHomography(from, to) {
  const equations = [];
  const values = [];

  for (let i = 0; i < 4; i += 1) {
    const source = from[i];
    const target = to[i];
    equations.push([source.x, source.y, 1, 0, 0, 0, -source.x * target.x, -source.y * target.x]);
    values.push(target.x);
    equations.push([0, 0, 0, source.x, source.y, 1, -source.x * target.y, -source.y * target.y]);
    values.push(target.y);
  }

  const result = solveLinearSystem(equations, values);
  return [result[0], result[1], result[2], result[3], result[4], result[5], result[6], result[7], 1];
}

function solveLinearSystem(matrix, values) {
  const size = values.length;
  const augmented = matrix.map((row, index) => [...row, values[index]]);

  for (let column = 0; column < size; column += 1) {
    let pivotRow = column;
    for (let row = column + 1; row < size; row += 1) {
      if (Math.abs(augmented[row][column]) > Math.abs(augmented[pivotRow][column])) {
        pivotRow = row;
      }
    }

    [augmented[column], augmented[pivotRow]] = [augmented[pivotRow], augmented[column]];

    const pivot = augmented[column][column];
    if (Math.abs(pivot) < 1e-10) {
      throw new Error(t("cornerTooClose"));
    }

    for (let col = column; col <= size; col += 1) {
      augmented[column][col] /= pivot;
    }

    for (let row = 0; row < size; row += 1) {
      if (row === column) continue;
      const factor = augmented[row][column];
      for (let col = column; col <= size; col += 1) {
        augmented[row][col] -= factor * augmented[column][col];
      }
    }
  }

  return augmented.map((row) => row[size]);
}

function applyHomography(matrix, x, y) {
  const denominator = matrix[6] * x + matrix[7] * y + matrix[8];
  return {
    x: (matrix[0] * x + matrix[1] * y + matrix[2]) / denominator,
    y: (matrix[3] * x + matrix[4] * y + matrix[5]) / denominator,
  };
}

function sampleBilinear(image, width, height, x, y, background) {
  if (x < 0 || y < 0 || x > width || y > height) {
    return background;
  }

  const boundedX = clamp(x, 0, width - 1);
  const boundedY = clamp(y, 0, height - 1);
  const x0 = Math.floor(boundedX);
  const y0 = Math.floor(boundedY);
  const x1 = Math.min(width - 1, x0 + 1);
  const y1 = Math.min(height - 1, y0 + 1);
  const dx = boundedX - x0;
  const dy = boundedY - y0;

  const c00 = getPixel(image.data, width, x0, y0);
  const c10 = getPixel(image.data, width, x1, y0);
  const c01 = getPixel(image.data, width, x0, y1);
  const c11 = getPixel(image.data, width, x1, y1);

  return {
    r: interpolate(c00.r, c10.r, c01.r, c11.r, dx, dy),
    g: interpolate(c00.g, c10.g, c01.g, c11.g, dx, dy),
    b: interpolate(c00.b, c10.b, c01.b, c11.b, dx, dy),
  };
}

function getPixel(data, width, x, y) {
  const index = (y * width + x) * 4;
  return {
    r: data[index],
    g: data[index + 1],
    b: data[index + 2],
  };
}

function interpolate(c00, c10, c01, c11, dx, dy) {
  const top = c00 * (1 - dx) + c10 * dx;
  const bottom = c01 * (1 - dx) + c11 * dx;
  return Math.round(top * (1 - dy) + bottom * dy);
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function hexToRgb(hex) {
  const normalized = hex.replace("#", "");
  const value = Number.parseInt(normalized, 16);
  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255,
  };
}

function canvasToPngBytes(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(async (blob) => {
      if (!blob) {
        reject(new Error(t("pngFailed")));
        return;
      }
      resolve(new Uint8Array(await blob.arrayBuffer()));
    }, "image/png");
  });
}

function downloadBlob(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function updateControls() {
  const loaded = state.pageCount > 0;
  prevPageButton.disabled = !loaded || state.pageNumber <= 1 || state.isBusy;
  nextPageButton.disabled = !loaded || state.pageNumber >= state.pageCount || state.isBusy;
  applyAllButton.disabled = !loaded || state.pageCount <= 1 || state.isBusy;
  previewButton.disabled = !loaded || state.isBusy;
  exportButton.disabled = !loaded || state.isBusy;
  pageStatus.textContent = loaded ? `${state.pageNumber} / ${state.pageCount}` : t("notLoaded");
}

function currentPage() {
  return state.pages.get(state.pageNumber);
}

function setBusy(isBusy, message = "") {
  state.isBusy = isBusy;
  updateControls();
  if (message) setStatus(message);
  scheduleOverlayUpdate();
}

function setStatus(message) {
  statusText.textContent = message;
  statusText.classList.remove("error");
  scheduleOverlayUpdate();
}

function showError(message) {
  statusText.textContent = message;
  statusText.classList.add("error");
  scheduleOverlayUpdate();
}

function clearError() {
  statusText.classList.remove("error");
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function yieldToBrowser() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

updateControls();

function applyTranslations() {
  document.documentElement.lang = locale;
  document.title = t("appName");

  document.querySelectorAll("[data-i18n]").forEach((element) => {
    element.textContent = t(element.dataset.i18n);
  });

  document.querySelectorAll("[data-i18n-title]").forEach((element) => {
    element.title = t(element.dataset.i18nTitle);
  });

  document.querySelectorAll("[data-i18n-aria-label]").forEach((element) => {
    element.setAttribute("aria-label", t(element.dataset.i18nAriaLabel));
  });
}
