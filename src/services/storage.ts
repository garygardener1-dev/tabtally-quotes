import type {
  AppData,
  BackupPayload,
  Invoice,
  Quote,
  SavedTermSnippet,
  ServicePreset,
} from '../types';
import {
  createInitialAppData,
  DEFAULT_BUSINESS_PROFILE,
  DEFAULT_DOCUMENT_STYLE,
  DEFAULT_TERMS_SNIPPETS,
  GENERAL_SERVICE_PRESETS,
} from '../data/sampleData';
import { normalizeCurrencyCode } from '../utils/calculations';

export const STORAGE_KEY = 'tabtally_quotes_app_v1';

function migrateSavedTerms(raw: unknown): SavedTermSnippet[] {
  if (!Array.isArray(raw)) {
    return DEFAULT_TERMS_SNIPPETS.map((t) => ({ ...t }));
  }
  return raw
    .filter((t): t is Partial<SavedTermSnippet> => Boolean(t && typeof t === 'object'))
    .map((t, idx) => ({
      id: typeof t.id === 'string' && t.id ? t.id : `term_${idx + 1}`,
      title:
        typeof t.title === 'string' && t.title.trim()
          ? t.title.trim()
          : `Term #${idx + 1}`,
      text: typeof t.text === 'string' ? t.text.trim() : '',
    }))
    .filter((t) => t.text.length > 0);
}

function migrateQuote(raw: Partial<Quote>): Quote {
  return {
    id: raw.id || 'quote_migrated',
    docType: raw.docType === 'Estimate' ? 'Estimate' : 'Quote',
    number: raw.number || 'QT-1000',
    language: raw.language,
    clientId: raw.clientId,
    clientName: raw.clientName || 'Client',
    clientEmail: raw.clientEmail || '',
    clientPhone: raw.clientPhone || '',
    serviceAddress: raw.serviceAddress || '',
    issueDate: raw.issueDate || '',
    validUntil: raw.validUntil || '',
    status: raw.status || 'Draft',
    items: Array.isArray(raw.items) ? raw.items : [],
    photos: Array.isArray(raw.photos) ? raw.photos : [],
    taxLabel: raw.taxLabel ?? 'HST',
    taxRate: typeof raw.taxRate === 'number' ? raw.taxRate : 0,
    taxInclusive: Boolean(raw.taxInclusive),
    currency: normalizeCurrencyCode(raw.currency),
    discountType: raw.discountType === 'fixed' ? 'fixed' : 'percent',
    discountValue: typeof raw.discountValue === 'number' && raw.discountValue > 0 ? raw.discountValue : 0,
    customerSignature:
      raw.customerSignature && typeof raw.customerSignature.dataUrl === 'string'
        ? raw.customerSignature
        : null,
    notes: raw.notes || '',
    convertedInvoiceId: raw.convertedInvoiceId,
    convertedInvoiceNumber: raw.convertedInvoiceNumber,
    isSample: Boolean(raw.isSample),
    createdAt: raw.createdAt || new Date().toISOString(),
    updatedAt: raw.updatedAt || new Date().toISOString(),
  };
}

function migrateInvoice(raw: Partial<Invoice>): Invoice {
  return {
    id: raw.id || 'inv_migrated',
    number: raw.number || 'INV-1000',
    language: raw.language,
    sourceQuoteId: raw.sourceQuoteId,
    sourceQuoteNumber: raw.sourceQuoteNumber,
    sourceDocType: raw.sourceDocType === 'Estimate' ? 'Estimate' : raw.sourceDocType === 'Quote' ? 'Quote' : undefined,
    clientId: raw.clientId,
    clientName: raw.clientName || 'Client',
    clientEmail: raw.clientEmail || '',
    clientPhone: raw.clientPhone || '',
    serviceAddress: raw.serviceAddress || '',
    issueDate: raw.issueDate || '',
    dueDate: raw.dueDate || '',
    status: raw.status || 'Unpaid',
    paidAt: raw.paidAt,
    items: Array.isArray(raw.items) ? raw.items : [],
    photos: Array.isArray(raw.photos) ? raw.photos : [],
    taxLabel: raw.taxLabel ?? 'HST',
    taxRate: typeof raw.taxRate === 'number' ? raw.taxRate : 0,
    taxInclusive: Boolean(raw.taxInclusive),
    currency: normalizeCurrencyCode(raw.currency),
    discountType: raw.discountType === 'fixed' ? 'fixed' : 'percent',
    discountValue: typeof raw.discountValue === 'number' && raw.discountValue > 0 ? raw.discountValue : 0,
    amountPaid: typeof raw.amountPaid === 'number' && raw.amountPaid > 0 ? raw.amountPaid : 0,
    notes: raw.notes || '',
    paymentLinkOverride:
      typeof raw.paymentLinkOverride === 'string' ? raw.paymentLinkOverride : '',
    includePaymentOptions: raw.includePaymentOptions !== false,
    recurrence: raw.recurrence || 'none',
    nextRecurrenceDate: raw.nextRecurrenceDate,
    lastReminderSentAt: raw.lastReminderSentAt,
    reminderCount: typeof raw.reminderCount === 'number' ? raw.reminderCount : 0,
    isSample: Boolean(raw.isSample),
    createdAt: raw.createdAt || new Date().toISOString(),
    updatedAt: raw.updatedAt || new Date().toISOString(),
  };
}

