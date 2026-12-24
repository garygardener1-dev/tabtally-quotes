import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookmarkPlus,
  Calendar,
  Camera,
  Check,
  Clock,
  FileText,
  Globe,
  ImagePlus,
  Loader2,
  MapPin,
  Percent,
  Plus,
  Save,
  Settings,
  Sparkles,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import type {
  BusinessProfile,
  Client,
  CurrencyCode,
  DiscountType,
  DocumentLanguage,
  Invoice,
  InvoiceStatus,
  LineItem,
  PhotoAttachment,
  Quote,
  QuoteDocType,
  QuoteStatus,
  SavedTermSnippet,
  ServicePreset,
} from '../types';
import { GENERAL_SERVICE_PRESETS } from '../data/sampleData';
import {
  addDaysISO,
  calculateTotals,
  CURRENCIES,
  formatMoney,
  generateId,
  getCurrencyOption,
  roundCurrency,
  todayISO,
} from '../utils/calculations';
import { DOCUMENT_LANGUAGES, normalizeDocLanguage } from '../utils/docLanguages';
import { resizeJobPhotoFile } from '../utils/imageResize';
import { getElapsedSeconds, loadJobTimer } from '../utils/jobTimer';
import { JobTimerWidget } from './JobTimerWidget';
import { TermsSnippetsBar } from './TermsSnippetsBar';
import { TaxModeExplainer } from './TaxModeExplainer';

const MAX_PHOTOS_PER_DOC = 8;

function isTextInputEl(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  if (el.tagName === 'TEXTAREA') return true;
  if (el.tagName === 'INPUT') {
    const type = (el as HTMLInputElement).type.toLowerCase();
    return !['checkbox', 'radio', 'button', 'submit', 'reset', 'file', 'range', 'color'].includes(
      type
    );
  }
  return el.isContentEditable;
}

interface QuoteBuilderProps {
  mode?: 'quote' | 'invoice';
  existingQuote: Quote | null;
  existingInvoice?: Invoice | null;
  initialDocType?: QuoteDocType;
  initialClient?: Client | null;
  clients: Client[];
  business: BusinessProfile;
  serviceCatalog: ServicePreset[];
  nextQuoteNumber: string;
  nextEstimateNumber: string;
  nextInvoiceNumber?: string;
  onSave: (quote: Quote, isNew: boolean) => void;
  onSaveInvoice?: (invoice: Invoice, isNew: boolean) => void;
  onAddToCatalog: (preset: ServicePreset) => void;
  onManageCatalog: () => void;
  onAddTermSnippet?: (snippet: SavedTermSnippet) => void;
  onManageTerms?: () => void;
  onCancel: () => void;
}

