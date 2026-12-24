import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Camera,
  CheckCircle2,
  CheckSquare,
  Copy,
  Download,
  Edit3,
  FileCheck2,
  Image as ImageIcon,
  Loader2,
  Mail,
  MapPin,
  MessageSquare,
  MoreHorizontal,
  PenTool,
  Phone,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CustomerSignature,
  LineItem,
  PhotoAttachment,
  Quote,
  QuoteStatus,
} from '../types';
import {
  addDaysISO,
  calculateTotals,
  formatDisplayDate,
  formatMoney,
  formatTimestamp,
  roundCurrency,
  todayISO,
} from '../utils/calculations';
import { DocTypeBadge, QuoteStatusBadge, SampleBadge } from './StatusBadge';
import { SignaturePadModal } from './SignaturePadModal';

interface QuoteDetailProps {
  quote: Quote;
  nextInvoiceNumber: string;
  onBack: () => void;
  onEdit: (quote: Quote) => void;
  onDuplicate: (quote: Quote) => void;
  onDelete: (quoteId: string) => void;
  onStatusChange: (quoteId: string, status: QuoteStatus) => void;
  onSaveSignature: (quoteId: string, signature: CustomerSignature | null) => void;
  onDownloadPdf: (quote: Quote) => Promise<void>;
  onShareImage: (quote: Quote) => Promise<void>;
  onOpenEmail: (quote: Quote) => void;
  onOpenShare: (quote: Quote) => void;
  onConvertToInvoice: (
    quote: Quote,
    selectedItems: LineItem[],
    dueDate: string,
    carryPhotos: boolean
  ) => void;
  onViewLinkedInvoice?: (invoiceId: string) => void;
}

