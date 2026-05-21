const cv = require('@techstark/opencv-js');
const Jimp = require('jimp');

let cvReady = null;
function whenCvReady() {
  if (cvReady) return cvReady;
  cvReady = new Promise((resolve) => {
    if (cv.Mat) return resolve();
    cv.onRuntimeInitialized = resolve;
  });
  return cvReady;
}

function orderCorners(pts) {
  const sum = pts.map((p) => p.x + p.y);
  const diff = pts.map((p) => p.y - p.x);
  const tl = pts[sum.indexOf(Math.min(...sum))];
  const br = pts[sum.indexOf(Math.max(...sum))];
  const tr = pts[diff.indexOf(Math.min(...diff))];
  const bl = pts[diff.indexOf(Math.max(...diff))];
  return [tl, tr, br, bl];
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function quadArea(pts) {
  const [a, b, c, d] = pts;
  return Math.abs(
    (a.x * b.y - b.x * a.y) +
      (b.x * c.y - c.x * b.y) +
      (c.x * d.y - d.x * c.y) +
      (d.x * a.y - a.x * d.y),
  ) / 2;
}

function pointsFromMat(mat) {
  const pts = [];
  for (let i = 0; i < mat.rows; i++) {
    pts.push({ x: mat.data32S[i * 2], y: mat.data32S[i * 2 + 1] });
  }
  return pts;
}

function buildPaperMask(src) {
  // Paper = low saturation, high-ish brightness. Cloth/background usually high saturation.
  const rgb = new cv.Mat();
  const hsv = new cv.Mat();
  cv.cvtColor(src, rgb, cv.COLOR_RGBA2RGB);
  cv.cvtColor(rgb, hsv, cv.COLOR_RGB2HSV);

  const channels = new cv.MatVector();
  cv.split(hsv, channels);
  const sat = channels.get(1);
  const val = channels.get(2);

  const lowSat = new cv.Mat();
  const okVal = new cv.Mat();
  cv.threshold(sat, lowSat, 70, 255, cv.THRESH_BINARY_INV);
  cv.threshold(val, okVal, 90, 255, cv.THRESH_BINARY);

  const mask = new cv.Mat();
  cv.bitwise_and(lowSat, okVal, mask);

  const kernel = cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(15, 15));
  cv.morphologyEx(mask, mask, cv.MORPH_CLOSE, kernel);
  cv.morphologyEx(mask, mask, cv.MORPH_OPEN, kernel);
  kernel.delete();

  rgb.delete();
  hsv.delete();
  channels.delete();
  sat.delete();
  val.delete();
  lowSat.delete();
  okVal.delete();
  return mask;
}

function buildEdgeMap(src) {
  const gray = new cv.Mat();
  const filtered = new cv.Mat();
  const edges = new cv.Mat();
  cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);
  cv.bilateralFilter(gray, filtered, 9, 75, 75);
  cv.Canny(filtered, edges, 30, 120);
  const kernel = cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(7, 7));
  cv.morphologyEx(edges, edges, cv.MORPH_CLOSE, kernel);
  cv.dilate(edges, edges, kernel);
  kernel.delete();
  gray.delete();
  filtered.delete();
  return edges;
}

function searchQuadInMask(mask, src) {
  const contours = new cv.MatVector();
  const hierarchy = new cv.Mat();

  try {
    cv.findContours(mask, contours, hierarchy, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);

    const imgArea = src.rows * src.cols;
    const candidates = [];
    for (let i = 0; i < contours.size(); i++) {
      const c = contours.get(i);
      const area = cv.contourArea(c);
      if (area >= imgArea * 0.08) {
        candidates.push({ contour: c, area });
      } else {
        c.delete();
      }
    }
    candidates.sort((a, b) => b.area - a.area);

    let bestQuad = null;
    let bestArea = 0;
    const epsilons = [0.015, 0.02, 0.025, 0.03, 0.04, 0.05];

    for (const cand of candidates.slice(0, 6)) {
      const peri = cv.arcLength(cand.contour, true);
      for (const eps of epsilons) {
        const approx = new cv.Mat();
        cv.approxPolyDP(cand.contour, approx, eps * peri, true);
        if (approx.rows === 4 && cv.isContourConvex(approx)) {
          const pts = pointsFromMat(approx);
          const a = quadArea(pts);
          if (a > bestArea) {
            bestArea = a;
            if (bestQuad) bestQuad.delete();
            bestQuad = approx;
            break;
          }
        }
        approx.delete();
      }
    }

    // Fallback: minimum-area rotated rectangle of the biggest contour
    if (!bestQuad && candidates.length > 0) {
      const rect = cv.minAreaRect(candidates[0].contour);
      const box = cv.RotatedRect.points(rect);
      const pts = box.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y) }));
      candidates.forEach((c) => c.contour.delete());
      return orderCorners(pts);
    }

    candidates.forEach((c) => c.contour.delete());
    if (!bestQuad) return null;

    const pts = pointsFromMat(bestQuad);
    bestQuad.delete();
    return orderCorners(pts);
  } finally {
    contours.delete();
    hierarchy.delete();
  }
}

