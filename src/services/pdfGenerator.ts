import type { BusinessProfile, DocumentStyleSettings, Invoice, PhotoAttachment, Quote } from '../types';
import { DEFAULT_DOCUMENT_STYLE } from '../data/sampleData';
import {
  calculateTotals,
  extractNumericSuffix,
  formatDisplayDate,
  formatMoney,
  formatTimestamp,
  getCurrencyOption,
  getEffectiveInvoiceStatus,
  roundCurrency,
} from '../utils/calculations';
import {
  resolveInvoicePayment,
  type ResolvedInvoicePayment,
} from '../utils/paymentLinks';
import {
  getAuthorizedSignatureLabel,
  getDocTranslations,
  normalizeDocLanguage,
  type DocTranslations,
} from '../utils/docLanguages';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function nl2br(value: string): string {
  return escapeHtml(value).replace(/\r?\n/g, '<br />');
}

export interface PdfDocOptions {
  kind: 'quote' | 'invoice';
  doc: Quote | Invoice;
  business: BusinessProfile;
  isPro: boolean;
  includePhotos?: boolean;
  asReceipt?: boolean;
}

export interface GeneratedPdfArtifact {
  filename: string;
  base64Data: string;
  blob: Blob;
  docTitle: string;
}

const PDF_WIDTH_PX = 794;
// Exact US Letter aspect ratio (794 * 792 / 612 ≈ 1027.5px) so each appendix page fits 1:1 with zero slicing
const PDF_LETTER_HEIGHT_PX = 1028;
const PHOTOS_PER_PAGE = 4;

function buildWatermarkHtml(isPro: boolean): string {
  if (isPro) return '';
  return `
    <div style="margin-top: 24px; padding-top: 12px; border-top: 1px solid #e2e8f0; text-align: center; font-size: 11px; color: #94a3b8; letter-spacing: 0.01em;">
      Created with TabTally &bull; tabtallystudio.com
    </div>
  `;
}

