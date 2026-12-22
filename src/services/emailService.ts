import type { BusinessProfile, Invoice, Quote } from '../types';
import {
  calculateTotals,
  formatDisplayDate,
  formatMoney,
  getEffectiveInvoiceStatus,
  roundCurrency,
} from '../utils/calculations';
import { resolveInvoicePayment } from '../utils/paymentLinks';
import { generatePdfArtifact } from './pdfGenerator';

export interface EmailDraft {
  to: string;
  subject: string;
  body: string;
}

export function buildDefaultEmailDraft(
  kind: 'quote' | 'invoice',
  doc: Quote | Invoice,
  business: BusinessProfile
): EmailDraft {
  const isQuote = kind === 'quote';
  const docLabel = isQuote
    ? (doc as Quote).docType === 'Estimate'
      ? 'Estimate'
      : 'Quote'
    : 'Invoice';
  const totals = calculateTotals(doc.items, doc.taxRate);
  const senderName = business.name || 'TabTally';
  const dateLabel = isQuote ? 'Valid Until' : 'Due Date';
  const secondaryDate = isQuote
    ? (doc as Quote).validUntil
    : (doc as Invoice).dueDate;

  const itemLines = doc.items
    .map((item) => {
      const amt = roundCurrency(item.quantity * item.unitPrice);
      return `• ${item.description} (${item.quantity} × ${formatMoney(
        item.unitPrice,
        doc.currency
      )}) — ${formatMoney(amt, doc.currency)}`;
    })
    .join('\n');

  const photoNote =
    Array.isArray(doc.photos) && doc.photos.length > 0
      ? `\n(${doc.photos.length} job-site photo${doc.photos.length === 1 ? '' : 's'} included in the attached PDF.)\n`
      : '';

  // Build "How to Pay" block for unpaid invoices when configured
  let paymentSection = '';
  if (!isQuote && getEffectiveInvoiceStatus(doc as Invoice) !== 'Paid') {
    const payment = resolveInvoicePayment(doc as Invoice, business, totals.total);
    if (payment.hasAnyMethod) {
      const lines: string[] = ['How to Pay:'];
      if (payment.resolvedUrl) {
        lines.push(`${payment.linkLabel}: ${payment.resolvedUrl}`);
      }
      if (payment.eTransferEmail) {
        lines.push(
          `Interac e-Transfer: ${payment.eTransferEmail} (please include #${doc.number} in the memo)`
        );
      }
      if (payment.paymentInstructions) {
        lines.push(payment.paymentInstructions);
      }
      paymentSection = `\n${lines.join('\n')}\n`;
    }
  }

  const subject = `${docLabel} #${doc.number} from ${senderName} — ${formatMoney(
    totals.total,
    doc.currency,
    true
  )}`;

  const body = [
    `Hi ${doc.clientName || 'there'},`,
    '',
    `Please find your ${docLabel.toLowerCase()} (#${doc.number}) from ${senderName} below${
      isQuote ? ' for your review and approval' : ''
    }.`,
    '',
    `${docLabel} #: ${doc.number}`,
    `Issue Date: ${formatDisplayDate(doc.issueDate)}`,
    `${dateLabel}: ${formatDisplayDate(secondaryDate)}`,
    doc.serviceAddress ? `Location: ${doc.serviceAddress}` : '',
    '',
    'Summary of Items:',
    itemLines,
    '',
    `Subtotal: ${formatMoney(totals.subtotal, doc.currency)}`,
    `${doc.taxLabel || 'Tax'} (${doc.taxRate}%): ${formatMoney(
      totals.taxAmount,
      doc.currency
    )}`,
    `Total: ${formatMoney(totals.total, doc.currency, true)}`,
    paymentSection,
    photoNote,
    doc.notes ? `Notes: ${doc.notes}\n` : '',
    'Please reply to this email if you have any questions or would like to proceed.',
    '',
    'Best regards,',
    senderName,
    business.phone || '',
    business.email || '',
  ]
    .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
    .join('\n')
    .trim();

  return {
    to: doc.clientEmail || '',
    subject,
    body,
  };
}

export type EmailSendResult =
  | { mode: 'native-android'; filename: string }
  | { mode: 'web-share'; filename: string }
  | { mode: 'mailto'; filename?: string };

export async function sendDocumentByEmail(options: {
  kind: 'quote' | 'invoice';
  doc: Quote | Invoice;
  business: BusinessProfile;
  isPro: boolean;
  to: string;
  subject: string;
  body: string;
  includePdf: boolean;
  includePhotos: boolean;
  preferNativeWebShare?: boolean;
}): Promise<EmailSendResult> {
  const { isNativeAndroid, emailNativeFile } = await import('./nativeShare');

  let artifact: Awaited<ReturnType<typeof generatePdfArtifact>> | null = null;
  if (options.includePdf) {
    artifact = await generatePdfArtifact({
      kind: options.kind,
      doc: options.doc,
      business: options.business,
      isPro: options.isPro,
      includePhotos: options.includePhotos,
    });
  }

  // 1. Native Android (Capacitor): Launch email app with PDF already attached via FileProvider!
  if (isNativeAndroid()) {
    await emailNativeFile({
      to: options.to.trim(),
      subject: options.subject,
      body: options.body,
      filename: artifact?.filename,
      base64Data: artifact?.base64Data,
      mimeType: 'application/pdf',
    });
    return { mode: 'native-android', filename: artifact?.filename || '' };
  }

  // 2. Mobile Browser Web Share API with file attachment (when explicitly chosen and supported)
  if (
    options.preferNativeWebShare &&
    artifact &&
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof File !== 'undefined'
  ) {
    const file = new File([artifact.blob], artifact.filename, {
      type: 'application/pdf',
    });
    const shareData = {
      title: options.subject,
      text: options.body,
      files: [file],
    };
    if (
      typeof navigator.canShare === 'function' &&
      navigator.canShare(shareData)
    ) {
      await navigator.share(shareData);
      return { mode: 'web-share', filename: artifact.filename };
    }
  }

  // 3. Standard Web / Desktop: Download the PDF (ready to drop into the email) and open mailto:
  if (artifact) {
    const url = URL.createObjectURL(artifact.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = artifact.filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  const params = new URLSearchParams();
  params.set('subject', options.subject);
  params.set('body', options.body);
  // URLSearchParams encodes spaces as '+', which some desktop mail clients render literally; use %20
  const query = params.toString().replace(/\+/g, '%20');
  const mailtoUrl = `mailto:${encodeURIComponent(options.to.trim())}?${query}`;
  window.location.href = mailtoUrl;

  return { mode: 'mailto', filename: artifact?.filename };
}
