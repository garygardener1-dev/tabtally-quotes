import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  FileText,
  Image as ImageIcon,
  Loader2,
  MessageSquare,
  Share2,
  Smartphone,
  X,
} from 'lucide-react';
import type { BusinessProfile, Invoice, Quote } from '../types';
import {
  calculateTotals,
  formatDisplayDate,
  formatMoney,
  getEffectiveInvoiceStatus,
} from '../utils/calculations';
import { resolveInvoicePayment } from '../utils/paymentLinks';
import {
  generateAndShareImage,
  generatePdfArtifact,
} from '../services/pdfGenerator';

interface ShareMessageModalProps {
  isOpen: boolean;
  kind: 'quote' | 'invoice';
  doc: Quote | Invoice | null;
  business: BusinessProfile;
  isPro: boolean;
  onClose: () => void;
  onShared: (message: string) => void;
}

function buildCompactShareText(
  kind: 'quote' | 'invoice',
  doc: Quote | Invoice,
  business: BusinessProfile
): string {
  const isQuote = kind === 'quote';
  const docLabel = isQuote
    ? (doc as Quote).docType === 'Estimate'
      ? 'Estimate'
      : 'Quote'
    : 'Invoice';
  const sender = business.name || 'TabTally';
  const totals = calculateTotals(doc.items, doc.taxRate, {
    discountType: doc.discountType,
    discountValue: doc.discountValue,
    amountPaid: !isQuote ? (doc as Invoice).amountPaid : 0,
    taxInclusive: doc.taxInclusive,
  });

  const lines: string[] = [
    `Hi ${doc.clientName || 'there'}, here is your ${docLabel} #${doc.number} from ${sender}:`,
  ];

  if (!isQuote) {
    const inv = doc as Invoice;
    const isPaid = getEffectiveInvoiceStatus(inv) === 'Paid';
    if (isPaid) {
      lines.push(`Total Paid: ${formatMoney(totals.total, doc.currency, true)} (PAID)`);
    } else if (totals.amountPaid > 0) {
      lines.push(`Total: ${formatMoney(totals.total, doc.currency, true)}`);
      lines.push(`Paid / Deposit: -${formatMoney(totals.amountPaid, doc.currency)}`);
      lines.push(`Balance Due: ${formatMoney(totals.balanceDue, doc.currency, true)}`);
      lines.push(`Due Date: ${formatDisplayDate(inv.dueDate)}`);
    } else {
      lines.push(`Balance Due: ${formatMoney(totals.total, doc.currency, true)}`);
      lines.push(`Due Date: ${formatDisplayDate(inv.dueDate)}`);
    }

    if (!isPaid) {
      const payment = resolveInvoicePayment(inv, business, totals.balanceDue);
      if (payment.hasAnyMethod) {
        if (payment.resolvedUrl) {
          lines.push(`${payment.linkLabel}: ${payment.resolvedUrl}`);
        }
        if (payment.eTransferEmail) {
          lines.push(
            `e-Transfer: ${payment.eTransferEmail} (Ref #${doc.number})`
          );
        }
      }
    }
  } else {
    const q = doc as Quote;
    lines.push(`Total: ${formatMoney(totals.total, doc.currency, true)}`);
    lines.push(`Valid Until: ${formatDisplayDate(q.validUntil)}`);
    lines.push('Reply here if you have any questions or would like to approve!');
  }

  return lines.join('\n');
}

