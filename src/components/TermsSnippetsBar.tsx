import { useState } from 'react';
import { Check, FileText, Plus, Settings, X } from 'lucide-react';
import type { SavedTermSnippet } from '../types';
import { DEFAULT_TERMS_SNIPPETS } from '../data/sampleData';
import { generateId } from '../utils/calculations';

interface TermsSnippetsBarProps {
  notes: string;
  savedTerms?: SavedTermSnippet[];
  onChangeNotes: (nextNotes: string) => void;
  onAddSnippet?: (snippet: SavedTermSnippet) => void;
  onManageTerms?: () => void;
}

function isSnippetIncluded(notes: string, text: string): boolean {
  const clean = text.trim();
  if (!clean) return false;
  return notes.includes(clean);
}

function toggleSnippetInNotes(notes: string, text: string): string {
  const clean = text.trim();
  if (!clean) return notes;

  if (notes.includes(clean)) {
    const removed = notes
      .split('\n')
      .map((line) => line.replace(clean, '').trim())
      .filter((line) => line.length > 0)
      .join('\n');
    return removed;
  }

  const trimmed = notes.trim();
  return trimmed ? `${trimmed}\n${clean}` : clean;
}

export function TermsSnippetsBar({
  notes,
  savedTerms,
  onChangeNotes,
  onAddSnippet,
  onManageTerms,
}: TermsSnippetsBarProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftText, setDraftText] = useState('');

  const snippets =
    Array.isArray(savedTerms) && savedTerms.length > 0
      ? savedTerms
      : DEFAULT_TERMS_SNIPPETS;

  const handleSaveNewSnippet = () => {
    const text = draftText.trim();
    if (!text) return;
    const title =
      draftTitle.trim() ||
      (text.length > 22 ? `${text.slice(0, 20).trim()}…` : text);
    const snippet: SavedTermSnippet = {
      id: generateId('term'),
      title,
      text,
    };
    onAddSnippet?.(snippet);
    onChangeNotes(toggleSnippetInNotes(notes, text));
    setDraftTitle('');
    setDraftText('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
          <FileText className="h-3.5 w-3.5 text-blue-600" />
          Quick Terms &amp; Conditions (tap to toggle)
        </span>

        <div className="flex items-center gap-2.5">
          {onAddSnippet && (
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:underline"
            >
              {showAddForm ? (
                <>
                  <X className="h-3 w-3" />
                  Cancel
                </>
              ) : (
                <>
                  <Plus className="h-3 w-3" />
                  Save New Clause
                </>
              )}
            </button>
          )}
          {onManageTerms && (
            <button
              type="button"
              onClick={onManageTerms}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-blue-700 hover:underline"
            >
              <Settings className="h-3 w-3" />
              Manage
            </button>
          )}
        </div>
      </div>

      {/* Clickable Clause Chips */}
      <div className="flex flex-wrap gap-1.5">
        {snippets.map((snippet) => {
          const active = isSnippetIncluded(notes, snippet.text);
          return (
            <button
              key={snippet.id}
              type="button"
              title={snippet.text}
              onClick={() =>
                onChangeNotes(toggleSnippetInNotes(notes, snippet.text))
              }
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-all active:scale-[0.98] ${
                active
                  ? 'border-blue-600 bg-blue-600 text-white shadow-sm'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-300 hover:bg-blue-50/70'
              }`}
            >
              {active ? (
                <Check className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <Plus className="h-3.5 w-3.5 shrink-0 text-blue-600" />
              )}
              <span>{snippet.title}</span>
            </button>
          );
        })}
      </div>

      {/* Inline Quick-Add Clause Form */}
      {showAddForm && onAddSnippet && (
        <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-3 space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              placeholder="Short label (e.g. Late Fee)"
              className="input-field py-2 text-xs"
            />
            <input
              type="text"
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              placeholder="Full clause text (e.g. A 2% monthly fee applies after 30 days.)"
              className="input-field py-2 text-xs sm:col-span-2"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleSaveNewSnippet}
              disabled={!draftText.trim()}
              className="btn-primary py-1.5 px-3 text-xs disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Save &amp; Insert Clause
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
