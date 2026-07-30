// Structural detection of a Rubik's cube FACE in a camera frame - pure image
// processing, no ML (see docs/rubik/PLAN.md).
//
// This replaces the earlier two-stage saturation-blob approach
// (locateCube.js + a greedy 3x3 split). That approach detected the cube via a
// PHOTOMETRIC signal - "the highly saturated region is the cube" - which fails
// in practice because saturation is shared with skin, hair, warm-toned
// backgrounds and wooden doors: real debug screenshots showed the located box
// swallowing the hand and face, with sample points landing on the background
// and reading as red. The distinguishing feature of a cube face is not its
// COLOR but its GEOMETRY: nine similar-sized squares arranged in a regular 3x3
// lattice with even spacing. Nothing else in a cluttered frame has that
// structure, so detecting the structure directly is both the detector AND the
// clutter rejector in one, and needs no fixed on-screen guide box.
//
// Pipeline:
//   1. findQuadCandidates - per-channel Canny -> contours -> approxPolyDP quad
//      test -> minAreaRect geometry. Every square-ish blob in the frame.
//   2. findLattice - RANSAC/voting over candidate pairs: hypothesize a lattice
//      basis (u, v) from an adjacent pair, snap all candidates to it, keep the
//      hypothesis whose best 3x3 window contains the most inliers. Random
//      background squares don't fall on one regular lattice, so they score low.
//   3. warpFace - perspective-warp the detected face to a canonical square so
//      each cell can be sampled at its true center even when the face is held
//      at an angle (no fronto-parallel assumption).

let cvPromise = null;

// Lazy-loads opencv.js (a ~15MB asm.js/WASM build) only when actually
// entering the scan flow, not on initial page load.
export function loadOpenCv() {
  if (!cvPromise) {
    cvPromise = import("@techstark/opencv-js").then(async (mod) => {
      // The default export's shape varies by build: sometimes it's already
      // the ready cv object, sometimes a Promise that resolves to it, and
      // sometimes a not-yet-ready Emscripten module object that needs an
      // onRuntimeInitialized callback. Checking only the last two cases
      // silently hangs forever when the export is actually a Promise.
      let cvModule = mod.default ?? mod;
      if (cvModule instanceof Promise) {
        cvModule = await cvModule;
      }
      if (cvModule.Mat) return cvModule;
      return new Promise((resolve) => {
        cvModule.onRuntimeInitialized = () => resolve(cvModule);
      });
    });
  }
  return cvPromise;
}

// ---------------------------------------------------------------------------
// Stage 1: square candidate extraction
// ---------------------------------------------------------------------------

