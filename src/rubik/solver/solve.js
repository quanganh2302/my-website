// M2/OP cycle tracer: walks the buffer through the cube's actual permutation,
// re-deriving "what's here now" from the live facelet state after every move
// (rather than pre-computing an abstract cycle decomposition) so it stays
// correct regardless of any side effects a given letter's algorithm has on
// pieces other than the buffer/target pair - confirmed in speffz.js that the
// fixed Old Pochmann algorithm alone disturbs 4 corners, not a clean 2, so a
// side-effect-free model would have been wrong.

import { CORNER_SLOTS, EDGE_SLOTS, FACE_ORDER, CENTER_INDEX, facesToPieces, validateFacelets } from "../cubeState.js";
import { applyMoves } from "./moves.js";

// The solver identifies pieces relative to a FIXED color scheme (the scanned
// cube's original centers), not the live centers. This matters because a
// physically-correct M-slice move (M/M2/M') rotates the U/F/D/B centers - so
// once any edge algorithm runs, the live centers no longer name the faces, and
// reading piece identity off them would be wrong. Pinning the six centers back
// to the captured scheme before every facesToPieces read keeps the reference
// frame fixed. (The old move engine never moved centers, so this was masked;
// see moves.js's header for that bug.) Reading is non-mutating - the working
// facelets, including their truthfully-moved centers, are untouched.
function readPieces(facelets, scheme) {
  const pinned = facelets.slice();
  for (const face of FACE_ORDER) pinned[CENTER_INDEX[face]] = scheme[face];
  return facesToPieces(pinned);
}

function schemeOf(facelets) {
  const scheme = {};
  for (const face of FACE_ORDER) scheme[face] = facelets[CENTER_INDEX[face]];
  return scheme;
}
import {
  CORNER_BUFFER,
  EDGE_BUFFER,
  CORNER_LETTERS,
  EDGE_LETTERS,
  cornerAlgorithmFor,
  EDGE_ALGORITHMS,
  SHOOT_TO_UF,
  SHOOT_TO_DB_NO_UM,
  CORE_FLIP_UF_DB,
  SHOOT_TO_UFL,
  SHOOT_TO_UBR_NO_UFL_TOUCH,
  CORE_TWIST_UFL_UBR,
  invertMove,
} from "./speffz.js";

function buildLetterIndex(lettersMap) {
  const bySlot = {};
  for (const [letter, info] of Object.entries(lettersMap)) {
    if (!bySlot[info.slot]) bySlot[info.slot] = letter;
  }
  return bySlot;
}

const CORNER_LETTER_BY_SLOT = buildLetterIndex(CORNER_LETTERS);
const EDGE_LETTER_BY_SLOT = buildLetterIndex(EDGE_LETTERS);

// Corners need the same two-pass split as edges (see the big comment above
// traceEdges): OP's fixed algorithm is a clean 2-corner swap with no side
// effect on other corners (verified by simulation - unlike edges, no M-slice
// complication here), but it's still just a *position* swap. A corner that's
// already sitting in its own slot, just twisted, is never routed through the
// buffer by a reactive chase - nothing ever targets an already-"solved"-looking
// slot - so it silently survives forever unless orientation is fixed in a
// separate pass afterward.
const cornerSlotNames = CORNER_SLOTS.map((s) => s.name);

function traceCornerPermutation(state, scheme) {
  let facelets = state;
  const formulas = [];

  function pieceHomeAt(slotName) {
    const pieces = readPieces(facelets, scheme).corners;
    return cornerSlotNames[pieces[cornerSlotNames.indexOf(slotName)].piece];
  }
  function isPermSolved(slotName) {
    const pieces = readPieces(facelets, scheme).corners;
    return pieces[cornerSlotNames.indexOf(slotName)].piece === cornerSlotNames.indexOf(slotName);
  }

  let guard = 0;
  while (guard++ < 200) {
    if (cornerSlotNames.every((s) => isPermSolved(s))) return { facelets, formulas };

    let letter;
    if (isPermSolved(CORNER_BUFFER)) {
      const unsolved = cornerSlotNames.find((s) => s !== CORNER_BUFFER && !isPermSolved(s));
      if (!unsolved) return { facelets, formulas };
      letter = CORNER_LETTER_BY_SLOT[unsolved];
    } else {
      letter = CORNER_LETTER_BY_SLOT[pieceHomeAt(CORNER_BUFFER)];
    }
    const alg = cornerAlgorithmFor(letter);
    facelets = applyMoves(facelets, alg);
    formulas.push({ label: letter, type: "corner", moves: alg });
  }
  throw new Error("solve: corner permutation trace did not terminate - possible bug or unsolvable state");
}

