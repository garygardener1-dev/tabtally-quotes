export interface JobTimerState {
  isRunning: boolean;
  startedAtMs: number | null;
  accumulatedSec: number;
  label: string;
  hourlyRate: number;
  roundQuarterHour: boolean;
}

const JOB_TIMER_KEY = 'tabtally_job_timer_v1';

export const DEFAULT_JOB_TIMER: JobTimerState = {
  isRunning: false,
  startedAtMs: null,
  accumulatedSec: 0,
  label: 'On-Site Labor',
  hourlyRate: 75,
  roundQuarterHour: true,
};

export function loadJobTimer(): JobTimerState {
  try {
    const raw = localStorage.getItem(JOB_TIMER_KEY);
    if (!raw) return { ...DEFAULT_JOB_TIMER };
    const parsed = JSON.parse(raw) as Partial<JobTimerState>;
    return {
      isRunning: Boolean(parsed.isRunning && typeof parsed.startedAtMs === 'number'),
      startedAtMs: typeof parsed.startedAtMs === 'number' ? parsed.startedAtMs : null,
      accumulatedSec:
        typeof parsed.accumulatedSec === 'number' && parsed.accumulatedSec >= 0
          ? parsed.accumulatedSec
          : 0,
      label: typeof parsed.label === 'string' && parsed.label.trim() ? parsed.label : 'On-Site Labor',
      hourlyRate:
        typeof parsed.hourlyRate === 'number' && parsed.hourlyRate >= 0
          ? parsed.hourlyRate
          : 75,
      roundQuarterHour: parsed.roundQuarterHour !== false,
    };
  } catch {
    return { ...DEFAULT_JOB_TIMER };
  }
}

export function saveJobTimer(state: JobTimerState): void {
  try {
    localStorage.setItem(JOB_TIMER_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}

export function getElapsedSeconds(state: JobTimerState, nowMs = Date.now()): number {
  const runningDelta =
    state.isRunning && state.startedAtMs
      ? Math.max(0, Math.floor((nowMs - state.startedAtMs) / 1000))
      : 0;
  return state.accumulatedSec + runningDelta;
}

export function formatTimerClock(totalSeconds: number): string {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function secondsToBillableHours(
  totalSeconds: number,
  roundQuarterHour: boolean
): number {
  if (totalSeconds <= 0) return 0;
  const rawHours = totalSeconds / 3600;
  if (roundQuarterHour) {
    // Round up to nearest 15-minute (0.25 hr) increment, minimum 0.25 hr
    return Math.max(0.25, Math.ceil(rawHours * 4) / 4);
  }
  return Math.max(0.05, Math.round(rawHours * 100) / 100);
}