function buildMainLetterheadHtml({
  kind,
  doc,
  business,
  isPro,
  photoCount,
  payment,
  paymentQrDataUrl,
  asReceipt = false,
}: {
  kind: 'quote' | 'invoice';
  doc: Quote | Invoice;
  business: BusinessProfile;
  isPro: boolean;
  photoCount: number;
  payment: ResolvedInvoicePayment | null;
  paymentQrDataUrl: string | null;
  asReceipt?: boolean;
}): string {
  const style: DocumentStyleSettings = {
    ...DEFAULT_DOCUMENT_STYLE,
    ...(business.docStyle || {}),
  };
  const accent = /^#[0-9a-fA-F]{6}$/.test(style.accentColor)
    ? style.accentColor
    : '#2563eb';
  const template = style.template || 'modern';
  const effectiveLang = normalizeDocLanguage(doc.language || style.defaultLanguage);
  const t = getDocTranslations(effectiveLang);

  const isQuote = kind === 'quote';
  const quoteDoc = isQuote ? (doc as Quote) : null;
  const invoiceDoc = !isQuote ? (doc as Invoice) : null;
  const isReceipt = !isQuote && Boolean(asReceipt);

  const resolveHeading = (): string => {
    if (isReceipt) return t.receiptHeading;
    if (isQuote) {
      if (quoteDoc?.docType === 'Estimate') {
        const custom = (style.estimateTitle || '').trim();
        if (effectiveLang !== 'en' && (!custom || custom.toUpperCase() === 'ESTIMATE')) {
          return t.estimateHeading;
        }
        return custom.toUpperCase() || t.estimateHeading;
      }
      const custom = (style.quoteTitle || '').trim();
      if (effectiveLang !== 'en' && (!custom || custom.toUpperCase() === 'QUOTE')) {
        return t.quoteHeading;
      }
      return custom.toUpperCase() || t.quoteHeading;
    }
    const custom = (style.invoiceTitle || '').trim();
    if (effectiveLang !== 'en' && (!custom || custom.toUpperCase() === 'INVOICE')) {
      return t.invoiceHeading;
    }
    return custom.toUpperCase() || t.invoiceHeading;
  };

  const title = escapeHtml(resolveHeading());
  const invoiceStatus = !isQuote ? getEffectiveInvoiceStatus(doc as Invoice) : null;
  const isPaidInvoice = !isQuote && (invoiceStatus === 'Paid' || isReceipt);
  const totals = calculateTotals(doc.items, doc.taxRate, {
    discountType: doc.discountType,
    discountValue: doc.discountValue,
    amountPaid: !isQuote && !isPaidInvoice ? (doc as Invoice).amountPaid : 0,
    taxInclusive: doc.taxInclusive,
  });
  const currencyOpt = getCurrencyOption(doc.currency);
  const dateLabel = isQuote ? t.validUntil : t.dueDate;
  const secondaryDate = isQuote ? (doc as Quote).validUntil : (doc as Invoice).dueDate;
  const paidDateLabel =
    invoiceDoc?.paidAt
      ? formatTimestamp(invoiceDoc.paidAt)
      : formatDisplayDate(doc.issueDate);

  const defaultLogoUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/icons/icon-192.png`
      : '/icons/icon-192.png';

  const logoBlockLight = business.logoBase64
    ? `<div style="margin-bottom: 10px; text-align: left;">
        <img src="${business.logoBase64}" alt="Company Logo" style="max-width: 170px; max-height: 76px; width: auto; height: auto; display: block;" />
      </div>`
    : `<table cellpadding="0" cellspacing="0" border="0" style="border-collapse: collapse; margin-bottom: 10px;">
        <tr>
          <td style="vertical-align: middle; padding-right: 11px;">
            <div style="width: 40px; height: 40px; border-radius: 10px; overflow: hidden; background: #0f2342;">
              <img src="${defaultLogoUrl}" alt="TabTally Logo" width="40" height="40" style="width: 40px; height: 40px; display: block;" />
            </div>
          </td>
          <td style="vertical-align: middle;">
            <span style="font-size: 18px; font-weight: 800; color: #0f172a; letter-spacing: -0.02em; line-height: 1.2; display: block;">${escapeHtml(
              business.name || 'TabTally Business'
            )}</span>
          </td>
        </tr>
      </table>`;

  const logoBlockBoldBanner = business.logoBase64
    ? `<div style="margin-bottom: 10px; display: inline-block; background: #ffffff; border-radius: 8px; padding: 6px 10px;">
        <img src="${business.logoBase64}" alt="Company Logo" style="max-width: 160px; max-height: 60px; width: auto; height: auto; display: block;" />
      </div>`
    : `<table cellpadding="0" cellspacing="0" border="0" style="border-collapse: collapse; margin-bottom: 8px;">
        <tr>
          <td style="vertical-align: middle; padding-right: 11px;">
            <div style="width: 40px; height: 40px; border-radius: 10px; overflow: hidden; background: rgba(255,255,255,0.16);">
              <img src="${defaultLogoUrl}" alt="TabTally Logo" width="40" height="40" style="width: 40px; height: 40px; display: block;" />
            </div>
          </td>
          <td style="vertical-align: middle;">
            <span style="font-size: 19px; font-weight: 800; color: #ffffff; letter-spacing: -0.02em; line-height: 1.2; display: block;">${escapeHtml(
              business.name || 'TabTally Business'
            )}</span>
          </td>
        </tr>
      </table>`;

  const businessNameLine = business.logoBase64
    ? `<div style="font-size: 16px; font-weight: 700; color: ${
        template === 'bold' ? '#ffffff' : '#0f172a'
      }; margin-bottom: 4px;">${escapeHtml(business.name || 'My Service Business')}</div>`
    : '';

  const showQtyCols = style.showQtyAndUnitPrice !== false;

  const rowsHtml = doc.items
    .map((item, idx) => {
      const lineAmt = roundCurrency(item.quantity * item.unitPrice);
      const rowBg = template === 'minimal' ? '#ffffff' : idx % 2 === 1 ? '#f8fafc' : '#ffffff';
      return `
        <tr style="background: ${rowBg}; border-bottom: 1px solid #e2e8f0;">
          <td style="padding: 12px 14px; color: #0f172a; font-size: 13px; line-height: 1.45;">
            <div style="font-weight: 600;">${escapeHtml(item.description || 'Service Item')}</div>
            ${
              !item.taxable && doc.taxRate > 0
                ? `<div style="font-size: 11px; color: #64748b; margin-top: 2px;">${escapeHtml(t.taxExempt)}</div>`
                : ''
            }
          </td>
          ${
            showQtyCols
              ? `
          <td style="padding: 12px 10px; text-align: right; color: #334155; font-size: 13px; font-family: 'JetBrains Mono', monospace; white-space: nowrap;">
            ${item.quantity}
          </td>
          <td style="padding: 12px 10px; text-align: right; color: #334155; font-size: 13px; font-family: 'JetBrains Mono', monospace; white-space: nowrap;">
            ${escapeHtml(formatMoney(item.unitPrice, doc.currency))}
          </td>`
              : ''
          }
          <td style="padding: 12px 14px; text-align: right; color: #0f172a; font-weight: 600; font-size: 13px; font-family: 'JetBrains Mono', monospace; white-space: nowrap;">
            ${escapeHtml(formatMoney(lineAmt, doc.currency))}
          </td>
        </tr>
      `;
    })
    .join('');

  const pillBase =
    'display: inline-block; margin-top: 8px; padding: 6px 12px; border-radius: 999px; font-size: 11px; font-weight: 700; line-height: 1; letter-spacing: 0.08em; text-transform: uppercase;';

  const translatedQuoteStatus = (status: Quote['status']): string => {
    if (status === 'Sent') return t.statusSent;
    if (status === 'Approved') return t.statusApproved;
    if (status === 'Converted') return t.statusConverted;
    return t.statusDraft;
  };

  const statusPill =
    isReceipt
      ? `<div style="${pillBase} background: #d1fae5; color: #065f46; border: 1.5px solid #10b981;">&#10003; ${escapeHtml(t.statusPaidInFull)}</div>`
      : !isQuote && invoiceStatus === 'Paid'
      ? `<div style="${pillBase} background: #d1fae5; color: #065f46;">${escapeHtml(t.statusPaid)}</div>`
      : !isQuote && invoiceStatus === 'Overdue'
      ? `<div style="${pillBase} background: #fee2e2; color: #991b1b;">${escapeHtml(t.statusOverdue)}</div>`
      : isQuote
      ? `<div style="${pillBase} background: ${
          template === 'bold' ? 'rgba(255,255,255,0.2)' : '#eff6ff'
        }; color: ${template === 'bold' ? '#ffffff' : accent};">${escapeHtml(
          translatedQuoteStatus((doc as Quote).status)
        )}</div>`
      : `<div style="${pillBase} background: #fef3c7; color: #92400e;">${escapeHtml(t.statusUnpaid)}</div>`;

  const totalLabel = isQuote
    ? quoteDoc?.docType === 'Estimate'
      ? t.estimatedTotal
      : t.quotedTotal
    : t.totalDue;

  const photoNoticeHtml =
    photoCount > 0
      ? `<div style="margin-top: 16px; font-size: 11.5px; color: ${accent}; font-weight: 600;">
          ${escapeHtml(t.photoNotice(photoCount))}
        </div>`
      : '';

  const customFooterHtml = style.footerMessage?.trim()
    ? `<div style="margin-top: 20px; text-align: center; font-size: 12px; font-weight: 600; color: #475569;">
        ${escapeHtml(style.footerMessage.trim())}
      </div>`
    : '';

  const metaDetailsHtml = (textColor: string, labelColor: string, strongColor: string) => `
    <div style="margin-top: 14px; font-size: 12.5px; color: ${textColor}; line-height: 1.7;">
      <div><span style="color: ${labelColor};">${escapeHtml(t.issueDate)}:</span> <strong style="color: ${strongColor};">${escapeHtml(
        formatDisplayDate(doc.issueDate)
      )}</strong></div>
      ${
        isReceipt
          ? `<div><span style="color: ${labelColor};">${escapeHtml(t.paidOn)}:</span> <strong style="color: ${strongColor};">${escapeHtml(
              paidDateLabel
            )}</strong></div>`
          : `<div><span style="color: ${labelColor};">${escapeHtml(dateLabel)}:</span> <strong style="color: ${strongColor};">${escapeHtml(
              formatDisplayDate(secondaryDate)
            )}</strong></div>`
      }
      <div><span style="color: ${labelColor};">${escapeHtml(t.currency)}:</span> <strong style="color: ${strongColor};">${escapeHtml(
        currencyOpt.code
      )}</strong></div>
      ${
        !isQuote && (doc as Invoice).sourceQuoteNumber
          ? `<div><span style="color: ${labelColor};">${escapeHtml(t.fromSource)} ${escapeHtml(
              (doc as Invoice).sourceDocType === 'Estimate' ? t.estimateLabel : t.quoteLabel
            )}:</span> <strong style="color: ${strongColor};">#${escapeHtml(
              (doc as Invoice).sourceQuoteNumber || ''
            )}</strong></div>`
          : ''
      }
    </div>
  `;

  const headerSectionHtml =
    template === 'bold'
      ? `
        <div style="background: ${accent}; color: #ffffff; border-radius: 14px; padding: 24px 26px; margin-bottom: 26px; display: flex; justify-content: space-between; align-items: flex-start; gap: 24px;">
          <div style="max-width: 58%;">
            ${logoBlockBoldBanner}
            ${businessNameLine}
            ${
              business.address
                ? `<div style="font-size: 12.5px; color: rgba(255,255,255,0.88); line-height: 1.5; margin-bottom: 4px;">${nl2br(
                    business.address
                  )}</div>`
                : ''
            }
            <div style="font-size: 12.5px; color: rgba(255,255,255,0.88); line-height: 1.55;">
              ${business.phone ? `<div>${escapeHtml(business.phone)}</div>` : ''}
              ${business.email ? `<div>${escapeHtml(business.email)}</div>` : ''}
              ${
                style.showTaxNumber && business.taxNumber
                  ? `<div style="margin-top: 3px; color: #ffffff; font-weight: 600;">${escapeHtml(
                      business.taxNumber
                    )}</div>`
                  : ''
              }
            </div>
          </div>

          <div style="text-align: right; min-width: 210px;">
            <div style="font-size: 30px; font-weight: 800; color: #ffffff; letter-spacing: 0.04em; line-height: 1;">
              ${title}
            </div>
            <div style="font-size: 15px; font-weight: 700; color: #ffffff; margin-top: 8px; font-family: 'JetBrains Mono', monospace;">
              #${escapeHtml(doc.number)}
            </div>
            ${statusPill}
            ${metaDetailsHtml('rgba(255,255,255,0.85)', 'rgba(255,255,255,0.75)', '#ffffff')}
          </div>
        </div>
      `
      : template === 'minimal'
      ? `
        <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 28px; padding-bottom: 22px; border-bottom: 2px solid #0f172a; margin-bottom: 26px;">
          <div style="max-width: 58%;">
            ${logoBlockLight}
            ${businessNameLine}
            ${
              business.address
                ? `<div style="font-size: 12.5px; color: #475569; line-height: 1.5; margin-bottom: 4px;">${nl2br(
                    business.address
                  )}</div>`
                : ''
            }
            <div style="font-size: 12.5px; color: #475569; line-height: 1.55;">
              ${business.phone ? `<div>${escapeHtml(business.phone)}</div>` : ''}
              ${business.email ? `<div>${escapeHtml(business.email)}</div>` : ''}
              ${
                style.showTaxNumber && business.taxNumber
                  ? `<div style="margin-top: 3px; color: #334155; font-weight: 600;">${escapeHtml(
                      business.taxNumber
                    )}</div>`
                  : ''
              }
            </div>
          </div>

          <div style="text-align: right; min-width: 220px;">
            <div style="font-size: 30px; font-weight: 800; color: ${accent}; letter-spacing: 0.05em; line-height: 1;">
              ${title}
            </div>
            <div style="font-size: 15px; font-weight: 700; color: #0f172a; margin-top: 8px; font-family: 'JetBrains Mono', monospace;">
              #${escapeHtml(doc.number)}
            </div>
            ${statusPill}
            ${metaDetailsHtml('#475569', '#64748b', '#0f172a')}
          </div>
        </div>
      `
      : `
        <!-- Top Brand Accent Bar -->
        <div style="height: 6px; width: 100%; background: linear-gradient(90deg, #0f2342 0%, ${accent} 100%); border-radius: 4px; margin-bottom: 28px;"></div>

        <!-- Header Row -->
        <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 28px; margin-bottom: 30px;">
          <div style="max-width: 58%;">
            ${logoBlockLight}
            ${businessNameLine}
            ${
              business.address
                ? `<div style="font-size: 12.5px; color: #475569; line-height: 1.5; margin-bottom: 4px;">${nl2br(
                    business.address
                  )}</div>`
                : ''
            }
            <div style="font-size: 12.5px; color: #475569; line-height: 1.55;">
              ${business.phone ? `<div>${escapeHtml(business.phone)}</div>` : ''}
              ${business.email ? `<div>${escapeHtml(business.email)}</div>` : ''}
              ${
                style.showTaxNumber && business.taxNumber
                  ? `<div style="margin-top: 3px; color: #334155; font-weight: 600;">${escapeHtml(
                      business.taxNumber
                    )}</div>`
                  : ''
              }
            </div>
          </div>

          <div style="text-align: right; min-width: 220px;">
            <div style="font-size: 32px; font-weight: 800; color: ${accent}; letter-spacing: 0.04em; line-height: 1;">
              ${title}
            </div>
            <div style="font-size: 15px; font-weight: 700; color: #0f172a; margin-top: 8px; font-family: 'JetBrains Mono', monospace;">
              #${escapeHtml(doc.number)}
            </div>
            ${statusPill}
            ${metaDetailsHtml('#475569', '#64748b', '#0f172a')}
          </div>
        </div>
      `;

  const tableHeaderStyle =
    template === 'minimal'
      ? 'background: #ffffff; color: #0f172a; border-top: 1px solid #cbd5e1; border-bottom: 2px solid #0f172a;'
      : template === 'bold'
      ? `background: ${accent}; color: #ffffff;`
      : 'background: #0f2342; color: #ffffff;';

  const blankSignatureHtml =
    isQuote && !quoteDoc?.customerSignature && style.showBlankSignatureLine
      ? `
        <div style="margin-top: 22px; padding-top: 14px; border-top: 1px dashed #cbd5e1;">
          <table cellpadding="0" cellspacing="0" border="0" style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="width: 65%; padding-right: 24px; vertical-align: bottom;">
                <div style="height: 28px; border-bottom: 1px solid #64748b;"></div>
                <div style="font-size: 11px; color: #64748b; margin-top: 5px; font-weight: 600;">
                  ${escapeHtml(t.blankSignatureLine)}
                </div>
              </td>
              <td style="width: 35%; vertical-align: bottom;">
                <div style="height: 28px; border-bottom: 1px solid #64748b;"></div>
                <div style="font-size: 11px; color: #64748b; margin-top: 5px; font-weight: 600;">
                  ${escapeHtml(t.blankDateLine)}
                </div>
              </td>
            </tr>
          </table>
        </div>
      `
      : '';

  return `
    <div style="width: ${PDF_WIDTH_PX}px; min-height: ${PDF_LETTER_HEIGHT_PX}px; background: #ffffff; color: #0f172a; font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif; box-sizing: border-box; padding: 44px 50px 38px 50px; display: flex; flex-direction: column; justify-content: space-between;">
      <div>
        ${headerSectionHtml}

        <!-- Client & Job Location Card -->
        <div style="display: flex; justify-content: space-between; gap: 24px; background: ${
          template === 'minimal' ? '#ffffff' : '#f8fafc'
        }; border: 1px solid #e2e8f0; border-radius: ${
          template === 'minimal' ? '8px' : '12px'
        }; padding: 18px 20px; margin-bottom: 26px;">
          <div style="flex: 1;">
            <div style="font-size: 11px; font-weight: 700; color: ${accent}; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 6px;">
              ${escapeHtml(isQuote ? t.preparedFor : t.billTo)}
            </div>
            <div style="font-size: 15px; font-weight: 700; color: #0f172a; margin-bottom: 3px;">
              ${escapeHtml(doc.clientName || 'Client')}
            </div>
            ${
              doc.clientEmail
                ? `<div style="font-size: 12.5px; color: #475569;">${escapeHtml(doc.clientEmail)}</div>`
                : ''
            }
            ${
              doc.clientPhone
                ? `<div style="font-size: 12.5px; color: #475569;">${escapeHtml(doc.clientPhone)}</div>`
                : ''
            }
          </div>
          ${
            style.showServiceAddress !== false
              ? `
          <div style="flex: 1; border-left: 1px solid #e2e8f0; padding-left: 20px;">
            <div style="font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 6px;">
              ${escapeHtml(t.serviceLocation)}
            </div>
            <div style="font-size: 13px; color: #334155; line-height: 1.55;">
              ${doc.serviceAddress ? nl2br(doc.serviceAddress) : escapeHtml(t.onFile)}
            </div>
          </div>`
              : ''
          }
        </div>

        <!-- Line Items Table -->
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px;">
          <thead>
            <tr style="${tableHeaderStyle}">
              <th style="padding: 11px 14px; text-align: left; font-size: 11.5px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; ${
                template === 'minimal' ? '' : 'border-top-left-radius: 8px;'
              }">
                ${escapeHtml(t.description)}
              </th>
              ${
                showQtyCols
                  ? `
              <th style="padding: 11px 10px; text-align: right; font-size: 11.5px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; width: 78px;">
                ${escapeHtml(t.qtyHrs)}
              </th>
              <th style="padding: 11px 10px; text-align: right; font-size: 11.5px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; width: 120px;">
                ${escapeHtml(t.unitPrice)}
              </th>`
                  : ''
              }
              <th style="padding: 11px 14px; text-align: right; font-size: 11.5px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; width: 125px; ${
                template === 'minimal' ? '' : 'border-top-right-radius: 8px;'
              }">
                ${escapeHtml(t.amount)}
              </th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>

        <!-- Totals Box -->
        <div style="display: flex; justify-content: flex-end; margin-bottom: 24px;">
          <div style="width: 330px; background: ${
            template === 'minimal' ? '#ffffff' : '#f8fafc'
          }; border: 1px solid #e2e8f0; border-radius: ${
            template === 'minimal' ? '8px' : '12px'
          }; padding: 16px 18px;">
            <div style="display: flex; justify-content: space-between; font-size: 13px; color: #475569; margin-bottom: 8px;">
              <span>${escapeHtml(t.subtotal)}</span>
              <span style="font-family: 'JetBrains Mono', monospace; color: #0f172a; font-weight: 600;">${escapeHtml(
                formatMoney(totals.subtotal, doc.currency)
              )}</span>
            </div>
            ${
              totals.discountAmount > 0
                ? `<div style="display: flex; justify-content: space-between; font-size: 13px; color: #047857; margin-bottom: 8px;">
                    <span>${escapeHtml(t.discount)}${
                      doc.discountType === 'percent' ? ` (${doc.discountValue}%)` : ''
                    }</span>
                    <span style="font-family: 'JetBrains Mono', monospace; font-weight: 600;">&minus;${escapeHtml(
                      formatMoney(totals.discountAmount, doc.currency)
                    )}</span>
                  </div>`
                : ''
            }
            <div style="display: flex; justify-content: space-between; font-size: 13px; color: #475569; margin-bottom: 12px;">
              <span>${escapeHtml(
                totals.taxInclusive
                  ? t.includesTax(doc.taxLabel || 'Tax', doc.taxRate)
                  : `${doc.taxLabel || 'Tax'} (${doc.taxRate}%)`
              )}</span>
              <span style="font-family: 'JetBrains Mono', monospace; color: #0f172a; font-weight: 600;">${escapeHtml(
                formatMoney(totals.taxAmount, doc.currency)
              )}</span>
            </div>
            ${
              !isQuote && !isPaidInvoice && totals.amountPaid > 0
                ? `<div style="display: flex; justify-content: space-between; font-size: 13px; color: #334155; font-weight: 700; padding-top: 8px; border-top: 1px solid #e2e8f0; margin-bottom: 6px;">
                    <span>${escapeHtml(t.invoiceTotal)}</span>
                    <span style="font-family: 'JetBrains Mono', monospace;">${escapeHtml(
                      formatMoney(totals.total, doc.currency)
                    )}</span>
                  </div>
                  <div style="display: flex; justify-content: space-between; font-size: 13px; color: #047857; margin-bottom: 10px;">
                    <span>${escapeHtml(t.depositPaid)}</span>
                    <span style="font-family: 'JetBrains Mono', monospace; font-weight: 600;">&minus;${escapeHtml(
                      formatMoney(totals.amountPaid, doc.currency)
                    )}</span>
                  </div>`
                : ''
            }
            <div style="display: flex; justify-content: space-between; align-items: baseline; padding-top: 12px; border-top: 2px solid ${
              isReceipt ? '#059669' : accent
            }; gap: 12px;">
              <span style="font-size: 13px; font-weight: 800; color: #0f172a; text-transform: uppercase; letter-spacing: 0.04em;">
                ${escapeHtml(
                  !isQuote && isPaidInvoice
                    ? t.totalPaid
                    : !isQuote && totals.amountPaid > 0
                    ? t.balanceDue
                    : totalLabel
                )}
              </span>
              <span style="font-size: 18px; font-weight: 800; color: ${
                isPaidInvoice ? '#047857' : accent
              }; font-family: 'JetBrains Mono', monospace; white-space: nowrap;">
                ${escapeHtml(
                  formatMoney(
                    !isQuote && !isPaidInvoice && totals.amountPaid > 0
                      ? totals.balanceDue
                      : totals.total,
                    doc.currency,
                    true
                  )
                )}
              </span>
            </div>
            ${
              isReceipt
                ? `<div style="display: flex; justify-content: space-between; font-size: 12px; color: #047857; font-weight: 700; margin-top: 8px; padding-top: 8px; border-top: 1px dashed #a7f3d0;">
                    <span>${escapeHtml(t.balanceDue)}</span>
                    <span style="font-family: 'JetBrains Mono', monospace;">${escapeHtml(
                      formatMoney(0, doc.currency, true)
                    )}</span>
                  </div>`
                : ''
            }
          </div>
        </div>

        <!-- Notes & Terms -->
        ${
          doc.notes
            ? `
          <div style="background: #ffffff; border: 1px solid #e2e8f0; border-left: 4px solid ${
            isReceipt ? '#059669' : accent
          }; border-radius: 8px; padding: 14px 16px;">
            <div style="font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 6px;">
              ${escapeHtml(t.notesAndTerms)}
            </div>
            <div style="font-size: 12.5px; color: #334155; line-height: 1.6;">
              ${nl2br(doc.notes)}
            </div>
          </div>
        `
            : ''
        }

        <!-- Paid Receipt Confirmation Box -->
        ${
          isReceipt
            ? `
          <div style="margin-top: 18px; background: #ecfdf5; border: 1.5px solid #6ee7b7; border-radius: 12px; padding: 14px 18px;">
            <div style="font-size: 11px; font-weight: 800; color: #047857; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 4px;">
              &#10003; ${escapeHtml(t.paidInFullBanner)}
            </div>
            <div style="font-size: 13px; color: #064e3b; line-height: 1.55;">
              ${escapeHtml(
                t.paidInFullBody(
                  formatMoney(totals.total, doc.currency, true),
                  doc.number,
                  paidDateLabel
                )
              )}
            </div>
          </div>
        `
            : ''
        }

        <!-- Customer Approval & Signature (Signed Quotes / Estimates) -->
        ${
          isQuote && quoteDoc?.customerSignature
            ? `
          <div style="margin-top: 18px; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 14px 18px;">
            <table cellpadding="0" cellspacing="0" border="0" style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="vertical-align: middle; padding-right: 16px;">
                  <div style="font-size: 11px; font-weight: 800; color: #047857; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 5px;">
                    ${escapeHtml(t.customerApprovalHeading)}
                  </div>
                  <div style="font-size: 13.5px; font-weight: 700; color: #0f172a;">
                    ${escapeHtml(t.approvedBy)} ${escapeHtml(quoteDoc.customerSignature.signerName)}
                  </div>
                  <div style="font-size: 11.5px; color: #475569; margin-top: 3px;">
                    ${escapeHtml(t.signedOn)} ${escapeHtml(
                      formatTimestamp(quoteDoc.customerSignature.signedAt)
                    )}
                  </div>
                </td>
                <td style="width: 210px; vertical-align: middle; text-align: right;">
                  <div style="display: inline-block; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 8px; padding: 6px 10px;">
                    <img src="${quoteDoc.customerSignature.dataUrl}" alt="Customer Signature" style="max-width: 185px; max-height: 62px; width: auto; height: auto; display: block;" />
                  </div>
                </td>
              </tr>
            </table>
          </div>
        `
            : ''
        }

        ${blankSignatureHtml}

        <!-- Business Owner Authorized Signature -->
        ${
          business.ownerSignature?.dataUrl &&
          business.includeOwnerSignatureOnPdf !== false
            ? `
          <div style="margin-top: 18px; border-top: 1px solid #e2e8f0; padding-top: 14px;">
            <table cellpadding="0" cellspacing="0" border="0" style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="vertical-align: bottom; padding-right: 16px;">
                  <div style="font-size: 10.5px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.08em;">
                    ${escapeHtml(getAuthorizedSignatureLabel(effectiveLang))}
                  </div>
                  <div style="font-size: 13px; font-weight: 700; color: #0f172a; margin-top: 4px;">
                    ${escapeHtml(business.ownerSignature.signerName)}
                  </div>
                  ${
                    business.ownerSignature.title
                      ? `<div style="font-size: 11.5px; color: #475569; margin-top: 1px;">${escapeHtml(
                          business.ownerSignature.title
                        )}</div>`
                      : ''
                  }
                </td>
                <td style="width: 210px; vertical-align: bottom; text-align: right;">
                  <div style="display: inline-block; background: #ffffff; border-bottom: 1.5px solid #cbd5e1; padding: 4px 8px 6px 8px;">
                    <img src="${business.ownerSignature.dataUrl}" alt="Authorized Signature" style="max-width: 180px; max-height: 54px; width: auto; height: auto; display: block;" />
                  </div>
                </td>
              </tr>
            </table>
          </div>
        `
            : ''
        }

        <!-- How to Pay (Unpaid Invoices Only) -->
        ${
          payment && payment.hasAnyMethod
            ? `
          <div style="margin-top: 18px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 12px; padding: 16px 18px;">
            <table cellpadding="0" cellspacing="0" border="0" style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="vertical-align: top; padding-right: ${paymentQrDataUrl ? '18px' : '0'};">
                  <div style="font-size: 11px; font-weight: 800; color: ${accent}; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 8px;">
                    ${escapeHtml(t.howToPay)}
                  </div>
                  ${
                    payment.resolvedUrl
                      ? `
                    <div style="margin-bottom: 8px;">
                      <span data-pdf-pay-link="button" style="display: inline-block; background: ${accent}; color: #ffffff; font-size: 12.5px; font-weight: 700; padding: 8px 16px; border-radius: 8px; line-height: 1.2;">
                        ${escapeHtml(payment.linkLabel)} &rarr;
                      </span>
                    </div>
                    <div style="margin-bottom: 8px;">
                      <span data-pdf-pay-link="url" style="font-family: 'JetBrains Mono', monospace; font-size: 11px; color: ${accent}; word-break: break-all; text-decoration: underline;">
                        ${escapeHtml(payment.resolvedUrl)}
                      </span>
                    </div>
                  `
                      : ''
                  }
                  ${
                    payment.eTransferEmail
                      ? `
                    <div style="font-size: 12px; color: #1e293b; margin-top: 4px; line-height: 1.5;">
                      <strong style="color: #0f172a;">Interac e-Transfer:</strong>
                      <span style="font-family: 'JetBrains Mono', monospace; color: #0f2342;">${escapeHtml(
                        payment.eTransferEmail
                      )}</span>
                    </div>
                  `
                      : ''
                  }
                  ${
                    payment.paymentInstructions
                      ? `
                    <div style="font-size: 11.5px; color: #475569; margin-top: 4px; line-height: 1.5;">
                      ${nl2br(payment.paymentInstructions)}
                    </div>
                  `
                      : ''
                  }
                  <div style="font-size: 10.5px; color: #64748b; margin-top: 8px;">
                    ${escapeHtml(
                      t.payReferenceNote(
                        formatMoney(totals.balanceDue, doc.currency, true),
                        doc.number
                      )
                    )}
                  </div>
                </td>
                ${
                  paymentQrDataUrl
                    ? `
                  <td style="width: 112px; vertical-align: middle; text-align: center;">
                    <div data-pdf-pay-link="qr" style="display: inline-block; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 10px; padding: 6px;">
                      <img src="${paymentQrDataUrl}" alt="Scan to Pay QR Code" width="90" height="90" style="width: 90px; height: 90px; display: block;" />
                    </div>
                    <div style="font-size: 10px; font-weight: 700; color: #475569; margin-top: 4px; text-transform: uppercase; letter-spacing: 0.05em;">
                      ${escapeHtml(t.scanToPay)}
                    </div>
                  </td>
                `
                    : ''
                }
              </tr>
            </table>
          </div>
        `
            : ''
        }

        ${photoNoticeHtml}
      </div>

      <div>
        ${customFooterHtml}
        ${buildWatermarkHtml(isPro)}
      </div>
    </div>
  `;
}

