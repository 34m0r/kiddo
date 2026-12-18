import { useEffect, useRef, useState } from "react";
import { Button } from "./ui.js";

type Detector = { detect(src: CanvasImageSource): Promise<{ rawValue: string }[]> };
declare global {
  interface Window {
    BarcodeDetector?: new (opts: { formats: string[] }) => Detector;
  }
}

/** Camera QR scanner using the browser's BarcodeDetector, when available. */
export function Scanner({ onResult, onClose }: { onResult: (text: string) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (!window.BarcodeDetector) {
      setError("This browser can't scan QR codes. Paste the payment link instead.");
      return;
    }
    const detector = new window.BarcodeDetector({ formats: ["qr_code"] });
    let stream: MediaStream | undefined;
    let raf = 0;
    let stopped = false;
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "environment" } })
      .then((s) => {
        stream = s;
        if (!video.current) return;
        video.current.srcObject = s;
        video.current.play();
        const tick = async () => {
          if (stopped || !video.current) return;
          try {
            const codes = await detector.detect(video.current);
            if (codes[0]) {
              onResult(codes[0].rawValue);
              return;
            }
          } catch {
            /* frame not ready */
          }
          raf = requestAnimationFrame(tick);
        };
        tick();
      })
      .catch(() => setError("Camera access was refused."));
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [onResult]);

  return (
    <div className="space-y-3">
      {error ? (
        <p className="text-sm text-muted">{error}</p>
      ) : (
        <video ref={video} className="aspect-square w-full rounded-2xl bg-ink object-cover" muted playsInline />
      )}
      <Button variant="soft" onClick={onClose} className="w-full">
        Close camera
      </Button>
    </div>
  );
}
