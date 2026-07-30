// Pure cube-state model: facelet (54-sticker) representation <-> corner/edge
// permutation+orientation, plus validity checks. No React/three.js dependency —
// this is the bridge between camera scan output and the M2/OP solver.
//
// Facelet layout follows the standard URFDLB indexing used by most cube solvers
// (Kociemba two-phase, cubejs, etc): 54 slots, 9 per face, face order U R F D L B,
// each face read left-to-right then top-to-bottom as viewed square-on with U at
// the top of the viewer's frame for every face.
//
//        U1 U2 U3
//        U4 U5 U6
//        U7 U8 U9
//  L1 L2 L3  F1 F2 F3  R1 R2 R3  B1 B2 B3
//  L4 L5 L6  F4 F5 F6  R4 R5 R6  B4 B5 B6
//  L7 L8 L9  F7 F8 F9  R7 R8 R9  B7 B8 B9
//        D1 D2 D3
//        D4 D5 D6
//        D7 D8 D9

export const FACE_ORDER = ["U", "R", "F", "D", "L", "B"];
export const FACE_START = { U: 0, R: 9, F: 18, D: 27, L: 36, B: 45 };
export const CENTER_INDEX = { U: 4, R: 13, F: 22, D: 31, L: 40, B: 49 };

function idx(face, n) {
  // n is 1-based facelet number within the face, matching the diagram above
  return FACE_START[face] + (n - 1);
}

// Corner slots in a fixed order, each with its 3 facelet indices in a fixed
// rotational reading order (this order also defines "orientation 0" for that slot).
export const CORNER_SLOTS = [
  { name: "URF", facelets: [idx("U", 9), idx("R", 1), idx("F", 3)] },
  { name: "UFL", facelets: [idx("U", 7), idx("F", 1), idx("L", 3)] },
  { name: "ULB", facelets: [idx("U", 1), idx("L", 1), idx("B", 3)] },
  { name: "UBR", facelets: [idx("U", 3), idx("B", 1), idx("R", 3)] },
  { name: "DFR", facelets: [idx("D", 3), idx("F", 9), idx("R", 7)] },
  { name: "DLF", facelets: [idx("D", 1), idx("L", 9), idx("F", 7)] },
  { name: "DBL", facelets: [idx("D", 7), idx("B", 9), idx("L", 7)] },
  { name: "DRB", facelets: [idx("D", 9), idx("R", 9), idx("B", 7)] },
];

// Edge slots in a fixed order, each with its 2 facelet indices.
export const EDGE_SLOTS = [
  { name: "UR", facelets: [idx("U", 6), idx("R", 2)] },
  { name: "UF", facelets: [idx("U", 8), idx("F", 2)] },
  { name: "UL", facelets: [idx("U", 4), idx("L", 2)] },
  { name: "UB", facelets: [idx("U", 2), idx("B", 2)] },
  { name: "DR", facelets: [idx("D", 6), idx("R", 8)] },
  { name: "DF", facelets: [idx("D", 2), idx("F", 8)] },
  { name: "DL", facelets: [idx("D", 4), idx("L", 8)] },
  { name: "DB", facelets: [idx("D", 8), idx("B", 8)] },
  { name: "FR", facelets: [idx("F", 6), idx("R", 4)] },
  { name: "FL", facelets: [idx("F", 4), idx("L", 6)] },
  { name: "BL", facelets: [idx("B", 6), idx("L", 4)] },
  { name: "BR", facelets: [idx("B", 4), idx("R", 6)] },
];

export function buildSolvedFacelets(colorByFace) {
  const facelets = new Array(54);
  for (const face of FACE_ORDER) {
    for (let n = 1; n <= 9; n++) {
      facelets[idx(face, n)] = colorByFace[face];
    }
  }
  return facelets;
}

function faceColors(facelets) {
  const map = {};
  for (const face of FACE_ORDER) map[face] = facelets[CENTER_INDEX[face]];
  return map;
}

function opposingFacePairs() {
  return [
    ["U", "D"],
    ["R", "L"],
    ["F", "B"],
  ];
}

// Identify which canonical slot a set of observed colors belongs to, and the
// rotation offset (orientation) needed to match the slot's reading order.
function matchSlot(observedColors, slots, slotColorSets) {
  for (let i = 0; i < slots.length; i++) {
    const canonical = slotColorSets[i];
    for (let rot = 0; rot < canonical.length; rot++) {
      const rotated = canonical.map((_, k) => canonical[(k + rot) % canonical.length]);
      if (rotated.every((c, k) => c === observedColors[k])) {
        return { slotIndex: i, orientation: rot };
      }
    }
  }
  return null;
}

