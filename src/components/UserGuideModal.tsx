import { useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cloud,
  CreditCard,
  FilePlus2,
  Lightbulb,
  Palette,
  PenTool,
  Rocket,
  Search,
  Send,
  Tag,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface UserGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface GuideSection {
  id: string;
  category: 'start' | 'docs' | 'paid' | 'sync';
  title: string;
  summary: string;
  icon: LucideIcon;
  keywords: string[];
  steps: string[];
  tip?: string;
}

const GUIDE_SECTIONS: GuideSection[] = [
  {
    id: 'quick-start',
    category: 'start',
    title: '1. Quick Start: Set Up Your Business (2 Minutes)',
    summary: 'Add your company name, logo, default currency, and tax rate once.',
    icon: Rocket,
    keywords: ['setup', 'start', 'profile', 'logo', 'tax', 'hst', 'gst', 'vat', 'inclusive', 'currency', 'business'],
    steps: [
      'Open the Settings tab and fill in your Business Name, Address, Phone, Email, and Tax Registration # (HST/GST/VAT/ABN).',
      'Pick your default Currency (CAD, USD, GBP, EUR, AUD, etc.) and Tax preset (or type your own custom tax label and percentage).',
      'Quote VAT/GST-inclusive prices (common in the UK, EU, Australia & NZ)? Turn on "Prices Include Tax (Tax-Inclusive Pricing)" so TabTally extracts the included tax automatically instead of adding tax on top.',
      'Upload your company logo (PNG or JPG). TabTally automatically resizes it so your PDFs look sharp and cloud backups stay fast.',
    ],
    tip: 'You can explore safely using the 1 sample estimate and 1 sample invoice — sample documents never count against the free limit, and you can restore them anytime in Settings.',
  },
  {
    id: 'create-docs',
    category: 'docs',
    title: '2. Creating Quotes, Estimates, Invoices & Job Timer',
    summary: 'Build itemized quotes/invoices, track on-site hours, toggle tax-inclusive pricing, and bill in any currency or language.',
    icon: FilePlus2,
    keywords: ['quote', 'estimate', 'invoice', 'new', 'create', 'discount', 'duplicate', 'copy', 'currency', 'client', 'timer', 'stopwatch', 'hours', 'time', 'tax inclusive', 'terms', 'snippets', 'clauses'],
    steps: [
      'Tap + New Quote or + New Estimate on the Quotes tab — or tap + New Invoice on the Invoices tab to bill a job directly without a quote.',
      'Pick an existing client from your Client Directory, or type a new client’s details (new clients are auto-saved to your Clients tab).',
      'Set the Currency, PDF & Email Language (10 languages supported, including Welsh), and toggle "Prices Include Tax" on or off for that document.',
      'Need to track hourly work on site? Use the built-in Job Timer right above Line Items — it keeps counting even if you close the app, then adds your tracked hours × hourly rate in 1 tap.',
      'Above Notes & Terms, tap any Reusable Terms & Conditions chip (e.g., Valid 30 Days, 50% Deposit, 90-Day Guarantee) to insert or remove clauses in 1 tap, or tap Save New Clause to build your own.',
    ],
    tip: 'Tap the Quote / Estimate toggle at the top of the builder anytime to switch wording between a firm Quote and a ballpark Estimate.',
  },
  {
    id: 'price-list',
    category: 'docs',
    title: '3. Saved Services, Price List & Reusable Terms',
    summary: 'Stop retyping common jobs and legal clauses — save them once for 1-tap quoting.',
    icon: Tag,
    keywords: ['price list', 'catalog', 'presets', 'services', 'quick add', 'bookmark', 'rate', 'terms', 'conditions', 'clauses', 'snippets', 'warranty', 'deposit'],
    steps: [
      'Go to Settings → Saved Services & Price List to customize your quick-add buttons with your own service names, default quantities, and prices.',
      'While building a quote or invoice, tap any preset pill at the top to drop it straight into your line items — or tap the bookmark icon beside a custom line item to save it for later.',
      'Scroll to Settings → Reusable Terms & Conditions to add, edit, or delete your favorite clauses (validity periods, deposits, payment terms, warranties).',
      'Your custom Price List and Terms & Conditions clauses automatically sync across your phone and computer via Google Drive Sync.',
    ],
    tip: 'You can also save a new Terms clause right inside any Quote or Invoice without leaving the page.',
  },
  {
    id: 'photos',
    category: 'docs',
    title: '4. Adding Job-Site Photos to Quotes & Invoices',
    summary: 'Attach before/after or inspection photos that print cleanly on PDFs.',
    icon: Camera,
    keywords: ['photo', 'camera', 'picture', 'gallery', 'image', 'appendix', 'pdf', 'before', 'after'],
    steps: [
      'Inside the Quote or Invoice builder, scroll to the Job-Site Photos section.',
      'On your phone, tap Take Photo to open your camera directly, or Choose from Gallery to attach existing photos (up to 8 per document).',
      'Type an optional caption under any photo (for example: "Leaking shut-off valve before repair" or "Completed installation").',
      'When you download or email the PDF, photos are placed on dedicated 2×2 Photo Appendix pages at the end so images are never cut in half across page breaks.',
    ],
    tip: 'Photos are automatically compressed for fast PDF creation and tiny Google Drive backups.',
  },
  {
    id: 'signatures',
    category: 'docs',
    title: '5. On-Site Customer Signatures',
    summary: 'Let clients sign quotes and estimates right on your phone screen.',
    icon: PenTool,
    keywords: ['sign', 'signature', 'approve', 'approval', 'finger', 'on-site', 'contract'],
    steps: [
      'Save your Quote or Estimate, then open it on the Quote Detail screen.',
      'Hand your phone or tablet to the customer and tap Get Signature.',
      'Have them enter their printed name and sign with their finger or stylus, then tap Save Signature.',
      'TabTally automatically stamps the signature, signer name, and date/time onto the PDF and marks the quote as Approved.',
    ],
    tip: 'Prefer paper signatures? Turn on "Include blank signature line on PDF" inside Settings → Customize Quotes & Invoices.',
  },
  {
    id: 'convert-and-deposits',
    category: 'docs',
    title: '6. Converting, Recurring Invoices, Reminders & Paid Receipts',
    summary: 'Bill approved items, set recurring cycles, send payment reminders, and issue Paid Receipts.',
    icon: CheckCircle2,
    keywords: ['convert', 'checkbox', 'selected', 'deposit', 'partial', 'paid', 'receipt', 'balance', 'due', 'overdue', 'reminder', 'recurring', 'monthly', 'weekly', 'repeat'],
    steps: [
      'Open any Quote or Estimate, uncheck any declined options, choose a Due Date, and tap Convert Selected to Invoice.',
      'For repeat clients (maintenance, cleaning, retainers), set a Recurring Invoice Schedule (Weekly, Bi-Weekly, Monthly, or Quarterly) on the Invoice Detail screen. When the next cycle arrives, a "Ready to Bill" banner appears on the Invoices tab to generate the next invoice in 1 tap.',
      'For Unpaid or Overdue invoices, tap Send Reminder at the top of the invoice to send a polite follow-up showing days overdue, Balance Due, and your Pay/e-Transfer link — TabTally logs when you last reminded them.',
      'Took a deposit? Enter the Deposit / Amount Paid on the invoice so TabTally shows the exact remaining Balance Due.',
      'Once paid in full, tap Mark Paid (1 tap). A green Paid Receipt bar appears so you can instantly Download Paid Receipt or Email Receipt stamped PAID IN FULL with $0.00 balance due.',
    ],
    tip: 'You can edit any invoice later by tapping Edit on the Invoice Detail screen if extra labor or parts came up on site.',
  },
  {
    id: 'payments',
    category: 'paid',
    title: '7. Getting Paid Faster: Payment Links, QR Codes & e-Transfer',
    summary: 'Add Stripe, Square, PayPal.me, Wise, or Interac e-Transfer to invoices.',
    icon: CreditCard,
    keywords: ['pay', 'payment', 'stripe', 'square', 'paypal', 'wise', 'qr', 'qr code', 'etransfer', 'e-transfer', 'interac', 'bank'],
    steps: [
      'Go to Settings → Customer Payment Options and paste your payment link (Stripe Payment Link, Square Checkout, PayPal.me/YourName, or Wise).',
      'Optionally add your Interac e-Transfer email or bank transfer instructions.',
      'Every Invoice PDF will now display a clickable "Pay Online" link AND an offline-generated scannable QR code so customers can point their phone camera and pay on the spot.',
      'Need a unique Stripe/Square link for one specific job? Open that Invoice and paste a custom override link right inside the Payment Options panel.',
      'Always double-check your line items, tax rate, currency, balance due, and payment link before sending — TabTally does not process payments itself.',
    ],
    tip: 'If you use a PayPal.me link, TabTally automatically appends the exact Balance Due and currency (e.g. paypal.me/YourName/250CAD) so customers don’t have to type the amount!',
  },
  {
    id: 'send-share',
    category: 'paid',
    title: '8. Sending by Email, Text (SMS), WhatsApp, PNG Image & PDF',
    summary: 'Deliver professional PDFs or crisp PNG images straight from your phone or computer.',
    icon: Send,
    keywords: ['email', 'send', 'sms', 'text', 'whatsapp', 'share', 'pdf', 'png', 'image', 'picture', 'download', 'print'],
    steps: [
      'Open any Quote, Estimate, or Invoice to see the Email, Text / Share, PDF, and Image buttons.',
      'Image (PNG): Renders your branded letterhead (including QR code and Paid stamp) as a crisp PNG image so you can text or WhatsApp it straight into a chat — clients see it instantly without opening a PDF.',
      'Email: Pre-fills the customer’s email, subject, itemized summary, and payment link in the document’s chosen language. On the Android app, it attaches the PDF directly to Gmail/your mail app!',
      'Text / Share: Opens a ready-to-send message with totals and your Pay Now link for SMS, WhatsApp, or quick copy-paste — plus 1-tap Share Image (PNG) and Share PDF File buttons.',
      'PDF: Saves or shares a clean US-Letter branded letterhead PDF (plus dedicated Photo Appendix pages if photos are attached).',
    ],
    tip: 'Emailing a Draft quote automatically updates its status to Sent so you always know what’s waiting on a customer reply.',
  },
  {
    id: 'customize-design',
    category: 'start',
    title: '9. Customizing Design & Multi-Language PDFs (10 Languages)',
    summary: 'Pick language (incl. Welsh, French, Spanish & more), templates, colors, and layout options.',
    icon: Palette,
    keywords: ['design', 'customize', 'template', 'modern', 'bold', 'minimal', 'color', 'prefix', 'flat rate', 'footer', 'heading', 'language', 'welsh', 'cymraeg', 'french', 'spanish', 'german', 'italian', 'portuguese', 'dutch', 'polish', 'swedish'],
    steps: [
      'Go to Settings → Customize Quotes & Invoices to see a live mini-preview of your letterhead.',
      'Choose your Default PDF & Email Language from 10 languages: English, Français, Español, Cymraeg (Welsh), Deutsch, Italiano, Português, Nederlands, Polski, and Svenska — or override the language on any individual quote or invoice.',
      'Choose between 3 PDF layouts: Modern (classic top stripe), Bold (full-width colored banner), or Minimal (clean white & ink-saving), and pick a brand accent color to match your logo.',
      'Customize document headings and numbering prefixes (e.g., QT-, EST-, INV-), toggle Flat-Rate Mode to hide Qty & Rate columns, or enable a blank printable signature line and custom footer thank-you message.',
    ],
  },
  {
    id: 'google-drive-sync',
    category: 'sync',
    title: '10. Syncing Phone & Computer (Google Drive 2-Way Sync)',
    summary: 'Keep your Android app and desktop browser in sync for $0/month.',
    icon: Cloud,
    keywords: ['google', 'drive', 'sync', 'backup', 'restore', 'phone', 'desktop', 'computer', 'cloud', 'offline', 'json', 'delete'],
    steps: [
      'Go to Settings → Google Drive Backup & Sync and tap Sign in & Sync Google Drive using the same Google Account on both your phone and computer.',
      'TabTally stores one private backup file in your hidden Google Drive App Data folder — nobody else can see it, and it costs $0/month forever.',
      'With Auto 2-Way Sync turned on, every new quote, edit, payment, or deletion automatically syncs in the background, and switching back to your other device pulls the latest updates automatically.',
      '2-Way Smart Sync merges both devices safely: creating Quote A on your phone and Quote B on your desktop keeps BOTH quotes without overwriting either.',
      'Want an offline backup without Google? Use Export Backup File (.json) and Import Backup File in Settings anytime.',
    ],
    tip: 'On Android, you only need to sign in once — TabTally stays connected across restarts until you tap Disconnect. If you ever want to force a sync immediately, tap Sync Now (2-Way).',
  },
  {
    id: 'dashboard-csv',
    category: 'paid',
    title: '11. Money & Tax Summary + Accountant CSV Export',
    summary: 'Track what you earned, what’s unpaid, and export for tax season.',
    icon: BarChart3,
    keywords: ['money', 'revenue', 'tax', 'summary', 'dashboard', 'csv', 'excel', 'sheets', 'accountant', 'export', 'bookkeeping'],
    steps: [
      'Open the Invoices tab to view your live Money & Tax Summary cards: Paid This Month, Balance Due, Tax Collected, and Overdue invoices.',
      'Use the search bar or status filters (All, Unpaid, Paid, Overdue) to quickly follow up on unpaid jobs.',
      'Tap Export CSV at the top of the Invoices tab to download a spreadsheet containing invoice numbers, dates, clients, currencies, subtotals, discounts, taxes, totals, deposits paid, and balance due.',
      'Open the CSV file in Excel, Google Sheets, or email it straight to your bookkeeper or accountant.',
    ],
    tip: 'Working in multiple currencies? TabTally separates summary totals cleanly by currency so CAD, USD, GBP, or EUR amounts are never mixed together.',
  },
];

const CATEGORIES: Array<{ id: 'all' | GuideSection['category']; label: string }> = [
  { id: 'all', label: 'All Topics' },
  { id: 'start', label: 'Getting Started' },
  { id: 'docs', label: 'Quotes & Invoices' },
  { id: 'paid', label: 'Getting Paid & Tax' },
  { id: 'sync', label: 'Sync & Backup' },
];

export function UserGuideModal({ isOpen, onClose }: UserGuideModalProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'all' | GuideSection['category']>('all');
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({
    'quick-start': true,
  });

  const filteredSections = useMemo(() => {
    const q = search.trim().toLowerCase();
    return GUIDE_SECTIONS.filter((section) => {
      if (category !== 'all' && section.category !== category) return false;
      if (!q) return true;
      return (
        section.title.toLowerCase().includes(q) ||
        section.summary.toLowerCase().includes(q) ||
        section.keywords.some((kw) => kw.includes(q)) ||
        section.steps.some((step) => step.toLowerCase().includes(q)) ||
        (section.tip && section.tip.toLowerCase().includes(q))
      );
    });
  }, [search, category]);

  if (!isOpen) return null;

  const isSearching = search.trim().length > 0;
  const allExpanded =
    filteredSections.length > 0 &&
    filteredSections.every((s) => Boolean(openIds[s.id]));

  const toggleSection = (id: string) => {
    setOpenIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleToggleAll = () => {
    if (allExpanded) {
      setOpenIds({});
    } else {
      const next: Record<string, boolean> = {};
      for (const s of filteredSections) {
        next[s.id] = true;
      }
      setOpenIds(next);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="user-guide-modal-title"
    >
      <div className="relative w-full max-w-2xl max-h-[90vh] flex flex-col rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden my-auto">
        {/* Header */}
        <div className="bg-gradient-to-br from-blue-700 via-blue-800 to-slate-900 px-5 sm:px-6 pt-5 pb-4 text-white shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close User Guide"
            className="absolute right-4 top-4 rounded-xl p-2 text-blue-100 hover:bg-white/15 hover:text-white transition-colors"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="flex items-center gap-3 pr-10">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15 border border-white/20">
              <BookOpen className="h-6 w-6 text-white" />
            </div>
            <div>
              <h2
                id="user-guide-modal-title"
                className="text-lg sm:text-xl font-extrabold tracking-tight"
              >
                TabTally User Guide
              </h2>
              <p className="text-xs sm:text-sm text-blue-100">
                Step-by-step instructions for every feature — works 100% offline
              </p>
            </div>
          </div>

          {/* Search Bar */}
          <div className="relative mt-4">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-blue-200" />
            <input
              type="text"
              id="user-guide-search-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder='Search how to... (e.g., "sync", "photo", "QR", "signature", "tax")'
              className="w-full rounded-xl bg-white/15 border border-white/20 pl-10 pr-9 py-2.5 text-sm text-white placeholder:text-blue-200 focus:bg-white/20 focus:outline-none focus:ring-2 focus:ring-white/40"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-blue-100 hover:bg-white/15"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Bar + Expand/Collapse */}
        <div className="border-b border-slate-200 bg-slate-50 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {CATEGORIES.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {!isSearching && filteredSections.length > 0 && (
            <button
              type="button"
              onClick={handleToggleAll}
              className="text-xs font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap ml-auto"
            >
              {allExpanded ? 'Collapse All' : 'Expand All'}
            </button>
          )}
        </div>

        {/* Scrollable Accordion Guide List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3 bg-slate-50/50">
          {filteredSections.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
              <Search className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-2 text-sm font-bold text-slate-700">
                No guide topics matched &ldquo;{search}&rdquo;
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Try searching for quote, invoice, photo, signature, payment, QR, design, sync, or CSV.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setCategory('all');
                }}
                className="mt-3 btn-secondary text-xs py-1.5 px-3"
              >
                Show All Topics
              </button>
            </div>
          ) : (
            filteredSections.map((section) => {
              const Icon = section.icon;
              const isExpanded = isSearching || Boolean(openIds[section.id]);

              return (
                <div
                  key={section.id}
                  className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs"
                >
                  <button
                    type="button"
                    onClick={() => toggleSection(section.id)}
                    aria-expanded={isExpanded}
                    className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-slate-50/80 transition-colors"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 mt-0.5">
                        <Icon className="h-4.5 w-4.5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-slate-900 leading-snug">
                          {section.title}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {section.summary}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-slate-400">
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </span>
                  </button>

                  {isExpanded && (
                    <div className="border-t border-slate-100 px-4 pb-4 pt-3 space-y-3 bg-white">
                      <ol className="space-y-2.5">
                        {section.steps.map((step, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed"
                          >
                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-100 text-[11px] font-bold text-blue-700 mt-0.5">
                              {idx + 1}
                            </span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ol>

                      {section.tip && (
                        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-950 leading-relaxed">
                          <Lightbulb className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                          <p>
                            <span className="font-bold">Tip: </span>
                            {section.tip}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-slate-200 bg-white px-5 py-3.5 flex items-center justify-between gap-3 shrink-0">
          <p className="text-[11px] text-slate-500">
            {GUIDE_SECTIONS.length} built-in guides &bull; Always available offline
          </p>
          <button
            type="button"
            onClick={onClose}
            className="btn-primary py-2 px-5 text-xs sm:text-sm"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
}
