import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  FileSpreadsheet,
  Loader2,
  Mail,
  MapPin,
  Search,
} from 'lucide-react';
import type { CurrencyCode, Invoice, InvoiceStatus } from '../types';
import {
  calculateTotals,
  formatDisplayDate,
  formatMoney,
  getEffectiveInvoiceStatus,
} from '../utils/calculations';
import { InvoiceStatusBadge, SampleBadge } from './StatusBadge';

interface InvoicesListViewProps {
  invoices: Invoice[];
  currency: CurrencyCode;
  onOpenInvoice: (invoice: Invoice) => void;
  onTogglePaid: (invoiceId: string) => void;
  onDownloadPdf: (invoice: Invoice) => Promise<void>;
  onOpenEmail: (invoice: Invoice) => void;
  onGoToQuotes: () => void;
}

export function InvoicesListView({
  invoices,
  currency,
  onOpenInvoice,
  onTogglePaid,
  onDownloadPdf,
  onOpenEmail,
  onGoToQuotes,
}: InvoicesListViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | InvoiceStatus>('All');
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const stats = useMemo(() => {
    let unpaidBalance = 0;
    let paidRevenue = 0;
    let overdueCount = 0;

    for (const inv of invoices) {
      const total = calculateTotals(inv.items, inv.taxRate).total;
      const status = getEffectiveInvoiceStatus(inv);
      if (status === 'Paid') {
        paidRevenue += total;
      } else {
        unpaidBalance += total;
        if (status === 'Overdue') overdueCount += 1;
      }
    }
    return { unpaidBalance, paidRevenue, overdueCount };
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
            Track balances, email clients, download branded PDFs, and mark invoices paid with 1 tap
          </p>
        </div>

        <button
          type="button"
          onClick={onGoToQuotes}
          className="btn-secondary px-4 py-2.5 text-sm"
        >
          Convert from Quotes &amp; Estimates &rarr;
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="card-surface p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Unpaid Balance
          </p>
          <p className="mt-1 font-mono text-lg sm:text-2xl font-extrabold text-amber-700">
            {formatMoney(stats.unpaidBalance, currency)}
          </p>
        </div>
        <div className="card-surface p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Paid Revenue
          </p>
          <p className="mt-1 font-mono text-lg sm:text-2xl font-extrabold text-emerald-700">
            {formatMoney(stats.paidRevenue, currency)}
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
            Open any quote or estimate and click &ldquo;Convert Selected to Invoice&rdquo; to create one instantly.
          </p>
          <button type="button" onClick={onGoToQuotes} className="btn-primary mt-2">
            Go to Quotes &amp; Estimates
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((invoice) => {
            const totals = calculateTotals(invoice.items, invoice.taxRate);
            const effectiveStatus = getEffectiveInvoiceStatus(invoice);
            const isPaid = effectiveStatus === 'Paid';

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
                      {invoice.isSample && <SampleBadge />}
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-mono text-lg font-extrabold text-slate-900">
                        {formatMoney(totals.total, invoice.currency)}
                      </span>
                      <span className="block font-mono text-[10px] font-bold text-slate-400">
                        {invoice.currency}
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
    </div>
  );
}
