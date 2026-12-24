import { useMemo, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  ChevronRight,
  Circle,
  Crown,
  Download,
  FileText,
  Loader2,
  Mail,
  MapPin,
  Plus,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type { CurrencyCode, Quote, QuoteDocType, QuoteStatus } from '../types';
import { MONTHLY_PRICE_USD, TRIAL_DURATION_DAYS } from '../data/sampleData';
import {
  calculateTotals,
  formatDisplayDate,
  formatMoney,
} from '../utils/calculations';
import { DocTypeBadge, QuoteStatusBadge, SampleBadge } from './StatusBadge';

export interface OnboardingChecklistState {
  businessConfigured: boolean;
  brandingConfigured: boolean;
  firstDocCreated: boolean;
  onOpenQuickSetup: () => void;
  onOpenDesignSettings: () => void;
}

interface QuotesListViewProps {
  quotes: Quote[];
  currency: CurrencyCode;
  isPro: boolean;
  isTrialActive?: boolean;
  trialDaysRemaining?: number;
  onboarding?: OnboardingChecklistState;
  onCreateNew: (docType: QuoteDocType) => void;
  onOpenQuote: (quote: Quote) => void;
  onDownloadPdf: (quote: Quote) => Promise<void>;
  onOpenEmail: (quote: Quote) => void;
  onOpenUpgrade: (reason?: string) => void;
}

const CHECKLIST_DISMISSED_KEY = 'tabtally_checklist_dismissed_v1';

export function QuotesListView({
  quotes,
  currency,
  isPro,
  isTrialActive = false,
  trialDaysRemaining = 0,
  onboarding,
  onCreateNew,
  onOpenQuote,
  onDownloadPdf,
  onOpenEmail,
  onOpenUpgrade,
}: QuotesListViewProps) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'All' | QuoteDocType>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | QuoteStatus>('All');
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [checklistDismissed, setChecklistDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(CHECKLIST_DISMISSED_KEY) === '1';
    } catch {
      return false;
    }
  });

  const handleDismissChecklist = () => {
    setChecklistDismissed(true);
    try {
      localStorage.setItem(CHECKLIST_DISMISSED_KEY, '1');
    } catch {
      // ignore storage failure
    }
  };

  const completedStepsCount = onboarding
    ? [
        onboarding.businessConfigured,
        onboarding.brandingConfigured,
        onboarding.firstDocCreated,
      ].filter(Boolean).length
    : 3;

  const showChecklist =
    Boolean(onboarding) && !checklistDismissed && completedStepsCount < 3;

  const stats = useMemo(() => {
    let activeTotal = 0;
    let approvedCount = 0;
    let convertedCount = 0;
    const currenciesUsed = new Set<CurrencyCode>();

    for (const q of quotes) {
      const t = calculateTotals(q.items, q.taxRate, {
        discountType: q.discountType,
        discountValue: q.discountValue,
        taxInclusive: q.taxInclusive,
      }).total;
      if (q.status !== 'Converted') {
        activeTotal += t;
        currenciesUsed.add(q.currency);
      }
      if (q.status === 'Approved') approvedCount += 1;
      if (q.status === 'Converted') convertedCount += 1;
    }

    return {
      activeTotal,
      approvedCount,
      convertedCount,
      hasMultipleCurrencies: currenciesUsed.size > 1,
    };
  }, [quotes]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return quotes.filter((q) => {
      if (typeFilter !== 'All' && (q.docType || 'Quote') !== typeFilter) return false;
      if (statusFilter !== 'All' && q.status !== statusFilter) return false;
      if (!term) return true;
      return (
        q.number.toLowerCase().includes(term) ||
        q.clientName.toLowerCase().includes(term) ||
        q.serviceAddress.toLowerCase().includes(term)
      );
    });
  }, [quotes, search, typeFilter, statusFilter]);

  const handleQuickPdf = async (e: React.MouseEvent, quote: Quote) => {
    e.stopPropagation();
    setDownloadingId(quote.id);
    try {
      await onDownloadPdf(quote);
    } finally {
      setDownloadingId(null);
    }
  };

  const filters: ('All' | QuoteStatus)[] = [
    'All',
    'Draft',
    'Sent',
    'Approved',
    'Converted',
  ];

  return (
    <div className="space-y-6">
      {/* Page Title & Primary CTAs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Quotes &amp; Estimates
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Create itemized quotes &amp; estimates with site photos, email clients, and convert approved items to invoices
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            id="new-estimate-btn"
            onClick={() => onCreateNew('Estimate')}
            className="btn-secondary px-4 py-3 text-sm border-indigo-200 text-indigo-700 bg-indigo-50/70 hover:bg-indigo-100"
          >
            <Plus className="h-4 w-4" />
            New Estimate
          </button>
          <button
            type="button"
            id="new-quote-btn"
            onClick={() => onCreateNew('Quote')}
            className="btn-primary px-5 py-3 text-sm shadow-sm"
          >
            <Plus className="h-4 w-4" />
            New Quote
          </button>
        </div>
      </div>

      {/* Dismissible Getting Started Checklist */}
      {showChecklist && onboarding && (
        <section
          id="getting-started-checklist"
          className="rounded-2xl border border-blue-200 bg-gradient-to-r from-blue-50/90 via-white to-white p-4 sm:p-5 space-y-3"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">
                  Quick Start ({completedStepsCount}/3 done)
                </h2>
                <p className="text-xs text-slate-500">
                  Three quick steps to get your first branded quote ready
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDismissChecklist}
              aria-label="Dismiss quick start checklist"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={onboarding.onOpenQuickSetup}
              className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                onboarding.businessConfigured
                  ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                  : 'border-slate-200 bg-white text-slate-800 hover:border-blue-300 hover:bg-blue-50/40'
              }`}
            >
              {onboarding.businessConfigured ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              ) : (
                <Circle className="h-4 w-4 text-slate-300 shrink-0" />
              )}
              <div className="min-w-0">
                <p className="text-xs font-bold truncate">
                  1. Business &amp; Tax
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  {onboarding.businessConfigured ? 'Configured' : '30-sec setup wizard'}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={onboarding.onOpenDesignSettings}
              className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                onboarding.brandingConfigured
                  ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                  : 'border-slate-200 bg-white text-slate-800 hover:border-blue-300 hover:bg-blue-50/40'
              }`}
            >
              {onboarding.brandingConfigured ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              ) : (
                <Circle className="h-4 w-4 text-slate-300 shrink-0" />
              )}
              <div className="min-w-0">
                <p className="text-xs font-bold truncate">
                  2. Logo &amp; Style
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  {onboarding.brandingConfigured ? 'Customized' : 'Pick color & layout'}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onCreateNew('Quote')}
              className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                onboarding.firstDocCreated
                  ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                  : 'border-blue-200 bg-blue-50/60 text-blue-950 hover:bg-blue-100/70'
              }`}
            >
              {onboarding.firstDocCreated ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              ) : (
                <Circle className="h-4 w-4 text-blue-400 shrink-0" />
              )}
              <div className="min-w-0">
                <p className="text-xs font-bold truncate">
                  3. First Quote
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  {onboarding.firstDocCreated ? 'Created!' : 'Tap to create now'}
                </p>
              </div>
            </button>
          </div>
        </section>
      )}

      {/* 30-Day Free Trial / Subscription Status Banner */}
      {!isPro && (
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${
            isTrialActive
              ? 'border-blue-200/80 bg-blue-50/70'
              : 'border-amber-200 bg-amber-50/90'
          }`}
        >
          <div className="flex items-center gap-3">
            {isTrialActive && (
              <div className="h-2.5 w-20 overflow-hidden rounded-full bg-blue-200/80 shrink-0">
                <div
                  className="h-full rounded-full bg-blue-600 transition-all"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.max(5, (trialDaysRemaining / TRIAL_DURATION_DAYS) * 100)
                    )}%`,
                  }}
                />
              </div>
            )}
            <p
              className={`text-xs sm:text-sm font-semibold ${
                isTrialActive ? 'text-blue-950' : 'text-amber-950'
              }`}
            >
              {isTrialActive ? (
                <>
                  Free Trial:{' '}
                  <span className="font-mono">
                    {trialDaysRemaining} day{trialDaysRemaining === 1 ? '' : 's'}
                  </span>{' '}
                  left{' '}
                  <span className="font-normal text-blue-800">
                    (all features unlocked • {MONTHLY_PRICE_USD}/mo after)
                  </span>
                </>
              ) : (
                <>
                  Your 30-day free trial has ended{' '}
                  <span className="font-normal text-amber-900">
                    — existing quotes &amp; invoices stay viewable &amp; exportable
                  </span>
                </>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenUpgrade()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-500 transition-colors"
          >
            <Crown className="h-3.5 w-3.5" />
            {isTrialActive ? `Subscribe (${MONTHLY_PRICE_USD}/mo)` : `Subscribe — ${MONTHLY_PRICE_USD}/mo`}
          </button>
        </div>
      )}

      {/* Compact KPI Row */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="card-surface p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Open Pipeline
          </p>
          <p className="mt-1 font-mono text-lg sm:text-2xl font-extrabold text-slate-900">
            {formatMoney(stats.activeTotal, currency)}
          </p>
          {stats.hasMultipleCurrencies && (
            <p className="text-[10px] text-slate-400 mt-0.5">Mixed currencies</p>
          )}
        </div>
        <div className="card-surface p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Approved
          </p>
          <p className="mt-1 font-mono text-lg sm:text-2xl font-extrabold text-blue-700">
            {stats.approvedCount}
          </p>
        </div>
        <div className="card-surface p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Converted
          </p>
          <p className="mt-1 font-mono text-lg sm:text-2xl font-extrabold text-emerald-700">
            {stats.convertedCount}
          </p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search #, client, or job location..."
              className="input-field pl-10"
            />
          </div>

          {/* Type Filter: All / Quotes / Estimates */}
          <div className="inline-flex self-start rounded-xl bg-slate-200/75 p-1">
            {(['All', 'Quote', 'Estimate'] as const).map((t) => (
              <button
                key={t}
                type="button"
                id={`filter-type-${t.toLowerCase()}`}
                onClick={() => setTypeFilter(t)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                  typeFilter === t
                    ? 'bg-white text-blue-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t === 'All' ? 'All Types' : `${t}s`}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:pb-0">
          {filters.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setStatusFilter(f)}
              className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                statusFilter === f
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Quotes & Estimates Grid */}
      {filtered.length === 0 ? (
        <div className="card-surface p-10 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <FileText className="h-6 w-6" />
          </div>
          <p className="text-base font-bold text-slate-900">
            No quotes or estimates found
          </p>
          <p className="text-sm text-slate-500">
            Create your first quote or estimate in seconds with line items, taxes, and job-site photos.
          </p>
          <div className="flex items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => onCreateNew('Estimate')}
              className="btn-secondary"
            >
              <Plus className="h-4 w-4" />
              New Estimate
            </button>
            <button
              type="button"
              onClick={() => onCreateNew('Quote')}
              className="btn-primary"
            >
              <Plus className="h-4 w-4" />
              New Quote
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((quote) => {
            const totals = calculateTotals(quote.items, quote.taxRate, {
              discountType: quote.discountType,
              discountValue: quote.discountValue,
              taxInclusive: quote.taxInclusive,
            });
            const photoCount = Array.isArray(quote.photos) ? quote.photos.length : 0;

            return (
              <div
                key={quote.id}
                role="button"
                tabIndex={0}
                onClick={() => onOpenQuote(quote)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onOpenQuote(quote);
                  }
                }}
                className="card-surface p-5 cursor-pointer transition-all hover:border-blue-300 hover:shadow-card group flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-sm font-bold text-blue-700">
                        #{quote.number}
                      </span>
                      <DocTypeBadge docType={quote.docType || 'Quote'} />
                      <QuoteStatusBadge status={quote.status} />
                      {quote.customerSignature && (
                        <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                          Signed
                        </span>
                      )}
                      {quote.isSample && <SampleBadge />}
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-mono text-lg font-extrabold text-slate-900">
                        {formatMoney(totals.total, quote.currency)}
                      </span>
                      <span className="block font-mono text-[10px] font-bold text-slate-400">
                        {quote.currency}
                      </span>
                    </div>
                  </div>

                  <div>
                    <h2 className="text-base font-bold text-slate-900 group-hover:text-blue-700 transition-colors">
                      {quote.clientName}
                    </h2>
                    {quote.serviceAddress && (
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500 truncate">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span className="truncate">{quote.serviceAddress}</span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span>
                      {quote.items.length} item{quote.items.length === 1 ? '' : 's'} &bull;{' '}
                      Valid {formatDisplayDate(quote.validUntil)}
                    </span>
                    {photoCount > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-1.5 py-0.5 text-[11px] font-semibold text-blue-700">
                        <Camera className="h-3 w-3" />
                        {photoCount}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenEmail(quote);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:border-blue-200 hover:text-blue-800 transition-colors"
                      title="Send by Email"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Email</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleQuickPdf(e, quote)}
                      disabled={downloadingId === quote.id}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:border-blue-200 hover:text-blue-800 transition-colors"
                      title="Download PDF"
                    >
                      {downloadingId === quote.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Download className="h-3.5 w-3.5" />
                      )}
                      PDF
                    </button>
                    <ChevronRight className="h-4 w-4 text-blue-700 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
