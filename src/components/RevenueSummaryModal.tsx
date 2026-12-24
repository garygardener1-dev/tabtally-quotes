import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  FileDown,
  Loader2,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { CurrencyCode, Invoice } from '../types';
import {
  calculateTotals,
  formatMoney,
  getEffectiveInvoiceStatus,
  roundCurrency,
} from '../utils/calculations';
import { exportInvoicesCsv } from '../services/csvExport';

type SummaryPeriod =
  | 'this_month'
  | 'last_month'
  | 'this_quarter'
  | 'this_year'
  | 'last_year'
  | 'all_time';

interface PeriodOption {
  id: SummaryPeriod;
  label: string;
}

const PERIOD_OPTIONS: PeriodOption[] = [
  { id: 'this_month', label: 'This Month' },
  { id: 'last_month', label: 'Last Month' },
  { id: 'this_quarter', label: 'This Quarter' },
  { id: 'this_year', label: 'This Year' },
  { id: 'last_year', label: 'Last Year' },
  { id: 'all_time', label: 'All Time' },
];

interface RevenueSummaryModalProps {
  isOpen: boolean;
  invoices: Invoice[];
  defaultCurrency: CurrencyCode;
  onClose: () => void;
  onOpenDisclaimer: () => void;
  onExported?: (filename: string, count: number) => void;
}

interface CurrencyBucket {
  currency: CurrencyCode;
  invoiceCount: number;
  paidCount: number;
  unpaidCount: number;
  overdueCount: number;
  collectedTotal: number;
  unpaidBalance: number;
  invoicedNetBeforeTax: number;
  invoicedGrossTotal: number;
  taxOnPaidInvoices: number;
  taxInvoicedTotal: number;
  taxByLabel: Record<string, { paidTax: number; billedTax: number }>;
  monthly: Record<string, { collected: number; billed: number; paidTax: number; count: number }>;
}

