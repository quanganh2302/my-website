// Facelet-level move simulator, same 54-slot URFDLB indexing as cubeState.js.
//
// Every move's facelet permutation is DERIVED from cube geometry + the 3D
// player's own move kinematics (cubeGrid.js's BASE_MOVES), not hand-written
// per-move tables. An earlier hand-written version (cp/co/ep/eo tables) was
// physically WRONG on the slice/rotation moves M, x, y (and therefore u): it
// never moved centers on M, and had incorrect edge orientation/permutation -
// so a solution that "solved" this model left a real cube (and the 3D view)
// unsolved. That was masked by a snap-to-solved at the end of playback. Deriving
// straight from the same geometry the 3D player rotates guarantees the facelet
// model and the animation can never disagree again. Verified: applying any
// move here produces the identical facelet result as physically rotating the
// 3D cubies (see the move cross-check + end-to-end physical solve tests).

import { CORNER_SLOTS, EDGE_SLOTS, FACE_START, FACE_ORDER, CENTER_INDEX } from "../cubeState.js";
import { BASE_MOVES, expandMove } from "../cubeGrid.js";

// Outward normal of each face, in three.js axes (+y=U, +x=R, +z=F) - the same
// axis convention cubeGrid.js's BASE_MOVES/rotateGridCoord use.
const NORMAL = {
  U: [0, 1, 0],
  R: [1, 0, 0],
  F: [0, 0, 1],
  D: [0, -1, 0],
  L: [-1, 0, 0],
  B: [0, 0, -1],
};
const AXIS_INDEX = { x: 0, y: 1, z: 2 };

// Identical rotation to cubeGrid.js's rotateGridCoord (right-hand, +90deg per
// step): X:(y,z)->(-z,y)  Y:(x,z)->(z,-x)  Z:(x,y)->(-y,x). Kept as a local
// copy so a vector (a sticker's grid position OR its outward normal) can be
// rotated without importing three.js.
function rotateVec([x, y, z], axis, steps) {
  const n = ((steps % 4) + 4) % 4;
  let [cx, cy, cz] = [x, y, z];
  for (let i = 0; i < n; i++) {
    if (axis === "x") [cy, cz] = [-cz, cy];
    else if (axis === "y") [cx, cz] = [cz, -cx];
    else [cx, cy] = [-cy, cx];
  }
  return [cx, cy, cz];
}

const faceOf = (i) => FACE_ORDER.find((f) => i >= FACE_START[f] && i < FACE_START[f] + 9);
// A slot's grid position is the sum of the outward normals of the faces named
// in its slot name (e.g. "URF" -> U+R+F = (1,1,1); edge "UF" -> (0,1,1)).
const posFromName = (name) => [...name].reduce((p, ch) => [p[0] + NORMAL[ch][0], p[1] + NORMAL[ch][1], p[2] + NORMAL[ch][2]], [0, 0, 0]);

// facelet index -> { pos (the cubie's grid coord), normal (which way this
// sticker faces) }, derived straight from cubeState.js's own slot definitions
// so it is guaranteed consistent with the rest of the model.
const SLOT_GEOM = new Array(54);
for (const s of CORNER_SLOTS) {
  const pos = posFromName(s.name);
  for (const fi of s.facelets) SLOT_GEOM[fi] = { pos, normal: NORMAL[faceOf(fi)] };
}
for (const s of EDGE_SLOTS) {
  const pos = posFromName(s.name);
  for (const fi of s.facelets) SLOT_GEOM[fi] = { pos, normal: NORMAL[faceOf(fi)] };
}
for (const f of FACE_ORDER) {
  SLOT_GEOM[CENTER_INDEX[f]] = { pos: NORMAL[f], normal: NORMAL[f] };
}

const geomKey = (pos, nrm) => `${pos.join(",")}|${nrm.join(",")}`;
const INDEX_BY_GEOM = new Map(SLOT_GEOM.map((g, i) => [geomKey(g.pos, g.normal), i]));

// For a base move, perm[destIndex] = the source facelet index whose color ends
// up at destIndex. Built by physically rotating each in-layer sticker's (pos,
// normal) and looking up which fixed slot it lands in.
function buildPermutation(move) {
  const inLayer = Array.isArray(move.layer) ? (v) => move.layer.includes(v) : (v) => v === move.layer;
  const ai = AXIS_INDEX[move.axis];
  const perm = new Array(54);
  for (let src = 0; src < 54; src++) {
    let { pos, normal } = SLOT_GEOM[src];
    if (inLayer(pos[ai])) {
      pos = rotateVec(pos, move.axis, move.steps);
      normal = rotateVec(normal, move.axis, move.steps);
    }
    perm[INDEX_BY_GEOM.get(geomKey(pos, normal))] = src;
  }
  return perm;
}

const PERMUTATIONS = Object.fromEntries(Object.entries(BASE_MOVES).map(([name, m]) => [name, buildPermutation(m)]));

function applyPermutation(facelets, perm) {
  return perm.map((src) => facelets[src]);
}

// moveName: a face/slice/rotation token with optional "'" or "2" suffix
// (e.g. "R", "U'", "M2", "x'"), or a wide move ("u", "u'", "u2") which is
// expanded via cubeGrid.js's expandMove - the same expansion the 3D player
// animates - so wide moves stay in lockstep with the visual too.
export function applyMove(facelets, moveName) {
  const expansion = expandMove(moveName);
  if (expansion) return expansion.reduce((f, t) => applyMove(f, t), facelets);

  const face = moveName[0];
  const perm = PERMUTATIONS[face];
  if (!perm) throw new Error(`applyMove: unsupported move "${moveName}"`);
  const suffix = moveName.slice(1);
  const turns = suffix === "2" ? 2 : suffix === "'" ? 3 : 1;
  let result = facelets;
  for (let i = 0; i < turns; i++) result = applyPermutation(result, perm);
  return result;
}

export function applyMoves(facelets, moveNames) {
  return moveNames.reduce((f, m) => applyMove(f, m), facelets);
}
