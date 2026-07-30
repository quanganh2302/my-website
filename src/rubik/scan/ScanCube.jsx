import React, { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { loadOpenCv, detectFace } from "@/rubik/scan/gridDetect";
import { classifyGridColors, clusterClassify } from "@/rubik/scan/classifyColor";
import { SCAN_STEPS, assembleFacelets, applyCaptureRotation } from "@/rubik/scan/faceOrientation";
import { validateFacelets, FACE_START } from "@/rubik/cubeState";

const COLOR_SWATCH = {
  white: "#f5f5f5",
  yellow: "#ffd500",
  red: "#c41e1e",
  orange: "#ff7f11",
  green: "#009e49",
  blue: "#0057b8",
  unknown: "#555555",
};
const PALETTE = ["white", "yellow", "red", "orange", "green", "blue"];

// Live overlay refresh only (auto-capture is intentionally disabled for now -
// the user captures each face manually via "Chụp tay" while watching the live
// swatches). Kept fast enough that the detected grid tracks the cube smoothly.
const DETECT_INTERVAL_MS = 150;
// Per-frame detection flickers: a single motion-blurred or noisy frame can drop
// one sticker below the quad filter, tipping the match count under minScore and
// returning null for that frame only - the box then blinks off and on. Holding
// the last good detection for this long smooths that out (the overlay stays put
// and a manual capture always has a fresh-enough face to sample) without masking
// a genuine "cube left the frame", which clears after the hold elapses.
const DETECTION_HOLD_MS = 500;

// A physical cube face can only ever be presented in one of 4 rotational
// alignments (0/90/180/270 deg) - never mirrored. Checking all 4 lets
// duplicate-face detection catch "same face, just rotated".
function allRotations(cells9) {
  const r90 = applyCaptureRotation(cells9, "CW");
  const r180 = applyCaptureRotation(r90, "CW");
  const r270 = applyCaptureRotation(r180, "CW");
  return [cells9, r90, r180, r270];
}

function colorsEqual(a, b) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function findDuplicateFace(colors9, otherCaptures) {
  const rotations = allRotations(colors9);
  for (const cap of otherCaptures) {
    if (!cap) continue;
    if (rotations.some((r) => colorsEqual(r, cap.colors9))) return cap.face;
  }
  return null;
}

const GUIDE_MARGIN_FRAC = 0.15;

// The fixed 9-point 3x3 grid implied by the on-screen guide box - last-resort
// fallback for a manual capture when structural detection finds no face at all
// (e.g. very poor lighting). Sampling the frame directly (no warp) since
// there's no detected quad to warp from.
function guideBoxGrid(size) {
  const guideMargin = size * GUIDE_MARGIN_FRAC;
  const cell = (size - guideMargin * 2) / 3;
  const points = [];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      points.push({ x: guideMargin + col * cell + cell / 2, y: guideMargin + row * cell + cell / 2 });
    }
  }
  return { points, cellSize: cell };
}

// Samples + classifies the 9 stickers of a detected face by sampling the frame
// DIRECTLY at the 9 detected sticker centers (detection.points). These are the
// real projected centers found by the lattice fit, so they already account for
// the face's tilt - sampling them beats perspective-warping, which re-derives
// sample positions from 4 extrapolated outer corners and drifts onto the black
// grout when those corners are even slightly off (the "review color turned to
// gray/unknown" bug). Falls back to the fixed guide-box grid only when no face
// was detected at all.
function sampleFace(cv, frame, detection, size) {
  if (detection?.points) {
    return classifyGridColors(cv, frame, detection.points, detection.cellSize);
  }
  const g = guideBoxGrid(size);
  return classifyGridColors(cv, frame, g.points, g.cellSize);
}

