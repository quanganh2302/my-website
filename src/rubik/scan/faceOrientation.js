import { FACE_START } from "../cubeState.js";

// Maps the 6 physical photos taken during the guided scan flow onto
// cubeState.js's canonical facelet layout (see that file's header comment
// for the U1..B9 numbering convention: each face read left-to-right then
// top-to-bottom, viewed square-on with U at the top of the viewer's frame).
//
// The scan flow (see docs/rubik/PLAN.md "Flow scan camera") holds the CUBE
// in the hand and rotates it in front of a FIXED camera, in this exact
// sequence: show F -> rotate left 90 deg (x3, revealing R then B then L one
// at a time) -> from the L-facing position, tilt forward to reveal U ->
// tilt backward (from that same L-facing reference) to reveal D. Camera
// frames are analyzed RAW (never mirrored) - mirroring only the on-screen
// preview for user comfort is fine, but the pixels fed into detection and
// the geometry below assume an unmirrored frame.
//
// Because the camera never moves and only the cube rotates, each capture's
// screen layout is a pure function of which rotations preceded it. Derived
// by composing the physical rotations as 3D vector rotations (world X =
// screen right, Y = screen up, Z = toward camera), then INDEPENDENTLY
// cross-checked by brute-force search against cubeState.js's own
// CORNER_SLOTS adjacency data (a one-off verification script, not part of
// the app) - the first hand-derivation of U/D had CW and CCW backwards, the
// brute-force check is what caught it. Bottom line:
//   - F, R, B, L: captured already in canonical reading order, no rotation.
//   - U: captured needs a 90 deg CW correction to land in canonical order.
//   - D: captured needs a 90 deg CCW correction.
// This is a geometric derivation cross-checked against the facelet
// convention in code, but not against a real physical cube (no camera
// hardware in this environment) - if a real scan comes back with U or D
// visibly rotated wrong, swap that face's `correction` below (a one-line,
// isolated fix).
export const SCAN_STEPS = [
  {
    face: "F",
    correction: "none",
    instruction: "Hướng mặt trước của khối vào camera, giữ khối thẳng (không nghiêng).",
  },
  {
    face: "R",
    correction: "none",
    instruction: "Xoay khối sang TRÁI 90° (mặt vừa quét giờ quay đi, mặt bên phải cũ quay ra).",
  },
  {
    face: "B",
    correction: "none",
    instruction: "Xoay khối sang TRÁI 90° lần nữa.",
  },
  {
    face: "L",
    correction: "none",
    instruction: "Xoay khối sang TRÁI 90° lần thứ 3.",
  },
  {
    face: "U",
    correction: "CW",
    instruction: "Từ vị trí hiện tại, nghiêng khối về phía TRƯỚC để mặt TRÊN (đang hướng lên trời) quay vào camera.",
  },
  {
    face: "D",
    correction: "CCW",
    instruction: "Quay lại vị trí như bước 4 (mặt L hướng vào camera), rồi nghiêng khối về phía SAU để mặt DƯỚI quay vào camera.",
  },
];

// Rotates a row-major 3x3 array of anything (points, colors, ...) so that
// element [row][col] moves to where a canonical-order reader expects it.
// "CW"/"CCW" describe the rotation needed to UNDO the capture's skew (i.e.
// the correction, not the skew itself).
export function applyCaptureRotation(cells9, correction) {
  if (correction === "none") return cells9.slice();
  const grid = [cells9.slice(0, 3), cells9.slice(3, 6), cells9.slice(6, 9)];
  const out = Array.from({ length: 3 }, () => new Array(3));
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      if (correction === "CW") {
        // canonical(row,col) = captured(2-col, row)
        out[row][col] = grid[2 - col][row];
      } else if (correction === "CCW") {
        // canonical(row,col) = captured(col, 2-row)
        out[row][col] = grid[col][2 - row];
      } else {
        throw new Error(`Unknown correction "${correction}"`);
      }
    }
  }
  return out.flat();
}

// scans: array of 6 { face, colors9 } in SCREEN/capture order (colors9 = 9
// row-major color strings straight from classifyGridColors, uncorrected).
// Returns a 54-slot facelets array in cubeState.js's canonical layout, or
// throws if a face is missing/duplicated.
export function assembleFacelets(scans) {
  const facelets = new Array(54).fill(null);
  const seen = new Set();
  for (const { face, colors9 } of scans) {
    const step = SCAN_STEPS.find((s) => s.face === face);
    if (!step) throw new Error(`Unknown face "${face}"`);
    if (seen.has(face)) throw new Error(`Face "${face}" scanned more than once`);
    seen.add(face);
    if (!Array.isArray(colors9) || colors9.length !== 9) {
      throw new Error(`Face "${face}": expected 9 colors, got ${colors9?.length}`);
    }
    const corrected = applyCaptureRotation(colors9, step.correction);
    const start = FACE_START[face];
    for (let n = 0; n < 9; n++) facelets[start + n] = corrected[n];
  }
  if (seen.size !== 6) {
    const missing = SCAN_STEPS.map((s) => s.face).filter((f) => !seen.has(f));
    throw new Error(`Missing face(s): ${missing.join(", ")}`);
  }
  return facelets;
}
