import { useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Plus,
  Save,
  Sparkles,
  Trash2,
  UserCheck,
} from 'lucide-react';
import type {
  BusinessProfile,
  Client,
  LineItem,
  Quote,
  QuoteStatus,
  ServicePreset,
} from '../types';
import { CLEANING_SERVICE_PRESETS } from '../data/sampleData';
import {
  addDaysISO,
  calculateTotals,
  formatMoney,
  generateId,
  roundCurrency,
  todayISO,
} from '../utils/calculations';

interface QuoteBuilderProps {
  existingQuote: Quote | null;
  initialClient?: Client | null;
  clients: Client[];
  business: BusinessProfile;
  nextQuoteNumber: string;
  onSave: (quote: Quote, isNew: boolean) => void;
  onCancel: () => void;
}

export function QuoteBuilder({
  existingQuote,
  initialClient,
  clients,
  business,
  nextQuoteNumber,
  onSave,
  onCancel,
}: QuoteBuilderProps) {
  const isNew = !existingQuote;
  const today = todayISO();

  const [number, setNumber] = useState(existingQuote?.number || nextQuoteNumber);
  const [selectedClientId, setSelectedClientId] = useState(
    existingQuote?.clientId || initialClient?.id || ''
  );
  const [clientName, setClientName] = useState(
    existingQuote?.clientName || initialClient?.name || ''
  );
  const [clientEmail, setClientEmail] = useState(
    existingQuote?.clientEmail || initialClient?.email || ''
  );
  const [clientPhone, setClientPhone] = useState(
    existingQuote?.clientPhone || initialClient?.phone || ''
  );
  const [serviceAddress, setServiceAddress] = useState(
    existingQuote?.serviceAddress || initialClient?.address || ''
  );
  const [issueDate, setIssueDate] = useState(existingQuote?.issueDate || today);
  const [validUntil, setValidUntil] = useState(
    existingQuote?.validUntil || addDaysISO(today, 14)
  );
  const [status, setStatus] = useState<QuoteStatus>(existingQuote?.status || 'Draft');
  const [taxLabel, setTaxLabel] = useState(existingQuote?.taxLabel ?? business.taxLabel);
  const [taxRate, setTaxRate] = useState<number>(existingQuote?.taxRate ?? business.taxRate);
  const [currency] = useState(existingQuote?.currency || business.currency);
  const [notes, setNotes] = useState(existingQuote?.notes ?? business.defaultQuoteNotes);

  const [items, setItems] = useState<LineItem[]>(
    existingQuote?.items.length
      ? existingQuote.items
      : [
          {
            id: generateId('item'),
            description: CLEANING_SERVICE_PRESETS[0].description,
            quantity: CLEANING_SERVICE_PRESETS[0].defaultQty,
            unitPrice: CLEANING_SERVICE_PRESETS[0].defaultPrice,
            taxable: true,
          },
        ]
  );

  const [error, setError] = useState('');

  const totals = calculateTotals(items, taxRate);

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim()) {
      setError('Please enter a client name before saving the quote.');
      return;
    }
    const validItems = items.filter((item) => item.description.trim().length > 0);
    if (validItems.length === 0) {
      setError('Add at least one line item with a description.');
      return;
    }

    setError('');
    const now = new Date().toISOString();
    const quote: Quote = {
      id: existingQuote?.id || generateId('quote'),
      number: number.trim() || nextQuoteNumber,
      clientId: selectedClientId || undefined,
      clientName: clientName.trim(),
      clientEmail: clientEmail.trim(),
      clientPhone: clientPhone.trim(),
      serviceAddress: serviceAddress.trim(),
      issueDate,
      validUntil,
      status,
      items: validItems.map((it) => ({
        ...it,
        description: it.description.trim(),
        quantity: Number.isFinite(it.quantity) ? Math.max(0, it.quantity) : 0,
        unitPrice: Number.isFinite(it.unitPrice) ? Math.max(0, it.unitPrice) : 0,
      })),
      taxLabel: taxLabel.trim() || 'Tax',
      taxRate: Number.isFinite(taxRate) ? Math.max(0, taxRate) : 0,
      currency,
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
    <form onSubmit={handleSubmit} className="space-y-6 pb-8">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="btn-secondary px-3 py-2"
            aria-label="Back to quotes"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Back</span>
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
              {isNew ? 'New Quote' : `Edit Quote #${existingQuote.number}`}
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
          Save Quote
        </button>
      </div>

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
                    Service Address
                  </span>
                </label>
                <input
                  id="service-address-input"
                  type="text"
                  value={serviceAddress}
                  onChange={(e) => setServiceAddress(e.target.value)}
                  placeholder="123 Elm St, Apt 4B"
                  className="input-field"
                />
              </div>
            </div>
          </section>

          {/* Quick-Add Cleaning Service Presets */}
          <section className="card-surface p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-blue-600" />
                <h2 className="text-base font-bold text-slate-900">
                  Quick-Add Cleaning Services
                </h2>
              </div>
              <span className="text-xs font-medium text-slate-500">Tap to add</span>
            </div>

            <div className="flex flex-wrap gap-2">
              {CLEANING_SERVICE_PRESETS.map((preset) => (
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
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                Line Items ({items.length})
              </h2>
              <button
                type="button"
                id="add-custom-item-btn"
                onClick={handleAddCustomItem}
                className="btn-secondary py-2 px-3 text-xs"
              >
                <Plus className="h-4 w-4 text-blue-600" />
                Add Custom Item
              </button>
            </div>

            <div className="space-y-3">
              {items.map((item, idx) => {
                const lineTotal = roundCurrency(
                  (Number.isFinite(item.quantity) ? item.quantity : 0) *
                    (Number.isFinite(item.unitPrice) ? item.unitPrice : 0)
                );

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
                          placeholder="Describe service or add-on..."
                          className="input-field mt-1"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        disabled={items.length === 1}
                        aria-label={`Remove item ${idx + 1}`}
                        className="mt-6 rounded-xl p-2.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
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
                          Unit Price ({currency})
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

          {/* Notes & Terms */}
          <section className="card-surface p-5 sm:p-6 space-y-2">
            <label htmlFor="quote-notes-input" className="label-text">
              Notes &amp; Service Terms
            </label>
            <textarea
              id="quote-notes-input"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Validity period, included supplies, scheduling policy..."
              className="input-field resize-y"
            />
          </section>
        </div>

        {/* Right Sidebar: Meta + Live Totals */}
        <div className="space-y-6 lg:sticky lg:top-24">
          <section className="card-surface p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-blue-600" />
              <h2 className="text-sm font-bold text-slate-900">Quote Details &amp; Tax</h2>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="quote-number-input" className="label-text">
                  Quote #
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
              </div>

              <div>
                <label htmlFor="quote-issue-date" className="label-text">
                  Quote Date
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
                  Valid Until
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
            </div>
          </section>

          {/* Real-Time Totals Summary */}
          <section className="card-surface p-5 bg-gradient-to-b from-white to-slate-50/90 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Live Quote Summary
            </h2>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-mono font-semibold text-slate-900">
                  {formatMoney(totals.subtotal, currency)}
                </span>
              </div>

              <div className="flex justify-between text-slate-600">
                <span>
                  {taxLabel || 'Tax'} ({taxRate}%)
                </span>
                <span className="font-mono font-semibold text-slate-900">
                  {formatMoney(totals.taxAmount, currency)}
                </span>
              </div>

              <div className="flex items-center justify-between border-t-2 border-blue-600/20 pt-3">
                <span className="text-sm font-extrabold uppercase tracking-wide text-slate-900">
                  Grand Total
                </span>
                <span
                  id="quote-builder-grand-total"
                  className="font-mono text-2xl font-extrabold text-blue-700"
                >
                  {formatMoney(totals.total, currency)}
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
                {isNew ? 'Save Quote' : 'Update Quote'}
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
    </form>
  );
}
