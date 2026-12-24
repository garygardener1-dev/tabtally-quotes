import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Globe,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  BusinessProfile,
  CurrencyCode,
  DocumentLanguage,
} from '../types';
import { CURRENCIES } from '../utils/calculations';
import { TaxModeExplainer } from './TaxModeExplainer';

type RegionId = 'US' | 'CA' | 'UK' | 'EU' | 'AU' | 'NZ' | 'OTHER';

interface RegionPreset {
  id: RegionId;
  name: string;
  flag: string;
  subtitle: string;
  currency: CurrencyCode;
  taxLabel: string;
  taxRate: number;
  taxInclusive: boolean;
  taxPlaceholder: string;
  defaultLanguage: DocumentLanguage;
}

const REGION_PRESETS: RegionPreset[] = [
  {
    id: 'US',
    name: 'United States',
    flag: '🇺🇸',
    subtitle: 'USD ($) • Sales Tax added on top',
    currency: 'USD',
    taxLabel: 'Sales Tax',
    taxRate: 8.25,
    taxInclusive: false,
    taxPlaceholder: 'e.g. EIN or State Sales Tax ID (Optional)',
    defaultLanguage: 'en',
  },
  {
    id: 'CA',
    name: 'Canada',
    flag: '🇨🇦',
    subtitle: 'CAD (CA$) • HST / GST added on top',
    currency: 'CAD',
    taxLabel: 'HST',
    taxRate: 13,
    taxInclusive: false,
    taxPlaceholder: 'e.g. HST/GST #84920-1142-RT0001',
    defaultLanguage: 'en',
  },
  {
    id: 'UK',
    name: 'United Kingdom',
    flag: '🇬🇧',
    subtitle: 'GBP (£) • VAT 20% • English / Cymraeg',
    currency: 'GBP',
    taxLabel: 'VAT',
    taxRate: 20,
    taxInclusive: false,
    taxPlaceholder: 'e.g. VAT Reg # GB123456789',
    defaultLanguage: 'en',
  },
  {
    id: 'EU',
    name: 'Europe (Eurozone)',
    flag: '🇪🇺',
    subtitle: 'EUR (€) • VAT',
    currency: 'EUR',
    taxLabel: 'VAT',
    taxRate: 20,
    taxInclusive: false,
    taxPlaceholder: 'e.g. EU VAT ID',
    defaultLanguage: 'en',
  },
  {
    id: 'AU',
    name: 'Australia',
    flag: '🇦🇺',
    subtitle: 'AUD (A$) • GST 10%',
    currency: 'AUD',
    taxLabel: 'GST',
    taxRate: 10,
    taxInclusive: true,
    taxPlaceholder: 'e.g. ABN 12 345 678 901',
    defaultLanguage: 'en',
  },
  {
    id: 'NZ',
    name: 'New Zealand',
    flag: '🇳🇿',
    subtitle: 'NZD (NZ$) • GST 15%',
    currency: 'NZD',
    taxLabel: 'GST',
    taxRate: 15,
    taxInclusive: true,
    taxPlaceholder: 'e.g. GST # 123-456-789',
    defaultLanguage: 'en',
  },
  {
    id: 'OTHER',
    name: 'Other / Custom',
    flag: '🌍',
    subtitle: 'Pick any currency & tax rate',
    currency: 'USD',
    taxLabel: 'Tax',
    taxRate: 0,
    taxInclusive: false,
    taxPlaceholder: 'Tax Registration # (Optional)',
    defaultLanguage: 'en',
  },
];

const CANADA_PROVINCE_TAXES = [
  { label: 'ON (HST 13%)', taxLabel: 'HST', rate: 13 },
  { label: 'BC/AB/MB/SK (GST 5%)', taxLabel: 'GST', rate: 5 },
  { label: 'NS/NB/NL/PE (HST 15%)', taxLabel: 'HST', rate: 15 },
  { label: 'QC (GST+QST 14.975%)', taxLabel: 'GST/QST', rate: 14.975 },
  { label: 'No Tax (0%)', taxLabel: 'Tax', rate: 0 },
];

