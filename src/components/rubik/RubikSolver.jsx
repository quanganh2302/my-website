import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import MethodSelect from "./MethodSelect";
import { useLang } from "@/i18n/LanguageContext";
import Loader from "@/components/Loader";
import RubikCube from "@/rubik/RubikCube";
import ScanCube from "@/rubik/scan/ScanCube";
import ScanDebugCapture from "@/rubik/scan/ScanDebugCapture";
import { buildSolvedFacelets, validateFacelets } from "@/rubik/cubeState";
import { applyMoves } from "@/rubik/solver/moves";
import { solveM2OP, isSolvedFacelets } from "@/rubik/solver/solve";
import { solveBeginner } from "@/rubik/solver/beginner";

// The two solving methods the user can pick between.
const METHODS = [
  { id: "m2op", label: "Blindfold (M2/OP)", labelVi: "Bịt mắt (M2/OP)", solve: solveM2OP, resultKey: "formulas" },
  { id: "beginner", label: "Beginner (Layer-by-Layer)", labelVi: "Cơ bản (từng tầng)", solve: solveBeginner, resultKey: "stages" },
];

// Playback speed presets shown as round buttons. Higher multiplier = fewer ms
// per turn = faster animation.
const SPEEDS = [
  { label: "x1", ms: 800 },
  { label: "x2", ms: 400 },
  { label: "x5", ms: 160 },
  { label: "x10", ms: 80 },
];

