import type { Invoice } from '../types';
import { calculateTotals, getEffectiveInvoiceStatus } from '../utils/calculations';

function escapeCsvCell(value: string | number | boolean): string {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export interface ExportInvoicesCsvOptions {
  periodLabel?: string;
  filenameSlug?: string;
  includeDisclaimerRow?: boolean;
}

/**
 * Generates an accountant-friendly CSV export of invoices including discounts, taxes, deposits, and balances.
 */
export async function exportInvoicesCsv(
  invoices: Invoice[],
  options?: ExportInvoicesCsvOptions
): Promise<string> {
  const headers = [
    'Invoice #',
    'Status',
    'Issue Date',
    'Due Date',
    'Paid Date',
    'Client Name',
    'Client Email',
    'Currency',
    'Subtotal',
    'Discount',
    'Tax Label',
    'Tax Rate (%)',
    'Tax Inclusive',
    'Tax Amount',
    'Total',
    'Amount Paid',
    'Balance Due',
    'Sample',
  ];

  const rows = invoices.map((inv) => {
    const effectiveStatus = getEffectiveInvoiceStatus(inv);
    const totals = calculateTotals(inv.items, inv.taxRate, {
      discountType: inv.discountType,
      discountValue: inv.discountValue,
      amountPaid: effectiveStatus === 'Paid' ? undefined : inv.amountPaid,
      taxInclusive: inv.taxInclusive,
    });

    const recordedPaid =
      effectiveStatus === 'Paid' ? totals.total : totals.amountPaid;
    const balanceDue =
      effectiveStatus === 'Paid' ? 0 : totals.balanceDue;

    return [
      inv.number,
      effectiveStatus,
      inv.issueDate,
      inv.dueDate,
      inv.paidAt ? inv.paidAt.slice(0, 10) : '',
      inv.clientName,
      inv.clientEmail,
      inv.currency,
      totals.subtotal.toFixed(2),
      totals.discountAmount.toFixed(2),
      inv.taxLabel,
      inv.taxRate,
      inv.taxInclusive ? 'Yes' : 'No',
      totals.taxAmount.toFixed(2),
      totals.total.toFixed(2),
      recordedPaid.toFixed(2),
      balanceDue.toFixed(2),
      inv.isSample ? 'Yes' : 'No',
    ].map(escapeCsvCell);
  });

  const csvLines: string[] = [];
  if (options?.includeDisclaimerRow) {
    const periodNote = options.periodLabel ? ` (${options.periodLabel})` : '';
    csvLines.push(
      [
        `TabTally Summary Export${periodNote} — ESTIMATE ONLY. For informational recordkeeping only; not tax or accounting advice. Verify all figures with bank records and a qualified accountant before filing taxes.`,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }
  csvLines.push(headers.map(escapeCsvCell).join(','));
  for (const r of rows) {
    csvLines.push(r.join(','));
  }

  const csvContent =
    '\uFEFF' + // UTF-8 BOM so Excel opens currency/symbols cleanly
    csvLines.join('\r\n');

  const datePart = new Date().toISOString().slice(0, 10);
  const slug = options?.filenameSlug ? `-${options.filenameSlug}` : '';
  const filename = `tabtally-invoices${slug}-${datePart}.csv`;

  const { isNativeAndroid, shareNativeFile } = await import('./nativeShare');
  if (isNativeAndroid()) {
    const bytes = new TextEncoder().encode(csvContent);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 1) {
      binary += String.fromCharCode(bytes[i]);
    }
    const base64Data = btoa(binary);
    await shareNativeFile({
      filename,
      base64Data,
      mimeType: 'text/csv',
      title: 'TabTally Invoices CSV Export',
    });
    return filename;
  }

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  return filename;
}
