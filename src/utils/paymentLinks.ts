import type { BusinessProfile, Invoice } from '../types';
import { getCurrencyOption, roundCurrency } from './calculations';

export interface ResolvedInvoicePayment {
  enabled: boolean;
  hasAnyMethod: boolean;
  rawUrl: string;
  resolvedUrl: string;
  isUrlValid: boolean;
  isCustomOverride: boolean;
  isPaypalAutoAmountApplied: boolean;
  linkLabel: string;
  eTransferEmail: string;
  paymentInstructions: string;
  showQr: boolean;
}

/**
 * Safely normalizes a user-supplied payment URL (Stripe Payment Link, Square, PayPal.me, Wise, etc.).
 * Only allows http:// and https:// schemes to prevent unsafe links.
 */
export function normalizePaymentUrl(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';

  // Reject dangerous or unsupported protocols explicitly
  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) {
    return '';
  }

  const withScheme = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return '';
    }
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return '';
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

export function isValidPaymentUrl(raw: string): boolean {
  const trimmed = (raw || '').trim();
  if (!trimmed) return true; // empty is allowed (not configured)
  return normalizePaymentUrl(trimmed).length > 0;
}

/**
 * Appends exact invoice amount + currency to a clean PayPal.me handle URL
 * (e.g. https://paypal.me/YourBusiness -> https://paypal.me/YourBusiness/245.00CAD)
 * only when the URL has a single handle segment and no amount already specified.
 */
function maybeAppendPaypalAmount(
  normalizedUrl: string,
  totalAmount: number,
  currencyCode: string,
  autoAppend: boolean
): { url: string; applied: boolean } {
  if (!autoAppend || !normalizedUrl || !(totalAmount > 0)) {
    return { url: normalizedUrl, applied: false };
  }

  try {
    const parsed = new URL(normalizedUrl);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    if (host !== 'paypal.me') {
      return { url: normalizedUrl, applied: false };
    }

    const segments = parsed.pathname.split('/').filter(Boolean);
    // Only append when path is strictly /<handle> (avoid overwriting an already-specified amount)
    if (segments.length !== 1) {
      return { url: normalizedUrl, applied: false };
    }

    const currencyOpt = getCurrencyOption(currencyCode);
    const safeTotal = roundCurrency(totalAmount);
    const amountStr =
      currencyOpt.decimals === 0
        ? String(Math.round(safeTotal))
        : safeTotal.toFixed(currencyOpt.decimals);

    const handle = segments[0];
    return {
      url: `https://paypal.me/${handle}/${amountStr}${currencyOpt.code}`,
      applied: true,
    };
  } catch {
    return { url: normalizedUrl, applied: false };
  }
}

/**
 * Resolves the effective payment link, QR settings, and e-Transfer / bank instructions for an invoice.
 */
export function resolveInvoicePayment(
  invoice: Invoice,
  business: BusinessProfile,
  totalAmount: number
): ResolvedInvoicePayment {
  const enabled = invoice.includePaymentOptions !== false;
  const overrideRaw = (invoice.paymentLinkOverride || '').trim();
  const defaultRaw = (business.paymentLinkUrl || '').trim();
  const isCustomOverride = overrideRaw.length > 0;
  const rawUrl = isCustomOverride ? overrideRaw : defaultRaw;

  const normalized = normalizePaymentUrl(rawUrl);
  const isUrlValid = rawUrl.length === 0 || normalized.length > 0;

  // Only auto-append PayPal.me amount on the default link (or custom PayPal.me handle without an amount)
  const paypalResult = maybeAppendPaypalAmount(
    normalized,
    totalAmount,
    invoice.currency,
    Boolean(business.autoAppendPaypalAmount)
  );

  const eTransferEmail = (business.eTransferEmail || '').trim();
  const paymentInstructions = (business.paymentInstructions || '').trim();
  const linkLabel = (business.paymentLinkLabel || 'Pay Online').trim() || 'Pay Online';

  const hasValidLink = paypalResult.url.length > 0;
  const hasAnyMethod =
    enabled &&
    (hasValidLink || eTransferEmail.length > 0 || paymentInstructions.length > 0);

  return {
    enabled,
    hasAnyMethod,
    rawUrl,
    resolvedUrl: paypalResult.url,
    isUrlValid,
    isCustomOverride,
    isPaypalAutoAmountApplied: paypalResult.applied,
    linkLabel,
    eTransferEmail,
    paymentInstructions,
    showQr: Boolean(business.showPaymentQrOnPdf) && hasValidLink,
  };
}
