// Beginner "Layer-by-Layer" (LBL) solver, following the cubelelo.com tutorial:
// white cross + corners (first layer, built on the DOWN face), middle layer,
// then the last layer on top (yellow cross -> corner orient -> permutation).
//
// The solver works in a FIXED orientation (first layer = D, last layer = U) so
// piece identity stays stable (no whole-cube rotations that would move the
// centres). Every stage reads the live cube via facesToPieces, detects the
// case, and applies a standard algorithm; correctness is verified end-to-end
// against the physically-correct move engine (see the beginner solve test).
//
// solveBeginner() additionally emits a whole-cube "x2" flip between the first
// two layers and the last layer, so the 3D playback brings the (originally
// bottom) working face up to the top for easy viewing - the first two layers
// are shown reflected onto the top via that same convention. See the flip
// handling at the bottom.

import { CORNER_SLOTS, EDGE_SLOTS, buildSolvedFacelets, facesToPieces, validateFacelets } from "../cubeState.js";
import { applyMove, applyMoves } from "./moves.js";

const EDGE_NAMES = EDGE_SLOTS.map((s) => s.name);
const CORNER_NAMES = CORNER_SLOTS.map((s) => s.name);
const EI = Object.fromEntries(EDGE_NAMES.map((n, i) => [n, i]));
const CI = Object.fromEntries(CORNER_NAMES.map((n, i) => [n, i]));

// --- state reading (fixed frame) --------------------------------------------

function edgeState(f) {
  // pieces.edges[slot] = { piece, orientation }; invert to "where is piece P".
  const p = facesToPieces(f).edges;
  const locOf = new Array(12); // pieceIndex -> { slot, ori }
  p.forEach((e, slot) => (locOf[e.piece] = { slot, ori: e.orientation }));
  return { atSlot: p, locOf };
}
function cornerState(f) {
  const p = facesToPieces(f).corners;
  const locOf = new Array(8);
  p.forEach((c, slot) => (locOf[c.piece] = { slot, ori: c.orientation }));
  return { atSlot: p, locOf };
}

// --- move helpers ------------------------------------------------------------

// Apply a list of moves to the facelets and also push them onto `out`.
function run(state, moves, out) {
  for (const m of moves) {
    state = applyMove(state, m);
    out.push(m);
  }
  return state;
}

// -----------------------------------------------------------------------------
// Stage 1: white cross on D (edges DF, DR, DB, DL home + oriented)
//
// The tutorial builds the cross by "manual placement" (no algorithm), so it's
// solved here with a short IDA* search - which is exactly that: the shortest
// intuitive way to place the four edges. A per-edge distance table gives an
// admissible heuristic so the search is fast.
// -----------------------------------------------------------------------------

const MOVES18 = [];
for (const face of ["U", "D", "L", "R", "F", "B"]) for (const suf of ["", "'", "2"]) MOVES18.push(face + suf);

// Per-move edge transition: slotFrom -> { to: slotTo, dOri }. A move permutes
// the edge slots (and flips some) identically regardless of what occupies them,
// so this is read once from a solved cube and reused for any state.
const EDGE_TRANS = {};
{
  const solved = buildSolvedFacelets({ U: "U", R: "R", F: "F", D: "D", L: "L", B: "B" });
  for (const mv of MOVES18) {
    const edges = facesToPieces(applyMove(solved, mv)).edges; // edges[dest] = {piece(=slotFrom), orientation}
    const trans = new Array(12);
    edges.forEach((e, dest) => (trans[e.piece] = { to: dest, dOri: e.orientation }));
    EDGE_TRANS[mv] = trans;
  }
}