export function QuoteBuilder({
  mode = 'quote',
  existingQuote,
  existingInvoice = null,
  initialDocType = 'Quote',
  initialClient,
  clients,
  business,
  serviceCatalog,
  nextQuoteNumber,
  nextEstimateNumber,
  nextInvoiceNumber = 'INV-1001',
  onSave,
  onSaveInvoice,
  onAddToCatalog,
  onManageCatalog,
  onAddTermSnippet,
  onManageTerms,
  onCancel,
}: QuoteBuilderProps) {
  const isInvoiceMode = mode === 'invoice';
  const existingDoc = isInvoiceMode ? existingInvoice : existingQuote;
  const isNew = !existingDoc;
  const today = todayISO();

  const effectiveCatalog =
    serviceCatalog.length > 0 ? serviceCatalog : GENERAL_SERVICE_PRESETS;

  const [docType, setDocType] = useState<QuoteDocType>(
    existingQuote?.docType || initialDocType
  );
  const [number, setNumber] = useState(
    existingDoc?.number ||
      (isInvoiceMode
        ? nextInvoiceNumber
        : initialDocType === 'Estimate'
        ? nextEstimateNumber
        : nextQuoteNumber)
  );
  const [selectedClientId, setSelectedClientId] = useState(
    existingDoc?.clientId || initialClient?.id || ''
  );
  const [clientName, setClientName] = useState(
    existingDoc?.clientName || initialClient?.name || ''
  );
  const [clientEmail, setClientEmail] = useState(
    existingDoc?.clientEmail || initialClient?.email || ''
  );
  const [clientPhone, setClientPhone] = useState(
    existingDoc?.clientPhone || initialClient?.phone || ''
  );
  const [serviceAddress, setServiceAddress] = useState(
    existingDoc?.serviceAddress || initialClient?.address || ''
  );
  const [issueDate, setIssueDate] = useState(existingDoc?.issueDate || today);
  const [validUntil, setValidUntil] = useState(
    isInvoiceMode
      ? existingInvoice?.dueDate || addDaysISO(today, 14)
      : existingQuote?.validUntil || addDaysISO(today, 14)
  );
  const [status, setStatus] = useState<QuoteStatus>(existingQuote?.status || 'Draft');
  const [invoiceStatus, setInvoiceStatus] = useState<InvoiceStatus>(
    existingInvoice?.status || 'Unpaid'
  );
  const [currency, setCurrency] = useState<CurrencyCode>(
    existingDoc?.currency || business.currency
  );
  const [language, setLanguage] = useState<DocumentLanguage>(
    normalizeDocLanguage(existingDoc?.language || business.docStyle?.defaultLanguage)
  );
  const [taxLabel, setTaxLabel] = useState(existingDoc?.taxLabel ?? business.taxLabel);
  const [taxRate, setTaxRate] = useState<number>(existingDoc?.taxRate ?? business.taxRate);
  const [taxInclusive, setTaxInclusive] = useState<boolean>(
    existingDoc?.taxInclusive ?? Boolean(business.taxInclusive)
  );
  const [discountType, setDiscountType] = useState<DiscountType>(
    existingDoc?.discountType === 'fixed' ? 'fixed' : 'percent'
  );
  const [discountValue, setDiscountValue] = useState<number>(
    existingDoc?.discountValue ?? 0
  );
  const [amountPaid, setAmountPaid] = useState<number>(
    existingInvoice?.amountPaid ?? 0
  );
  const [notes, setNotes] = useState(
    existingDoc?.notes ??
      (isInvoiceMode ? business.defaultInvoiceNotes : business.defaultQuoteNotes)
  );

  const [items, setItems] = useState<LineItem[]>(
    existingDoc?.items.length
      ? existingDoc.items
      : [
          {
            id: generateId('item'),
            description: effectiveCatalog[0].description,
            quantity: effectiveCatalog[0].defaultQty,
            unitPrice: effectiveCatalog[0].defaultPrice,
            taxable: effectiveCatalog[0].taxable,
          },
        ]
  );

  const [photos, setPhotos] = useState<PhotoAttachment[]>(
    Array.isArray(existingDoc?.photos) ? existingDoc.photos : []
  );
  const [savedItemIds, setSavedItemIds] = useState<Set<string>>(() => new Set());
  const [showTaxLangOptions, setShowTaxLangOptions] = useState(false);
  const [showJobTimer, setShowJobTimer] = useState<boolean>(() => {
    const saved = loadJobTimer();
    return saved.isRunning || getElapsedSeconds(saved) > 0;
  });
  const [showPhotosSection, setShowPhotosSection] = useState<boolean>(
    () => Array.isArray(existingDoc?.photos) && existingDoc.photos.length > 0
  );
  const [showTermsClauses, setShowTermsClauses] = useState(false);
  const [isTypingInput, setIsTypingInput] = useState(false);
  const [isProcessingPhotos, setIsProcessingPhotos] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const onFocusIn = (e: FocusEvent) => {
      if (isTextInputEl(e.target)) setIsTypingInput(true);
    };
    const onFocusOut = () => {
      window.setTimeout(() => {
        setIsTypingInput(isTextInputEl(document.activeElement));
      }, 60);
    };
    window.addEventListener('focusin', onFocusIn);
    window.addEventListener('focusout', onFocusOut);
    return () => {
      window.removeEventListener('focusin', onFocusIn);
      window.removeEventListener('focusout', onFocusOut);
    };
  }, []);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const displayLabel = isInvoiceMode ? 'Invoice' : docType;

  const totals = calculateTotals(items, taxRate, {
    discountType,
    discountValue,
    amountPaid: isInvoiceMode ? amountPaid : 0,
    taxInclusive,
  });
  const currencyOpt = getCurrencyOption(currency);

  const handleSaveItemToCatalog = (item: LineItem) => {
    const desc = item.description.trim();
    if (!desc) return;
    const shortLabel = desc.length > 26 ? `${desc.slice(0, 24).trim()}…` : desc;
    onAddToCatalog({
      id: generateId('svc'),
      label: shortLabel,
      description: desc,
      defaultQty: Number.isFinite(item.quantity) && item.quantity > 0 ? item.quantity : 1,
      defaultPrice: Number.isFinite(item.unitPrice) && item.unitPrice >= 0 ? item.unitPrice : 0,
      unitLabel: 'job',
      taxable: item.taxable,
    });
    setSavedItemIds((prev) => new Set(prev).add(item.id));
  };

  const handleDocTypeSwitch = (nextType: QuoteDocType) => {
    setDocType(nextType);
    // Keep auto-assigned prefix synchronized for new documents
    if (isNew && !isInvoiceMode) {
      if (nextType === 'Estimate' && number === nextQuoteNumber) {
        setNumber(nextEstimateNumber);
      } else if (nextType === 'Quote' && number === nextEstimateNumber) {
        setNumber(nextQuoteNumber);
      }
    }
  };

  const handleSelectClient = (clientId: string) => {
    setSelectedClientId(clientId);
    if (!clientId) return;
    const found = clients.find((c) => c.id === clientId);
    if (found) {
      setClientName(found.name);
      setClientEmail(found.email);
      setClientPhone(found.phone);
      setServiceAddress(found.address);
    }
  };

  const handleAddPreset = (preset: ServicePreset) => {
    setItems((prev) => [
      ...prev,
      {
        id: generateId('item'),
        description: preset.description,
        quantity: preset.defaultQty,
        unitPrice: preset.defaultPrice,
        taxable: preset.taxable,
      },
    ]);
  };

  const handleAddCustomItem = () => {
    setItems((prev) => [
      ...prev,
      {
        id: generateId('item'),
        description: '',
        quantity: 1,
        unitPrice: 0,
        taxable: true,
      },
    ]);
  };

  const updateItem = (id: string, patch: Partial<LineItem>) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const processSelectedPhotoFiles = async (selectedFiles: File[]) => {
    if (selectedFiles.length === 0) return;

    const remaining = MAX_PHOTOS_PER_DOC - photos.length;
    if (remaining <= 0) {
      setPhotoError(`Maximum ${MAX_PHOTOS_PER_DOC} photos per document.`);
      return;
    }

    const files = selectedFiles.slice(0, remaining);
    setPhotoError('');
    setIsProcessingPhotos(true);

    try {
      const processed: PhotoAttachment[] = [];
      for (const file of files) {
        const resized = await resizeJobPhotoFile(file, 900);
        processed.push({
          id: generateId('photo'),
          base64: resized.base64,
          caption: '',
          width: resized.width,
          height: resized.height,
          sizeKb: resized.sizeKb,
          addedAt: new Date().toISOString(),
        });
      }
      setPhotos((prev) => [...prev, ...processed]);
    } catch (err) {
      setPhotoError(
        err instanceof Error ? err.message : 'Unable to attach one or more photos.'
      );
    } finally {
      setIsProcessingPhotos(false);
    }
  };

  const handlePhotoFilesSelected = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    // Copy File objects BEFORE clearing input.value (e.target.files is a live FileList!)
    const selectedFiles = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = '';
    await processSelectedPhotoFiles(selectedFiles);
  };

  const handleTakePhotoClick = async () => {
    if (photos.length >= MAX_PHOTOS_PER_DOC) {
      setPhotoError(`Maximum ${MAX_PHOTOS_PER_DOC} photos per document.`);
      return;
    }

    try {
      const { isNativeAndroid, captureNativePhoto } = await import(
        '../services/nativeShare'
      );
      if (isNativeAndroid()) {
        setPhotoError('');
        setIsProcessingPhotos(true);
        try {
          const captured = await captureNativePhoto(900);
          if (!captured.cancelled && captured.base64) {
            setPhotos((prev) => [
              ...prev,
              {
                id: generateId('photo'),
                base64: captured.base64!,
                caption: '',
                width: captured.width || 900,
                height: captured.height || 675,
                sizeKb: captured.sizeKb || 45,
                addedAt: new Date().toISOString(),
              },
            ]);
          }
        } finally {
          setIsProcessingPhotos(false);
        }
        return;
      }
    } catch (err) {
      setIsProcessingPhotos(false);
      setPhotoError(
        err instanceof Error ? err.message : 'Unable to open camera.'
      );
      return;
    }

    cameraInputRef.current?.click();
  };

  const updatePhotoCaption = (id: string, caption: string) => {
    setPhotos((prev) =>
      prev.map((p) => (p.id === id ? { ...p, caption } : p))
    );
  };

  const removePhoto = (id: string) => {
    setPhotos((prev) => prev.filter((p) => p.id !== id));
    setPhotoError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim()) {
      setError(`Please enter a client name before saving this ${displayLabel.toLowerCase()}.`);
      return;
    }
    const validItems = items.filter((item) => item.description.trim().length > 0);
    if (validItems.length === 0) {
      setError('Add at least one line item with a description.');
      return;
    }

    setError('');
    const now = new Date().toISOString();
    const cleanedItems = validItems.map((it) => ({
      ...it,
      description: it.description.trim(),
      quantity: Number.isFinite(it.quantity) ? Math.max(0, it.quantity) : 0,
      unitPrice: Number.isFinite(it.unitPrice) ? Math.max(0, it.unitPrice) : 0,
    }));
    const cleanedPhotos = photos.map((p) => ({ ...p, caption: p.caption.trim() }));
    const cleanedDiscountVal =
      Number.isFinite(discountValue) && discountValue > 0 ? discountValue : 0;

    if (isInvoiceMode && onSaveInvoice) {
      const cleanedPaid =
        Number.isFinite(amountPaid) && amountPaid > 0 ? amountPaid : 0;
      const invoice: Invoice = {
        id: existingInvoice?.id || generateId('inv'),
        number: number.trim() || nextInvoiceNumber,
        language,
        sourceQuoteId: existingInvoice?.sourceQuoteId,
        sourceQuoteNumber: existingInvoice?.sourceQuoteNumber,
        sourceDocType: existingInvoice?.sourceDocType,
        clientId: selectedClientId || undefined,
        clientName: clientName.trim(),
        clientEmail: clientEmail.trim(),
        clientPhone: clientPhone.trim(),
        serviceAddress: serviceAddress.trim(),
        issueDate,
        dueDate: validUntil,
        status: invoiceStatus,
        paidAt:
          invoiceStatus === 'Paid'
            ? existingInvoice?.paidAt || now
            : undefined,
        items: cleanedItems,
        photos: cleanedPhotos,
        taxLabel: taxLabel.trim() || 'Tax',
        taxRate: Number.isFinite(taxRate) ? Math.max(0, taxRate) : 0,
        taxInclusive,
        currency,
        discountType,
        discountValue: cleanedDiscountVal,
        amountPaid: cleanedPaid,
        notes: notes.trim(),
        paymentLinkOverride: existingInvoice?.paymentLinkOverride || '',
        includePaymentOptions: existingInvoice?.includePaymentOptions !== false,
        recurrence: existingInvoice?.recurrence || 'none',
        nextRecurrenceDate: existingInvoice?.nextRecurrenceDate,
        lastReminderSentAt: existingInvoice?.lastReminderSentAt,
        reminderCount: existingInvoice?.reminderCount || 0,
        isSample: existingInvoice?.isSample ? true : false,
        createdAt: existingInvoice?.createdAt || now,
        updatedAt: now,
      };
      onSaveInvoice(invoice, isNew);
      return;
    }

    const fallbackNum = docType === 'Estimate' ? nextEstimateNumber : nextQuoteNumber;
    const quote: Quote = {
      id: existingQuote?.id || generateId('quote'),
      docType,
      number: number.trim() || fallbackNum,
      language,
      clientId: selectedClientId || undefined,
      clientName: clientName.trim(),
      clientEmail: clientEmail.trim(),
      clientPhone: clientPhone.trim(),
      serviceAddress: serviceAddress.trim(),
      issueDate,
      validUntil,
      status,
      items: cleanedItems,
      photos: cleanedPhotos,
      taxLabel: taxLabel.trim() || 'Tax',
      taxRate: Number.isFinite(taxRate) ? Math.max(0, taxRate) : 0,
      taxInclusive,
      currency,
      discountType,
      discountValue: cleanedDiscountVal,
      customerSignature: existingQuote?.customerSignature || null,
      notes: notes.trim(),
      convertedInvoiceId: existingQuote?.convertedInvoiceId,
      convertedInvoiceNumber: existingQuote?.convertedInvoiceNumber,
      isSample: existingQuote?.isSample ? true : false,
      createdAt: existingQuote?.createdAt || now,
      updatedAt: now,
    };

    onSave(quote, isNew);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 pb-24 lg:pb-8">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="btn-secondary px-3 py-2"
            aria-label="Go back"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Back</span>
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
              {isNew
                ? `New ${displayLabel}`
                : `Edit ${displayLabel} #${existingDoc?.number}`}
            </h1>
            <p className="text-xs text-slate-500">
              Client details auto-save to your reusable directory
            </p>
          </div>
        </div>

        <button
          type="submit"
          id="save-quote-top-btn"
          className="btn-primary px-5 py-2.5 shadow-sm"
        >
          <Save className="h-4 w-4" />
          Save {displayLabel}
        </button>
      </div>

      {/* Document Type Switcher: Quote vs Estimate (hidden in Invoice mode) */}
      {!isInvoiceMode && (
        <div className="inline-flex rounded-xl bg-slate-200/80 p-1">
          {(['Quote', 'Estimate'] as QuoteDocType[]).map((type) => (
            <button
              key={type}
              type="button"
              id={`doc-type-${type.toLowerCase()}-btn`}
              onClick={() => handleDocTypeSwitch(type)}
              className={`rounded-lg px-4 py-2 text-xs sm:text-sm font-bold transition-all ${
                docType === type
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left / Main 2 Columns */}
        <div className="lg:col-span-2 space-y-6">
          {/* Client Details Card */}
          <section className="card-surface p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <UserCheck className="h-5 w-5 text-blue-600" />
                <h2 className="text-base font-bold text-slate-900">Client Details</h2>
              </div>

              {clients.length > 0 && (
                <select
                  id="quote-client-picker"
                  value={selectedClientId}
                  onChange={(e) => handleSelectClient(e.target.value)}
                  className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-blue-600 focus:outline-none"
                >
                  <option value="">Fill from saved clients…</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="client-name-input" className="label-text">
                  Client Name *
                </label>
                <input
                  id="client-name-input"
                  type="text"
                  required
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="e.g. Sarah Jenkins or Oakview Dental"
                  className="input-field"
                />
              </div>

              <div>
                <label htmlFor="client-phone-input" className="label-text">
                  Phone Number
                </label>
                <input
                  id="client-phone-input"
                  type="tel"
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                  placeholder="(555) 234-5678"
                  className="input-field"
                />
              </div>

              <div>
                <label htmlFor="client-email-input" className="label-text">
                  Email Address
                </label>
                <input
                  id="client-email-input"
                  type="email"
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  placeholder="client@example.com"
                  className="input-field"
                />
              </div>

              <div>
                <label htmlFor="service-address-input" className="label-text">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-blue-600" />
                    Job / Service Location
                  </span>
                </label>
                <input
                  id="service-address-input"
                  type="text"
                  value={serviceAddress}
                  onChange={(e) => setServiceAddress(e.target.value)}
                  placeholder="123 Elm St, Unit 4B"
                  className="input-field"
                />
              </div>
            </div>
          </section>

          {/* Quick-Add Saved Services & Price List */}
          <section className="card-surface p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-blue-600" />
                <h2 className="text-base font-bold text-slate-900">
                  Saved Services &amp; Price List
                </h2>
              </div>
              <button
                type="button"
                onClick={onManageCatalog}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
              >
                <Settings className="h-3.5 w-3.5" />
                Manage Price List
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {effectiveCatalog.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  id={`preset-${preset.id}`}
                  onClick={() => handleAddPreset(preset)}
                  className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50/70 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-blue-900 transition-all hover:bg-blue-100 hover:border-blue-300 active:scale-[0.98]"
                >
                  <Plus className="h-4 w-4 text-blue-600" />
                  <span>{preset.label}</span>
                  <span className="rounded-md bg-white/80 px-1.5 py-0.5 font-mono text-[11px] text-blue-800">
                    {formatMoney(preset.defaultPrice, currency)}
                  </span>
                </button>
              ))}
            </div>
          </section>

          {/* Itemized Line Items */}
          <section className="card-surface p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900">
                Line Items ({items.length})
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  id="toggle-job-timer-btn"
                  onClick={() => setShowJobTimer((prev) => !prev)}
                  className={`btn-secondary py-2 px-3 text-xs ${
                    showJobTimer
                      ? 'border-blue-300 bg-blue-50 text-blue-800'
                      : ''
                  }`}
                >
                  <Clock className="h-4 w-4 text-blue-600" />
                  {showJobTimer ? 'Hide Timer' : 'Job Timer'}
                </button>
                <button
                  type="button"
                  id="add-custom-item-btn"
                  onClick={handleAddCustomItem}
                  className="btn-secondary py-2 px-3 text-xs"
                >
                  <Plus className="h-4 w-4 text-blue-600" />
                  Add Item
                </button>
              </div>
            </div>

            {showJobTimer && (
              <JobTimerWidget
                currency={currency}
                onAddTrackedLineItem={(tracked) =>
                  setItems((prev) => [
                    ...prev,
                    {
                      id: generateId('item'),
                      description: tracked.description,
                      quantity: tracked.quantity,
                      unitPrice: tracked.unitPrice,
                      taxable: true,
                    },
                  ])
                }
              />
            )}

            <div className="space-y-3">
              {items.map((item, idx) => {
                const lineTotal = roundCurrency(
                  (Number.isFinite(item.quantity) ? item.quantity : 0) *
                    (Number.isFinite(item.unitPrice) ? item.unitPrice : 0)
                );
                const alreadySaved = savedItemIds.has(item.id);

                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1">
                        <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Item #{idx + 1} Description
                        </label>
                        <input
                          type="text"
                          value={item.description}
                          onChange={(e) =>
                            updateItem(item.id, { description: e.target.value })
                          }
                          placeholder="Describe service, labor, or materials..."
                          className="input-field mt-1"
                        />
                      </div>
                      <div className="mt-6 flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleSaveItemToCatalog(item)}
                          disabled={!item.description.trim() || alreadySaved}
                          title={
                            alreadySaved
                              ? 'Saved to Price List'
                              : 'Save item to your reusable Price List'
                          }
                          className="rounded-xl p-2.5 text-slate-400 hover:bg-blue-50 hover:text-blue-600 disabled:opacity-40 transition-colors"
                        >
                          {alreadySaved ? (
                            <Check className="h-4 w-4 text-emerald-600" />
                          ) : (
                            <BookmarkPlus className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          disabled={items.length === 1}
                          aria-label={`Remove item ${idx + 1}`}
                          className="rounded-xl p-2.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30 transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-12 gap-3 items-end">
                      <div className="sm:col-span-3">
                        <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Qty / Hrs
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="0.25"
                          value={item.quantity}
                          onChange={(e) =>
                            updateItem(item.id, {
                              quantity: parseFloat(e.target.value) || 0,
                            })
                          }
                          className="input-field mt-1 font-mono"
                        />
                      </div>

                      <div className="sm:col-span-4">
                        <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Unit Price ({currencyOpt.code})
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.unitPrice}
                          onChange={(e) =>
                            updateItem(item.id, {
                              unitPrice: parseFloat(e.target.value) || 0,
                            })
                          }
                          className="input-field mt-1 font-mono"
                        />
                      </div>

                      <div className="sm:col-span-2 flex items-center pb-2">
                        <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={item.taxable}
                            onChange={(e) =>
                              updateItem(item.id, { taxable: e.target.checked })
                            }
                            className="h-5 w-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                          />
                          <span className="text-xs font-semibold text-slate-700">
                            Taxable
                          </span>
                        </label>
                      </div>

                      <div className="sm:col-span-3 text-right pb-2">
                        <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Line Total
                        </span>
                        <span className="font-mono text-base font-bold text-slate-900">
                          {formatMoney(lineTotal, currency)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Job Site & Reference Photos (Collapsible when empty for clean fast quoting) */}
          <section className="card-surface p-4 sm:p-5 space-y-4">
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handlePhotoFilesSelected}
              className="hidden"
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handlePhotoFilesSelected}
              className="hidden"
            />

            {!showPhotosSection && photos.length === 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Camera className="h-5 w-5 text-blue-600 shrink-0" />
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      Job-Site Photos (Optional)
                    </h2>
                    <p className="text-xs text-slate-500">
                      Attach up to {MAX_PHOTOS_PER_DOC} site or equipment photos to the PDF
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  id="expand-site-photos-btn"
                  onClick={() => setShowPhotosSection(true)}
                  className="btn-secondary py-2 px-3 text-xs"
                >
                  <Plus className="h-4 w-4 text-blue-600" />
                  Add Photos
                </button>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Camera className="h-5 w-5 text-blue-600" />
                    <div>
                      <h2 className="text-base font-bold text-slate-900">
                        Job Site Photos ({photos.length}/{MAX_PHOTOS_PER_DOC})
                      </h2>
                      <p className="text-xs text-slate-500">
                        Attach site photos, parts, or before-work notes — included automatically in the PDF
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      id="take-site-photo-btn"
                      onClick={() => void handleTakePhotoClick()}
                      disabled={isProcessingPhotos || photos.length >= MAX_PHOTOS_PER_DOC}
                      className="btn-secondary py-2 px-3 text-xs"
                    >
                      {isProcessingPhotos ? (
                        <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                      ) : (
                        <Camera className="h-4 w-4 text-blue-600" />
                      )}
                      Take Photo
                    </button>
                    <button
                      type="button"
                      id="upload-site-photos-btn"
                      onClick={() => galleryInputRef.current?.click()}
                      disabled={isProcessingPhotos || photos.length >= MAX_PHOTOS_PER_DOC}
                      className="btn-secondary py-2 px-3 text-xs"
                    >
                      <ImagePlus className="h-4 w-4 text-blue-600" />
                      Add Photos
                    </button>
                  </div>
                </div>

                {photoError && (
                  <p className="text-xs font-medium text-rose-600">{photoError}</p>
                )}

                {photos.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      const dropped = e.dataTransfer?.files
                        ? Array.from(e.dataTransfer.files)
                        : [];
                      void processSelectedPhotoFiles(dropped);
                    }}
                    className="w-full rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 py-6 px-4 text-center hover:border-blue-300 hover:bg-blue-50/30 transition-colors"
                  >
                    <Camera className="mx-auto h-6 w-6 text-slate-400" />
                    <p className="mt-1.5 text-xs font-semibold text-slate-700">
                      Tap or drag &amp; drop job-site or equipment photos here
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Auto-compressed so your PDF &amp; backups stay fast offline
                    </p>
                  </button>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {photos.map((photo, idx) => (
                      <div
                        key={photo.id}
                        className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5"
                      >
                        <div className="relative h-40 w-full overflow-hidden rounded-xl bg-white border border-slate-200 flex items-center justify-center">
                          <img
                            src={photo.base64}
                            alt={photo.caption || `Site photo ${idx + 1}`}
                            className="max-h-full max-w-full object-contain"
                          />
                          <span className="absolute bottom-2 left-2 rounded-md bg-slate-900/75 px-2 py-0.5 font-mono text-[10px] font-semibold text-white">
                            {photo.sizeKb} KB
                          </span>
                          <button
                            type="button"
                            onClick={() => removePhoto(photo.id)}
                            aria-label={`Remove photo ${idx + 1}`}
                            className="absolute top-2 right-2 rounded-lg bg-slate-900/75 p-1.5 text-white hover:bg-rose-600 transition-colors"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <input
                          type="text"
                          value={photo.caption}
                          onChange={(e) => updatePhotoCaption(photo.id, e.target.value)}
                          placeholder="Add caption (e.g. Damaged valve / Unit serial #)"
                          className="input-field py-2 text-xs"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>

          {/* Notes & Terms */}
          <section className="card-surface p-5 sm:p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="quote-notes-input" className="label-text mb-0">
                Notes &amp; Terms
              </label>
              <button
                type="button"
                id="toggle-terms-clauses-btn"
                onClick={() => setShowTermsClauses((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-blue-700 hover:bg-blue-50"
              >
                <FileText className="h-3.5 w-3.5" />
                {showTermsClauses ? 'Hide Quick Clauses' : 'Quick Terms Clauses'}
              </button>
            </div>
            {showTermsClauses && (
              <TermsSnippetsBar
                notes={notes}
                savedTerms={business.savedTerms}
                onChangeNotes={setNotes}
                onAddSnippet={onAddTermSnippet}
                onManageTerms={onManageTerms}
              />
            )}
            <textarea
              id="quote-notes-input"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Validity period, warranty, materials, scheduling terms..."
              className="input-field resize-y"
            />
          </section>
        </div>

        {/* Right Sidebar: Meta + Currency + Discount + Live Totals */}
        <div className="space-y-6 lg:sticky lg:top-24">
          <section className="card-surface p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-blue-600" />
              <h2 className="text-sm font-bold text-slate-900">
                {displayLabel} Details, Currency &amp; Tax
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="quote-number-input" className="label-text">
                  {displayLabel} #
                </label>
                <input
                  id="quote-number-input"
                  type="text"
                  value={number}
                  onChange={(e) => setNumber(e.target.value)}
                  className="input-field font-mono"
                />
              </div>

              <div>
                <label htmlFor="quote-status-select" className="label-text">
                  Status
                </label>
                {isInvoiceMode ? (
                  <select
                    id="quote-status-select"
                    value={invoiceStatus}
                    onChange={(e) =>
                      setInvoiceStatus(e.target.value as InvoiceStatus)
                    }
                    className="input-field"
                  >
                    <option value="Unpaid">Unpaid</option>
                    <option value="Paid">Paid</option>
                  </select>
                ) : (
                  <select
                    id="quote-status-select"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as QuoteStatus)}
                    className="input-field"
                  >
                    <option value="Draft">Draft</option>
                    <option value="Sent">Sent</option>
                    <option value="Approved">Approved</option>
                    <option value="Converted">Converted</option>
                  </select>
                )}
              </div>

              <div className="col-span-2">
                <label
                  htmlFor="quote-currency-select"
                  className="label-text flex items-center gap-1"
                >
                  <Globe className="h-3 w-3 text-blue-600" />
                  Currency
                </label>
                <select
                  id="quote-currency-select"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                  className="input-field font-semibold"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} ({c.symbol.trim()}) — {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="quote-issue-date" className="label-text">
                  Issue Date
                </label>
                <input
                  id="quote-issue-date"
                  type="date"
                  value={issueDate}
                  onChange={(e) => setIssueDate(e.target.value)}
                  className="input-field text-xs"
                />
              </div>

              <div>
                <label htmlFor="quote-valid-until" className="label-text">
                  {isInvoiceMode ? 'Due Date' : 'Valid Until'}
                </label>
                <input
                  id="quote-valid-until"
                  type="date"
                  value={validUntil}
                  onChange={(e) => setValidUntil(e.target.value)}
                  className="input-field text-xs"
                />
              </div>

              <div>
                <label htmlFor="quote-tax-label" className="label-text">
                  Tax Label
                </label>
                <input
                  id="quote-tax-label"
                  type="text"
                  value={taxLabel}
                  onChange={(e) => setTaxLabel(e.target.value)}
                  placeholder="HST / VAT / GST"
                  className="input-field"
                />
              </div>

              <div>
                <label htmlFor="quote-tax-rate" className="label-text">
                  Tax Rate (%)
                </label>
                <input
                  id="quote-tax-rate"
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  value={taxRate}
                  onChange={(e) => setTaxRate(parseFloat(e.target.value) || 0)}
                  className="input-field font-mono"
                />
              </div>

              {/* Protected Tax Mode & Language Summary Strip (prevents accidental thumb taps) */}
              <div className="col-span-2 space-y-2.5">
                <div
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 ${
                    taxInclusive && taxRate > 0
                      ? 'border-amber-300 bg-amber-50/80'
                      : 'border-slate-200 bg-slate-50/80'
                  }`}
                >
                  <div className="min-w-0">
                    <p
                      className={`text-xs font-bold ${
                        taxInclusive && taxRate > 0
                          ? 'text-amber-950'
                          : 'text-slate-800'
                      }`}
                    >
                      {taxRate <= 0
                        ? 'No Tax (0%)'
                        : taxInclusive
                        ? `${taxLabel || 'Tax'} Included in Prices`
                        : `${taxLabel || 'Tax'} Added on Top`}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      PDF &amp; Email:{' '}
                      {DOCUMENT_LANGUAGES.find((l) => l.code === language)
                        ?.nativeName || 'English'}
                    </p>
                  </div>
                  <button
                    type="button"
                    id="toggle-tax-lang-options-btn"
                    onClick={() => setShowTaxLangOptions((prev) => !prev)}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-blue-700 hover:bg-blue-50 shrink-0"
                  >
                    {showTaxLangOptions ? 'Done' : 'Change'}
                  </button>
                </div>

                {showTaxLangOptions && (
                  <div className="rounded-2xl border border-blue-200/80 bg-blue-50/30 p-3 space-y-3">
                    <TaxModeExplainer
                      currency={currency}
                      taxLabel={taxLabel}
                      taxRate={taxRate}
                      taxInclusive={taxInclusive}
                      onChange={setTaxInclusive}
                      compact
                    />

                    <div>
                      <label
                        htmlFor="quote-language-select"
                        className="label-text flex items-center gap-1"
                      >
                        <Globe className="h-3 w-3 text-blue-600" />
                        PDF &amp; Email Language (This Document)
                      </label>
                      <select
                        id="quote-language-select"
                        value={language}
                        onChange={(e) =>
                          setLanguage(e.target.value as DocumentLanguage)
                        }
                        className="input-field font-semibold text-xs"
                      >
                        {DOCUMENT_LANGUAGES.map((lang) => (
                          <option key={lang.code} value={lang.code}>
                            {lang.nativeName}
                            {lang.nativeName !== lang.englishName
                              ? ` (${lang.englishName})`
                              : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>

              {/* Optional Discount */}
              <div className="col-span-2 pt-2 border-t border-slate-100">
                <label
                  htmlFor="doc-discount-input"
                  className="label-text flex items-center gap-1"
                >
                  <Percent className="h-3 w-3 text-blue-600" />
                  Discount (Optional)
                </label>
                <div className="flex items-center gap-2">
                  <div className="inline-flex rounded-xl bg-slate-100 p-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setDiscountType('percent')}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors ${
                        discountType === 'percent'
                          ? 'bg-white text-blue-700 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      %
                    </button>
                    <button
                      type="button"
                      onClick={() => setDiscountType('fixed')}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors ${
                        discountType === 'fixed'
                          ? 'bg-white text-blue-700 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {currencyOpt.symbol.trim()}
                    </button>
                  </div>
                  <input
                    id="doc-discount-input"
                    type="number"
                    min="0"
                    max={discountType === 'percent' ? 100 : undefined}
                    step="0.01"
                    value={discountValue || ''}
                    onChange={(e) =>
                      setDiscountValue(Math.max(0, parseFloat(e.target.value) || 0))
                    }
                    placeholder="0"
                    className="input-field font-mono"
                  />
                </div>
              </div>

              {/* Optional Deposit / Partial Payment (Invoice Mode) */}
              {isInvoiceMode && (
                <div className="col-span-2 pt-2 border-t border-slate-100">
                  <label htmlFor="invoice-deposit-input" className="label-text">
                    Deposit / Amount Already Paid ({currencyOpt.code})
                  </label>
                  <input
                    id="invoice-deposit-input"
                    type="number"
                    min="0"
                    step="0.01"
                    value={amountPaid || ''}
                    onChange={(e) =>
                      setAmountPaid(Math.max(0, parseFloat(e.target.value) || 0))
                    }
                    placeholder="0.00"
                    className="input-field font-mono"
                  />
                </div>
              )}
            </div>
          </section>

          {/* Real-Time Totals Summary */}
          <section className="card-surface p-5 bg-gradient-to-b from-white to-slate-50/90 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Live {displayLabel} Summary ({currencyOpt.code})
            </h2>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-mono font-semibold text-slate-900">
                  {formatMoney(totals.subtotal, currency)}
                </span>
              </div>

              {totals.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>
                    Discount
                    {discountType === 'percent' ? ` (${discountValue}%)` : ''}
                  </span>
                  <span className="font-mono font-semibold">
                    &minus;{formatMoney(totals.discountAmount, currency)}
                  </span>
                </div>
              )}

              <div className="flex justify-between text-slate-600">
                <span>
                  {totals.taxInclusive
                    ? `Includes ${taxLabel || 'Tax'} (${taxRate}%)`
                    : `${taxLabel || 'Tax'} (${taxRate}%)`}
                </span>
                <span className="font-mono font-semibold text-slate-900">
                  {formatMoney(totals.taxAmount, currency)}
                </span>
              </div>

              {isInvoiceMode && totals.amountPaid > 0 && (
                <>
                  <div className="flex justify-between text-slate-700 font-semibold border-t border-slate-200 pt-2">
                    <span>Invoice Total</span>
                    <span className="font-mono">
                      {formatMoney(totals.total, currency)}
                    </span>
                  </div>
                  <div className="flex justify-between text-emerald-700">
                    <span>Deposit / Paid</span>
                    <span className="font-mono font-semibold">
                      &minus;{formatMoney(totals.amountPaid, currency)}
                    </span>
                  </div>
                </>
              )}

              <div className="flex items-center justify-between border-t-2 border-blue-600/20 pt-3">
                <span className="text-sm font-extrabold uppercase tracking-wide text-slate-900">
                  {isInvoiceMode && totals.amountPaid > 0
                    ? 'Balance Due'
                    : 'Grand Total'}
                </span>
                <span
                  id="quote-builder-grand-total"
                  className="font-mono text-2xl font-extrabold text-blue-700"
                >
                  {formatMoney(
                    isInvoiceMode && totals.amountPaid > 0
                      ? totals.balanceDue
                      : totals.total,
                    currency,
                    true
                  )}
                </span>
              </div>
            </div>

            <div className="pt-2 flex flex-col gap-2">
              <button
                type="submit"
                id="save-quote-bottom-btn"
                className="w-full btn-primary py-3.5 text-base"
              >
                <Save className="h-5 w-5" />
                {isNew ? `Save ${displayLabel}` : `Update ${displayLabel}`}
              </button>
              <button
                type="button"
                onClick={onCancel}
                className="w-full btn-secondary py-2.5"
              >
                Cancel
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* Sticky Mobile Total & Save Bar (auto-hides while typing so keyboard never has a gap) */}
      {!isTypingInput && (
        <div
          id="mobile-sticky-save-bar"
          className="lg:hidden fixed bottom-[62px] md:bottom-0 inset-x-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md px-4 py-2.5 shadow-elevated"
        >
          <div className="mx-auto max-w-6xl flex items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                {isInvoiceMode && totals.amountPaid > 0
                  ? 'Balance Due'
                  : 'Grand Total'}
              </span>
              <span className="font-mono text-lg font-extrabold text-blue-700 truncate block">
                {formatMoney(
                  isInvoiceMode && totals.amountPaid > 0
                    ? totals.balanceDue
                    : totals.total,
                  currency,
                  true
                )}
              </span>
            </div>
            <button
              type="submit"
              id="save-quote-sticky-mobile-btn"
              className="btn-primary px-5 py-2.5 text-sm shadow-sm shrink-0"
            >
              <Save className="h-4 w-4" />
              {isNew ? `Save ${displayLabel}` : `Update ${displayLabel}`}
            </button>
          </div>
        </div>
      )}
    </form>
  );
}
