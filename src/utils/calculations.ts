import type { CurrencySymbol, Invoice, InvoiceStatus, LineItem } from '../types';

export interface DocumentTotals {
  subtotal: number;
  taxableSubtotal: number;
  taxAmount: number;
  total: number;
}

export function calculateTotals(items: LineItem[], taxRate: number): DocumentTotals {
  let subtotal = 0;
  let taxableSubtotal = 0;

  for (const item of items) {
    const qty = Number.isFinite(item.quantity) ? Math.max(0, item.quantity) : 0;
    const price = Number.isFinite(item.unitPrice) ? Math.max(0, item.unitPrice) : 0;
    const lineTotal = roundCurrency(qty * price);
    subtotal += lineTotal;
    if (item.taxable) {
      taxableSubtotal += lineTotal;
    }
  }

  subtotal = roundCurrency(subtotal);
  taxableSubtotal = roundCurrency(taxableSubtotal);
  const safeRate = Number.isFinite(taxRate) ? Math.max(0, taxRate) : 0;
  const taxAmount = roundCurrency((taxableSubtotal * safeRate) / 100);
  const total = roundCurrency(subtotal + taxAmount);

  return { subtotal, taxableSubtotal, taxAmount, total };
}

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatMoney(amount: number, currency: CurrencySymbol = '$'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const abs = Math.abs(safe);
  const formatted = abs.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return safe < 0 ? `-${currency}${formatted}` : `${currency}${formatted}`;
}

export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(baseDateISO: string, days: number): string {
  const parts = baseDateISO.split('-').map(Number);
  const date =
    parts.length === 3
      ? new Date(parts[0], parts[1] - 1, parts[2])
      : new Date();
  date.setDate(date.getDate() + days);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDisplayDate(isoDate: string): string {
  if (!isoDate) return '—';
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3) return isoDate;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatTimestamp(isoString: string | null): string {
  if (!isoString) return 'Never';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Never';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function getEffectiveInvoiceStatus(invoice: Invoice): InvoiceStatus {
  if (invoice.status === 'Paid') return 'Paid';
  if (invoice.dueDate && invoice.dueDate < todayISO()) {
    return 'Overdue';
  }
  return invoice.status;
}

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function extractNumericSuffix(docNumber: string): string {
  const match = docNumber.match(/(\d+)$/);
  return match ? match[1] : docNumber.replace(/[^a-zA-Z0-9-]/g, '');
}