export interface QuickSetupResult {
  name: string;
  phone: string;
  email: string;
  taxNumber: string;
  currency: CurrencyCode;
  taxLabel: string;
  taxRate: number;
  taxInclusive: boolean;
  defaultLanguage: DocumentLanguage;
}

interface QuickSetupModalProps {
  isOpen: boolean;
  business: BusinessProfile;
  isFirstRun: boolean;
  onComplete: (result: QuickSetupResult) => void;
  onSkip: () => void;
}

function guessRegionFromBusiness(business: BusinessProfile): RegionId {
  if (business.currency === 'USD') return 'US';
  if (business.currency === 'CAD') return 'CA';
  if (business.currency === 'GBP') return 'UK';
  if (business.currency === 'EUR') return 'EU';
  if (business.currency === 'AUD') return 'AU';
  if (business.currency === 'NZD') return 'NZ';
  return 'OTHER';
}

export function QuickSetupModal({
  isOpen,
  business,
  isFirstRun,
  onComplete,
  onSkip,
}: QuickSetupModalProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [region, setRegion] = useState<RegionId>(() =>
    guessRegionFromBusiness(business)
  );
  const [currency, setCurrency] = useState<CurrencyCode>(business.currency);
  const [taxLabel, setTaxLabel] = useState(business.taxLabel);
  const [taxRate, setTaxRate] = useState<number>(business.taxRate);
  const [taxInclusive, setTaxInclusive] = useState<boolean>(
    Boolean(business.taxInclusive)
  );
  const [defaultLanguage, setDefaultLanguage] = useState<DocumentLanguage>(
    business.docStyle?.defaultLanguage || 'en'
  );

  const [bizName, setBizName] = useState(
    business.name === 'Apex Field Services' && isFirstRun ? '' : business.name
  );
  const [bizPhone, setBizPhone] = useState(
    business.phone === '(416) 555-0194' && isFirstRun ? '' : business.phone
  );
  const [bizEmail, setBizEmail] = useState(
    business.email === 'hello@apexfieldservices.example' && isFirstRun
      ? ''
      : business.email
  );
  const [bizTaxNumber, setBizTaxNumber] = useState(
    business.taxNumber === 'HST #84920-1142-RT0001' && isFirstRun
      ? ''
      : business.taxNumber
  );

  useEffect(() => {
    if (!isOpen) return;
    setStep(1);
    const guessed = guessRegionFromBusiness(business);
    setRegion(guessed);
    setCurrency(business.currency);
    setTaxLabel(business.taxLabel);
    setTaxRate(business.taxRate);
    setTaxInclusive(Boolean(business.taxInclusive));
    setDefaultLanguage(business.docStyle?.defaultLanguage || 'en');
    setBizName(
      business.name === 'Apex Field Services' && isFirstRun ? '' : business.name
    );
    setBizPhone(
      business.phone === '(416) 555-0194' && isFirstRun ? '' : business.phone
    );
    setBizEmail(
      business.email === 'hello@apexfieldservices.example' && isFirstRun
        ? ''
        : business.email
    );
    setBizTaxNumber(
      business.taxNumber === 'HST #84920-1142-RT0001' && isFirstRun
        ? ''
        : business.taxNumber
    );
  }, [isOpen, business, isFirstRun]);

  if (!isOpen) return null;

  const activePreset =
    REGION_PRESETS.find((r) => r.id === region) || REGION_PRESETS[0];

  const handleSelectRegion = (preset: RegionPreset) => {
    setRegion(preset.id);
    setCurrency(preset.currency);
    setTaxLabel(preset.taxLabel);
    setTaxRate(preset.taxRate);
    setTaxInclusive(preset.taxInclusive);
    setDefaultLanguage(preset.defaultLanguage);
  };

  const handleFinish = () => {
    onComplete({
      name: bizName.trim() || business.name || 'My Business',
      phone: bizPhone.trim(),
      email: bizEmail.trim(),
      taxNumber: bizTaxNumber.trim(),
      currency,
      taxLabel: taxLabel.trim() || 'Tax',
      taxRate: Number.isFinite(taxRate) ? Math.max(0, taxRate) : 0,
      taxInclusive,
      defaultLanguage,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/65 backdrop-blur-sm p-0 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-setup-title"
    >
      <div className="relative w-full max-w-2xl rounded-t-3xl sm:rounded-3xl bg-white shadow-elevated overflow-hidden my-auto max-h-[94vh] flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#0f2342] via-blue-800 to-blue-700 px-6 py-5 text-white shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/15 shrink-0">
                <Sparkles className="h-5 w-5 text-blue-100" />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-blue-200">
                  Step {step} of 2 &bull; 30-Second Setup
                </p>
                <h2
                  id="quick-setup-title"
                  className="text-lg sm:text-xl font-extrabold tracking-tight"
                >
                  {step === 1
                    ? 'Where is your business located?'
                    : 'Your Business Details'}
                </h2>
              </div>
            </div>
            <button
              type="button"
              onClick={onSkip}
              aria-label="Close setup wizard"
              className="rounded-xl p-1.5 text-blue-100 hover:bg-white/15 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <p className="mt-2 text-xs text-blue-100 leading-relaxed">
            {step === 1
              ? 'Picking your country automatically sets the right currency and tax rules so you never accidentally undercharge or overcharge a customer.'
              : 'Shown at the top of your Quote, Estimate, and Invoice PDFs. You can edit or add your logo anytime in Settings.'}
          </p>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-5 overflow-y-auto flex-1">
          {step === 1 ? (
            <>
              {/* Country Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {REGION_PRESETS.map((preset) => {
                  const selected = region === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      id={`setup-region-${preset.id.toLowerCase()}`}
                      onClick={() => handleSelectRegion(preset)}
                      className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition-all ${
                        selected
                          ? 'border-blue-600 bg-blue-50/80 ring-2 ring-blue-600/15'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-2xl leading-none shrink-0">
                          {preset.flag}
                        </span>
                        <div className="min-w-0">
                          <p
                            className={`text-sm font-bold truncate ${
                              selected ? 'text-blue-950' : 'text-slate-900'
                            }`}
                          >
                            {preset.name}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {preset.subtitle}
                          </p>
                        </div>
                      </div>
                      {selected && (
                        <CheckCircle2 className="h-5 w-5 text-blue-600 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Quick Canada Province Pills */}
              {region === 'CA' && (
                <div className="rounded-2xl border border-blue-200/80 bg-blue-50/40 p-3.5 space-y-2">
                  <p className="text-xs font-bold text-blue-950">
                    Quick Pick Your Province Tax Rate:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {CANADA_PROVINCE_TAXES.map((p) => {
                      const active =
                        taxLabel === p.taxLabel && taxRate === p.rate;
                      return (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() => {
                            setTaxLabel(p.taxLabel);
                            setTaxRate(p.rate);
                          }}
                          className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                            active
                              ? 'border-blue-600 bg-blue-600 text-white'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {p.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Quick UK Language Option (English / Welsh) */}
              {region === 'UK' && (
                <div className="rounded-2xl border border-blue-200/80 bg-blue-50/40 p-3.5 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-blue-950">
                      Default PDF &amp; Email Language
                    </p>
                    <p className="text-[11px] text-slate-600">
                      You can also switch per customer anytime (10 languages built in).
                    </p>
                  </div>
                  <div className="inline-flex rounded-xl bg-white border border-slate-200 p-1">
                    <button
                      type="button"
                      onClick={() => setDefaultLanguage('en')}
                      className={`rounded-lg px-3 py-1 text-xs font-bold ${
                        defaultLanguage === 'en'
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      English
                    </button>
                    <button
                      type="button"
                      onClick={() => setDefaultLanguage('cy')}
                      className={`rounded-lg px-3 py-1 text-xs font-bold ${
                        defaultLanguage === 'cy'
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Cymraeg (Welsh)
                    </button>
                  </div>
                </div>
              )}

              {/* Editable Currency, Tax Label & Rate */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="setup-currency" className="label-text">
                    Currency
                  </label>
                  <select
                    id="setup-currency"
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                    className="input-field font-semibold text-xs sm:text-sm"
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.code} ({c.symbol.trim()})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="setup-tax-label" className="label-text">
                    Tax Name
                  </label>
                  <input
                    id="setup-tax-label"
                    type="text"
                    value={taxLabel}
                    onChange={(e) => setTaxLabel(e.target.value)}
                    placeholder="Sales Tax / HST / VAT"
                    className="input-field text-xs sm:text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="setup-tax-rate" className="label-text">
                    Tax Rate (%)
                  </label>
                  <input
                    id="setup-tax-rate"
                    type="number"
                    min="0"
                    max="100"
                    step="0.001"
                    value={taxRate}
                    onChange={(e) =>
                      setTaxRate(Math.max(0, parseFloat(e.target.value) || 0))
                    }
                    className="input-field font-mono text-xs sm:text-sm"
                  />
                </div>
              </div>

              {/* Tax Mode Choice + Live Math Example */}
              <div className="space-y-1.5">
                <span className="label-text flex items-center gap-1.5">
                  <Globe className="h-3.5 w-3.5 text-blue-600" />
                  How should TabTally calculate {taxLabel || 'Tax'}?
                </span>
                <TaxModeExplainer
                  currency={currency}
                  taxLabel={taxLabel}
                  taxRate={taxRate}
                  taxInclusive={taxInclusive}
                  onChange={setTaxInclusive}
                  compact
                />
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-blue-900 bg-blue-50 border border-blue-200 rounded-xl px-3.5 py-2.5">
                <ShieldCheck className="h-4 w-4 text-blue-600 shrink-0" />
                <span>
                  Configured for{' '}
                  <strong>
                    {activePreset.flag} {activePreset.name}
                  </strong>{' '}
                  &bull; {currency} &bull;{' '}
                  {taxRate > 0
                    ? `${taxLabel} ${taxRate}% (${
                        taxInclusive ? 'Included in prices' : 'Added on top'
                      })`
                    : 'No Tax (0%)'}
                </span>
              </div>

              <div>
                <label htmlFor="setup-biz-name" className="label-text">
                  <span className="inline-flex items-center gap-1.5">
                    <Building2 className="h-3.5 w-3.5 text-blue-600" />
                    Your Business Name
                  </span>
                </label>
                <input
                  id="setup-biz-name"
                  type="text"
                  value={bizName}
                  onChange={(e) => setBizName(e.target.value)}
                  placeholder="e.g. Smith Plumbing & Heating"
                  className="input-field"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="setup-biz-phone" className="label-text">
                    Business Phone (Optional)
                  </label>
                  <input
                    id="setup-biz-phone"
                    type="tel"
                    value={bizPhone}
                    onChange={(e) => setBizPhone(e.target.value)}
                    placeholder="(555) 123-4567"
                    className="input-field"
                  />
                </div>
                <div>
                  <label htmlFor="setup-biz-email" className="label-text">
                    Business Email (Optional)
                  </label>
                  <input
                    id="setup-biz-email"
                    type="email"
                    value={bizEmail}
                    onChange={(e) => setBizEmail(e.target.value)}
                    placeholder="hello@yourbusiness.com"
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="setup-biz-tax-num" className="label-text">
                  Tax Registration # (Optional)
                </label>
                <input
                  id="setup-biz-tax-num"
                  type="text"
                  value={bizTaxNumber}
                  onChange={(e) => setBizTaxNumber(e.target.value)}
                  placeholder={activePreset.taxPlaceholder}
                  className="input-field font-mono text-xs sm:text-sm"
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-slate-200 px-5 sm:px-6 py-4 bg-slate-50/80 flex items-center justify-between gap-3 shrink-0">
          {step === 1 ? (
            <>
              <button
                type="button"
                onClick={onSkip}
                className="text-xs sm:text-sm font-semibold text-slate-500 hover:text-slate-800"
              >
                Skip for now
              </button>
              <button
                type="button"
                id="setup-next-step-btn"
                onClick={() => setStep(2)}
                className="btn-primary px-5 py-2.5"
              >
                Next: Business Info
                <ArrowRight className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="btn-secondary px-4 py-2.5"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </button>
              <button
                type="button"
                id="setup-finish-btn"
                onClick={handleFinish}
                className="btn-emerald px-6 py-2.5"
              >
                <CheckCircle2 className="h-4 w-4" />
                Finish Setup
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