// Orientation-only pass: every corner already sits in its own slot, so the
// only possible error left is a twist (1 or 2, i.e. +/-120deg). Twist sum is
// physically guaranteed to be 0 mod 3 (validateFacelets checks this at scan
// time; the permutation pass above doesn't touch twist at all). Clears twists
// two corners at a time with CORE_TWIST_UFL_UBR (which adds +2 to whichever
// corner it's conjugated to as "UFL" and +1 to whichever it's conjugated to
// as "UBR") - pairing a 1 with a 2 zeroes both in one shot; when only
// same-value twists remain (always a multiple of 3 of them), zeroing one
// converts another to the opposite value, which the next iteration pairs up.
function traceCornerOrientation(state, scheme) {
  let facelets = state;
  const formulas = [];

  function invertSeq(seq) {
    return [...seq].reverse().map(invertMove);
  }

  function twistedCorners() {
    const pieces = readPieces(facelets, scheme).corners;
    return pieces.map((p, i) => (p.orientation !== 0 ? { slot: cornerSlotNames[i], twist: p.orientation } : null)).filter(Boolean);
  }

  let guard = 0;
  while (guard++ < 20) {
    const twisted = twistedCorners();
    if (twisted.length === 0) return { facelets, formulas };

    const t1 = twisted.find((c) => c.twist === 1);
    const t2 = twisted.find((c) => c.twist === 2);
    // slotA (routed as "UFL") gets +2 (fixes a twist-1 corner); slotB
    // (routed as "UBR") gets +1 (fixes a twist-2 corner). When only one twist
    // value remains (t1 or t2 undefined), there are always >=2 corners
    // sharing it (twist sum must stay a multiple of 3) - fix one and
    // deliberately convert a *different* one to the other value so the next
    // iteration has a matching pair again. Must pick two distinct corners
    // here: t1/t2 can resolve to the same element as a same-value fallback,
    // which would target one physical corner as both ends of the swap.
    let slotA, slotB;
    if (t1 && t2) {
      slotA = t1.slot;
      slotB = t2.slot;
    } else if (t2) {
      const twos = twisted.filter((c) => c.twist === 2);
      slotA = twos[0].slot;
      slotB = twos[1].slot;
    } else {
      const ones = twisted.filter((c) => c.twist === 1);
      slotA = ones[0].slot;
      slotB = ones[1].slot;
    }

    const setupA = SHOOT_TO_UFL[slotA];
    facelets = applyMoves(facelets, setupA);
    const afterSetupA = readPieces(facelets, scheme).corners;
    const bNowAt = cornerSlotNames[afterSetupA.findIndex((p) => cornerSlotNames[p.piece] === slotB)];
    const setupB = SHOOT_TO_UBR_NO_UFL_TOUCH[bNowAt];
    facelets = applyMoves(facelets, setupB);

    facelets = applyMoves(facelets, CORE_TWIST_UFL_UBR);

    const undoB = invertSeq(setupB);
    const undoA = invertSeq(setupA);
    facelets = applyMoves(facelets, undoB);
    facelets = applyMoves(facelets, undoA);

    const moves = [...setupA, ...setupB, ...CORE_TWIST_UFL_UBR, ...undoB, ...undoA];
    formulas.push({ label: `twist:${slotA}+${slotB}`, type: "corner", moves });
  }
  throw new Error("solve: corner orientation trace did not terminate - possible bug or unsolvable state");
}

function traceCorners(state, scheme) {
  const permResult = traceCornerPermutation(state, scheme);
  const orientResult = traceCornerOrientation(permResult.facelets, scheme);
  return {
    facelets: orientResult.facelets,
    formulas: [...permResult.formulas, ...orientResult.formulas],
  };
}

// Edges need two decoupled passes - permutation, then orientation - unlike
// corners which solve in one pass. Root cause (found by empirically tracing
// stuck cases, not derived on paper): every edge letter's algorithm is a
// conjugate of the M-slice double-turn, so it always drags along a *fixed*
// side-effect swap of UF<->DB in addition to whatever it's nominally solving.
// A reactive "chase whatever's in the buffer" loop - the one thing that makes
// the corner solver reliable - therefore can't be used unmodified for edges:
// letters C/S (buffer's own targets for UF/DB) are 3-cycles, not swaps, so
// applying "the correct one for right now" repeatedly oscillates forever
// between the same two states without progress. Real BLD M2 solvers handle
// this by never treating "in place but flipped" as unsolved during the
// permutation chase (a lone flipped-but-correctly-seated edge can never be
// picked up by a buffer-swap in the first place - nothing routes *to* an
// already-correct slot) and instead sweep up all orientation errors in one
// separate pass at the end, using a dedicated flip algorithm. See
// docs/rubik/PLAN.md for the failed alternatives (single-letter reactive
// M-slice handling, various bounded searches) this replaced.

