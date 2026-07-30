// Sticker color classification from a camera frame's HSV values. Deliberately
// separate from gridDetect.js (finding the grid is pure geometry, classifying
// a cell's color is pure photometry) - see docs/rubik/PLAN.md "Quyết định bổ
// sung" for why HSV + median sampling replaced the original RGB
// color-distance idea (ported the idea, not the code, from idootop/MigicCube).
//
// The hue/saturation/value bands below are a REASONABLE STARTING DEFAULT for
// a generic Rubik's cube palette, not a calibrated fit to any specific cube -
// PLAN.md already flags that real calibration against the user's physical
// cube + actual lighting is still needed (this module's `thresholds` param
// exists specifically so that calibration can override these without
// touching the algorithm). OpenCV's H range is [0,180], S/V are [0,255].
export const DEFAULT_HSV_THRESHOLDS = {
  whiteMaxSat: 60,
  whiteMinVal: 140,
  minSat: 60, // below this, a non-white sample is too washed out to trust its hue
  minVal: 40, // below this, a sample is too dark to trust its hue (near-black)
  hueBands: [
    { color: "red", ranges: [[0, 8], [170, 180]] },
    { color: "orange", ranges: [[9, 20]] },
    { color: "yellow", ranges: [[21, 34]] },
    { color: "green", ranges: [[35, 85]] },
    { color: "blue", ranges: [[86, 130]] },
  ],
};

function inRanges(h, ranges) {
  return ranges.some(([lo, hi]) => h >= lo && h <= hi);
}

// hsv: {h, s, v} (OpenCV scale). Returns a canonical color name or "unknown"
// (left for the manual-correction UI to resolve, rather than guessing).
export function classifyHsv(hsv, thresholds = DEFAULT_HSV_THRESHOLDS) {
  const { h, s, v } = hsv;
  if (s <= thresholds.whiteMaxSat && v >= thresholds.whiteMinVal) return "white";
  if (s < thresholds.minSat || v < thresholds.minVal) return "unknown";
  const band = thresholds.hueBands.find((b) => inRanges(h, b.ranges));
  return band ? band.color : "unknown";
}

