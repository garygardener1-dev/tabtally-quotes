import { useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
  Building2,
  CheckCircle2,
  Cloud,
  CloudDownload,
  CloudUpload,
  CreditCard,
  Crown,
  Download,
  ExternalLink,
  FileText,
  HardDrive,
  Image as ImageIcon,
  Loader2,
  Lock,
  LogOut,
  Palette,
  PenTool,
  Plus,
  QrCode,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tag,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  BusinessProfile,
  CloudStatus,
  CurrencyCode,
  GoogleDriveSettings,
  SavedTermSnippet,
  ServicePreset,
} from '../types';
import {
  DEFAULT_DOCUMENT_STYLE,
  DEFAULT_TERMS_SNIPPETS,
  GENERAL_SERVICE_PRESETS,
  MONTHLY_PRICE_USD,
  TAX_PRESETS,
} from '../data/sampleData';
import type { AccessState } from '../utils/access';
import { resizeLogoFile } from '../utils/imageResize';
import {
  CURRENCIES,
  formatMoney,
  formatTimestamp,
  generateId,
} from '../utils/calculations';
import { isValidPaymentUrl, normalizePaymentUrl } from '../utils/paymentLinks';
import { getEffectiveGoogleClientId } from '../services/googleDrive';
import { ProBadge } from './StatusBadge';
import { DocumentDesignCard } from './DocumentDesignCard';
import { TaxModeExplainer } from './TaxModeExplainer';
import { NumericInput } from './NumericInput';
import { OwnerSignatureModal } from './OwnerSignatureModal';

export type SettingsSectionTab = 'business' | 'templates' | 'payments' | 'sync';

interface SettingsViewProps {
  isPro: boolean;
  access: AccessState;
  playPriceLabel?: string | null;
  business: BusinessProfile;
  serviceCatalog: ServicePreset[];
  googleDrive: GoogleDriveSettings;
  cloudStatus: CloudStatus;
  cloudError: string | null;
  isDriveConnected: boolean;
  isDriveLinked: boolean;
  isOnline: boolean;
  backupSizeKb: number;
  activeSection?: SettingsSectionTab;
  onChangeSection?: (section: SettingsSectionTab) => void;
  onUpdateBusiness: (patch: Partial<BusinessProfile>) => void;
  onUpdateServiceCatalog: (catalog: ServicePreset[]) => void;
  onUpdateGoogleDrive: (patch: Partial<GoogleDriveSettings>) => void;
  onConnectDrive: () => Promise<void>;
  onSwitchDriveAccount: () => Promise<void>;
  onDisconnectDrive: () => void;
  onBackupNow: () => Promise<void>;
  onRestoreFromDrive: () => Promise<void>;
  onExportJson: () => void;
  onImportJson: (file: File) => Promise<void>;
  onResetSampleData: () => void;
  onEraseAllLocalData: () => void;
  onOpenUpgrade: (reason?: string) => void;
  onOpenInstall: () => void;
  onOpenUserGuide: () => void;
  onOpenQuickSetup: () => void;
  onOpenDisclaimer: () => void;
  onOpenPrivacyPolicy: () => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, message?: string) => void;
}

