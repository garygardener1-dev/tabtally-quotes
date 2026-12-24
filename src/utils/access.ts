import type { AppData, ProSubscriptionSync } from '../types';
import { TRIAL_DURATION_DAYS } from '../data/sampleData';

export interface AccessState {
  /** True when user has an active paid subscription (Google Play, Drive-synced Play sub, or Pro key). */
  isSubscribed: boolean;
  /** True when user is not yet subscribed but is within their 30-day full free trial. */
  isTrialActive: boolean;
  /** True when user can create unlimited quotes/estimates/invoices & use all features. */
  hasFullAccess: boolean;
  /** Remaining whole days in the 30-day trial (0 once expired). */
  trialDaysRemaining: number;
  /** ISO timestamp when the 30-day trial ends. */
  trialEndsAt: string;
  /** Active subscription source, if any. */
  subscriptionSource: 'google_play' | 'manual_key' | null;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function isSubscriptionActive(sub?: ProSubscriptionSync | null): boolean {
  if (!sub || !sub.active) return false;
  if (!sub.validUntil) return true;
  const untilMs = Date.parse(sub.validUntil);
  return Number.isFinite(untilMs) && untilMs > Date.now();
}

export function getAccessState(data: AppData): AccessState {
  const manualPro = Boolean(data.isPro);
  const syncedSubActive = isSubscriptionActive(data.proSubscription);
  const isSubscribed = manualPro || syncedSubActive;

  const parsedStart = data.trialStartedAt ? Date.parse(data.trialStartedAt) : NaN;
  const startMs = Number.isFinite(parsedStart) ? parsedStart : Date.now();
  const endMs = startMs + TRIAL_DURATION_DAYS * MS_PER_DAY;
  const remainingMs = Math.max(0, endMs - Date.now());
  const trialDaysRemaining = Math.min(
    TRIAL_DURATION_DAYS,
    Math.ceil(remainingMs / MS_PER_DAY)
  );
  const isTrialActive = !isSubscribed && trialDaysRemaining > 0;

  return {
    isSubscribed,
    isTrialActive,
    hasFullAccess: isSubscribed || isTrialActive,
    trialDaysRemaining,
    trialEndsAt: new Date(endMs).toISOString(),
    subscriptionSource: syncedSubActive
      ? data.proSubscription?.source || 'google_play'
      : manualPro
      ? 'manual_key'
      : null,
  };
}
