import { ExternalLink, Lock, ShieldCheck, X } from 'lucide-react';

interface PrivacyPolicyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function PrivacyPolicyModal({
  isOpen,
  onClose,
}: PrivacyPolicyModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-0 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-modal-title"
    >
      <div className="relative w-full max-w-xl rounded-t-3xl sm:rounded-3xl bg-white shadow-elevated overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50/80 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-700 text-white">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="privacy-modal-title"
                className="text-base font-extrabold text-slate-900"
              >
                Privacy Policy
              </h2>
              <p className="text-xs text-slate-500">
                TabTally Quote &amp; Invoice &bull; TabTally Studio
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close privacy policy"
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1 text-xs sm:text-sm text-slate-700 leading-relaxed">
          <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-950">
            <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
            <p>
              <strong>Your business data stays yours.</strong> TabTally Quote &amp; Invoice is offline-first. TabTally Studio does not operate a server database of your quotes, invoices, clients, or photos, and we never sell or share your data with advertisers.
            </p>
          </div>

          <section className="space-y-1">
            <h3 className="text-sm font-bold text-slate-900">
              1. Local On-Device Storage
            </h3>
            <p>
              All quotes, estimates, invoices, client contacts, business details, logos, signatures, and job photos you create are stored locally on your device. You can use the app fully offline without creating an account.
            </p>
          </section>

          <section className="space-y-1">
            <h3 className="text-sm font-bold text-slate-900">
              2. Camera &amp; Photo Library Access
            </h3>
            <p>
              Camera and photo-picker access is completely optional and is requested only when you choose to capture or attach a photo (such as a jobsite photo or business logo). Selected photos are compressed on your device and embedded only in your local records and PDFs you choose to export or share. TabTally Studio never uploads your photos to our servers.
            </p>
          </section>

          <section className="space-y-1">
            <h3 className="text-sm font-bold text-slate-900">
              3. Optional Google Drive Backup &amp; Sync
            </h3>
            <p>
              If you choose to sign in with Google to back up and sync between Android and Desktop Web, TabTally requests only the narrow, non-sensitive{' '}
              <code className="font-mono text-xs bg-slate-100 px-1 py-0.5 rounded">
                drive.appdata
              </code>{' '}
              permission. This stores a single private backup file (
              <code className="font-mono text-xs bg-slate-100 px-1 py-0.5 rounded">
                tabtally-quotes-backup.json
              </code>
              ) inside your own hidden Google Drive app folder. TabTally cannot see, read, or modify any other files in your Google Drive, and TabTally Studio has no access to your backup.
            </p>
          </section>

          <section className="space-y-1">
            <h3 className="text-sm font-bold text-slate-900">
              4. Subscriptions &amp; Payments
            </h3>
            <p>
              TabTally Pro subscriptions on Android are processed exclusively by Google Play Billing. TabTally Studio never receives or stores your credit card or banking information. Any customer payment link (such as Stripe, Square, PayPal, or bank instructions) you place on your own invoices is configured solely by you with your chosen payment provider.
            </p>
          </section>

          <section className="space-y-1">
            <h3 className="text-sm font-bold text-slate-900">
              5. Analytics, Ads &amp; Tracking
            </h3>
            <p>
              TabTally Quote &amp; Invoice contains no third-party ad networks, no ad tracking SDKs, and no cross-app behavioral tracking.
            </p>
          </section>

          <section className="space-y-1">
            <h3 className="text-sm font-bold text-slate-900">
              6. Deleting Your Data
            </h3>
            <p>
              You are in full control of your data at all times:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
              <li>
                <strong>On your device:</strong> Go to <strong>Settings &rarr; Plan &amp; Sync &rarr; Erase All Local Data</strong>, or uninstall the app / clear browser site data.
              </li>
              <li>
                <strong>In Google Drive (if linked):</strong> Disconnect Google Drive in Settings, and optionally remove TabTally&rsquo;s hidden backup file anytime in{' '}
                <strong>Google Drive &rarr; Settings &rarr; Manage Apps</strong>.
              </li>
            </ul>
          </section>

          <section className="space-y-1">
            <h3 className="text-sm font-bold text-slate-900">
              7. Contact
            </h3>
            <p>
              Questions about this Privacy Policy? Visit{' '}
              <a
                href="https://tabtallystudio.com"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-blue-700 hover:underline inline-flex items-center gap-0.5"
              >
                tabtallystudio.com
                <ExternalLink className="h-3 w-3" />
              </a>{' '}
              or contact TabTally Studio via our Google Play developer listing.
            </p>
          </section>
        </div>

        {/* Footer */}
        <div className="border-t border-slate-200 px-6 py-4 bg-white flex items-center justify-between gap-3 shrink-0">
          <a
            href="https://tabtally-quotes-39532475681.us-west2.run.app/privacy.html"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-1"
          >
            Web Version
            <ExternalLink className="h-3 w-3" />
          </a>
          <button
            type="button"
            id="privacy-modal-close-btn"
            onClick={onClose}
            className="btn-primary py-2.5 px-5"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