export function SettingsView({
  isPro,
  access,
  playPriceLabel,
  business,
  serviceCatalog,
  googleDrive,
  cloudStatus,
  cloudError,
  isDriveConnected,
  isDriveLinked,
  isOnline,
  backupSizeKb,
  activeSection,
  onChangeSection,
  onUpdateBusiness,
  onUpdateServiceCatalog,
  onUpdateGoogleDrive,
  onConnectDrive,
  onSwitchDriveAccount,
  onDisconnectDrive,
  onBackupNow,
  onRestoreFromDrive,
  onExportJson,
  onImportJson,
  onResetSampleData,
  onEraseAllLocalData,
  onOpenUpgrade,
  onOpenInstall,
  onOpenUserGuide,
  onOpenQuickSetup,
  onOpenDisclaimer,
  onOpenPrivacyPolicy,
  onNotify,
}: SettingsViewProps) {
  const [internalSection, setInternalSection] =
    useState<SettingsSectionTab>('business');
  const currentSection = activeSection ?? internalSection;
  const setCurrentSection = (tab: SettingsSectionTab) => {
    setInternalSection(tab);
    onChangeSection?.(tab);
  };
  const logoInputRef = useRef<HTMLInputElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);
  const [isResizingLogo, setIsResizingLogo] = useState(false);
  const [ownerSigModalOpen, setOwnerSigModalOpen] = useState(false);
  const [driveActionLoading, setDriveActionLoading] = useState<
    null | 'connect' | 'backup' | 'restore'
  >(null);

  // New Service Catalog Item Draft
  const [newSvcLabel, setNewSvcLabel] = useState('');
  const [newSvcDesc, setNewSvcDesc] = useState('');
  const [newSvcQty, setNewSvcQty] = useState('1');
  const [newSvcPrice, setNewSvcPrice] = useState('');
  const [newSvcTaxable, setNewSvcTaxable] = useState(true);

  // New Terms & Conditions Snippet Draft
  const [newTermTitle, setNewTermTitle] = useState('');
  const [newTermText, setNewTermText] = useState('');

  const savedTerms: SavedTermSnippet[] = Array.isArray(business.savedTerms)
    ? business.savedTerms
    : DEFAULT_TERMS_SNIPPETS;

  const envClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();
  const effectiveClientId = getEffectiveGoogleClientId(googleDrive.customClientId);
  const paymentUrlValid = isValidPaymentUrl(business.paymentLinkUrl || '');
  const normalizedPaymentUrl = normalizePaymentUrl(business.paymentLinkUrl || '');

  const handleAddTermSnippet = () => {
    const text = newTermText.trim();
    if (!text) {
      onNotify('error', 'Enter clause wording', 'Type the term or condition you want to reuse.');
      return;
    }
    const title =
      newTermTitle.trim() ||
      (text.length > 24 ? `${text.slice(0, 22).trim()}…` : text);
    const nextSnippet: SavedTermSnippet = {
      id: generateId('term'),
      title,
      text,
    };
    onUpdateBusiness({ savedTerms: [...savedTerms, nextSnippet] });
    setNewTermTitle('');
    setNewTermText('');
    onNotify('success', 'Saved Terms Clause', `"${title}" is now ready for 1-tap insertion.`);
  };

  const handleDeleteTermSnippet = (id: string) => {
    onUpdateBusiness({ savedTerms: savedTerms.filter((t) => t.id !== id) });
  };

  const handleResetTermsSnippets = () => {
    onUpdateBusiness({
      savedTerms: DEFAULT_TERMS_SNIPPETS.map((t) => ({ ...t })),
    });
    onNotify('info', 'Default Terms & Conditions restored');
  };

  const handleAddServicePreset = () => {
    const label = newSvcLabel.trim();
    const desc = newSvcDesc.trim() || label;
    if (!label) {
      onNotify('error', 'Enter a service name', 'Give your saved item a short label.');
      return;
    }
    const qty = Math.max(0.25, parseFloat(newSvcQty) || 1);
    const price = Math.max(0, parseFloat(newSvcPrice) || 0);
    const nextItem: ServicePreset = {
      id: generateId('svc'),
      label,
      description: desc,
      defaultQty: qty,
      defaultPrice: price,
      unitLabel: 'job',
      taxable: newSvcTaxable,
    };
    onUpdateServiceCatalog([...serviceCatalog, nextItem]);
    setNewSvcLabel('');
    setNewSvcDesc('');
    setNewSvcQty('1');
    setNewSvcPrice('');
    setNewSvcTaxable(true);
    onNotify('success', 'Saved to Price List', `"${label}" is now ready for 1-tap quoting.`);
  };

  const handleDeleteServicePreset = (id: string) => {
    onUpdateServiceCatalog(serviceCatalog.filter((s) => s.id !== id));
  };

  const handleResetServiceCatalog = () => {
    onUpdateServiceCatalog(GENERAL_SERVICE_PRESETS.map((p) => ({ ...p })));
    onNotify('info', 'Default presets restored');
  };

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
    setDriveActionLoading(action);
    try {
      await fn();
    } finally {
      setDriveActionLoading(null);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Page Title */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Settings
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Business profile, default currency &amp; taxes, logo branding, and Google Drive cloud backup
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            id="settings-quick-setup-btn"
            onClick={onOpenQuickSetup}
            className="btn-secondary text-xs sm:text-sm py-2 px-3.5 border-blue-200 text-blue-800 bg-blue-50/70 hover:bg-blue-100"
          >
            <Sparkles className="h-4 w-4 text-blue-600" />
            Quick Setup Wizard
          </button>

          <button
            type="button"
            id="settings-user-guide-btn"
            onClick={onOpenUserGuide}
            className="btn-primary text-xs sm:text-sm py-2 px-3.5"
          >
            <BookOpen className="h-4 w-4" />
            User Guide
          </button>

          <button
            type="button"
            id="settings-install-app-btn"
            onClick={onOpenInstall}
            className="btn-secondary text-xs sm:text-sm py-2 px-3.5"
          >
            <Smartphone className="h-4 w-4 text-blue-600" />
            Install App Guide
          </button>
        </div>
      </div>

      {/* 4 Focused Settings Section Tabs */}
      <div
        role="tablist"
        aria-label="Settings sections"
        className="grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-2xl bg-slate-200/75 p-1.5"
      >
        {(
          [
            { id: 'business', label: 'Business & Tax', icon: Building2 },
            { id: 'templates', label: 'Design & Lists', icon: Palette },
            { id: 'payments', label: 'Payments', icon: CreditCard },
            { id: 'sync', label: 'Sync & Data', icon: Cloud },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = currentSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              id={`settings-tab-${tab.id}`}
              onClick={() => setCurrentSection(tab.id)}
              className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs sm:text-sm font-bold transition-all ${
                active
                  ? 'bg-white text-blue-700 shadow-sm ring-1 ring-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
              }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-blue-600' : 'text-slate-400'}`} />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {currentSection === 'business' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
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
                      Auto-resized to max 300px wide so backups stay lightweight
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
                  placeholder="Apex Field Services"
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
                <label htmlFor="biz-currency-select" className="label-text">
                  Default Currency (override anytime per quote/estimate/invoice)
                </label>
                <select
                  id="biz-currency-select"
                  value={business.currency}
                  onChange={(e) =>
                    onUpdateBusiness({ currency: e.target.value as CurrencyCode })
                  }
                  className="input-field font-semibold"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} ({c.symbol.trim()}) — {c.name}
                    </option>
                  ))}
                </select>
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
                  <NumericInput
                    id="biz-tax-rate"
                    value={business.taxRate}
                    onChange={(val) => onUpdateBusiness({ taxRate: val })}
                    min={0}
                    max={100}
                    placeholder="0"
                    className="input-field font-mono"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <span className="label-text">
                  How Should Tax Be Calculated?
                </span>
                <TaxModeExplainer
                  currency={business.currency}
                  taxLabel={business.taxLabel}
                  taxRate={business.taxRate}
                  taxInclusive={Boolean(business.taxInclusive)}
                  onChange={(next) => onUpdateBusiness({ taxInclusive: next })}
                />
              </div>
            </div>
          </section>

          </div>
          <div className="space-y-6">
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

          {/* Built-in User Guide */}
          <section className="card-surface p-5 sm:p-6 space-y-3 bg-gradient-to-br from-blue-50/60 via-white to-white border-blue-200/80">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  User Guide &amp; How-To
                </h2>
                <p className="text-xs text-slate-500">
                  Step-by-step instructions for every feature (works offline)
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Learn how to set up your Price List, attach job-site photos, collect on-site customer signatures, add payment links &amp; QR codes, customize your PDF design, export CSV for tax time, and sync between your phone and computer.
            </p>
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {[
                'Quick Start',
                'Quotes & Estimates',
                'Job Photos',
                'Signatures',
                'Payment QR',
                'Design Studio',
                '2-Way Sync',
                'Tax CSV',
              ].map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-blue-50 border border-blue-200/80 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700"
                >
                  {tag}
                </span>
              ))}
            </div>
            <button
              type="button"
              id="settings-open-user-guide-card-btn"
              onClick={onOpenUserGuide}
              className="btn-primary py-2.5 px-4 text-xs sm:text-sm w-full sm:w-auto"
            >
              <BookOpen className="h-4 w-4" />
              Open User Guide (11 Topics)
            </button>
          </section>

          </div>
        </div>
      )}

      {currentSection === 'templates' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <div className="space-y-6">
          <DocumentDesignCard
            business={business}
            onUpdateStyle={(patch) =>
              onUpdateBusiness({
                docStyle: {
                  ...DEFAULT_DOCUMENT_STYLE,
                  ...(business.docStyle || {}),
                  ...patch,
                },
              })
            }
            onResetStyle={() => {
              onUpdateBusiness({ docStyle: { ...DEFAULT_DOCUMENT_STYLE } });
              onNotify('info', 'Document style reset to TabTally defaults');
            }}
          />

          {/* Saved Business Owner Signature */}
          <section
            id="owner-signature-section"
            className="card-surface p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <PenTool className="h-5 w-5 text-blue-600 shrink-0" />
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    My Business Signature
                  </h2>
                  <p className="text-xs text-slate-500">
                    Sign once to automatically stamp your signature onto PDF &amp; PNG quotes and invoices
                  </p>
                </div>
              </div>
              {business.ownerSignature && (
                <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 shrink-0">
                  Saved
                </span>
              )}
            </div>

            {business.ownerSignature ? (
              <div className="space-y-3">
                <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="rounded-xl border border-slate-200 bg-white px-3 py-2">
                    <img
                      src={business.ownerSignature.dataUrl}
                      alt="Saved business owner signature"
                      className="h-12 w-auto max-w-[200px] object-contain"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {business.ownerSignature.signerName}
                    </p>
                    {business.ownerSignature.title && (
                      <p className="text-xs text-slate-500 truncate">
                        {business.ownerSignature.title}
                      </p>
                    )}
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Updated {formatTimestamp(business.ownerSignature.updatedAt)}
                    </p>
                  </div>
                </div>

                <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 cursor-pointer">
                  <div>
                    <span className="text-xs sm:text-sm font-semibold text-slate-900 block">
                      Include on Quotes, Estimates &amp; Invoices
                    </span>
                    <span className="text-[11px] text-slate-500 block">
                      Appears in the Authorized Signature section on exported PDFs &amp; PNGs
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={business.includeOwnerSignatureOnPdf !== false}
                    onChange={(e) =>
                      onUpdateBusiness({
                        includeOwnerSignatureOnPdf: e.target.checked,
                      })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 shrink-0"
                  />
                </label>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    id="redraw-owner-signature-btn"
                    onClick={() => setOwnerSigModalOpen(true)}
                    className="btn-secondary py-2 px-3.5 text-xs"
                  >
                    <PenTool className="h-3.5 w-3.5 text-blue-600" />
                    Redraw Signature
                  </button>
                  <button
                    type="button"
                    id="remove-owner-signature-btn"
                    onClick={() => {
                      onUpdateBusiness({ ownerSignature: null });
                      onNotify('info', 'Business signature removed');
                    }}
                    className="btn-secondary py-2 px-3.5 text-xs text-rose-600 hover:bg-rose-50 hover:border-rose-200"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-600 max-w-sm leading-relaxed">
                  Add a personal touch to your documents. Your signature is stored privately on your device (and synced via Google Drive if connected).
                </p>
                <button
                  type="button"
                  id="draw-owner-signature-btn"
                  onClick={() => setOwnerSigModalOpen(true)}
                  className="btn-primary py-2.5 px-4 text-xs"
                >
                  <PenTool className="h-3.5 w-3.5" />
                  Draw &amp; Save My Signature
                </button>
              </div>
            )}
          </section>

          </div>
          <div className="space-y-6">
          {/* Saved Services & Price List */}
          <section
            id="service-catalog-section"
            className="card-surface p-5 sm:p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Tag className="h-5 w-5 text-blue-600 shrink-0" />
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Saved Services &amp; Price List ({serviceCatalog.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Your 1-tap quick-add buttons inside Quotes, Estimates &amp; Invoices
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleResetServiceCatalog}
                className="text-xs font-semibold text-slate-500 hover:text-blue-700 hover:underline"
              >
                Reset Defaults
              </button>
            </div>

            {/* Existing Items */}
            <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-slate-50/50 overflow-hidden">
              {serviceCatalog.length === 0 ? (
                <p className="p-4 text-xs text-slate-500 text-center">
                  No saved items yet. Add your first service below.
                </p>
              ) : (
                serviceCatalog.map((svc) => (
                  <div
                    key={svc.id}
                    className="flex items-center justify-between gap-3 px-4 py-3 bg-white"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-900 truncate">
                          {svc.label}
                        </span>
                        {!svc.taxable && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                            Tax-exempt
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 truncate">
                        {svc.description} &bull; Qty {svc.defaultQty}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-sm font-bold text-blue-700">
                        {formatMoney(svc.defaultPrice, business.currency)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteServicePreset(svc.id)}
                        aria-label={`Remove ${svc.label}`}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Add New Service Form */}
            <div className="rounded-2xl border border-blue-200/80 bg-blue-50/40 p-4 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-blue-900">
                Add New Service or Material
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="new-svc-label" className="label-text text-[11px]">
                    Short Button Name *
                  </label>
                  <input
                    id="new-svc-label"
                    type="text"
                    value={newSvcLabel}
                    onChange={(e) => setNewSvcLabel(e.target.value)}
                    placeholder="e.g. Furnace Tune-Up"
                    className="input-field py-2 text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="new-svc-price" className="label-text text-[11px]">
                    Unit Price ({business.currency})
                  </label>
                  <input
                    id="new-svc-price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={newSvcPrice}
                    onChange={(e) => setNewSvcPrice(e.target.value)}
                    placeholder="149.00"
                    className="input-field py-2 text-xs font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="new-svc-desc" className="label-text text-[11px]">
                    Full Line-Item Description (Optional)
                  </label>
                  <input
                    id="new-svc-desc"
                    type="text"
                    value={newSvcDesc}
                    onChange={(e) => setNewSvcDesc(e.target.value)}
                    placeholder="e.g. Complete Annual Furnace Inspection, Filter & Safety Check"
                    className="input-field py-2 text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="new-svc-qty" className="label-text text-[11px]">
                    Default Qty / Hrs
                  </label>
                  <input
                    id="new-svc-qty"
                    type="number"
                    min="0.25"
                    step="0.25"
                    value={newSvcQty}
                    onChange={(e) => setNewSvcQty(e.target.value)}
                    className="input-field py-2 text-xs font-mono"
                  />
                </div>
                <div className="flex items-end justify-between gap-2 pb-1">
                  <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={newSvcTaxable}
                      onChange={(e) => setNewSvcTaxable(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    Taxable
                  </label>
                  <button
                    type="button"
                    id="add-service-catalog-btn"
                    onClick={handleAddServicePreset}
                    className="btn-primary py-2 px-3.5 text-xs"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Item
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Reusable Terms & Conditions Snippets */}
          <section
            id="terms-snippets-section"
            className="card-surface p-5 sm:p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <FileText className="h-5 w-5 text-blue-600 shrink-0" />
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Reusable Terms &amp; Conditions ({savedTerms.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    1-tap clauses you can toggle onto any Quote, Estimate, or Invoice
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleResetTermsSnippets}
                className="text-xs font-semibold text-slate-500 hover:text-blue-700 hover:underline"
              >
                Reset Defaults
              </button>
            </div>

            <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-slate-50/50 overflow-hidden">
              {savedTerms.length === 0 ? (
                <p className="p-4 text-xs text-slate-500 text-center">
                  No saved clauses yet. Add your favorite warranty, deposit, or payment terms below.
                </p>
              ) : (
                savedTerms.map((term) => (
                  <div
                    key={term.id}
                    className="flex items-start justify-between gap-3 px-4 py-3 bg-white/80"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900">
                        {term.title}
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                        {term.text}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteTermSnippet(term.id)}
                      aria-label={`Delete ${term.title}`}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 shrink-0"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <p className="text-xs font-bold text-slate-800">
                Add New Reusable Clause
              </p>
              <div className="space-y-2.5">
                <div>
                  <label htmlFor="new-term-title" className="label-text text-[11px]">
                    Short Button Label
                  </label>
                  <input
                    id="new-term-title"
                    type="text"
                    value={newTermTitle}
                    onChange={(e) => setNewTermTitle(e.target.value)}
                    placeholder="e.g. 50% Deposit or Late Fee Policy"
                    className="input-field py-2 text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="new-term-text" className="label-text text-[11px]">
                    Full Clause Wording
                  </label>
                  <textarea
                    id="new-term-text"
                    rows={2}
                    value={newTermText}
                    onChange={(e) => setNewTermText(e.target.value)}
                    placeholder="e.g. A 2% monthly late fee applies to balances overdue by more than 30 days."
                    className="input-field py-2 text-xs resize-y"
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    id="add-term-snippet-btn"
                    onClick={handleAddTermSnippet}
                    className="btn-primary py-2 px-3.5 text-xs"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Clause
                  </button>
                </div>
              </div>
            </div>
          </section>

          </div>
        </div>
      )}

      {currentSection === 'payments' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <div className="space-y-6">
          {/* Invoice Payment Methods */}
          <section
            id="payment-methods-section"
            className="card-surface p-5 sm:p-6 space-y-5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <CreditCard className="h-5 w-5 text-blue-600 shrink-0" />
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Invoice Payment Methods
                  </h2>
                  <p className="text-xs text-slate-500">
                    Add your own payment link, QR code &amp; e-Transfer details to unpaid invoices
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label htmlFor="biz-payment-link" className="label-text mb-0">
                    Online Payment Link (Stripe, Square, PayPal.me, Wise)
                  </label>
                  {normalizedPaymentUrl && (
                    <a
                      href={normalizedPaymentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:underline"
                    >
                      Test Link
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
                <input
                  id="biz-payment-link"
                  type="url"
                  value={business.paymentLinkUrl || ''}
                  onChange={(e) =>
                    onUpdateBusiness({ paymentLinkUrl: e.target.value })
                  }
                  placeholder="https://buy.stripe.com/... or https://paypal.me/YourBusiness"
                  className={`input-field font-mono text-xs ${
                    !paymentUrlValid ? 'border-rose-400 focus:border-rose-500' : ''
                  }`}
                />
                {!paymentUrlValid ? (
                  <p className="mt-1 text-[11px] font-medium text-rose-600">
                    Please enter a valid https:// web link (e.g. https://paypal.me/YourBusiness or https://square.link/...).
                  </p>
                ) : (
                  <p className="mt-1 text-[11px] text-slate-500 leading-relaxed">
                    Included as a clickable link in emails &amp; PDF invoices. You can also set a custom one-off link on any individual invoice.
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="biz-payment-label" className="label-text">
                  Payment Button Label
                </label>
                <input
                  id="biz-payment-label"
                  type="text"
                  value={business.paymentLinkLabel ?? 'Pay Online'}
                  onChange={(e) =>
                    onUpdateBusiness({ paymentLinkLabel: e.target.value })
                  }
                  placeholder="Pay Online"
                  className="input-field"
                />
              </div>

              <div className="space-y-2.5">
                <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 cursor-pointer">
                  <div className="flex items-start gap-2.5">
                    <QrCode className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-xs sm:text-sm font-semibold text-slate-900 block">
                        Include Scannable QR Code on Invoice PDFs
                      </span>
                      <span className="text-[11px] text-slate-500 block">
                        Lets desktop customers scan with their phone camera to open your payment link
                      </span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={business.showPaymentQrOnPdf !== false}
                    onChange={(e) =>
                      onUpdateBusiness({ showPaymentQrOnPdf: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 shrink-0"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 cursor-pointer">
                  <div>
                    <span className="text-xs sm:text-sm font-semibold text-slate-900 block">
                      Auto-fill Exact Amount for PayPal.me Links
                    </span>
                    <span className="text-[11px] text-slate-500 block">
                      Automatically formats <code className="font-mono">paypal.me/YourName</code> as{' '}
                      <code className="font-mono">paypal.me/YourName/245.00CAD</code>. Always test before sending.
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={business.autoAppendPaypalAmount !== false}
                    onChange={(e) =>
                      onUpdateBusiness({ autoAppendPaypalAmount: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 shrink-0"
                  />
                </label>
              </div>

              <div className="border-t border-slate-200 pt-4 space-y-4">
                <div>
                  <label htmlFor="biz-etransfer-email" className="label-text">
                    Interac e-Transfer / Direct Payment Email (Optional)
                  </label>
                  <input
                    id="biz-etransfer-email"
                    type="email"
                    value={business.eTransferEmail || ''}
                    onChange={(e) =>
                      onUpdateBusiness({ eTransferEmail: e.target.value })
                    }
                    placeholder="payments@yourbusiness.com"
                    className="input-field"
                  />
                </div>

                <div>
                  <label htmlFor="biz-payment-instructions" className="label-text">
                    Additional Payment / Bank Transfer Instructions (Optional)
                  </label>
                  <textarea
                    id="biz-payment-instructions"
                    rows={2}
                    value={business.paymentInstructions || ''}
                    onChange={(e) =>
                      onUpdateBusiness({ paymentInstructions: e.target.value })
                    }
                    placeholder="e.g. Auto-deposit enabled. Please include your invoice # in the memo."
                    className="input-field resize-y text-xs"
                  />
                </div>
              </div>

              {/* Payment & Billing Disclaimer Notice */}
              <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 text-[11.5px] text-amber-950 space-y-1.5">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    <strong>Payment &amp; Billing Disclaimer:</strong> TabTally does not process or verify payments. All payment links and transfer details are handled by your third-party provider. Always double-check line items, taxes, currency, totals, and payment links before sending an invoice.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenDisclaimer}
                  className="ml-6 text-xs font-bold text-amber-900 underline hover:text-amber-700"
                >
                  Read Full Billing &amp; Liability Disclaimer
                </button>
              </div>
            </div>
          </section>

          </div>
          <div className="space-y-6">
          {/* Legal & Billing Disclaimer */}
          <section className="card-surface p-5 sm:p-6 space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-blue-600" />
              <h2 className="text-sm font-bold text-slate-900">
                Billing, Payment &amp; Liability Disclaimer
              </h2>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              TabTally Quote &amp; Invoice is an estimating and invoicing aid only. It does not process payments or verify third-party checkout links. Always review all line items, tax rates, currencies, totals, and payment links before sending documents to clients.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                id="settings-open-disclaimer-btn"
                onClick={onOpenDisclaimer}
                className="btn-secondary py-2 px-3.5 text-xs"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-blue-600" />
                View Full Disclaimer &amp; Terms
              </button>
              <button
                type="button"
                id="settings-open-privacy-btn"
                onClick={onOpenPrivacyPolicy}
                className="btn-secondary py-2 px-3.5 text-xs"
              >
                <Lock className="h-3.5 w-3.5 text-blue-600" />
                Privacy Policy
              </button>
            </div>
          </section>

          </div>
        </div>
      )}

      {currentSection === 'sync' && (
        <div className="space-y-6">
      {/* Plan & License Banner */}
      <section
        className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${
          access.isSubscribed
            ? 'bg-gradient-to-r from-emerald-50 to-blue-50 border-emerald-200'
            : access.isTrialActive
            ? 'bg-gradient-to-r from-blue-50 to-white border-blue-200 shadow-soft'
            : 'bg-amber-50/70 border-amber-200 shadow-soft'
        }`}
      >
        <div className="flex items-start gap-3.5">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
              access.isSubscribed
                ? 'bg-emerald-600 text-white'
                : access.isTrialActive
                ? 'bg-blue-600 text-white'
                : 'bg-amber-100 text-amber-700'
            }`}
          >
            <Crown className="h-6 w-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-extrabold text-slate-900">
                {access.isSubscribed
                  ? 'TabTally Pro Active'
                  : access.isTrialActive
                  ? '30-Day Free Trial Active'
                  : '30-Day Free Trial Ended'}
              </h2>
              {access.isSubscribed ? (
                <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                  {access.subscriptionSource === 'google_play'
                    ? 'Google Play Pro'
                    : 'Unlocked'}
                </span>
              ) : access.isTrialActive ? (
                <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-bold text-blue-800 font-mono">
                  {access.trialDaysRemaining} day{access.trialDaysRemaining === 1 ? '' : 's'} left
                </span>
              ) : (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900">
                  Read-Only Mode
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              {access.isSubscribed
                ? 'Unlimited quotes, estimates & invoices, custom logo, owner signature, Google Drive Sync, and Desktop Web access included.'
                : access.isTrialActive
                ? `All Pro features are unlocked for ${access.trialDaysRemaining} more day${
                    access.trialDaysRemaining === 1 ? '' : 's'
                  }. Continue after your trial for just ${playPriceLabel || MONTHLY_PRICE_USD}/month.`
                : `Your existing quotes & invoices stay readable and exportable forever. Subscribe for ${
                    playPriceLabel || MONTHLY_PRICE_USD
                  }/month to create new documents.`}
            </p>
          </div>
        </div>

        <button
          type="button"
          id="settings-upgrade-pro-btn"
          onClick={() => onOpenUpgrade()}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold shadow-sm transition-colors ${
            access.isSubscribed
              ? 'bg-white border border-slate-200 text-slate-800 hover:bg-slate-50'
              : 'bg-amber-400 text-slate-950 hover:bg-amber-500'
          }`}
        >
          <Crown className="h-4 w-4" />
          {access.isSubscribed
            ? 'Manage Plan'
            : `Subscribe — ${playPriceLabel || MONTHLY_PRICE_USD}/mo`}
        </button>
      </section>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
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
                    2-way smart sync to your personal Google Drive — quotes from phone &amp; desktop merge automatically without overwriting
                  </p>
                </div>
              </div>

              <span
                className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                  !isOnline
                    ? 'bg-slate-100 text-slate-600'
                    : cloudStatus === 'syncing'
                    ? 'bg-blue-50 text-blue-700 border border-blue-200'
                    : isDriveConnected
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : isDriveLinked
                    ? 'bg-blue-50 text-blue-700 border border-blue-200'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {!isOnline
                  ? 'Offline'
                  : cloudStatus === 'syncing'
                  ? 'Syncing…'
                  : isDriveConnected
                  ? 'Connected'
                  : isDriveLinked
                  ? 'Linked • Tap to Sync'
                  : 'Not Connected'}
              </span>
            </div>

            {/* Backup Metadata Status Strip */}
            <div className="grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 border border-slate-200 p-3.5 text-xs">
              <div>
                <span className="block font-semibold uppercase tracking-wider text-[10px] text-slate-400">
                  Last Synced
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
                  {googleDrive.accountEmail ? 'Linked Account' : 'Backup Payload Size'}
                </span>
                {googleDrive.accountEmail ? (
                  <span
                    className="mt-0.5 block font-semibold text-slate-800 truncate"
                    title={googleDrive.accountEmail}
                  >
                    {googleDrive.accountEmail}
                  </span>
                ) : (
                  <span className="mt-0.5 block font-mono font-semibold text-slate-800">
                    {backupSizeKb} KB{' '}
                    <span className="font-sans font-normal text-emerald-700">
                      (&lt; 200KB target)
                    </span>
                  </span>
                )}
              </div>
            </div>

            {isDriveLinked && !isDriveConnected && isOnline && (
              <div className="rounded-xl border border-blue-200 bg-blue-50/80 px-3.5 py-2.5 text-xs text-blue-900 leading-relaxed">
                <strong>Still linked!</strong> For security, web browsers pause Google Drive tokens after 1 hour. Tap <strong>Refresh &amp; Sync Now</strong> (or the blue cloud icon at the top) to sync in 1 tap. The Android app refreshes automatically in the background.
              </div>
            )}

            {cloudError && (
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs text-amber-900">
                <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                <span>{cloudError}</span>
              </div>
            )}

            {/* Privacy Note + Collapsible Advanced Client ID Override */}
            <div className="space-y-2">
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Uses private app-only storage (<code className="font-mono text-slate-700">drive.appdata</code>) to sync{' '}
                <code className="font-mono text-slate-700">tabtally-quotes-backup.json</code> ({backupSizeKb} KB) — TabTally cannot see any of your other Google Drive files.
              </p>

              <details className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs">
                <summary className="cursor-pointer font-semibold text-slate-600 select-none">
                  Advanced: Custom Google OAuth Client ID (Optional)
                </summary>
                <div className="mt-2.5 space-y-1.5">
                  <label htmlFor="google-client-id-input" className="label-text text-[11px]">
                    Override Built-In Client ID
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
                        ? `Env Client ID active (${envClientId.slice(0, 14)}…)`
                        : `Built-in TabTally Client ID active (${effectiveClientId.slice(0, 14)}…)`
                    }
                    className="input-field font-mono text-xs bg-white"
                  />
                </div>
              </details>
            </div>

            {/* Auto-Sync Toggle */}
            <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 cursor-pointer">
              <div>
                <span className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                  Auto 2-Way Sync on Save
                  {!isPro && <ProBadge compact />}
                </span>
                <span className="block text-xs text-slate-500">
                  Safely merges changes with Google Drive whenever you save a quote or invoice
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
              {!isDriveConnected && !isDriveLinked ? (
                <button
                  type="button"
                  id="connect-google-drive-btn"
                  onClick={() => handleDriveAction('connect', onConnectDrive)}
                  disabled={driveActionLoading !== null}
                  className="w-full btn-primary py-3"
                >
                  {driveActionLoading === 'connect' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Cloud className="h-4 w-4" />
                  )}
                  Sign in &amp; Sync Google Drive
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
                    {isDriveConnected ? 'Sync Now (2-Way)' : 'Refresh & Sync Now'}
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
                    Replace From Drive
                  </button>
                </div>
              )}

              {(isDriveConnected || isDriveLinked) && (
                <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 pt-0.5">
                  <button
                    type="button"
                    onClick={() => handleDriveAction('connect', onSwitchDriveAccount)}
                    disabled={driveActionLoading !== null || !isOnline}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50 transition-colors"
                  >
                    Switch Google Account
                  </button>
                  <button
                    type="button"
                    onClick={onDisconnectDrive}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Disconnect Google Drive
                  </button>
                </div>
              )}

              {!effectiveClientId && (
                <p className="text-[11px] text-slate-500 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                  Tip: Set <code className="font-mono">VITE_GOOGLE_CLIENT_ID</code> in{' '}
                  <code className="font-mono">.env</code> or paste a Google OAuth 2.0 Web Client ID above to connect live Google Drive backup immediately.
                </p>
              )}
            </div>
          </section>

            </div>
            <div className="space-y-6">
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
                  Restore the 1 sample quote &amp; 1 sample invoice to explore anytime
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

            <div className="border-t border-slate-200 pt-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-800">
                  Privacy &amp; Data Deletion
                </p>
                <p className="text-xs text-slate-500">
                  Permanently remove all local quotes, invoices, clients, logos, and photos from this device
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  id="sync-open-privacy-btn"
                  onClick={onOpenPrivacyPolicy}
                  className="btn-secondary py-2 px-3 text-xs"
                >
                  <Lock className="h-3.5 w-3.5 text-blue-600" />
                  Privacy Policy
                </button>
                <button
                  type="button"
                  id="erase-all-local-data-btn"
                  onClick={onEraseAllLocalData}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Erase All Local Data
                </button>
              </div>
            </div>
          </section>

            </div>
          </div>
        </div>
      )}

      <OwnerSignatureModal
        isOpen={ownerSigModalOpen}
        defaultSignerName={business.ownerSignature?.signerName || business.name || ''}
        defaultTitle={business.ownerSignature?.title || 'Owner'}
        onClose={() => setOwnerSigModalOpen(false)}
        onSave={(sig) => {
          onUpdateBusiness({
            ownerSignature: sig,
            includeOwnerSignatureOnPdf: true,
          });
          onNotify(
            'success',
            'Business Signature Saved',
            'Your signature will now appear on exported PDF & PNG quotes and invoices.'
          );
        }}
      />
    </div>
  );
}