const CROSS_HOMES = ["DF", "DR", "DB", "DL"].map((n) => EI[n]);
// dist[home][slot][ori] = min moves to bring that edge from (slot,ori) home.
const CROSS_DIST = CROSS_HOMES.map((home) => {
  const dist = Array.from({ length: 12 }, () => [Infinity, Infinity]);
  dist[home][0] = 0;
  let frontier = [[home, 0]];
  let d = 0;
  while (frontier.length) {
    const next = [];
    for (const [slot, ori] of frontier) {
      for (const mv of MOVES18) {
        const t = EDGE_TRANS[mv][slot];
        const no = (ori + t.dOri) % 2;
        if (dist[t.to][no] > d + 1) {
          dist[t.to][no] = d + 1;
          next.push([t.to, no]);
        }
      }
    }
    frontier = next;
    d++;
  }
  return dist;
});

function solveCross(f, out) {
  const edges = facesToPieces(f).edges;
  const loc = new Array(12);
  edges.forEach((e, slot) => (loc[e.piece] = { slot, ori: e.orientation }));
  // Working state = the 4 cross pieces' (slot, ori); tracked via EDGE_TRANS so
  // the search never re-reads the whole cube.
  const start = CROSS_HOMES.map((h) => ({ slot: loc[h].slot, ori: loc[h].ori }));
  const heur = (st) => Math.max(...st.map((p, i) => CROSS_DIST[i][p.slot][p.ori]));

  const step = (st, mv) =>
    st.map((p) => {
      const t = EDGE_TRANS[mv][p.slot];
      return { slot: t.to, ori: (p.ori + t.dOri) % 2 };
    });

  function dfs(st, g, thresh, path, last) {
    const h = heur(st);
    if (g + h > thresh) return false;
    if (h === 0) return true;
    for (const mv of MOVES18) {
      if (mv[0] === last) continue;
      path.push(mv);
      if (dfs(step(st, mv), g + 1, thresh, path, mv[0])) return true;
      path.pop();
    }
    return false;
  }

  for (let thresh = heur(start); thresh <= 10; thresh++) {
    const path = [];
    if (dfs(start, 0, thresh, path, "")) return run(f, path, out);
  }
  throw new Error("beginner cross: search failed");
}

// --- generic IDA* piece placement (used for the first two layers) ------------
// Corner slot->slot (+orientation delta, mod 3) transition, same idea as edges.
const CORNER_TRANS = {};
{
  const solved = buildSolvedFacelets({ U: "U", R: "R", F: "F", D: "D", L: "L", B: "B" });
  for (const mv of MOVES18) {
    const corners = facesToPieces(applyMove(solved, mv)).corners;
    const trans = new Array(8);
    corners.forEach((c, dest) => (trans[c.piece] = { to: dest, dOri: c.orientation }));
    CORNER_TRANS[mv] = trans;
  }
}

function buildDist(homes, TRANS, oriMod, size) {
  // dist[slot][ori] = min moves to bring a piece from (slot,ori) to (home,0).
  const dist = Array.from({ length: size }, () => new Array(oriMod).fill(Infinity));
  dist[homes][0] = 0;
  let frontier = [[homes, 0]];
  let d = 0;
  while (frontier.length) {
    const next = [];
    for (const [slot, ori] of frontier) {
      for (const mv of MOVES18) {
        const t = TRANS[mv][slot];
        const no = (ori + t.dOri) % oriMod;
        if (dist[t.to][no] > d + 1) {
          dist[t.to][no] = d + 1;
          next.push([t.to, no]);
        }
      }
    }
    frontier = next;
    d++;
  }
  return dist;
}
const EDGE_DIST = Array.from({ length: 12 }, (_, h) => buildDist(h, EDGE_TRANS, 2, 12));
const CORNER_DIST = Array.from({ length: 8 }, (_, h) => buildDist(h, CORNER_TRANS, 3, 8));

