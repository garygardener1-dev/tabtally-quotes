export type CurrencyCode =
  | 'CAD'
  | 'USD'
  | 'GBP'
  | 'EUR'
  | 'AUD'
  | 'NZD'
  | 'MXN'
  | 'CHF'
  | 'JPY'
  | 'INR'
  | 'ZAR';

export interface CurrencyOption {
  code: CurrencyCode;
  symbol: string;
  name: string;
  decimals: number;
}

export type QuoteDocType = 'Quote' | 'Estimate';
export type QuoteStatus = 'Draft' | 'Sent' | 'Approved' | 'Converted';
export type InvoiceStatus = 'Unpaid' | 'Paid' | 'Overdue';
export type DiscountType = 'percent' | 'fixed';
export type PdfTemplateStyle = 'modern' | 'bold' | 'minimal';
export type RecurrenceFrequency = 'none' | 'weekly' | 'biweekly' | 'monthly' | 'quarterly';
export type DocumentLanguage =
  | 'en'
  | 'fr'
  | 'es'
  | 'cy'
  | 'de'
  | 'it'
  | 'pt'
  | 'nl'
  | 'pl'
  | 'sv';

export interface DocumentStyleSettings {
  template: PdfTemplateStyle;
  accentColor: string;
  defaultLanguage?: DocumentLanguage;
  quoteTitle: string;
  estimateTitle: string;
  invoiceTitle: string;
  quotePrefix: string;
  estimatePrefix: string;
  invoicePrefix: string;
  footerMessage: string;
  showTaxNumber: boolean;
  showServiceAddress: boolean;
  showQtyAndUnitPrice: boolean;
  showBlankSignatureLine: boolean;
}

export interface CustomerSignature {
  dataUrl: string;
  signerName: string;
  signedAt: string;
}

export interface OwnerSignature {
  dataUrl: string;
  signerName: string;
  title?: string;
  updatedAt: string;
}

export interface PhotoAttachment {
  id: string;
  base64: string;
  caption: string;
  width: number;
  height: number;
  sizeKb: number;
  addedAt: string;
}

export interface SavedTermSnippet {
  id: string;
  title: string;
  text: string;
}

export interface BusinessProfile {
  name: string;
  address: string;
  phone: string;
  email: string;
  taxNumber: string;
  currency: CurrencyCode;
  taxLabel: string;
  taxRate: number;
  taxInclusive?: boolean;
  logoBase64: string | null;
  logoMeta?: {
    width: number;
    height: number;
    sizeKb: number;
  } | null;
  ownerSignature?: OwnerSignature | null;
  includeOwnerSignatureOnPdf?: boolean;
  defaultQuoteNotes: string;
  defaultInvoiceNotes: string;
  savedTerms?: SavedTermSnippet[];
  paymentLinkUrl: string;
  paymentLinkLabel: string;
  autoAppendPaypalAmount: boolean;
  showPaymentQrOnPdf: boolean;
  eTransferEmail: string;
  paymentInstructions: string;
  docStyle?: DocumentStyleSettings;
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
  docType: QuoteDocType; // 'Quote' | 'Estimate'
  number: string; // e.g., QT-1001 or EST-1001
  language?: DocumentLanguage;
  clientId?: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  serviceAddress: string;
  issueDate: string; // YYYY-MM-DD
  validUntil: string; // YYYY-MM-DD
  status: QuoteStatus;
  items: LineItem[];
  photos: PhotoAttachment[];
  taxLabel: string;
  taxRate: number;
  taxInclusive?: boolean;
  currency: CurrencyCode;
  discountType?: DiscountType;
  discountValue?: number;
  customerSignature?: CustomerSignature | null;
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
  language?: DocumentLanguage;
  sourceQuoteId?: string;
  sourceQuoteNumber?: string;
  sourceDocType?: QuoteDocType;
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
  photos?: PhotoAttachment[];
  taxLabel: string;
  taxRate: number;
  taxInclusive?: boolean;
  currency: CurrencyCode;
  discountType?: DiscountType;
  discountValue?: number;
  amountPaid?: number;
  notes: string;
  paymentLinkOverride?: string;
  includePaymentOptions?: boolean;
  recurrence?: RecurrenceFrequency;
  nextRecurrenceDate?: string;
  lastReminderSentAt?: string;
  reminderCount?: number;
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
  isLinked?: boolean;
  accountEmail?: string | null;
  lastBackedUpAt: string | null;
  lastBackupSizeKb: number | null;
}

export interface ProSubscriptionSync {
  active: boolean;
  source: 'google_play' | 'manual_key';
  productId?: string;
  verifiedAt: string;
  validUntil: string;
}

export interface AppData {
  version: number;
  isPro: boolean;
  trialStartedAt?: string;
  proSubscription?: ProSubscriptionSync | null;
  setupCompleted?: boolean;
  business: BusinessProfile;
  businessUpdatedAt?: string;
  serviceCatalog: ServicePreset[];
  clients: Client[];
  quotes: Quote[];
  invoices: Invoice[];
  deletedIds?: Record<string, string>; // doc/client id -> deletedAt ISO timestamp
  nextQuoteSeq: number;
  nextEstimateSeq: number;
  nextInvoiceSeq: number;
  googleDrive: GoogleDriveSettings;
}

export interface BackupPayload {
  app: 'tabtally-quotes';
  version: number;
  exportedAt: string;
  trialStartedAt?: string;
  proSubscription?: ProSubscriptionSync | null;
  business: BusinessProfile;
  businessUpdatedAt?: string;
  serviceCatalog?: ServicePreset[];
  clients: Client[];
  quotes: Quote[];
  invoices: Invoice[];
  deletedIds?: Record<string, string>;
  nextQuoteSeq: number;
  nextEstimateSeq?: number;
  nextInvoiceSeq: number;
}

export type CloudStatus =
  | 'disconnected'
  | 'connected'
  | 'needs_refresh'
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