export function ShareMessageModal({
  isOpen,
  kind,
  doc,
  business,
  isPro,
  onClose,
  onShared,
}: ShareMessageModalProps) {
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);
  const [isSharingPdf, setIsSharingPdf] = useState(false);
  const [isSharingImage, setIsSharingImage] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen || !doc) return;
    setPhone(doc.clientPhone || '');
    setMessage(buildCompactShareText(kind, doc, business));
    setCopied(false);
    setError('');
  }, [isOpen, kind, doc, business]);

  if (!isOpen || !doc) return null;

  const isQuote = kind === 'quote';
  const docLabel = isQuote
    ? (doc as Quote).docType === 'Estimate'
      ? 'Estimate'
      : 'Quote'
    : 'Invoice';

  const cleanPhoneDigits = phone.replace(/[^\d+]/g, '');
  const whatsappDigits = phone.replace(/\D/g, '');

  const handleOpenSms = () => {
    const encoded = encodeURIComponent(message);
    const isIos =
      typeof navigator !== 'undefined' &&
      /iPad|iPhone|iPod/.test(navigator.userAgent);
    const sep = isIos ? '&' : '?';
    const target = cleanPhoneDigits ? `sms:${cleanPhoneDigits}` : 'sms:';
    window.location.href = `${target}${sep}body=${encoded}`;
    onShared('Opened your text messaging app with the summary ready to send.');
    onClose();
  };

  const handleOpenWhatsApp = () => {
    const encoded = encodeURIComponent(message);
    const url = whatsappDigits
      ? `https://wa.me/${whatsappDigits}?text=${encoded}`
      : `https://wa.me/?text=${encoded}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    onShared('Opened WhatsApp with the message ready to send.');
    onClose();
  };

  const handleShareNativeText = async () => {
    setError('');
    try {
      const { isNativeAndroid, shareNativeText } = await import(
        '../services/nativeShare'
      );
      if (isNativeAndroid()) {
        await shareNativeText({
          text: message,
          title: `${docLabel} #${doc.number}`,
        });
        onShared(`Shared ${docLabel} #${doc.number} text.`);
        onClose();
        return;
      }

      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({
          title: `${docLabel} #${doc.number}`,
          text: message,
        });
        onShared(`Shared ${docLabel} #${doc.number} summary.`);
        onClose();
        return;
      }

      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      onShared('Copied message to clipboard — paste into SMS or WhatsApp.');
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setError('Could not share text. Try Copy Message instead.');
    }
  };

  const handleSharePdf = async () => {
    setError('');
    setIsSharingPdf(true);
    try {
      const artifact = await generatePdfArtifact({
        kind,
        doc,
        business,
        isPro,
      });

      const { isNativeAndroid, shareNativeFile } = await import(
        '../services/nativeShare'
      );
      if (isNativeAndroid()) {
        await shareNativeFile({
          filename: artifact.filename,
          base64Data: artifact.base64Data,
          mimeType: 'application/pdf',
          title: `${docLabel} #${doc.number}`,
        });
        onShared(`Opened share sheet with ${artifact.filename}.`);
        onClose();
        return;
      }

      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof File !== 'undefined'
      ) {
        const file = new File([artifact.blob], artifact.filename, {
          type: 'application/pdf',
        });
        const shareData = {
          title: `${docLabel} #${doc.number}`,
          text: message,
          files: [file],
        };
        if (
          typeof navigator.canShare === 'function' &&
          navigator.canShare(shareData)
        ) {
          await navigator.share(shareData);
          onShared(`Shared ${artifact.filename} cleanly.`);
          onClose();
          return;
        }
      }

      // Desktop fallback: download PDF & copy text
      const url = URL.createObjectURL(artifact.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = artifact.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      try {
        await navigator.clipboard.writeText(message);
      } catch {
        // ignore clipboard failure
      }
      onShared(`Downloaded ${artifact.filename} and copied text summary.`);
      onClose();
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setError(
        err instanceof Error ? err.message : 'Unable to generate PDF to share.'
      );
    } finally {
      setIsSharingPdf(false);
    }
  };

  const handleShareImage = async () => {
    setError('');
    setIsSharingImage(true);
    try {
      const result = await generateAndShareImage(
        {
          kind,
          doc,
          business,
          isPro,
        },
        message
      );
      if (result.method === 'download') {
        try {
          await navigator.clipboard.writeText(message);
        } catch {
          // ignore clipboard failure
        }
        onShared(`Saved ${result.filename} — drop it straight into WhatsApp or SMS!`);
      } else {
        onShared(`Opened share sheet with ${result.filename}.`);
      }
      onClose();
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setError(
        err instanceof Error ? err.message : 'Unable to generate PNG image to share.'
      );
    } finally {
      setIsSharingImage(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Could not copy message to clipboard.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-0 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-message-modal-title"
    >
      <div className="relative w-full max-w-lg rounded-t-3xl sm:rounded-3xl bg-white shadow-elevated overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50/80 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <MessageSquare className="h-4 w-4" />
            </div>
            <div>
              <h2
                id="share-message-modal-title"
                className="text-base font-extrabold text-slate-900"
              >
                Text / Share {docLabel} #{doc.number}
              </h2>
              <p className="text-xs text-slate-500">
                Send via SMS, WhatsApp, crisp PNG image, or PDF file
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="share-phone-input" className="label-text">
              Customer Mobile Phone (Optional — pre-fills SMS / WhatsApp)
            </label>
            <input
              id="share-phone-input"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1 (416) 555-0199"
              className="input-field"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="share-message-textarea" className="label-text mb-0">
                Message Preview
              </label>
              <button
                type="button"
                onClick={handleCopy}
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
                    Copy Message
                  </>
                )}
              </button>
            </div>
            <textarea
              id="share-message-textarea"
              rows={6}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="input-field resize-y text-xs leading-relaxed"
            />
          </div>

          {/* 1-Tap Channels */}
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              id="share-via-sms-btn"
              onClick={handleOpenSms}
              className="btn-primary py-3 text-xs sm:text-sm"
            >
              <Smartphone className="h-4 w-4" />
              Text (SMS)
            </button>

            <button
              type="button"
              id="share-via-whatsapp-btn"
              onClick={handleOpenWhatsApp}
              className="btn-emerald py-3 text-xs sm:text-sm"
            >
              <MessageSquare className="h-4 w-4" />
              WhatsApp
            </button>

            <button
              type="button"
              id="share-image-direct-btn"
              onClick={handleShareImage}
              disabled={isSharingImage || isSharingPdf}
              className="btn-secondary py-2.5 text-xs sm:text-sm border-indigo-200 text-indigo-800 bg-indigo-50/70 hover:bg-indigo-100"
            >
              {isSharingImage ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ImageIcon className="h-4 w-4" />
              )}
              Share Image (PNG)
            </button>

            <button
              type="button"
              id="share-pdf-direct-btn"
              onClick={handleSharePdf}
              disabled={isSharingPdf || isSharingImage}
              className="btn-secondary py-2.5 text-xs sm:text-sm border-blue-200 text-blue-700 bg-blue-50/70 hover:bg-blue-100"
            >
              {isSharingPdf ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileText className="h-4 w-4" />
              )}
              Share PDF File
            </button>

            <button
              type="button"
              id="share-native-text-btn"
              onClick={handleShareNativeText}
              className="col-span-2 btn-secondary py-2.5 text-xs sm:text-sm"
            >
              <Share2 className="h-4 w-4 text-slate-600" />
              Share Summary via More Apps…
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
