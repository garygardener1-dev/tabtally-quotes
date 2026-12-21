import type { AppData, BusinessProfile, Client, Invoice, Quote, ServicePreset } from '../types';
import { addDaysISO, todayISO } from '../utils/calculations';

export const FREE_DOCUMENT_LIMIT = 3;
export const PRO_UNLOCK_CODE = 'TABTALLYPRO';

export const CLEANING_SERVICE_PRESETS: ServicePreset[] = [
  {
    id: 'preset_standard',
    label: 'Standard Home Clean',
    description: 'Standard Home Clean (up to 3 bed / 2 bath — vacuum, mop, dust, sanitize)',
    defaultQty: 1,
    defaultPrice: 145,
    unitLabel: 'visit',
    taxable: true,
  },
  {
    id: 'preset_kitchen',
    label: 'Deep Kitchen Clean',
    description: 'Deep Kitchen Clean (degrease hood, cabinets, backsplash, sink & counters)',
    defaultQty: 1,
    defaultPrice: 95,
    unitLabel: 'service',
    taxable: true,
  },
  {
    id: 'preset_oven_fridge',
    label: 'Oven & Fridge Detail',
    description: 'Interior Oven & Refrigerator Deep Detail (racks, trays, seals)',
    defaultQty: 1,
    defaultPrice: 65,
    unitLabel: 'add-on',
    taxable: true,
  },
  {
    id: 'preset_move_out',
    label: 'Move-Out Clean',
    description: 'Full Move-Out / Turnover Clean (baseboards, closets, blinds, full sanitize)',
    defaultQty: 1,
    defaultPrice: 320,
    unitLabel: 'unit',
    taxable: true,
  },
  {
    id: 'preset_hourly',
    label: 'Hourly Labor',
    description: 'Hourly Cleaning Technician Labor (eco-friendly supplies included)',
    defaultQty: 2,
    defaultPrice: 48,
    unitLabel: 'hrs',
    taxable: true,
  },
];

export const TAX_PRESETS = [
  { label: 'HST', rate: 13, display: 'HST 13%' },
  { label: 'VAT', rate: 20, display: 'VAT 20%' },
  { label: 'GST', rate: 5, display: 'GST 5%' },
  { label: 'Sales Tax', rate: 8.25, display: 'Sales Tax 8.25%' },
  { label: 'No Tax', rate: 0, display: 'No Tax 0%' },
];

export const DEFAULT_BUSINESS_PROFILE: BusinessProfile = {
  name: 'Sparkle & Shine Cleaning Co.',
  address: '412 Maplewood Ave, Suite 2B\nToronto, ON M4W 1A8',
  phone: '(416) 555-0194',
  email: 'hello@sparkleshineclean.example',
  taxNumber: 'HST #84920-1142-RT0001',
  currency: '$',
  taxLabel: 'HST',
  taxRate: 13,
  logoBase64: null,
  logoMeta: null,
  defaultQuoteNotes:
    'Quote valid for 14 days. All eco-friendly cleaning supplies and HEPA equipment are included. No payment due until work is completed to your satisfaction.',
  defaultInvoiceNotes:
    'Thank you for choosing us! Payment is accepted via e-Transfer, credit card, or cheque. Please include the invoice number in your payment reference.',
};

export function createSampleClients(): Client[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'client_sample_1',
      name: 'Claire Henderson',
      email: 'claire.henderson@example.com',
      phone: '(416) 555-0148',
      address: '88 Birchview Crescent, Toronto, ON',
      createdAt: now,
      updatedAt: now,
      isSample: true,
    },
    {
      id: 'client_sample_2',
      name: 'Harbour Dental Studio',
      email: 'office@harbourdental.example',
      phone: '(416) 555-0172',
      address: '215 Lakeshore Blvd W, Unit 300, Toronto, ON',
      createdAt: now,
      updatedAt: now,
      isSample: true,
    },
  ];
}

export function createSampleQuotes(business: BusinessProfile): Quote[] {
  const today = todayISO();
  const now = new Date().toISOString();
  return [
    {
      id: 'quote_sample_1',
      number: 'QT-1000',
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
          description: 'Standard Home Clean (3 bed / 2.5 bath — full floor & surface sanitize)',
          quantity: 1,
          unitPrice: 155,
          taxable: true,
        },
        {
          id: 'item_sq_2',
          description: 'Deep Kitchen Clean (range hood, cabinet fronts, backsplash)',
          quantity: 1,
          unitPrice: 95,
          taxable: true,
        },
        {
          id: 'item_sq_3',
          description: 'Interior Oven & Fridge Detail (optional add-on)',
          quantity: 1,
          unitPrice: 65,
          taxable: true,
        },
        {
          id: 'item_sq_4',
          description: 'Eco-Friendly Pet-Safe Supply Upgrade (complimentary promo)',
          quantity: 1,
          unitPrice: 0,
          taxable: false,
        },
      ],
      notes:
        'Sample quote — try unchecking optional items and clicking "Convert Selected to Invoice"! Does not count toward your 3 free documents.',
      isSample: true,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function createSampleInvoices(business: BusinessProfile): Invoice[] {
  const today = todayISO();
  const now = new Date().toISOString();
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
          description: 'After-Hours Commercial Office & Reception Sanitization',
          quantity: 1,
          unitPrice: 240,
          taxable: true,
        },
        {
          id: 'item_si_2',
          description: 'Hourly Cleaning Technician Labor (exam room floor detailing)',
          quantity: 2.5,
          unitPrice: 48,
          taxable: true,
        },
      ],
      notes:
        'Sample invoice — test 1-tap "Mark Paid" or "Download PDF". Sample documents never count against your 3 free documents.',
      isSample: true,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function createInitialAppData(): AppData {
  const business = { ...DEFAULT_BUSINESS_PROFILE };
  return {
    version: 1,
    isPro: false,
    business,
    clients: createSampleClients(),
    quotes: createSampleQuotes(business),
    invoices: createSampleInvoices(business),
    nextQuoteSeq: 1001,
    nextInvoiceSeq: 1001,
    googleDrive: {
      customClientId: '',
      autoSync: true,
      lastBackedUpAt: null,
      lastBackupSizeKb: null,
    },
  };
}