/**
 * Renders a dedicated US-Letter-sized Photo Appendix page (up to 4 photos in a crisp 2x2 grid)
 * so photos are NEVER sliced across page boundaries.
 */
function buildPhotoAppendixPageHtml({
  photos,
  pageIndex,
  totalPhotoPages,
  startPhotoNum,
  totalPhotos,
  docLabel,
  docNumber,
  clientName,
  businessName,
  isPro,
  accentColor,
  t,
}: {
  photos: PhotoAttachment[];
  pageIndex: number;
  totalPhotoPages: number;
  startPhotoNum: number;
  totalPhotos: number;
  docLabel: string;
  docNumber: string;
  clientName: string;
  businessName: string;
  isPro: boolean;
  accentColor: string;
  t: DocTranslations;
}): string {
  const isSingleRow = photos.length <= 2;
  const imgBoxHeight = isSingleRow ? 340 : 285;

  const rows: PhotoAttachment[][] = [];
  for (let i = 0; i < photos.length; i += 2) {
    rows.push(photos.slice(i, i + 2));
  }

  const gridHtml = rows
    .map((row, rowIdx) => {
      const cells = row
        .map((photo, colIdx) => {
          const photoNum = startPhotoNum + rowIdx * 2 + colIdx;
          const captionText = photo.caption
            ? escapeHtml(photo.caption)
            : `#${photoNum}`;
          return `
            <td style="width: 50%; vertical-align: top; padding: ${
              colIdx === 0 ? '0 8px 16px 0' : '0 0 16px 8px'
            };">
              <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 10px; box-sizing: border-box;">
                <table cellpadding="0" cellspacing="0" border="0" style="width: 100%; height: ${imgBoxHeight}px; background: #ffffff; border: 1px solid #eef2f7; border-radius: 8px;">
                  <tr>
                    <td style="text-align: center; vertical-align: middle; padding: 6px;">
                      <img src="${photo.base64}" alt="${captionText}" style="max-width: 100%; max-height: ${
            imgBoxHeight - 14
          }px; width: auto; height: auto; display: inline-block;" />
                    </td>
                  </tr>
                </table>
                <div style="margin-top: 9px; font-size: 12px; color: #1e293b; font-weight: 600; line-height: 1.4;">
                  <span style="color: ${accentColor}; font-family: 'JetBrains Mono', monospace; font-size: 11px; margin-right: 6px;">#${photoNum}</span>${captionText}
                </div>
              </div>
            </td>
          `;
        })
        .join('');

      const filler =
        row.length === 1 ? `<td style="width: 50%; padding: 0 0 16px 8px;"></td>` : '';

      return `<tr>${cells}${filler}</tr>`;
    })
    .join('');

  return `
    <div style="width: ${PDF_WIDTH_PX}px; height: ${PDF_LETTER_HEIGHT_PX}px; background: #ffffff; color: #0f172a; font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif; box-sizing: border-box; padding: 44px 50px 38px 50px; display: flex; flex-direction: column; justify-content: space-between; overflow: hidden;">
      <div>
        <!-- Top Brand Accent Bar -->
        <div style="height: 6px; width: 100%; background: linear-gradient(90deg, #0f2342 0%, ${accentColor} 100%); border-radius: 4px; margin-bottom: 24px;"></div>

        <!-- Compact Appendix Header -->
        <div style="display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 1px solid #e2e8f0; padding-bottom: 14px; margin-bottom: 22px;">
          <div>
            <div style="font-size: 11px; font-weight: 700; color: ${accentColor}; text-transform: uppercase; letter-spacing: 0.08em;">
              ${escapeHtml(t.photoAppendixTitle)} (${totalPhotos})
            </div>
            <div style="font-size: 18px; font-weight: 800; color: #0f172a; margin-top: 4px;">
              ${escapeHtml(docLabel)} #${escapeHtml(docNumber)} &mdash; ${escapeHtml(
    clientName || 'Client'
  )}
            </div>
          </div>
          <div style="text-align: right; font-size: 11.5px; color: #64748b;">
            <div style="font-weight: 700; color: #334155;">${escapeHtml(
              businessName || 'TabTally'
            )}</div>
            <div style="margin-top: 2px;">${escapeHtml(t.pageOf(pageIndex + 1, totalPhotoPages))}</div>
          </div>
        </div>

        <!-- Fixed 2-Column Photo Table (Zero Split Across Pages) -->
        <table cellpadding="0" cellspacing="0" border="0" style="width: 100%; border-collapse: collapse; table-layout: fixed;">
          ${gridHtml}
        </table>
      </div>

      ${buildWatermarkHtml(isPro)}
    </div>
  `;
}

