import type { BusinessProfile, Invoice, Quote } from '../types';
import {
  calculateTotals,
  daysOverdue,
  formatDisplayDate,
  formatMoney,
  formatTimestamp,
  getEffectiveInvoiceStatus,
  roundCurrency,
} from '../utils/calculations';
import { getDocTranslations, normalizeDocLanguage } from '../utils/docLanguages';
import { resolveInvoicePayment } from '../utils/paymentLinks';
import { generatePdfArtifact } from './pdfGenerator';

export interface EmailDraft {
  to: string;
  subject: string;
  body: string;
}

export type EmailDraftMode = 'default' | 'receipt' | 'reminder';

export function buildDefaultEmailDraft(
  kind: 'quote' | 'invoice',
  doc: Quote | Invoice,
  business: BusinessProfile,
  modeOrReceipt: EmailDraftMode | boolean = 'default'
): EmailDraft {
  const mode: EmailDraftMode =
    typeof modeOrReceipt === 'boolean'
      ? modeOrReceipt
        ? 'receipt'
        : 'default'
      : modeOrReceipt;

  const isQuote = kind === 'quote';
  const isReceipt = !isQuote && mode === 'receipt';
  const isReminder = !isQuote && mode === 'reminder';

  const effectiveLang = normalizeDocLanguage(
    doc.language || business.docStyle?.defaultLanguage
  );
  const t = getDocTranslations(effectiveLang);

  const docLabel = isQuote
    ? (doc as Quote).docType === 'Estimate'
      ? t.estimateLabel
      : t.quoteLabel
    : isReceipt
    ? t.receiptLabel
    : t.invoiceLabel;

  const isPaidInvoice =
    !isQuote && (getEffectiveInvoiceStatus(doc as Invoice) === 'Paid' || isReceipt);
  const totals = calculateTotals(doc.items, doc.taxRate, {
    discountType: doc.discountType,
    discountValue: doc.discountValue,
    amountPaid: !isQuote && !isPaidInvoice ? (doc as Invoice).amountPaid : 0,
    taxInclusive: doc.taxInclusive,
  });
  const senderName = business.name || 'TabTally';
  const dateLabel = isQuote ? t.validUntil : isReceipt ? t.paidOn : t.dueDate;
  const secondaryDate = isQuote
    ? (doc as Quote).validUntil
    : (doc as Invoice).dueDate;
  const secondaryDateDisplay = isReceipt
    ? (doc as Invoice).paidAt
      ? formatTimestamp((doc as Invoice).paidAt!)
      : formatDisplayDate(doc.issueDate)
    : formatDisplayDate(secondaryDate);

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
      ? `\n(${t.photoNotice(doc.photos.length)})\n`
      : '';

  // Build "How to Pay" block for unpaid invoices when configured (using remaining Balance Due!)
  let paymentSection = '';
  if (!isQuote && !isPaidInvoice) {
    const payment = resolveInvoicePayment(
      doc as Invoice,
      business,
      totals.balanceDue
    );
    if (payment.hasAnyMethod) {
      const lines: string[] = [`${t.howToPay}:`];
      if (payment.resolvedUrl) {
        lines.push(`${payment.linkLabel}: ${payment.resolvedUrl}`);
      }
      if (payment.eTransferEmail) {
        lines.push(
          `Interac e-Transfer: ${payment.eTransferEmail} (#${doc.number})`
        );
      }
      if (payment.paymentInstructions) {
        lines.push(payment.paymentInstructions);
      }
      paymentSection = `\n${lines.join('\n')}\n`;
    }
  }

  const displayAmount =
    !isQuote && !isPaidInvoice && totals.amountPaid > 0
      ? totals.balanceDue
      : totals.total;
  const formattedDisplayAmount = formatMoney(displayAmount, doc.currency, true);

  if (isReminder) {
    const overdueDays = daysOverdue((doc as Invoice).dueDate);
    const subject =
      overdueDays > 0
        ? t.reminderSubjectOverdue(
            doc.number,
            senderName,
            formattedDisplayAmount,
            overdueDays
          )
        : t.reminderSubjectUpcoming(doc.number, senderName, formattedDisplayAmount);

    const intro =
      overdueDays > 0
        ? t.reminderIntroOverdue(
            doc.number,
            overdueDays,
            formatDisplayDate((doc as Invoice).dueDate),
            formattedDisplayAmount
          )
        : t.reminderIntroUpcoming(
            doc.number,
            formatDisplayDate((doc as Invoice).dueDate),
            formattedDisplayAmount
          );

    const body = [
      t.greeting(doc.clientName),
      '',
      intro,
      '',
      `${t.invoiceLabel} #: ${doc.number}`,
      `${t.dueDate}: ${formatDisplayDate((doc as Invoice).dueDate)}`,
      `${t.balanceDue}: ${formattedDisplayAmount}`,
      paymentSection,
      t.reminderClosing,
      '',
      t.emailSignoff,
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

  const subject = isReceipt
    ? `${t.receiptLabel} — ${t.invoiceLabel} #${doc.number} | ${senderName} — ${formatMoney(
        totals.total,
        doc.currency,
        true
      )} (${t.statusPaid})`
    : `${docLabel} #${doc.number} — ${senderName} — ${formattedDisplayAmount}`;

  const discountLine =
    totals.discountAmount > 0
      ? `${t.discount}${
          doc.discountType === 'percent' ? ` (${doc.discountValue}%)` : ''
        }: -${formatMoney(totals.discountAmount, doc.currency)}`
      : '';

  const depositLines = isReceipt
    ? [
        `${t.totalPaid}: ${formatMoney(totals.total, doc.currency, true)}`,
        `${t.balanceDue}: ${formatMoney(0, doc.currency, true)} (${t.statusPaidInFull})`,
      ]
    : !isQuote && !isPaidInvoice && totals.amountPaid > 0
    ? [
        `${t.invoiceTotal}: ${formatMoney(totals.total, doc.currency, true)}`,
        `${t.depositPaid}: -${formatMoney(totals.amountPaid, doc.currency)}`,
        `${t.balanceDue}: ${formatMoney(totals.balanceDue, doc.currency, true)}`,
      ]
    : [
        `${isQuote ? ((doc as Quote).docType === 'Estimate' ? t.estimatedTotal : t.quotedTotal) : t.totalDue}: ${formatMoney(
          totals.total,
          doc.currency,
          true
        )}`,
      ];

  const introLine = isQuote
    ? t.emailIntroQuote(docLabel, doc.number, senderName)
    : isReceipt
    ? t.emailIntroReceipt(doc.number, senderName)
    : t.emailIntroInvoice(doc.number, senderName);

  const closingLine = isReceipt ? t.emailClosingReceipt : t.emailClosingStandard;

  const taxLineText = totals.taxInclusive
    ? `${t.includesTax(doc.taxLabel || 'Tax', doc.taxRate)}: ${formatMoney(
        totals.taxAmount,
        doc.currency
      )}`
    : `${doc.taxLabel || 'Tax'} (${doc.taxRate}%): ${formatMoney(
        totals.taxAmount,
        doc.currency
      )}`;

  const body = [
    t.greeting(doc.clientName),
    '',
    introLine,
    '',
    `${isReceipt ? `${t.invoiceLabel} #` : `${docLabel} #`}: ${doc.number}`,
    `${t.issueDate}: ${formatDisplayDate(doc.issueDate)}`,
    `${dateLabel}: ${secondaryDateDisplay}`,
    doc.serviceAddress ? `${t.serviceLocation}: ${doc.serviceAddress}` : '',
    '',
    t.emailSummaryHeading,
    itemLines,
    '',
    `${t.subtotal}: ${formatMoney(totals.subtotal, doc.currency)}`,
    discountLine,
    taxLineText,
    ...depositLines,
    paymentSection,
    photoNote,
    doc.notes ? `${t.notesAndTerms}: ${doc.notes}\n` : '',
    closingLine,
    '',
    t.emailSignoff,
    senderName,
    business.phone || '',
    business.email || '',
  ]
    .filter((line, idx, arr) => {
      if (line === '' && arr[idx - 1] === '') return false;
      return true;
    })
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
  asReceipt?: boolean;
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
      asReceipt: options.asReceipt,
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