// Bring every listed edge/corner piece home simultaneously (already-home ones
// are kept home). IDA* over just those pieces; heuristic = the largest single-
// piece distance (admissible), so previously-solved pieces are restored too.
function achieve(f, edgeHomes, cornerHomes, out, maxThresh = 20) {
  const pcs = facesToPieces(f);
  const eLoc = new Array(12);
  pcs.edges.forEach((e, slot) => (eLoc[e.piece] = { slot, ori: e.orientation }));
  const cLoc = new Array(8);
  pcs.corners.forEach((c, slot) => (cLoc[c.piece] = { slot, ori: c.orientation }));

  const es = edgeHomes.map((h) => ({ slot: eLoc[h].slot, ori: eLoc[h].ori, dist: EDGE_DIST[h] }));
  const cs = cornerHomes.map((h) => ({ slot: cLoc[h].slot, ori: cLoc[h].ori, dist: CORNER_DIST[h] }));

  const heur = (E, C) => {
    let m = 0;
    for (const p of E) if (p.dist[p.slot][p.ori] > m) m = p.dist[p.slot][p.ori];
    for (const p of C) if (p.dist[p.slot][p.ori] > m) m = p.dist[p.slot][p.ori];
    return m;
  };
  const stepE = (E, mv) => E.map((p) => { const t = EDGE_TRANS[mv][p.slot]; return { slot: t.to, ori: (p.ori + t.dOri) % 2, dist: p.dist }; });
  const stepC = (C, mv) => C.map((p) => { const t = CORNER_TRANS[mv][p.slot]; return { slot: t.to, ori: (p.ori + t.dOri) % 3, dist: p.dist }; });

  function dfs(E, C, g, thresh, path, last) {
    const h = heur(E, C);
    if (g + h > thresh) return false;
    if (h === 0) return true;
    for (const mv of MOVES18) {
      if (mv[0] === last) continue;
      path.push(mv);
      if (dfs(stepE(E, mv), stepC(C, mv), g + 1, thresh, path, mv[0])) return true;
      path.pop();
    }
    return false;
  }

  for (let thresh = heur(es, cs); thresh <= maxThresh; thresh++) {
    const path = [];
    if (dfs(es, cs, 0, thresh, path, "")) return run(f, path, out);
  }
  throw new Error("beginner achieve: search failed");
}

const CROSS_EDGE_HOMES = ["DF", "DR", "DB", "DL"].map((n) => EI[n]);
const FL_CORNER_HOMES = ["DFR", "DRB", "DBL", "DLF"].map((n) => CI[n]);
const MID_EDGE_HOMES = ["FR", "FL", "BL", "BR"].map((n) => EI[n]);

// -----------------------------------------------------------------------------
// Stage 2: first-layer corners (DFR, DLF, DBL, DRB)
// -----------------------------------------------------------------------------

function solveFirstCorners(f, out) {
  // Insert the four first-layer corners one at a time, keeping the cross (and
  // any corner already inserted) intact.
  const done = [];
  for (const h of FL_CORNER_HOMES) {
    done.push(h);
    f = achieve(f, CROSS_EDGE_HOMES, done, out);
  }
  return f;
}

// -----------------------------------------------------------------------------
// Stage 3: middle layer edges (FR, FL, BL, BR)
// -----------------------------------------------------------------------------

// Under a whole-cube y turn the side faces cycle R->F->L->B->R (U/D fixed) - used
// to relabel the two standard middle-edge inserts onto all four E-slice slots.
const Y_MAP = { R: "F", F: "L", L: "B", B: "R", U: "U", D: "D" };
const relabelY = (moves, k) => {
  let r = moves;
  for (let i = 0; i < k; i++) r = r.map((m) => Y_MAP[m[0]] + m.slice(1));
  return r;
};
// The two standard first-layer-safe middle inserts (edge from the top into the
// front-right / front-left slot). Relabelled by y they cover all four slots.
const MID_INSERTS = [
  ["U", "R", "U'", "R'", "U'", "F'", "U", "F"],
  ["U'", "L'", "U", "L", "U", "F", "U'", "F'"],
];
const AUF = [[], ["U"], ["U2"], ["U'"]];