interface LinkHitRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface RenderedCanvasResult {
  canvas: HTMLCanvasElement;
  targetWidth: number;
  payLinkRects: LinkHitRect[];
}

async function renderHtmlElementToCanvas(
  html: string,
  html2canvas: typeof import('html2canvas').default
): Promise<RenderedCanvasResult> {
  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.left = '-10000px';
  container.style.top = '0';
  container.style.zIndex = '-1';
  container.style.background = '#ffffff';
  container.innerHTML = html;
  document.body.appendChild(container);

  try {
    const target = container.firstElementChild as HTMLElement;
    const imgs = Array.from(target.querySelectorAll('img'));
    await Promise.all(
      imgs.map(
        (img) =>
          (img.complete && img.naturalWidth > 0) ||
          new Promise<void>((res) => {
            img.onload = () => res();
            img.onerror = () => res();
          })
      )
    );

    // Measure clickable payment link elements before rasterizing so we can add real PDF hyperlinks
    const targetRect = target.getBoundingClientRect();
    const payLinkEls = Array.from(target.querySelectorAll<HTMLElement>('[data-pdf-pay-link]'));
    const payLinkRects: LinkHitRect[] = payLinkEls
      .map((el) => {
        const r = el.getBoundingClientRect();
        return {
          x: r.left - targetRect.left,
          y: r.top - targetRect.top,
          width: r.width,
          height: r.height,
        };
      })
      .filter((r) => r.width > 0 && r.height > 0);

    const canvas = await html2canvas(target, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false,
      windowWidth: PDF_WIDTH_PX,
    });

    return {
      canvas,
      targetWidth: targetRect.width || PDF_WIDTH_PX,
      payLinkRects,
    };
  } finally {
    document.body.removeChild(container);
  }
}

