import type {
  AppData,
  BusinessProfile,
  Client,
  Invoice,
  Quote,
  SavedTermSnippet,
  ServicePreset,
} from '../types';
import { addDaysISO, todayISO } from '../utils/calculations';

export const FREE_DOCUMENT_LIMIT = 3;
export const TRIAL_DURATION_DAYS = 30;
export const MONTHLY_PRICE_USD = '$1.50';
export const PLAY_SUBSCRIPTION_ID = 'tabtally_quotes_pro_monthly';
export const PRO_UNLOCK_CODE = 'TABTALLYPRO';

export const DEFAULT_TERMS_SNIPPETS: SavedTermSnippet[] = [
  {
    id: 'term_valid_30',
    title: 'Valid 30 Days',
    text: 'This quote is valid for 30 days from the issue date.',
  },
  {
    id: 'term_deposit_50',
    title: '50% Deposit',
    text: 'A 50% deposit is required to schedule and begin work, with the remaining balance due upon completion.',
  },
  {
    id: 'term_net_14',
    title: 'Net 14 Payment',
    text: 'Payment is due within 14 days of the invoice date.',
  },
  {
    id: 'term_warranty_90',
    title: '90-Day Guarantee',
    text: 'All workmanship is backed by our 90-day service satisfaction guarantee.',
  },
  {
    id: 'term_scope_changes',
    title: 'Extra Scope',
    text: 'Any additional work or materials outside the listed scope will be quoted and approved before proceeding.',
  },
];

export const GENERAL_SERVICE_PRESETS: ServicePreset[] = [
  {
    id: 'preset_service_call',
    label: 'Service Call / Diagnostic',
    description: 'On-Site Service Call, Diagnostic & System Assessment',
    defaultQty: 1,
    defaultPrice: 95,
    unitLabel: 'call',
    taxable: true,
  },
  {
    id: 'preset_hourly_labor',
    label: 'Hourly Labor',
    description: 'Certified Technician / Specialist Hourly Labor',
    defaultQty: 2,
    defaultPrice: 75,
    unitLabel: 'hrs',
    taxable: true,
  },
  {
    id: 'preset_install_repair',
    label: 'Installation / Repair',
    description: 'Standard Equipment Installation, Repair & Testing',
    defaultQty: 1,
    defaultPrice: 185,
    unitLabel: 'job',
    taxable: true,
  },
  {
    id: 'preset_materials',
    label: 'Parts & Materials',
    description: 'Replacement Parts, Hardware & Job Materials',
    defaultQty: 1,
    defaultPrice: 120,
    unitLabel: 'lot',
    taxable: true,
  },
  {
    id: 'preset_maintenance',
    label: 'Preventive Maintenance',
    description: 'Scheduled Inspection, Tune-Up & Preventive Maintenance',
    defaultQty: 1,
    defaultPrice: 145,
    unitLabel: 'visit',
    taxable: true,
  },
];

export const TAX_PRESETS = [
  { label: 'HST', rate: 13, display: 'HST 13%' },
  { label: 'GST', rate: 5, display: 'GST 5%' },
  { label: 'VAT', rate: 20, display: 'VAT 20%' },
  { label: 'Sales Tax', rate: 8.25, display: 'Sales Tax 8.25%' },
  { label: 'No Tax', rate: 0, display: 'No Tax 0%' },
];

export const ACCENT_COLOR_PRESETS = [
  { name: 'Royal Blue', hex: '#2563eb' },
  { name: 'Deep Navy', hex: '#0f2342' },
  { name: 'Emerald', hex: '#059669' },
  { name: 'Teal', hex: '#0d9488' },
  { name: 'Charcoal', hex: '#334155' },
  { name: 'Crimson', hex: '#dc2626' },
  { name: 'Amber', hex: '#d97706' },
  { name: 'Violet', hex: '#7c3aed' },
];

export const DEFAULT_DOCUMENT_STYLE = {
  template: 'modern' as const,
  accentColor: '#2563eb',
  defaultLanguage: 'en' as const,
  quoteTitle: 'QUOTE',
  estimateTitle: 'ESTIMATE',
  invoiceTitle: 'INVOICE',
  quotePrefix: 'QT-',
  estimatePrefix: 'EST-',
  invoicePrefix: 'INV-',
  footerMessage: 'Thank you for your business!',
  showTaxNumber: true,
  showServiceAddress: true,
  showQtyAndUnitPrice: true,
  showBlankSignatureLine: false,
};

export const DEFAULT_BUSINESS_PROFILE: BusinessProfile = {
  name: 'Apex Field Services',
  address: '412 Maplewood Ave, Suite 2B\nToronto, ON M4W 1A8',
  phone: '(416) 555-0194',
  email: 'hello@apexfieldservices.example',
  taxNumber: 'HST #84920-1142-RT0001',
  currency: 'CAD',
  taxLabel: 'HST',
  taxRate: 13,
  taxInclusive: false,
  logoBase64: null,
  logoMeta: null,
  defaultQuoteNotes:
    'Pricing valid for 14 days. All standard workmanship is backed by our 90-day service guarantee. No payment due until work is approved and completed.',
  defaultInvoiceNotes:
    'Thank you for your business! Please include the invoice number in your payment reference.',
  savedTerms: DEFAULT_TERMS_SNIPPETS.map((t) => ({ ...t })),
  paymentLinkUrl: '',
  paymentLinkLabel: 'Pay Online',
  autoAppendPaypalAmount: true,
  showPaymentQrOnPdf: true,
  eTransferEmail: '',
  paymentInstructions: '',
  docStyle: { ...DEFAULT_DOCUMENT_STYLE },
};

