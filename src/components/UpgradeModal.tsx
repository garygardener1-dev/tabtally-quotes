import { useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Crown,
  ExternalLink,
  FileCheck2,
  Image as ImageIcon,
  Infinity as InfinityIcon,
  KeyRound,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import {
  MONTHLY_PRICE_USD,
  PRO_UNLOCK_CODE,
  TRIAL_DURATION_DAYS,
} from '../data/sampleData';
import type { AccessState } from '../utils/access';
import { isNativeAndroid } from '../services/nativeShare';

interface UpgradeModalProps {
  isOpen: boolean;
  reason?: string;
  access: AccessState;
  playPriceLabel?: string | null;
  isDriveLinked: boolean;
  onClose: () => void;
  onUnlockPro: () => void;
  onSubscribePlay: () => Promise<void>;
  onRestorePlay: () => Promise<void>;
  onManagePlay: () => Promise<void>;
  onSyncDriveForPro: () => Promise<void>;
}

export function UpgradeModal({
  isOpen,
  reason,
  access,
  playPriceLabel,
  isDriveLinked,
  onClose,
  onUnlockPro,
  onSubscribePlay,
  onRestorePlay,
  onManagePlay,
  onSyncDriveForPro,
}: UpgradeModalProps) {
  const [keyInput, setKeyInput] = useState('');
  const [keyError, setKeyError] = useState('');
  const [busyAction, setBusyAction] = useState<
    null | 'subscribe' | 'restore' | 'sync'
  >(null);
  const [actionError, setActionError] = useState('');

  if (!isOpen) return null;

  const isAndroid = isNativeAndroid();
  const displayPrice = playPriceLabel || MONTHLY_PRICE_USD;

  const handleUnlockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = keyInput.trim().toUpperCase();
    if (cleaned === PRO_UNLOCK_CODE) {
      setKeyError('');
      setKeyInput('');
      onUnlockPro();
      onClose();
    } else {
      setKeyError('Invalid Pro Key. Check your code and try again.');
    }
  };

  const runAction = async (
    kind: 'subscribe' | 'restore' | 'sync',
    fn: () => Promise<void>
  ) => {
    setActionError('');
    setBusyAction(kind);
    try {
      await fn();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Something went wrong. Please try again.'
      );
    } finally {
      setBusyAction(null);
    }
  };

  const features = [
    {
      icon: InfinityIcon,
      title: 'Unlimited Quotes, Estimates & Invoices',
      desc: 'No monthly caps — send as many documents as your business needs.',
    },
    {
      icon: Cloud,
      title: 'Android App + Desktop Web Included',
      desc: 'Sign in with Google Drive on your computer to sync & unlock Desktop Web free.',
    },
    {
      icon: ImageIcon,
      title: 'Custom Logo, Owner Signature & Job Photos',
      desc: 'Professional branded PDFs & PNGs in 10 languages with payment QR codes.',
    },
    {
      icon: FileCheck2,
      title: 'Zero Watermarks & You Own Your Data',
      desc: '100% offline-first. Your existing records stay readable & exportable even if you cancel.',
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
            aria-label="Close subscription dialog"
            className="absolute top-3.5 right-3.5 rounded-xl bg-white/15 p-2 text-white hover:bg-white/25 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-950 mb-2">
            <Crown className="h-3.5 w-3.5" />
            {access.isSubscribed
              ? 'TabTally Pro Active'
              : access.isTrialActive
              ? `${TRIAL_DURATION_DAYS}-Day Free Trial • ${access.trialDaysRemaining}d Left`
              : 'TabTally Pro'}
          </div>

          <h2
            id="upgrade-modal-title"
            className="text-xl sm:text-2xl font-extrabold tracking-tight"
          >
            {access.isSubscribed
              ? 'Your TabTally Pro Plan'
              : `Simple, Fair Pricing — ${displayPrice}/mo`}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-blue-100 leading-relaxed">
            {reason ||
              (access.isSubscribed
                ? 'Thank you for supporting TabTally! All features are unlocked on Android and synced Desktop Web.'
                : access.isTrialActive
                ? `Every feature is unlocked during your ${TRIAL_DURATION_DAYS}-day free trial (${access.trialDaysRemaining} day${
                    access.trialDaysRemaining === 1 ? '' : 's'
                  } left). Continue afterward for just ${displayPrice}/month.`
                : `Your ${TRIAL_DURATION_DAYS}-day free trial has ended. Existing quotes & invoices stay readable and exportable forever — subscribe for ${displayPrice}/month to create new ones.`)}
          </p>
        </div>

        <div className="p-5 space-y-4">
          {/* Single Simple Plan Card */}
          <div className="rounded-2xl border-2 border-blue-600 bg-blue-50/50 p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-blue-700">
                TabTally Pro Monthly
              </span>
              <div className="mt-0.5 flex items-baseline gap-1.5">
                <span className="text-3xl font-extrabold text-slate-900 font-mono">
                  {displayPrice}
                </span>
                <span className="text-xs font-semibold text-slate-600">
                  {playPriceLabel ? '/ month' : 'USD / month'}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-600">
                Cancel anytime in Google Play &bull; Includes Desktop Web via Google Drive
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="h-3.5 w-3.5" />
              All Features Included
            </span>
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
                    <p className="text-sm font-bold text-slate-900 leading-snug">
                      {feat.title}
                    </p>
                    <p className="text-xs text-slate-600 leading-snug">
                      {feat.desc}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>

          {actionError && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950 leading-relaxed">
              {actionError}
            </div>
          )}

          {/* Platform-Aware Subscription Actions */}
          {access.isSubscribed ? (
            <div className="space-y-2">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900 flex items-center gap-2.5">
                <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>
                  TabTally Pro is active on this device. Connect Google Drive in Settings so your Android &amp; Desktop Web stay unlocked together.
                </span>
              </div>
              {access.subscriptionSource === 'google_play' && (
                <button
                  type="button"
                  onClick={() => {
                    void onManagePlay();
                  }}
                  className="w-full btn-secondary py-2.5 text-xs sm:text-sm"
                >
                  Manage Subscription in Google Play
                  <ExternalLink className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ) : isAndroid ? (
            <div className="space-y-2.5">
              <button
                type="button"
                id="subscribe-google-play-btn"
                onClick={() => runAction('subscribe', onSubscribePlay)}
                disabled={busyAction !== null}
                className="w-full btn-primary py-3 text-sm sm:text-base shadow-md"
              >
                {busyAction === 'subscribe' ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <Crown className="h-5 w-5" />
                )}
                Subscribe via Google Play — {displayPrice}/mo
              </button>

              <button
                type="button"
                id="restore-google-play-btn"
                onClick={() => runAction('restore', onRestorePlay)}
                disabled={busyAction !== null}
                className="w-full btn-secondary py-2.5 text-xs"
              >
                {busyAction === 'restore' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5 text-blue-600" />
                )}
                Already Subscribed? Restore Google Play Purchase
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 text-xs text-blue-950 space-y-1.5">
                <div className="flex items-center gap-2 font-bold">
                  <Smartphone className="h-4 w-4 text-blue-600 shrink-0" />
                  <span>Desktop Web is Included with Android Pro</span>
                </div>
                <p className="leading-relaxed text-blue-900">
                  Subscribe for <strong>{displayPrice}/month</strong> inside the{' '}
                  <strong>TabTally Quotes Android app</strong> on Google Play, then sign in with the same Google account here to unlock Desktop Web automatically.
                </p>
              </div>

              <button
                type="button"
                id="web-sync-unlock-btn"
                onClick={() => runAction('sync', onSyncDriveForPro)}
                disabled={busyAction !== null}
                className="w-full btn-primary py-3 text-sm shadow-md"
              >
                {busyAction === 'sync' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Cloud className="h-4 w-4" />
                )}
                {isDriveLinked
                  ? 'Sync Google Drive to Unlock Desktop Web'
                  : 'Sign in with Google Drive to Unlock Web'}
              </button>
            </div>
          )}

          {/* Collapsible Promo / Testing Key (Web only — Google Play uses built-in Play promo codes) */}
          {!access.isSubscribed && !isAndroid && (
            <details className="border-t border-slate-200 pt-3">
              <summary className="cursor-pointer select-none flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-700">
                <KeyRound className="h-3.5 w-3.5 text-slate-400" />
                Have a Promo or Testing Key?
              </summary>
              <form onSubmit={handleUnlockSubmit} className="mt-2.5 space-y-2">
                <div className="flex gap-2">
                  <input
                    id="pro-key-input"
                    type="text"
                    value={keyInput}
                    onChange={(e) => {
                      setKeyInput(e.target.value);
                      if (keyError) setKeyError('');
                    }}
                    placeholder="Enter key"
                    className="input-field font-mono uppercase tracking-wider text-xs"
                  />
                  <button
                    type="submit"
                    id="pro-key-submit-btn"
                    className="btn-emerald shrink-0 px-4 text-xs"
                  >
                    Unlock
                  </button>
                </div>
                {keyError && (
                  <p className="text-xs font-medium text-rose-600">{keyError}</p>
                )}
              </form>
            </details>
          )}
        </div>
      </div>
    </div>
  );
}