function piecesHome(f, edgeHomes, cornerHomes) {
  const p = facesToPieces(f);
  return (
    edgeHomes.every((h) => p.edges[h].piece === h && p.edges[h].orientation === 0) &&
    cornerHomes.every((h) => p.corners[h].piece === h && p.corners[h].orientation === 0)
  );
}
function slotOfEdge(f, pieceHome) {
  let slot = -1;
  facesToPieces(f).edges.forEach((e, s) => {
    if (e.piece === pieceHome) slot = s;
  });
  return slot;
}

function solveMiddle(f, out) {
  // Insert the four middle-layer edges with the tutorial's insert algorithm,
  // keeping the whole first layer intact. For each edge, brute the small
  // catalogue (AUF x slot-relabel x handedness) and take the candidate that
  // seats it while preserving everything already solved.
  const placed = [...CROSS_EDGE_HOMES];
  for (const target of MID_EDGE_HOMES) {
    // If the target edge is stuck in a middle slot, eject it to the top first.
    for (let g = 0; g < 8 && EDGE_NAMES[slotOfEdge(f, target)][0] !== "U"; g++) {
      let moved = false;
      for (let k = 0; k < 4 && !moved; k++) {
        for (const base of MID_INSERTS) {
          const cand = relabelY(base, k);
          if (EDGE_NAMES[slotOfEdge(applyMoves(f, cand), target)][0] === "U") {
            f = run(f, cand, out);
            moved = true;
            break;
          }
        }
      }
      if (!moved) f = run(f, ["U"], out);
    }
    // Insert from the top.
    let done = false;
    for (const a of AUF) {
      for (let k = 0; k < 4 && !done; k++) {
        for (const base of MID_INSERTS) {
          const cand = [...a, ...relabelY(base, k)];
          if (piecesHome(applyMoves(f, cand), [...placed, target], FL_CORNER_HOMES)) {
            f = run(f, cand, out);
            done = true;
            break;
          }
        }
      }
      if (done) break;
    }
    if (!done) throw new Error(`beginner middle: no insert for ${EDGE_NAMES[target]}`);
    placed.push(target);
  }
  return f;
}

// -----------------------------------------------------------------------------
// Stage 4: yellow cross (orient U edges) - F R U R' U' F'
// -----------------------------------------------------------------------------

// Textbook last-layer algorithms.
const OLL_EDGE = ["F", "R", "U", "R'", "U'", "F'"]; // yellow cross
const SUNE = ["R", "U", "R'", "U", "R", "U2", "R'"]; // orient LL corners
const A_PERM = ["R'", "F", "R'", "B2", "R", "F'", "R'", "B2", "R2"]; // 3-cycle LL corners
const UA_PERM = ["R", "U'", "R", "U", "R", "U", "R", "U'", "R'", "U'", "R2"]; // 3-cycle LL edges
const UB_PERM = ["R2", "U", "R", "U", "R'", "U'", "R'", "U'", "R'", "U", "R'"];

function uEdgesOriented(f) {
  const { atSlot } = edgeState(f);
  return ["UR", "UF", "UL", "UB"].every((n) => atSlot[EI[n]].orientation === 0);
}
function uCornersOriented(f) {
  const { atSlot } = cornerState(f);
  return ["URF", "UFL", "ULB", "UBR"].every((n) => atSlot[CI[n]].orientation === 0);
}
function llSolved(f) {
  const { atSlot: c } = cornerState(f);
  const { atSlot: e } = edgeState(f);
  return (
    ["URF", "UFL", "ULB", "UBR"].every((n) => c[CI[n]].piece === CI[n] && c[CI[n]].orientation === 0) &&
    ["UR", "UF", "UL", "UB"].every((n) => e[EI[n]].piece === EI[n] && e[EI[n]].orientation === 0)
  );
}