const edgeSlotNames = EDGE_SLOTS.map((s) => s.name);
// The only two edge letters whose algorithms aren't order-2 (verified: running
// each letter's algorithm twice from solved only fails to return to solved
// for C/I/S/W - all others are true involutions). C/I are the 3-cycle
// (buffer,DB,UF); S/W are its inverse (buffer,UF,DB). Every other letter's
// side effect is confined to swapping whichever pieces sit at UF/DB, so it's
// safe to route through freely; only these two slots need special handling.
const M_SLICE_RESIDUAL = ["UF", "DB"];
const NORMAL_TARGETS = edgeSlotNames.filter((s) => s !== EDGE_BUFFER && !M_SLICE_RESIDUAL.includes(s));

// Permutation-only pass: solves where every edge *sits*, ignoring flips
// entirely (a piece sitting in its own slot, flipped or not, counts as done
// here). Mirrors the corner algorithm's reactive chase + break-in for the 10
// "normal" slots (buffer + 8 edges + UB) - all of those letters are order-2,
// so this behaves exactly like corners and always terminates cleanly. UF/DB
// are the exception: since C/S are 3-cycles, applying one *always* disturbs
// whichever of UF/DB it isn't nominally targeting. If that other slot already
// had its own correct piece (checked via home right after the first
// application), applying the same letter a second time cycles the displaced
// piece back into the buffer instead of leaving it stranded mid-cycle -
// verified empirically to always terminate (see docs/rubik/PLAN.md).
function traceEdgePermutation(state, scheme) {
  let facelets = state;
  const formulas = [];

  function pieceHomeAt(slotName) {
    const pieces = readPieces(facelets, scheme).edges;
    return edgeSlotNames[pieces[edgeSlotNames.indexOf(slotName)].piece];
  }
  function isPermSolved(slotName) {
    const pieces = readPieces(facelets, scheme).edges;
    return pieces[edgeSlotNames.indexOf(slotName)].piece === edgeSlotNames.indexOf(slotName);
  }
  function applyLetter(letter) {
    facelets = applyMoves(facelets, EDGE_ALGORITHMS[letter]);
    formulas.push({ label: letter, type: "edge", moves: EDGE_ALGORITHMS[letter] });
  }

  let detourPtr = -1;
  function pickDetour(candidates) {
    detourPtr = (detourPtr + 1) % candidates.length;
    return candidates[detourPtr];
  }

  let guard = 0;
  while (guard++ < 200) {
    if (edgeSlotNames.every((s) => isPermSolved(s))) return { facelets, formulas };

    const home = pieceHomeAt(EDGE_BUFFER);

    if (NORMAL_TARGETS.includes(home)) {
      applyLetter(EDGE_LETTER_BY_SLOT[home]);
      continue;
    }
    if (home === EDGE_BUFFER) {
      const unsolved = NORMAL_TARGETS.filter((s) => !isPermSolved(s));
      if (unsolved.length > 0) {
        applyLetter(EDGE_LETTER_BY_SLOT[pickDetour(unsolved)]);
        continue;
      }
      break; // only the {buffer, UF, DB} residual can possibly remain
    }

    // home is UF or DB - see function comment for the double-apply rule.
    const letter = home === "UF" ? "S" : "C";
    applyLetter(letter);
    const newHome = pieceHomeAt(EDGE_BUFFER);
    if (!NORMAL_TARGETS.includes(newHome) && newHome !== EDGE_BUFFER) {
      applyLetter(letter);
    }
  }
  if (guard >= 200) {
    throw new Error("solve: edge permutation trace did not terminate - possible bug or unsolvable state");
  }
  return { facelets, formulas };
}

