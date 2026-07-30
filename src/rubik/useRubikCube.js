import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import rubikGlb from "@/assets/3d/rubiks_cube.glb";
import { computeGridCoords, rotateGridCoord, MOVE_TABLE, expandMove } from "./cubeGrid";
import { computeCornerEdgeTargets, CORNER_HOME_GRID, EDGE_HOME_GRID } from "./piecePose";

useGLTF.preload(rubikGlb);

function easeInOutQuad(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

// drei's useGLTF caches and shares a single scene graph per URL - every mount
// would otherwise render (and mutate, via the pivot attach/detach below) the
// *same* Object3D instances as every other mount, so remounting to "reset to
// solved" (see Rubik.jsx's cubeKey) silently kept whatever scrambled state
// the shared scene was already in instead of actually resetting anything.
// Cloning once, from the pristine first load, and re-cloning that pristine
// copy on every mount gives each mount its own independent cubies.
let pristineSceneCache = null;

function getFreshScene(sourceScene) {
  if (!pristineSceneCache) {
    pristineSceneCache = sourceScene.clone(true);
  }
  return pristineSceneCache.clone(true);
}

// Loads the rubik model, tracks each cubie's grid position, and exposes a queued
// applyMove(moveName, durationMs) that animates a layer turn via a temporary pivot
// group (three.js Object3D.attach/detach preserves world transform across reparenting).
export function useRubikCube() {
  const { scene: sourceScene } = useGLTF(rubikGlb);
  const scene = useMemo(() => getFreshScene(sourceScene), [sourceScene]);
  const [isAnimating, setIsAnimating] = useState(false);
  const [isReady, setIsReady] = useState(false);

  const cubieStateRef = useRef(new Map()); // Object3D -> {gx,gy,gz}
  const pivotRef = useRef(null);
  const activeAnimRef = useRef(null);
  const queueRef = useRef([]);
  // Solved-state snapshot (position + rotation + grid coord) captured once at
  // load time, before any moves run. The facelet solver and this 3D player now
  // apply identical move kinematics (both driven by cubeGrid.js's BASE_MOVES),
  // so a full solution animates all the way to a genuinely solved cube. The
  // only residual is sub-pixel floating-point accumulation across a long
  // sequence of pivot rotations; resetToSolved() below snaps every cubie back
  // to this known-good baseline to wipe that, once the model confirms solved.
  const solvedSnapshotRef = useRef(null);
  // Grid-coord -> world position lookup (every one of the 27 slots, incl.
  // centers/core) and piece-index -> cubie Object3D lookup (just the 20
  // corner/edge pieces), both derived once from solvedSnapshotRef right
  // after it's captured. setToFacelets() below needs both: a target grid
  // slot's world position never changes regardless of which piece now
  // occupies it, and a target quaternion has to be applied to the SAME
  // physical Object3D that piece has always been (not a fresh one).
  const positionByGridRef = useRef(null);
  const pieceObjectsRef = useRef(null);

  useEffect(() => {
    const cubies = [];
    scene.traverse((obj) => {
      if (obj.name.startsWith("Cubie_")) {
        cubies.push({ object: obj, position: obj.position });
      }
    });
    if (cubies.length !== 27) {
      console.warn(`[rubik] expected 27 cubies, found ${cubies.length}`);
    }
    // Flatten every cubie to be a DIRECT child of `scene` right away, before
    // anything else reads or stores its position/quaternion. Cubies can start
    // out nested under intermediate glTF group(s) with their own transform,
    // so their .position/.quaternion are only meaningful relative to THAT
    // parent - but the first move that touches a cubie permanently reparents
    // it straight onto `scene` via attach() (world-preserving). Without doing
    // this up front, the solved-baseline snapshot below would be captured in
    // the *original* nested parent's basis while resetToSolved() later
    // applies it to cubies now living directly under `scene` - a basis
    // mismatch that corrupts geometry (confirmed by the user's screenshots:
    // a detached floating cubie and overlapping/misaligned layers).
    cubies.forEach(({ object }) => scene.attach(object));
    cubieStateRef.current = computeGridCoords(cubies);
    const snapshot = cubies.map(({ object }) => ({
      object,
      position: object.position.clone(),
      quaternion: object.quaternion.clone(),
      grid: cubieStateRef.current.get(object),
    }));
    solvedSnapshotRef.current = snapshot;

    const gridKey = (gx, gy, gz) => `${gx},${gy},${gz}`;
    const byGrid = new Map(snapshot.map((s) => [gridKey(s.grid.gx, s.grid.gy, s.grid.gz), s]));
    positionByGridRef.current = byGrid;
    pieceObjectsRef.current = {
      corner: CORNER_HOME_GRID.map(([x, y, z]) => byGrid.get(gridKey(x, y, z))),
      edge: EDGE_HOME_GRID.map(([x, y, z]) => byGrid.get(gridKey(x, y, z))),
    };

    const pivot = new THREE.Group();
    pivot.name = "MovePivot";
    scene.add(pivot);
    pivotRef.current = pivot;
    setIsReady(true);

    return () => {
      // safety: if unmounted mid-move, drop any cubies still parked in the pivot back to scene
      if (pivotRef.current) {
        [...pivotRef.current.children].forEach((c) => scene.attach(c));
        scene.remove(pivotRef.current);
      }
    };
  }, [scene]);

  // If a cubie is still parked under the animation pivot (a move was
  // mid-flight when a snap-to-* function got called), its position/
  // quaternion are expressed in the PIVOT's local space, not world space -
  // directly overwriting them would silently apply in the wrong frame.
  // Reattaching to `scene` first (world-preserving) guarantees whatever
  // runs next is always working in world space. In practice neither caller
  // below is invoked mid-animation today, but this makes both safe
  // regardless of that calling discipline holding up in the future.
  const reattachPivotChildren = () => {
    const pivot = pivotRef.current;
    if (pivot && pivot.children.length > 0) {
      [...pivot.children].forEach((c) => scene.attach(c));
    }
  };

  // Instantly snaps every cubie back to its captured solved transform and
  // grid coordinate, and drops any queued/in-flight animation. Only call this
  // when the facelet model confirms the cube is actually solved - it doesn't
  // check anything itself, it just restores the known-good baseline.
  const resetToSolved = useCallback(() => {
    const snapshot = solvedSnapshotRef.current;
    if (!snapshot) return;
    queueRef.current = [];
    activeAnimRef.current = null;
    setIsAnimating(false);
    reattachPivotChildren();
    const newState = new Map();
    for (const { object, position, quaternion, grid } of snapshot) {
      object.position.copy(position);
      object.quaternion.copy(quaternion);
      newState.set(object, { ...grid });
    }
    cubieStateRef.current = newState;
  }, []);

  // Snaps every corner/edge cubie straight to the pose implied by an
  // arbitrary facelets array (e.g. a camera scan result) - generalizes
  // resetToSolved() from "the one known-good solved baseline" to "any
  // target state", computed directly via piecePose.js rather than by
  // animating through simulated moves. This sidesteps the M-slice
  // orientation-drift bug entirely for this use case: that bug only
  // affects pieces that pass through pivot/attach move simulation, and
  // this never does - see docs/rubik/PLAN.md's "Module 4 - snap to
  // arbitrary state" for the geometry derivation and its independent
  // verification. Centers are left untouched (see piecePose.js).
  const setToFacelets = useCallback((facelets) => {
    const positionByGrid = positionByGridRef.current;
    const pieceObjects = pieceObjectsRef.current;
    if (!positionByGrid || !pieceObjects) return;
    queueRef.current = [];
    activeAnimRef.current = null;
    setIsAnimating(false);
    reattachPivotChildren();

    const pieceHomeQuaternions = {
      corner: pieceObjects.corner.map((s) => s.quaternion),
      edge: pieceObjects.edge.map((s) => s.quaternion),
    };
    const targets = computeCornerEdgeTargets(facelets, pieceHomeQuaternions);

    const newState = new Map(cubieStateRef.current);
    for (const t of targets) {
      const { object } = pieceObjects[t.type][t.pieceIndex];
      const slotPosition = positionByGrid.get(`${t.grid[0]},${t.grid[1]},${t.grid[2]}`)?.position;
      if (!slotPosition) continue;
      object.position.copy(slotPosition);
      object.quaternion.copy(t.quaternion);
      newState.set(object, { gx: t.grid[0], gy: t.grid[1], gz: t.grid[2] });
    }
    cubieStateRef.current = newState;
  }, []);

  const runNext = useCallback(() => {
    if (activeAnimRef.current) return;
    const next = queueRef.current.shift();
    if (!next) return;

    const move = MOVE_TABLE[next.moveName];
    if (!move) {
      console.warn(`[rubik] unknown move "${next.moveName}"`);
      next.resolve();
      runNext();
      return;
    }

    const axisKey = `g${move.axis}`;
    const inLayer = Array.isArray(move.layer)
      ? (v) => move.layer.includes(v)
      : (v) => v === move.layer;
    const layerObjects = [...cubieStateRef.current.entries()]
      .filter(([, g]) => inLayer(g[axisKey]))
      .map(([obj]) => obj);

    const pivot = pivotRef.current;
    pivot.rotation.set(0, 0, 0);
    layerObjects.forEach((obj) => pivot.attach(obj));

    setIsAnimating(true);
    activeAnimRef.current = {
      cubies: layerObjects,
      axis: move.axis,
      toAngle: move.steps * (Math.PI / 2),
      elapsed: 0,
      duration: Math.max(1, next.durationMs),
      moveAxis: move.axis,
      moveSteps: move.steps,
      resolve: next.resolve,
    };
  }, []);

  const applyMove = useCallback(
    (moveName, durationMs = 400) => {
      // "u"-type wide moves aren't a single uniform rotation (see cubeGrid.js)
      // - queue their expansion as several quick sub-turns and resolve the
      // one promise the caller is holding only once the last one lands.
      const expansion = expandMove(moveName);
      if (expansion) {
        return new Promise((resolve) => {
          const subDuration = Math.max(1, durationMs / expansion.length);
          expansion.forEach((sub, i) => {
            queueRef.current.push({
              moveName: sub,
              durationMs: subDuration,
              resolve: i === expansion.length - 1 ? resolve : () => {},
            });
          });
          runNext();
        });
      }
      return new Promise((resolve) => {
        queueRef.current.push({ moveName, durationMs, resolve });
        runNext();
      });
    },
    [runNext]
  );

  useFrame((_, delta) => {
    const anim = activeAnimRef.current;
    if (!anim) return;

    anim.elapsed += delta * 1000;
    const t = Math.min(1, anim.elapsed / anim.duration);
    pivotRef.current.rotation[anim.axis] = anim.toAngle * easeInOutQuad(t);

    if (t >= 1) {
      const scene = pivotRef.current.parent;
      anim.cubies.forEach((obj) => scene.attach(obj));
      pivotRef.current.rotation.set(0, 0, 0);

      anim.cubies.forEach((obj) => {
        const cur = cubieStateRef.current.get(obj);
        const [gx, gy, gz] = rotateGridCoord(
          [cur.gx, cur.gy, cur.gz],
          anim.moveAxis,
          anim.moveSteps
        );
        cubieStateRef.current.set(obj, { gx, gy, gz });
      });

      activeAnimRef.current = null;
      setIsAnimating(false);
      anim.resolve();
      runNext();
    }
  });

  return { scene, applyMove, isAnimating, isReady, resetToSolved, setToFacelets };
}
