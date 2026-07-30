import * as THREE from "three";
import { CORNER_SLOTS, EDGE_SLOTS, facesToPieces } from "./cubeState.js";

// Generalizes useRubikCube.js's resetToSolved() (snap-to-known-solved-
// baseline) to snap-to-ANY-target-state, computed directly from a facelets
// array - so a camera scan (which produces an arbitrary, usually unsolved,
// facelets array) can set the 3D cube's pose without ever animating through
// pivot/attach move-by-move, sidestepping the M-slice edge-orientation drift
// bug documented in docs/rubik/PLAN.md's "Module 3" (that bug only affects
// pieces that pass through simulated moves - it can't affect a pose computed
// straight from the target state).
//
// Grid axes match cubeGrid.js: +X=R, -X=L, +Y=U, -Y=D, +Z=F, -Z=B.
const FACE_DIR = {
  U: [0, 1, 0],
  D: [0, -1, 0],
  R: [1, 0, 0],
  L: [-1, 0, 0],
  F: [0, 0, 1],
  B: [0, 0, -1],
};

// Corner/edge slot names are made of their own facelet letters in reading
// order (verified directly against CORNER_SLOTS/EDGE_SLOTS in cubeState.js -
// e.g. "URF" has facelets [U9,R1,F3], same U,R,F order as the name) so both
// the slot's grid position and its "reading direction" sequence can be read
// straight off the name string, no separate lookup table needed.
function gridCoordOf(name) {
  let x = 0,
    y = 0,
    z = 0;
  for (const ch of name) {
    const [dx, dy, dz] = FACE_DIR[ch];
    x += dx;
    y += dy;
    z += dz;
  }
  return [x, y, z];
}

function dirSequenceOf(name) {
  return [...name].map((ch) => FACE_DIR[ch]);
}

function mod(n, m) {
  return ((n % m) + m) % m;
}

// Rotation quaternion that maps the WORLD directions fromA->toA and
// fromB->toB simultaneously (fromA/fromB and toA/toB are each pairs of
// orthogonal unit vectors - true for any 2 distinct face-normals of a cube
// piece). Built from THREE.js's own basis/matrix-invert primitives rather
// than hand-rolled linear algebra, specifically to avoid repeating the
// "hand-derived rotation direction was backwards" bug already hit once this
// session (see faceOrientation.js) - less surface area to get sign-flipped.
function rotationFromDirectionPairs(fromA, fromB, toA, toB) {
  const fA = new THREE.Vector3(...fromA);
  const fB = new THREE.Vector3(...fromB);
  const fC = new THREE.Vector3().crossVectors(fA, fB);
  const tA = new THREE.Vector3(...toA);
  const tB = new THREE.Vector3(...toB);
  const tC = new THREE.Vector3().crossVectors(tA, tB);

  const from = new THREE.Matrix4().makeBasis(fA, fB, fC);
  const to = new THREE.Matrix4().makeBasis(tA, tB, tC);
  const r = to.multiply(from.invert());
  return new THREE.Quaternion().setFromRotationMatrix(r);
}

// pieceHomeQuaternions: { corner: THREE.Quaternion[8], edge: THREE.Quaternion[12] } -
// each piece's captured quaternion at the solved baseline (from
// solvedSnapshotRef in useRubikCube.js). Needed because a piece's physical
// mesh can have an arbitrary local orientation baked in from the GLB export;
// the target quaternion is that home orientation further rotated by
// whatever this facelets array implies, not an absolute orientation in a
// vacuum - composing with the home quaternion is what makes this correct
// regardless of the model's own local axes.
//
// Returns an array of { type: "corner"|"edge", pieceIndex, grid: [x,y,z],
// quaternion: THREE.Quaternion } for all 20 corner+edge pieces. Centers are
// deliberately omitted - they never permute on a 3x3, and a center's own
// rotation about its face-normal is cosmetically invisible (full symmetry),
// so callers should leave center cubies exactly at their solved transform.
export function computeCornerEdgeTargets(facelets, pieceHomeQuaternions) {
  const { corners, edges } = facesToPieces(facelets);
  const targets = [];

  for (const { slot, piece, orientation } of corners) {
    const slotName = CORNER_SLOTS[slot].name;
    const pieceName = CORNER_SLOTS[piece].name;
    const dirX = dirSequenceOf(slotName);
    const dirP = dirSequenceOf(pieceName);
    const toA = dirX[mod(0 - orientation, 3)];
    const toB = dirX[mod(1 - orientation, 3)];
    const worldRotation = rotationFromDirectionPairs(dirP[0], dirP[1], toA, toB);
    const quaternion = worldRotation.multiply(pieceHomeQuaternions.corner[piece]);
    targets.push({ type: "corner", pieceIndex: piece, grid: gridCoordOf(slotName), quaternion });
  }

  for (const { slot, piece, orientation } of edges) {
    const slotName = EDGE_SLOTS[slot].name;
    const pieceName = EDGE_SLOTS[piece].name;
    const dirX = dirSequenceOf(slotName);
    const dirP = dirSequenceOf(pieceName);
    const toA = dirX[mod(0 - orientation, 2)];
    const toB = dirX[mod(1 - orientation, 2)];
    const worldRotation = rotationFromDirectionPairs(dirP[0], dirP[1], toA, toB);
    const quaternion = worldRotation.multiply(pieceHomeQuaternions.edge[piece]);
    targets.push({ type: "edge", pieceIndex: piece, grid: gridCoordOf(slotName), quaternion });
  }

  return targets;
}

// Grid coordinate of each corner/edge piece's own home slot, in
// CORNER_SLOTS/EDGE_SLOTS order - used by callers to identify which live
// cubie Object3D corresponds to which piece index (match by solved-state
// grid coordinate, captured once at mount).
export const CORNER_HOME_GRID = CORNER_SLOTS.map((s) => gridCoordOf(s.name));
export const EDGE_HOME_GRID = EDGE_SLOTS.map((s) => gridCoordOf(s.name));