// Draws the framing hint box, the detected face outline (its 4 corners) and a
// live color swatch at each of the 9 detected sample points, so the user can
// see the detection land on the real stickers before committing a capture.
function drawOverlay(canvas, size, detection, liveColors) {
  if (!canvas) return;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, size, size);

  // Static framing hint - a loose target, not a hard constraint (detection
  // finds the face wherever it is in frame, not just inside this box).
  const guideMargin = size * GUIDE_MARGIN_FRAC;
  ctx.strokeStyle = "rgba(255,255,255,0.25)";
  ctx.lineWidth = 2;
  ctx.strokeRect(guideMargin, guideMargin, size - guideMargin * 2, size - guideMargin * 2);

  if (!detection) return;

  // Detected face outline - green, drawn through the 4 warp corners so it's
  // visible exactly what region will be sampled.
  const c = detection.corners;
  ctx.strokeStyle = "rgba(40,220,90,0.95)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(c[0].x, c[0].y);
  for (let i = 1; i < c.length; i++) ctx.lineTo(c[i].x, c[i].y);
  ctx.closePath();
  ctx.stroke();

  const swatchSize = Math.max(12, Math.round(size * 0.05));
  detection.points.forEach((p, i) => {
    const colorName = liveColors?.[i];
    ctx.fillStyle = colorName ? COLOR_SWATCH[colorName] || COLOR_SWATCH.unknown : "rgba(120,120,120,0.5)";
    ctx.fillRect(p.x - swatchSize / 2, p.y - swatchSize / 2, swatchSize, swatchSize);
    ctx.strokeStyle = "rgba(255,255,255,0.9)";
    ctx.lineWidth = 2;
    ctx.strokeRect(p.x - swatchSize / 2, p.y - swatchSize / 2, swatchSize, swatchSize);
  });
}

