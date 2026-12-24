import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  Copy,
  CreditCard,
  FileText,
  Loader2,
  Mail,
  Send,
  Share2,
  X,
} from 'lucide-react';
import type { BusinessProfile, Invoice, Quote } from '../types';
import {
  buildDefaultEmailDraft,
  sendDocumentByEmail,
  type EmailDraftMode,
  type EmailSendResult,
} from '../services/emailService';
import {
  calculateTotals,
  formatMoney,
  getEffectiveInvoiceStatus,
} from '../utils/calculations';
import { resolveInvoicePayment } from '../utils/paymentLinks';

interface SendEmailModalProps {
  isOpen: boolean;
  kind: 'quote' | 'invoice';
  doc: Quote | Invoice | null;
  mode?: EmailDraftMode;
  asReceipt?: boolean;
  business: BusinessProfile;
  isPro: boolean;
  onClose: () => void;
  onSent: (result: EmailSendResult, markAsSent: boolean) => void;
  onOpenDisclaimer: () => void;
}

export function SendEmailModal({
  isOpen,
  kind,
  doc,
  mode,
  asReceipt = false,
  business,
  isPro,
  onClose,
  onSent,
  onOpenDisclaimer,
}: SendEmailModalProps) {
  const effectiveMode: EmailDraftMode = mode || (asReceipt ? 'receipt' : 'default');
  const [to, setTo] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [includePdf, setIncludePdf] = useState(true);
  const [includePhotos, setIncludePhotos] = useState(true);
  const [markAsSent, setMarkAsSent] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen || !doc) return;
    const draft = buildDefaultEmailDraft(kind, doc, business, effectiveMode);
    setTo(draft.to);
    setSubject(draft.subject);
    setBody(draft.body);
    setIncludePdf(true);
    setIncludePhotos(true);
    setMarkAsSent(kind === 'quote' && (doc as Quote).status === 'Draft');
    setError('');
    setCopied(false);
  }, [isOpen, kind, doc, business, effectiveMode]);

  if (!isOpen || !doc) return null;

  const isQuote = kind === 'quote';
  const isReceipt = !isQuote && effectiveMode === 'receipt';
  const isReminder = !isQuote && effectiveMode === 'reminder';
  const invoicePayment =
    !isQuote && !isReceipt && getEffectiveInvoiceStatus(doc as Invoice) !== 'Paid'
      ? resolveInvoicePayment(
          doc as Invoice,
          business,
          calculateTotals(doc.items, doc.taxRate, {
            discountType: doc.discountType,
            discountValue: doc.discountValue,
            amountPaid: (doc as Invoice).amountPaid,
            taxInclusive: doc.taxInclusive,
          }).balanceDue
        )
      : null;
  const docLabel = isQuote
    ? (doc as Quote).docType === 'Estimate'
      ? 'Estimate'
      : 'Quote'
    : isReceipt
    ? 'Paid Receipt'
    : isReminder
    ? 'Payment Reminder'
    : 'Invoice';
  const photoCount = Array.isArray(doc.photos) ? doc.photos.length : 0;

  const canUseWebShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleSend = async (preferNativeWebShare = false) => {
    if (!preferNativeWebShare && !to.trim()) {
      setError('Please enter a recipient email address.');
      return;
    }
    setError('');
    setIsSending(true);
    try {
      const result = await sendDocumentByEmail({
        kind,
        doc,
        business,
        isPro,
        to,
        subject,
        body,
        includePdf,
        includePhotos,
        asReceipt: isReceipt,
        preferNativeWebShare,
      });
      onSent(result, isQuote && markAsSent);
      onClose();
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        // User cancelled native share sheet
        return;
      }
      setError(
        err instanceof Error
          ? err.message
          : 'Could not open email app. Please try again.'
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(`${subject}\n\n${body}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Could not copy to clipboard in this browser.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-0 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="send-email-modal-title"
    >
      <div className="relative w-full max-w-lg rounded-t-3xl sm:rounded-3xl bg-white shadow-elevated overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50/70 shrink-0">
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-xl text-white ${
                isReceipt
                  ? 'bg-emerald-600'
                  : isReminder
                  ? 'bg-amber-600'
                  : 'bg-blue-600'
              }`}
            >
              <Mail className="h-4 w-4" />
            </div>
            <div>
              <h2
                id="send-email-modal-title"
                className="text-base font-bold text-slate-900"
              >
                {isReminder
                  ? `Send Payment Reminder #${doc.number}`
                  : `Email ${docLabel} #${doc.number}`}
              </h2>
              <p className="text-xs text-slate-500">
                Opens your email app with details &amp; PDF ready to send
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close email dialog"
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="email-to-input" className="label-text">
              Recipient Email (To) *
            </label>
            <input
              id="email-to-input"
              type="email"
              value={to}
              onChange={(e) => {
                setTo(e.target.value);
                if (error) setError('');
              }}
              placeholder="client@example.com"
              className="input-field"
            />
          </div>

          <div>
            <label htmlFor="email-subject-input" className="label-text">
              Subject
            </label>
            <input
              id="email-subject-input"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="input-field"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="email-body-input" className="label-text mb-0">
                Message
              </label>
              <button
                type="button"
                onClick={handleCopyText}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Text
                  </>
                )}
              </button>
            </div>
            <textarea
              id="email-body-input"
              rows={6}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="input-field resize-y text-xs leading-relaxed font-sans"
            />
          </div>

          {/* Options */}
          <div className="space-y-2 rounded-2xl bg-slate-50 border border-slate-200 p-3.5">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                <FileText className="h-4 w-4 text-blue-600 shrink-0" />
                Attach / download branded PDF ({docLabel}-{doc.number.replace(/\D/g, '') || doc.number}.pdf)
              </span>
              <input
                type="checkbox"
                checked={includePdf}
                onChange={(e) => setIncludePdf(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
            </label>

            {includePdf && photoCount > 0 && (
              <label className="flex items-center justify-between gap-3 cursor-pointer pt-1.5 border-t border-slate-200/80">
                <span className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <Camera className="h-4 w-4 text-blue-600 shrink-0" />
                  Include {photoCount} attached job-site photo{photoCount === 1 ? '' : 's'} in PDF
                </span>
                <input
                  type="checkbox"
                  checked={includePhotos}
                  onChange={(e) => setIncludePhotos(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
              </label>
            )}

            {isQuote && (doc as Quote).status === 'Draft' && (
              <label className="flex items-center justify-between gap-3 cursor-pointer pt-1.5 border-t border-slate-200/80">
                <span className="text-xs font-semibold text-slate-700">
                  Automatically mark {docLabel} status as &ldquo;Sent&rdquo;
                </span>
                <input
                  type="checkbox"
                  checked={markAsSent}
                  onChange={(e) => setMarkAsSent(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
              </label>
            )}

            {invoicePayment?.hasAnyMethod && (
              <div className="flex items-center gap-2 pt-1.5 border-t border-slate-200/80 text-xs font-semibold text-emerald-700">
                <CreditCard className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>
                  Payment instructions{invoicePayment.resolvedUrl ? ' & link' : ''} included in email &amp; PDF
                </span>
              </div>
            )}
          </div>

          {/* Pre-Send Tax & Total Verification Strip */}
          {(() => {
            const totals = calculateTotals(doc.items, doc.taxRate, {
              discountType: doc.discountType,
              discountValue: doc.discountValue,
              amountPaid: !isQuote && !isReceipt ? (doc as Invoice).amountPaid : 0,
              taxInclusive: doc.taxInclusive,
            });
            const effectiveAmount =
              !isQuote && !isReceipt && totals.amountPaid > 0
                ? totals.balanceDue
                : totals.total;
            const hasCaution =
              !isReceipt && (Boolean(doc.taxInclusive) || doc.taxRate <= 0);
            const taxSummary =
              doc.taxRate <= 0
                ? '0% Tax (no tax charged)'
                : doc.taxInclusive
                ? `Tax Included in prices (${doc.taxLabel || 'Tax'} ${doc.taxRate}%)`
                : `${doc.taxLabel || 'Tax'} ${doc.taxRate}% added on top`;

            return (
              <div
                id="email-presend-tax-check"
                className={`rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed ${
                  hasCaution
                    ? 'border-amber-300 bg-amber-50 text-amber-950'
                    : 'border-blue-200 bg-blue-50/70 text-blue-950'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold">
                    {doc.currency} &bull; {taxSummary}
                  </span>
                  <span className="font-mono font-extrabold text-sm">
                    {!isQuote && !isReceipt && totals.amountPaid > 0
                      ? 'Balance: '
                      : isReceipt
                      ? 'Paid: '
                      : 'Total: '}
                    {formatMoney(effectiveAmount, doc.currency, true)}
                  </span>
                </div>
                {hasCaution && doc.taxInclusive && doc.taxRate > 0 && (
                  <p className="mt-1 text-[11px] text-amber-900">
                    Double-check that your unit prices already include {doc.taxLabel || 'tax'} so you don&rsquo;t undercharge.
                  </p>
                )}
              </div>
            );
          })()}

          <div className="flex items-start gap-2 rounded-xl border border-amber-200/90 bg-amber-50/75 px-3 py-2.5 text-[11px] text-amber-950 leading-relaxed">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
            <span>
              <strong>Verify before sending:</strong> Please confirm all line items, taxes, currency, totals, and payment links. TabTally does not process payments directly.{' '}
              <button
                type="button"
                onClick={onOpenDisclaimer}
                className="font-bold underline hover:text-amber-700"
              >
                Disclaimer
              </button>
            </span>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="border-t border-slate-200 px-5 sm:px-6 py-4 bg-white flex flex-wrap items-center justify-end gap-2.5 shrink-0">
          <button type="button" onClick={onClose} className="btn-secondary py-2.5">
            Cancel
          </button>

          {canUseWebShare && includePdf && (
            <button
              type="button"
              id="email-modal-share-btn"
              onClick={() => handleSend(true)}
              disabled={isSending}
              className="btn-secondary py-2.5 border-blue-200 text-blue-700 bg-blue-50/70 hover:bg-blue-100"
            >
              <Share2 className="h-4 w-4" />
              Share PDF
            </button>
          )}

          <button
            type="button"
            id="email-modal-send-btn"
            onClick={() => handleSend(false)}
            disabled={isSending}
            className="btn-primary py-2.5 px-5"
          >
            {isSending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            Send Email
          </button>
        </div>
      </div>
    </div>
  );
}
