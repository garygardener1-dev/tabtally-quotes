import { useMemo, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  FileDown,
  FileSpreadsheet,
  Loader2,
  Mail,
  MapPin,
  Plus,
  Repeat,
  Search,
} from 'lucide-react';
import type { CurrencyCode, Invoice, InvoiceStatus } from '../types';
import {
  calculateTotals,
  formatDisplayDate,
  formatMoney,
  getEffectiveInvoiceStatus,
  todayISO,
} from '../utils/calculations';
import { InvoiceStatusBadge, SampleBadge } from './StatusBadge';
import { RevenueSummaryModal } from './RevenueSummaryModal';

interface InvoicesListViewProps {
  invoices: Invoice[];
  currency: CurrencyCode;
  onCreateInvoice: () => void;
  onGenerateNextRecurring?: (invoice: Invoice) => void;
  onExportCsv: () => Promise<void>;
  onOpenInvoice: (invoice: Invoice) => void;
  onTogglePaid: (invoiceId: string) => void;
  onDownloadPdf: (invoice: Invoice) => Promise<void>;
  onOpenEmail: (invoice: Invoice) => void;
  onOpenDisclaimer: () => void;
  onNotify?: (type: 'success' | 'error' | 'info', title: string, message?: string) => void;
  onGoToQuotes: () => void;
}

