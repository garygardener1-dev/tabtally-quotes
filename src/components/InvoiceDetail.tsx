import { useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Trash2,
} from 'lucide-react';
import type { Invoice } from '../types';
import {
  calculateTotals,
  formatDisplayDate,
  formatMoney,
  formatTimestamp,
  getEffectiveInvoiceStatus,
  roundCurrency,
} from '../utils/calculations';
import { InvoiceStatusBadge, SampleBadge } from './StatusBadge';

interface InvoiceDetailProps {
  invoice: Invoice;
  onBack: () => void;
  onTogglePaid: (invoiceId: string) => void;
  onUpdateInvoice: (invoice: Invoice) => void;
  onDelete: (invoiceId: string) => void;
  onDownloadPdf: (invoice: Invoice) => Promise<void>;
  onViewSourceQuote?: (quoteId: string) => void;
}

export function InvoiceDetail({
  invoice,
  onBack,
  onTogglePaid,
  onUpdateInvoice,
  onDelete,
  onDownloadPdf,
  onViewSourceQuote,
}: InvoiceDetailProps) {
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [notesDraft, setNotesDraft] = useState(invoice.notes);
  const [notesSaved, setNotesSaved] = useState(false);

  const effectiveStatus = getEffectiveInvoiceStatus(invoice);
  const isPaid = effectiveStatus === 'Paid';
  const totals = calculateTotals(invoice.items, invoice.taxRate);

  const handleDownloadPdf = async () => {
    setIsGeneratingPdf(true);
    try {
      await onDownloadPdf(invoice);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleDueDateChange = (newDueDate: string) => {
    onUpdateInvoice({
      ...invoice,
      dueDate: newDueDate,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleSaveNotes = () => {
    onUpdateInvoice({
      ...invoice,
      notes: notesDraft.trim(),
      updatedAt: new Date().toISOString(),
    });
    setNotesSaved(true);
    setTimeout(() => setNotesSaved(false), 1800);
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            id="invoice-detail-back-btn"
            onClick={onBack}
            className="btn-secondary px-3 py-2"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Invoices</span>
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 font-mono">
                #{invoice.number}
              </h1>
              <InvoiceStatusBadge status={effectiveStatus} />
              {invoice.isSample && <SampleBadge />}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Issued {formatDisplayDate(invoice.issueDate)} &bull; Due{' '}
              {formatDisplayDate(invoice.dueDate)}
              {invoice.paidAt && isPaid
                ? ` • Paid ${formatTimestamp(invoice.paidAt)}`
                : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            id="invoice-toggle-paid-btn"
            onClick={() => onTogglePaid(invoice.id)}
            className={
              isPaid
                ? 'btn-secondary px-4 py-2.5 border-emerald-300 text-emerald-800 bg-emerald-50 hover:bg-emerald-100'
                : 'btn-emerald px-4 py-2.5'
            }
          >
            {isPaid ? (
              <>
                <Clock className="h-4 w-4" />
                Mark Unpaid
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                Mark as Paid
              </>
            )}
          </button>

          <button
            type="button"
            id="invoice-download-pdf-btn"
            onClick={handleDownloadPdf}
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
            id="invoice-delete-btn"
            onClick={() => onDelete(invoice.id)}
            className="btn-danger px-3 py-2.5"
            aria-label="Delete invoice"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Source Quote Link */}
      {invoice.sourceQuoteNumber && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-blue-600" />
            <span>
              Converted from Quote{' '}
              <strong className="font-mono text-slate-900">
                #{invoice.sourceQuoteNumber}
              </strong>
            </span>
          </div>
          {invoice.sourceQuoteId && onViewSourceQuote && (
            <button
              type="button"
              onClick={() => onViewSourceQuote(invoice.sourceQuoteId!)}
              className="font-semibold text-blue-700 hover:underline"
            >
              View Original Quote &rarr;
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-6">
          {/* Client Info */}
          <section className="card-surface p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
                  Bill To
                </p>
                <h2 className="text-lg font-bold text-slate-900">
                  {invoice.clientName}
                </h2>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                  {invoice.clientPhone && (
                    <span className="inline-flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 text-slate-400" />
                      {invoice.clientPhone}
                    </span>
                  )}
                  {invoice.clientEmail && (
                    <span className="inline-flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 text-slate-400" />
                      {invoice.clientEmail}
                    </span>
                  )}
                </div>
                {invoice.serviceAddress && (
                  <p className="inline-flex items-start gap-1.5 text-xs text-slate-600 pt-1">
                    <MapPin className="h-3.5 w-3.5 text-blue-600 shrink-0 mt-0.5" />
                    <span>{invoice.serviceAddress}</span>
                  </p>
                )}
              </div>

              <div className="w-full sm:w-44">
                <label
                  htmlFor="invoice-due-date-input"
                  className="label-text flex items-center gap-1"
                >
                  <Calendar className="h-3 w-3 text-blue-600" />
                  Due Date
                </label>
                <input
                  id="invoice-due-date-input"
                  type="date"
                  value={invoice.dueDate}
                  onChange={(e) => handleDueDateChange(e.target.value)}
                  className="input-field py-2 text-xs"
                />
              </div>
            </div>
          </section>

          {/* Line Items Table */}
          <section className="card-surface overflow-hidden">
            <div className="border-b border-slate-200 bg-slate-50/80 px-5 py-3.5">
              <h2 className="text-sm font-bold text-slate-900">
                Invoiced Services ({invoice.items.length})
              </h2>
            </div>
            <div className="divide-y divide-slate-200">
              {invoice.items.map((item) => {
                const lineAmt = roundCurrency(item.quantity * item.unitPrice);
                return (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-4 px-5 py-4"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">
                        {item.description}
                      </p>
                      <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono">
                          {item.quantity} &times;{' '}
                          {formatMoney(item.unitPrice, invoice.currency)}
                        </span>
                        {!item.taxable && (
                          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                            Tax-exempt
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="font-mono text-sm font-bold text-slate-900 shrink-0">
                      {formatMoney(lineAmt, invoice.currency)}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Editable Payment Notes */}
          <section className="card-surface p-5 space-y-3">
            <div className="flex items-center justify-between">
              <label htmlFor="invoice-notes-editor" className="label-text mb-0">
                Payment Instructions &amp; Notes
              </label>
              {notesSaved && (
                <span className="text-xs font-semibold text-emerald-600">
                  Saved
                </span>
              )}
            </div>
            <textarea
              id="invoice-notes-editor"
              rows={3}
              value={notesDraft}
              onChange={(e) => setNotesDraft(e.target.value)}
              onBlur={handleSaveNotes}
              className="input-field resize-y"
            />
          </section>
        </div>

        {/* Right Summary Card */}
        <aside className="card-surface p-5 sm:p-6 space-y-4 lg:sticky lg:top-24">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Invoice Summary
            </span>
            <InvoiceStatusBadge status={effectiveStatus} />
          </div>

          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="font-mono font-semibold text-slate-900">
                {formatMoney(totals.subtotal, invoice.currency)}
              </span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>
                {invoice.taxLabel} ({invoice.taxRate}%)
              </span>
              <span className="font-mono font-semibold text-slate-900">
                {formatMoney(totals.taxAmount, invoice.currency)}
              </span>
            </div>
            <div className="flex items-center justify-between border-t-2 border-blue-600/20 pt-3">
              <span className="text-sm font-extrabold uppercase tracking-wide text-slate-900">
                {isPaid ? 'Total Paid' : 'Balance Due'}
              </span>
              <span
                className={`font-mono text-2xl font-extrabold ${
                  isPaid ? 'text-emerald-700' : 'text-blue-700'
                }`}
              >
                {formatMoney(totals.total, invoice.currency)}
              </span>
            </div>
          </div>

          <div className="pt-2 space-y-2.5">
            <button
              type="button"
              onClick={() => onTogglePaid(invoice.id)}
              className={
                isPaid
                  ? 'w-full btn-secondary py-3'
                  : 'w-full btn-emerald py-3.5 text-base'
              }
            >
              {isPaid ? (
                <>
                  <Clock className="h-4 w-4" />
                  Mark as Unpaid
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-5 w-5" />
                  1-Tap Mark Paid
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isGeneratingPdf}
              className="w-full btn-primary py-3"
            >
              {isGeneratingPdf ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              Download PDF
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
