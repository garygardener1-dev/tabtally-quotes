import type { AppData, BackupPayload } from '../types';
import { createInitialAppData, DEFAULT_BUSINESS_PROFILE } from '../data/sampleData';

export const STORAGE_KEY = 'tabtally_quotes_app_v1';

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
      version: 1,
      isPro: Boolean(parsed.isPro),
      business: {
        ...DEFAULT_BUSINESS_PROFILE,
        ...(parsed.business || {}),
      },
      clients: Array.isArray(parsed.clients) ? parsed.clients : fallback.clients,
      quotes: Array.isArray(parsed.quotes) ? parsed.quotes : fallback.quotes,
      invoices: Array.isArray(parsed.invoices) ? parsed.invoices : fallback.invoices,
      nextQuoteSeq:
        typeof parsed.nextQuoteSeq === 'number' && parsed.nextQuoteSeq >= 1000
          ? parsed.nextQuoteSeq
          : fallback.nextQuoteSeq,
      nextInvoiceSeq:
        typeof parsed.nextInvoiceSeq === 'number' && parsed.nextInvoiceSeq >= 1000
          ? parsed.nextInvoiceSeq
          : fallback.nextInvoiceSeq,
      googleDrive: {
        customClientId: parsed.googleDrive?.customClientId || '',
        autoSync: parsed.googleDrive?.autoSync ?? true,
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
    version: 1,
    exportedAt: new Date().toISOString(),
    business: data.business,
    clients: data.clients,
    quotes: data.quotes,
    invoices: data.invoices,
    nextQuoteSeq: data.nextQuoteSeq,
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

  return {
    app: 'tabtally-quotes',
    version: typeof obj.version === 'number' ? obj.version : 1,
    exportedAt:
      typeof obj.exportedAt === 'string'
        ? obj.exportedAt
        : new Date().toISOString(),
    business: {
      ...DEFAULT_BUSINESS_PROFILE,
      ...(obj.business as Partial<AppData['business']>),
    },
    clients: Array.isArray(obj.clients) ? (obj.clients as AppData['clients']) : [],
    quotes: obj.quotes as AppData['quotes'],
    invoices: obj.invoices as AppData['invoices'],
    nextQuoteSeq:
      typeof obj.nextQuoteSeq === 'number' && obj.nextQuoteSeq >= 1000
        ? obj.nextQuoteSeq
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

  const { Capacitor } = await import('@capacitor/core');
  if (Capacitor.isNativePlatform()) {
    const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([
      import('@capacitor/filesystem'),
      import('@capacitor/share'),
    ]);
    const saved = await Filesystem.writeFile({
      path: filename,
      data: json,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });
    await Share.share({
      title: filename,
      text: 'TabTally Quotes Backup File',
      files: [saved.uri],
      dialogTitle: `Save or Share ${filename}`,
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
