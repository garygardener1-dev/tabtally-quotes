import { useRef, useState } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Cloud,
  CloudDownload,
  CloudUpload,
  Crown,
  Download,
  HardDrive,
  Image as ImageIcon,
  Loader2,
  Lock,
  LogOut,
  RefreshCw,
  RotateCcw,
  Smartphone,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  BusinessProfile,
  CloudStatus,
  CurrencySymbol,
  GoogleDriveSettings,
} from '../types';
import { FREE_DOCUMENT_LIMIT, TAX_PRESETS } from '../data/sampleData';
import { resizeLogoFile } from '../utils/imageResize';
import { formatTimestamp } from '../utils/calculations';
import { getEffectiveGoogleClientId } from '../services/googleDrive';
import { ProBadge } from './StatusBadge';

interface SettingsViewProps {
  isPro: boolean;
  usedDocs: number;
  business: BusinessProfile;
  googleDrive: GoogleDriveSettings;
  cloudStatus: CloudStatus;
  cloudError: string | null;
  isDriveConnected: boolean;
  isOnline: boolean;
  backupSizeKb: number;
  onUpdateBusiness: (patch: Partial<BusinessProfile>) => void;
  onUpdateGoogleDrive: (patch: Partial<GoogleDriveSettings>) => void;
  onConnectDrive: () => Promise<void>;
  onDisconnectDrive: () => void;
  onBackupNow: () => Promise<void>;
  onRestoreFromDrive: () => Promise<void>;
  onExportJson: () => void;
  onImportJson: (file: File) => Promise<void>;
  onResetSampleData: () => void;
  onOpenUpgrade: (reason?: string) => void;
  onOpenInstall: () => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, message?: string) => void;
}

