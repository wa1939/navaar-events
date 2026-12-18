import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, X, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface QRScannerProps {
  onScan: (data: string) => void;
  onClose: () => void;
  /** When true, scanner keeps running after a successful scan (for batch check-ins). */
  continuous?: boolean;
}

const QRScanner: React.FC<QRScannerProps> = ({ onScan, onClose, continuous = true }) => {
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const startedRef = useRef(false);
  const lastScanRef = useRef<{ code: string; at: number } | null>(null);
  const lockRef = useRef(false);
  const [error, setError] = useState<string>('');
  const [lastFlash, setLastFlash] = useState(0);
  const [count, setCount] = useState(0);
  const onScanRef = useRef(onScan);
  useEffect(() => { onScanRef.current = onScan; }, [onScan]);

  useEffect(() => {
    let cancelled = false;

    const init = async () => {
      if (!containerRef.current) return;
      try {
        const scanner = new Html5Qrcode('qr-reader');
        scannerRef.current = scanner;

        await scanner.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 250, height: 250 } },
          (decodedText) => {
            const now = Date.now();
            // Debounce identical scans within 2s
            if (
              lastScanRef.current &&
              lastScanRef.current.code === decodedText &&
              now - lastScanRef.current.at < 2000
            ) {
              return;
            }
            if (lockRef.current) return;
            lockRef.current = true;
            lastScanRef.current = { code: decodedText, at: now };
            setLastFlash(now);
            setCount((c) => c + 1);
            onScanRef.current(decodedText);
            if (!continuous) {
              scanner.stop().catch(() => {});
            } else {
              setTimeout(() => { lockRef.current = false; }, 1200);
            }
          },
          () => {}
        );

        if (cancelled) {
          scanner.stop().catch(() => {});
          return;
        }
        startedRef.current = true;
      } catch (err: any) {
        const msg = err?.message || String(err) || 'Camera access denied';
        setError(msg);
      }
    };

    init();

    return () => {
      cancelled = true;
      const s = scannerRef.current;
      if (s && startedRef.current) {
        s.stop().catch(() => {}).finally(() => {
          try { s.clear(); } catch { /* scanner already released */ }
        });
      }
    };
  }, [continuous]);

  const flashOn = lastFlash && Date.now() - lastFlash < 600;

  return (
    <div className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center">
      <div className="w-full max-w-sm px-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-white">
            <Camera className="w-5 h-5" />
            <span className="font-bold text-sm">Scan QR Badge</span>
            {count > 0 && (
              <span className="ml-2 text-[10px] bg-green-600 text-white px-2 py-0.5 rounded-full font-bold">
                {count}
              </span>
            )}
          </div>
          <Button variant="ghost" size="sm" onClick={onClose} className="text-white">
            <X className="w-5 h-5" />
          </Button>
        </div>
        <div className="relative">
          <div
            id="qr-reader"
            ref={containerRef}
            className="rounded-2xl overflow-hidden bg-black min-h-[300px]"
          />
          {flashOn && (
            <div className="absolute inset-0 rounded-2xl border-4 border-green-400 pointer-events-none flex items-center justify-center bg-green-400/20">
              <CheckCircle2 className="w-16 h-16 text-green-300 drop-shadow-lg" />
            </div>
          )}
        </div>
        {continuous && !error && (
          <p className="text-white/80 text-xs text-center mt-3">
            Keep scanning. Tap ✕ when done.
          </p>
        )}
        {error && (
          <div className="mt-3 p-3 bg-destructive/20 border border-destructive rounded-xl">
            <p className="text-white text-xs text-center">{error}</p>
            <p className="text-white/70 text-[10px] text-center mt-1">
              Make sure camera permission is granted and the page is opened over HTTPS.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default QRScanner;
