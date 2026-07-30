import React, { useEffect, useRef, useState } from "react";
import { SCAN_STEPS } from "@/rubik/scan/faceOrientation";

// Diagnostic-only tool: takes a raw photo of each of the 6 faces (same guide
// box + instruction sequence as the real scan flow, for realistic framing)
// with NO detection, classification, or validation involved at all - just
// captures exactly what the camera sees so real photos can be inspected
// directly instead of continuing to guess at fixes blind. Not wired into the
// production facelets pipeline; purely for pulling real images out of a
// real device to look at.
export default function ScanDebugCapture({ onCancel }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [phase, setPhase] = useState("loading"); // loading | error | capturing
  const [cameraError, setCameraError] = useState(null);
  const [targetIndex, setTargetIndex] = useState(0);
  const [photos, setPhotos] = useState(() => Array(SCAN_STEPS.length).fill(null));
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment", width: { ideal: 720 }, height: { ideal: 720 } },
        });
        if (cancelled) {
          mediaStream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = mediaStream;
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
          await videoRef.current.play();
        }
        setPhase("capturing");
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

  const captureFace = (index) => {
    const v = videoRef.current;
    if (!v || v.readyState < 2) return;
    const size = Math.min(v.videoWidth, v.videoHeight);
    if (size <= 0) return;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    const sx = (v.videoWidth - size) / 2;
    const sy = (v.videoHeight - size) / 2;
    ctx.drawImage(v, sx, sy, size, size, 0, 0, size, size);
    const dataUrl = canvas.toDataURL("image/png");
    setPhotos((prev) => {
      const next = [...prev];
      next[index] = dataUrl;
      return next;
    });
    setFlash(true);
    setTimeout(() => setFlash(false), 200);
    if (index + 1 < SCAN_STEPS.length) setTargetIndex(index + 1);
  };

  const cancel = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    onCancel?.();
  };

  const allDone = photos.every((p) => p !== null);
  const step = SCAN_STEPS[targetIndex];

  return (
    <div className="flex flex-col items-center gap-3 p-4 rounded-lg bg-background max-w-md">
      <p className="text-sm font-semibold text-center">Chụp 6 mặt (chỉ để xem ảnh thật, không dùng để giải)</p>

      {phase === "error" && (
        <>
          <p className="text-destructive text-sm text-center">Không mở được camera: {cameraError}</p>
          <button onClick={cancel} className="px-4 py-2 rounded-lg bg-secondary text-secondary-foreground">
            Đóng
          </button>
        </>
      )}

      {phase !== "error" && (
        <>
          <div className={`relative w-72 h-72 rounded-lg overflow-hidden bg-black ${flash ? "ring-4 ring-primary" : ""}`}>
            <video ref={videoRef} className="absolute inset-0 w-full h-full object-cover" muted playsInline />
            <div className="absolute inset-[15%] border-2 border-white/50 pointer-events-none" />
            {phase === "loading" && (
              <div className="absolute inset-0 flex items-center justify-center text-white text-sm">Đang mở camera...</div>
            )}
            <button
              onClick={cancel}
              aria-label="Đóng"
              className="absolute top-2 right-2 z-10 w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center text-lg leading-none"
            >
              ✕
            </button>
          </div>

          <p className="text-sm text-muted-foreground">
            Mặt {targetIndex + 1}/{SCAN_STEPS.length} ({step.face})
          </p>
          <p className="text-sm text-center min-h-10">{step.instruction}</p>

          <div className="flex flex-wrap gap-2 justify-center">
            {SCAN_STEPS.map((s, i) => (
              <button
                key={s.face}
                onClick={() => setTargetIndex(i)}
                className={`w-8 h-8 rounded text-xs font-semibold flex items-center justify-center ${
                  photos[i] ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"
                } ${i === targetIndex ? "ring-2 ring-primary" : ""}`}
              >
                {s.face}
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <button onClick={cancel} className="px-3 py-2 rounded-lg bg-secondary text-secondary-foreground text-sm">
              Đóng
            </button>
            <button
              onClick={() => captureFace(targetIndex)}
              disabled={phase !== "capturing"}
              className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Chụp mặt {step.face}
            </button>
          </div>
        </>
      )}

      {allDone && (
        <>
          <p className="text-sm text-muted-foreground text-center">
            Đã chụp đủ 6 mặt — chụp màn hình hoặc bấm giữ từng ảnh để lưu, rồi gửi cho tôi xem.
          </p>
          <div className="grid grid-cols-3 gap-2">
            {photos.map((p, i) => (
              <div key={i} className="flex flex-col items-center gap-1">
                <img src={p} alt={SCAN_STEPS[i].face} className="w-20 h-20 object-cover rounded border border-border" />
                <span className="text-xs text-muted-foreground">{SCAN_STEPS[i].face}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
