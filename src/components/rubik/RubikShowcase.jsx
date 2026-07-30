import React, { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import rubikGlb from "@/assets/3d/rubiks_cube.glb";

useGLTF.preload(rubikGlb);

// Camera (kept in sync with the <Canvas> camera below) so scroll positions in
// screen space can be projected to world units on the z=0 plane.
const CAM_Z = 0.286; // camera pulled back ~10% so the whole cube reads ~10% smaller
const FOV_DEG = 45;

// Fallback horizontal anchor fractions (used only for the roll-axis direction);
// the actual anchor X is derived from the content container each frame so the
// cube tracks the text columns at any width - see the update() handler.
const A1_FRAC_X = 0.64;
const A2_FRAC_X = 0.36;
// The intro sections' content container (matches index.css's `container`
// utility: centred, up to 1400px wide, 2rem side padding). The cube parks in
// the centre of the empty half-column beside the text.
const CONTAINER_MAX = 1400;
const CONTAINER_PAD = 32;
const ABOVE_FOOTER = 0.03; // world units the debris rests above the footer's top

// Fraction of the section 1 -> 2 travel the cube HOLDS at section 1 before it
// is released to fall to section 2.
const HOLD_FRACTION_12 = 0.55;
// The cube holds at section 2 until the viewport centre gets this far (in
// viewport heights) past section 2's centre - i.e. you've scrolled down toward
// section 3 - at which point the WHOLE cube is released to fall to the footer.
const FALL_AFTER_2 = 0.4;
// How close (world units) the falling cube's centre must get to the footer
// before it counts as "landed" and shatters.
const IMPACT_THRESH = 0.008;

// Spring that carries the cube toward its current target anchor. Under-damped so
// drops accelerate and settle with a small physical bounce. Velocity is capped
// so the long fall to the footer can't build an absurd speed.
const SPRING_K = 70;
const SPRING_C = 10;
const MAX_SPEED = 0.7;

// Total turns rolled across the whole horizontal fall distance (section 1 -> 2).
const ROLL_TURNS = Math.PI * 2 * 1.25;

// Debris physics (world units), tuned to the ~0.05-wide cube. Each piece is
// flung outward in a RANDOM direction (so they scatter apart instead of
// dropping as a clump), tumbles in the air, then slides to rest on the footer.
const SPREAD_MIN = 0.09; // min outward horizontal speed
const SPREAD_MAX = 0.24; // max outward horizontal speed (wider scatter)
const UP_MIN = 0.02; // min upward pop
const UP_MAX = 0.07; // max upward pop
const SPIN_MAX = 7; // rad/s max random tumble on burst
const GRAVITY = 0.35;
const RESTITUTION = 0.25; // bounciness on landing
const GROUND_FRICTION = 0.82; // per-frame horizontal damping while touching the floor
const SPIN_DAMP = 0.85; // per-frame tumble damping while touching the floor
const SLEEP_VEL = 0.004; // below this vertical speed a piece stops bouncing

// After the debris lands it rests for FADE_DELAY seconds, then fades to nothing
// over FADE_DURATION seconds.
const FADE_DELAY = 1.4;
const FADE_DURATION = 2.6;

const clamp01 = (v) => Math.max(0, Math.min(1, v));

// Sets opacity across a list of materials. A plain module function so the frame
// loop can fade the debris without the immutability rule flagging the (scene-
// owned) material objects.
function setOpacity(mats, op) {
  for (const m of mats) m.opacity = op;
}

// One decorative Rubik's cube in a fixed, full-viewport canvas. Anchored to the
// page (scrolls with the content), it holds at each section anchor and is then
// released to fall + roll to the next under a spring (momentum + a small
// settle). At the last stop, just above the footer, it bursts into its 27
// cubies, which fall under gravity and pile up on the footer. All motion runs
// in useFrame off a mutable ref, so scroll never triggers a React re-render.
function ShowcaseCube({ stateRef }) {
  const { scene } = useGLTF(rubikGlb);
  const cloned = useMemo(() => scene.clone(true), [scene]);
  const outerRef = useRef(null);
  const innerRef = useRef(null);

  // Live physics state (kept out of React).
  const posRef = useRef(null);
  const velRef = useRef({ x: 0, y: 0 });
  const rollRef = useRef(0);
  const lastXRef = useRef(0);
  // Latches true the moment the whole falling cube lands on the footer and
  // shatters; reset when the cube is scrolled back up and re-assembled.
  const impactedRef = useRef(false);
  // Per-cubie debris physics (position + velocity), held in a ref so it can be
  // freely mutated in the frame loop. Parallel to `cubies` by index.
  const physRef = useRef([]);
  // Seconds elapsed since the debris landed, for the fade-out.
  const restedRef = useRef(0);

  // Clone the materials for THIS decorative cube (scene.clone shares materials
  // with the interactive solver's cube) and make them transparent, so fading
  // the debris out here doesn't also fade the solver's cube. Held in a ref so
  // their opacity can be mutated freely in the frame loop.
  const materialsRef = useRef([]);
  useEffect(() => {
    const mats = [];
    cloned.traverse((o) => {
      if (o.isMesh && o.material) {
        const cloneMat = (m) => {
          const nm = m.clone();
          nm.transparent = true;
          mats.push(nm);
          return nm;
        };
        o.material = Array.isArray(o.material) ? o.material.map(cloneMat) : cloneMat(o.material);
      }
    });
    materialsRef.current = mats;
  }, [cloned]);

  // Roll axis: perpendicular (in the screen plane) to the section 1->2 fall
  // direction (down-left), so the cube tips end-over-end as it travels.
  const rollAxis = useMemo(() => {
    const dir = new THREE.Vector3(A2_FRAC_X - A1_FRAC_X, -0.6, 0).normalize();
    return new THREE.Vector3(-dir.y, dir.x, 0).normalize();
  }, []);

  // Each movable cubie plus its rest position and outward (explode) direction.
  const cubies = useMemo(() => {
    const arr = [];
    cloned.traverse((o) => {
      if (o.name.startsWith("Cubie_")) {
        const base = o.position.clone();
        const dir = base.clone();
        if (dir.lengthSq() > 1e-9) dir.normalize();
        arr.push({ object: o, base, dir, baseQuat: o.quaternion.clone() });
      }
    });
    return arr;
  }, [cloned]);

  useFrame((_, delta) => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;
    const s = stateRef.current;
    const dt = Math.min(delta, 0.05); // clamp for integrator stability

    if (!posRef.current) {
      posRef.current = { x: s.a1x, y: s.a1y };
      lastXRef.current = s.a1x;
    }
    const pos = posRef.current;
    const vel = velRef.current;

    // Spring the group toward its target: the footer once released to fall,
    // otherwise the current section anchor. Velocity is capped so the drop is
    // forceful but stays a moderate speed.
    const tgx = s.fallReleased ? s.a3x : s.tx;
    const tgy = s.fallReleased ? s.a3y : s.ty;
    vel.x += (SPRING_K * (tgx - pos.x) - SPRING_C * vel.x) * dt;
    vel.y += (SPRING_K * (tgy - pos.y) - SPRING_C * vel.y) * dt;
    const sp = Math.hypot(vel.x, vel.y);
    if (sp > MAX_SPEED) {
      vel.x *= MAX_SPEED / sp;
      vel.y *= MAX_SPEED / sp;
    }
    pos.x += vel.x * dt;
    pos.y += vel.y * dt;
    outer.position.set(pos.x, pos.y, 0);

    // Phase 1 - not released yet: assembled at the section anchor, rolling with
    // horizontal travel plus a gentle idle tumble.
    if (!s.fallReleased) {
      impactedRef.current = false;
      restedRef.current = 0;
      setOpacity(materialsRef.current, 1);
      rollRef.current += (lastXRef.current - pos.x) * s.rollRate;
      lastXRef.current = pos.x;
      outer.setRotationFromAxisAngle(rollAxis, rollRef.current);
      inner.rotation.x = 0.3;
      inner.rotation.y += dt * 0.35;
      for (const c of cubies) {
        c.object.position.copy(c.base);
        c.object.quaternion.copy(c.baseQuat);
      }
      return;
    }
    lastXRef.current = pos.x;

    // Phase 2 - released and falling as ONE whole cube, until it lands on the
    // footer. Keeps a bit of tumble for life; shatters on impact.
    if (!impactedRef.current) {
      if (pos.y > s.a3y + IMPACT_THRESH) {
        setOpacity(materialsRef.current, 1);
        outer.rotation.set(0, 0, 0);
        inner.rotation.x = 0.3;
        inner.rotation.y += dt * 0.6;
        for (const c of cubies) {
          c.object.position.copy(c.base);
          c.object.quaternion.copy(c.baseQuat);
        }
        return;
      }
      // Landed: shatter. Give every cubie a random outward splash + tumble.
      impactedRef.current = true;
      restedRef.current = 0;
      if (physRef.current.length !== cubies.length) {
        physRef.current = cubies.map((c) => ({
          p: c.base.clone(),
          v: new THREE.Vector3(),
          rot: new THREE.Vector3(),
          av: new THREE.Vector3(),
        }));
      }
      const rand = (a, b) => a + Math.random() * (b - a);
      cubies.forEach((c, i) => {
        const ph = physRef.current[i];
        ph.p.copy(c.base);
        const ang = Math.random() * Math.PI * 2;
        const spd = rand(SPREAD_MIN, SPREAD_MAX);
        ph.v.set(Math.cos(ang) * spd, rand(UP_MIN, UP_MAX), Math.sin(ang) * spd);
        ph.av.set(rand(-SPIN_MAX, SPIN_MAX), rand(-SPIN_MAX, SPIN_MAX), rand(-SPIN_MAX, SPIN_MAX));
        ph.rot.set(0, 0, 0);
      });
    }

    // Phase 3 - shattered debris scattering and settling on the footer.
    outer.rotation.set(0, 0, 0);
    inner.rotation.set(0, 0, 0);
    const phys = physRef.current;
    const floorLocalY = s.floorWorldY - pos.y;
    cubies.forEach((c, i) => {
      const ph = phys[i];
      ph.v.y -= GRAVITY * dt;
      ph.p.addScaledVector(ph.v, dt);
      if (ph.p.y <= floorLocalY) {
        ph.p.y = floorLocalY;
        ph.v.y = Math.abs(ph.v.y) < SLEEP_VEL ? 0 : -ph.v.y * RESTITUTION;
        ph.v.x *= GROUND_FRICTION; // slide to rest, spread out
        ph.v.z *= GROUND_FRICTION;
        ph.av.multiplyScalar(SPIN_DAMP); // settle the tumble
      }
      ph.rot.addScaledVector(ph.av, dt);
      c.object.position.copy(ph.p);
      c.object.rotation.set(ph.rot.x, ph.rot.y, ph.rot.z);
    });

    // Fade the debris out after it has rested, then it's gone.
    restedRef.current += dt;
    const op = clamp01(1 - (restedRef.current - FADE_DELAY) / FADE_DURATION);
    setOpacity(materialsRef.current, op);
  });

  return (
    <group ref={outerRef}>
      <primitive ref={innerRef} object={cloned} scale={1} />
    </group>
  );
}