async function resolvePaymentAndQr(
  options: PdfDocOptions,
  isReceipt: boolean
): Promise<{
  payment: ResolvedInvoicePayment | null;
  paymentQrDataUrl: string | null;
}> {
  let payment: ResolvedInvoicePayment | null = null;
  let paymentQrDataUrl: string | null = null;
  if (
    options.kind === 'invoice' &&
    !isReceipt &&
    getEffectiveInvoiceStatus(options.doc as Invoice) !== 'Paid'
  ) {
    const inv = options.doc as Invoice;
    const totals = calculateTotals(inv.items, inv.taxRate, {
      discountType: inv.discountType,
      discountValue: inv.discountValue,
      amountPaid: inv.amountPaid,
      taxInclusive: inv.taxInclusive,
    });
    const resolved = resolveInvoicePayment(
      inv,
      options.business,
      totals.balanceDue
    );
    if (resolved.hasAnyMethod) {
      payment = resolved;
      if (resolved.showQr && resolved.resolvedUrl) {
        try {
          const QRCode = await import('qrcode');
          paymentQrDataUrl = await QRCode.toDataURL(resolved.resolvedUrl, {
            width: 180,
            margin: 1,
            color: {
              dark: '#0f2342',
              light: '#ffffff',
            },
          });
        } catch {
          paymentQrDataUrl = null;
        }
      }
    }
  }
  return { payment, paymentQrDataUrl };
}

