import type { BusinessProfile, Invoice, Quote } from '../types';
import {
  calculateTotals,
  extractNumericSuffix,
  formatDisplayDate,
  formatMoney,
  getEffectiveInvoiceStatus,
  roundCurrency,
} from '../utils/calculations';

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

interface PdfDocOptions {
  kind: 'quote' | 'invoice';
  doc: Quote | Invoice;
  business: BusinessProfile;
  isPro: boolean;
}

function buildLetterheadHtml({ kind, doc, business, isPro }: PdfDocOptions): string {
  const isQuote = kind === 'quote';
  const title = isQuote ? 'QUOTE' : 'INVOICE';
  const totals = calculateTotals(doc.items, doc.taxRate);
  const invoiceStatus = !isQuote ? getEffectiveInvoiceStatus(doc as Invoice) : null;
  const dateLabel = isQuote ? 'Valid Until' : 'Due Date';
  const secondaryDate = isQuote ? (doc as Quote).validUntil : (doc as Invoice).dueDate;

  const defaultLogoUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/icons/icon-192.png`
      : '/icons/icon-192.png';

  const logoBlock = business.logoBase64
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

  const businessNameLine = business.logoBase64
    ? `<div style="font-size: 16px; font-weight: 700; color: #0f172a; margin-bottom: 4px;">${escapeHtml(
        business.name || 'My Cleaning Business'
      )}</div>`
    : '';

  const rowsHtml = doc.items
    .map((item, idx) => {
      const lineAmt = roundCurrency(item.quantity * item.unitPrice);
      const rowBg = idx % 2 === 1 ? '#f8fafc' : '#ffffff';
      return `
        <tr style="background: ${rowBg}; border-bottom: 1px solid #e2e8f0;">
          <td style="padding: 12px 14px; color: #0f172a; font-size: 13px; line-height: 1.45;">
            <div style="font-weight: 600;">${escapeHtml(item.description || 'Service Item')}</div>
            ${
              !item.taxable && doc.taxRate > 0
                ? `<div style="font-size: 11px; color: #64748b; margin-top: 2px;">Tax-exempt</div>`
                : ''
            }
          </td>
          <td style="padding: 12px 10px; text-align: right; color: #334155; font-size: 13px; font-family: 'JetBrains Mono', monospace; white-space: nowrap;">
            ${item.quantity}
          </td>
          <td style="padding: 12px 10px; text-align: right; color: #334155; font-size: 13px; font-family: 'JetBrains Mono', monospace; white-space: nowrap;">
            ${escapeHtml(formatMoney(item.unitPrice, doc.currency))}
          </td>
          <td style="padding: 12px 14px; text-align: right; color: #0f172a; font-weight: 600; font-size: 13px; font-family: 'JetBrains Mono', monospace; white-space: nowrap;">
            ${escapeHtml(formatMoney(lineAmt, doc.currency))}
          </td>
        </tr>
      `;
    })
    .join('');

  const pillBase =
    'display: inline-block; margin-top: 8px; padding: 6px 12px; border-radius: 999px; font-size: 11px; font-weight: 700; line-height: 1; letter-spacing: 0.08em; text-transform: uppercase;';

  const statusPill =
    !isQuote && invoiceStatus === 'Paid'
      ? `<div style="${pillBase} background: #d1fae5; color: #065f46;">PAID</div>`
      : !isQuote && invoiceStatus === 'Overdue'
      ? `<div style="${pillBase} background: #fee2e2; color: #991b1b;">OVERDUE</div>`
      : isQuote
      ? `<div style="${pillBase} background: #eff6ff; color: #1d4ed8;">${escapeHtml(
          (doc as Quote).status
        )}</div>`
      : `<div style="${pillBase} background: #fef3c7; color: #92400e;">UNPAID</div>`;

  const watermarkHtml = isPro
    ? ''
    : `
      <div style="margin-top: 32px; padding-top: 14px; border-top: 1px solid #e2e8f0; text-align: center; font-size: 11px; color: #94a3b8; letter-spacing: 0.01em;">
        Created with TabTally &bull; tabtallystudio.com
      </div>
    `;

  return `
    <div style="width: 794px; min-height: 1080px; background: #ffffff; color: #0f172a; font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif; box-sizing: border-box; padding: 48px 50px 42px 50px; display: flex; flex-direction: column; justify-content: space-between;">
      <div>
        <!-- Top Brand Accent Bar -->
        <div style="height: 6px; width: 100%; background: linear-gradient(90deg, #0f2342 0%, #2563eb 100%); border-radius: 4px; margin-bottom: 30px;"></div>

        <!-- Header Row -->
        <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 28px; margin-bottom: 34px;">
          <div style="max-width: 58%;">
            ${logoBlock}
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
                business.taxNumber
                  ? `<div style="margin-top: 3px; color: #334155; font-weight: 600;">${escapeHtml(
                      business.taxNumber
                    )}</div>`
                  : ''
              }
            </div>
          </div>

          <div style="text-align: right; min-width: 210px;">
            <div style="font-size: 32px; font-weight: 800; color: #2563eb; letter-spacing: 0.04em; line-height: 1;">
              ${title}
            </div>
            <div style="font-size: 15px; font-weight: 700; color: #0f172a; margin-top: 8px; font-family: 'JetBrains Mono', monospace;">
              #${escapeHtml(doc.number)}
            </div>
            ${statusPill}
            <div style="margin-top: 14px; font-size: 12.5px; color: #475569; line-height: 1.7;">
              <div><span style="color: #64748b;">Issue Date:</span> <strong style="color: #0f172a;">${escapeHtml(
                formatDisplayDate(doc.issueDate)
              )}</strong></div>
              <div><span style="color: #64748b;">${dateLabel}:</span> <strong style="color: #0f172a;">${escapeHtml(
                formatDisplayDate(secondaryDate)
              )}</strong></div>
              ${
                !isQuote && (doc as Invoice).sourceQuoteNumber
                  ? `<div><span style="color: #64748b;">From Quote:</span> <strong style="color: #0f172a;">#${escapeHtml(
                      (doc as Invoice).sourceQuoteNumber || ''
                    )}</strong></div>`
                  : ''
              }
            </div>
          </div>
        </div>

        <!-- Client & Service Address Card -->
        <div style="display: flex; justify-content: space-between; gap: 24px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px 20px; margin-bottom: 28px;">
          <div style="flex: 1;">
            <div style="font-size: 11px; font-weight: 700; color: #2563eb; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 6px;">
              ${isQuote ? 'Prepared For' : 'Bill To'}
            </div>
            <div style="font-size: 15px; font-weight: 700; color: #0f172a; margin-bottom: 3px;">
              ${escapeHtml(doc.clientName || 'Valued Client')}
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
          <div style="flex: 1; border-left: 1px solid #e2e8f0; padding-left: 20px;">
            <div style="font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 6px;">
              Service Property Address
            </div>
            <div style="font-size: 13px; color: #334155; line-height: 1.55;">
              ${doc.serviceAddress ? nl2br(doc.serviceAddress) : 'On file'}
            </div>
          </div>
        </div>

        <!-- Line Items Table -->
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 26px;">
          <thead>
            <tr style="background: #0f2342; color: #ffffff;">
              <th style="padding: 11px 14px; text-align: left; font-size: 11.5px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; border-top-left-radius: 8px;">
                Description
              </th>
              <th style="padding: 11px 10px; text-align: right; font-size: 11.5px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; width: 72px;">
                Qty/Hrs
              </th>
              <th style="padding: 11px 10px; text-align: right; font-size: 11.5px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; width: 115px;">
                Unit Price
              </th>
              <th style="padding: 11px 14px; text-align: right; font-size: 11.5px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; width: 120px; border-top-right-radius: 8px;">
                Amount
              </th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>

        <!-- Totals Box -->
        <div style="display: flex; justify-content: flex-end; margin-bottom: 30px;">
          <div style="width: 290px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px 18px;">
            <div style="display: flex; justify-content: space-between; font-size: 13px; color: #475569; margin-bottom: 8px;">
              <span>Subtotal</span>
              <span style="font-family: 'JetBrains Mono', monospace; color: #0f172a; font-weight: 600;">${escapeHtml(
                formatMoney(totals.subtotal, doc.currency)
              )}</span>
            </div>
            <div style="display: flex; justify-content: space-between; font-size: 13px; color: #475569; margin-bottom: 12px;">
              <span>${escapeHtml(doc.taxLabel || 'Tax')} (${doc.taxRate}%)</span>
              <span style="font-family: 'JetBrains Mono', monospace; color: #0f172a; font-weight: 600;">${escapeHtml(
                formatMoney(totals.taxAmount, doc.currency)
              )}</span>
            </div>
            <div style="display: flex; justify-content: space-between; align-items: center; padding-top: 12px; border-top: 2px solid #2563eb;">
              <span style="font-size: 14px; font-weight: 800; color: #0f172a; text-transform: uppercase; letter-spacing: 0.04em;">
                ${isQuote ? 'Estimated Total' : 'Total Due'}
              </span>
              <span style="font-size: 19px; font-weight: 800; color: #2563eb; font-family: 'JetBrains Mono', monospace;">
                ${escapeHtml(formatMoney(totals.total, doc.currency))}
              </span>
            </div>
          </div>
        </div>

        <!-- Notes & Terms -->
        ${
          doc.notes
            ? `
          <div style="background: #ffffff; border: 1px solid #e2e8f0; border-left: 4px solid #2563eb; border-radius: 8px; padding: 14px 16px;">
            <div style="font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 6px;">
              Notes &amp; Terms
            </div>
            <div style="font-size: 12.5px; color: #334155; line-height: 1.6;">
              ${nl2br(doc.notes)}
            </div>
          </div>
        `
            : ''
        }
      </div>

      ${watermarkHtml}
    </div>
  `;
}

/**
 * Generates and directly downloads a crisp, branded PDF file (e.g., Quote-1001.pdf or Invoice-1001.pdf).
 */
export async function generateAndDownloadPdf(options: PdfDocOptions): Promise<string> {
  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.left = '-10000px';
  container.style.top = '0';
  container.style.zIndex = '-1';
  container.style.background = '#ffffff';
  container.innerHTML = buildLetterheadHtml(options);
  document.body.appendChild(container);

  try {
    const target = container.firstElementChild as HTMLElement;

    // Wait briefly for embedded base64 images to decode
    const imgs = Array.from(target.querySelectorAll('img'));
    await Promise.all(
      imgs.map(
        (img) =>
          img.complete ||
          new Promise<void>((res) => {
            img.onload = () => res();
            img.onerror = () => res();
          })
      )
    );

    const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
      import('html2canvas'),
      import('jspdf'),
    ]);

    const canvas = await html2canvas(target, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false,
      windowWidth: 794,
    });

    const imgData = canvas.toDataURL('image/jpeg', 0.95);
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'pt',
      format: 'letter',
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const imgWidth = pageWidth;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    let heightLeft = imgHeight;
    let position = 0;

    pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
    heightLeft -= pageHeight;

    while (heightLeft > 2) {
      position = heightLeft - imgHeight;
      pdf.addPage();
      pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
      heightLeft -= pageHeight;
    }

    const suffix = extractNumericSuffix(options.doc.number);
    const filename =
      options.kind === 'quote' ? `Quote-${suffix}.pdf` : `Invoice-${suffix}.pdf`;

    const { Capacitor } = await import('@capacitor/core');
    if (Capacitor.isNativePlatform()) {
      const [{ Filesystem, Directory }, { Share }] = await Promise.all([
        import('@capacitor/filesystem'),
        import('@capacitor/share'),
      ]);
      const dataUri = pdf.output('datauristring');
      const base64Data = dataUri.includes(',') ? dataUri.split(',')[1] : dataUri;
      const saved = await Filesystem.writeFile({
        path: filename,
        data: base64Data,
        directory: Directory.Cache,
      });
      await Share.share({
        title: filename,
        text: `${options.kind === 'quote' ? 'Quote' : 'Invoice'} #${options.doc.number}`,
        files: [saved.uri],
        dialogTitle: `Save or Share ${filename}`,
      });
    } else {
      pdf.save(filename);
    }

    return filename;
  } finally {
    document.body.removeChild(container);
  }
}