function findDocumentQuad(src) {
  // 1) Color-based segmentation (paper vs colored background)
  const paperMask = buildPaperMask(src);
  try {
    const corners = searchQuadInMask(paperMask, src);
    if (corners) return corners;
  } finally {
    paperMask.delete();
  }
  // 2) Fallback: edge-based detection
  const edges = buildEdgeMap(src);
  try {
    return searchQuadInMask(edges, src);
  } finally {
    edges.delete();
  }
}

function maskPaperFreeform(src) {
  const paperMask = buildPaperMask(src);
  const contours = new cv.MatVector();
  const hierarchy = new cv.Mat();
  cv.findContours(paperMask, contours, hierarchy, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);

  let largestIdx = -1;
  let largestArea = 0;
  for (let i = 0; i < contours.size(); i++) {
    const a = cv.contourArea(contours.get(i));
    if (a > largestArea) {
      largestArea = a;
      largestIdx = i;
    }
  }

  if (largestIdx < 0) {
    paperMask.delete();
    contours.delete();
    hierarchy.delete();
    return { detected: false, mat: src.clone() };
  }

  // Clean mask: only the largest paper contour, filled
  const cleanMask = cv.Mat.zeros(src.rows, src.cols, cv.CV_8UC1);
  cv.drawContours(cleanMask, contours, largestIdx, new cv.Scalar(255), -1);

  // White canvas, then copy paper pixels from src wherever mask is set
  const white = new cv.Mat(src.rows, src.cols, src.type(), new cv.Scalar(255, 255, 255, 255));
  src.copyTo(white, cleanMask);

  // Crop to the tight bounding box of the paper
  const rect = cv.boundingRect(contours.get(largestIdx));
  const cropped = white.roi(rect).clone();

  white.delete();
  cleanMask.delete();
  paperMask.delete();
  contours.delete();
  hierarchy.delete();
  return { detected: true, mat: cropped };
}

function warpToDocument(src, corners) {
  const [tl, tr, br, bl] = corners;
  const widthTop = distance(tl, tr);
  const widthBottom = distance(bl, br);
  const heightLeft = distance(tl, bl);
  const heightRight = distance(tr, br);

  const targetW = Math.max(Math.round(widthTop), Math.round(widthBottom));
  const targetH = Math.max(Math.round(heightLeft), Math.round(heightRight));

  const srcPts = cv.matFromArray(4, 1, cv.CV_32FC2, [
    tl.x, tl.y, tr.x, tr.y, br.x, br.y, bl.x, bl.y,
  ]);
  const dstPts = cv.matFromArray(4, 1, cv.CV_32FC2, [
    0, 0, targetW - 1, 0, targetW - 1, targetH - 1, 0, targetH - 1,
  ]);

  const M = cv.getPerspectiveTransform(srcPts, dstPts);
  const warped = new cv.Mat();
  cv.warpPerspective(src, warped, M, new cv.Size(targetW, targetH));

  srcPts.delete();
  dstPts.delete();
  M.delete();
  return warped;
}

function rotateToPortrait(mat) {
  if (mat.cols <= mat.rows) return mat;
  const rotated = new cv.Mat();
  cv.rotate(mat, rotated, cv.ROTATE_90_CLOCKWISE);
  mat.delete();
  return rotated;
}

function enhanceScan(warped) {
  const gray = new cv.Mat();
  cv.cvtColor(warped, gray, cv.COLOR_RGBA2GRAY);
  const enhanced = new cv.Mat();
  cv.adaptiveThreshold(
    gray,
    enhanced,
    255,
    cv.ADAPTIVE_THRESH_GAUSSIAN_C,
    cv.THRESH_BINARY,
    15,
    10,
  );
  const rgba = new cv.Mat();
  cv.cvtColor(enhanced, rgba, cv.COLOR_GRAY2RGBA);
  gray.delete();
  enhanced.delete();
  return rgba;
}

function matToPngBuffer(mat) {
  return new Promise((resolve, reject) => {
    new Jimp(mat.cols, mat.rows, (err, image) => {
      if (err) return reject(err);
      image.bitmap.data = Buffer.from(mat.data);
      image.getBuffer(Jimp.MIME_PNG, (e, buf) => (e ? reject(e) : resolve(buf)));
    });
  });
}

