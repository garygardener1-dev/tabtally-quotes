import { AlertTriangle, Calculator, CheckCircle2 } from 'lucide-react';
import type { CurrencyCode } from '../types';
import { calculateTotals, formatMoney } from '../utils/calculations';

interface TaxModeExplainerProps {
  currency: CurrencyCode;
  taxLabel: string;
  taxRate: number;
  taxInclusive: boolean;
  onChange: (taxInclusive: boolean) => void;
  compact?: boolean;
}

export function TaxModeExplainer({
  currency,
  taxLabel,
  taxRate,
  taxInclusive,
  onChange,
  compact = false,
}: TaxModeExplainerProps) {
  const safeLabel = (taxLabel || 'Tax').trim() || 'Tax';
  const safeRate = Number.isFinite(taxRate) ? Math.max(0, taxRate) : 0;

  const sampleItems = [
    {
      id: 'sample_preview',
      description: 'Sample item',
      quantity: 1,
      unitPrice: 100,
      taxable: true,
    },
  ];

  const preview = calculateTotals(sampleItems, safeRate, { taxInclusive });
  const isNorthAmericaCurrency = currency === 'USD' || currency === 'CAD';
  const showNorthAmericaWarning =
    taxInclusive && safeRate > 0 && isNorthAmericaCurrency;

  return (
    <div className={compact ? 'space-y-2.5' : 'space-y-3'}>
      {/* 2-Option Clear Segmented Choice */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onChange(false)}
          className={`text-left rounded-xl border p-3 transition-all ${
            !taxInclusive
              ? 'border-blue-600 bg-blue-50/80 ring-2 ring-blue-600/15'
              : 'border-slate-200 bg-white hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className={`text-xs font-extrabold ${
                !taxInclusive ? 'text-blue-900' : 'text-slate-800'
              }`}
            >
              Add Tax on Top
            </span>
            {!taxInclusive && (
              <CheckCircle2 className="h-4 w-4 text-blue-600 shrink-0" />
            )}
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
            Standard in <strong>US &amp; Canada</strong> (and B2B quotes)
          </p>
        </button>

        <button
          type="button"
          onClick={() => onChange(true)}
          className={`text-left rounded-xl border p-3 transition-all ${
            taxInclusive
              ? 'border-indigo-600 bg-indigo-50/80 ring-2 ring-indigo-600/15'
              : 'border-slate-200 bg-white hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className={`text-xs font-extrabold ${
                taxInclusive ? 'text-indigo-950' : 'text-slate-800'
              }`}
            >
              Prices Include Tax
            </span>
            {taxInclusive && (
              <CheckCircle2 className="h-4 w-4 text-indigo-600 shrink-0" />
            )}
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
            Common in <strong>UK, EU, Australia &amp; NZ</strong>
          </p>
        </button>
      </div>

      {/* Live Dollar/Pound Example Box */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/90 px-3.5 py-2.5 text-xs text-slate-700">
        <div className="flex items-start gap-2">
          <Calculator className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <span className="font-bold text-slate-900">Live Example: </span>
            {safeRate <= 0 ? (
              <span>
                A{' '}
                <strong className="font-mono">
                  {formatMoney(100, currency)}
                </strong>{' '}
                item has <strong>0% tax</strong> &rarr; customer pays{' '}
                <strong className="font-mono text-blue-700">
                  {formatMoney(100, currency)}
                </strong>
                .
              </span>
            ) : taxInclusive ? (
              <span>
                A{' '}
                <strong className="font-mono">
                  {formatMoney(100, currency)}
                </strong>{' '}
                item already includes{' '}
                <strong className="font-mono">
                  {formatMoney(preview.taxAmount, currency)}
                </strong>{' '}
                {safeLabel} ({safeRate}%) &rarr; customer pays{' '}
                <strong className="font-mono text-indigo-700">
                  {formatMoney(preview.total, currency)}
                </strong>
                .
              </span>
            ) : (
              <span>
                A{' '}
                <strong className="font-mono">
                  {formatMoney(100, currency)}
                </strong>{' '}
                item + {safeRate}% {safeLabel} (
                <strong className="font-mono">
                  {formatMoney(preview.taxAmount, currency)}
                </strong>
                ) &rarr; customer pays{' '}
                <strong className="font-mono text-blue-700">
                  {formatMoney(preview.total, currency)}
                </strong>
                .
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Smart US/Canada Mismatch Warning */}
      {showNorthAmericaWarning && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-[11.5px] text-amber-950 flex items-start gap-2 leading-relaxed">
          <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <strong>Heads up ({currency}):</strong> Most US &amp; Canadian
            businesses <strong>add tax on top</strong> rather than baking it
            into item prices. Keep this enabled only if your unit prices already
            include {safeLabel}, so you don&rsquo;t accidentally undercharge.
          </div>
        </div>
      )}
    </div>
  );
}