// Orientation-only pass: run after permutation is fully solved, so every edge
// already sits in its own slot - the only possible error left is a flip.
// Physically guaranteed to be an even-sized set (validateFacelets checks this
// at scan time, and nothing in the permutation pass above changes the parity
// of that invariant), so pairing them up two at a time and clearing each pair
// with the dedicated flip algorithm always finishes clean.
function traceEdgeOrientation(state, scheme) {
  let facelets = state;
  const formulas = [];

  const pieces = readPieces(facelets, scheme).edges;
  const flipped = pieces.map((p, i) => (p.orientation === 1 ? edgeSlotNames[i] : null)).filter(Boolean);
  if (flipped.length % 2 !== 0) {
    throw new Error("solve: odd number of flipped edges after permutation solve - invalid/unsolvable state");
  }

  function invertSeq(seq) {
    return [...seq].reverse().map(invertMove);
  }

  for (let i = 0; i < flipped.length; i += 2) {
    // Permutation is fully solved and setup+undo is a literal round trip, so
    // it restores permutation exactly on every iteration - each pair's slot
    // names are still just their own names when we get here.
    const slotX = flipped[i];
    const slotY = flipped[i + 1];

    const setupX = SHOOT_TO_UF[slotX];
    facelets = applyMoves(facelets, setupX);
    // setupX moved slotY's piece somewhere else too - find where, so the
    // second setup (which must avoid U/M to not disturb slotX at UF) targets
    // the right physical slot.
    const afterSetupX = readPieces(facelets, scheme).edges;
    const yNowAt = edgeSlotNames[afterSetupX.findIndex((p) => edgeSlotNames[p.piece] === slotY)];
    const setupY = SHOOT_TO_DB_NO_UM[yNowAt];
    facelets = applyMoves(facelets, setupY);

    facelets = applyMoves(facelets, CORE_FLIP_UF_DB);

    const undoY = invertSeq(setupY);
    const undoX = invertSeq(setupX);
    facelets = applyMoves(facelets, undoY);
    facelets = applyMoves(facelets, undoX);

    const moves = [...setupX, ...setupY, ...CORE_FLIP_UF_DB, ...undoY, ...undoX];
    formulas.push({ label: `flip:${slotX}+${slotY}`, type: "edge", moves });
  }

  return { facelets, formulas };
}

function traceEdges(state, scheme) {
  const permResult = traceEdgePermutation(state, scheme);
  const orientResult = traceEdgeOrientation(permResult.facelets, scheme);
  return {
    facelets: orientResult.facelets,
    formulas: [...permResult.formulas, ...orientResult.formulas],
  };
}

// Returns { formulas, solvedFacelets } or throws if the input isn't a legal
// cube state. formulas is an array of { label, type: 'corner'|'edge', moves }
// in execution order - each entry is one complete setup+alg+undo swap.
export function solveM2OP(facelets) {
  const validation = validateFacelets(facelets);
  if (!validation.valid) {
    throw new Error(`solveM2OP: invalid cube state - ${validation.reason}`);
  }

  const scheme = schemeOf(facelets);
  const cornerResult = traceCorners(facelets, scheme);
  const edgeResult = traceEdges(cornerResult.facelets, scheme);

  const formulas = [...cornerResult.formulas, ...edgeResult.formulas];
  let solved = edgeResult.facelets;

  // M-slice center parity: every M2 edge algorithm rotates the U/F/D/B centers,
  // so when the net M-slice count across the solve is odd, those four centers
  // end up swapped (U<->D, F<->B) with all pieces otherwise solved - a real,
  // visible defect on a physical cube. CENTER_PARITY_FIX swaps exactly those
  // four centers back and touches nothing else (verified by search on the
  // corrected engine). Only appended when the cube isn't already fully solved.
  if (!isSolvedFacelets(solved)) {
    const fixed = applyMoves(solved, CENTER_PARITY_FIX);
    if (isSolvedFacelets(fixed)) {
      formulas.push({ label: "hoán vị tâm (M-slice)", type: "edge", moves: CENTER_PARITY_FIX });
      solved = fixed;
    }
  }

  return { formulas, solvedFacelets: solved };
}

// Swaps exactly the U<->D and F<->B centers, everything else untouched -
// clears the M-slice center parity (see solveM2OP). Involution.
const CENTER_PARITY_FIX = ["U2", "M'", "D2", "U2", "M'", "D2"];

// A cube is solved iff every face is a single color, i.e. each facelet matches
// its own face's center. This is reference-free (doesn't assume a particular
// color scheme) and, unlike a piece check relative to live centers, correctly
// catches a residual center rotation left by an unbalanced M-slice count - a
// real possibility now that M moves centers (see moves.js/readPieces).
export function isSolvedFacelets(facelets) {
  return FACE_ORDER.every((face) => {
    const center = facelets[CENTER_INDEX[face]];
    const start = CENTER_INDEX[face] - 4; // face's first facelet (center is +4)
    for (let n = 0; n < 9; n++) if (facelets[start + n] !== center) return false;
    return true;
  });
}