export function SettingsView({
  isPro,
  usedDocs,
  business,
  googleDrive,
  cloudStatus,
  cloudError,
  isDriveConnected,
  isOnline,
  backupSizeKb,
  onUpdateBusiness,
  onUpdateGoogleDrive,
  onConnectDrive,
  onDisconnectDrive,
  onBackupNow,
  onRestoreFromDrive,
  onExportJson,
  onImportJson,
  onResetSampleData,
  onOpenUpgrade,
  onOpenInstall,
  onNotify,
}: SettingsViewProps) {
  const logoInputRef = useRef<HTMLInputElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);
  const [isResizingLogo, setIsResizingLogo] = useState(false);
  const [driveActionLoading, setDriveActionLoading] = useState<
    null | 'connect' | 'backup' | 'restore'
  >(null);

  const envClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();
  const effectiveClientId = getEffectiveGoogleClientId(googleDrive.customClientId);

  const handleLogoUploadClick = () => {
    if (!isPro) {
      onOpenUpgrade(
        'Custom company logo upload on quotes and invoices is a TabTally Pro feature.'
      );
      return;
    }
    logoInputRef.current?.click();
  };

  const handleLogoFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsResizingLogo(true);
    try {
      const resized = await resizeLogoFile(file, 300);
      onUpdateBusiness({
        logoBase64: resized.base64,
        logoMeta: {
          width: resized.width,
          height: resized.height,
          sizeKb: resized.sizeKb,
        },
      });
      onNotify(
        'success',
        'Company logo saved',
        `Auto-resized to ${resized.width}×${resized.height}px (${resized.sizeKb} KB) for fast offline & cloud sync.`
      );
    } catch (err) {
      onNotify(
        'error',
        'Logo upload failed',
        err instanceof Error ? err.message : 'Unable to process image.'
      );
    } finally {
      setIsResizingLogo(false);
    }
  };

  const handleImportFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await onImportJson(file);
  };

  const handleDriveAction = async (
    action: 'connect' | 'backup' | 'restore',
    fn: () => Promise<void>
  ) => {
    if (!isPro) {
      onOpenUpgrade(
        'Google Drive Cloud Backup & Auto-Sync is a TabTally Pro feature.'
      );
      return;
    }
    setDriveActionLoading(action);
    try {
      await fn();
    } finally {
      setDriveActionLoading(null);
    }
  };

  const currencies: { symbol: CurrencySymbol; label: string }[] = [
    { symbol: '$', label: '$ USD / CAD' },
    { symbol: '£', label: '£ GBP' },
    { symbol: '€', label: '€ EUR' },
  ];

  return (
    <div className="space-y-6 pb-8">
      {/* Page Title */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Settings
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Business profile, custom tax rates, logo branding, and Google Drive cloud backup
          </p>
        </div>

        <button
          type="button"
          id="settings-install-app-btn"
          onClick={onOpenInstall}
          className="btn-secondary text-xs sm:text-sm"
        >
          <Smartphone className="h-4 w-4 text-blue-600" />
          Install App Guide
        </button>
      </div>

      {/* Plan & License Banner */}
      <section
        className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${
          isPro
            ? 'bg-gradient-to-r from-emerald-50 to-blue-50 border-emerald-200'
            : 'bg-white border-slate-200 shadow-soft'
        }`}
      >
        <div className="flex items-start gap-3.5">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
              isPro ? 'bg-emerald-600 text-white' : 'bg-amber-100 text-amber-700'
            }`}
          >
            <Crown className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-extrabold text-slate-900">
                {isPro ? 'TabTally Pro Active' : 'TabTally Free Plan'}
              </h2>
              {isPro ? (
                <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                  Unlocked
                </span>
              ) : (
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 font-mono">
                  {usedDocs}/{FREE_DOCUMENT_LIMIT} docs
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              {isPro
                ? 'Unlimited quotes & invoices, custom company logo, Google Drive Auto-Sync, and watermark-free PDFs.'
                : 'Free includes up to 3 documents (excluding samples). Upgrade for unlimited docs, custom logo, Google Drive Sync & clean PDFs.'}
            </p>
          </div>
        </div>

        {!isPro && (
          <button
            type="button"
            id="settings-upgrade-pro-btn"
            onClick={() => onOpenUpgrade()}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-sm hover:bg-amber-500 transition-colors"
          >
            <Crown className="h-4 w-4" />
            Upgrade or Enter Pro Key
          </button>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Left Column: Business Profile & Logo */}
        <div className="space-y-6">
          <section className="card-surface p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2.5">
              <Building2 className="h-5 w-5 text-blue-600" />
              <h2 className="text-base font-bold text-slate-900">
                Business Profile &amp; Branding
              </h2>
            </div>

            {/* Auto-Resized Logo Upload */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ImageIcon className="h-4 w-4 text-blue-600" />
                  <span className="text-sm font-bold text-slate-900">Company Logo</span>
                  {!isPro && <ProBadge />}
                </div>
                {business.logoBase64 && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateBusiness({ logoBase64: null, logoMeta: null })
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                )}
              </div>

              <input
                ref={logoInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleLogoFileSelected}
                className="hidden"
              />

              {business.logoBase64 ? (
                <div className="flex flex-wrap items-center gap-4 rounded-xl bg-white border border-slate-200 p-3">
                  <img
                    src={business.logoBase64}
                    alt="Company Logo Preview"
                    className="max-h-16 max-w-[160px] object-contain"
                  />
                  <div className="flex-1 min-w-[140px] space-y-1">
                    <p className="text-xs font-semibold text-emerald-700 flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Auto-resized &amp; ready for PDFs
                    </p>
                    {business.logoMeta && (
                      <p className="text-[11px] font-mono text-slate-500">
                        {business.logoMeta.width}&times;{business.logoMeta.height}px &bull;{' '}
                        {business.logoMeta.sizeKb} KB
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={handleLogoUploadClick}
                      className="text-xs font-semibold text-blue-700 hover:underline"
                    >
                      Replace logo
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  id="upload-logo-btn"
                  onClick={handleLogoUploadClick}
                  disabled={isResizingLogo}
                  className="w-full flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-white px-4 py-6 text-center transition-colors hover:border-blue-400 hover:bg-blue-50/30"
                >
                  {isResizingLogo ? (
                    <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
                  ) : !isPro ? (
                    <Lock className="h-6 w-6 text-amber-500" />
                  ) : (
                    <Upload className="h-6 w-6 text-blue-600" />
                  )}
                  <div>
                    <p className="text-sm font-semibold text-slate-800">
                      {isPro
                        ? 'Upload PNG or JPG Logo'
                        : 'Unlock Logo Upload with TabTally Pro'}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Auto-resized to max 300px wide so backups stay under 200KB
                    </p>
                  </div>
                </button>
              )}
            </div>

            {/* Profile Fields */}
            <div className="space-y-4">
              <div>
                <label htmlFor="biz-name" className="label-text">
                  Business Name
                </label>
                <input
                  id="biz-name"
                  type="text"
                  value={business.name}
                  onChange={(e) => onUpdateBusiness({ name: e.target.value })}
                  placeholder="Sparkle & Shine Cleaning Co."
                  className="input-field"
                />
              </div>

              <div>
                <label htmlFor="biz-address" className="label-text">
                  Business Address
                </label>
                <textarea
                  id="biz-address"
                  rows={2}
                  value={business.address}
                  onChange={(e) => onUpdateBusiness({ address: e.target.value })}
                  placeholder="Street, Suite, City, Postal/ZIP"
                  className="input-field resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="biz-phone" className="label-text">
                    Phone
                  </label>
                  <input
                    id="biz-phone"
                    type="tel"
                    value={business.phone}
                    onChange={(e) => onUpdateBusiness({ phone: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label htmlFor="biz-email" className="label-text">
                    Email
                  </label>
                  <input
                    id="biz-email"
                    type="email"
                    value={business.email}
                    onChange={(e) => onUpdateBusiness({ email: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="biz-tax-number" className="label-text">
                  Tax Registration Number (HST / VAT / GST #)
                </label>
                <input
                  id="biz-tax-number"
                  type="text"
                  value={business.taxNumber}
                  onChange={(e) => onUpdateBusiness({ taxNumber: e.target.value })}
                  placeholder="e.g. HST #84920-1142-RT0001 or VAT GB123456789"
                  className="input-field font-mono text-xs sm:text-sm"
                />
              </div>
            </div>

            {/* Currency & Custom Tax Settings */}
            <div className="border-t border-slate-200 pt-5 space-y-4">
              <div>
                <span className="label-text">Default Currency</span>
                <div className="grid grid-cols-3 gap-2">
                  {currencies.map((c) => (
                    <button
                      key={c.symbol}
                      type="button"
                      onClick={() => onUpdateBusiness({ currency: c.symbol })}
                      className={`rounded-xl border py-2.5 px-3 text-xs sm:text-sm font-bold transition-colors ${
                        business.currency === c.symbol
                          ? 'border-blue-600 bg-blue-50 text-blue-800'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="label-text">Quick Tax Presets</span>
                <div className="flex flex-wrap gap-1.5">
                  {TAX_PRESETS.map((preset) => {
                    const active =
                      business.taxLabel === preset.label &&
                      business.taxRate === preset.rate;
                    return (
                      <button
                        key={preset.display}
                        type="button"
                        onClick={() =>
                          onUpdateBusiness({
                            taxLabel: preset.label,
                            taxRate: preset.rate,
                          })
                        }
                        className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                          active
                            ? 'border-blue-600 bg-blue-600 text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {preset.display}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="biz-tax-label" className="label-text">
                    Custom Tax Label
                  </label>
                  <input
                    id="biz-tax-label"
                    type="text"
                    value={business.taxLabel}
                    onChange={(e) => onUpdateBusiness({ taxLabel: e.target.value })}
                    placeholder="HST / VAT / GST"
                    className="input-field"
                  />
                </div>
                <div>
                  <label htmlFor="biz-tax-rate" className="label-text">
                    Tax Percentage (%)
                  </label>
                  <input
                    id="biz-tax-rate"
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={business.taxRate}
                    onChange={(e) =>
                      onUpdateBusiness({
                        taxRate: Math.max(0, parseFloat(e.target.value) || 0),
                      })
                    }
                    className="input-field font-mono"
                  />
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Google Drive Cloud Backup & Offline Fallback */}
        <div className="space-y-6">
          {/* Google Drive Backup Card */}
          <section
            id="google-drive-backup-section"
            className="card-surface p-5 sm:p-6 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Cloud className="h-5 w-5 text-blue-600" />
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-slate-900">
                      Google Drive Backup
                    </h2>
                    {!isPro && <ProBadge />}
                  </div>
                  <p className="text-xs text-slate-500">
                    Zero-backend sync to your hidden Google Drive App Data folder
                  </p>
                </div>
              </div>

              <span
                className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                  !isOnline
                    ? 'bg-slate-100 text-slate-600'
                    : isDriveConnected
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {!isOnline
                  ? 'Offline'
                  : cloudStatus === 'syncing'
                  ? 'Syncing…'
                  : isDriveConnected
                  ? 'Connected'
                  : 'Not Connected'}
              </span>
            </div>

            {/* Backup Metadata Status Strip */}
            <div className="grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 border border-slate-200 p-3.5 text-xs">
              <div>
                <span className="block font-semibold uppercase tracking-wider text-[10px] text-slate-400">
                  Last Backed Up
                </span>
                <span
                  id="drive-last-backup-time"
                  className="mt-0.5 block font-semibold text-slate-800"
                >
                  {formatTimestamp(googleDrive.lastBackedUpAt)}
                </span>
              </div>
              <div>
                <span className="block font-semibold uppercase tracking-wider text-[10px] text-slate-400">
                  Backup Payload Size
                </span>
                <span className="mt-0.5 block font-mono font-semibold text-slate-800">
                  {backupSizeKb} KB{' '}
                  <span className="font-sans font-normal text-emerald-700">
                    (&lt; 200KB target)
                  </span>
                </span>
              </div>
            </div>

            {cloudError && (
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs text-amber-900">
                <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                <span>{cloudError}</span>
              </div>
            )}

            {/* Configurable Google Client ID */}
            <div className="space-y-1.5">
              <label htmlFor="google-client-id-input" className="label-text">
                Google OAuth Client ID{' '}
                {envClientId ? '(Overrides VITE_GOOGLE_CLIENT_ID)' : '(Optional for instant testing)'}
              </label>
              <input
                id="google-client-id-input"
                type="text"
                value={googleDrive.customClientId}
                onChange={(e) =>
                  onUpdateGoogleDrive({ customClientId: e.target.value })
                }
                placeholder={
                  envClientId
                    ? `Using env: ${envClientId.slice(0, 18)}…`
                    : 'Paste Web Client ID (e.g. 123456-abc.apps.googleusercontent.com)'
                }
                className="input-field font-mono text-xs"
              />
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Uses scope <code className="font-mono text-slate-700">drive.appdata</code>{' '}
                to sync <code className="font-mono text-slate-700">tabtally-quotes-backup.json</code>{' '}
                privately — TabTally cannot see any of your other Google Drive files.
              </p>
            </div>

            {/* Auto-Sync Toggle */}
            <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 cursor-pointer">
              <div>
                <span className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                  Auto-Backup on Save
                  {!isPro && <ProBadge compact />}
                </span>
                <span className="block text-xs text-slate-500">
                  Silently syncs to Google Drive whenever you save a quote or invoice
                </span>
              </div>
              <input
                type="checkbox"
                checked={googleDrive.autoSync}
                onChange={(e) => {
                  if (!isPro) {
                    onOpenUpgrade(
                      'Google Drive Auto-Sync is a TabTally Pro feature.'
                    );
                    return;
                  }
                  onUpdateGoogleDrive({ autoSync: e.target.checked });
                }}
                className="h-5 w-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
            </label>

            {/* Google Drive Action Buttons */}
            <div className="space-y-2.5">
              {!isDriveConnected ? (
                <button
                  type="button"
                  id="connect-google-drive-btn"
                  onClick={() => handleDriveAction('connect', onConnectDrive)}
                  disabled={driveActionLoading !== null}
                  className="w-full btn-primary py-3"
                >
                  {driveActionLoading === 'connect' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : !isPro ? (
                    <Lock className="h-4 w-4" />
                  ) : (
                    <Cloud className="h-4 w-4" />
                  )}
                  {isPro
                    ? 'Sign in & Connect Google Drive'
                    : 'Unlock Google Drive Backup (Pro)'}
                </button>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    id="drive-backup-now-btn"
                    onClick={() => handleDriveAction('backup', onBackupNow)}
                    disabled={driveActionLoading !== null || !isOnline}
                    className="btn-primary py-3"
                  >
                    {driveActionLoading === 'backup' ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CloudUpload className="h-4 w-4" />
                    )}
                    Back Up Now
                  </button>

                  <button
                    type="button"
                    id="drive-restore-btn"
                    onClick={() =>
                      handleDriveAction('restore', onRestoreFromDrive)
                    }
                    disabled={driveActionLoading !== null || !isOnline}
                    className="btn-secondary py-3"
                  >
                    {driveActionLoading === 'restore' ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CloudDownload className="h-4 w-4 text-blue-600" />
                    )}
                    Restore from Drive
                  </button>
                </div>
              )}

              {isDriveConnected && (
                <button
                  type="button"
                  onClick={onDisconnectDrive}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Disconnect Google Drive Session
                </button>
              )}

              {!effectiveClientId && (
                <p className="text-[11px] text-slate-500 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                  Tip: Set <code className="font-mono">VITE_GOOGLE_CLIENT_ID</code> in{' '}
                  <code className="font-mono">.env</code> or paste a Google OAuth 2.0 Web Client ID above to connect live Google Drive backup immediately.
                </p>
              )}
            </div>
          </section>

          {/* Offline File Backup & Sample Data */}
          <section className="card-surface p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <HardDrive className="h-5 w-5 text-blue-600" />
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Local File Backup &amp; Sample Data
                </h2>
                <p className="text-xs text-slate-500">
                  Offline fallback — transfer all data without a Google account
                </p>
              </div>
            </div>

            <input
              ref={importInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFileChange}
              className="hidden"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                id="export-backup-json-btn"
                onClick={onExportJson}
                className="btn-secondary py-2.5 text-xs sm:text-sm"
              >
                <Download className="h-4 w-4 text-blue-600" />
                Export Backup File (.json)
              </button>

              <button
                type="button"
                id="import-backup-json-btn"
                onClick={() => importInputRef.current?.click()}
                className="btn-secondary py-2.5 text-xs sm:text-sm"
              >
                <Upload className="h-4 w-4 text-blue-600" />
                Import Backup File
              </button>
            </div>

            <div className="border-t border-slate-200 pt-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-800">Sample Data</p>
                <p className="text-xs text-slate-500">
                  Restore the 1 sample quote &amp; 1 sample invoice (never counts against free limit)
                </p>
              </div>
              <button
                type="button"
                id="reset-sample-data-btn"
                onClick={onResetSampleData}
                className="btn-secondary py-2 px-3.5 text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Sample Data
              </button>
            </div>
          </section>

          {/* Default Notes Templates */}
          <section className="card-surface p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2">
              <RefreshCw className="h-4 w-4 text-blue-600" />
              <h2 className="text-sm font-bold text-slate-900">
                Default Document Notes
              </h2>
            </div>

            <div>
              <label htmlFor="default-quote-notes" className="label-text">
                Default Quote Notes
              </label>
              <textarea
                id="default-quote-notes"
                rows={2}
                value={business.defaultQuoteNotes}
                onChange={(e) =>
                  onUpdateBusiness({ defaultQuoteNotes: e.target.value })
                }
                className="input-field resize-y text-xs"
              />
            </div>

            <div>
              <label htmlFor="default-invoice-notes" className="label-text">
                Default Invoice Payment Terms
              </label>
              <textarea
                id="default-invoice-notes"
                rows={2}
                value={business.defaultInvoiceNotes}
                onChange={(e) =>
                  onUpdateBusiness({ defaultInvoiceNotes: e.target.value })
                }
                className="input-field resize-y text-xs"
              />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