// Returns [{cx, cy, size}] for every square-ish shape in the frame. `size` is
// the side length in pixels. Deliberately permissive (keeps false positives
// like keyboard keys, tiles, a watch face) - stage 2's lattice fit is what
// rejects those, so being greedy here only costs a little compute, whereas
// being too strict here can drop a real sticker and break the 3x3.
export function findQuadCandidates(cv, imageData, opts = {}) {
  const frameArea = imageData.width * imageData.height;
  const {
    minAreaFrac = 0.0015, // a sticker seen small/at a distance is still bigger than this
    maxAreaFrac = 0.2, // rules out the whole-face outline / a hand-sized blob
    minSquareness = 0.6, // min(w,h)/max(w,h) of the min-area rect
    minRectFill = 0.7, // contourArea / (w*h) - a real filled square nearly fills its box; a thin edge loop or L-shape doesn't
    dedupeFrac = 0.4, // merge centers closer than this * size (Canny gives nested inner+outer edges of the same sticker)
  } = opts;

  const src = cv.matFromImageData(imageData);
  const channels = new cv.MatVector();
  const edges = new cv.Mat();
  const dilated = new cv.Mat();
  const kernel = cv.Mat.ones(3, 3, cv.CV_8U);
  const contours = new cv.MatVector();
  const hierarchy = new cv.Mat();
  const perChannelMats = [];

  const candidates = [];
  try {
    // Per-channel Canny OR-combined: a blue sticker's RGB2GRAY luminance can
    // land almost exactly on the dark grout/background luminance even though
    // they're nowhere near each other in color, producing zero edge on a
    // single grayscale pass and silently dropping that cell. Running Canny per
    // channel and OR-ing catches an edge that's strong in ANY channel.
    cv.split(src, channels);
    for (let c = 0; c < 3; c++) {
      const blurred = new cv.Mat();
      const channelEdges = new cv.Mat();
      cv.GaussianBlur(channels.get(c), blurred, new cv.Size(5, 5), 0);
      cv.Canny(blurred, channelEdges, 50, 150);
      blurred.delete();
      if (c === 0) channelEdges.copyTo(edges);
      else cv.bitwise_or(edges, channelEdges, edges);
      perChannelMats.push(channelEdges);
    }
    cv.dilate(edges, dilated, kernel);
    // RETR_LIST (every contour at every nesting level): when the grid lines
    // connect into one blob, each sticker survives as an inner HOLE contour,
    // which RETR_EXTERNAL would discard - RETR_LIST keeps both the holes and
    // any separated sticker outlines, so we get the 9 squares either way.
    cv.findContours(dilated, contours, hierarchy, cv.RETR_LIST, cv.CHAIN_APPROX_SIMPLE);

    const minArea = frameArea * minAreaFrac;
    const maxArea = frameArea * maxAreaFrac;

    for (let i = 0; i < contours.size(); i++) {
      const cnt = contours.get(i);
      const area = cv.contourArea(cnt);
      if (area < minArea || area > maxArea) {
        cnt.delete();
        continue;
      }
      // Quad test: a sticker approximates to ~4 vertices. Allow up to 6 for
      // perspective foreshortening / rounded corners / edge noise, but require
      // convexity so genuinely non-quad shapes are rejected.
      const approx = new cv.Mat();
      const peri = cv.arcLength(cnt, true);
      cv.approxPolyDP(cnt, approx, 0.05 * peri, true);
      const verts = approx.rows;
      const convex = cv.isContourConvex(approx);
      approx.delete();
      if (verts < 4 || verts > 6 || !convex) {
        cnt.delete();
        continue;
      }
      // minAreaRect gives numerically stable center + side lengths for a
      // rotated square, independent of exactly how many vertices approxPolyDP
      // landed on.
      const rr = cv.minAreaRect(cnt);
      cnt.delete();
      const w = rr.size.width;
      const h = rr.size.height;
      if (w <= 0 || h <= 0) continue;
      const squareness = Math.min(w, h) / Math.max(w, h);
      if (squareness < minSquareness) continue;
      const rectFill = area / (w * h);
      if (rectFill < minRectFill) continue;
      candidates.push({ cx: rr.center.x, cy: rr.center.y, size: (w + h) / 2 });
    }
  } finally {
    src.delete();
    channels.delete();
    perChannelMats.forEach((m) => m.delete());
    edges.delete();
    dilated.delete();
    kernel.delete();
    contours.delete();
    hierarchy.delete();
  }

  // Dedupe near-coincident detections (inner + outer edge of the same
  // sticker), keeping the larger. Sort big-first so the survivor is the outer.
  candidates.sort((a, b) => b.size - a.size);
  const deduped = [];
  for (const c of candidates) {
    const dup = deduped.some((d) => Math.hypot(d.cx - c.cx, d.cy - c.cy) < c.size * dedupeFrac);
    if (!dup) deduped.push(c);
  }
  return deduped;
}

// ---------------------------------------------------------------------------
// Stage 2: 3x3 lattice fit (RANSAC / voting)
// ---------------------------------------------------------------------------

// Solves [u v] * [a b]^T = d for the lattice coordinates (a, b) of a point at
// pixel offset d from the origin, given basis column vectors u and v.
function latticeCoords(u, v, dx, dy) {
  const det = u.x * v.y - v.x * u.y;
  if (Math.abs(det) < 1e-6) return null;
  return {
    a: (v.y * dx - v.x * dy) / det,
    b: (-u.y * dx + u.x * dy) / det,
  };
}

