import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BellRing,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Download,
  Edit3,
  ExternalLink,
  FileText,
  Globe,
  Image as ImageIcon,
  Languages,
  Loader2,
  Mail,
  MapPin,
  MessageSquare,
  MoreHorizontal,
  Phone,
  QrCode,
  Receipt,
  Repeat,
  Settings,
  Trash2,
} from 'lucide-react';
import type {
  BusinessProfile,
  CurrencyCode,
  DocumentLanguage,
  Invoice,
  RecurrenceFrequency,
  SavedTermSnippet,
} from '../types';
import {
  addRecurrenceInterval,
  calculateTotals,
  CURRENCIES,
  daysOverdue,
  formatDisplayDate,
  formatMoney,
  formatTimestamp,
  getEffectiveInvoiceStatus,
  roundCurrency,
  todayISO,
} from '../utils/calculations';
import {
  DOCUMENT_LANGUAGES,
  normalizeDocLanguage,
} from '../utils/docLanguages';
import {
  isValidPaymentUrl,
  resolveInvoicePayment,
} from '../utils/paymentLinks';
import { InvoiceStatusBadge, SampleBadge } from './StatusBadge';
import { TermsSnippetsBar } from './TermsSnippetsBar';

interface InvoiceDetailProps {
  invoice: Invoice;
  business: BusinessProfile;
  onBack: () => void;
  onEdit: (invoice: Invoice) => void;
  onDuplicate: (invoice: Invoice) => void;
  onTogglePaid: (invoiceId: string) => void;
  onUpdateInvoice: (invoice: Invoice) => void;
  onDelete: (invoiceId: string) => void;
  onDownloadPdf: (invoice: Invoice) => Promise<void>;
  onDownloadReceipt: (invoice: Invoice) => Promise<void>;
  onShareImage: (invoice: Invoice, asReceipt?: boolean) => Promise<void>;
  onOpenEmail: (invoice: Invoice) => void;
  onOpenEmailReceipt: (invoice: Invoice) => void;
  onOpenReminder: (invoice: Invoice) => void;
  onOpenShare: (invoice: Invoice) => void;
  onViewSourceQuote?: (quoteId: string) => void;
  onOpenDisclaimer: () => void;
  onGoToPaymentSettings: () => void;
  onAddTermSnippet?: (snippet: SavedTermSnippet) => void;
  onManageTerms?: () => void;
}

