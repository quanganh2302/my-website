// Speffz letter scheme + the M2/OP algorithm reference tables, sourced from a
// specific tutorial ("Rubik Bịt Mắt - Việt Roux") the user screenshotted.
//
// The letter-to-slot mapping below was NOT transcribed from a diagram (none was
// available) - it was reverse-engineered by simulating every setup-move sequence
// from the tutorial's tables against a labeled solved cube (see moves.js) and
// observing exactly where the buffer's own facelets end up after each letter's
// algorithm runs. Cross-checked for internal consistency: every corner ends up
// with exactly 3 letters (one per facelet) and every edge with exactly 2, using
// all 24 letters with no gaps or unexplained duplicates.
//
// Also found (and fixed) 2 real transcription bugs from the screenshots: the
// corner algorithm was missing its trailing R, and edge letter D was missing
// its trailing L (had L' instead) - both caused a 3-cycle instead of a clean
// swap. 4 edge letters (C, I, S, W) are genuinely 3-cycles by design on the
// M-slice: C/I actually send the buffer to DB while S/W send it to UF - the
// opposite of what their "nominal" facelet position would suggest.
//
// Corner buffer = UBL (facelets: U=A, L=E, B=R - confirmed via the "con chạy"
// cells, matches the standard community-wide Speffz default).
// Edge buffer = DF (facelets: F=K, D=U - also "con chạy" cells, also standard).
// Buffer-facelet letters (A,E,R / K,U) never need an algorithm in practice:
// tracing a cycle that returns to the buffer's own letter means the cycle is
// closed, not that there's a piece to swap - so the 2 missing tutorial cells
// (edge K and U) don't block anything.

// Note: cubeState.js names this corner slot "ULB" (its own facelet-reading
// order), same physical corner as the community-standard "UBL" buffer.
export const CORNER_BUFFER = "ULB";
export const EDGE_BUFFER = "DF";

// letter -> { slot, face } - which corner/edge slot this letter's sticker
// belongs to, and which face it's the facelet of (needed to read a scanned
// cube's color at that exact sticker).
export const CORNER_LETTERS = {
  A: { slot: "ULB", face: "U" },
  B: { slot: "UBR", face: "U" },
  C: { slot: "URF", face: "U" },
  D: { slot: "UFL", face: "U" },
  E: { slot: "ULB", face: "L" },
  F: { slot: "UFL", face: "L" },
  G: { slot: "DLF", face: "L" },
  H: { slot: "DBL", face: "L" },
  I: { slot: "UFL", face: "F" },
  J: { slot: "URF", face: "F" },
  K: { slot: "DFR", face: "F" },
  L: { slot: "DLF", face: "F" },
  M: { slot: "URF", face: "R" },
  N: { slot: "UBR", face: "R" },
  O: { slot: "DRB", face: "R" },
  P: { slot: "DFR", face: "R" },
  Q: { slot: "UBR", face: "B" },
  R: { slot: "ULB", face: "B" },
  S: { slot: "DBL", face: "B" },
  T: { slot: "DRB", face: "B" },
  U: { slot: "DLF", face: "D" },
  V: { slot: "DFR", face: "D" },
  W: { slot: "DRB", face: "D" },
  X: { slot: "DBL", face: "D" },
};

// slot here means "where buffer's content ends up when this letter's algorithm
// runs" (its true destination), not just "which facelet the letter nominally
// names". For most letters those are the same thing (a clean 2-piece swap),
// but 4 letters on the M-slice (C, I, S, W) turned out to be 3-cycles when
// tested against a labeled cube: C and I actually send the buffer to DB (not
// UF), while S and W send it to UF (not DB) - confirmed by running each
// algorithm and tracking exactly where the buffer's original facelets land.
export const EDGE_LETTERS = {
  A: { slot: "UB", face: "U" },
  B: { slot: "UR", face: "U" },
  C: { slot: "DB", face: "U" },
  D: { slot: "UL", face: "U" },
  E: { slot: "UL", face: "L" },
  F: { slot: "FL", face: "L" },
  G: { slot: "DL", face: "L" },
  H: { slot: "BL", face: "L" },
  I: { slot: "DB", face: "F" },
  J: { slot: "FR", face: "F" },
  K: { slot: "DF", face: "F" },
  L: { slot: "FL", face: "F" },
  M: { slot: "UR", face: "R" },
  N: { slot: "BR", face: "R" },
  O: { slot: "DR", face: "R" },
  P: { slot: "FR", face: "R" },
  Q: { slot: "UB", face: "B" },
  R: { slot: "BL", face: "B" },
  S: { slot: "UF", face: "B" },
  T: { slot: "BR", face: "B" },
  U: { slot: "DF", face: "D" },
  V: { slot: "DR", face: "D" },
  W: { slot: "UF", face: "D" },
  X: { slot: "DL", face: "D" },
};