// Guided 6-photo cube scan: shows a live camera feed with an overlay, walks
// the user through docs/rubik/PLAN.md's fixed rotation sequence one face at a
// time. The live loop runs structural face detection every frame purely to
// drive the overlay (so the user can see the grid lock onto the cube); the
// actual capture is manual ("Chụp tay"). Auto-capture is disabled for now.
// After all 6 faces, colors are re-classified together (clusterClassify) and
// validated before handing back a 54-facelet array via onComplete.
export default function ScanCube({ onComplete, onCancel }) {
  const videoRef = useRef(null);
  const overlayRef = useRef(null);
  const streamRef = useRef(null);
  const cvRef = useRef(null);
  const targetIndexRef = useRef(0);
  const retryRef = useRef(false);
  // Most recent square-cropped frame, refreshed every tick - lets manual
  // capture re-detect and sample "whatever the camera sees right now" without
  // redoing the video->canvas crop.
  const latestFrameRef = useRef(null);
  const latestSizeRef = useRef(0);
  // Last successful detection + when it happened, for the hold/hysteresis that
  // stops the overlay from flickering on the odd dropped frame (see
  // DETECTION_HOLD_MS).
  const lastDetectionRef = useRef(null);
  // The exact classification results ({color, hsv} x9) last DISPLAYED in the
  // preview overlay. A manual capture commits these verbatim rather than
  // re-sampling, so what gets stored is precisely what the user saw and
  // approved - no sampling can diverge between preview and capture.
  const lastShownRef = useRef(null);

  const [captures, setCaptures] = useState(() => Array(SCAN_STEPS.length).fill(null));
  const [targetIndex, setTargetIndex] = useState(0);
  const [phase, setPhase] = useState("loading"); // loading | error | scanning | reviewing | correcting
  const [cameraError, setCameraError] = useState(null);
  const [flash, setFlash] = useState(false);
  const [correctedFacelets, setCorrectedFacelets] = useState(null);
  const [validationError, setValidationError] = useState(null);
  const [duplicateWarning, setDuplicateWarning] = useState(null);
  const [cubeDetected, setCubeDetected] = useState(false);

  targetIndexRef.current = targetIndex;
  // commitCapture (called from the tick/capture closures) needs the latest
  // captures list synchronously to check for duplicates - reading React state
  // there would see a stale snapshot, same reason targetIndexRef exists.
  const capturesRef = useRef(captures);
  capturesRef.current = captures;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [cv, mediaStream] = await Promise.all([
          loadOpenCv(),
          navigator.mediaDevices.getUserMedia({
            video: { facingMode: "environment", width: { ideal: 720 }, height: { ideal: 720 } },
          }),
        ]);
        if (cancelled) {
          mediaStream.getTracks().forEach((t) => t.stop());
          return;
        }
        cvRef.current = cv;
        streamRef.current = mediaStream;
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
          await videoRef.current.play();
        }
        setPhase("scanning");
      } catch (e) {
        if (!cancelled) {
          setCameraError(e?.message || String(e));
          setPhase("error");
        }
      }
    })();
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  // `results`: the array classifyGridColors returns - [{color, hsv}, ...9].
  // The per-cell `color` (fixed HSV thresholds) is only tentative (drives the
  // review thumbnails + duplicate check); the raw `hsv` is kept so
  // finishReview() can re-classify all 54 cells together via clusterClassify(),
  // which is far less sensitive to camera/lighting hue drift.
  const commitCapture = useCallback((face, results) => {
    const colors9 = results.map((r) => r.color);
    const hsv9 = results.map((r) => r.hsv);
    const idx = SCAN_STEPS.findIndex((s) => s.face === face);
    const otherCaptures = capturesRef.current.filter((_, i) => i !== idx);
    const duplicateOf = findDuplicateFace(colors9, otherCaptures);
    if (duplicateOf) {
      setDuplicateWarning(duplicateOf);
      return;
    }
    setDuplicateWarning(null);
    setCaptures((prev) => {
      const next = [...prev];
      next[idx] = { face, colors9, hsv9 };
      return next;
    });
    if (retryRef.current) {
      retryRef.current = false;
      setPhase("reviewing");
    } else if (targetIndexRef.current + 1 >= SCAN_STEPS.length) {
      setPhase("reviewing");
    } else {
      setTargetIndex((i) => i + 1);
    }
  }, []);

  // Live detection loop - overlay only, no auto-capture. Stays mounted across
  // the whole sequence so the camera stream carries over between shots.
  useEffect(() => {
    if (phase !== "scanning") return;
    let stopped = false;
    let timer = null;
    const video = videoRef.current;
    const overlay = overlayRef.current;
    const work = document.createElement("canvas");
    // Start each scan/retry with no held detection so a stale box from the
    // previous face can't linger into the next one.
    lastDetectionRef.current = null;
    lastShownRef.current = null;

    function tick() {
      if (stopped) return;
      const v = video;
      if (v && v.readyState >= 2 && cvRef.current) {
        const size = Math.min(v.videoWidth, v.videoHeight);
        if (size > 0) {
          work.width = size;
          work.height = size;
          const ctx = work.getContext("2d");
          const sx = (v.videoWidth - size) / 2;
          const sy = (v.videoHeight - size) / 2;
          // Center-crop a square from the raw (unmirrored) frame - the
          // orientation math in faceOrientation.js assumes un-mirrored pixels.
          ctx.drawImage(v, sx, sy, size, size, 0, 0, size, size);
          const frame = ctx.getImageData(0, 0, size, size);
          latestFrameRef.current = frame;
          latestSizeRef.current = size;

          const detected = detectFace(cvRef.current, frame);
          const now = performance.now();
          let effective = detected;
          if (detected) {
            lastDetectionRef.current = { detection: detected, time: now };
          } else if (lastDetectionRef.current && now - lastDetectionRef.current.time < DETECTION_HOLD_MS) {
            // Hold the last good box through a brief dropout instead of blinking.
            effective = lastDetectionRef.current.detection;
          } else {
            lastDetectionRef.current = null;
          }
          setCubeDetected(!!effective);

          let liveColors = null;
          if (effective) {
            // Classify once; DISPLAY these results and remember them so a
            // manual capture can commit the very same data (see lastShownRef).
            const results = sampleFace(cvRef.current, frame, effective, size);
            lastShownRef.current = { results, time: now };
            liveColors = results.map((r) => r.color);
          } else {
            lastShownRef.current = null;
          }
          drawOverlay(overlay, size, effective, liveColors);
        }
      }
      timer = setTimeout(tick, DETECT_INTERVAL_MS);
    }
    tick();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [phase]);

  // Manual capture: re-detect on the freshest frame for best accuracy, warp +
  // sample it, and commit. Falls back to the fixed guide box only if no face
  // is detected at all.
  const handleManualCapture = () => {
    const frame = latestFrameRef.current;
    const size = latestSizeRef.current;
    if (!frame || !size || !cvRef.current) return;
    // Commit exactly what the preview last displayed (computed a frame ago,
    // before the tap could shake the phone) - what you saw is what you get.
    // Only if nothing was shown recently do we fall back to a fresh sample.
    const shown = lastShownRef.current;
    let results;
    if (shown && performance.now() - shown.time < DETECTION_HOLD_MS) {
      results = shown.results;
    } else {
      const detection = detectFace(cvRef.current, frame);
      results = sampleFace(cvRef.current, frame, detection, size);
    }
    const face = SCAN_STEPS[targetIndexRef.current].face;
    commitCapture(face, results);
    setFlash(true);
    setTimeout(() => setFlash(false), 250);
  };

  // Space bar captures the current face while scanning (same as "Chụp tay"), so
  // the user can shoot without reaching for the button. preventDefault stops the
  // page from scrolling on space. Bound only during the scanning phase; the
  // captured closure reads only refs, so it stays correct without re-binding.
  useEffect(() => {
    if (phase !== "scanning") return;
    const onKey = (e) => {
      if (e.code === "Space" || e.key === " ") {
        e.preventDefault();
        handleManualCapture();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const startRetry = (index) => {
    retryRef.current = true;
    setDuplicateWarning(null);
    setTargetIndex(index);
    setPhase("scanning");
  };

  const finishReview = () => {
    try {
      // Final classification: re-cluster all 54 samples together (not the live
      // per-cell thresholds) - far more robust to camera/lighting hue drift,
      // the main source of red/orange confusion.
      const allHsv = captures.flatMap((c) => c.hsv9);
      const finalLabels = clusterClassify(cvRef.current, allHsv);
      const recaptures = captures.map((c, faceIdx) => ({
        face: c.face,
        colors9: finalLabels.slice(faceIdx * 9, faceIdx * 9 + 9),
      }));
      const facelets = assembleFacelets(recaptures);
      const validation = validateFacelets(facelets);
      if (validation.valid) {
        streamRef.current?.getTracks().forEach((t) => t.stop());
        onComplete(facelets);
      } else {
        setCorrectedFacelets(facelets);
        setValidationError(validation.reason);
        setPhase("correcting");
      }
    } catch (e) {
      setValidationError(e.message);
      setPhase("error");
    }
  };

  const cycleColor = (cellIdx) => {
    setCorrectedFacelets((prev) => {
      const next = [...prev];
      const cur = next[cellIdx];
      const pos = PALETTE.indexOf(cur);
      next[cellIdx] = PALETTE[(pos + 1 + PALETTE.length) % PALETTE.length];
      const validation = validateFacelets(next);
      setValidationError(validation.valid ? null : validation.reason);
      return next;
    });
  };

  const confirmCorrected = () => {
    const validation = validateFacelets(correctedFacelets);
    if (!validation.valid) {
      setValidationError(validation.reason);
      return;
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    onComplete(correctedFacelets);
  };

  const cancel = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    onCancel?.();
  };

  const step = SCAN_STEPS[targetIndex];
  const showCamera = phase === "loading" || phase === "scanning";

  return (
    <div className="flex flex-col items-center gap-4 p-6 rounded-2xl border border-border bg-background max-w-3xl w-full">
      {/* Video/canvas stay mounted for the component's whole lifetime (only
          repositioned off-screen outside "loading"/"scanning") so the stream
          attached once in the init effect survives switching phases and back
          via startRetry - conditionally unmounting would mount a fresh <video>
          with no srcObject and freeze. */}
      <div
        className={cn(
          "relative w-[min(82vw,560px)] aspect-square rounded-xl overflow-hidden bg-black",
          flash && "ring-4 ring-primary",
          !showCamera && "absolute -left-[9999px] -top-[9999px]"
        )}
      >
        <video ref={videoRef} className="absolute inset-0 w-full h-full object-cover" muted playsInline />
        <canvas ref={overlayRef} className="absolute inset-0 w-full h-full" />
        {phase === "loading" && (
          <div className="absolute inset-0 flex items-center justify-center text-white text-sm">Đang mở camera...</div>
        )}
        {showCamera && (
          <button
            onClick={cancel}
            aria-label="Hủy"
            className="absolute top-2 right-2 z-10 w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center text-lg leading-none"
          >
            ✕
          </button>
        )}
      </div>

      {phase === "error" && (
        <>
          <p className="text-destructive text-sm text-center">
            {cameraError ? `Không mở được camera: ${cameraError}` : validationError}
          </p>
          <button onClick={cancel} className="px-4 py-2 rounded-full bg-secondary text-secondary-foreground">
            Đóng
          </button>
        </>
      )}

      {phase === "correcting" && (
        <>
          <p className="text-sm text-muted-foreground text-center">
            Trạng thái quét chưa hợp lệ, bấm vào ô sai để đổi màu (bấm nhiều lần để xoay qua các màu).
          </p>
          {validationError && <p className="text-destructive text-sm text-center">{validationError}</p>}
          <UnfoldedNet facelets={correctedFacelets} onCellClick={cycleColor} />
          <div className="flex gap-2">
            <button onClick={() => setPhase("reviewing")} className="px-3 py-2 rounded-full bg-secondary text-secondary-foreground text-sm">
              ◀ Quay lại quét
            </button>
            <button
              onClick={confirmCorrected}
              disabled={!!validationError}
              className="px-4 py-2 rounded-full bg-primary text-primary-foreground text-sm disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Xác nhận
            </button>
          </div>
        </>
      )}

      {phase === "reviewing" && (
        <>
          <p className="text-sm text-muted-foreground">Kiểm tra lại 6 mặt đã quét, bấm vào mặt nào để chụp lại.</p>
          <div className="grid grid-cols-3 gap-3">
            {captures.map((c, i) =>
              c ? (
                <button key={i} onClick={() => startRetry(i)} className="flex flex-col items-center gap-1">
                  <FacePreview colors9={c.colors9} />
                  <span className="text-xs text-muted-foreground">{SCAN_STEPS[i].face}</span>
                </button>
              ) : null
            )}
          </div>
          <div className="flex gap-2">
            <button onClick={cancel} className="px-3 py-2 rounded-full bg-secondary text-secondary-foreground text-sm">
              Hủy
            </button>
            <button onClick={finishReview} className="px-4 py-2 rounded-full bg-primary text-primary-foreground text-sm">
              Xong
            </button>
          </div>
        </>
      )}

      {showCamera && (
        <>
          <p className="text-sm text-muted-foreground">
            Bước {targetIndex + 1}/{SCAN_STEPS.length}
          </p>
          <p className="text-base text-center min-h-10">{step?.instruction}</p>
          <p className={cn("text-xs text-center", cubeDetected ? "text-muted-foreground" : "text-destructive")}>
            {cubeDetected
              ? "Đã nhận diện mặt khối (khung xanh) — canh cho khớp rồi bấm Chụp tay (hoặc phím cách)."
              : "Chưa nhận diện được mặt khối — đưa cả mặt khối vào khung hình, đủ sáng, tránh nghiêng quá."}
          </p>
          {duplicateWarning && (
            <p className="text-destructive text-sm text-center">
              Mặt này trông giống mặt {duplicateWarning} đã quét trước đó (kể cả khi xoay) — có thể quét nhầm mặt, thử lại.
            </p>
          )}
          <div className="flex gap-2">
            <button onClick={cancel} className="px-3 py-2 rounded-full bg-secondary text-secondary-foreground text-sm">
              Hủy
            </button>
            <button
              onClick={handleManualCapture}
              disabled={phase !== "scanning"}
              className="px-4 py-2 rounded-full bg-primary text-primary-foreground text-sm disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Chụp tay (Space)
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function FacePreview({ colors9 }) {
  return (
    <div className="grid grid-cols-3 gap-0.5 w-16 h-16 border border-border p-0.5 rounded">
      {colors9.map((c, i) => (
        <div key={i} style={{ backgroundColor: COLOR_SWATCH[c] || COLOR_SWATCH.unknown }} />
      ))}
    </div>
  );
}

const NET_LAYOUT = [
  { face: "U", col: 1 },
  { face: "L", col: 0 },
  { face: "F", col: 1 },
  { face: "R", col: 2 },
  { face: "B", col: 3 },
  { face: "D", col: 1 },
];
// Standard cross-shaped unfolded cube net: U on top, L F R B in a row, D on
// the bottom - matches the ASCII diagram in cubeState.js's header comment.
function UnfoldedNet({ facelets, onCellClick }) {
  const rowOf = { U: 0, L: 1, F: 1, R: 1, B: 1, D: 2 };
  return (
    <div className="grid grid-rows-3 gap-2">
      {[0, 1, 2].map((row) => (
        <div key={row} className="grid grid-cols-4 gap-2">
          {NET_LAYOUT.filter((f) => rowOf[f.face] === row).map(({ face, col }) => (
            <div key={face} className="grid grid-cols-3 gap-0.5" style={{ gridColumnStart: col + 1 }}>
              {Array.from({ length: 9 }, (_, n) => {
                const idx = FACE_START[face] + n;
                const color = facelets[idx];
                return (
                  <button
                    key={n}
                    onClick={() => onCellClick(idx)}
                    className="w-7 h-7 border border-border"
                    style={{ backgroundColor: COLOR_SWATCH[color] || COLOR_SWATCH.unknown }}
                  />
                );
              })}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