export const DEFAULT_SAMPLE_TIMESTAMP = '2025-01-01T00:00:00.000Z';

export function createSampleClients(timestamp = DEFAULT_SAMPLE_TIMESTAMP): Client[] {
  return [
    {
      id: 'client_sample_1',
      name: 'Claire Henderson',
      email: 'claire.henderson@example.com',
      phone: '(416) 555-0148',
      address: '88 Birchview Crescent, Toronto, ON',
      createdAt: timestamp,
      updatedAt: timestamp,
      isSample: true,
    },
    {
      id: 'client_sample_2',
      name: 'Harbour Dental Studio',
      email: 'office@harbourdental.example',
      phone: '(416) 555-0172',
      address: '215 Lakeshore Blvd W, Unit 300, Toronto, ON',
      createdAt: timestamp,
      updatedAt: timestamp,
      isSample: true,
    },
  ];
}

export function createSampleQuotes(
  business: BusinessProfile,
  timestamp = DEFAULT_SAMPLE_TIMESTAMP
): Quote[] {
  const today = todayISO();
  return [
    {
      id: 'quote_sample_1',
      docType: 'Estimate',
      number: 'EST-1000',
      clientId: 'client_sample_1',
      clientName: 'Claire Henderson',
      clientEmail: 'claire.henderson@example.com',
      clientPhone: '(416) 555-0148',
      serviceAddress: '88 Birchview Crescent, Toronto, ON',
      issueDate: today,
      validUntil: addDaysISO(today, 14),
      status: 'Approved',
      currency: business.currency,
      taxLabel: business.taxLabel,
      taxRate: business.taxRate,
      items: [
        {
          id: 'item_sq_1',
          description: 'On-Site Diagnostic & System Inspection',
          quantity: 1,
          unitPrice: 95,
          taxable: true,
        },
        {
          id: 'item_sq_2',
          description: 'Technician Installation & Repair Labor',
          quantity: 2,
          unitPrice: 75,
          taxable: true,
        },
        {
          id: 'item_sq_3',
          description: 'Replacement Valve & Hardware Kit (optional upgrade)',
          quantity: 1,
          unitPrice: 85,
          taxable: true,
        },
        {
          id: 'item_sq_4',
          description: 'Site Cleanup & Safety Verification (included)',
          quantity: 1,
          unitPrice: 0,
          taxable: false,
        },
      ],
      photos: [],
      notes:
        'Sample estimate — try adding site photos, unchecking optional items, emailing the client, or clicking "Convert Selected to Invoice"! Does not count toward your free limit.',
      isSample: true,
      createdAt: timestamp,
      updatedAt: timestamp,
    },
  ];
}

export function createSampleInvoices(
  business: BusinessProfile,
  timestamp = DEFAULT_SAMPLE_TIMESTAMP
): Invoice[] {
  const today = todayISO();
  return [
    {
      id: 'inv_sample_1',
      number: 'INV-1000',
      clientId: 'client_sample_2',
      clientName: 'Harbour Dental Studio',
      clientEmail: 'office@harbourdental.example',
      clientPhone: '(416) 555-0172',
      serviceAddress: '215 Lakeshore Blvd W, Unit 300, Toronto, ON',
      issueDate: addDaysISO(today, -3),
      dueDate: addDaysISO(today, 11),
      status: 'Unpaid',
      currency: business.currency,
      taxLabel: business.taxLabel,
      taxRate: business.taxRate,
      items: [
        {
          id: 'item_si_1',
          description: 'Commercial Equipment Service & Preventive Maintenance',
          quantity: 1,
          unitPrice: 240,
          taxable: true,
        },
        {
          id: 'item_si_2',
          description: 'On-Site Technician Labor (after-hours calibration)',
          quantity: 2.5,
          unitPrice: 75,
          taxable: true,
        },
      ],
      photos: [],
      notes:
        'Sample invoice — test 1-tap "Mark Paid", "Send Email", or "Download PDF". Sample documents never count against your free limit.',
      isSample: true,
      createdAt: timestamp,
      updatedAt: timestamp,
    },
  ];
}

export function createInitialAppData(): AppData {
  const business = { ...DEFAULT_BUSINESS_PROFILE };
  const now = new Date().toISOString();
  return {
    version: 3,
    isPro: false,
    trialStartedAt: now,
    proSubscription: null,
    setupCompleted: false,
    business,
    serviceCatalog: GENERAL_SERVICE_PRESETS.map((p) => ({ ...p })),
    clients: createSampleClients(now),
    quotes: createSampleQuotes(business, now),
    invoices: createSampleInvoices(business, now),
    nextQuoteSeq: 1001,
    nextEstimateSeq: 1001,
    nextInvoiceSeq: 1001,
    googleDrive: {
      customClientId: '',
      autoSync: true,
      isLinked: false,
      lastBackedUpAt: null,
      lastBackupSizeKb: null,
    },
  };
}
