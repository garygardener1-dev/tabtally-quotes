import { Crown, Sparkles } from 'lucide-react';
import type { InvoiceStatus, QuoteDocType, QuoteStatus } from '../types';

const QUOTE_STYLES: Record<QuoteStatus, string> = {
  Draft: 'bg-slate-100 text-slate-700 border-slate-200',
  Sent: 'bg-sky-50 text-sky-700 border-sky-200',
  Approved: 'bg-blue-50 text-blue-700 border-blue-200',
  Converted: 'bg-emerald-50 text-emerald-800 border-emerald-200',
};

const INVOICE_STYLES: Record<InvoiceStatus, string> = {
  Unpaid: 'bg-amber-50 text-amber-800 border-amber-200',
  Paid: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Overdue: 'bg-rose-50 text-rose-700 border-rose-200',
};

export function DocTypeBadge({ docType }: { docType: QuoteDocType }) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
        docType === 'Estimate'
          ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
          : 'bg-blue-50 text-blue-700 border-blue-200'
      }`}
    >
      {docType}
    </span>
  );
}

export function QuoteStatusBadge({ status }: { status: QuoteStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${QUOTE_STYLES[status]}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          status === 'Converted'
            ? 'bg-emerald-500'
            : status === 'Approved'
            ? 'bg-blue-500'
            : status === 'Sent'
            ? 'bg-sky-500'
            : 'bg-slate-400'
        }`}
      />
      {status}
    </span>
  );
}

export function InvoiceStatusBadge({ status }: { status: InvoiceStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${INVOICE_STYLES[status]}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          status === 'Paid'
            ? 'bg-emerald-500'
            : status === 'Overdue'
            ? 'bg-rose-500'
            : 'bg-amber-500'
        }`}
      />
      {status}
    </span>
  );
}

export function ProBadge({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 border border-amber-300/80 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-amber-900">
      <Crown className="h-3 w-3 text-amber-600" />
      {compact ? 'PRO' : 'Pro'}
    </span>
  );
}

export function SampleBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 border border-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
      <Sparkles className="h-3 w-3 text-blue-600" />
      Sample
    </span>
  );
}
