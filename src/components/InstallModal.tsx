import { CheckCircle2, Download, Monitor, PlusSquare, Share, Smartphone, WifiOff, X } from 'lucide-react';

interface InstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  canNativeInstall: boolean;
  isStandalone: boolean;
  onTriggerNativeInstall: () => Promise<void>;
}

export function InstallModal({
  isOpen,
  onClose,
  canNativeInstall,
  isStandalone,
  onTriggerNativeInstall,
}: InstallModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-modal-title"
    >
      <div className="relative w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white shadow-elevated overflow-hidden max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <h2 id="install-modal-title" className="text-base font-bold text-slate-900">
                Install TabTally Quotes
              </h2>
              <p className="text-xs text-slate-500">Works 100% offline on iOS, Android &amp; Desktop</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close install guide"
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {isStandalone ? (
            <div className="flex items-start gap-3 rounded-2xl bg-emerald-50 border border-emerald-200 p-4">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-emerald-900">Already Installed!</p>
                <p className="text-xs text-emerald-800 mt-0.5 leading-relaxed">
                  You&apos;re running TabTally Quotes as an installed app. All quotes, invoices, and PDF generation work offline.
                </p>
              </div>
            </div>
          ) : canNativeInstall ? (
            <div className="rounded-2xl bg-blue-50 border border-blue-200 p-4 space-y-3">
              <p className="text-sm font-semibold text-blue-950">
                Your device supports 1-tap instant installation:
              </p>
              <button
                type="button"
                id="trigger-native-install-btn"
                onClick={async () => {
                  await onTriggerNativeInstall();
                }}
                className="w-full btn-primary py-3 text-sm"
              >
                <Download className="h-4 w-4" />
                Install TabTally Quotes Now
              </button>
            </div>
          ) : null}

          {/* iPhone / iPad Safari 2-step visual instruction */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              <Smartphone className="h-3.5 w-3.5 text-blue-600" />
              iPhone &amp; iPad (Safari) — 2 Quick Steps
            </div>
            <div className="grid grid-cols-1 gap-2.5">
              <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white border border-slate-200 text-sky-600 shadow-sm">
                  <Share className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-blue-700 uppercase">Step 1</p>
                  <p className="text-sm font-semibold text-slate-900">
                    Tap the <span className="text-sky-700">Share</span> icon in Safari&apos;s bottom bar
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white border border-slate-200 text-blue-600 shadow-sm">
                  <PlusSquare className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-blue-700 uppercase">Step 2</p>
                  <p className="text-sm font-semibold text-slate-900">
                    Scroll &amp; tap <span className="text-blue-700">&ldquo;Add to Home Screen&rdquo;</span>
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Android & Desktop */}
          <div className="space-y-2 rounded-2xl border border-slate-200 p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              <Monitor className="h-3.5 w-3.5 text-blue-600" />
              Android Chrome &amp; Desktop
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              On Android Chrome, tap the <strong className="text-slate-800">⋮ menu</strong> &rarr;{' '}
              <strong className="text-slate-800">Install app</strong>. On Desktop Chrome or Edge, click the{' '}
              <strong className="text-slate-800">Install icon</strong> in the right side of the address bar.
            </p>
          </div>

          <div className="flex items-center gap-2.5 rounded-xl bg-slate-100/80 px-3.5 py-2.5 text-xs text-slate-600">
            <WifiOff className="h-4 w-4 text-blue-600 shrink-0" />
            <span>
              Offline-ready: Create quotes and download PDFs even in basements or properties with zero reception.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