export function QuoteDetail({
  quote,
  nextInvoiceNumber,
  onBack,
  onEdit,
  onDuplicate,
  onDelete,
  onStatusChange,
  onSaveSignature,
  onDownloadPdf,
  onShareImage,
  onOpenEmail,
  onOpenShare,
  onConvertToInvoice,
  onViewLinkedInvoice,
}: QuoteDetailProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    () => new Set(quote.items.map((item) => item.id))
  );
  const [dueDate, setDueDate] = useState(() => addDaysISO(todayISO(), 14));
  const [carryPhotos, setCarryPhotos] = useState(true);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [lightboxPhoto, setLightboxPhoto] = useState<PhotoAttachment | null>(null);
  const [signatureModalOpen, setSignatureModalOpen] = useState(false);

  const photos = Array.isArray(quote.photos) ? quote.photos : [];
  const docLabel = quote.docType === 'Estimate' ? 'Estimate' : 'Quote';

  const fullTotals = useMemo(
    () =>
      calculateTotals(quote.items, quote.taxRate, {
        discountType: quote.discountType,
        discountValue: quote.discountValue,
        taxInclusive: quote.taxInclusive,
      }),
    [quote.items, quote.taxRate, quote.discountType, quote.discountValue, quote.taxInclusive]
  );

  const selectedItems = useMemo(
    () => quote.items.filter((item) => selectedIds.has(item.id)),
    [quote.items, selectedIds]
  );

  const selectedTotals = useMemo(
    () =>
      calculateTotals(selectedItems, quote.taxRate, {
        discountType: quote.discountType,
        discountValue: quote.discountValue,
        taxInclusive: quote.taxInclusive,
      }),
    [selectedItems, quote.taxRate, quote.discountType, quote.discountValue, quote.taxInclusive]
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

  const handleImageClick = async () => {
    setMoreMenuOpen(false);
    setIsGeneratingImage(true);
    try {
      await onShareImage(quote);
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const handleConvert = () => {
    if (selectedItems.length === 0) return;
    onConvertToInvoice(quote, selectedItems, dueDate, carryPhotos);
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
            <span className="hidden sm:inline">Back</span>
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 font-mono">
                #{quote.number}
              </h1>
              <DocTypeBadge docType={docLabel} />
              <QuoteStatusBadge status={quote.status} />
              <span className="rounded-md bg-slate-100 border border-slate-200 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-700">
                {quote.currency}
              </span>
              {quote.taxInclusive && quote.taxRate > 0 && (
                <span className="rounded-md bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[11px] font-bold text-indigo-700">
                  Tax Incl.
                </span>
              )}
              {quote.customerSignature && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                  <CheckCircle2 className="h-3 w-3" />
                  Signed
                </span>
              )}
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
            id="quote-send-email-btn"
            onClick={() => onOpenEmail(quote)}
            className="btn-primary px-4 py-2.5"
          >
            <Mail className="h-4 w-4" />
            Email
          </button>
          <button
            type="button"
            id="quote-share-text-btn"
            onClick={() => onOpenShare(quote)}
            className="btn-secondary px-3.5 py-2.5 border-emerald-200 text-emerald-800 bg-emerald-50/70 hover:bg-emerald-100"
          >
            <MessageSquare className="h-4 w-4" />
            Share
          </button>
          <button
            type="button"
            id="quote-download-pdf-btn"
            onClick={handlePdfClick}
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
              id="quote-more-actions-btn"
              onClick={() => setMoreMenuOpen((prev) => !prev)}
              aria-expanded={moreMenuOpen}
              aria-label="More quote actions"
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
                    id="quote-share-image-btn"
                    onClick={handleImageClick}
                    disabled={isGeneratingImage || isGeneratingPdf}
                    className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-800"
                  >
                    <ImageIcon className="h-4 w-4 text-indigo-600" />
                    Share Image (PNG)
                  </button>
                  <button
                    type="button"
                    id="quote-edit-btn"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      onEdit(quote);
                    }}
                    className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <Edit3 className="h-4 w-4 text-slate-500" />
                    Edit {docLabel}
                  </button>
                  <button
                    type="button"
                    id="quote-duplicate-btn"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      onDuplicate(quote);
                    }}
                    className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <Copy className="h-4 w-4 text-slate-500" />
                    Duplicate {docLabel}
                  </button>
                  <div className="my-1 border-t border-slate-100" />
                  <button
                    type="button"
                    id="quote-delete-btn"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      onDelete(quote.id);
                    }}
                    className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-rose-700 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4 text-rose-600" />
                    Delete {docLabel}
                  </button>
                </div>
              </>
            )}
          </div>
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
        {/* Main Column: Client + Selective Line Item Checkboxes + Photos */}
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
                  {docLabel} Status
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

            {/* Full Document Totals Footer */}
            <div className="border-t border-slate-200 bg-slate-50/70 px-5 py-4">
              <div className="ml-auto max-w-xs space-y-1.5 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Full {docLabel} Subtotal</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {formatMoney(fullTotals.subtotal, quote.currency)}
                  </span>
                </div>
                {fullTotals.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>
                      Discount
                      {quote.discountType === 'percent'
                        ? ` (${quote.discountValue}%)`
                        : ''}
                    </span>
                    <span className="font-mono font-semibold">
                      &minus;{formatMoney(fullTotals.discountAmount, quote.currency)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>
                    {quote.taxLabel} ({quote.taxRate}%)
                  </span>
                  <span className="font-mono font-semibold text-slate-900">
                    {formatMoney(fullTotals.taxAmount, quote.currency)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2 font-bold text-slate-900">
                  <span>Full {docLabel} Total</span>
                  <span className="font-mono text-base">
                    {formatMoney(fullTotals.total, quote.currency, true)}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* On-Site Customer Signature & Approval */}
          <section className="card-surface p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <PenTool className="h-4 w-4 text-blue-600" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    On-Site Customer Signature &amp; Approval
                  </h3>
                  <p className="text-xs text-slate-500">
                    Let your customer sign with their finger right on your phone or tablet
                  </p>
                </div>
              </div>

              {quote.customerSignature ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSignatureModalOpen(true)}
                    className="btn-secondary py-1.5 px-3 text-xs"
                  >
                    Re-Sign
                  </button>
                  <button
                    type="button"
                    onClick={() => onSaveSignature(quote.id, null)}
                    className="text-xs font-semibold text-rose-600 hover:underline px-1.5"
                  >
                    Clear
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  id="open-signature-pad-btn"
                  onClick={() => setSignatureModalOpen(true)}
                  className="btn-primary py-2 px-3.5 text-xs"
                >
                  <PenTool className="h-3.5 w-3.5" />
                  Sign &amp; Approve
                </button>
              )}
            </div>

            {quote.customerSignature ? (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="bg-white rounded-xl border border-emerald-200/80 p-2 inline-flex items-center justify-center max-w-[260px]">
                  <img
                    src={quote.customerSignature.dataUrl}
                    alt={`Signature of ${quote.customerSignature.signerName}`}
                    className="max-h-20 w-auto object-contain"
                  />
                </div>
                <div className="text-xs space-y-1">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                    <CheckCircle2 className="h-3 w-3" />
                    Approved &amp; Signed
                  </span>
                  <p className="font-bold text-slate-900 text-sm">
                    {quote.customerSignature.signerName}
                  </p>
                  <p className="text-slate-500">
                    Signed {formatTimestamp(quote.customerSignature.signedAt)} &bull; Included on PDF
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500 bg-slate-50 border border-dashed border-slate-200 rounded-xl px-3.5 py-2.5">
                Not signed yet. Tap <strong>Sign &amp; Approve</strong> while on site to capture customer approval directly onto the PDF.
              </p>
            )}
          </section>

          {/* Attached Job Site Photos */}
          {photos.length > 0 && (
            <section className="card-surface p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Camera className="h-4 w-4 text-blue-600" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Job Site Photos ({photos.length})
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => onEdit(quote)}
                  className="text-xs font-semibold text-blue-700 hover:underline"
                >
                  Manage Photos
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {photos.map((photo, idx) => (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => setLightboxPhoto(photo)}
                    className="group rounded-xl border border-slate-200 bg-slate-50 p-2 text-left hover:border-blue-300 transition-colors"
                  >
                    <div className="h-28 w-full overflow-hidden rounded-lg bg-white flex items-center justify-center">
                      <img
                        src={photo.base64}
                        alt={photo.caption || `Site photo ${idx + 1}`}
                        className="max-h-full max-w-full object-contain group-hover:scale-[1.03] transition-transform"
                      />
                    </div>
                    {photo.caption && (
                      <p className="mt-1.5 text-[11px] font-medium text-slate-700 line-clamp-2">
                        {photo.caption}
                      </p>
                    )}
                  </button>
                ))}
              </div>
            </section>
          )}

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
              Creates <span className="font-mono font-bold text-slate-700">#{nextInvoiceNumber}</span> in{' '}
              <span className="font-mono font-bold text-slate-700">{quote.currency}</span> with only the checked items.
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

          {photos.length > 0 && (
            <label className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 cursor-pointer">
              <span className="text-xs font-semibold text-slate-700">
                Copy {photos.length} site photo{photos.length === 1 ? '' : 's'} to invoice
              </span>
              <input
                type="checkbox"
                checked={carryPhotos}
                onChange={(e) => setCarryPhotos(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
            </label>
          )}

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
            {selectedTotals.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>
                  Discount
                  {quote.discountType === 'percent'
                    ? ` (${quote.discountValue}%)`
                    : ''}
                </span>
                <span className="font-mono font-semibold">
                  &minus;{formatMoney(selectedTotals.discountAmount, quote.currency)}
                </span>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <span>
                {selectedTotals.taxInclusive
                  ? `Includes ${quote.taxLabel} (${quote.taxRate}%)`
                  : `${quote.taxLabel} (${quote.taxRate}%)`}
              </span>
              <span className="font-mono font-semibold text-slate-900">
                {formatMoney(selectedTotals.taxAmount, quote.currency)}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-slate-200 pt-2.5 gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                New Invoice Total
              </span>
              <span
                id="selected-invoice-total"
                className="font-mono text-lg sm:text-xl font-extrabold text-emerald-700 whitespace-nowrap"
              >
                {formatMoney(selectedTotals.total, quote.currency, true)}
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

      {/* Customer Signature Modal */}
      <SignaturePadModal
        isOpen={signatureModalOpen}
        docLabel={docLabel}
        docNumber={quote.number}
        totalFormatted={formatMoney(fullTotals.total, quote.currency, true)}
        defaultSignerName={quote.customerSignature?.signerName || quote.clientName}
        onClose={() => setSignatureModalOpen(false)}
        onSave={(sig) => onSaveSignature(quote.id, sig)}
      />

      {/* Photo Lightbox */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4"
          onClick={() => setLightboxPhoto(null)}
        >
          <div
            className="relative max-w-2xl w-full rounded-2xl bg-white p-3 space-y-2 shadow-elevated"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxPhoto(null)}
              aria-label="Close photo preview"
              className="absolute top-3 right-3 rounded-xl bg-slate-900/75 p-2 text-white hover:bg-slate-900"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={lightboxPhoto.base64}
              alt={lightboxPhoto.caption || 'Job site photo'}
              className="max-h-[75vh] w-full rounded-xl object-contain bg-slate-100"
            />
            {lightboxPhoto.caption && (
              <p className="px-2 pb-1 text-sm font-semibold text-slate-800">
                {lightboxPhoto.caption}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