// Given 9 grid points in arbitrary order, returns them row-major (top row
// left->right, then middle, then bottom) purely from their pixel positions -
// robust to whichever sign/orientation the lattice basis happened to take.
function toRowMajor(points) {
  const byY = [...points].sort((a, b) => a.y - b.y);
  const rows = [byY.slice(0, 3), byY.slice(3, 6), byY.slice(6, 9)];
  return rows.map((r) => r.sort((a, b) => a.x - b.x)).flat();
}

// Finds the best regular 3x3 lattice among the candidate squares. Returns
// { points, corners, cellSize, score } or null if no confident grid is found.
//
// For every ordered pair of candidates that could be adjacent cells, the
// vector between them is taken as one basis vector u, its perpendicular
// (both signs) as v, and ALL candidates are projected into that lattice and
// snapped to integer coordinates. Candidates landing near an integer node are
// inliers. The 3x3 window containing the most inliers scores the hypothesis;
// the best hypothesis across all pairs wins. A real face contributes 9 inliers
// on one lattice; scattered background squares never do, which is exactly why
// this rejects the hand/desk/keyboard that the old saturation blob swallowed.
export function findLattice(candidates, opts = {}) {
  const {
    minStepFrac = 0.75, // adjacent-cell spacing is at least this * sticker size...
    maxStepFrac = 1.7, //  ...and at most this (sticker + grout gap, with margin)
    inlierFrac = 0.4, // a candidate is "on" a node if within this * size of it
    minScore = 6, // need at least this many of the 9 cells backed by a real square
  } = opts;

  const n = candidates.length;
  if (n < minScore) return null;

  let best = null; // { score, resid, pts9 }

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      const A = candidates[i];
      const B = candidates[j];
      const u = { x: B.cx - A.cx, y: B.cy - A.cy };
      const len = Math.hypot(u.x, u.y);
      const ms = (A.size + B.size) / 2;
      if (len < ms * minStepFrac || len > ms * maxStepFrac) continue;

      for (const sign of [1, -1]) {
        const v = { x: -u.y * sign, y: u.x * sign }; // perpendicular, same length
        const tol = ms * inlierFrac;

        // Snap every candidate to the nearest integer node of this lattice.
        const occ = new Map(); // "a,b" -> { cand, res }
        for (const C of candidates) {
          const lc = latticeCoords(u, v, C.cx - A.cx, C.cy - A.cy);
          if (!lc) continue;
          const ra = Math.round(lc.a);
          const rb = Math.round(lc.b);
          const px = A.cx + ra * u.x + rb * v.x;
          const py = A.cy + ra * u.y + rb * v.y;
          const res = Math.hypot(C.cx - px, C.cy - py);
          if (res > tol) continue;
          const key = `${ra},${rb}`;
          const prev = occ.get(key);
          if (!prev || res < prev.res) occ.set(key, { cand: C, res, ra, rb });
        }
        if (occ.size < minScore) continue;

        // Best 3x3 window: try each occupied node as each of the 9 window
        // positions (the grid's own top-left cell may itself be empty).
        const nodes = [...occ.values()];
        for (const node of nodes) {
          for (let di = 0; di < 3; di++) {
            for (let dj = 0; dj < 3; dj++) {
              const a0 = node.ra - dj;
              const b0 = node.rb - di;
              let score = 0;
              let resid = 0;
              const pts9 = [];
              for (let r = 0; r < 3; r++) {
                for (let c = 0; c < 3; c++) {
                  const a = a0 + c;
                  const b = b0 + r;
                  const hit = occ.get(`${a},${b}`);
                  if (hit) {
                    score += 1;
                    resid += hit.res;
                    pts9.push({ x: hit.cand.cx, y: hit.cand.cy });
                  } else {
                    // interpolate a missing cell from the lattice
                    pts9.push({ x: A.cx + a * u.x + b * v.x, y: A.cy + a * u.y + b * v.y });
                  }
                }
              }
              if (
                score >= minScore &&
                (!best || score > best.score || (score === best.score && resid < best.resid))
              ) {
                best = { score, resid, pts9 };
              }
            }
          }
        }
      }
    }
  }

  if (!best) return null;

  const points = toRowMajor(best.pts9);
  // Outer face corners: extend half a cell out from the corner cell centers,
  // using the on-screen cell vectors derived from the sorted grid itself.
  const colVec = { x: (points[2].x - points[0].x) / 4, y: (points[2].y - points[0].y) / 4 }; // half a cell horizontally
  const rowVec = { x: (points[6].x - points[0].x) / 4, y: (points[6].y - points[0].y) / 4 }; // half a cell vertically
  const TL = { x: points[0].x - colVec.x - rowVec.x, y: points[0].y - colVec.y - rowVec.y };
  const TR = { x: points[2].x + colVec.x - rowVec.x, y: points[2].y + colVec.y - rowVec.y };
  const BR = { x: points[8].x + colVec.x + rowVec.x, y: points[8].y + colVec.y + rowVec.y };
  const BL = { x: points[6].x - colVec.x + rowVec.x, y: points[6].y - colVec.y + rowVec.y };
  const cellSize = Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y) || Math.hypot(colVec.x, colVec.y) * 2;

  return { points, corners: [TL, TR, BR, BL], cellSize, score: best.score };
}

