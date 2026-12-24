import { Check, Globe, Palette, RotateCcw } from 'lucide-react';
import type {
  BusinessProfile,
  DocumentLanguage,
  DocumentStyleSettings,
  PdfTemplateStyle,
} from '../types';
import {
  ACCENT_COLOR_PRESETS,
  DEFAULT_DOCUMENT_STYLE,
} from '../data/sampleData';
import { formatMoney } from '../utils/calculations';
import {
  DOCUMENT_LANGUAGES,
  getDocTranslations,
  getLanguageOption,
  normalizeDocLanguage,
} from '../utils/docLanguages';

interface DocumentDesignCardProps {
  business: BusinessProfile;
  onUpdateStyle: (patch: Partial<DocumentStyleSettings>) => void;
  onResetStyle: () => void;
}

const TEMPLATES: { id: PdfTemplateStyle; label: string; desc: string }[] = [
  { id: 'modern', label: 'Modern', desc: 'Accent bar & clean cards' },
  { id: 'bold', label: 'Bold Banner', desc: 'Full-color header band' },
  { id: 'minimal', label: 'Minimalist', desc: 'Ink-saving classic lines' },
];

export function DocumentDesignCard({
  business,
  onUpdateStyle,
  onResetStyle,
}: DocumentDesignCardProps) {
  const style: DocumentStyleSettings = {
    ...DEFAULT_DOCUMENT_STYLE,
    ...(business.docStyle || {}),
  };

  const accent = /^#[0-9a-fA-F]{6}$/.test(style.accentColor)
    ? style.accentColor
    : '#2563eb';

  const activeLang = normalizeDocLanguage(style.defaultLanguage);
  const t = getDocTranslations(activeLang);
  const langOpt = getLanguageOption(activeLang);

  const rawQuoteTitle = (style.quoteTitle || 'QUOTE').trim();
  const previewTitle =
    activeLang !== 'en' && rawQuoteTitle.toUpperCase() === 'QUOTE'
      ? t.quoteHeading
      : rawQuoteTitle.toUpperCase();
  const previewPrefix = (style.quotePrefix || 'QT-').trim();

  return (
    <section
      id="doc-design-section"
      className="card-surface p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Palette className="h-5 w-5 text-blue-600 shrink-0" />
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Customize Quotes &amp; Invoices
            </h2>
            <p className="text-xs text-slate-500">
              Pick PDF language (10 languages incl. Welsh), template, brand color, titles &amp; layout options
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onResetStyle}
          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-blue-700 hover:underline"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Style
        </button>
      </div>

      {/* Live Mini Letterhead Preview */}
      <div className="rounded-2xl border border-slate-200 bg-slate-100/80 p-3.5 sm:p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Live PDF Letterhead Preview
          </span>
          <span className="text-[10px] font-semibold text-slate-500">
            {TEMPLATES.find((tpl) => tpl.id === style.template)?.label} &bull; {langOpt.nativeName}
          </span>
        </div>

        <div className="rounded-xl bg-white shadow-sm border border-slate-200 overflow-hidden text-[10px] text-slate-700">
          {/* Template Header */}
          {style.template === 'bold' ? (
            <div
              className="px-4 py-3 text-white flex items-center justify-between gap-3"
              style={{ backgroundColor: accent }}
            >
              <div className="flex items-center gap-2 min-w-0">
                {business.logoBase64 ? (
                  <div className="rounded bg-white px-1.5 py-1 shrink-0">
                    <img
                      src={business.logoBase64}
                      alt="Logo"
                      className="h-5 w-auto max-w-[60px] object-contain"
                    />
                  </div>
                ) : (
                  <img
                    src="/icons/icon-192.png"
                    alt="Logo"
                    className="h-6 w-6 rounded-md bg-white/10 shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <p className="font-extrabold text-xs truncate text-white">
                    {business.name || 'Your Business'}
                  </p>
                  {style.showTaxNumber && business.taxNumber && (
                    <p className="text-[9px] text-white/80 truncate">
                      {business.taxNumber}
                    </p>
                  )}
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="font-extrabold text-sm tracking-wider leading-none text-white">
                  {previewTitle}
                </p>
                <p className="font-mono text-[9px] text-white/90 mt-1">
                  #{previewPrefix}1001
                </p>
              </div>
            </div>
          ) : style.template === 'minimal' ? (
            <div className="px-4 pt-3.5 pb-2.5 border-b-2 border-slate-900 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-extrabold text-xs text-slate-900 truncate">
                  {business.name || 'Your Business'}
                </p>
                {style.showTaxNumber && business.taxNumber && (
                  <p className="text-[9px] text-slate-500 truncate">
                    {business.taxNumber}
                  </p>
                )}
              </div>
              <div className="text-right shrink-0">
                <p
                  className="font-extrabold text-sm tracking-wider leading-none"
                  style={{ color: accent }}
                >
                  {previewTitle}
                </p>
                <p className="font-mono text-[9px] text-slate-600 mt-0.5">
                  #{previewPrefix}1001
                </p>
              </div>
            </div>
          ) : (
            <div className="px-4 pt-3 pb-2.5 space-y-2.5">
              <div
                className="h-1.5 w-full rounded-full"
                style={{
                  background: `linear-gradient(90deg, #0f2342 0%, ${accent} 100%)`,
                }}
              />
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  {business.logoBase64 ? (
                    <img
                      src={business.logoBase64}
                      alt="Logo"
                      className="h-6 w-auto max-w-[65px] object-contain shrink-0"
                    />
                  ) : (
                    <img
                      src="/icons/icon-192.png"
                      alt="Logo"
                      className="h-6 w-6 rounded-md shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="font-extrabold text-xs text-slate-900 truncate">
                      {business.name || 'Your Business'}
                    </p>
                    {style.showTaxNumber && business.taxNumber && (
                      <p className="text-[9px] text-slate-500 truncate">
                        {business.taxNumber}
                      </p>
                    )}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p
                    className="font-extrabold text-sm tracking-wider leading-none"
                    style={{ color: accent }}
                  >
                    {previewTitle}
                  </p>
                  <p className="font-mono text-[9px] text-slate-700 mt-0.5">
                    #{previewPrefix}1001
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Mini Client + Line Item Preview */}
          <div className="px-4 py-3 space-y-2.5">
            <div className="flex justify-between gap-3 rounded-lg bg-slate-50 border border-slate-200/80 px-2.5 py-2">
              <div>
                <p
                  className="text-[8px] font-bold uppercase tracking-wider"
                  style={{ color: accent }}
                >
                  {t.preparedFor}
                </p>
                <p className="font-bold text-slate-900">Sample Client</p>
              </div>
              {style.showServiceAddress && (
                <div className="text-right">
                  <p className="text-[8px] font-bold uppercase tracking-wider text-slate-400">
                    {t.serviceLocation}
                  </p>
                  <p className="text-slate-600">88 Birchview Cres</p>
                </div>
              )}
            </div>

            <div className="rounded-md overflow-hidden border border-slate-200">
              <div
                className={`grid grid-cols-12 px-2.5 py-1.5 text-[8.5px] font-bold uppercase tracking-wider ${
                  style.template === 'minimal'
                    ? 'bg-white text-slate-800 border-b-2 border-slate-900'
                    : 'text-white'
                }`}
                style={
                  style.template === 'minimal'
                    ? undefined
                    : {
                        backgroundColor:
                          style.template === 'bold' ? accent : '#0f2342',
                      }
                }
              >
                <span
                  className={
                    style.showQtyAndUnitPrice ? 'col-span-6' : 'col-span-9'
                  }
                >
                  {t.description}
                </span>
                {style.showQtyAndUnitPrice && (
                  <>
                    <span className="col-span-2 text-right truncate">{t.qtyHrs}</span>
                    <span className="col-span-2 text-right truncate">{t.unitPrice}</span>
                  </>
                )}
                <span
                  className={
                    style.showQtyAndUnitPrice
                      ? 'col-span-2 text-right'
                      : 'col-span-3 text-right'
                  }
                >
                  {t.amount}
                </span>
              </div>
              <div className="grid grid-cols-12 px-2.5 py-1.5 text-[9.5px] bg-white">
                <span
                  className={`font-medium text-slate-800 truncate ${
                    style.showQtyAndUnitPrice ? 'col-span-6' : 'col-span-9'
                  }`}
                >
                  Service &amp; Inspection
                </span>
                {style.showQtyAndUnitPrice && (
                  <>
                    <span className="col-span-2 text-right font-mono text-slate-500">
                      1
                    </span>
                    <span className="col-span-2 text-right font-mono text-slate-500">
                      {formatMoney(185, business.currency)}
                    </span>
                  </>
                )}
                <span
                  className={`text-right font-mono font-bold text-slate-900 ${
                    style.showQtyAndUnitPrice ? 'col-span-2' : 'col-span-3'
                  }`}
                >
                  {formatMoney(185, business.currency)}
                </span>
              </div>
            </div>

            <div className="flex justify-end">
              <div
                className="flex items-center gap-4 border-t-2 pt-1.5 text-[10px] font-extrabold"
                style={{ borderColor: accent }}
              >
                <span className="text-slate-700 uppercase">{t.quotedTotal}</span>
                <span className="font-mono" style={{ color: accent }}>
                  {formatMoney(209.05, business.currency, true)}
                </span>
              </div>
            </div>

            {style.showBlankSignatureLine && (
              <div className="flex items-end justify-between gap-4 pt-2 border-t border-dashed border-slate-200 text-[8.5px] text-slate-400">
                <span className="flex-1 border-b border-slate-300 pb-0.5">
                  {t.blankSignatureLine}
                </span>
                <span className="w-20 border-b border-slate-300 pb-0.5">
                  {t.blankDateLine}
                </span>
              </div>
            )}

            {style.footerMessage.trim() && (
              <p className="text-center text-[9px] font-medium text-slate-500 pt-1 border-t border-slate-100">
                {style.footerMessage}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Default Document & PDF Language Selector (10 Languages incl. Welsh) */}
      <div className="rounded-2xl border border-blue-100 bg-blue-50/40 p-3.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="default-doc-language-select"
            className="label-text mb-0 flex items-center gap-1.5 text-slate-800"
          >
            <Globe className="h-3.5 w-3.5 text-blue-600" />
            Default PDF &amp; Email Language (10 Languages)
          </label>
          <span className="text-[11px] font-semibold text-blue-700">
            Per-doc override supported
          </span>
        </div>
        <select
          id="default-doc-language-select"
          value={activeLang}
          onChange={(e) =>
            onUpdateStyle({ defaultLanguage: e.target.value as DocumentLanguage })
          }
          className="input-field py-2 text-xs sm:text-sm bg-white"
        >
          {DOCUMENT_LANGUAGES.map((lang) => (
            <option key={lang.code} value={lang.code}>
              {lang.nativeName}
              {lang.nativeName !== lang.englishName ? ` (${lang.englishName})` : ''}
            </option>
          ))}
        </select>
        <p className="text-[11px] text-slate-500">
          Automatically translates PDF headings, table labels, totals, Paid Receipts, and default email/reminder text. You can also switch language on any individual quote or invoice.
        </p>
      </div>

      {/* Template Style Selector */}
      <div className="space-y-2">
        <span className="label-text">PDF Layout Template</span>
        <div className="grid grid-cols-3 gap-2">
          {TEMPLATES.map((tpl) => {
            const active = style.template === tpl.id;
            return (
              <button
                key={tpl.id}
                type="button"
                id={`pdf-template-${tpl.id}-btn`}
                onClick={() => onUpdateStyle({ template: tpl.id })}
                className={`rounded-xl border p-2.5 text-left transition-all ${
                  active
                    ? 'border-blue-600 bg-blue-50/80 ring-2 ring-blue-600/20'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <span
                  className={`block text-xs font-bold ${
                    active ? 'text-blue-800' : 'text-slate-900'
                  }`}
                >
                  {tpl.label}
                </span>
                <span className="block text-[10.5px] text-slate-500 mt-0.5 leading-tight">
                  {tpl.desc}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Brand Accent Color Picker */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="label-text mb-0">Document Accent Color</span>
          <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 cursor-pointer">
            <span>Custom:</span>
            <input
              type="color"
              value={accent}
              onChange={(e) => onUpdateStyle({ accentColor: e.target.value })}
              className="h-6 w-8 rounded border border-slate-300 bg-white cursor-pointer p-0.5"
              aria-label="Custom accent color"
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          {ACCENT_COLOR_PRESETS.map((swatch) => {
            const selected = accent.toLowerCase() === swatch.hex.toLowerCase();
            return (
              <button
                key={swatch.hex}
                type="button"
                title={swatch.name}
                onClick={() => onUpdateStyle({ accentColor: swatch.hex })}
                className={`flex h-9 w-9 items-center justify-center rounded-xl transition-transform active:scale-95 ${
                  selected
                    ? 'ring-2 ring-offset-2 ring-slate-900 scale-105'
                    : 'hover:scale-105'
                }`}
                style={{ backgroundColor: swatch.hex }}
              >
                {selected && <Check className="h-4 w-4 text-white" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Document Headings & Numbering Prefixes */}
      <div className="space-y-3 border-t border-slate-200 pt-4">
        <span className="label-text">Custom Headings &amp; Number Prefixes</span>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="doc-quote-title" className="label-text text-[11px]">
              Quote Heading
            </label>
            <input
              id="doc-quote-title"
              type="text"
              value={style.quoteTitle}
              onChange={(e) => onUpdateStyle({ quoteTitle: e.target.value })}
              placeholder="QUOTE"
              className="input-field py-2 text-xs font-semibold uppercase"
            />
          </div>
          <div>
            <label htmlFor="doc-estimate-title" className="label-text text-[11px]">
              Estimate Heading
            </label>
            <input
              id="doc-estimate-title"
              type="text"
              value={style.estimateTitle}
              onChange={(e) => onUpdateStyle({ estimateTitle: e.target.value })}
              placeholder="ESTIMATE"
              className="input-field py-2 text-xs font-semibold uppercase"
            />
          </div>
          <div className="col-span-2 sm:col-span-1">
            <label htmlFor="doc-invoice-title" className="label-text text-[11px]">
              Invoice Heading
            </label>
            <input
              id="doc-invoice-title"
              type="text"
              value={style.invoiceTitle}
              onChange={(e) => onUpdateStyle({ invoiceTitle: e.target.value })}
              placeholder="INVOICE"
              className="input-field py-2 text-xs font-semibold uppercase"
            />
          </div>

          <div>
            <label htmlFor="doc-quote-prefix" className="label-text text-[11px]">
              Quote Prefix
            </label>
            <input
              id="doc-quote-prefix"
              type="text"
              value={style.quotePrefix}
              onChange={(e) => onUpdateStyle({ quotePrefix: e.target.value })}
              placeholder="QT-"
              className="input-field py-2 text-xs font-mono"
            />
          </div>
          <div>
            <label htmlFor="doc-estimate-prefix" className="label-text text-[11px]">
              Estimate Prefix
            </label>
            <input
              id="doc-estimate-prefix"
              type="text"
              value={style.estimatePrefix}
              onChange={(e) => onUpdateStyle({ estimatePrefix: e.target.value })}
              placeholder="EST-"
              className="input-field py-2 text-xs font-mono"
            />
          </div>
          <div className="col-span-2 sm:col-span-1">
            <label htmlFor="doc-invoice-prefix" className="label-text text-[11px]">
              Invoice Prefix
            </label>
            <input
              id="doc-invoice-prefix"
              type="text"
              value={style.invoicePrefix}
              onChange={(e) => onUpdateStyle({ invoicePrefix: e.target.value })}
              placeholder="INV-"
              className="input-field py-2 text-xs font-mono"
            />
          </div>
        </div>
      </div>

      {/* PDF Display Options */}
      <div className="space-y-2 border-t border-slate-200 pt-4">
        <span className="label-text">PDF Layout &amp; Column Options</span>

        <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 cursor-pointer">
          <div>
            <span className="text-xs sm:text-sm font-semibold text-slate-900 block">
              Show Qty / Hrs &amp; Unit Price Columns
            </span>
            <span className="text-[11px] text-slate-500 block">
              Turn off for flat-rate quotes showing only Description &amp; Amount
            </span>
          </div>
          <input
            type="checkbox"
            checked={style.showQtyAndUnitPrice}
            onChange={(e) =>
              onUpdateStyle({ showQtyAndUnitPrice: e.target.checked })
            }
            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 shrink-0"
          />
        </label>

        <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 cursor-pointer">
          <div>
            <span className="text-xs sm:text-sm font-semibold text-slate-900 block">
              Show Job / Service Location Box
            </span>
            <span className="text-[11px] text-slate-500 block">
              Turn off for remote or consulting work without a job-site address
            </span>
          </div>
          <input
            type="checkbox"
            checked={style.showServiceAddress}
            onChange={(e) =>
              onUpdateStyle({ showServiceAddress: e.target.checked })
            }
            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 shrink-0"
          />
        </label>

        <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 cursor-pointer">
          <div>
            <span className="text-xs sm:text-sm font-semibold text-slate-900 block">
              Show Tax Registration # on PDFs
            </span>
            <span className="text-[11px] text-slate-500 block">
              Displays your HST / GST / VAT registration number under your address
            </span>
          </div>
          <input
            type="checkbox"
            checked={style.showTaxNumber}
            onChange={(e) => onUpdateStyle({ showTaxNumber: e.target.checked })}
            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 shrink-0"
          />
        </label>

        <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 cursor-pointer">
          <div>
            <span className="text-xs sm:text-sm font-semibold text-slate-900 block">
              Include Blank Printable Signature Line on Quotes
            </span>
            <span className="text-[11px] text-slate-500 block">
              Adds a pen-signature &amp; date line on unsigned Quotes &amp; Estimates
            </span>
          </div>
          <input
            type="checkbox"
            checked={style.showBlankSignatureLine}
            onChange={(e) =>
              onUpdateStyle({ showBlankSignatureLine: e.target.checked })
            }
            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 shrink-0"
          />
        </label>
      </div>

      {/* Custom PDF Footer Tagline */}
      <div className="border-t border-slate-200 pt-4">
        <label htmlFor="doc-footer-message" className="label-text">
          Custom PDF Footer / Thank-You Message
        </label>
        <input
          id="doc-footer-message"
          type="text"
          value={style.footerMessage}
          onChange={(e) => onUpdateStyle({ footerMessage: e.target.value })}
          placeholder="e.g. Licensed & Insured • Thank you for your business!"
          className="input-field text-xs"
        />
      </div>
    </section>
  );
}