function resolveArtifactDocTitle(options: PdfDocOptions, isReceipt: boolean): string {
  return options.kind === 'quote'
    ? (options.doc as Quote).docType === 'Estimate'
      ? 'Estimate'
      : 'Quote'
    : isReceipt
    ? 'Receipt'
    : 'Invoice';
}

/**
 * Renders the document letterhead plus dedicated 2x2 Photo Appendix pages (never splitting photos across pages).
 */
export async function generatePdfArtifact(
  options: PdfDocOptions
): Promise<GeneratedPdfArtifact> {
  const { includePhotos = true, asReceipt = false } = options;
  const isReceipt = options.kind === 'invoice' && Boolean(asReceipt);
  const photos =
    includePhotos && Array.isArray(options.doc.photos) ? options.doc.photos : [];

  const { payment, paymentQrDataUrl } = await resolvePaymentAndQr(options, isReceipt);

  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import('html2canvas'),
    import('jspdf'),
  ]);

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'letter',
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();

  // 1. Render main Quote / Estimate / Invoice / Receipt pages
  const mainHtml = buildMainLetterheadHtml({
    kind: options.kind,
    doc: options.doc,
    business: options.business,
    isPro: options.isPro,
    photoCount: photos.length,
    payment,
    paymentQrDataUrl,
    asReceipt: isReceipt,
  });

  const mainRendered = await renderHtmlElementToCanvas(mainHtml, html2canvas);
  const mainCanvas = mainRendered.canvas;
  const mainImgData = mainCanvas.toDataURL('image/jpeg', 0.92);
  const mainImgWidth = pageWidth;
  const mainImgHeight = (mainCanvas.height * mainImgWidth) / mainCanvas.width;

  let heightLeft = mainImgHeight;
  let position = 0;
  let mainPageCount = 1;

  pdf.addImage(mainImgData, 'JPEG', 0, position, mainImgWidth, mainImgHeight, undefined, 'FAST');
  heightLeft -= pageHeight;

  while (heightLeft > 4) {
    position = heightLeft - mainImgHeight;
    pdf.addPage();
    mainPageCount += 1;
    pdf.addImage(mainImgData, 'JPEG', 0, position, mainImgWidth, mainImgHeight, undefined, 'FAST');
    heightLeft -= pageHeight;
  }

  // Overlay real clickable PDF hyperlinks on the payment button, URL, and QR code
  if (payment?.resolvedUrl && mainRendered.payLinkRects.length > 0) {
    const pxToPt = pageWidth / mainRendered.targetWidth;
    for (const rect of mainRendered.payLinkRects) {
      const xPt = rect.x * pxToPt;
      const yPt = rect.y * pxToPt;
      const wPt = rect.width * pxToPt;
      const hPt = rect.height * pxToPt;
      const pageNum = Math.min(mainPageCount, Math.max(1, Math.floor(yPt / pageHeight) + 1));
      const localY = yPt - (pageNum - 1) * pageHeight;
      pdf.setPage(pageNum);
      pdf.link(xPt, localY, wPt, hPt, { url: payment.resolvedUrl });
    }
    pdf.setPage(mainPageCount);
  }

  // 2. Render dedicated Photo Appendix pages (max 4 photos per page -> zero split photos!)
  const docTitle = resolveArtifactDocTitle(options, isReceipt);

  if (photos.length > 0) {
    const appendixLang = normalizeDocLanguage(
      options.doc.language || options.business.docStyle?.defaultLanguage
    );
    const appendixT = getDocTranslations(appendixLang);
    const appendixDocLabel =
      options.kind === 'quote'
        ? (options.doc as Quote).docType === 'Estimate'
          ? appendixT.estimateLabel
          : appendixT.quoteLabel
        : isReceipt
        ? appendixT.receiptLabel
        : appendixT.invoiceLabel;
    const rawAccent = options.business.docStyle?.accentColor || '#2563eb';
    const appendixAccent = /^#[0-9a-fA-F]{6}$/.test(rawAccent)
      ? rawAccent
      : '#2563eb';
    const totalPhotoPages = Math.ceil(photos.length / PHOTOS_PER_PAGE);
    for (let pageIdx = 0; pageIdx < totalPhotoPages; pageIdx += 1) {
      const slice = photos.slice(
        pageIdx * PHOTOS_PER_PAGE,
        (pageIdx + 1) * PHOTOS_PER_PAGE
      );
      const photoPageHtml = buildPhotoAppendixPageHtml({
        photos: slice,
        pageIndex: pageIdx,
        totalPhotoPages,
        startPhotoNum: pageIdx * PHOTOS_PER_PAGE + 1,
        totalPhotos: photos.length,
        docLabel: appendixDocLabel,
        docNumber: options.doc.number,
        clientName: options.doc.clientName,
        businessName: options.business.name,
        isPro: options.isPro,
        accentColor: appendixAccent,
        t: appendixT,
      });

      const photoRendered = await renderHtmlElementToCanvas(photoPageHtml, html2canvas);
      const photoImgData = photoRendered.canvas.toDataURL('image/jpeg', 0.9);
      pdf.addPage();
      pdf.addImage(photoImgData, 'JPEG', 0, 0, pageWidth, pageHeight, undefined, 'FAST');
    }
  }

  const suffix = extractNumericSuffix(options.doc.number);
  const filename = `${docTitle}-${suffix}.pdf`;

  const dataUri = pdf.output('datauristring');
  const base64Data = dataUri.includes(',') ? dataUri.split(',')[1] : dataUri;
  const blob = pdf.output('blob');

  return { filename, base64Data, blob, docTitle };
}