function getPeriodRange(period: SummaryPeriod): { start: string | null; end: string | null; label: string } {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth(); // 0-indexed

  const pad = (n: number) => String(n).padStart(2, '0');
  const toIso = (dt: Date) =>
    `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;

  if (period === 'this_month') {
    const start = new Date(y, m, 1);
    const end = new Date(y, m + 1, 0);
    return {
      start: toIso(start),
      end: toIso(end),
      label: start.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
    };
  }
  if (period === 'last_month') {
    const start = new Date(y, m - 1, 1);
    const end = new Date(y, m, 0);
    return {
      start: toIso(start),
      end: toIso(end),
      label: start.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
    };
  }
  if (period === 'this_quarter') {
    const qStartMonth = Math.floor(m / 3) * 3;
    const qNum = Math.floor(m / 3) + 1;
    const start = new Date(y, qStartMonth, 1);
    const end = new Date(y, qStartMonth + 3, 0);
    return {
      start: toIso(start),
      end: toIso(end),
      label: `Q${qNum} ${y}`,
    };
  }
  if (period === 'this_year') {
    return {
      start: `${y}-01-01`,
      end: `${y}-12-31`,
      label: `${y} Year-to-Date`,
    };
  }
  if (period === 'last_year') {
    return {
      start: `${y - 1}-01-01`,
      end: `${y - 1}-12-31`,
      label: `${y - 1}`,
    };
  }
  return { start: null, end: null, label: 'All Time' };
}

function formatMonthKey(ym: string): string {
  const [yr, mo] = ym.split('-').map(Number);
  if (!yr || !mo) return ym;
  return new Date(yr, mo - 1, 1).toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
  });
}

export function RevenueSummaryModal({
  isOpen,
  invoices,
  defaultCurrency,
  onClose,
  onOpenDisclaimer,
  onExported,
}: RevenueSummaryModalProps) {
  const [period, setPeriod] = useState<SummaryPeriod>('this_year');
  const [isExporting, setIsExporting] = useState(false);

  const periodRange = useMemo(() => getPeriodRange(period), [period]);

  const { realInvoices, sampleCount } = useMemo(() => {
    let samples = 0;
    const nonSample: Invoice[] = [];
    for (const inv of invoices) {
      if (inv.isSample) {
        samples += 1;
      } else {
        nonSample.push(inv);
      }
    }
    return { realInvoices: nonSample, sampleCount: samples };
  }, [invoices]);

  const filteredInvoices = useMemo(() => {
    if (!periodRange.start || !periodRange.end) return realInvoices;
    return realInvoices.filter((inv) => {
      const status = getEffectiveInvoiceStatus(inv);
      const refDate = (
        status === 'Paid' && inv.paidAt ? inv.paidAt.slice(0, 10) : inv.issueDate || ''
      ).slice(0, 10);
      if (!refDate) return false;
      return refDate >= periodRange.start! && refDate <= periodRange.end!;
    });
  }, [realInvoices, periodRange]);

  const buckets = useMemo<CurrencyBucket[]>(() => {
    const map = new Map<CurrencyCode, CurrencyBucket>();

    for (const inv of filteredInvoices) {
      const curr = inv.currency || defaultCurrency;
      let bucket = map.get(curr);
      if (!bucket) {
        bucket = {
          currency: curr,
          invoiceCount: 0,
          paidCount: 0,
          unpaidCount: 0,
          overdueCount: 0,
          collectedTotal: 0,
          unpaidBalance: 0,
          invoicedNetBeforeTax: 0,
          invoicedGrossTotal: 0,
          taxOnPaidInvoices: 0,
          taxInvoicedTotal: 0,
          taxByLabel: {},
          monthly: {},
        };
        map.set(curr, bucket);
      }

      const status = getEffectiveInvoiceStatus(inv);
      const totals = calculateTotals(inv.items, inv.taxRate, {
        discountType: inv.discountType,
        discountValue: inv.discountValue,
        amountPaid: status === 'Paid' ? undefined : inv.amountPaid,
        taxInclusive: inv.taxInclusive,
      });

      const netBeforeTax = roundCurrency(totals.total - totals.taxAmount);
      const taxKey = (inv.taxLabel || 'Tax').trim() || 'Tax';
      const refDate = (
        status === 'Paid' && inv.paidAt ? inv.paidAt.slice(0, 10) : inv.issueDate || ''
      ).slice(0, 7);

      bucket.invoiceCount += 1;
      bucket.invoicedNetBeforeTax = roundCurrency(
        bucket.invoicedNetBeforeTax + netBeforeTax
      );
      bucket.invoicedGrossTotal = roundCurrency(
        bucket.invoicedGrossTotal + totals.total
      );
      bucket.taxInvoicedTotal = roundCurrency(
        bucket.taxInvoicedTotal + totals.taxAmount
      );

      if (totals.taxAmount > 0) {
        if (!bucket.taxByLabel[taxKey]) {
          bucket.taxByLabel[taxKey] = { paidTax: 0, billedTax: 0 };
        }
        bucket.taxByLabel[taxKey].billedTax = roundCurrency(
          bucket.taxByLabel[taxKey].billedTax + totals.taxAmount
        );
      }

      let collectedForInv = 0;
      let paidTaxForInv = 0;

      if (status === 'Paid') {
        bucket.paidCount += 1;
        collectedForInv = totals.total;
        paidTaxForInv = totals.taxAmount;
        bucket.collectedTotal = roundCurrency(bucket.collectedTotal + totals.total);
        bucket.taxOnPaidInvoices = roundCurrency(
          bucket.taxOnPaidInvoices + totals.taxAmount
        );
        if (totals.taxAmount > 0 && bucket.taxByLabel[taxKey]) {
          bucket.taxByLabel[taxKey].paidTax = roundCurrency(
            bucket.taxByLabel[taxKey].paidTax + totals.taxAmount
          );
        }
      } else {
        bucket.unpaidCount += 1;
        if (status === 'Overdue') bucket.overdueCount += 1;
        bucket.unpaidBalance = roundCurrency(bucket.unpaidBalance + totals.balanceDue);
        if (totals.amountPaid > 0) {
          collectedForInv = totals.amountPaid;
          bucket.collectedTotal = roundCurrency(
            bucket.collectedTotal + totals.amountPaid
          );
        }
      }

      if (refDate) {
        if (!bucket.monthly[refDate]) {
          bucket.monthly[refDate] = { collected: 0, billed: 0, paidTax: 0, count: 0 };
        }
        bucket.monthly[refDate].count += 1;
        bucket.monthly[refDate].collected = roundCurrency(
          bucket.monthly[refDate].collected + collectedForInv
        );
        bucket.monthly[refDate].billed = roundCurrency(
          bucket.monthly[refDate].billed + totals.total
        );
        bucket.monthly[refDate].paidTax = roundCurrency(
          bucket.monthly[refDate].paidTax + paidTaxForInv
        );
      }
    }

    // Order default currency first
    return Array.from(map.values()).sort((a, b) => {
      if (a.currency === defaultCurrency) return -1;
      if (b.currency === defaultCurrency) return 1;
      return a.currency.localeCompare(b.currency);
    });
  }, [filteredInvoices, defaultCurrency]);

  if (!isOpen) return null;

  const handleExportPeriodCsv = async () => {
    if (filteredInvoices.length === 0) return;
    setIsExporting(true);
    try {
      const filename = await exportInvoicesCsv(filteredInvoices, {
        periodLabel: periodRange.label,
        filenameSlug: period,
        includeDisclaimerRow: true,
      });
      onExported?.(filename, filteredInvoices.length);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/65 backdrop-blur-sm p-0 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="revenue-summary-title"
    >
      <div className="relative w-full max-w-2xl rounded-t-3xl sm:rounded-3xl bg-white shadow-elevated overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 sm:px-6 py-4 bg-slate-50/90 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shrink-0">
              <BarChart3 className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="revenue-summary-title"
                className="text-base font-extrabold text-slate-900"
              >
                Income &amp; Tax Summary (Estimate)
              </h2>
              <p className="text-xs text-slate-500">
                {periodRange.label} &bull; {filteredInvoices.length} invoice
                {filteredInvoices.length === 1 ? '' : 's'}
                {sampleCount > 0 ? ' (samples excluded)' : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close summary report"
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Period Filter Strip */}
        <div className="border-b border-slate-200 bg-white px-5 sm:px-6 py-3 shrink-0">
          <div className="flex flex-wrap gap-1.5">
            {PERIOD_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                id={`summary-period-${opt.id}`}
                onClick={() => setPeriod(opt.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                  period === opt.id
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 sm:p-6 space-y-5 overflow-y-auto flex-1">
          {/* Estimate-Only Liability Disclaimer Banner */}
          <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-3.5 text-xs text-amber-950 space-y-1.5">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                <strong>Estimate Only — Not Tax or Accounting Advice:</strong> Totals reflect only invoices recorded in TabTally (excluding sample invoices). Expenses, refunds, and outside payments are not included. Always verify figures with your bank statements and a qualified accountant before filing taxes.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenDisclaimer}
              className="ml-6 inline-flex items-center gap-1 text-[11px] font-bold text-amber-900 underline hover:text-amber-700"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Read Full Billing &amp; Liability Disclaimer
            </button>
          </div>

          {buckets.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center space-y-1.5">
              <p className="text-sm font-bold text-slate-800">
                No invoices recorded for {periodRange.label}
              </p>
              <p className="text-xs text-slate-500">
                Try choosing another time period above (sample invoices are automatically excluded from totals).
              </p>
            </div>
          ) : (
            buckets.map((bucket) => {
              const monthEntries = Object.entries(bucket.monthly).sort(([a], [b]) =>
                b.localeCompare(a)
              );
              const maxMonthAmount = Math.max(
                1,
                ...monthEntries.map(([, m]) => Math.max(m.collected, m.billed))
              );
              const taxLabelEntries = Object.entries(bucket.taxByLabel);

              return (
                <div
                  key={bucket.currency}
                  className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-navy-900 px-2.5 py-1 text-xs font-extrabold text-white font-mono">
                        {bucket.currency}
                      </span>
                      <span className="text-xs font-semibold text-slate-600">
                        {bucket.invoiceCount} invoice
                        {bucket.invoiceCount === 1 ? '' : 's'} ({bucket.paidCount} paid,{' '}
                        {bucket.unpaidCount} unpaid
                        {bucket.overdueCount > 0
                          ? `, ${bucket.overdueCount} overdue`
                          : ''}
                        )
                      </span>
                    </div>
                  </div>

                  {/* Key Metrics Grid */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-3.5">
                      <p className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-800">
                        Total Collected (Paid + Deposits)
                      </p>
                      <p className="mt-1 font-mono text-lg sm:text-xl font-extrabold text-emerald-700">
                        {formatMoney(bucket.collectedTotal, bucket.currency)}
                      </p>
                    </div>

                    <div className="rounded-xl border border-amber-200/80 bg-amber-50/60 p-3.5">
                      <p className="text-[10.5px] font-bold uppercase tracking-wider text-amber-800">
                        Unpaid Balance Due
                      </p>
                      <p className="mt-1 font-mono text-lg sm:text-xl font-extrabold text-amber-700">
                        {formatMoney(bucket.unpaidBalance, bucket.currency)}
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                      <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                        Net Sales Invoiced (Excl. Tax)
                      </p>
                      <p className="mt-1 font-mono text-base sm:text-lg font-extrabold text-slate-900">
                        {formatMoney(bucket.invoicedNetBeforeTax, bucket.currency)}
                      </p>
                      <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                        Gross billed: {formatMoney(bucket.invoicedGrossTotal, bucket.currency)}
                      </p>
                    </div>

                    <div className="rounded-xl border border-blue-200/80 bg-blue-50/60 p-3.5">
                      <p className="text-[10.5px] font-bold uppercase tracking-wider text-blue-800">
                        Est. Tax on Paid Invoices
                      </p>
                      <p className="mt-1 font-mono text-base sm:text-lg font-extrabold text-blue-700">
                        {formatMoney(bucket.taxOnPaidInvoices, bucket.currency)}
                      </p>
                      <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                        Total tax billed: {formatMoney(bucket.taxInvoicedTotal, bucket.currency)}
                      </p>
                    </div>
                  </div>

                  {/* Tax Breakdown by Label */}
                  {taxLabelEntries.length > 0 && (
                    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-2">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Estimated Tax Breakdown by Label
                      </p>
                      <div className="divide-y divide-slate-200/70 text-xs">
                        {taxLabelEntries.map(([label, vals]) => (
                          <div
                            key={label}
                            className="flex flex-wrap items-center justify-between gap-2 py-1.5 first:pt-0 last:pb-0"
                          >
                            <span className="font-bold text-slate-800">{label}</span>
                            <div className="flex items-center gap-4 font-mono">
                              <span className="text-blue-700 font-bold">
                                Paid: {formatMoney(vals.paidTax, bucket.currency)}
                              </span>
                              <span className="text-slate-500">
                                Billed: {formatMoney(vals.billedTax, bucket.currency)}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Month-by-Month Breakdown */}
                  {monthEntries.length > 1 && (
                    <div className="space-y-2 pt-1">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Monthly Breakdown
                      </p>
                      <div className="space-y-2">
                        {monthEntries.map(([ym, stats]) => {
                          const pct = Math.min(
                            100,
                            Math.round((stats.collected / maxMonthAmount) * 100)
                          );
                          return (
                            <div
                              key={ym}
                              className="rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 space-y-1.5"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                <span className="font-bold text-slate-800">
                                  {formatMonthKey(ym)}{' '}
                                  <span className="font-normal text-slate-400">
                                    ({stats.count})
                                  </span>
                                </span>
                                <div className="flex items-center gap-3 font-mono text-[11.5px]">
                                  <span className="font-bold text-emerald-700">
                                    {formatMoney(stats.collected, bucket.currency)}
                                  </span>
                                  {stats.paidTax > 0 && (
                                    <span className="text-slate-500">
                                      Tax: {formatMoney(stats.paidTax, bucket.currency)}
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-blue-600 transition-all"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-slate-200 px-5 sm:px-6 py-4 bg-white flex flex-wrap items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            id="summary-export-csv-btn"
            onClick={handleExportPeriodCsv}
            disabled={isExporting || filteredInvoices.length === 0}
            className="btn-secondary py-2.5 px-4 text-xs sm:text-sm"
          >
            {isExporting ? (
              <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
            ) : (
              <FileDown className="h-4 w-4 text-blue-600" />
            )}
            Export {periodRange.label} CSV
          </button>

          <button
            type="button"
            onClick={onClose}
            className="btn-primary py-2.5 px-5 text-xs sm:text-sm"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
