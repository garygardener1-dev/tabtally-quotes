export type CurrencySymbol = '$' | '£' | '€';

export type QuoteStatus = 'Draft' | 'Sent' | 'Approved' | 'Converted';
export type InvoiceStatus = 'Unpaid' | 'Paid' | 'Overdue';

export interface BusinessProfile {
  name: string;
  address: string;
  phone: string;
  email: string;
  taxNumber: string;
  currency: CurrencySymbol;
  taxLabel: string;
  taxRate: number;
  logoBase64: string | null;
  logoMeta?: {
    width: number;
    height: number;
    sizeKb: number;
  } | null;
  defaultQuoteNotes: string;
  defaultInvoiceNotes: string;
}

export interface Client {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  createdAt: string;
  updatedAt: string;
  isSample?: boolean;
}

export interface LineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  taxable: boolean;
}

export interface Quote {
  id: string;
  number: string; // e.g., QT-1001
  clientId?: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  serviceAddress: string;
  issueDate: string; // YYYY-MM-DD
  validUntil: string; // YYYY-MM-DD
  status: QuoteStatus;
  items: LineItem[];
  taxLabel: string;
  taxRate: number;
  currency: CurrencySymbol;
  notes: string;
  convertedInvoiceId?: string;
  convertedInvoiceNumber?: string;
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Invoice {
  id: string;
  number: string; // e.g., INV-1001
  sourceQuoteId?: string;
  sourceQuoteNumber?: string;
  clientId?: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  serviceAddress: string;
  issueDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  status: InvoiceStatus;
  paidAt?: string;
  items: LineItem[];
  taxLabel: string;
  taxRate: number;
  currency: CurrencySymbol;
  notes: string;
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ServicePreset {
  id: string;
  label: string;
  description: string;
  defaultQty: number;
  defaultPrice: number;
  unitLabel: string;
  taxable: boolean;
}

export interface GoogleDriveSettings {
  customClientId: string;
  autoSync: boolean;
  lastBackedUpAt: string | null;
  lastBackupSizeKb: number | null;
}

export interface AppData {
  version: number;
  isPro: boolean;
  business: BusinessProfile;
  clients: Client[];
  quotes: Quote[];
  invoices: Invoice[];
  nextQuoteSeq: number;
  nextInvoiceSeq: number;
  googleDrive: GoogleDriveSettings;
}

export interface BackupPayload {
  app: 'tabtally-quotes';
  version: number;
  exportedAt: string;
  business: BusinessProfile;
  clients: Client[];
  quotes: Quote[];
  invoices: Invoice[];
  nextQuoteSeq: number;
  nextInvoiceSeq: number;
}

export type CloudStatus =
  | 'disconnected'
  | 'connected'
  | 'syncing'
  | 'error'
  | 'offline';

export type NavTab = 'quotes' | 'invoices' | 'clients' | 'settings';

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  message?: string;
}