function migrateServiceCatalog(raw: unknown): ServicePreset[] {
  if (!Array.isArray(raw)) {
    return GENERAL_SERVICE_PRESETS.map((p) => ({ ...p }));
  }
  return raw
    .filter((p): p is Partial<ServicePreset> => Boolean(p && typeof p === 'object'))
    .map((p, idx) => ({
      id: typeof p.id === 'string' && p.id ? p.id : `preset_${idx + 1}`,
      label: typeof p.label === 'string' && p.label.trim() ? p.label.trim() : 'Service Item',
      description:
        typeof p.description === 'string' && p.description.trim()
          ? p.description.trim()
          : typeof p.label === 'string'
          ? p.label.trim()
          : 'Service Item',
      defaultQty: typeof p.defaultQty === 'number' && p.defaultQty > 0 ? p.defaultQty : 1,
      defaultPrice: typeof p.defaultPrice === 'number' && p.defaultPrice >= 0 ? p.defaultPrice : 0,
      unitLabel: typeof p.unitLabel === 'string' && p.unitLabel.trim() ? p.unitLabel.trim() : 'job',
      taxable: p.taxable !== false,
    }));
}

export function loadAppData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialAppData();
      saveAppData(initial);
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<AppData>;
    const fallback = createInitialAppData();

    return {
      version: 3,
      isPro: Boolean(parsed.isPro),
      trialStartedAt:
        typeof parsed.trialStartedAt === 'string' && parsed.trialStartedAt
          ? parsed.trialStartedAt
          : new Date().toISOString(),
      proSubscription:
        parsed.proSubscription &&
        typeof parsed.proSubscription === 'object' &&
        typeof parsed.proSubscription.verifiedAt === 'string'
          ? parsed.proSubscription
          : null,
      setupCompleted:
        typeof parsed.setupCompleted === 'boolean' ? parsed.setupCompleted : true,
      business: {
        ...DEFAULT_BUSINESS_PROFILE,
        ...(parsed.business || {}),
        taxInclusive: Boolean(parsed.business?.taxInclusive),
        ownerSignature:
          parsed.business?.ownerSignature &&
          typeof parsed.business.ownerSignature.dataUrl === 'string'
            ? parsed.business.ownerSignature
            : null,
        includeOwnerSignatureOnPdf:
          parsed.business?.includeOwnerSignatureOnPdf !== false,
        savedTerms: migrateSavedTerms(parsed.business?.savedTerms),
        currency: normalizeCurrencyCode(parsed.business?.currency),
        docStyle: {
          ...DEFAULT_DOCUMENT_STYLE,
          ...(parsed.business?.docStyle || {}),
        },
      },
      businessUpdatedAt:
        typeof parsed.businessUpdatedAt === 'string'
          ? parsed.businessUpdatedAt
          : undefined,
      serviceCatalog: migrateServiceCatalog(parsed.serviceCatalog),
      clients: Array.isArray(parsed.clients) ? parsed.clients : fallback.clients,
      quotes: Array.isArray(parsed.quotes)
        ? parsed.quotes.map((q) => migrateQuote(q))
        : fallback.quotes,
      invoices: Array.isArray(parsed.invoices)
        ? parsed.invoices.map((i) => migrateInvoice(i))
        : fallback.invoices,
      deletedIds:
        parsed.deletedIds && typeof parsed.deletedIds === 'object'
          ? parsed.deletedIds
          : {},
      nextQuoteSeq:
        typeof parsed.nextQuoteSeq === 'number' && parsed.nextQuoteSeq >= 1000
          ? parsed.nextQuoteSeq
          : fallback.nextQuoteSeq,
      nextEstimateSeq:
        typeof parsed.nextEstimateSeq === 'number' && parsed.nextEstimateSeq >= 1000
          ? parsed.nextEstimateSeq
          : fallback.nextEstimateSeq,
      nextInvoiceSeq:
        typeof parsed.nextInvoiceSeq === 'number' && parsed.nextInvoiceSeq >= 1000
          ? parsed.nextInvoiceSeq
          : fallback.nextInvoiceSeq,
      googleDrive: {
        customClientId: parsed.googleDrive?.customClientId || '',
        autoSync: parsed.googleDrive?.autoSync ?? true,
        isLinked: Boolean(parsed.googleDrive?.isLinked),
        accountEmail:
          typeof parsed.googleDrive?.accountEmail === 'string' &&
          parsed.googleDrive.accountEmail.trim()
            ? parsed.googleDrive.accountEmail.trim()
            : null,
        lastBackedUpAt: parsed.googleDrive?.lastBackedUpAt || null,
        lastBackupSizeKb: parsed.googleDrive?.lastBackupSizeKb ?? null,
      },
    };
  } catch {
    return createInitialAppData();
  }
}

export function saveAppData(data: AppData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.error('Failed to persist TabTally data to localStorage:', err);
  }
}

