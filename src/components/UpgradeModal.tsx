import { useState } from 'react';
import {
  Check,
  Cloud,
  Crown,
  ExternalLink,
  FileCheck2,
  Image as ImageIcon,
  Infinity as InfinityIcon,
  KeyRound,
  X,
} from 'lucide-react';
import { FREE_DOCUMENT_LIMIT, PRO_UNLOCK_CODE } from '../data/sampleData';

interface UpgradeModalProps {
  isOpen: boolean;
  reason?: string;
  usedDocs: number;
  onClose: () => void;
  onUnlockPro: () => void;
}

export function UpgradeModal({
  isOpen,
  reason,
  usedDocs,
  onClose,
  onUnlockPro,
}: UpgradeModalProps) {
  const [selectedPlan, setSelectedPlan] = useState<'lifetime' | 'monthly'>('lifetime');
  const [keyInput, setKeyInput] = useState('');
  const [keyError, setKeyError] = useState('');
  const [checkoutNotice, setCheckoutNotice] = useState(false);

  if (!isOpen) return null;

  const handleUnlockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = keyInput.trim().toUpperCase();
    if (cleaned === PRO_UNLOCK_CODE) {
      setKeyError('');
      setKeyInput('');
      onUnlockPro();
      onClose();
    } else {
      setKeyError('Invalid Pro Key. Check your confirmation email (hint: try TABTALLYPRO).');
    }
  };

  const handleCheckoutClick = () => {
    setCheckoutNotice(true);
    window.open(
      `https://tabtallystudio.com/pro?plan=${selectedPlan}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const features = [
    {
      icon: InfinityIcon,
      title: 'Unlimited Quotes, Estimates & Invoices',
      desc: `Remove the ${FREE_DOCUMENT_LIMIT}-document free limit and scale your business.`,
    },
    {
      icon: ImageIcon,
      title: 'Custom Company Logo on PDFs',
      desc: 'Upload your business logo — auto-resized for sharp, branded client letterheads.',
    },
    {
      icon: Cloud,
      title: 'Google Drive Cloud Backup & Auto-Sync',
      desc: 'Silently sync all quotes, invoices, clients & logos to your personal Google Drive.',
    },
    {
      icon: FileCheck2,
      title: 'Zero PDF Watermarks',
      desc: 'Remove the "Created with TabTally" footer for 100% white-label documents.',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-0 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upgrade-modal-title"
    >
      <div className="relative w-full max-w-lg rounded-t-3xl sm:rounded-3xl bg-white shadow-elevated overflow-hidden my-auto max-h-[92vh] overflow-y-auto">
        {/* Top Banner */}
        <div className="bg-gradient-to-br from-slate-900 via-blue-900 to-blue-600 px-6 pt-5 pb-5 text-white">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close upgrade modal"
            className="absolute top-3.5 right-3.5 rounded-xl bg-white/15 p-2 text-white hover:bg-white/25 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-950 mb-2">
            <Crown className="h-3.5 w-3.5" />
            TabTally Pro
          </div>

          <h2 id="upgrade-modal-title" className="text-xl sm:text-2xl font-extrabold tracking-tight">
            Upgrade to TabTally Pro
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-blue-100 leading-relaxed">
            {reason ||
              `You've used ${usedDocs} of ${FREE_DOCUMENT_LIMIT} free documents. Unlock unlimited quotes, custom logo branding, and Google Drive sync.`}
          </p>
        </div>

        <div className="p-5 space-y-4">
          {/* Plan Selector */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              id="plan-monthly-btn"
              onClick={() => setSelectedPlan('monthly')}
              className={`rounded-2xl border-2 p-3.5 text-left transition-all ${
                selectedPlan === 'monthly'
                  ? 'border-blue-600 bg-blue-50/60'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Monthly
                </span>
                {selectedPlan === 'monthly' && (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-white">
                    <Check className="h-3 w-3" />
                  </span>
                )}
              </div>
              <div className="mt-1.5 flex items-baseline gap-1">
                <span className="text-2xl font-extrabold text-slate-900">$9</span>
                <span className="text-xs font-medium text-slate-500">/month</span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">Cancel anytime</p>
            </button>

            <button
              type="button"
              id="plan-lifetime-btn"
              onClick={() => setSelectedPlan('lifetime')}
              className={`relative rounded-2xl border-2 p-3.5 text-left transition-all ${
                selectedPlan === 'lifetime'
                  ? 'border-blue-600 bg-blue-50/60'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <span className="absolute -top-2.5 right-3 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                Best Value
              </span>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-700">
                  Lifetime
                </span>
                {selectedPlan === 'lifetime' && (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-white">
                    <Check className="h-3 w-3" />
                  </span>
                )}
              </div>
              <div className="mt-1.5 flex items-baseline gap-1">
                <span className="text-2xl font-extrabold text-slate-900">$49</span>
                <span className="text-xs font-medium text-slate-500">one-time</span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">Pay once, own forever</p>
            </button>
          </div>

          {/* Features List */}
          <ul className="space-y-2.5">
            {features.map((feat) => {
              const Icon = feat.icon;
              return (
                <li key={feat.title} className="flex items-start gap-2.5">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900 leading-snug">{feat.title}</p>
                    <p className="text-xs text-slate-600 leading-snug">{feat.desc}</p>
                  </div>
                </li>
              );
            })}
          </ul>

          {/* Primary Checkout CTA */}
          <button
            type="button"
            id="get-tabtally-pro-btn"
            onClick={handleCheckoutClick}
            className="w-full btn-primary py-3 text-sm sm:text-base shadow-md"
          >
            <Crown className="h-5 w-5" />
            Get TabTally Pro — {selectedPlan === 'lifetime' ? '$49 Lifetime' : '$9/mo'}
            <ExternalLink className="h-4 w-4 opacity-80" />
          </button>

          {checkoutNotice && (
            <p className="text-center text-xs text-blue-700 bg-blue-50 border border-blue-200 rounded-xl px-3 py-2">
              After checkout on tabtallystudio.com, enter your Pro Key below (or use{' '}
              <span className="font-mono font-bold">TABTALLYPRO</span> to test Pro right now).
            </p>
          )}

          {/* Pro Key Unlock Form */}
          <div className="border-t border-slate-200 pt-4">
            <form onSubmit={handleUnlockSubmit} className="space-y-2.5">
              <label
                htmlFor="pro-key-input"
                className="flex items-center gap-1.5 text-xs font-bold text-slate-700"
              >
                <KeyRound className="h-3.5 w-3.5 text-blue-600" />
                Already have a Pro Key? Enter Code
              </label>
              <div className="flex gap-2">
                <input
                  id="pro-key-input"
                  type="text"
                  value={keyInput}
                  onChange={(e) => {
                    setKeyInput(e.target.value);
                    if (keyError) setKeyError('');
                  }}
                  placeholder="Enter key (e.g. TABTALLYPRO)"
                  className="input-field font-mono uppercase tracking-wider"
                />
                <button
                  type="submit"
                  id="pro-key-submit-btn"
                  className="btn-emerald shrink-0 px-5"
                >
                  Unlock
                </button>
              </div>
              {keyError && (
                <p className="text-xs font-medium text-rose-600">{keyError}</p>
              )}
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