// Fixed Old Pochmann corner algorithm - swaps whatever is at the buffer (ULB)
// with whatever is at the "P" slot (DFR); also swaps 2 edges (UB/UL) as a
// known, standard side effect - harmless since the edge phase re-derives
// state fresh afterward. Original transcription from the tutorial screenshot
// was missing the trailing R (confirmed against a second source: the pseudo-Y
// "UBL-to-RFD swap" is documented as ending in "...U' R' F R", not "...F").
export const OP_ALGORITHM = ["R", "U'", "R'", "U'", "R", "U", "R'", "F'", "R", "U", "R'", "U'", "R'", "F", "R"];

// letter -> setup move sequence that brings that corner's piece to the P slot
// (DFR) without disturbing already-placed pieces. Undo = exact reverse of setup.
// Buffer-facelet letters (A, E, R) are omitted - never looked up in practice.
export const CORNER_SETUPS = {
  B: ["R", "D'"],
  C: ["F"],
  D: ["F", "R'"],
  F: ["F", "F"],
  G: ["F", "F", "R'"],
  H: ["D", "D"],
  I: ["F'", "D"],
  J: ["F", "F", "D"],
  K: ["F", "D"],
  L: ["D"],
  M: ["R'"],
  N: ["R", "R"],
  O: ["R"],
  P: [],
  Q: ["R'", "F"],
  S: ["D'", "R"],
  T: ["D'"],
  U: ["F'"],
  V: ["D'", "F'"],
  W: ["D", "D", "F'"],
  X: ["D", "F'"],
};

// Edge letters use full algorithms as given (not cleanly setup+bare-M2+undo
// for every letter - some, like C or S, reach the swap through a different
// move combination). Buffer-facelet letters (K, U) omitted for the same
// reason as corners.
export const EDGE_ALGORITHMS = {
  A: ["M2"],
  B: ["R", "U", "R'", "U'", "M2", "U", "R", "U'", "R'"],
  C: ["U2", "M'", "U2", "M'"],
  D: ["L'", "U'", "L", "U", "M2", "U'", "L'", "U", "L"],
  E: ["x'", "U", "L'", "U'", "M2", "U", "L", "U'", "x"],
  F: ["x'", "U", "L2", "U'", "M2", "U", "L2", "U'", "x"],
  G: ["x'", "U", "L", "U'", "M2", "U", "L'", "U'", "x"],
  H: ["u'", "L'", "u", "M2", "u'", "L", "u"],
  I: ["D", "M'", "U", "R2", "U'", "M", "U", "R2", "U'", "D'", "M2"],
  J: ["U", "R", "U'", "M2", "U", "R'", "U'"],
  L: ["U'", "L'", "U", "M2", "U'", "L", "U"],
  M: ["x'", "U'", "R", "U", "M2", "U'", "R'", "U", "x"],
  N: ["u", "R", "u'", "M2", "u", "R'", "u'"],
  O: ["x'", "U'", "R'", "U", "M2", "U'", "R", "U", "x"],
  P: ["x'", "U'", "R2", "U", "M2", "U'", "R2", "U", "x"],
  Q: ["U", "R", "U'", "u", "R", "u'", "M2", "u", "R'", "u'", "U", "R'", "U'"],
  R: ["U'", "L", "U", "M2", "U'", "L'", "U"],
  S: ["M2", "D", "U", "R2", "U'", "M'", "U", "R2", "U'", "M", "D'"],
  T: ["U", "R'", "U'", "M2", "U", "R", "U'"],
  V: ["U", "R2", "U'", "M2", "U", "R2", "U'"],
  W: ["M", "U2", "M", "U2"],
  X: ["U'", "L2", "U", "M2", "U'", "L2", "U"],
};

