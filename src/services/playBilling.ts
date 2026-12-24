import { registerPlugin } from '@capacitor/core';
import { PLAY_SUBSCRIPTION_ID } from '../data/sampleData';
import { isNativeAndroid } from './nativeShare';

export interface PlaySubscriptionStatusResult {
  available: boolean;
  isSubscribed: boolean;
  autoRenewing?: boolean;
  purchaseTime?: number;
  productId?: string;
  formattedPrice?: string;
  productConfigured?: boolean;
  error?: string;
}

export interface PlayPurchaseResult {
  purchased: boolean;
  cancelled?: boolean;
  pending?: boolean;
  alreadyOwned?: boolean;
  autoRenewing?: boolean;
  purchaseTime?: number;
  productId?: string;
}

interface GooglePlayBillingPluginInterface {
  querySubscriptionStatus(options?: {
    productId?: string;
  }): Promise<PlaySubscriptionStatusResult>;
  purchaseSubscription(options?: {
    productId?: string;
  }): Promise<PlayPurchaseResult>;
  openManageSubscriptions(options?: { productId?: string }): Promise<void>;
}

const GooglePlayBilling = registerPlugin<GooglePlayBillingPluginInterface>(
  'GooglePlayBilling'
);

export async function queryGooglePlaySubscription(): Promise<PlaySubscriptionStatusResult> {
  if (!isNativeAndroid()) {
    return { available: false, isSubscribed: false };
  }
  try {
    return await GooglePlayBilling.querySubscriptionStatus({
      productId: PLAY_SUBSCRIPTION_ID,
    });
  } catch (err) {
    return {
      available: false,
      isSubscribed: false,
      error: err instanceof Error ? err.message : 'Google Play Billing unavailable',
    };
  }
}

export async function purchaseGooglePlaySubscription(): Promise<PlayPurchaseResult> {
  if (!isNativeAndroid()) {
    throw new Error(
      'Google Play subscriptions are purchased inside the TabTally Android app.'
    );
  }
  return GooglePlayBilling.purchaseSubscription({
    productId: PLAY_SUBSCRIPTION_ID,
  });
}

export async function openGooglePlaySubscriptions(): Promise<void> {
  if (isNativeAndroid()) {
    await GooglePlayBilling.openManageSubscriptions({
      productId: PLAY_SUBSCRIPTION_ID,
    });
    return;
  }
  window.open(
    `https://play.google.com/store/account/subscriptions?sku=${encodeURIComponent(
      PLAY_SUBSCRIPTION_ID
    )}&package=com.tabtallystudio.quotes`,
    '_blank',
    'noopener,noreferrer'
  );
}
