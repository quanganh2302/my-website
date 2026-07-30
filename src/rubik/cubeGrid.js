// Pure cube-state math: no React, no three.js imports besides types passed in by caller.
// Grid coordinates are recomputed from each cubie's actual loaded world position instead of
// trusting the glTF "grid_x/y/z" extras, because Blender's Z-up -> three.js Y-up export
// conversion does not guarantee those stored axis labels still line up with three.js's own
// X/Y/Z after import. Recomputing directly against three.js's own axes sidesteps that.

function clusterAxis(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const gaps = [];
  for (let i = 1; i < sorted.length; i++) {
    gaps.push({ index: i, gap: sorted[i] - sorted[i - 1] });
  }
  gaps.sort((a, b) => b.gap - a.gap);
  const splitIndices = gaps
    .slice(0, 2)
    .map((g) => g.index)
    .sort((a, b) => a - b);
  const groups = [
    sorted.slice(0, splitIndices[0]),
    sorted.slice(splitIndices[0], splitIndices[1]),
    sorted.slice(splitIndices[1]),
  ];
  return groups.map((g) => g.reduce((a, b) => a + b, 0) / g.length);
}

function nearestIndex(value, clusterCenters) {
  let best = 0;
  let bestDist = Infinity;
  clusterCenters.forEach((c, i) => {
    const d = Math.abs(value - c);
    if (d < bestDist) {
      bestDist = d;
      best = i;
    }
  });
  return best;
}

// cubies: [{ object, position: {x,y,z} }] - must be exactly 27 entries (full 3x3x3 incl. core)
// returns Map<object, {gx, gy, gz}>
export function computeGridCoords(cubies) {
  const xs = clusterAxis(cubies.map((c) => c.position.x));
  const ys = clusterAxis(cubies.map((c) => c.position.y));
  const zs = clusterAxis(cubies.map((c) => c.position.z));

  const result = new Map();
  for (const c of cubies) {
    const gx = nearestIndex(c.position.x, xs) - 1;
    const gy = nearestIndex(c.position.y, ys) - 1;
    const gz = nearestIndex(c.position.z, zs) - 1;
    result.set(c.object, { gx, gy, gz });
  }
  return result;
}

// Rotate an integer grid coordinate by `steps` * 90deg around `axis` ('x'|'y'|'z').
// Formulas from standard right-hand rotation matrices for +90deg about each axis:
//   X: (y,z) -> (-z, y)     Y: (x,z) -> (z, -x)     Z: (x,y) -> (-y, x)
export function rotateGridCoord([x, y, z], axis, steps) {
  let n = ((steps % 4) + 4) % 4;
  let [cx, cy, cz] = [x, y, z];
  for (let i = 0; i < n; i++) {
    if (axis === "x") {
      [cy, cz] = [-cz, cy];
    } else if (axis === "y") {
      [cx, cz] = [cz, -cx];
    } else {
      [cx, cy] = [-cy, cx];
    }
  }
  return [cx, cy, cz];
}

// Move table: axis + which layer (grid value on that axis) it selects + base rotation steps
// for a single clockwise turn, viewed from outside the face (standard cube notation).
// Derivation: viewed from the face's outward-normal side looking inward, clockwise rotation
// is a NEGATIVE turn about the outward axis when the layer is on the +1 side, and POSITIVE
// when the layer is on the -1 side (viewing from the opposite end of an axis reverses the
// apparent rotation direction). Verify visually and flip sign here if a face spins backwards.
// layer can be an array to turn several layers together (whole-cube moves) -
// the solver's algorithms use "x", so the 3D player needs to animate that too
// or it would silently desync from the facelet model.
// Exported so solver/moves.js can derive its facelet permutations from the
// EXACT same move kinematics the 3D player animates. These two used to be
// defined independently and silently diverged on M/x/y (the facelet versions
// were physically wrong - they never moved centers, among other errors - so
// solutions solved a "fantasy" cube that the real cube/3D view never matched,
// which the end-of-playback snap was hiding). Single source of truth now.
export const BASE_MOVES = {
  U: { axis: "y", layer: 1, steps: -1 },
  D: { axis: "y", layer: -1, steps: 1 },
  R: { axis: "x", layer: 1, steps: -1 },
  L: { axis: "x", layer: -1, steps: 1 },
  F: { axis: "z", layer: 1, steps: -1 },
  B: { axis: "z", layer: -1, steps: 1 },
  M: { axis: "x", layer: 0, steps: 1 },
  E: { axis: "y", layer: 0, steps: 1 },
  S: { axis: "z", layer: 0, steps: -1 },
  x: { axis: "x", layer: [-1, 0, 1], steps: -1 },
  y: { axis: "y", layer: [-1, 0, 1], steps: -1 },
};

export const MOVE_TABLE = Object.fromEntries(
  Object.entries(BASE_MOVES).flatMap(([name, m]) => [
    [name, m],
    [`${name}'`, { ...m, steps: -m.steps }],
    [`${name}2`, { ...m, steps: m.steps * 2 }],
  ])
);

// "u" (wide U) isn't a single uniform rotation - it's not just "U layer +
// middle layer turning together with D left alone". The solver's move
// engine (solver/moves.js) implements it as a whole-cube "y" rotation
// followed by three "D" turns, and that composition happens to *also* spin
// the D layer 180deg as a side effect (confirmed by simulation, not by
// design - "y" then a single "D" would cancel cleanly, but the solver uses
// three). The visual player has to reproduce that exact side effect too,
// or a formula using "u" would visually diverge from the cube the solver
// actually solved. So "u" is expanded into that same 4-move sequence here
// instead of getting its own MOVE_TABLE entry.
const WIDE_MOVE_EXPANSIONS = {
  u: ["y", "D", "D", "D"],
};

export function expandMove(name) {
  const base = name.replace(/['2]/g, "");
  const expansion = WIDE_MOVE_EXPANSIONS[base];
  if (!expansion) return null;
  const suffix = name.slice(base.length);
  const turns = suffix === "2" ? 2 : suffix === "'" ? 3 : 1;
  const out = [];
  for (let i = 0; i < turns; i++) out.push(...expansion);
  return out;
}

export function isValidMove(name) {
  return name in MOVE_TABLE || name.replace(/['2]/g, "") in WIDE_MOVE_EXPANSIONS;
}