export function InvoiceDetail({
  invoice,
  business,
  onBack,
  onEdit,
  onDuplicate,
  onTogglePaid,
  onUpdateInvoice,
  onDelete,
  onDownloadPdf,
  onDownloadReceipt,
  onShareImage,
  onOpenEmail,
  onOpenEmailReceipt,
  onOpenReminder,
  onOpenShare,
  onViewSourceQuote,
  onOpenDisclaimer,
  onGoToPaymentSettings,
  onAddTermSnippet,
  onManageTerms,
}: InvoiceDetailProps) {
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isGeneratingReceipt, setIsGeneratingReceipt] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [notesDraft, setNotesDraft] = useState(invoice.notes);
  const [notesSaved, setNotesSaved] = useState(false);
  const [payLinkCopied, setPayLinkCopied] = useState(false);

  const effectiveStatus = getEffectiveInvoiceStatus(invoice);
  const isPaid = effectiveStatus === 'Paid';
  const overdueDays = !isPaid ? daysOverdue(invoice.dueDate) : 0;
  const effectiveLang = normalizeDocLanguage(
    invoice.language || business.docStyle?.defaultLanguage
  );
  const totals = calculateTotals(invoice.items, invoice.taxRate, {
    discountType: invoice.discountType,
    discountValue: invoice.discountValue,
    amountPaid: isPaid ? undefined : invoice.amountPaid,
    taxInclusive: invoice.taxInclusive,
  });
  const photos = Array.isArray(invoice.photos) ? invoice.photos : [];
  const payment = resolveInvoicePayment(invoice, business, totals.balanceDue);
  const customLinkValid = isValidPaymentUrl(invoice.paymentLinkOverride || '');

  const handleDownloadPdf = async () => {
    setIsGeneratingPdf(true);
    try {
      await onDownloadPdf(invoice);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleDownloadReceipt = async () => {
    setIsGeneratingReceipt(true);
    try {
      await onDownloadReceipt(invoice);
    } finally {
      setIsGeneratingReceipt(false);
    }
  };

  const handleShareImage = async (asReceipt = false) => {
    setMoreMenuOpen(false);
    setIsGeneratingImage(true);
    try {
      await onShareImage(invoice, asReceipt);
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const handleDueDateChange = (newDueDate: string) => {
    onUpdateInvoice({
      ...invoice,
      dueDate: newDueDate,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleCurrencyChange = (newCurrency: CurrencyCode) => {
    onUpdateInvoice({
      ...invoice,
      currency: newCurrency,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleLanguageChange = (newLanguage: DocumentLanguage) => {
    onUpdateInvoice({
      ...invoice,
      language: newLanguage,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleRecurrenceChange = (newRecurrence: RecurrenceFrequency) => {
    const nextDate =
      newRecurrence === 'none'
        ? undefined
        : invoice.nextRecurrenceDate ||
          addRecurrenceInterval(invoice.issueDate || todayISO(), newRecurrence);
    onUpdateInvoice({
      ...invoice,
      recurrence: newRecurrence,
      nextRecurrenceDate: nextDate,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleNextRecurrenceDateChange = (nextDate: string) => {
    onUpdateInvoice({
      ...invoice,
      nextRecurrenceDate: nextDate,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleSaveNotes = (nextValue?: string) => {
    const val = (typeof nextValue === 'string' ? nextValue : notesDraft).trim();
    onUpdateInvoice({
      ...invoice,
      notes: val,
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
              <span className="rounded-md bg-slate-100 border border-slate-200 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-700">
                {invoice.currency}
              </span>
              {invoice.taxInclusive && invoice.taxRate > 0 && (
                <span className="rounded-md bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[11px] font-bold text-indigo-700">
                  Tax Incl.
                </span>
              )}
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
            id="invoice-send-email-btn"
            onClick={() => onOpenEmail(invoice)}
            className="btn-primary px-3.5 py-2.5"
          >
            <Mail className="h-4 w-4" />
            Email
          </button>

          <button
            type="button"
            id="invoice-share-text-btn"
            onClick={() => onOpenShare(invoice)}
            className="btn-secondary px-3.5 py-2.5 border-emerald-200 text-emerald-800 bg-emerald-50/70 hover:bg-emerald-100"
          >
            <MessageSquare className="h-4 w-4" />
            Share
          </button>

          <button
            type="button"
            id="invoice-download-pdf-btn"
            onClick={handleDownloadPdf}
            disabled={isGeneratingPdf || isGeneratingImage}
            className="btn-secondary px-3.5 py-2.5 border-blue-200 text-blue-700 bg-blue-50/70 hover:bg-blue-100"
          >
            {isGeneratingPdf ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            PDF
          </button>

          {/* Compact More Actions Dropdown */}
          <div className="relative">
            <button
              type="button"
              id="invoice-more-actions-btn"
              onClick={() => setMoreMenuOpen((prev) => !prev)}
              aria-expanded={moreMenuOpen}
              aria-label="More invoice actions"
              className="btn-secondary px-3 py-2.5"
            >
              {isGeneratingImage ? (
                <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
              ) : (
                <MoreHorizontal className="h-4 w-4" />
              )}
              <span className="hidden sm:inline">More</span>
            </button>

            {moreMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setMoreMenuOpen(false)}
                />
                <div className="absolute right-0 mt-2 w-52 rounded-2xl border border-slate-200 bg-white shadow-elevated p-1.5 z-40 space-y-0.5">
                  <button
                    type="button"
                    id="invoice-share-image-btn"
                    onClick={() => handleShareImage(isPaid)}
                    disabled={isGeneratingImage || isGeneratingPdf}
                    className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-800"
                  >
                    <ImageIcon className="h-4 w-4 text-indigo-600" />
                    {isPaid ? 'Share Receipt Image (PNG)' : 'Share Image (PNG)'}
                  </button>
                  <button
                    type="button"
                    id="invoice-edit-btn"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      onEdit(invoice);
                    }}
                    className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <Edit3 className="h-4 w-4 text-slate-500" />
                    Edit Invoice
                  </button>
                  <button
                    type="button"
                    id="invoice-duplicate-btn"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      onDuplicate(invoice);
                    }}
                    className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <Copy className="h-4 w-4 text-slate-500" />
                    Duplicate Invoice
                  </button>
                  <div className="my-1 border-t border-slate-100" />
                  <button
                    type="button"
                    id="invoice-delete-btn"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      onDelete(invoice.id);
                    }}
                    className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-rose-700 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4 text-rose-600" />
                    Delete Invoice
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 1-Tap Paid Receipt Banner (Paid Invoices Only) */}
      {isPaid && (
        <div className="rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 via-emerald-50/70 to-white px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <Receipt className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-extrabold text-emerald-950">
                Paid in Full &mdash; Send a Paid Receipt
              </p>
              <p className="text-xs text-emerald-800">
                Download or email a clean <strong>PAYMENT RECEIPT</strong> PDF stamped{' '}
                <strong>PAID IN FULL</strong> with {formatMoney(0, invoice.currency, true)} balance due.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              id="invoice-download-receipt-btn"
              onClick={handleDownloadReceipt}
              disabled={isGeneratingReceipt}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-emerald-700 active:scale-[0.99] transition-all disabled:opacity-60"
            >
              {isGeneratingReceipt ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              Download Paid Receipt
            </button>

            <button
              type="button"
              id="invoice-email-receipt-btn"
              onClick={() => onOpenEmailReceipt(invoice)}
              className="btn-secondary px-3.5 py-2.5 text-xs sm:text-sm border-emerald-300 text-emerald-900 bg-white hover:bg-emerald-50"
            >
              <Mail className="h-4 w-4 text-emerald-600" />
              Email Receipt
            </button>
          </div>
        </div>
      )}

      {/* 1-Tap Payment Reminder Banner (Unpaid / Overdue Invoices) */}
      {!isPaid && (
        <div
          className={`rounded-2xl border px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 ${
            overdueDays > 0
              ? 'border-rose-200 bg-gradient-to-r from-rose-50 via-rose-50/70 to-white'
              : 'border-amber-200 bg-gradient-to-r from-amber-50/80 via-amber-50/40 to-white'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white ${
                overdueDays > 0 ? 'bg-rose-600' : 'bg-amber-600'
              }`}
            >
              <BellRing className="h-4.5 w-4.5" />
            </div>
            <div>
              <p
                className={`text-sm font-extrabold ${
                  overdueDays > 0 ? 'text-rose-950' : 'text-amber-950'
                }`}
              >
                {overdueDays > 0
                  ? `${overdueDays} Day${overdueDays === 1 ? '' : 's'} Overdue — Send a Payment Reminder`
                  : 'Need a Gentle Follow-Up?'}
              </p>
              <p
                className={`text-xs ${
                  overdueDays > 0 ? 'text-rose-800' : 'text-amber-800'
                }`}
              >
                {invoice.lastReminderSentAt
                  ? `Last reminded ${formatTimestamp(invoice.lastReminderSentAt)}${
                      invoice.reminderCount && invoice.reminderCount > 1
                        ? ` (${invoice.reminderCount} reminders sent)`
                        : ''
                    }.`
                  : 'Pre-fills a polite reminder with Balance Due & your Pay Online / e-Transfer link.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            id="invoice-send-reminder-btn"
            onClick={() => onOpenReminder(invoice)}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold text-white shadow-sm transition-all ${
              overdueDays > 0
                ? 'bg-rose-600 hover:bg-rose-700'
                : 'bg-amber-600 hover:bg-amber-700'
            }`}
          >
            <BellRing className="h-4 w-4" />
            Send Reminder
          </button>
        </div>
      )}

      {/* Source Quote/Estimate Link */}
      {invoice.sourceQuoteNumber && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-blue-600" />
            <span>
              Converted from {invoice.sourceDocType || 'Quote'}{' '}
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
              View Original {invoice.sourceDocType || 'Quote'} &rarr;
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-6">
          {/* Client Info + Due Date, Currency & Language */}
          <section className="card-surface p-5 sm:p-6 space-y-4">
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

              <div className="grid grid-cols-2 sm:grid-cols-1 gap-3 w-full sm:w-52">
                <div>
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

                <div>
                  <label
                    htmlFor="invoice-currency-select"
                    className="label-text flex items-center gap-1"
                  >
                    <Globe className="h-3 w-3 text-blue-600" />
                    Currency
                  </label>
                  <select
                    id="invoice-currency-select"
                    value={invoice.currency}
                    onChange={(e) =>
                      handleCurrencyChange(e.target.value as CurrencyCode)
                    }
                    className="input-field py-2 text-xs font-semibold"
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.code} ({c.symbol.trim()})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-span-2 sm:col-span-1">
                  <label
                    htmlFor="invoice-language-select"
                    className="label-text flex items-center gap-1"
                  >
                    <Languages className="h-3 w-3 text-blue-600" />
                    PDF &amp; Email Language
                  </label>
                  <select
                    id="invoice-language-select"
                    value={effectiveLang}
                    onChange={(e) =>
                      handleLanguageChange(e.target.value as DocumentLanguage)
                    }
                    className="input-field py-2 text-xs font-semibold"
                  >
                    {DOCUMENT_LANGUAGES.map((lang) => (
                      <option key={lang.code} value={lang.code}>
                        {lang.nativeName}
                        {lang.nativeName !== lang.englishName
                          ? ` (${lang.englishName})`
                          : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Recurring Schedule Controls */}
            <div className="border-t border-slate-100 pt-3.5 flex flex-wrap items-end justify-between gap-3">
              <div className="flex-1 min-w-[170px]">
                <label
                  htmlFor="invoice-recurrence-select"
                  className="label-text flex items-center gap-1.5"
                >
                  <Repeat className="h-3.5 w-3.5 text-blue-600" />
                  Recurring Invoice Schedule
                </label>
                <select
                  id="invoice-recurrence-select"
                  value={invoice.recurrence || 'none'}
                  onChange={(e) =>
                    handleRecurrenceChange(e.target.value as RecurrenceFrequency)
                  }
                  className="input-field py-2 text-xs font-semibold"
                >
                  <option value="none">One-Time Invoice (Not Recurring)</option>
                  <option value="weekly">Repeats Weekly (Every 7 Days)</option>
                  <option value="biweekly">Repeats Every 2 Weeks</option>
                  <option value="monthly">Repeats Monthly</option>
                  <option value="quarterly">Repeats Quarterly (Every 3 Months)</option>
                </select>
              </div>

              {invoice.recurrence && invoice.recurrence !== 'none' && (
                <div className="w-full sm:w-48">
                  <label
                    htmlFor="invoice-next-bill-date"
                    className="label-text text-[11px]"
                  >
                    Next Bill Date
                  </label>
                  <input
                    id="invoice-next-bill-date"
                    type="date"
                    value={invoice.nextRecurrenceDate || ''}
                    onChange={(e) => handleNextRecurrenceDateChange(e.target.value)}
                    className="input-field py-2 text-xs"
                  />
                </div>
              )}
            </div>
          </section>

          {/* Line Items Table */}
          <section className="card-surface overflow-hidden">
            <div className="border-b border-slate-200 bg-slate-50/80 px-5 py-3.5">
              <h2 className="text-sm font-bold text-slate-900">
                Invoiced Items ({invoice.items.length})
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

          {/* Attached Site Photos (if copied from Quote/Estimate) */}
          {photos.length > 0 && (
            <section className="card-surface p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Camera className="h-4 w-4 text-blue-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Attached Site Photos ({photos.length})
                </h3>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {photos.map((photo, idx) => (
                  <div
                    key={photo.id}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-2"
                  >
                    <div className="h-28 w-full overflow-hidden rounded-lg bg-white flex items-center justify-center">
                      <img
                        src={photo.base64}
                        alt={photo.caption || `Site photo ${idx + 1}`}
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                    {photo.caption && (
                      <p className="mt-1.5 text-[11px] font-medium text-slate-700 line-clamp-2">
                        {photo.caption}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Online Payment Link & Methods */}
          <section className="card-surface p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Customer Payment Link &amp; Options
                </h3>
              </div>
              <button
                type="button"
                onClick={onGoToPaymentSettings}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
              >
                <Settings className="h-3.5 w-3.5" />
                Default Settings
              </button>
            </div>

            {isPaid ? (
              <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5">
                This invoice is marked <strong>Paid</strong> — payment links &amp; QR codes are hidden on the PDF and email so your customer won&rsquo;t accidentally pay twice.
              </p>
            ) : (
              <div className="space-y-3.5">
                <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 cursor-pointer">
                  <span className="text-xs font-semibold text-slate-800">
                    Include &ldquo;How to Pay&rdquo; link, QR code &amp; e-Transfer on PDF and email
                  </span>
                  <input
                    type="checkbox"
                    checked={invoice.includePaymentOptions !== false}
                    onChange={(e) =>
                      onUpdateInvoice({
                        ...invoice,
                        includePaymentOptions: e.target.checked,
                        updatedAt: new Date().toISOString(),
                      })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 shrink-0"
                  />
                </label>

                {payment.enabled && (
                  <>
                    {/* Active Resolved Link Preview */}
                    {payment.resolvedUrl ? (
                      <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-3.5 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-900">
                            <QrCode className="h-3.5 w-3.5 text-blue-600" />
                            {payment.linkLabel}
                            {payment.showQr && (
                              <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                                QR on PDF
                              </span>
                            )}
                            {payment.isPaypalAutoAmountApplied && (
                              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                                Auto-Amount
                              </span>
                            )}
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await navigator.clipboard.writeText(payment.resolvedUrl);
                                  setPayLinkCopied(true);
                                  setTimeout(() => setPayLinkCopied(false), 2000);
                                } catch {
                                  // ignore clipboard failures
                                }
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-white border border-blue-200 px-2.5 py-1 text-[11px] font-semibold text-blue-800 hover:bg-blue-100/60"
                            >
                              {payLinkCopied ? (
                                <>
                                  <Check className="h-3 w-3 text-emerald-600" />
                                  Copied
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3" />
                                  Copy Link
                                </>
                              )}
                            </button>
                            <a
                              href={payment.resolvedUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-blue-700"
                            >
                              Test Link
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>
                        </div>
                        <p className="font-mono text-[11px] text-slate-700 break-all">
                          {payment.resolvedUrl}
                        </p>
                      </div>
                    ) : !payment.eTransferEmail && !payment.paymentInstructions ? (
                      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3.5 py-3 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
                        <span>
                          No default payment link or e-Transfer set yet. Add one in Settings or paste a custom link below.
                        </span>
                        <button
                          type="button"
                          onClick={onGoToPaymentSettings}
                          className="font-bold text-blue-700 hover:underline"
                        >
                          Set Up Payments &rarr;
                        </button>
                      </div>
                    ) : null}

                    {payment.eTransferEmail && (
                      <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
                        <span className="font-semibold text-slate-900">
                          Interac e-Transfer:
                        </span>{' '}
                        <span className="font-mono">{payment.eTransferEmail}</span>
                        {payment.paymentInstructions && (
                          <p className="mt-1 text-[11px] text-slate-500">
                            {payment.paymentInstructions}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Per-Invoice Custom Payment Link Override */}
                    <div>
                      <label
                        htmlFor="invoice-custom-pay-link"
                        className="label-text text-[11px]"
                      >
                        Custom Payment Link for This Invoice Only (Optional — overrides default)
                      </label>
                      <input
                        id="invoice-custom-pay-link"
                        type="url"
                        value={invoice.paymentLinkOverride || ''}
                        onChange={(e) =>
                          onUpdateInvoice({
                            ...invoice,
                            paymentLinkOverride: e.target.value,
                            updatedAt: new Date().toISOString(),
                          })
                        }
                        placeholder="Paste a job-specific Stripe / Square checkout link..."
                        className={`input-field font-mono text-xs ${
                          !customLinkValid ? 'border-rose-400 focus:border-rose-500' : ''
                        }`}
                      />
                      {!customLinkValid && (
                        <p className="mt-1 text-[11px] font-medium text-rose-600">
                          Enter a valid https:// payment link.
                        </p>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}
          </section>

          {/* Editable Payment Notes & Reusable Terms Snippets */}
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
            <TermsSnippetsBar
              notes={notesDraft}
              savedTerms={business.savedTerms}
              onChangeNotes={(next) => {
                setNotesDraft(next);
                handleSaveNotes(next);
              }}
              onAddSnippet={onAddTermSnippet}
              onManageTerms={onManageTerms}
            />
            <textarea
              id="invoice-notes-editor"
              rows={3}
              value={notesDraft}
              onChange={(e) => setNotesDraft(e.target.value)}
              onBlur={() => handleSaveNotes()}
              className="input-field resize-y"
            />
          </section>
        </div>

        {/* Right Summary Card */}
        <aside className="card-surface p-5 sm:p-6 space-y-4 lg:sticky lg:top-24">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Invoice Summary ({invoice.currency})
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
            {totals.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>
                  Discount
                  {invoice.discountType === 'percent'
                    ? ` (${invoice.discountValue}%)`
                    : ''}
                </span>
                <span className="font-mono font-semibold">
                  &minus;{formatMoney(totals.discountAmount, invoice.currency)}
                </span>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <span>
                {totals.taxInclusive
                  ? `Includes ${invoice.taxLabel} (${invoice.taxRate}%)`
                  : `${invoice.taxLabel} (${invoice.taxRate}%)`}
              </span>
              <span className="font-mono font-semibold text-slate-900">
                {formatMoney(totals.taxAmount, invoice.currency)}
              </span>
            </div>

            {!isPaid && totals.amountPaid > 0 && (
              <>
                <div className="flex justify-between text-slate-700 font-semibold border-t border-slate-200 pt-2">
                  <span>Invoice Total</span>
                  <span className="font-mono">
                    {formatMoney(totals.total, invoice.currency)}
                  </span>
                </div>
                <div className="flex justify-between text-emerald-700">
                  <span>Deposit / Paid</span>
                  <span className="font-mono font-semibold">
                    &minus;{formatMoney(totals.amountPaid, invoice.currency)}
                  </span>
                </div>
              </>
            )}

            <div className="flex items-center justify-between border-t-2 border-blue-600/20 pt-3 gap-2">
              <span className="text-sm font-extrabold uppercase tracking-wide text-slate-900">
                {isPaid ? 'Total Paid' : 'Balance Due'}
              </span>
              <span
                className={`font-mono text-xl sm:text-2xl font-extrabold whitespace-nowrap ${
                  isPaid ? 'text-emerald-700' : 'text-blue-700'
                }`}
              >
                {formatMoney(
                  isPaid ? totals.total : totals.balanceDue,
                  invoice.currency,
                  true
                )}
              </span>
            </div>
          </div>

          {/* Quick Deposit / Partial Payment Entry */}
          {!isPaid && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 space-y-1.5">
              <label
                htmlFor="invoice-detail-deposit-input"
                className="block text-[11px] font-bold uppercase tracking-wider text-slate-600"
              >
                Deposit / Partial Payment ({invoice.currency})
              </label>
              <input
                id="invoice-detail-deposit-input"
                type="number"
                min="0"
                max={totals.total}
                step="0.01"
                value={invoice.amountPaid || ''}
                onChange={(e) => {
                  const val = Math.max(0, parseFloat(e.target.value) || 0);
                  onUpdateInvoice({
                    ...invoice,
                    amountPaid: Math.min(totals.total, val),
                    updatedAt: new Date().toISOString(),
                  });
                }}
                placeholder="0.00"
                className="input-field py-2 text-xs font-mono"
              />
            </div>
          )}

          <div className="pt-1 space-y-2.5">
            <button
              type="button"
              onClick={() => onOpenEmail(invoice)}
              className="w-full btn-primary py-3"
            >
              <Mail className="h-4 w-4" />
              Send by Email
            </button>

            <button
              type="button"
              onClick={() => onOpenShare(invoice)}
              className="w-full btn-secondary py-2.5 border-emerald-200 text-emerald-800 bg-emerald-50/70 hover:bg-emerald-100"
            >
              <MessageSquare className="h-4 w-4" />
              Text / WhatsApp Share
            </button>

            <button
              type="button"
              onClick={() => onTogglePaid(invoice.id)}
              className={
                isPaid
                  ? 'w-full btn-secondary py-3'
                  : 'w-full btn-emerald py-3'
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

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={isGeneratingPdf || isGeneratingImage}
                className="btn-secondary py-3 text-xs sm:text-sm"
              >
                {isGeneratingPdf ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4 text-blue-600" />
                )}
                PDF
              </button>

              <button
                type="button"
                onClick={() => handleShareImage(isPaid)}
                disabled={isGeneratingImage || isGeneratingPdf}
                className="btn-secondary py-3 text-xs sm:text-sm border-indigo-200 text-indigo-800 bg-indigo-50/60 hover:bg-indigo-100"
              >
                {isGeneratingImage ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ImageIcon className="h-4 w-4 text-indigo-600" />
                )}
                {isPaid ? 'Receipt PNG' : 'Image PNG'}
              </button>
            </div>
          </div>

          {/* Verify Totals & Payment Disclaimer */}
          <div className="rounded-xl border border-amber-200/90 bg-amber-50/75 p-3 text-[11px] text-amber-950 leading-relaxed">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <strong>Verify before sending:</strong> Confirm all prices, tax rates, currency, totals, and payment links. TabTally does not process payments.{' '}
                <button
                  type="button"
                  onClick={onOpenDisclaimer}
                  className="font-bold underline hover:text-amber-700"
                >
                  Disclaimer
                </button>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