/**
 * Generates a crisp PNG image of the branded Quote / Estimate / Invoice / Receipt letterhead,
 * ideal for instant WhatsApp, SMS, or MMS sharing.
 */
export async function generateImageArtifact(
  options: PdfDocOptions
): Promise<GeneratedPdfArtifact> {
  const isReceipt = options.kind === 'invoice' && Boolean(options.asReceipt);
  const { payment, paymentQrDataUrl } = await resolvePaymentAndQr(options, isReceipt);
  const { default: html2canvas } = await import('html2canvas');

  const mainHtml = buildMainLetterheadHtml({
    kind: options.kind,
    doc: options.doc,
    business: options.business,
    isPro: options.isPro,
    photoCount: 0,
    payment,
    paymentQrDataUrl,
    asReceipt: isReceipt,
  });

  const rendered = await renderHtmlElementToCanvas(mainHtml, html2canvas);
  const dataUri = rendered.canvas.toDataURL('image/png');
  const base64Data = dataUri.includes(',') ? dataUri.split(',')[1] : dataUri;
  const blob = await new Promise<Blob>((resolve, reject) => {
    rendered.canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Could not encode PNG image.'))),
      'image/png'
    );
  });

  const docTitle = resolveArtifactDocTitle(options, isReceipt);
  const suffix = extractNumericSuffix(options.doc.number);
  const filename = `${docTitle}-${suffix}.png`;

  return { filename, base64Data, blob, docTitle };
}