// facelets: array of 54 color strings (as classified from a scan, or built by
// buildSolvedFacelets). Returns { corners: [{slot, piece, orientation}], edges: [...] }
// or throws if a piece's observed colors don't match any canonical piece (bad scan).
export function facesToPieces(facelets) {
  const colors = faceColors(facelets);
  const cornerColorSets = CORNER_SLOTS.map((s) => s.facelets.map((f) => colors[FACE_ORDER.find((fc) => f >= FACE_START[fc] && f < FACE_START[fc] + 9)]));
  const edgeColorSets = EDGE_SLOTS.map((s) => s.facelets.map((f) => colors[FACE_ORDER.find((fc) => f >= FACE_START[fc] && f < FACE_START[fc] + 9)]));

  const corners = CORNER_SLOTS.map((slot, slotIndex) => {
    const observed = slot.facelets.map((f) => facelets[f]);
    const match = matchSlot(observed, CORNER_SLOTS, cornerColorSets);
    if (!match) {
      throw new Error(`Corner slot ${slot.name}: colors [${observed.join(",")}] don't match any known corner piece`);
    }
    return { slot: slotIndex, piece: match.slotIndex, orientation: match.orientation };
  });

  const edges = EDGE_SLOTS.map((slot, slotIndex) => {
    const observed = slot.facelets.map((f) => facelets[f]);
    const match = matchSlot(observed, EDGE_SLOTS, edgeColorSets);
    if (!match) {
      throw new Error(`Edge slot ${slot.name}: colors [${observed.join(",")}] don't match any known edge piece`);
    }
    return { slot: slotIndex, piece: match.slotIndex, orientation: match.orientation };
  });

  return { corners, edges };
}

function permutationSign(perm) {
  const visited = new Array(perm.length).fill(false);
  let sign = 1;
  for (let i = 0; i < perm.length; i++) {
    if (visited[i]) continue;
    let len = 0;
    let j = i;
    while (!visited[j]) {
      visited[j] = true;
      j = perm[j];
      len++;
    }
    if (len % 2 === 0) sign *= -1;
  }
  return sign;
}

// Validates a scanned facelet array against every legality invariant of a
// physical 3x3 cube. Returns { valid: true } or { valid: false, reason }.
export function validateFacelets(facelets) {
  if (!Array.isArray(facelets) || facelets.length !== 54) {
    return { valid: false, reason: "Cần đủ 54 ô màu (6 mặt x 9 ô)." };
  }

  const counts = {};
  for (const c of facelets) counts[c] = (counts[c] || 0) + 1;
  const colorList = Object.keys(counts);
  if (colorList.length !== 6) {
    return { valid: false, reason: `Phát hiện ${colorList.length} màu khác nhau, cần đúng 6 màu.` };
  }
  for (const c of colorList) {
    if (counts[c] !== 9) {
      return { valid: false, reason: `Màu "${c}" xuất hiện ${counts[c]} lần, cần đúng 9 lần.` };
    }
  }

  const colors = faceColors(facelets);
  const centerColors = FACE_ORDER.map((f) => colors[f]);
  if (new Set(centerColors).size !== 6) {
    return { valid: false, reason: "2 mặt có tâm (center) trùng màu — quét lại." };
  }

  const oppositeColorPairs = opposingFacePairs().map(([a, b]) => [colors[a], colors[b]].sort());
  const isOpposingPair = (c1, c2) => oppositeColorPairs.some(([a, b]) => (a === c1 && b === c2) || (a === c2 && b === c1));

  for (const slot of CORNER_SLOTS) {
    const observed = slot.facelets.map((f) => facelets[f]);
    if (new Set(observed).size !== 3) {
      return { valid: false, reason: `Góc ${slot.name} có 2 ô trùng màu — quét lại.` };
    }
    for (let i = 0; i < 3; i++) {
      for (let j = i + 1; j < 3; j++) {
        if (isOpposingPair(observed[i], observed[j])) {
          return { valid: false, reason: `Góc ${slot.name} có 2 màu đối diện nhau (không thể xảy ra trên khối thật) — quét lại.` };
        }
      }
    }
  }
  for (const slot of EDGE_SLOTS) {
    const observed = slot.facelets.map((f) => facelets[f]);
    if (new Set(observed).size !== 2) {
      return { valid: false, reason: `Cạnh ${slot.name} có 2 ô trùng màu — quét lại.` };
    }
    if (isOpposingPair(observed[0], observed[1])) {
      return { valid: false, reason: `Cạnh ${slot.name} có 2 màu đối diện nhau (không thể xảy ra trên khối thật) — quét lại.` };
    }
  }

  let pieces;
  try {
    pieces = facesToPieces(facelets);
  } catch (e) {
    return { valid: false, reason: `${e.message} — quét lại.` };
  }

  const cornerPerm = pieces.corners.map((c) => c.piece);
  const edgePerm = pieces.edges.map((e) => e.piece);
  if (new Set(cornerPerm).size !== 8) {
    return { valid: false, reason: "2 vị trí góc đang bị nhận diện là cùng 1 piece — quét lại." };
  }
  if (new Set(edgePerm).size !== 12) {
    return { valid: false, reason: "2 vị trí cạnh đang bị nhận diện là cùng 1 piece — quét lại." };
  }

  const cornerSign = permutationSign(cornerPerm);
  const edgeSign = permutationSign(edgePerm);
  if (cornerSign !== edgeSign) {
    return { valid: false, reason: "Hoán vị góc và cạnh không cùng tính chẵn/lẻ — trạng thái này không thể giải được, quét lại." };
  }

  const cornerOrientSum = pieces.corners.reduce((s, c) => s + c.orientation, 0) % 3;
  if (cornerOrientSum !== 0) {
    return { valid: false, reason: "Tổng xoay góc không chia hết cho 3 — trạng thái không hợp lệ, quét lại." };
  }

  const edgeOrientSum = pieces.edges.reduce((s, e) => s + e.orientation, 0) % 2;
  if (edgeOrientSum !== 0) {
    return { valid: false, reason: "Tổng xoay cạnh không chia hết cho 2 — trạng thái không hợp lệ, quét lại." };
  }

  return { valid: true, pieces, faceColors: colors };
}