// Drives the textbook algorithms: breadth-first over applying whole algorithm
// steps (each preserves the layers below) with U-adjustments, until the stage
// goal is reached. Shallow, so it's fast; robust because it never has to detect
// the exact case - it just searches the small space the algorithms generate.
const AUF_STEPS = [["U"], ["U'"], ["U2"]];
const withAUF = (alg) => [alg, ["U", ...alg], ["U2", ...alg], ["U'", ...alg]];

function bfsApply(f, goalFn, steps, maxDepth, out) {
  if (goalFn(f)) return f;
  let level = [[f, []]];
  const seen = new Set([f.join("")]);
  for (let d = 0; d < maxDepth; d++) {
    const next = [];
    for (const [st, path] of level) {
      for (const seq of steps) {
        const ns = applyMoves(st, seq);
        const np = path.concat(seq);
        if (goalFn(ns)) return run(f, np, out);
        const key = ns.join("");
        if (!seen.has(key)) {
          seen.add(key);
          next.push([ns, np]);
        }
      }
    }
    level = next;
  }
  throw new Error("beginner last layer: goal not reached");
}

function solveOLLEdges(f, out) {
  return bfsApply(f, uEdgesOriented, [...withAUF(OLL_EDGE), ...AUF_STEPS], 4, out);
}
function solveOLLCorners(f, out) {
  return bfsApply(f, uCornersOriented, [...withAUF(SUNE), ...AUF_STEPS], 7, out);
}
function solvePLL(f, out) {
  const steps = [...withAUF(A_PERM), ...withAUF(UA_PERM), ...withAUF(UB_PERM), ...AUF_STEPS];
  return bfsApply(f, llSolved, steps, 5, out);
}

// -----------------------------------------------------------------------------
// Public API
// -----------------------------------------------------------------------------

// x2 relabels faces as U<->D, F<->B (R/L unchanged) - verified against the move
// engine. Used to show the first two layers (built on the bottom) with the cube
// flipped so that bottom face is on top and easy to follow.
const X2_MAP = { U: "D", D: "U", F: "B", B: "F", R: "R", L: "L" };
const relabelX2 = (moves) => moves.map((m) => X2_MAP[m[0]] + m.slice(1));

export function solveBeginner(facelets) {
  const validation = validateFacelets(facelets);
  if (!validation.valid) throw new Error(`solveBeginner: invalid cube - ${validation.reason}`);

  let f = facelets;
  const raw = {};
  let m;
  m = []; f = solveCross(f, m); raw.cross = m;
  m = []; f = solveFirstCorners(f, m); raw.corners = m;
  m = []; f = solveMiddle(f, m); raw.middle = m;
  m = []; f = solveOLLEdges(f, m); raw.ollEdges = m;
  m = []; f = solveOLLCorners(f, m); raw.ollCorners = m;
  m = []; f = solvePLL(f, m); raw.pll = m;

  // Playback: flip the cube so the first layer (solved on the bottom) shows on
  // TOP while the first two layers are built (moves relabelled through x2), then
  // flip back so the last layer is on top too. The two x2 flips cancel, so the
  // net move sequence is identical to the raw solve - it just stays viewable.
  const stages = [
    { label: "Bring bottom up (x2)", type: "edge", moves: ["x2"] },
    { label: "Cross (first layer)", type: "edge", moves: relabelX2(raw.cross) },
    { label: "First-layer corners", type: "corner", moves: relabelX2(raw.corners) },
    { label: "Middle layer", type: "edge", moves: relabelX2(raw.middle) },
    { label: "Flip to last layer (x2)", type: "edge", moves: ["x2"] },
    { label: "Last-layer cross", type: "edge", moves: raw.ollEdges },
    { label: "Orient last-layer corners", type: "corner", moves: raw.ollCorners },
    { label: "Permute last layer", type: "corner", moves: raw.pll },
  ];
  return { stages, solvedFacelets: f };
}

// Exposed for stage-by-stage testing.
export { solveCross, solveFirstCorners, solveMiddle, solveOLLEdges, solveOLLCorners, solvePLL };
