import type {
  CurrencyCode,
  CurrencyOption,
  DiscountType,
  Invoice,
  InvoiceStatus,
  LineItem,
} from '../types';

export const CURRENCIES: CurrencyOption[] = [
  { code: 'CAD', symbol: 'CA$', name: 'Canadian Dollar', decimals: 2 },
  { code: 'USD', symbol: '$', name: 'US Dollar', decimals: 2 },
  { code: 'GBP', symbol: '£', name: 'British Pound', decimals: 2 },
  { code: 'EUR', symbol: '€', name: 'Euro', decimals: 2 },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', decimals: 2 },
  { code: 'NZD', symbol: 'NZ$', name: 'New Zealand Dollar', decimals: 2 },
  { code: 'MXN', symbol: 'MX$', name: 'Mexican Peso', decimals: 2 },
  { code: 'CHF', symbol: 'CHF ', name: 'Swiss Franc', decimals: 2 },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen', decimals: 0 },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee', decimals: 2 },
  { code: 'ZAR', symbol: 'R', name: 'South African Rand', decimals: 2 },
];

export function normalizeCurrencyCode(raw: unknown): CurrencyCode {
  if (typeof raw !== 'string') return 'CAD';
  const trimmed = raw.trim().toUpperCase();
  const matched = CURRENCIES.find((c) => c.code === trimmed);
  if (matched) return matched.code;
  // Backwards compatibility for legacy symbol-only values stored in localStorage
  if (raw === '$') return 'CAD';
  if (raw === '£') return 'GBP';
  if (raw === '€') return 'EUR';
  return 'CAD';
}

export function getCurrencyOption(code: CurrencyCode | string): CurrencyOption {
  const normalized = normalizeCurrencyCode(code);
  return CURRENCIES.find((c) => c.code === normalized) || CURRENCIES[0];
}

export interface DocumentTotals {
  subtotal: number;
  discountAmount: number;
  discountedSubtotal: number;
  taxableSubtotal: number;
  taxAmount: number;
  taxInclusive: boolean;
  total: number;
  amountPaid: number;
  balanceDue: number;
}

export interface TotalsOptions {
  discountType?: DiscountType;
  discountValue?: number;
  amountPaid?: number;
  taxInclusive?: boolean;
}

export function calculateTotals(
  items: LineItem[],
  taxRate: number,
  options?: TotalsOptions
): DocumentTotals {
  let subtotal = 0;
  let rawTaxableSubtotal = 0;

  for (const item of items) {
    const qty = Number.isFinite(item.quantity) ? Math.max(0, item.quantity) : 0;
    const price = Number.isFinite(item.unitPrice) ? Math.max(0, item.unitPrice) : 0;
    const lineTotal = roundCurrency(qty * price);
    subtotal += lineTotal;
    if (item.taxable) {
      rawTaxableSubtotal += lineTotal;
    }
  }

  subtotal = roundCurrency(subtotal);
  rawTaxableSubtotal = roundCurrency(rawTaxableSubtotal);

  const rawDiscountVal =
    options?.discountValue && Number.isFinite(options.discountValue)
      ? Math.max(0, options.discountValue)
      : 0;
  const discountType: DiscountType =
    options?.discountType === 'fixed' ? 'fixed' : 'percent';

  let discountAmount = 0;
  if (rawDiscountVal > 0 && subtotal > 0) {
    if (discountType === 'fixed') {
      discountAmount = roundCurrency(Math.min(subtotal, rawDiscountVal));
    } else {
      const clampedPct = Math.min(100, rawDiscountVal);
      discountAmount = roundCurrency((subtotal * clampedPct) / 100);
    }
  }

  const discountedSubtotal = roundCurrency(Math.max(0, subtotal - discountAmount));
  const taxableSubtotal =
    discountAmount > 0 && subtotal > 0
      ? roundCurrency(rawTaxableSubtotal * (discountedSubtotal / subtotal))
      : rawTaxableSubtotal;

  const safeRate = Number.isFinite(taxRate) ? Math.max(0, taxRate) : 0;
  const taxInclusive = Boolean(options?.taxInclusive);
  const taxAmount = taxInclusive
    ? safeRate > 0
      ? roundCurrency(taxableSubtotal * (safeRate / (100 + safeRate)))
      : 0
    : roundCurrency((taxableSubtotal * safeRate) / 100);
  const total = taxInclusive
    ? discountedSubtotal
    : roundCurrency(discountedSubtotal + taxAmount);

  const rawPaid =
    options?.amountPaid && Number.isFinite(options.amountPaid)
      ? Math.max(0, options.amountPaid)
      : 0;
  const amountPaid = roundCurrency(Math.min(total, rawPaid));
  const balanceDue = roundCurrency(Math.max(0, total - amountPaid));

  return {
    subtotal,
    discountAmount,
    discountedSubtotal,
    taxableSubtotal,
    taxAmount,
    taxInclusive,
    total,
    amountPaid,
    balanceDue,
  };
}

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatMoney(
  amount: number,
  currency: CurrencyCode | string = 'CAD',
  showCode = false
): string {
  const opt = getCurrencyOption(currency);
  const safe = Number.isFinite(amount) ? amount : 0;
  const abs = Math.abs(safe);
  const formatted = abs.toLocaleString('en-US', {
    minimumFractionDigits: opt.decimals,
    maximumFractionDigits: opt.decimals,
  });
  const base = safe < 0 ? `-${opt.symbol}${formatted}` : `${opt.symbol}${formatted}`;
  return showCode ? `${base} ${opt.code}` : base;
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

export function daysBetweenISO(startISO: string, endISO: string): number {
  const s = startISO.split('-').map(Number);
  const e = endISO.split('-').map(Number);
  if (s.length !== 3 || e.length !== 3) return 0;
  const startUtc = Date.UTC(s[0], s[1] - 1, s[2]);
  const endUtc = Date.UTC(e[0], e[1] - 1, e[2]);
  return Math.round((endUtc - startUtc) / (1000 * 60 * 60 * 24));
}

export function daysOverdue(dueDateISO: string): number {
  if (!dueDateISO) return 0;
  return Math.max(0, daysBetweenISO(dueDateISO, todayISO()));
}

export function addRecurrenceInterval(
  baseDateISO: string,
  recurrence: 'none' | 'weekly' | 'biweekly' | 'monthly' | 'quarterly'
): string {
  const base = baseDateISO || todayISO();
  if (recurrence === 'weekly') return addDaysISO(base, 7);
  if (recurrence === 'biweekly') return addDaysISO(base, 14);
  if (recurrence === 'monthly' || recurrence === 'quarterly') {
    const months = recurrence === 'monthly' ? 1 : 3;
    const parts = base.split('-').map(Number);
    const year = parts.length === 3 ? parts[0] : new Date().getFullYear();
    const monthIdx = parts.length === 3 ? parts[1] - 1 : new Date().getMonth();
    const day = parts.length === 3 ? parts[2] : new Date().getDate();

    const targetMonthDate = new Date(year, monthIdx + months, 1);
    const maxDay = new Date(
      targetMonthDate.getFullYear(),
      targetMonthDate.getMonth() + 1,
      0
    ).getDate();
    const clampedDay = Math.min(day, maxDay);
    const y = targetMonthDate.getFullYear();
    const m = String(targetMonthDate.getMonth() + 1).padStart(2, '0');
    const d = String(clampedDay).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return base;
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