const MANUAL_MOVES = ["U", "U'", "D", "D'", "L", "L'", "R", "R'", "F", "F'", "B", "B'"];
const SCRAMBLE_MOVES = ["U", "U'", "U2", "D", "D'", "D2", "R", "R'", "R2", "L", "L'", "L2", "F", "F'", "F2", "B", "B'", "B2"];
const SOLVED_COLORS = { U: "U", R: "R", F: "F", D: "D", L: "L", B: "B" };
// Restricted to exactly the tokens both the facelet solver (moves.js) and the
// 3D player (cubeGrid.js) support - notably excludes E/S, which cubeGrid.js
// defines for the manual move buttons but the solver has no notion of.
const SCRAMBLE_MOVE_RE = /^(U|D|R|L|F|B|M|x|u)('|2)?$/;

function randomScrambleString(count) {
  return Array.from({ length: count }, () => SCRAMBLE_MOVES[Math.floor(Math.random() * SCRAMBLE_MOVES.length)]).join(" ");
}

function FormulaList({ formulas, activeIndex }) {
  const itemRefs = useRef([]);

  useEffect(() => {
    // Scroll the active formula to the TOP of the list so it reads as "position
    // 1": as playback advances, the finished formula slides up and fades while
    // the new one glides into the top slot. Past formulas stay in the DOM above,
    // so scrolling the wheel up still reveals them.
    itemRefs.current[activeIndex]?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [activeIndex]);

  if (formulas.length === 0) return null;

  return (
    <div className="custom-scrollbar w-full flex-1 min-h-0 max-h-[62vh] flex flex-col gap-1 overflow-y-auto rounded-lg p-3">
      {formulas.map((f, i) => {
        const isDone = i < activeIndex;
        const isActive = i === activeIndex;
        return (
          <div
            key={i}
            ref={(el) => (itemRefs.current[i] = el)}
            className={cn(
              "flex items-start gap-3 rounded-md px-3 py-2 transition-all duration-500 ease-out",
              isActive && "bg-primary/15 border border-primary",
              isDone ? "opacity-30" : "opacity-100"
            )}
          >
            <span
              className={cn(
                "shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold",
                f.type === "corner" ? "bg-amber-500/20 text-amber-600" : "bg-sky-500/20 text-sky-600"
              )}
            >
              {i + 1}
            </span>
            <div className="flex flex-col gap-0.5 min-w-0 text-left">
              <span className="text-xs text-muted-foreground">{f.label}</span>
              <span className={cn("font-mono text-sm break-words", isActive && "font-semibold")}>
                {f.moves.join(" ")}
              </span>
            </div>
          </div>
        );
      })}
      {/* Trailing spacer so the list can always scroll far enough for even the
          last formula to reach the top slot (block: "start"), keeping the
          "active formula pinned near the top" behaviour when everything would
          otherwise fit without overflowing. */}
      <div aria-hidden="true" className="shrink-0 h-full" />
    </div>
  );
}

// The interactive M2/OP solver: a 3D cube you can scramble (by text, random, or
// a camera scan) and then step through a generated blindfold-method solution.
// Extracted from the old standalone Rubik page so it can sit as the final
// section of the restructured /rubik page.
export default function RubikSolver() {
  const { t, lang } = useLang();
  const cubeRef = useRef(null);
  const [cubeKey, setCubeKey] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [speedMs, setSpeedMs] = useState(800);

  const [scrambleInput, setScrambleInput] = useState("");
  const [facelets, setFacelets] = useState(() => buildSolvedFacelets(SOLVED_COLORS));
  const [formulas, setFormulas] = useState([]);
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [error, setError] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const [isDebugCapturing, setIsDebugCapturing] = useState(false);
  const [methodId, setMethodId] = useState("beginner");

  const pendingScrambleRef = useRef(null);
  const playingRef = useRef(false);
  const speedMsRef = useRef(speedMs);
  speedMsRef.current = speedMs;
  // Facelet state solve() computed as the guaranteed-correct end state. The 3D
  // player and the facelet solver now share one move definition (cubeGrid.js's
  // BASE_MOVES), so playback reaches a genuinely solved cube on its own; the
  // last-step resetToSolved() is kept only to wipe any tiny floating-point
  // drift accumulated across a long animation.
  const solvedFaceletsRef = useRef(null);

  // Fires once the freshly (re)mounted cube has finished initializing - only
  // then is cubeRef.current guaranteed to be the new instance, so this is
  // what actually plays whatever scramble was requested right before the
  // remount (not a [cubeKey] effect, which raced the child's own mount).
  const handleCubeReady = useCallback(() => {
    const moves = pendingScrambleRef.current;
    if (!moves) return;
    pendingScrambleRef.current = null;
    (async () => {
      for (const mv of moves) {
        await cubeRef.current?.applyMove(mv, speedMsRef.current);
      }
    })();
  }, []);

  const handleManualMove = (move) => {
    // Keep the tracked facelet state in sync with manual free-play moves too,
    // so a later "Solve" always solves what's actually shown in the 3D view.
    setFacelets((f) => applyMoves(f, [move]));
    setFormulas([]);
    setStepIndex(0);
    cubeRef.current?.applyMove(move, speedMs);
  };

  const applyScramble = (rawInput) => {
    const tokens = rawInput.trim().split(/\s+/).filter(Boolean);
    if (tokens.length === 0) {
      setError("Enter at least one move.");
      return;
    }
    const invalid = tokens.find((t) => !SCRAMBLE_MOVE_RE.test(t));
    if (invalid) {
      setError(`Invalid move: "${invalid}"`);
      return;
    }
    setError(null);
    const solved = buildSolvedFacelets(SOLVED_COLORS);
    const scrambled = applyMoves(solved, tokens);
    setFacelets(scrambled);
    setFormulas([]);
    setStepIndex(0);
    pendingScrambleRef.current = tokens;
    setCubeKey((k) => k + 1);
  };

  const handleRandomScramble = () => {
    const s = randomScrambleString(20);
    setScrambleInput(s);
    applyScramble(s);
  };

  // Scan result is an arbitrary (usually unsolved) facelets array, not
  // reachable by replaying a move sequence on a freshly-solved cube (that's
  // what applyScramble does) - setToFacelets() computes each corner/edge
  // cubie's pose directly from the target state instead, so no remount or move
  // replay is needed here, just a direct snap on the already-mounted cube.
  const handleScanComplete = (scannedFacelets) => {
    setIsScanning(false);
    setError(null);
    setFacelets(scannedFacelets);
    setFormulas([]);
    setStepIndex(0);
    cubeRef.current?.setToFacelets(scannedFacelets);
  };

  const handleSolve = () => {
    const validation = validateFacelets(facelets);
    if (!validation.valid) {
      setError(validation.reason);
      return;
    }
    try {
      const method = METHODS.find((m) => m.id === methodId);
      const result = method.solve(facelets);
      const fs = result[method.resultKey]; // both return an array of { label, type, moves }
      const solvedFacelets = result.solvedFacelets;
      if (!isSolvedFacelets(solvedFacelets)) {
        setError("Solver finished but the cube isn't actually solved - there's a bug.");
        return;
      }
      setError(null);
      solvedFaceletsRef.current = solvedFacelets;
      setFormulas(fs);
      setStepIndex(0);
    } catch (e) {
      setError(e.message);
    }
  };

  const playFormula = async (index) => {
    const f = formulas[index];
    if (!f) return;
    for (const mv of f.moves) {
      // Read the live speed via the ref (not the speedMs closure) so changing
      // the speed buttons mid-playback takes effect on the very next turn.
      await cubeRef.current?.applyMove(mv, speedMsRef.current);
    }
    setStepIndex(index + 1);
    if (index + 1 === formulas.length && solvedFaceletsRef.current) {
      // Last formula just finished animating - the moves are physically correct
      // so the cube is already visually solved; snap to the known-good baseline
      // only to clear sub-pixel floating-point drift from the long animation.
      cubeRef.current?.resetToSolved();
      setFacelets(solvedFaceletsRef.current);
    }
  };

  const handleNext = () => {
    if (stepIndex >= formulas.length || isAnimating) return;
    playFormula(stepIndex);
  };

  const handlePrev = () => {
    // Playback is one-directional (each formula is an animated move sequence,
    // not trivially reversible from the UI) - "prev" just rewinds the list
    // cursor so the user can re-watch, it doesn't undo the cube itself.
    setStepIndex((i) => Math.max(0, i - 1));
  };

  const togglePlay = async () => {
    if (isPlaying) {
      playingRef.current = false;
      setIsPlaying(false);
      return;
    }
    playingRef.current = true;
    setIsPlaying(true);
    let i = stepIndex;
    while (playingRef.current && i < formulas.length) {
      await playFormula(i);
      i += 1;
    }
    playingRef.current = false;
    setIsPlaying(false);
  };

  return (
    <section id="solver" className="py-24 px-4 relative">
      <div className="mx-auto w-full max-w-[1680px] px-8">
        <h2 className="text-3xl md:text-4xl font-bold mb-4 text-center">
          {t("Solve ", "Giải ")}<span className="text-primary">{t("it", "ngay")}</span>
        </h2>
        <p className="text-muted-foreground text-center mb-8 max-w-2xl mx-auto">
          {t(
            "Scan a real cube with your camera, then watch the solution play out move by move.",
            "Quét khối Rubik thật bằng camera, rồi xem lời giải chạy từng nước một."
          )}
        </p>

        {/* Primary actions, directly under the intro copy: scan a real cube
            (highlight sweeping around its border), then solve. */}
        <div className="flex flex-col items-center gap-3 mb-12">
          <div className="flex flex-wrap justify-center items-center gap-4">
            <button
              onClick={() => setIsScanning(true)}
              disabled={isAnimating}
              className="scan-cam-btn px-6 py-2 text-secondary-foreground font-medium transition-transform hover:scale-105 active:scale-95 disabled:cursor-not-allowed"
            >
              {t("Scan with camera", "Quét bằng camera")}
            </button>
            <button
              onClick={handleSolve}
              disabled={isAnimating}
              className="cosmic-button disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100"
            >
              {t("Solve", "Giải")}
            </button>
          </div>
          {error && <p className="text-destructive text-sm text-center">{error}</p>}
        </div>

        {/* Cube (plus its controls) and the solution-steps panel sit side by
            side, grouped and centred (lg:justify-center) so they stay close to
            each other in the middle rather than pushed to opposite edges. The
            steps panel is always visible - before a solve it shows a placeholder.
            Stacks vertically on mobile. */}
        <div className="flex flex-col lg:flex-row lg:justify-center lg:items-stretch gap-8">
          {/* Kept near-square (max-w-2xl ~= h-[62vh]) so the centred 3D cube
              fills the canvas and its left edge lands flush with the content's
              left edge instead of floating in the middle of a wide canvas. */}
          <div className="flex flex-col items-center gap-6 w-full lg:max-w-2xl">
            <div className="relative w-full h-[62vh]">
              <Canvas camera={{ position: [0.12, 0.1, 0.12], fov: 45 }}>
                <ambientLight intensity={0.7} />
                <directionalLight position={[0.3, 0.4, 0.3]} intensity={1.4} />
                <directionalLight position={[-0.3, -0.2, -0.3]} intensity={0.4} />
                <Suspense fallback={<Loader />}>
                  <RubikCube key={cubeKey} ref={cubeRef} onAnimatingChange={setIsAnimating} onReady={handleCubeReady} />
                </Suspense>
                <OrbitControls enablePan={false} minDistance={0.08} maxDistance={0.4} />
              </Canvas>
            </div>

            <div className="flex items-center justify-center gap-3">
              <span className="text-sm text-muted-foreground">{t("Turn speed", "Tốc độ xoay")}</span>
              <div className="flex items-center gap-2">
                {SPEEDS.map((s) => (
                  <button
                    key={s.label}
                    onClick={() => setSpeedMs(s.ms)}
                    className={cn(
                      "w-11 h-11 rounded-full border text-sm font-medium transition-colors",
                      speedMs === s.ms
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border text-foreground/80 hover:border-primary hover:text-primary"
                    )}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

          </div>

          {/* Right column — solving method on top (where Play used to be), the
              solution list in the middle (full column width), and the playback
              controls pinned at the bottom. Always visible; before a solve the
              list area shows a placeholder. Stacks below the cube on mobile. */}
          <div className="w-full lg:w-[480px] lg:flex-shrink-0 flex flex-col items-center gap-5">
            <div className="w-full flex flex-col items-center gap-2">
              <span className="text-sm text-muted-foreground">{t("Solving method", "Phương pháp giải")}</span>
              <MethodSelect
                options={METHODS.map((m) => ({ id: m.id, label: t(m.label, m.labelVi) }))}
                value={methodId}
                onChange={setMethodId}
                disabled={isAnimating}
              />
            </div>

            {formulas.length > 0 ? (
              <FormulaList formulas={formulas} activeIndex={stepIndex} />
            ) : (
              <div className="w-full flex-1 flex items-center justify-center rounded-lg border border-dashed border-border p-8 text-sm text-muted-foreground text-center min-h-40">
                {t(
                  "Scan and solve a cube to see the step-by-step solution here.",
                  "Quét và giải một khối để xem lời giải từng bước ở đây."
                )}
              </div>
            )}

            {/* Playback controls pinned at the bottom of the panel. */}
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                onClick={handlePrev}
                disabled={stepIndex === 0 || isAnimating}
                aria-label={t("Previous step", "Bước trước")}
                className="w-10 h-10 rounded-full border border-border flex items-center justify-center text-foreground/80 transition-colors hover:border-primary hover:text-primary disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                onClick={togglePlay}
                disabled={stepIndex >= formulas.length && !isPlaying}
                className="px-4 py-2 rounded-lg bg-primary text-primary-foreground font-medium disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {isPlaying ? t("Pause", "Dừng") : t("Play", "Chạy")}
              </button>
              <button
                onClick={handleNext}
                disabled={stepIndex >= formulas.length || isAnimating}
                aria-label={t("Next step", "Bước sau")}
                className="w-10 h-10 rounded-full border border-border flex items-center justify-center text-foreground/80 transition-colors hover:border-primary hover:text-primary disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronRight size={18} />
              </button>
              <span className="text-sm text-muted-foreground">
                {Math.min(stepIndex, formulas.length)}/{formulas.length}
              </span>
            </div>
          </div>

          {/* Manual move buttons are intentionally not rendered; handleManualMove
              is kept above so they can be restored without rewiring logic. */}
        </div>
      </div>

      {isScanning && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 p-4">
          {/* Centering via auto margins instead of items-center on the scroll
              container - items-center clips content taller than the viewport
              with no way to scroll to it, auto margins don't. */}
          <div className="min-h-full flex items-center justify-center py-8">
            <ScanCube onComplete={handleScanComplete} onCancel={() => setIsScanning(false)} />
          </div>
        </div>
      )}

      {isDebugCapturing && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 p-4">
          <div className="min-h-full flex items-center justify-center py-8">
            <ScanDebugCapture onCancel={() => setIsDebugCapturing(false)} />
          </div>
        </div>
      )}
    </section>
  );
}