/**
 * Generates and directly downloads (web) or natively shares/saves (Android) a branded PDF file.
 */
export async function generateAndDownloadPdf(options: PdfDocOptions): Promise<string> {
  const artifact = await generatePdfArtifact(options);

  const { isNativeAndroid, shareNativeFile } = await import('./nativeShare');
  if (isNativeAndroid()) {
    await shareNativeFile({
      filename: artifact.filename,
      base64Data: artifact.base64Data,
      mimeType: 'application/pdf',
      title: `${artifact.docTitle} #${options.doc.number}`,
    });
    return artifact.filename;
  }

  const url = URL.createObjectURL(artifact.blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = artifact.filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  return artifact.filename;
}

/**
 * Generates a PNG image of the document and shares it natively (Android / Mobile Web Share)
 * or downloads it directly on Desktop so it can be pasted straight into WhatsApp / SMS.
 */
export async function generateAndShareImage(
  options: PdfDocOptions,
  shareText?: string
): Promise<{ filename: string; method: 'native' | 'webshare' | 'download' }> {
  const artifact = await generateImageArtifact(options);

  const { isNativeAndroid, shareNativeFile } = await import('./nativeShare');
  if (isNativeAndroid()) {
    await shareNativeFile({
      filename: artifact.filename,
      base64Data: artifact.base64Data,
      mimeType: 'image/png',
      title: `${artifact.docTitle} #${options.doc.number}`,
    });
    return { filename: artifact.filename, method: 'native' };
  }

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof File !== 'undefined'
  ) {
    const file = new File([artifact.blob], artifact.filename, {
      type: 'image/png',
    });
    const shareData: ShareData = {
      title: `${artifact.docTitle} #${options.doc.number}`,
      files: [file],
      ...(shareText ? { text: shareText } : {}),
    };
    if (
      typeof navigator.canShare === 'function' &&
      navigator.canShare(shareData)
    ) {
      await navigator.share(shareData);
      return { filename: artifact.filename, method: 'webshare' };
    }
  }

  const url = URL.createObjectURL(artifact.blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = artifact.filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  return { filename: artifact.filename, method: 'download' };
}