/**
 * Detects the document in an image, warps it flat, returns PNG buffer + dimensions.
 * Falls back to the original image if no quadrilateral is found.
 *
 * @param {Buffer} imageBuffer source image bytes (jpg/png/etc.)
 * @param {{ enhance?: boolean, autoRotate?: boolean }} opts
 */
async function scanDocument(imageBuffer, opts = {}) {
  await whenCvReady();
  const { enhance = false, autoRotate = true, mode = 'mask' } = opts;

  const jimpImg = await Jimp.read(imageBuffer);
  jimpImg.background(0xffffffff);

  const MAX_DIM = 2000;
  if (Math.max(jimpImg.bitmap.width, jimpImg.bitmap.height) > MAX_DIM) {
    jimpImg.scaleToFit(MAX_DIM, MAX_DIM);
  }

  const src = cv.matFromImageData({
    data: jimpImg.bitmap.data,
    width: jimpImg.bitmap.width,
    height: jimpImg.bitmap.height,
  });

  let outMat;
  let detected = false;
  try {
    if (mode === 'warp') {
      const corners = findDocumentQuad(src);
      if (corners) {
        detected = true;
        outMat = warpToDocument(src, corners);
      } else {
        outMat = src.clone();
      }
    } else {
      const result = maskPaperFreeform(src);
      detected = result.detected;
      outMat = result.mat;
    }
    if (autoRotate) {
      outMat = rotateToPortrait(outMat);
    }
    if (enhance) {
      const enhanced = enhanceScan(outMat);
      outMat.delete();
      outMat = enhanced;
    }
    const png = await matToPngBuffer(outMat);
    return { png, width: outMat.cols, height: outMat.rows, detected };
  } finally {
    src.delete();
    if (outMat) outMat.delete();
  }
}

/**
 * Detect the 4 paper corners on a (possibly downscaled) copy of the image so
 * the browser can show handles. Returns the scaled image PNG + corners in
 * scaled-image coordinates.
 */
async function prepareForReview(imageBuffer, maxDim = 1400) {
  await whenCvReady();
  const jimpImg = await Jimp.read(imageBuffer);
  if (Math.max(jimpImg.bitmap.width, jimpImg.bitmap.height) > maxDim) {
    jimpImg.scaleToFit(maxDim, maxDim);
  }

  const src = cv.matFromImageData({
    data: jimpImg.bitmap.data,
    width: jimpImg.bitmap.width,
    height: jimpImg.bitmap.height,
  });

  let corners;
  let detected = true;
  try {
    corners = findDocumentQuad(src);
    if (!corners) {
      detected = false;
      const w = src.cols;
      const h = src.rows;
      const m = Math.round(Math.min(w, h) * 0.1);
      corners = [
        { x: m, y: m },
        { x: w - m, y: m },
        { x: w - m, y: h - m },
        { x: m, y: h - m },
      ];
    }
  } finally {
    src.delete();
  }

  const png = await jimpImg.getBufferAsync(Jimp.MIME_PNG);
  return {
    png,
    width: jimpImg.bitmap.width,
    height: jimpImg.bitmap.height,
    corners,
    detected,
  };
}

/**
 * Apply user-confirmed 4 corners to the (already-scaled) image and produce a
 * PDF-ready PNG.
 */
function applyExplicitRotation(mat, deg) {
  const code =
    deg === 90 ? cv.ROTATE_90_CLOCKWISE
    : deg === 180 ? cv.ROTATE_180
    : deg === 270 ? cv.ROTATE_90_COUNTERCLOCKWISE
    : null;
  if (code == null) return mat;
  const out = new cv.Mat();
  cv.rotate(mat, out, code);
  mat.delete();
  return out;
}

async function warpFromCorners(imageBuffer, rawCorners, opts = {}) {
  await whenCvReady();
  const { enhance = false, autoRotate = true, rotate = 0 } = opts;

  const jimpImg = await Jimp.read(imageBuffer);
  const src = cv.matFromImageData({
    data: jimpImg.bitmap.data,
    width: jimpImg.bitmap.width,
    height: jimpImg.bitmap.height,
  });

  const ordered = orderCorners(rawCorners.map((c) => ({ x: c.x, y: c.y })));

  let outMat;
  try {
    outMat = warpToDocument(src, ordered);
    if (autoRotate) outMat = rotateToPortrait(outMat);
    outMat = applyExplicitRotation(outMat, ((rotate % 360) + 360) % 360);
    if (enhance) {
      const e = enhanceScan(outMat);
      outMat.delete();
      outMat = e;
    }
    const png = await matToPngBuffer(outMat);
    return { png, width: outMat.cols, height: outMat.rows };
  } finally {
    src.delete();
    if (outMat) outMat.delete();
  }
}

module.exports = { scanDocument, whenCvReady, prepareForReview, warpFromCorners };
