import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Eraser, PenTool, X } from 'lucide-react';
import type { OwnerSignature } from '../types';

interface OwnerSignatureModalProps {
  isOpen: boolean;
  defaultSignerName: string;
  defaultTitle?: string;
  onClose: () => void;
  onSave: (signature: OwnerSignature) => void;
}

export function OwnerSignatureModal({
  isOpen,
  defaultSignerName,
  defaultTitle = '',
  onClose,
  onSave,
}: OwnerSignatureModalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);

  const [signerName, setSignerName] = useState(defaultSignerName);
  const [title, setTitle] = useState(defaultTitle);
  const [hasStrokes, setHasStrokes] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setSignerName(defaultSignerName);
    setTitle(defaultTitle);
    setHasStrokes(false);
    setError('');

    const canvas = canvasRef.current;
    if (!canvas) return;
    // Fixed crisp logical canvas (compact PNG size for Google Drive sync)
    const width = 440;
    const height = 160;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = '#0f2342';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    }
  }, [isOpen, defaultSignerName, defaultTitle]);

  if (!isOpen) return null;

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = 440 / rect.width;
    const scaleY = 160 / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const pt = getPoint(e);
    isDrawingRef.current = true;
    lastPointRef.current = pt;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 1.3, 0, Math.PI * 2);
      ctx.fillStyle = '#0f2342';
      ctx.fill();
    }
    setHasStrokes(true);
    if (error) setError('');
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !lastPointRef.current) return;

    const pt = getPoint(e);
    ctx.beginPath();
    ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.strokeStyle = '#0f2342';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();

    lastPointRef.current = pt;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    lastPointRef.current = null;
    try {
      canvasRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if not captured
    }
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    setHasStrokes(false);
    setError('');
  };

  const handleSave = () => {
    if (!signerName.trim()) {
      setError('Please enter your name or business name.');
      return;
    }
    if (!hasStrokes) {
      setError('Please draw your signature in the box above.');
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    onSave({
      dataUrl,
      signerName: signerName.trim(),
      title: title.trim() || undefined,
      updatedAt: new Date().toISOString(),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/65 backdrop-blur-sm p-0 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="owner-signature-modal-title"
    >
      <div className="relative w-full max-w-lg rounded-t-3xl sm:rounded-3xl bg-white shadow-elevated overflow-hidden my-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50/80">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
              <PenTool className="h-4 w-4" />
            </div>
            <div>
              <h2
                id="owner-signature-modal-title"
                className="text-base font-extrabold text-slate-900"
              >
                Save My Business Signature
              </h2>
              <p className="text-xs text-slate-500">
                Sign once to stamp onto your PDF quotes, estimates &amp; invoices
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close owner signature dialog"
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-4">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="owner-sig-name" className="label-text">
                Your Name *
              </label>
              <input
                id="owner-sig-name"
                type="text"
                value={signerName}
                onChange={(e) => {
                  setSignerName(e.target.value);
                  if (error) setError('');
                }}
                placeholder="e.g. Gary Gardener"
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="owner-sig-title" className="label-text">
                Title / Role (Optional)
              </label>
              <input
                id="owner-sig-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Owner"
                className="input-field"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="label-text mb-0">
                Draw with finger, mouse, or stylus
              </span>
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                <Eraser className="h-3.5 w-3.5" />
                Clear
              </button>
            </div>

            <div className="relative rounded-2xl border-2 border-dashed border-slate-300 bg-white overflow-hidden">
              <canvas
                ref={canvasRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className="w-full h-40 sm:h-44 block touch-none cursor-crosshair"
              />
              {!hasStrokes && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs font-medium text-slate-400">
                  Sign here
                </div>
              )}
              <div className="pointer-events-none absolute bottom-5 left-6 right-6 border-b border-slate-200" />
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary py-2.5 px-4 text-xs sm:text-sm"
            >
              Cancel
            </button>
            <button
              type="button"
              id="save-owner-signature-btn"
              onClick={handleSave}
              className="btn-primary py-2.5 px-5 text-xs sm:text-sm"
            >
              <CheckCircle2 className="h-4 w-4" />
              Save My Signature
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
