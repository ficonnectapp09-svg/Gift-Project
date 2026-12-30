import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Html5Qrcode } from 'html5-qrcode';
import { ArrowLeft, Camera, ImagePlus, Link2, QrCode, RefreshCw } from 'lucide-react';
import { userApi } from '../services/userApi';

export function ScanQrPage() {
  const navigate = useNavigate();
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const lastScannedRef = useRef<string>('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [manualInput, setManualInput] = useState('');
  const [validating, setValidating] = useState(false);
  const [validationError, setValidationError] = useState('');

  const stopCamera = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        scannerRef.current.clear();
      } catch {
        // ignore cleanup errors
      }
      scannerRef.current = null;
    }
    setCameraActive(false);
  };

  const handleResolvedInput = async (rawValue: string) => {
    const trimmed = rawValue.trim();
    if (!trimmed || validating || lastScannedRef.current === trimmed) return;
    lastScannedRef.current = trimmed;
    setValidationError('');
    setValidating(true);

    try {
      const result = await userApi.validateQr(trimmed);
      await stopCamera();
      navigate(`/invite/${encodeURIComponent(result.publicSlug)}`);
    } catch (err: any) {
      lastScannedRef.current = '';
      setValidationError(
        err?.response?.data?.message || 'Invalid or blocked QR code. Please check with the inviting family.'
      );
    } finally {
      setValidating(false);
    }
  };

  const startCamera = async () => {
    setCameraError('');
    setValidationError('');
    await stopCamera();
    try {
      const qr = new Html5Qrcode('qr-reader-region');
      scannerRef.current = qr;
      await qr.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (decodedText) => {
          handleResolvedInput(decodedText);
        },
        () => {}
      );
      setCameraActive(true);
    } catch (err: any) {
      setCameraError(
        err?.message?.includes('Permission')
          ? 'Camera permission was denied. Please allow camera access or upload a QR image below.'
          : 'Camera is unavailable on this device. Use QR image upload or paste the invitation link below.'
      );
      setCameraActive(false);
    }
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setValidationError('');
    setValidating(true);
    try {
      const tempScanner = new Html5Qrcode('qr-file-reader');
      const decoded = await tempScanner.scanFile(file, true);
      tempScanner.clear();
      await handleResolvedInput(decoded);
    } catch {
      setValidating(false);
      setValidationError('Could not detect a valid QR code in the selected image.');
    }
  };

  return (
    <div className="w-full max-w-none min-w-0 px-4 sm:px-5 lg:px-6 2xl:px-8 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-rose-700"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <h1 className="text-lg font-bold flex items-center gap-2">
          <QrCode className="w-5 h-5 text-rose-700" /> Event QR Scanner
        </h1>
      </div>

      {validationError && (
        <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-sm">
          {validationError}
        </div>
      )}

      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-amber-200/70 dark:border-slate-800 p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">Camera QR Scanner</h2>
            <p className="text-xs text-slate-500">Scan an event or family Collection QR to open the invitation.</p>
          </div>
          {!cameraActive ? (
            <button
              type="button"
              onClick={startCamera}
              className="px-4 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold inline-flex items-center gap-2"
            >
              <Camera className="w-4 h-4" /> Start Camera
            </button>
          ) : (
            <button
              type="button"
              onClick={stopCamera}
              className="px-4 py-2 rounded-xl bg-slate-800 text-white text-xs font-semibold"
            >
              Stop Camera
            </button>
          )}
        </div>

        {cameraError && (
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-xs flex items-center justify-between gap-2">
            <span>{cameraError}</span>
            <button type="button" onClick={startCamera} className="inline-flex items-center gap-1 font-semibold underline">
              <RefreshCw className="w-3.5 h-3.5" /> Retry
            </button>
          </div>
        )}

        <div id="qr-reader-region" className="w-full max-w-sm mx-auto rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800 min-h-[220px]" />
        <div id="qr-file-reader" className="hidden" />
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <label className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex items-center gap-3 cursor-pointer hover:border-rose-300">
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-slate-800 text-amber-700 flex items-center justify-center shrink-0">
            <ImagePlus className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-semibold">Scan QR from Image</p>
            <p className="text-xs text-slate-500">Upload a screenshot or photo of an invitation QR</p>
          </div>
          <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
        </label>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleResolvedInput(manualInput);
          }}
          className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-2.5"
        >
          <p className="text-sm font-semibold flex items-center gap-1.5">
            <Link2 className="w-4 h-4 text-rose-700" /> Paste Invitation Link or Code
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              placeholder="https://.../invite/slug or code"
              className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
            />
            <button
              type="submit"
              disabled={validating}
              className="px-3.5 py-2 rounded-xl bg-rose-700 text-white text-xs font-semibold disabled:opacity-60 shrink-0"
            >
              {validating ? '...' : 'Open'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