function medianOfSorted(sorted) {
  const n = sorted.length;
  if (n === 0) return 0;
  const mid = n >> 1;
  return n % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

// A pixel this bright and this desaturated is a blown-out specular
// highlight (glare off the glossy sticker plastic from an overhead
// light/window), not the sticker's actual surface color - confirmed by
// looking at real scan photos the user sent: single stickers with a bright
// white blob covering a large chunk of the cell, badly skewing what used to
// be a plain whole-region median (see docs/rubik/PLAN.md). Real object
// surfaces essentially never hit both this bright AND this colorless at
// once except via a direct specular reflection.
const GLARE_MIN_VALUE = 245;
const GLARE_MAX_SATURATION = 40;

function isGlare(h, s, v) {
  return v >= GLARE_MIN_VALUE && s <= GLARE_MAX_SATURATION;
}

// Extracts the median H/S/V from a square region centered on `point`, sized
// as a fraction of the detected cell size (0.7 by default - wide enough
// that a glare blob centered on the same point as the sample, which a
// narrower region can end up entirely inside of with nothing else left to
// fall back on, still leaves plenty of non-glare area within the sample;
// confirmed empirically, not just by feel - a narrower fraction measurably
// failed to recover the true color under a large, centered glare blob in
// testing, while 0.7 recovered it correctly. Still comfortably inside the
// sticker's own bounds away from the grout for typical cube gap sizes).
// Excludes glare pixels (see isGlare
// above) FIRST, directly from the raw per-pixel HSV, THEN takes the
// per-channel MEDIAN (not mean) across whatever's left.
//
// Deliberately does NOT run a spatial median blur before this: an earlier
// version did (to smooth ordinary sensor/JPEG speckle), but blurring first
// means every pixel within the blur kernel's radius of a glare blob's edge
// gets partially glare-contaminated before the glare filter ever sees it -
// confirmed by a test simulating a large contiguous glare blob (matching
// what real photos showed: a sizeable bright reflection, not scattered
// single-pixel noise), where the "blur then filter" order still returned a
// glare-biased reading. A statistical median over the ~hundreds of pixels
// in this region is already fairly robust to ordinary isolated-pixel noise
// on its own, without needing a spatial blur pass first.
export function sampleCellHsv(cv, imageData, point, cellSize, opts = {}) {
  const { sampleFrac = 0.7 } = opts;
  const half = Math.max(3, Math.round((cellSize * sampleFrac) / 2));
  const x = Math.round(Math.max(half, Math.min(imageData.width - half, point.x)));
  const y = Math.round(Math.max(half, Math.min(imageData.height - half, point.y)));
  const w = Math.min(half * 2, imageData.width - (x - half));
  const h = Math.min(half * 2, imageData.height - (y - half));

  const src = cv.matFromImageData(imageData);
  const rgb = new cv.Mat();
  const hsvMat = new cv.Mat();
  let roi = null;

  try {
    cv.cvtColor(src, rgb, cv.COLOR_RGBA2RGB);
    roi = rgb.roi(new cv.Rect(x - half, y - half, w, h));
    cv.cvtColor(roi, hsvMat, cv.COLOR_RGB2HSV);

    const data = hsvMat.data; // Uint8Array, interleaved H,S,V per pixel
    const n = data.length / 3;
    let hs = [];
    let ss = [];
    let vs = [];
    for (let i = 0; i < n; i++) {
      const ph = data[i * 3];
      const ps = data[i * 3 + 1];
      const pv = data[i * 3 + 2];
      if (isGlare(ph, ps, pv)) continue;
      hs.push(ph);
      ss.push(ps);
      vs.push(pv);
    }
    // If the whole region is glare (nothing but the highlight itself got
    // sampled), fall back to the unfiltered pixels rather than returning
    // nothing - a glare-biased reading is still better than none.
    if (hs.length === 0) {
      for (let i = 0; i < n; i++) {
        hs.push(data[i * 3]);
        ss.push(data[i * 3 + 1]);
        vs.push(data[i * 3 + 2]);
      }
    }
    hs.sort((a, b) => a - b);
    ss.sort((a, b) => a - b);
    vs.sort((a, b) => a - b);

    return {
      h: medianOfSorted(hs),
      s: medianOfSorted(ss),
      v: medianOfSorted(vs),
    };
  } finally {
    src.delete();
    rgb.delete();
    hsvMat.delete();
    if (roi) roi.delete();
  }
}

// Convenience wrapper over a set of 9 sample points (from detectFace, or a
// canonical grid on a warped face): samples + classifies all 9 cells in one pass. Returns 9 entries in the same row-major order as
// `points`, each with both the classification and the raw HSV sampled (the
// raw value is kept around for a future calibration/debug UI, not just the
// final label).
export function classifyGridColors(cv, imageData, points, cellSize, opts = {}) {
  const { thresholds = DEFAULT_HSV_THRESHOLDS, ...sampleOpts } = opts;
  return points.map((point) => {
    const hsv = sampleCellHsv(cv, imageData, point, cellSize, sampleOpts);
    return { color: classifyHsv(hsv, thresholds), hsv };
  });
}

// 2D feature for one HSV sample: hue converted to a unit-circle angle then
// scaled by saturation. This puts every near-white/desaturated sample close
// to the origin regardless of its (noisy, meaningless at low saturation) hue,
// while spreading saturated samples out by their true hue direction - a
// deliberately circular-safe alternative to clustering on raw H, which would
// wrongly split a single hue that straddles the 0/180 wrap (red does, right
// at the edge of OpenCV's H range) into two clusters.
function hsvToFeature(hsv) {
  const angle = (hsv.h * Math.PI) / 90; // OpenCV H is half true hue: 0-180 -> 0-2pi
  const sat = hsv.s / 255;
  return [Math.cos(angle) * sat, Math.sin(angle) * sat];
}

const HUE_ORDER = ["red", "orange", "yellow", "green", "blue"];

function angleOfFeature(f) {
  return ((Math.atan2(f[1], f[0]) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
}

// Names 6 anchor features red/orange/yellow/green/blue/white: the lowest-
// saturation anchor (nearest the origin in feature space) is white; the other
// five are ordered around the hue circle and cut at the largest gap (the
// unused purple wedge between blue and red on a real cube's palette) so the
// forward order recovers red->orange->yellow->green->blue regardless of where
// the absolute hues landed under this scan's lighting/white balance.
function nameAnchors(anchors) {
  let whiteA = 0;
  for (let k = 1; k < anchors.length; k++) {
    if (Math.hypot(anchors[k][0], anchors[k][1]) < Math.hypot(anchors[whiteA][0], anchors[whiteA][1])) whiteA = k;
  }
  const colored = anchors.map((_, k) => k).filter((k) => k !== whiteA);
  colored.sort((p, q) => angleOfFeature(anchors[p]) - angleOfFeature(anchors[q]));

  let maxGap = -1;
  let cutIndex = 0;
  for (let i = 0; i < colored.length; i++) {
    const cur = angleOfFeature(anchors[colored[i]]);
    const next = angleOfFeature(anchors[colored[(i + 1) % colored.length]]);
    const gap = (((next - cur) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) || Math.PI * 2;
    if (gap > maxGap) {
      maxGap = gap;
      cutIndex = (i + 1) % colored.length;
    }
  }
  const ordered = [...colored.slice(cutIndex), ...colored.slice(0, cutIndex)];

  const labels = new Array(anchors.length);
  labels[whiteA] = "white";
  ordered.forEach((k, i) => {
    labels[k] = HUE_ORDER[i];
  });
  return labels;
}

// Classifies a full scan's worth of samples (all 54 cells, across all 6 faces)
// together instead of each cell against fixed thresholds - self-calibrating to
// THIS scan's own colors, which is far more robust to lighting/white-balance
// hue drift than the fixed thresholds in classifyHsv.
//
// Anchors on the SIX FACE CENTERS rather than running unconstrained k-means.
// On a real cube each face's center sticker IS, by definition, one of the six
// distinct colors, so the 6 centers form a ready-made, guaranteed-distinct set
// of color references. Every sticker is then assigned to its nearest center
// anchor in feature space. This replaces cv.kmeans, whose free cluster sizes
// let two adjacent colors (green/blue, red/orange) merge/split and produced
// TWO FACES WITH THE SAME CENTER COLOR - a state no physical cube can be in.
// Anchoring makes that structurally impossible: the 6 centers are 6 separate
// classes by construction, and centers are also the safest stickers to trust
// (never occluded, usually flattest to the camera, least glare).
//
// `cv` is unused now (kept for call-site compatibility). samples: flat array
// of {h,s,v} in row-major 6x9 order (face f's center at index 9*f+4). Returns
// a color-name string per sample, same order.
export function clusterClassify(cv, samples) {
  const n = samples.length;
  const feats = samples.map((s) => hsvToFeature(s));

  const centerIdx = [];
  for (let i = 0; i < n; i++) if (i % 9 === 4) centerIdx.push(i);

  // Fallback for an unexpected layout (not the standard six 9-cell faces):
  // fixed-threshold per cell rather than throwing.
  if (centerIdx.length !== 6) return samples.map((s) => classifyHsv(s));

  const anchors = centerIdx.map((i) => feats[i]);
  const anchorLabel = nameAnchors(anchors);
  const centerSlot = new Map(centerIdx.map((idx, k) => [idx, k]));

  return samples.map((s, i) => {
    if (centerSlot.has(i)) return anchorLabel[centerSlot.get(i)]; // a center keeps its own class
    const f = feats[i];
    let best = 0;
    let bestDist = Infinity;
    for (let k = 0; k < 6; k++) {
      const dx = f[0] - anchors[k][0];
      const dy = f[1] - anchors[k][1];
      const d = dx * dx + dy * dy;
      if (d < bestDist) {
        bestDist = d;
        best = k;
      }
    }
    return anchorLabel[best];
  });
}