export function buildBackupPayload(data: AppData): BackupPayload {
  return {
    app: 'tabtally-quotes',
    version: 3,
    exportedAt: new Date().toISOString(),
    trialStartedAt: data.trialStartedAt,
    proSubscription: data.proSubscription ?? null,
    business: data.business,
    businessUpdatedAt: data.businessUpdatedAt,
    serviceCatalog: data.serviceCatalog,
    clients: data.clients,
    quotes: data.quotes,
    invoices: data.invoices,
    deletedIds: data.deletedIds || {},
    nextQuoteSeq: data.nextQuoteSeq,
    nextEstimateSeq: data.nextEstimateSeq,
    nextInvoiceSeq: data.nextInvoiceSeq,
  };
}

export function getBackupSizeKb(data: AppData): number {
  const json = JSON.stringify(buildBackupPayload(data));
  const bytes = new Blob([json]).size;
  return Math.max(1, Math.round((bytes / 1024) * 10) / 10);
}

export function validateBackupPayload(input: unknown): BackupPayload {
  if (!input || typeof input !== 'object') {
    throw new Error('Invalid backup file: expected a JSON object.');
  }
  const obj = input as Record<string, unknown>;
  if (!Array.isArray(obj.quotes) || !Array.isArray(obj.invoices)) {
    throw new Error('Invalid backup file: missing quotes or invoices arrays.');
  }
  if (!obj.business || typeof obj.business !== 'object') {
    throw new Error('Invalid backup file: missing business settings.');
  }

  const biz = obj.business as Partial<AppData['business']>;
  const rawSub =
    obj.proSubscription && typeof obj.proSubscription === 'object'
      ? (obj.proSubscription as AppData['proSubscription'])
      : null;

  return {
    app: 'tabtally-quotes',
    version: typeof obj.version === 'number' ? obj.version : 3,
    exportedAt:
      typeof obj.exportedAt === 'string'
        ? obj.exportedAt
        : new Date().toISOString(),
    trialStartedAt:
      typeof obj.trialStartedAt === 'string' && obj.trialStartedAt
        ? obj.trialStartedAt
        : undefined,
    proSubscription:
      rawSub && typeof rawSub.verifiedAt === 'string' ? rawSub : null,
    business: {
      ...DEFAULT_BUSINESS_PROFILE,
      ...biz,
      taxInclusive: Boolean(biz.taxInclusive),
      ownerSignature:
        biz.ownerSignature && typeof biz.ownerSignature.dataUrl === 'string'
          ? biz.ownerSignature
          : null,
      includeOwnerSignatureOnPdf: biz.includeOwnerSignatureOnPdf !== false,
      savedTerms: migrateSavedTerms(biz.savedTerms),
      currency: normalizeCurrencyCode(biz.currency),
      docStyle: {
        ...DEFAULT_DOCUMENT_STYLE,
        ...(biz.docStyle || {}),
      },
    },
    businessUpdatedAt:
      typeof obj.businessUpdatedAt === 'string'
        ? obj.businessUpdatedAt
        : undefined,
    serviceCatalog: migrateServiceCatalog(obj.serviceCatalog),
    clients: Array.isArray(obj.clients) ? (obj.clients as AppData['clients']) : [],
    quotes: (obj.quotes as Partial<Quote>[]).map((q) => migrateQuote(q)),
    invoices: (obj.invoices as Partial<Invoice>[]).map((i) => migrateInvoice(i)),
    deletedIds:
      obj.deletedIds && typeof obj.deletedIds === 'object'
        ? (obj.deletedIds as Record<string, string>)
        : {},
    nextQuoteSeq:
      typeof obj.nextQuoteSeq === 'number' && obj.nextQuoteSeq >= 1000
        ? obj.nextQuoteSeq
        : 1001,
    nextEstimateSeq:
      typeof obj.nextEstimateSeq === 'number' && obj.nextEstimateSeq >= 1000
        ? obj.nextEstimateSeq
        : 1001,
    nextInvoiceSeq:
      typeof obj.nextInvoiceSeq === 'number' && obj.nextInvoiceSeq >= 1000
        ? obj.nextInvoiceSeq
        : 1001,
  };
}

export async function downloadBackupFile(data: AppData): Promise<void> {
  const payload = buildBackupPayload(data);
  const json = JSON.stringify(payload, null, 2);
  const datePart = new Date().toISOString().slice(0, 10);
  const filename = `tabtally-quotes-backup-${datePart}.json`;

  const { isNativeAndroid, shareNativeFile } = await import('./nativeShare');
  if (isNativeAndroid()) {
    const bytes = new TextEncoder().encode(json);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 1) {
      binary += String.fromCharCode(bytes[i]);
    }
    const base64Data = btoa(binary);
    await shareNativeFile({
      filename,
      base64Data,
      mimeType: 'application/json',
      title: 'TabTally Quotes Backup File',
    });
    return;
  }

  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function countUserDocuments(data: AppData): number {
  const userQuotes = data.quotes.filter((q) => !q.isSample).length;
  const userInvoices = data.invoices.filter((i) => !i.isSample).length;
  return userQuotes + userInvoices;
}