// Pure edge-flip toolkit, used by solve.js's edge orientation pass (see the
// big comment in solve.js for why edges need a separate orient-after-permute
// step, unlike corners). Verified by simulation (src/rubik/solver/solve.js
// only ever composes these against real facelet state, nothing here is
// assumed): running CORE_FLIP_UF_DB alone from a solved cube flips exactly
// the UF and DB edges in place and touches nothing else (not even corners).
// SHOOT_TO_UF/slot = shortest move sequence sending that slot's edge to UF.
// SHOOT_TO_DB_NO_UM/slot = shortest sequence sending that slot's edge to DB
// using no U or M moves, so it can run *after* a piece has already been
// parked at UF without disturbing it (U and M are the only faces that touch
// UF). Both tables were found by a one-time bidirectional BFS over facelet
// states (not hand-derived) and are here as plain lookup data.
export const SHOOT_TO_UF = {
  UR: ["U"], UF: [], UL: ["U'"], UB: ["U2"], DR: ["D", "M2"], DF: ["F2"],
  DL: ["D", "F2"], DB: ["M2"], FR: ["F'"], FL: ["F"], BL: ["L", "U'"], BR: ["R'", "U"],
};
export const SHOOT_TO_DB_NO_UM = {
  UR: ["R", "B'"], UF: ["F2", "D2"], UL: ["L'", "B"], UB: ["B2"], DR: ["D"], DF: ["D2"],
  DL: ["D'"], DB: [], FR: ["R'", "D"], FL: ["L", "D'"], BL: ["B"], BR: ["B'"],
};
// Flips exactly the UF and DB edges in place, disturbing nothing else (no other
// edge, no corner, no center). Built as the conjugate B2 · (UF+UB flip) · B2:
// the inner `M' U M' U M' U2 M U M U M U2` is the classic two-edge flip of
// UF+UB, and B2 swaps the DB edge into the UB slot beforehand (and back after),
// turning it into a UF+DB flip. Re-derived and verified against the corrected
// physical move engine - the previous value was tuned to the old, physically
// wrong M-slice and flipped four edges instead of two (see moves.js header).
export const CORE_FLIP_UF_DB = ["B2", "M'", "U", "M'", "U", "M'", "U2", "M", "U", "M", "U", "M", "U2", "B2"];

// Same idea, for corners: OP's fixed algorithm is a clean 2-corner swap (see
// solve.js), so a corner that's already correctly *placed* but twisted is
// never picked up by the buffer-swap chase either - same gap as edges, fixed
// the same way (permute first ignoring twist, then a dedicated pass to
// untwist whatever's left). CORE_TWIST_UFL_UBR was found by chaining known
// building blocks (Sune, repeated with U2/M2 spacers, gives a clean
// corner-only twist but scrambles edges; the edge permutation and
// orientation passes above - already proven corner-safe - clean that up)
// rather than a raw search, which is why it's long; shortening it is a
// nice-to-have, not a correctness concern. Deliberately built with no
// whole-cube rotation (x/y/z): those change which physical face each move
// letter refers to partway through, which silently breaks the setup/undo
// conjugation in traceCornerOrientation (a real bug hit and fixed while
// building this - see docs/rubik/PLAN.md). Effect verified by simulation:
// UFL ends up twisted +2, UBR twisted +1, everything else (all edges, all
// other corners) untouched.
export const CORE_TWIST_UFL_UBR = [
  "R", "U", "R'", "U", "R", "U2", "R'", "U2",
  "R", "U", "R'", "U", "R", "U2", "R'", "M2",
  "R", "U", "R'", "U", "R", "U2", "R'", "M2",
  "L'", "U'", "L", "U", "M2", "U'", "L'", "U", "L",
  "R", "U", "R'", "U'", "M2", "U", "R", "U'", "R'",
  "M2", "D", "U", "R2", "U'", "M'", "U", "R2", "U'", "M", "D'",
  "M2", "D", "U", "R2", "U'", "M'", "U", "R2", "U'", "M", "D'",
  "R", "U", "R'", "U'", "M2", "U", "R", "U'", "R'",
];
// SHOOT_TO_UFL/slot = shortest sequence sending that corner to UFL.
// SHOOT_TO_UBR_NO_UFL_TOUCH/slot = shortest sequence sending a corner to UBR
// without using U, L, or F (the only faces touching UFL), so it can run right
// after a piece has been parked at UFL without disturbing it.
export const SHOOT_TO_UFL = {
  URF: ["U"], UFL: [], ULB: ["U'"], UBR: ["U2"], DFR: ["F2"], DLF: ["L'"], DBL: ["L2"], DRB: ["D", "L2"],
};
export const SHOOT_TO_UBR_NO_UFL_TOUCH = {
  URF: ["R"], ULB: ["B'"], UBR: [], DFR: ["R2"], DLF: ["D", "R2"], DBL: ["B2"], DRB: ["R'"],
};

export function cornerAlgorithmFor(letter) {
  const setup = CORNER_SETUPS[letter];
  if (!setup) return null;
  const undo = [...setup].reverse().map(invertMove);
  return [...setup, ...OP_ALGORITHM, ...undo];
}

export function invertMove(move) {
  if (move.endsWith("2")) return move;
  if (move.endsWith("'")) return move.slice(0, -1);
  return `${move}'`;
}
