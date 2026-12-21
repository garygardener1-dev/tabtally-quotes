import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckSquare,
  Download,
  Edit3,
  FileCheck2,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Square,
  Trash2,
} from 'lucide-react';
import type { LineItem, Quote, QuoteStatus } from '../types';
import {
  addDaysISO,
  calculateTotals,
  formatDisplayDate,
  formatMoney,
  roundCurrency,
  todayISO,
} from '../utils/calculations';
import { QuoteStatusBadge, SampleBadge } from './StatusBadge';

interface QuoteDetailProps {
  quote: Quote;
  nextInvoiceNumber: string;
  onBack: () => void;
  onEdit: (quote: Quote) => void;
  onDelete: (quoteId: string) => void;
  onStatusChange: (quoteId: string, status: QuoteStatus) => void;
  onDownloadPdf: (quote: Quote) => Promise<void>;
  onConvertToInvoice: (
    quote: Quote,
    selectedItems: LineItem[],
    dueDate: string
  ) => void;
  onViewLinkedInvoice?: (invoiceId: string) => void;
}

export function QuoteDetail({
  quote,
  nextInvoiceNumber,
  onBack,
  onEdit,
  onDelete,
  onStatusChange,
  onDownloadPdf,
  onConvertToInvoice,
  onViewLinkedInvoice,
}: QuoteDetailProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    () => new Set(quote.items.map((item) => item.id))
  );
  const [dueDate, setDueDate] = useState(() => addDaysISO(todayISO(), 14));
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  const fullTotals = useMemo(
    () => calculateTotals(quote.items, quote.taxRate),
    [quote.items, quote.taxRate]
  );

  const selectedItems = useMemo(
    () => quote.items.filter((item) => selectedIds.has(item.id)),
    [quote.items, selectedIds]
  );

  const selectedTotals = useMemo(
    () => calculateTotals(selectedItems, quote.taxRate),
    [selectedItems, quote.taxRate]
  );

  const allSelected =
    quote.items.length > 0 && selectedIds.size === quote.items.length;

  const toggleItem = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const toggleAll = () => {
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(quote.items.map((item) => item.id)));
    }
  };

  const handlePdfClick = async () => {
    setIsGeneratingPdf(true);
    try {
      await onDownloadPdf(quote);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleConvert = () => {
    if (selectedItems.length === 0) return;
    onConvertToInvoice(quote, selectedItems, dueDate);
  };

  const duePresets = [
    { label: 'On Receipt', days: 0 },
    { label: 'Net 7', days: 7 },
    { label: 'Net 14', days: 14 },
    { label: 'Net 30', days: 30 },
  ];

  return (
    <div className="space-y-6 pb-8">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            id="quote-detail-back-btn"
            onClick={onBack}
            className="btn-secondary px-3 py-2"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Quotes</span>
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 font-mono">
                #{quote.number}
              </h1>
              <QuoteStatusBadge status={quote.status} />
              {quote.isSample && <SampleBadge />}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Issued {formatDisplayDate(quote.issueDate)} &bull; Valid until{' '}
              {formatDisplayDate(quote.validUntil)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            id="quote-download-pdf-btn"
            onClick={handlePdfClick}
            disabled={isGeneratingPdf}
            className="btn-primary px-4 py-2.5"
          >
            {isGeneratingPdf ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            Download PDF
          </button>
          <button
            type="button"
            id="quote-edit-btn"
            onClick={() => onEdit(quote)}
            className="btn-secondary px-3.5 py-2.5"
          >
            <Edit3 className="h-4 w-4" />
            Edit
          </button>
          <button
            type="button"
            id="quote-delete-btn"
            onClick={() => onDelete(quote.id)}
            className="btn-danger px-3 py-2.5"
            aria-label="Delete quote"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Linked Converted Invoice Banner */}
      {quote.convertedInvoiceId && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3.5">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-emerald-900">
            <FileCheck2 className="h-5 w-5 text-emerald-600 shrink-0" />
            <span>
              Converted to Invoice{' '}
              <span className="font-mono font-bold">
                #{quote.convertedInvoiceNumber}
              </span>
            </span>
          </div>
          {onViewLinkedInvoice && (
            <button
              type="button"
              onClick={() => onViewLinkedInvoice(quote.convertedInvoiceId!)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
            >
              Open Invoice
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Main Column: Client + Selective Line Item Checkboxes */}
        <div className="lg:col-span-2 space-y-6">
          {/* Client Info + Status Switcher */}
          <section className="card-surface p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
                  Prepared For
                </p>
                <h2 className="text-lg font-bold text-slate-900">
                  {quote.clientName}
                </h2>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                  {quote.clientPhone && (
                    <span className="inline-flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 text-slate-400" />
                      {quote.clientPhone}
                    </span>
                  )}
                  {quote.clientEmail && (
                    <span className="inline-flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 text-slate-400" />
                      {quote.clientEmail}
                    </span>
                  )}
                </div>
                {quote.serviceAddress && (
                  <p className="inline-flex items-start gap-1.5 text-xs text-slate-600 pt-1">
                    <MapPin className="h-3.5 w-3.5 text-blue-600 shrink-0 mt-0.5" />
                    <span>{quote.serviceAddress}</span>
                  </p>
                )}
              </div>

              <div className="w-full sm:w-auto">
                <label
                  htmlFor="quote-detail-status-select"
                  className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1"
                >
                  Quote Status
                </label>
                <select
                  id="quote-detail-status-select"
                  value={quote.status}
                  onChange={(e) =>
                    onStatusChange(quote.id, e.target.value as QuoteStatus)
                  }
                  className="input-field py-2 text-xs font-semibold sm:w-40"
                >
                  <option value="Draft">Draft</option>
                  <option value="Sent">Sent</option>
                  <option value="Approved">Approved</option>
                  <option value="Converted">Converted</option>
                </select>
              </div>
            </div>
          </section>

          {/* Selective Line Items Checklist */}
          <section className="card-surface overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/80 px-5 py-4">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Select Approved Line Items to Invoice
                </h2>
                <p className="text-xs text-slate-500">
                  Uncheck any declined or optional items — totals recalculate automatically
                </p>
              </div>
              <button
                type="button"
                id="toggle-all-items-btn"
                onClick={toggleAll}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                {allSelected ? (
                  <>
                    <CheckSquare className="h-4 w-4 text-blue-600" />
                    Deselect All
                  </>
                ) : (
                  <>
                    <Square className="h-4 w-4 text-slate-400" />
                    Select All
                  </>
                )}
              </button>
            </div>

            <div className="divide-y divide-slate-200">
              {quote.items.map((item) => {
                const checked = selectedIds.has(item.id);
                const lineAmt = roundCurrency(item.quantity * item.unitPrice);

                return (
                  <label
                    key={item.id}
                    className={`flex items-start gap-3.5 px-5 py-4 cursor-pointer transition-colors ${
                      checked
                        ? 'bg-white hover:bg-blue-50/30'
                        : 'bg-slate-50/70 opacity-65 hover:opacity-90'
                    }`}
                  >
                    <input
                      type="checkbox"
                      id={`quote-item-checkbox-${item.id}`}
                      checked={checked}
                      onChange={() => toggleItem(item.id)}
                      className="mt-0.5 h-5 w-5 rounded-md border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-sm font-semibold ${
                          checked
                            ? 'text-slate-900'
                            : 'text-slate-500 line-through'
                        }`}
                      >
                        {item.description}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono">
                          {item.quantity} &times;{' '}
                          {formatMoney(item.unitPrice, quote.currency)}
                        </span>
                        {!item.taxable && (
                          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                            Tax-exempt
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span
                        className={`font-mono text-sm font-bold ${
                          checked ? 'text-slate-900' : 'text-slate-400 line-through'
                        }`}
                      >
                        {formatMoney(lineAmt, quote.currency)}
                      </span>
                    </div>
                  </label>
                );
              })}
            </div>

            {/* Full Quote Totals Footer */}
            <div className="border-t border-slate-200 bg-slate-50/70 px-5 py-4">
              <div className="ml-auto max-w-xs space-y-1.5 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Full Quote Subtotal</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {formatMoney(fullTotals.subtotal, quote.currency)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>
                    {quote.taxLabel} ({quote.taxRate}%)
                  </span>
                  <span className="font-mono font-semibold text-slate-900">
                    {formatMoney(fullTotals.taxAmount, quote.currency)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2 font-bold text-slate-900">
                  <span>Full Quote Total</span>
                  <span className="font-mono text-base">
                    {formatMoney(fullTotals.total, quote.currency)}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {quote.notes && (
            <section className="card-surface p-5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Notes &amp; Terms
              </h3>
              <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                {quote.notes}
              </p>
            </section>
          )}
        </div>

        {/* Right Sticky Conversion Panel */}
        <aside className="card-surface p-5 sm:p-6 space-y-5 lg:sticky lg:top-24 border-blue-200/80">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-blue-800">
              Selective Conversion
            </span>
            <h2 className="mt-2 text-lg font-extrabold text-slate-900">
              Convert to Invoice
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Creates <span className="font-mono font-bold text-slate-700">#{nextInvoiceNumber}</span> with only the checked items.
            </p>
          </div>

          {/* Due Date Selector */}
          <div className="space-y-2">
            <label
              htmlFor="convert-due-date-input"
              className="label-text flex items-center gap-1.5"
            >
              <Calendar className="h-3.5 w-3.5 text-blue-600" />
              Invoice Due Date
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {duePresets.map((p) => {
                const presetDate = addDaysISO(todayISO(), p.days);
                const active = dueDate === presetDate;
                return (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => setDueDate(presetDate)}
                    className={`rounded-lg py-1.5 text-[11px] font-semibold border transition-colors ${
                      active
                        ? 'border-blue-600 bg-blue-50 text-blue-800'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
            <input
              id="convert-due-date-input"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="input-field text-xs"
            />
          </div>

          {/* Recalculated Selected Summary */}
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-2 text-sm">
            <div className="flex justify-between text-xs font-semibold text-slate-500">
              <span>Selected Items</span>
              <span>
                {selectedItems.length} of {quote.items.length}
              </span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Selected Subtotal</span>
              <span className="font-mono font-semibold text-slate-900">
                {formatMoney(selectedTotals.subtotal, quote.currency)}
              </span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>
                {quote.taxLabel} ({quote.taxRate}%)
              </span>
              <span className="font-mono font-semibold text-slate-900">
                {formatMoney(selectedTotals.taxAmount, quote.currency)}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-slate-200 pt-2.5">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                New Invoice Total
              </span>
              <span
                id="selected-invoice-total"
                className="font-mono text-xl font-extrabold text-emerald-700"
              >
                {formatMoney(selectedTotals.total, quote.currency)}
              </span>
            </div>
          </div>

          <button
            type="button"
            id="convert-selected-to-invoice-btn"
            onClick={handleConvert}
            disabled={selectedItems.length === 0}
            className="w-full btn-emerald py-3.5 text-sm sm:text-base shadow-sm"
          >
            <FileCheck2 className="h-5 w-5" />
            Convert Selected to Invoice
          </button>

          {selectedItems.length === 0 && (
            <p className="text-center text-xs font-medium text-amber-700">
              Check at least one line item above to generate an invoice.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