// Fixed, click-through canvas hosting the scroll-driven showcase cube. Watches
// window scroll + the intro sections and footer (by id / tag) to drive the
// anchors, the current target, the roll rate and the explode flag. Hidden on
// small screens where the split layout collapses.
export default function RubikShowcase({ section1Id, section2Id, section3Id }) {
  const containerRef = useRef(null);
  const stateRef = useRef({ a1x: 0, a1y: 0, a2x: 0, a2y: 0, a3x: 0, a3y: 0, tx: 0, ty: 0, fallReleased: false, rollRate: 0, floorWorldY: 0 });

  useEffect(() => {
    const update = () => {
      const s1 = document.getElementById(section1Id);
      const s2 = document.getElementById(section2Id);
      const s3 = document.getElementById(section3Id);
      const footer = document.querySelector("footer");
      if (!s1 || !s2 || !s3 || !footer) return;

      const vh = window.innerHeight;
      const vw = window.innerWidth;
      const scrollY = window.scrollY;

      const worldH = 2 * CAM_Z * Math.tan((FOV_DEG * Math.PI) / 360);
      const worldW = worldH * (vw / vh);
      const toWorldY = (docY) => (0.5 - (docY - scrollY) / vh) * worldH; // doc Y -> world Y
      const toWorldX = (fracX) => (fracX - 0.5) * worldW;

      const c1 = s1.offsetTop + s1.clientHeight / 2;
      const c2 = s2.offsetTop + s2.clientHeight / 2;
      const footerTop = footer.offsetTop;
      const viewCenter = scrollY + vh / 2;

      // Column centres derived from the actual content container (centred, up
      // to CONTAINER_MAX wide), so the cube sits beside the text on any screen
      // instead of drifting with a fixed viewport fraction on wide monitors.
      const contentW = Math.min(vw, CONTAINER_MAX) - CONTAINER_PAD * 2;
      const colDX = contentW / 4; // px from viewport centre to a half-column's centre
      const rightFracX = 0.5 + colDX / vw;
      const leftFracX = 0.5 - colDX / vw;

      const st = stateRef.current;
      st.a1x = toWorldX(rightFracX);
      st.a1y = toWorldY(c1);
      st.a2x = toWorldX(leftFracX);
      st.a2y = toWorldY(c2);
      // Fall target = straight down from section 2, landing just above the
      // footer. The floor the debris settles on is the same level.
      st.a3x = st.a2x;
      st.a3y = toWorldY(footerTop) + ABOVE_FOOTER;
      st.floorWorldY = st.a3y;

      // Current section anchor: hold at 1, then hold at 2.
      const release12 = c1 + (c2 - c1) * HOLD_FRACTION_12;
      if (viewCenter < release12) {
        st.tx = st.a1x;
        st.ty = st.a1y;
      } else {
        st.tx = st.a2x;
        st.ty = st.a2y;
      }

      // Release the whole-cube fall once you've scrolled down past section 2
      // toward section 3 (it then falls and shatters on hitting the footer).
      st.fallReleased = viewCenter >= c2 + vh * FALL_AFTER_2;

      // Roll so the section 1 -> 2 horizontal travel spans ROLL_TURNS.
      const horizDist = Math.abs(st.a1x - st.a2x) || 1;
      st.rollRate = ROLL_TURNS / horizDist;
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [section1Id, section2Id, section3Id]);

  return (
    <div ref={containerRef} className="fixed inset-0 z-0 pointer-events-none hidden md:block" aria-hidden="true">
      <Canvas camera={{ position: [0, 0, CAM_Z], fov: FOV_DEG }}>
        <ambientLight intensity={0.75} />
        <directionalLight position={[0.3, 0.4, 0.3]} intensity={1.4} />
        <directionalLight position={[-0.3, -0.2, -0.3]} intensity={0.4} />
        <ShowcaseCube stateRef={stateRef} />
      </Canvas>
    </div>
  );
}