// Convenience: full detection in one call. Returns
// { points, corners, cellSize, quadCount, score } or null.
export function detectFace(cv, imageData, opts = {}) {
  const candidates = findQuadCandidates(cv, imageData, opts);
  const lattice = findLattice(candidates, opts);
  if (!lattice) return null;
  return {
    points: lattice.points,
    corners: lattice.corners,
    cellSize: lattice.cellSize,
    quadCount: candidates.length,
    score: lattice.score,
  };
}

// ---------------------------------------------------------------------------
// Stage 3: perspective warp for sampling
// ---------------------------------------------------------------------------

// Warps the quadrilateral `corners` ([TL, TR, BR, BL] in image pixels) to a
// canonical `outSize` x `outSize` square and returns it as an ImageData-like
// object. Sampling a regular 3x3 grid on this canonical square hits each
// sticker's true center regardless of how the face was tilted in the original
// frame - the fronto-parallel correction the old fixed-grid sampling lacked.
export function warpFace(cv, imageData, corners, outSize = 300) {
  const [TL, TR, BR, BL] = corners;
  const src = cv.matFromImageData(imageData);
  const dst = new cv.Mat();
  const srcTri = cv.matFromArray(4, 1, cv.CV_32FC2, [TL.x, TL.y, TR.x, TR.y, BR.x, BR.y, BL.x, BL.y]);
  const dstTri = cv.matFromArray(4, 1, cv.CV_32FC2, [0, 0, outSize, 0, outSize, outSize, 0, outSize]);
  const M = cv.getPerspectiveTransform(srcTri, dstTri);
  try {
    cv.warpPerspective(src, dst, M, new cv.Size(outSize, outSize), cv.INTER_LINEAR, cv.BORDER_REPLICATE);
    // src came from matFromImageData => CV_8UC4 (RGBA); warp preserves it.
    return {
      data: new Uint8ClampedArray(dst.data),
      width: outSize,
      height: outSize,
    };
  } finally {
    src.delete();
    dst.delete();
    srcTri.delete();
    dstTri.delete();
    M.delete();
  }
}

// The 9 sample-point centers (row-major) of a regular 3x3 grid on an
// `outSize` square, plus the per-cell size - for feeding a warped face into
// classifyGridColors.
export function canonicalGrid(outSize = 300) {
  const cell = outSize / 3;
  const points = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      points.push({ x: (c + 0.5) * cell, y: (r + 0.5) * cell });
    }
  }
  return { points, cellSize: cell };
}