export function InvoicesListView({
  invoices,
  currency,
  onCreateInvoice,
  onGenerateNextRecurring,
  onExportCsv,
  onOpenInvoice,
  onTogglePaid,
  onDownloadPdf,
  onOpenEmail,
  onOpenDisclaimer,
  onNotify,
  onGoToQuotes,
}: InvoicesListViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | InvoiceStatus>('All');
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [isExportingCsv, setIsExportingCsv] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);

  const dueRecurringInvoices = useMemo(() => {
    const today = todayISO();
    return invoices.filter(
      (inv) =>
        inv.recurrence &&
        inv.recurrence !== 'none' &&
        inv.nextRecurrenceDate &&
        inv.nextRecurrenceDate <= today
    );
  }, [invoices]);

  const stats = useMemo(() => {
    let unpaidBalance = 0;
    let paidRevenue = 0;
    let paidThisMonth = 0;
    let taxCollected = 0;
    let overdueCount = 0;
    const now = new Date();
    const currentMonthPrefix = `${now.getFullYear()}-${String(
      now.getMonth() + 1
    ).padStart(2, '0')}`;

    for (const inv of invoices) {
      const status = getEffectiveInvoiceStatus(inv);
      const totals = calculateTotals(inv.items, inv.taxRate, {
        discountType: inv.discountType,
        discountValue: inv.discountValue,
        amountPaid: status === 'Paid' ? undefined : inv.amountPaid,
        taxInclusive: inv.taxInclusive,
      });

      if (status === 'Paid') {
        paidRevenue += totals.total;
        taxCollected += totals.taxAmount;
        const paidDateStr = (inv.paidAt || inv.issueDate || '').slice(0, 7);
        if (paidDateStr === currentMonthPrefix) {
          paidThisMonth += totals.total;
        }
      } else {
        unpaidBalance += totals.balanceDue;
        if (totals.amountPaid > 0) {
          paidRevenue += totals.amountPaid;
        }
        if (status === 'Overdue') overdueCount += 1;
      }
    }
    return {
      unpaidBalance,
      paidRevenue,
      paidThisMonth,
      taxCollected,
      overdueCount,
    };
  }, [invoices]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return invoices.filter((inv) => {
      const status = getEffectiveInvoiceStatus(inv);
      if (statusFilter !== 'All' && status !== statusFilter) return false;
      if (!term) return true;
      return (
        inv.number.toLowerCase().includes(term) ||
        inv.clientName.toLowerCase().includes(term) ||
        inv.serviceAddress.toLowerCase().includes(term)
      );
    });
  }, [invoices, search, statusFilter]);

  const handleQuickPdf = async (e: React.MouseEvent, invoice: Invoice) => {
    e.stopPropagation();
    setDownloadingId(invoice.id);
    try {
      await onDownloadPdf(invoice);
    } finally {
      setDownloadingId(null);
    }
  };

  const handleExportCsvClick = async () => {
    setIsExportingCsv(true);
    try {
      await onExportCsv();
    } finally {
      setIsExportingCsv(false);
    }
  };

  const filters: ('All' | InvoiceStatus)[] = ['All', 'Unpaid', 'Paid', 'Overdue'];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Invoices
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Create invoices directly, track deposits &amp; tax collected, and export CSV for tax time
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            id="open-revenue-summary-btn"
            onClick={() => setSummaryOpen(true)}
            className="btn-secondary px-3.5 py-2.5 text-xs sm:text-sm"
            title="View estimated income & tax summary by month, quarter, or year"
          >
            <BarChart3 className="h-4 w-4 text-blue-600" />
            Summary
          </button>

          <button
            type="button"
            id="export-invoices-csv-btn"
            onClick={handleExportCsvClick}
            disabled={isExportingCsv || invoices.length === 0}
            className="btn-secondary px-3.5 py-2.5 text-xs sm:text-sm"
            title="Export all invoices to CSV spreadsheet for accounting / taxes"
          >
            {isExportingCsv ? (
              <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
            ) : (
              <FileDown className="h-4 w-4 text-blue-600" />
            )}
            CSV
          </button>

          <button
            type="button"
            id="new-direct-invoice-btn"
            onClick={onCreateInvoice}
            className="btn-primary px-5 py-2.5 text-sm shadow-sm"
          >
            <Plus className="h-4 w-4" />
            New Invoice
          </button>
        </div>
      </div>

      {/* Recurring Invoices Due Banner */}
      {dueRecurringInvoices.length > 0 && onGenerateNextRecurring && (
        <div className="rounded-2xl border border-blue-200 bg-gradient-to-r from-blue-50 via-blue-50/70 to-white p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-blue-900">
            <Repeat className="h-4 w-4 text-blue-600 shrink-0" />
            <p className="text-xs sm:text-sm font-extrabold">
              Recurring Invoices Ready to Bill ({dueRecurringInvoices.length})
            </p>
          </div>
          <div className="space-y-2">
            {dueRecurringInvoices.map((recInv) => (
              <div
                key={recInv.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white border border-blue-100 px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                    {recInv.clientName}{' '}
                    <span className="font-mono text-xs text-slate-500">
                      (from #{recInv.number})
                    </span>
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Repeats {recInv.recurrence} &bull; Due to bill{' '}
                    {formatDisplayDate(recInv.nextRecurrenceDate || '')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onGenerateNextRecurring(recInv)}
                  className="btn-primary py-1.5 px-3 text-xs"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Create Next Invoice
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Money & Tax Summary Dashboard */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="card-surface p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Paid This Month
          </p>
          <p className="mt-1 font-mono text-lg sm:text-2xl font-extrabold text-emerald-700">
            {formatMoney(stats.paidThisMonth, currency)}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5 font-mono">
            All-time: {formatMoney(stats.paidRevenue, currency)}
          </p>
        </div>

        <div className="card-surface p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Balance Due
          </p>
          <p className="mt-1 font-mono text-lg sm:text-2xl font-extrabold text-amber-700">
            {formatMoney(stats.unpaidBalance, currency)}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Unpaid after deposits
          </p>
        </div>

        <div className="card-surface p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Tax Collected
          </p>
          <p className="mt-1 font-mono text-lg sm:text-2xl font-extrabold text-blue-700">
            {formatMoney(stats.taxCollected, currency)}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            From paid invoices
          </p>
        </div>

        <div className="card-surface p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Overdue
          </p>
          <p
            className={`mt-1 font-mono text-lg sm:text-2xl font-extrabold ${
              stats.overdueCount > 0 ? 'text-rose-600' : 'text-slate-900'
            }`}
          >
            {stats.overdueCount}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {stats.overdueCount === 0 ? 'All caught up' : 'Past due date'}
          </p>
        </div>
      </div>

      {/* Search & Filter Pills */}
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search invoice #, client, or location..."
            className="input-field pl-10"
          />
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

      {/* Invoices List */}
      {filtered.length === 0 ? (
        <div className="card-surface p-10 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <FileSpreadsheet className="h-6 w-6" />
          </div>
          <p className="text-base font-bold text-slate-900">No invoices found</p>
          <p className="text-sm text-slate-500">
            Create an invoice directly or convert approved items from any quote or estimate.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button type="button" onClick={onCreateInvoice} className="btn-primary">
              <Plus className="h-4 w-4" />
              New Invoice
            </button>
            <button type="button" onClick={onGoToQuotes} className="btn-secondary">
              Go to Quotes &amp; Estimates
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((invoice) => {
            const effectiveStatus = getEffectiveInvoiceStatus(invoice);
            const isPaid = effectiveStatus === 'Paid';
            const totals = calculateTotals(invoice.items, invoice.taxRate, {
              discountType: invoice.discountType,
              discountValue: invoice.discountValue,
              amountPaid: isPaid ? undefined : invoice.amountPaid,
              taxInclusive: invoice.taxInclusive,
            });

            return (
              <div
                key={invoice.id}
                role="button"
                tabIndex={0}
                onClick={() => onOpenInvoice(invoice)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onOpenInvoice(invoice);
                  }
                }}
                className="card-surface p-5 cursor-pointer transition-all hover:border-blue-300 hover:shadow-card group flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-blue-700">
                        #{invoice.number}
                      </span>
                      <InvoiceStatusBadge status={effectiveStatus} />
                      {!isPaid && totals.amountPaid > 0 && (
                        <span className="rounded-full bg-blue-50 border border-blue-200 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                          Deposit Paid
                        </span>
                      )}
                      {invoice.isSample && <SampleBadge />}
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-mono text-lg font-extrabold text-slate-900">
                        {formatMoney(
                          isPaid ? totals.total : totals.balanceDue,
                          invoice.currency
                        )}
                      </span>
                      <span className="block font-mono text-[10px] font-bold text-slate-400">
                        {!isPaid && totals.amountPaid > 0
                          ? `DUE OF ${formatMoney(totals.total, invoice.currency)}`
                          : invoice.currency}
                      </span>
                    </div>
                  </div>

                  <div>
                    <h2 className="text-base font-bold text-slate-900 group-hover:text-blue-700 transition-colors">
                      {invoice.clientName}
                    </h2>
                    {invoice.serviceAddress && (
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500 truncate">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span className="truncate">{invoice.serviceAddress}</span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <span className="text-xs text-slate-500">
                    Due {formatDisplayDate(invoice.dueDate)}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      id={`invoice-card-paid-toggle-${invoice.id}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onTogglePaid(invoice.id);
                      }}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors ${
                        isPaid
                          ? 'bg-emerald-50 border border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                          : 'bg-emerald-600 text-white hover:bg-emerald-700'
                      }`}
                    >
                      {isPaid ? (
                        <>
                          <Clock className="h-3.5 w-3.5" />
                          Paid
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Mark Paid
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenEmail(invoice);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:border-blue-200 hover:text-blue-800 transition-colors"
                      title="Send by Email"
                    >
                      <Mail className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={(e) => handleQuickPdf(e, invoice)}
                      disabled={downloadingId === invoice.id}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:border-blue-200 hover:text-blue-800 transition-colors"
                      title="Download PDF"
                    >
                      {downloadingId === invoice.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Download className="h-3.5 w-3.5" />
                      )}
                      PDF
                    </button>

                    <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-blue-600 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <RevenueSummaryModal
        isOpen={summaryOpen}
        invoices={invoices}
        defaultCurrency={currency}
        onClose={() => setSummaryOpen(false)}
        onOpenDisclaimer={onOpenDisclaimer}
        onExported={(filename, count) =>
          onNotify?.(
            'success',
            `Exported ${filename}`,
            `Saved ${count} invoice(s) with estimate disclaimer for your records or accountant.`
          )
        }
      />
    </div>
  );
}
