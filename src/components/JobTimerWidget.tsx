import { useEffect, useState } from 'react';
import {
  Clock,
  Pause,
  Play,
  PlusCircle,
  RotateCcw,
} from 'lucide-react';
import type { CurrencyCode } from '../types';
import { formatMoney } from '../utils/calculations';
import {
  DEFAULT_JOB_TIMER,
  formatTimerClock,
  getElapsedSeconds,
  loadJobTimer,
  saveJobTimer,
  secondsToBillableHours,
  type JobTimerState,
} from '../utils/jobTimer';

interface JobTimerWidgetProps {
  currency: CurrencyCode;
  onAddTrackedLineItem: (item: {
    description: string;
    quantity: number;
    unitPrice: number;
  }) => void;
}

export function JobTimerWidget({
  currency,
  onAddTrackedLineItem,
}: JobTimerWidgetProps) {
  const [timer, setTimer] = useState<JobTimerState>(() => loadJobTimer());
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [expanded, setExpanded] = useState(() => {
    const initial = loadJobTimer();
    return initial.isRunning || initial.accumulatedSec > 0;
  });

  useEffect(() => {
    saveJobTimer(timer);
  }, [timer]);

  useEffect(() => {
    if (!timer.isRunning) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [timer.isRunning]);

  const elapsedSec = getElapsedSeconds(timer, nowMs);
  const billableHours = secondsToBillableHours(elapsedSec, timer.roundQuarterHour);
  const estimatedAmount = Math.round(billableHours * timer.hourlyRate * 100) / 100;

  const handleToggleRun = () => {
    const now = Date.now();
    setNowMs(now);
    setExpanded(true);
    setTimer((prev) => {
      if (prev.isRunning) {
        const delta = prev.startedAtMs
          ? Math.max(0, Math.floor((now - prev.startedAtMs) / 1000))
          : 0;
        return {
          ...prev,
          isRunning: false,
          startedAtMs: null,
          accumulatedSec: prev.accumulatedSec + delta,
        };
      }
      return {
        ...prev,
        isRunning: true,
        startedAtMs: now,
      };
    });
  };

  const handleReset = () => {
    setNowMs(Date.now());
    setTimer((prev) => ({
      ...DEFAULT_JOB_TIMER,
      label: prev.label,
      hourlyRate: prev.hourlyRate,
      roundQuarterHour: prev.roundQuarterHour,
    }));
  };

  const handleAddToDocument = () => {
    if (elapsedSec <= 0) return;
    const hours = secondsToBillableHours(elapsedSec, timer.roundQuarterHour);
    const clockLabel = formatTimerClock(elapsedSec);
    const baseLabel = timer.label.trim() || 'On-Site Labor';
    onAddTrackedLineItem({
      description: `${baseLabel} (${clockLabel} tracked)`,
      quantity: hours,
      unitPrice: timer.hourlyRate,
    });
    handleReset();
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5 sm:p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-2 text-left"
        >
          <span
            className={`flex h-7 w-7 items-center justify-center rounded-lg ${
              timer.isRunning
                ? 'bg-emerald-600 text-white animate-pulse'
                : 'bg-blue-100 text-blue-700'
            }`}
          >
            <Clock className="h-4 w-4" />
          </span>
          <div>
            <span className="text-xs font-bold text-slate-900 block leading-tight">
              Job Timer {timer.isRunning ? '• Running' : ''}
            </span>
            <span className="text-[11px] text-slate-500">
              {elapsedSec > 0
                ? `${formatTimerClock(elapsedSec)} (${billableHours} hr • ${formatMoney(
                    estimatedAmount,
                    currency
                  )})`
                : 'Track on-site hours & add as a line item in 1 tap'}
            </span>
          </div>
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            id="job-timer-toggle-btn"
            onClick={handleToggleRun}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors ${
              timer.isRunning
                ? 'bg-amber-100 text-amber-900 border border-amber-300 hover:bg-amber-200'
                : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            {timer.isRunning ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                Pause
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                {elapsedSec > 0 ? 'Resume' : 'Start Timer'}
              </>
            )}
          </button>

          {!expanded && elapsedSec > 0 && (
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="btn-secondary px-2.5 py-1.5 text-xs"
            >
              Details
            </button>
          )}
        </div>
      </div>

      {expanded && (
        <div className="border-t border-slate-200 pt-3 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white border border-slate-200 px-4 py-2.5">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Elapsed Time (keeps ticking if app closes)
              </p>
              <p className="font-mono text-2xl font-extrabold text-slate-900 tracking-tight">
                {formatTimerClock(elapsedSec)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Billable ({timer.roundQuarterHour ? '15-min inc.' : 'exact'})
              </p>
              <p className="font-mono text-base font-extrabold text-blue-700">
                {billableHours} hr &bull; {formatMoney(estimatedAmount, currency)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="sm:col-span-2">
              <label htmlFor="job-timer-label" className="label-text text-[11px]">
                Line Item Description
              </label>
              <input
                id="job-timer-label"
                type="text"
                value={timer.label}
                onChange={(e) =>
                  setTimer((prev) => ({ ...prev, label: e.target.value }))
                }
                placeholder="e.g., On-Site Labor"
                className="input-field py-2 text-xs bg-white"
              />
            </div>

            <div>
              <label htmlFor="job-timer-rate" className="label-text text-[11px]">
                Hourly Rate ({currency})
              </label>
              <input
                id="job-timer-rate"
                type="number"
                min="0"
                step="0.5"
                value={timer.hourlyRate === 0 ? '' : timer.hourlyRate}
                onChange={(e) =>
                  setTimer((prev) => ({
                    ...prev,
                    hourlyRate: Math.max(0, Number(e.target.value) || 0),
                  }))
                }
                placeholder="75"
                className="input-field py-2 text-xs font-mono bg-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={timer.roundQuarterHour}
                onChange={(e) =>
                  setTimer((prev) => ({
                    ...prev,
                    roundQuarterHour: e.target.checked,
                  }))
                }
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              Round up to nearest 15 mins (0.25 hr)
            </label>

            <div className="flex items-center gap-2">
              {elapsedSec > 0 && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="btn-secondary px-2.5 py-1.5 text-xs"
                  title="Reset timer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              )}

              <button
                type="button"
                id="job-timer-add-line-btn"
                onClick={handleAddToDocument}
                disabled={elapsedSec <= 0}
                className="btn-primary px-3 py-1.5 text-xs disabled:opacity-50"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                Add {billableHours > 0 ? `${billableHours} hr` : 'Hours'} to Line Items
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
