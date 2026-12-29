import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ExternalLink, WifiOff } from 'lucide-react';
import type {
  AppData,
  BusinessProfile,
  Client,
  CloudStatus,
  CustomerSignature,
  GoogleDriveSettings,
  Invoice,
  LineItem,
  NavTab,
  Quote,
  QuoteDocType,
  QuoteStatus,
  SavedTermSnippet,
  ServicePreset,
  ToastItem,
} from './types';
import {
  createInitialAppData,
  createSampleClients,
  createSampleInvoices,
  createSampleQuotes,
  DEFAULT_DOCUMENT_STYLE,
  DEFAULT_TERMS_SNIPPETS,
  MONTHLY_PRICE_USD,
  PLAY_SUBSCRIPTION_ID,
} from './data/sampleData';
import {
  buildBackupPayload,
  countUserDocuments,
  downloadBackupFile,
  getBackupSizeKb,
  loadAppData,
  saveAppData,
  validateBackupPayload,
} from './services/storage';
import {
  clearSavedDriveSession,
  downloadDriveBackup,
  fetchDriveUserEmail,
  getEffectiveGoogleClientId,
  loadSavedDriveSession,
  requestGoogleDriveToken,
  revokeGoogleDriveToken,
  saveDriveSession,
  smartSyncWithDrive,
  type DriveSession,
} from './services/googleDrive';
import { isNativeAndroid } from './services/nativeShare';
import {
  openGooglePlaySubscriptions,
  purchaseGooglePlaySubscription,
  queryGooglePlaySubscription,
} from './services/playBilling';
import { getAccessState } from './utils/access';
import { mergeBackups, type MergeStats } from './utils/syncMerge';
import {
  generateAndDownloadPdf,
  generateAndShareImage,
} from './services/pdfGenerator';
import { exportInvoicesCsv } from './services/csvExport';
import type { EmailDraftMode, EmailSendResult } from './services/emailService';
import {
  addDaysISO,
  addRecurrenceInterval,
  daysBetweenISO,
  generateId,
  todayISO,
} from './utils/calculations';
import { Header } from './components/Header';
import { MobileBottomNav } from './components/MobileBottomNav';
import { QuotesListView } from './components/QuotesListView';
import { QuoteBuilder } from './components/QuoteBuilder';
import { QuoteDetail } from './components/QuoteDetail';
import { InvoicesListView } from './components/InvoicesListView';
import { InvoiceDetail } from './components/InvoiceDetail';
import { ClientsView } from './components/ClientsView';
import {
  SettingsView,
  type SettingsSectionTab,
} from './components/SettingsView';
import { UpgradeModal } from './components/UpgradeModal';
import { InstallModal } from './components/InstallModal';
import { SendEmailModal } from './components/SendEmailModal';
import { ShareMessageModal } from './components/ShareMessageModal';
import { DisclaimerModal } from './components/DisclaimerModal';
import { PrivacyPolicyModal } from './components/PrivacyPolicyModal';
import { UserGuideModal } from './components/UserGuideModal';
import {
  QuickSetupModal,
  type QuickSetupResult,
} from './components/QuickSetupModal';
import { ToastContainer } from './components/ToastContainer';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

type ScreenView =
  | { type: 'list' }
  | {
      type: 'quote-builder';
      quote: Quote | null;
      initialDocType?: QuoteDocType;
      initialClient?: Client | null;
    }
  | {
      type: 'invoice-builder';
      invoice: Invoice | null;
      initialClient?: Client | null;
    }
  | { type: 'quote-detail'; quoteId: string }
  | { type: 'invoice-detail'; invoiceId: string };

export default function App() {
  const [data, setData] = useState<AppData>(() => loadAppData());
  const [activeTab, setActiveTab] = useState<NavTab>('quotes');
  const [settingsSection, setSettingsSection] =
    useState<SettingsSectionTab>('business');
  const [screen, setScreen] = useState<ScreenView>({ type: 'list' });

  // Modals
  const [upgradeModal, setUpgradeModal] = useState<{
    open: boolean;
    reason?: string;
  }>({ open: false });
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [userGuideOpen, setUserGuideOpen] = useState(false);
  const [quickSetupOpen, setQuickSetupOpen] = useState<boolean>(
    () => data.setupCompleted === false
  );
  const [disclaimerModalOpen, setDisclaimerModalOpen] = useState(false);
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);
  const [emailModal, setEmailModal] = useState<{
    open: boolean;
    kind: 'quote' | 'invoice';
    doc: Quote | Invoice | null;
    mode?: EmailDraftMode;
    asReceipt?: boolean;
  }>({ open: false, kind: 'quote', doc: null, mode: 'default', asReceipt: false });
  const [shareModal, setShareModal] = useState<{
    open: boolean;
    kind: 'quote' | 'invoice';
    doc: Quote | Invoice | null;
  }>({ open: false, kind: 'quote', doc: null });

  // PWA Install State
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);

  // Network & Cloud Sync State
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [driveSession, setDriveSessionState] = useState<DriveSession | null>(() =>
    loadSavedDriveSession()
  );
  const [cloudStatus, setCloudStatus] = useState<CloudStatus>(() => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return 'offline';
    if (loadSavedDriveSession()) return 'connected';
    if (isNativeAndroid() && data.googleDrive.isLinked) return 'connected';
    if (data.googleDrive.isLinked) return 'needs_refresh';
    return 'disconnected';
  });
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [playPriceLabel, setPlayPriceLabel] = useState<string | null>(null);

  // Toasts
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dataRef = useRef(data);
  dataRef.current = data;

  const driveSessionRef = useRef<DriveSession | null>(driveSession);
  driveSessionRef.current = driveSession;

  const autoSyncTimerRef = useRef<number | null>(null);
  const syncInFlightRef = useRef(false);
  const pendingResyncRef = useRef(false);
  const lastForegroundSyncRef = useRef(0);

  const setDriveSession = useCallback((session: DriveSession | null) => {
    driveSessionRef.current = session;
    setDriveSessionState(session);
    saveDriveSession(session);
  }, []);

  const makeDeletionTimestamp = (updatedAt?: string, createdAt?: string): string => {
    const itemMs = Math.max(
      Date.parse(updatedAt || '') || 0,
      Date.parse(createdAt || '') || 0
    );
    return new Date(Math.max(Date.now(), itemMs) + 1000).toISOString();
  };

  const notify = useCallback(
    (type: ToastItem['type'], title: string, message?: string) => {
      const id = generateId('toast');
      setToasts((prev) => [...prev.slice(-3), { id, type, title, message }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Persist to localStorage on every state change
  useEffect(() => {
    saveAppData(data);
  }, [data]);

  // Handle ?pro=true URL unlock parameter on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('pro')?.toLowerCase() === 'true') {
      setData((prev) => {
        if (prev.isPro) return prev;
        return { ...prev, isPro: true };
      });
      notify(
        'success',
        'TabTally Pro Unlocked!',
        'Unlimited documents, custom logo upload, Google Drive sync, and clean PDFs are now active.'
      );
      params.delete('pro');
      const nextSearch = params.toString();
      const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
      window.history.replaceState({}, '', nextUrl);
    }
  }, [notify]);

  // Helper to safely merge a Drive payload with the latest local state (never drops mid-flight edits/deletes)
  const applyMergedDrivePayload = useCallback(
    (
      merged: ReturnType<typeof buildBackupPayload>,
      modifiedTime: string,
      sizeKb: number,
      markLinked = false,
      accountEmail?: string | null
    ) => {
      setData((prev) => {
        const reconciled = mergeBackups(buildBackupPayload(prev), merged).merged;
        return {
          ...prev,
          trialStartedAt: reconciled.trialStartedAt || prev.trialStartedAt,
          proSubscription: reconciled.proSubscription ?? prev.proSubscription,
          business: reconciled.business,
          businessUpdatedAt: reconciled.businessUpdatedAt ?? prev.businessUpdatedAt,
          serviceCatalog: reconciled.serviceCatalog ?? prev.serviceCatalog,
          clients: reconciled.clients,
          quotes: reconciled.quotes,
          invoices: reconciled.invoices,
          deletedIds: reconciled.deletedIds ?? prev.deletedIds,
          nextQuoteSeq: reconciled.nextQuoteSeq,
          nextEstimateSeq: reconciled.nextEstimateSeq ?? prev.nextEstimateSeq,
          nextInvoiceSeq: reconciled.nextInvoiceSeq,
          googleDrive: {
            ...prev.googleDrive,
            ...(markLinked ? { isLinked: true } : {}),
            ...(accountEmail ? { accountEmail } : {}),
            lastBackedUpAt: modifiedTime,
            lastBackupSizeKb: sizeKb,
          },
        };
      });
    },
    []
  );

  const ensureValidDriveToken = useCallback(
    async (options?: {
      allowInteractive?: boolean;
      forceRefresh?: boolean;
      promptMode?: '' | 'consent' | 'select_account';
      staleToken?: string | null;
    }): Promise<string> => {
      const current = driveSessionRef.current;
      if (!options?.forceRefresh && current && current.expiresAt > Date.now()) {
        return current.accessToken;
      }

      const clientId = getEffectiveGoogleClientId(
        dataRef.current.googleDrive.customClientId
      );
      const hint = dataRef.current.googleDrive.accountEmail || undefined;

      // On Android APK, Play Services AuthorizationClient silently refreshes the token with zero popup once granted.
      if (isNativeAndroid()) {
        const refreshed = await requestGoogleDriveToken(clientId, '', {
          clearToken:
            options?.staleToken || (options?.forceRefresh ? current?.accessToken : null),
          silentOnly: !options?.allowInteractive,
        });
        setDriveSession(refreshed);
        return refreshed.accessToken;
      }

      if (options?.allowInteractive) {
        const refreshed = await requestGoogleDriveToken(
          clientId,
          options?.promptMode ?? '',
          { hint }
        );
        setDriveSession(refreshed);
        return refreshed.accessToken;
      }

      throw new Error('GOOGLE_TOKEN_EXPIRED');
    },
    [setDriveSession]
  );

  const runSmartDriveSync = useCallback(
    async (options: {
      allowInteractive: boolean;
      markLinked?: boolean;
    }): Promise<{
      modifiedTime: string;
      sizeKb: number;
      stats: MergeStats;
    } | null> => {
      if (syncInFlightRef.current) {
        pendingResyncRef.current = true;
        return null;
      }

      syncInFlightRef.current = true;
      setCloudStatus('syncing');
      setCloudError(null);

      try {
        let token = await ensureValidDriveToken({
          allowInteractive: options.allowInteractive,
        });
        const payload = buildBackupPayload(dataRef.current);

        let result;
        try {
          result = await smartSyncWithDrive(token, payload);
        } catch (err) {
          if (
            err instanceof Error &&
            err.message === 'GOOGLE_TOKEN_EXPIRED' &&
            (isNativeAndroid() || options.allowInteractive)
          ) {
            // Evict stale token (especially on Android Play Services cache) and retry once
            token = await ensureValidDriveToken({
              allowInteractive: options.allowInteractive,
              forceRefresh: true,
              staleToken: token,
            });
            result = await smartSyncWithDrive(
              token,
              buildBackupPayload(dataRef.current)
            );
          } else {
            throw err;
          }
        }

        // Best-effort lookup of the linked Google email so we can display it and pass `hint` on Web reconnects
        let accountEmail = dataRef.current.googleDrive.accountEmail || null;
        if (!accountEmail) {
          accountEmail = await fetchDriveUserEmail(token);
        }

        applyMergedDrivePayload(
          result.mergedPayload,
          result.modifiedTime,
          result.sizeKb,
          options.markLinked,
          accountEmail
        );
        setCloudStatus('connected');
        lastForegroundSyncRef.current = Date.now();
        return {
          modifiedTime: result.modifiedTime,
          sizeKb: result.sizeKb,
          stats: result.stats,
        };
      } finally {
        syncInFlightRef.current = false;
        if (pendingResyncRef.current) {
          pendingResyncRef.current = false;
          if (
            getAccessState(dataRef.current).hasFullAccess &&
            dataRef.current.googleDrive.autoSync &&
            navigator.onLine
          ) {
            window.setTimeout(() => {
              runSmartDriveSync({ allowInteractive: false }).catch(() => {
                // Handled gracefully
              });
            }, 350);
          }
        }
      }
    },
    [applyMergedDrivePayload, ensureValidDriveToken]
  );

  // Gracefully transition status when the 1-hour Web access token expires instead of suddenly erroring
  useEffect(() => {
    if (!driveSession) return;
    const msUntilExpiry = driveSession.expiresAt - Date.now();

    const handleExpired = () => {
      setDriveSession(null);
      if (!navigator.onLine) {
        setCloudStatus('offline');
        return;
      }
      if (isNativeAndroid() && dataRef.current.googleDrive.isLinked) {
        // Android refreshes silently via Play Services on the next sync
        setCloudStatus('connected');
      } else if (dataRef.current.googleDrive.isLinked) {
        setCloudStatus('needs_refresh');
      } else {
        setCloudStatus('disconnected');
      }
    };

    if (msUntilExpiry <= 0) {
      handleExpired();
      return;
    }

    const timer = window.setTimeout(handleExpired, msUntilExpiry + 500);
    return () => window.clearTimeout(timer);
  }, [driveSession, setDriveSession]);

  // Auto-sync on app startup & whenever returning to foreground (keeps Phone <-> Desktop in sync seamlessly)
  useEffect(() => {
    const triggerBackgroundSync = () => {
      const current = dataRef.current;
      if (!current.googleDrive.isLinked || !navigator.onLine) {
        return;
      }
      const hasValidSession = Boolean(
        driveSessionRef.current && driveSessionRef.current.expiresAt > Date.now()
      );
      if (!hasValidSession && !isNativeAndroid()) {
        setCloudStatus((prev) =>
          prev === 'syncing' ? prev : 'needs_refresh'
        );
        return;
      }
      if (Date.now() - lastForegroundSyncRef.current < 8000) {
        return;
      }

      runSmartDriveSync({ allowInteractive: false }).catch((err) => {
        const msg = err instanceof Error ? err.message : '';
        if (
          msg === 'GOOGLE_TOKEN_EXPIRED' ||
          msg === 'GOOGLE_REAUTH_REQUIRED'
        ) {
          setDriveSession(null);
          setCloudStatus(
            dataRef.current.googleDrive.isLinked ? 'needs_refresh' : 'disconnected'
          );
          setCloudError(null);
        }
      });
    };

    // Initial silent reconnect & sync shortly after mount
    const initTimer = window.setTimeout(triggerBackgroundSync, 600);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        triggerBackgroundSync();
      }
    };
    const handleWindowFocus = () => {
      triggerBackgroundSync();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleWindowFocus);
    return () => {
      window.clearTimeout(initTimer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleWindowFocus);
    };
  }, [runSmartDriveSync, setDriveSession]);

  // Monitor online/offline status
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      const hasSession = Boolean(
        driveSessionRef.current && driveSessionRef.current.expiresAt > Date.now()
      );
      const linkedAndroid = Boolean(
        isNativeAndroid() && dataRef.current.googleDrive.isLinked
      );
      const linkedWeb = Boolean(
        !isNativeAndroid() && dataRef.current.googleDrive.isLinked
      );
      setCloudStatus((prev) =>
        prev === 'offline'
          ? hasSession || linkedAndroid
            ? 'connected'
            : linkedWeb
            ? 'needs_refresh'
            : 'disconnected'
          : prev
      );
      if (
        getAccessState(dataRef.current).hasFullAccess &&
        dataRef.current.googleDrive.isLinked &&
        dataRef.current.googleDrive.autoSync &&
        (hasSession || linkedAndroid)
      ) {
        runSmartDriveSync({ allowInteractive: false }).catch(() => {
          // Ignore silent reconnect error
        });
      }
    };
    const handleOffline = () => {
      setIsOnline(false);
      setCloudStatus('offline');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [runSmartDriveSync]);

  // Capture PWA beforeinstallprompt and detect standalone mode
  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsStandalone(standalone);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
      notify('success', 'App Installed', 'TabTally Quotes has been added to your device.');
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, [notify]);

  const access = useMemo(() => getAccessState(data), [data]);
  const usedDocs = useMemo(() => countUserDocuments(data), [data]);
  const backupSizeKb = useMemo(() => getBackupSizeKb(data), [data]);
  const unpaidInvoiceCount = useMemo(
    () => data.invoices.filter((i) => i.status !== 'Paid').length,
    [data.invoices]
  );

  const isDriveLinked = Boolean(data.googleDrive.isLinked);
  const isDriveConnected = Boolean(
    (driveSession && driveSession.expiresAt > Date.now()) ||
      (isNativeAndroid() && isDriveLinked)
  );

  // Silent Auto-Backup trigger for Google Drive
  const scheduleSilentAutoBackup = useCallback(
    (nextData: AppData) => {
      if (
        !getAccessState(nextData).hasFullAccess ||
        !nextData.googleDrive.autoSync ||
        !navigator.onLine
      ) {
        return;
      }

      const hasValidSession = Boolean(
        driveSessionRef.current && driveSessionRef.current.expiresAt > Date.now()
      );
      const canSilentAndroid = Boolean(
        isNativeAndroid() && nextData.googleDrive.isLinked
      );
      if (!hasValidSession && !canSilentAndroid) {
        if (nextData.googleDrive.isLinked) {
          setCloudStatus('needs_refresh');
        }
        return;
      }

      if (autoSyncTimerRef.current) {
        window.clearTimeout(autoSyncTimerRef.current);
      }

      autoSyncTimerRef.current = window.setTimeout(async () => {
        try {
          await runSmartDriveSync({ allowInteractive: false });
        } catch (err) {
          const msg = err instanceof Error ? err.message : '';
          if (
            msg === 'GOOGLE_TOKEN_EXPIRED' ||
            msg === 'GOOGLE_REAUTH_REQUIRED'
          ) {
            setDriveSession(null);
            setCloudStatus(
              dataRef.current.googleDrive.isLinked ? 'needs_refresh' : 'disconnected'
            );
            setCloudError(null);
          } else {
            setCloudStatus('error');
            setCloudError(
              msg || 'Auto-sync with Google Drive failed.'
            );
          }
        }
      }, 800);
    },
    [runSmartDriveSync, setDriveSession]
  );

  // Query Google Play Billing on Android mount & foreground resume (also syncs Pro status to Drive for Desktop Web)
  const syncGooglePlayStatus = useCallback(
    async (showFeedback = false) => {
      if (!isNativeAndroid()) return;
      const result = await queryGooglePlaySubscription();
      if (result.formattedPrice) {
        setPlayPriceLabel(result.formattedPrice);
      }
      if (!result.available) {
        if (showFeedback) {
          throw new Error(
            result.error ||
              'Google Play Billing is not available right now. Make sure Google Play Store is signed in.'
          );
        }
        return;
      }

      const now = new Date();
      const nowIso = now.toISOString();
      const validUntilIso = new Date(
        now.getTime() + 35 * 24 * 60 * 60 * 1000
      ).toISOString();

      if (result.isSubscribed) {
        setData((prev) => {
          const nextData: AppData = {
            ...prev,
            proSubscription: {
              active: true,
              source: 'google_play',
              productId: result.productId || PLAY_SUBSCRIPTION_ID,
              verifiedAt: nowIso,
              validUntil: validUntilIso,
            },
          };
          scheduleSilentAutoBackup(nextData);
          return nextData;
        });
        if (showFeedback) {
          notify(
            'success',
            'Google Play Subscription Restored!',
            'TabTally Pro is active on this device and will sync to Desktop Web via Google Drive.'
          );
          setUpgradeModal({ open: false });
        }
      } else {
        setData((prev) => {
          if (
            prev.proSubscription?.source === 'google_play' &&
            prev.proSubscription.active
          ) {
            const nextData: AppData = {
              ...prev,
              proSubscription: {
                ...prev.proSubscription,
                active: false,
                verifiedAt: nowIso,
                validUntil: nowIso,
              },
            };
            scheduleSilentAutoBackup(nextData);
            return nextData;
          }
          return prev;
        });
        if (showFeedback) {
          notify(
            'info',
            'No Active Subscription Found',
            'No active TabTally Pro subscription was found on this Google Play account.'
          );
        }
      }
    },
    [notify, scheduleSilentAutoBackup]
  );

  useEffect(() => {
    if (!isNativeAndroid()) return;
    const t = window.setTimeout(() => {
      syncGooglePlayStatus(false).catch(() => {
        // Silent background check
      });
    }, 900);
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        syncGooglePlayStatus(false).catch(() => {
          // Silent background check
        });
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [syncGooglePlayStatus]);

  const openUpgrade = useCallback((reason?: string) => {
    setUpgradeModal({ open: true, reason });
  }, []);

  const handleUnlockPro = useCallback(() => {
    const now = new Date();
    const nowIso = now.toISOString();
    const farFuture = new Date(
      now.getTime() + 3650 * 24 * 60 * 60 * 1000
    ).toISOString();
    setData((prev) => {
      const nextData: AppData = {
        ...prev,
        isPro: true,
        proSubscription: {
          active: true,
          source: 'manual_key',
          verifiedAt: nowIso,
          validUntil: farFuture,
        },
      };
      scheduleSilentAutoBackup(nextData);
      return nextData;
    });
    notify(
      'success',
      'Welcome to TabTally Pro!',
      'Unlimited quotes, estimates & invoices, logo branding, Google Drive sync, and Desktop Web access are unlocked.'
    );
  }, [notify, scheduleSilentAutoBackup]);

  const handleSubscribePlay = useCallback(async () => {
    const res = await purchaseGooglePlaySubscription();
    if (res.cancelled) return;
    if (res.pending) {
      notify(
        'info',
        'Payment Pending',
        'Google Play is finishing your payment. TabTally Pro will unlock automatically as soon as it clears.'
      );
      return;
    }
    if (res.purchased) {
      const now = new Date();
      const nowIso = now.toISOString();
      const validUntilIso = new Date(
        now.getTime() + 35 * 24 * 60 * 60 * 1000
      ).toISOString();
      setData((prev) => {
        const nextData: AppData = {
          ...prev,
          proSubscription: {
            active: true,
            source: 'google_play',
            productId: res.productId || PLAY_SUBSCRIPTION_ID,
            verifiedAt: nowIso,
            validUntil: validUntilIso,
          },
        };
        scheduleSilentAutoBackup(nextData);
        return nextData;
      });
      setUpgradeModal({ open: false });
      notify(
        'success',
        'TabTally Pro Active!',
        'Thank you for subscribing! Sign in to Google Drive in Settings to unlock Desktop Web automatically.'
      );
    }
  }, [notify, scheduleSilentAutoBackup]);

  const handleRestorePlay = useCallback(async () => {
    await syncGooglePlayStatus(true);
  }, [syncGooglePlayStatus]);

  const handleManagePlay = useCallback(async () => {
    try {
      await openGooglePlaySubscriptions();
    } catch (err) {
      notify(
        'error',
        'Could not open Google Play',
        err instanceof Error ? err.message : 'Open Google Play → Payments & subscriptions.'
      );
    }
  }, [notify]);

  // Tab navigation
  const handleSelectTab = (tab: NavTab) => {
    setActiveTab(tab);
    setScreen({ type: 'list' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // 30-day free trial / subscription gate for creating new documents (existing docs always remain viewable & exportable)
  const ensureCanCreateDocument = useCallback(
    (actionLabel: string): boolean => {
      if (access.hasFullAccess) return true;
      openUpgrade(
        `Your 30-day free trial has ended. Existing quotes & invoices remain readable and exportable forever — subscribe for ${
          playPriceLabel || MONTHLY_PRICE_USD
        }/month to ${actionLabel}.`
      );
      return false;
    },
    [access.hasFullAccess, openUpgrade, playPriceLabel]
  );

  const handleStartNewQuote = (
    docType: QuoteDocType = 'Quote',
    initialClient?: Client | null
  ) => {
    if (!ensureCanCreateDocument('create unlimited quotes, estimates & invoices')) {
      return;
    }
    setActiveTab('quotes');
    setScreen({
      type: 'quote-builder',
      quote: null,
      initialDocType: docType,
      initialClient,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveQuote = (quote: Quote, isNew: boolean) => {
    const now = new Date().toISOString();
    let savedQuote = quote;

    setData((prev) => {
      const existingClient = prev.clients.find(
        (c) =>
          (quote.clientId && c.id === quote.clientId) ||
          c.name.trim().toLowerCase() === quote.clientName.trim().toLowerCase()
      );

      let nextClients = prev.clients;
      let resolvedClientId = existingClient?.id;

      if (existingClient) {
        nextClients = prev.clients.map((c) =>
          c.id === existingClient.id
            ? {
                ...c,
                name: quote.clientName,
                email: quote.clientEmail || c.email,
                phone: quote.clientPhone || c.phone,
                address: quote.serviceAddress || c.address,
                updatedAt: now,
              }
            : c
        );
      } else {
        resolvedClientId = generateId('client');
        const newClient: Client = {
          id: resolvedClientId,
          name: quote.clientName,
          email: quote.clientEmail,
          phone: quote.clientPhone,
          address: quote.serviceAddress,
          createdAt: now,
          updatedAt: now,
          isSample: false,
        };
        nextClients = [newClient, ...prev.clients];
      }

      savedQuote = { ...quote, clientId: resolvedClientId };

      const nextQuotes = isNew
        ? [savedQuote, ...prev.quotes]
        : prev.quotes.map((q) => (q.id === savedQuote.id ? savedQuote : q));

      const nextData: AppData = {
        ...prev,
        clients: nextClients,
        quotes: nextQuotes,
        nextQuoteSeq:
          isNew && savedQuote.docType !== 'Estimate'
            ? prev.nextQuoteSeq + 1
            : prev.nextQuoteSeq,
        nextEstimateSeq:
          isNew && savedQuote.docType === 'Estimate'
            ? prev.nextEstimateSeq + 1
            : prev.nextEstimateSeq,
      };

      scheduleSilentAutoBackup(nextData);
      return nextData;
    });

    const label = savedQuote.docType === 'Estimate' ? 'Estimate' : 'Quote';
    setActiveTab('quotes');
    setScreen({ type: 'quote-detail', quoteId: savedQuote.id });
    notify(
      'success',
      isNew ? `${label} #${savedQuote.number} created` : `${label} #${savedQuote.number} updated`,
      'Saved locally and client details synced to directory.'
    );
  };

  const handleQuoteStatusChange = (quoteId: string, status: QuoteStatus) => {
    setData((prev) => {
      const nextData: AppData = {
        ...prev,
        quotes: prev.quotes.map((q) =>
          q.id === quoteId ? { ...q, status, updatedAt: new Date().toISOString() } : q
        ),
      };
      scheduleSilentAutoBackup(nextData);
      return nextData;
    });
  };

  const handleSaveQuoteSignature = (
    quoteId: string,
    signature: CustomerSignature | null
  ) => {
    const now = new Date().toISOString();
    setData((prev) => {
      const nextData: AppData = {
        ...prev,
        quotes: prev.quotes.map((q) => {
          if (q.id !== quoteId) return q;
          return {
            ...q,
            customerSignature: signature,
            status:
              signature && q.status !== 'Converted' ? 'Approved' : q.status,
            updatedAt: now,
          };
        }),
      };
      scheduleSilentAutoBackup(nextData);
      return nextData;
    });

    if (signature) {
      notify(
        'success',
        'Customer Signature Saved',
        `Approved by ${signature.signerName} — included automatically on PDF.`
      );
    } else {
      notify('info', 'Customer signature cleared');
    }
  };

  const getDocPrefixes = () => ({
    quote: (data.business.docStyle?.quotePrefix || 'QT-').trim() || 'QT-',
    estimate: (data.business.docStyle?.estimatePrefix || 'EST-').trim() || 'EST-',
    invoice: (data.business.docStyle?.invoicePrefix || 'INV-').trim() || 'INV-',
  });

  const handleDuplicateQuote = (quote: Quote) => {
    if (!ensureCanCreateDocument('duplicate quotes & estimates without limits')) {
      return;
    }

    const now = new Date().toISOString();
    const today = todayISO();
    const isEstimate = quote.docType === 'Estimate';
    const prefixes = getDocPrefixes();
    const nextNum = isEstimate
      ? `${prefixes.estimate}${data.nextEstimateSeq}`
      : `${prefixes.quote}${data.nextQuoteSeq}`;

    const cloned: Quote = {
      ...quote,
      id: generateId('quote'),
      number: nextNum,
      issueDate: today,
      validUntil: addDaysISO(today, 14),
      status: 'Draft',
      items: quote.items.map((it) => ({ ...it, id: generateId('item') })),
      photos: Array.isArray(quote.photos)
        ? quote.photos.map((p) => ({ ...p, id: generateId('photo') }))
        : [],
      customerSignature: null,
      convertedInvoiceId: undefined,
      convertedInvoiceNumber: undefined,
      isSample: false,
      createdAt: now,
      updatedAt: now,
    };

    setData((prev) => {
      const nextData: AppData = {
        ...prev,
        quotes: [cloned, ...prev.quotes],
        nextQuoteSeq: isEstimate ? prev.nextQuoteSeq : prev.nextQuoteSeq + 1,
        nextEstimateSeq: isEstimate ? prev.nextEstimateSeq + 1 : prev.nextEstimateSeq,
      };
      scheduleSilentAutoBackup(nextData);
      return nextData;
    });

    setActiveTab('quotes');
    setScreen({ type: 'quote-detail', quoteId: cloned.id });
    notify(
      'success',
      `Duplicated as #${cloned.number}`,
      'Copied client, items, discount & settings with today’s date.'
    );
  };

  const handleDeleteQuote = (quoteId: string) => {
    const target = data.quotes.find((q) => q.id === quoteId);
    if (!target) return;
    const label = target.docType === 'Estimate' ? 'Estimate' : 'Quote';
    if (!window.confirm(`Delete ${label} #${target.number}? This cannot be undone.`)) {
      return;
    }
    const deletedAt = makeDeletionTimestamp(target.updatedAt, target.createdAt);
    setData((prev) => {
      const nextData: AppData = {
        ...prev,
        quotes: prev.quotes.filter((q) => q.id !== quoteId),
        deletedIds: {
          ...(prev.deletedIds || {}),
          [quoteId]: deletedAt,
        },
      };
      scheduleSilentAutoBackup(nextData);
      return nextData;
    });
    setScreen({ type: 'list' });
    notify('info', `${label} #${target.number} deleted`);
  };

  const handleStartNewInvoice = (initialClient: Client | null = null) => {
    if (!ensureCanCreateDocument('create unlimited direct invoices')) {
      return;
    }
    setActiveTab('invoices');
    setScreen({ type: 'invoice-builder', invoice: null, initialClient });
  };

  const handleSaveDirectInvoice = (invoice: Invoice, isNew: boolean) => {
    if (isNew && !ensureCanCreateDocument('create unlimited direct invoices')) {
      return;
    }

    const now = new Date().toISOString();
    let savedInvoice = invoice;

    setData((prev) => {
      // Auto-save / update client directory
      let resolvedClientId = invoice.clientId;
      let nextClients = [...prev.clients];
      const existingClient = nextClients.find(
        (c) =>
          (resolvedClientId && c.id === resolvedClientId) ||
          c.name.trim().toLowerCase() === invoice.clientName.trim().toLowerCase()
      );

      if (existingClient) {
        resolvedClientId = existingClient.id;
        nextClients = nextClients.map((c) =>
          c.id === existingClient.id
            ? {
                ...c,
                name: invoice.clientName,
                email: invoice.clientEmail || c.email,
                phone: invoice.clientPhone || c.phone,
                address: invoice.serviceAddress || c.address,
                updatedAt: now,
              }
            : c
        );
      } else {
        resolvedClientId = generateId('client');
        const newClient: Client = {
          id: resolvedClientId,
          name: invoice.clientName,
          email: invoice.clientEmail,
          phone: invoice.clientPhone,
          address: invoice.serviceAddress,
          createdAt: now,
          updatedAt: now,
          isSample: false,
        };
        nextClients = [newClient, ...prev.clients];
      }

      savedInvoice = { ...invoice, clientId: resolvedClientId };

      const nextInvoices = isNew
        ? [savedInvoice, ...prev.invoices]
        : prev.invoices.map((i) => (i.id === savedInvoice.id ? savedInvoice : i));

      const nextData: AppData = {
        ...prev,
        clients: nextClients,
        invoices: nextInvoices,
        nextInvoiceSeq: isNew ? prev.nextInvoiceSeq + 1 : prev.nextInvoiceSeq,
      };
      scheduleSilentAutoBackup(nextData);
      return nextData;
    });

    setActiveTab('invoices');
    setScreen({ type: 'invoice-detail', invoiceId: savedInvoice.id });
    notify(
      'success',
      isNew
        ? `Invoice #${savedInvoice.number} created`
        : `Invoice #${savedInvoice.number} updated`,
      'Saved locally and client details synced to directory.'
    );
  };

  const handleDuplicateInvoice = (invoice: Invoice) => {
    if (!ensureCanCreateDocument('duplicate invoices without limits')) {
      return;
    }

    const now = new Date().toISOString();
    const today = todayISO();
    const nextNum = `${getDocPrefixes().invoice}${data.nextInvoiceSeq}`;

    const cloned: Invoice = {
      ...invoice,
      id: generateId('inv'),
      number: nextNum,
      sourceQuoteId: undefined,
      sourceQuoteNumber: undefined,
      sourceDocType: undefined,
      issueDate: today,
      dueDate: addDaysISO(today, 14),
      status: 'Unpaid',
      paidAt: undefined,
      amountPaid: 0,
      items: invoice.items.map((it) => ({ ...it, id: generateId('inv_item') })),
      photos: Array.isArray(invoice.photos)
        ? invoice.photos.map((p) => ({ ...p, id: generateId('photo') }))
        : [],
      isSample: false,
      createdAt: now,
      updatedAt: now,
    };

    setData((prev) => {
      const nextData: AppData = {
        ...prev,
        invoices: [cloned, ...prev.invoices],
        nextInvoiceSeq: prev.nextInvoiceSeq + 1,
      };
      scheduleSilentAutoBackup(nextData);
      return nextData;
    });

    setActiveTab('invoices');
    setScreen({ type: 'invoice-detail', invoiceId: cloned.id });
    notify(
      'success',
      `Duplicated as #${cloned.number}`,
      'Ready to review, edit, or send to your client.'
    );
  };

  const handleGenerateNextRecurringInvoice = (sourceInv: Invoice) => {
    if (!ensureCanCreateDocument('create unlimited recurring invoices')) {
      return;
    }
    const freq = sourceInv.recurrence || 'none';
    if (freq === 'none') return;

    const now = new Date().toISOString();
    const today = todayISO();
    const spanDays = Math.max(
      1,
      daysBetweenISO(sourceInv.issueDate || today, sourceInv.dueDate || addDaysISO(today, 14))
    );
    const invoiceNumber = `${getDocPrefixes().invoice}${data.nextInvoiceSeq}`;
    const nextCycleDate = addRecurrenceInterval(today, freq);

    const nextInvoice: Invoice = {
      ...sourceInv,
      id: generateId('inv'),
      number: invoiceNumber,
      issueDate: today,
      dueDate: addDaysISO(today, spanDays),
      status: 'Unpaid',
      paidAt: undefined,
      amountPaid: 0,
      lastReminderSentAt: undefined,
      reminderCount: 0,
      recurrence: freq,
      nextRecurrenceDate: nextCycleDate,
      items: sourceInv.items.map((item) => ({ ...item, id: generateId('item') })),
      photos: [],
      isSample: false,
      createdAt: now,
      updatedAt: now,
    };

    setData((prev) => {
      const updatedInvoices = prev.invoices.map((inv) =>
        inv.id === sourceInv.id
          ? {
              ...inv,
              recurrence: 'none' as const,
              nextRecurrenceDate: undefined,
              updatedAt: now,
            }
          : inv
      );
      const nextData: AppData = {
        ...prev,
        invoices: [nextInvoice, ...updatedInvoices],
        nextInvoiceSeq: prev.nextInvoiceSeq + 1,
      };
      scheduleSilentAutoBackup(nextData);
      return nextData;
    });

    setActiveTab('invoices');
    setScreen({ type: 'invoice-detail', invoiceId: nextInvoice.id });
    notify(
      'success',
      `Created Recurring Invoice #${nextInvoice.number}`,
      `Next ${freq} cycle scheduled for ${nextCycleDate}.`
    );
  };

  const handleConvertQuoteToInvoice = (
    quote: Quote,
    selectedItems: LineItem[],
    dueDate: string,
    carryPhotos: boolean
  ) => {
    if (!ensureCanCreateDocument('convert quotes & estimates into unlimited invoices')) {
      return;
    }

    const now = new Date().toISOString();
    const invoiceNumber = `${getDocPrefixes().invoice}${data.nextInvoiceSeq}`;
    const newInvoice: Invoice = {
      id: generateId('inv'),
      number: invoiceNumber,
      language: quote.language,
      sourceQuoteId: quote.id,
      sourceQuoteNumber: quote.number,
      sourceDocType: quote.docType || 'Quote',
      clientId: quote.clientId,
      clientName: quote.clientName,
      clientEmail: quote.clientEmail,
      clientPhone: quote.clientPhone,
      serviceAddress: quote.serviceAddress,
      issueDate: todayISO(),
      dueDate,
      status: 'Unpaid',
      items: selectedItems.map((it) => ({ ...it, id: generateId('inv_item') })),
      photos: carryPhotos && Array.isArray(quote.photos) ? quote.photos : [],
      taxLabel: quote.taxLabel,
      taxRate: quote.taxRate,
      taxInclusive: quote.taxInclusive,
      currency: quote.currency,
      discountType: quote.discountType,
      discountValue: quote.discountValue,
      amountPaid: 0,
      notes: data.business.defaultInvoiceNotes || quote.notes,
      includePaymentOptions: true,
      isSample: false,
      createdAt: now,
      updatedAt: now,
    };

    setData((prev) => {
      const nextData: AppData = {
        ...prev,
        invoices: [newInvoice, ...prev.invoices],
        nextInvoiceSeq: prev.nextInvoiceSeq + 1,
        quotes: prev.quotes.map((q) =>
          q.id === quote.id
            ? {
                ...q,
                status: 'Converted',
                convertedInvoiceId: newInvoice.id,
                convertedInvoiceNumber: newInvoice.number,
                updatedAt: now,
              }
            : q
        ),
      };
      scheduleSilentAutoBackup(nextData);
      return nextData;
    });

    setActiveTab('invoices');
    setScreen({ type: 'invoice-detail', invoiceId: newInvoice.id });
    notify(
      'success',
      `Invoice #${newInvoice.number} created`,
      `Converted ${selectedItems.length} selected item${selectedItems.length === 1 ? '' : 's'} from ${quote.docType || 'Quote'} #${quote.number}.`
    );
  };

  const handleToggleInvoicePaid = (invoiceId: string) => {
    let toggledToPaid = false;
    let invNumber = '';

    setData((prev) => {
      const nextInvoices = prev.invoices.map((inv) => {
        if (inv.id !== invoiceId) return inv;
        invNumber = inv.number;
        const nextPaid = inv.status !== 'Paid';
        toggledToPaid = nextPaid;
        return {
          ...inv,
          status: nextPaid ? ('Paid' as const) : ('Unpaid' as const),
          paidAt: nextPaid ? new Date().toISOString() : undefined,
          updatedAt: new Date().toISOString(),
        };
      });
      const nextData: AppData = { ...prev, invoices: nextInvoices };
      scheduleSilentAutoBackup(nextData);
      return nextData;
    });

    notify(
      'success',
      toggledToPaid
        ? `Invoice #${invNumber} marked Paid`
        : `Invoice #${invNumber} marked Unpaid`
    );
  };

  const handleUpdateInvoice = (updated: Invoice) => {
    setData((prev) => {
      const nextData: AppData = {
        ...prev,
        invoices: prev.invoices.map((i) => (i.id === updated.id ? updated : i)),
      };
      scheduleSilentAutoBackup(nextData);
      return nextData;
    });
  };

  const handleDeleteInvoice = (invoiceId: string) => {
    const target = data.invoices.find((i) => i.id === invoiceId);
    if (!target) return;
    if (!window.confirm(`Delete Invoice #${target.number}? This cannot be undone.`)) {
      return;
    }
    const deletedAt = makeDeletionTimestamp(target.updatedAt, target.createdAt);
    setData((prev) => {
      const nextData: AppData = {
        ...prev,
        invoices: prev.invoices.filter((i) => i.id !== invoiceId),
        deletedIds: {
          ...(prev.deletedIds || {}),
          [invoiceId]: deletedAt,
        },
      };
      scheduleSilentAutoBackup(nextData);
      return nextData;
    });
    setScreen({ type: 'list' });
    notify('info', `Invoice #${target.number} deleted`);
  };

  // Clients CRUD
  const handleSaveClient = (client: Client) => {
    setData((prev) => {
      const exists = prev.clients.some((c) => c.id === client.id);
      const nextClients = exists
        ? prev.clients.map((c) => (c.id === client.id ? client : c))
        : [client, ...prev.clients];
      const nextData: AppData = { ...prev, clients: nextClients };
      scheduleSilentAutoBackup(nextData);
      return nextData;
    });
    notify('success', `Client "${client.name}" saved`);
  };

  const handleDeleteClient = (clientId: string) => {
    const target = data.clients.find((c) => c.id === clientId);
    if (!target) return;
    if (!window.confirm(`Remove "${target.name}" from your client directory?`)) return;
    const deletedAt = makeDeletionTimestamp(target.updatedAt, target.createdAt);
    setData((prev) => {
      const nextData: AppData = {
        ...prev,
        clients: prev.clients.filter((c) => c.id !== clientId),
        deletedIds: {
          ...(prev.deletedIds || {}),
          [clientId]: deletedAt,
        },
      };
      scheduleSilentAutoBackup(nextData);
      return nextData;
    });
    notify('info', `Removed "${target.name}"`);
  };

  // Business, Price List & Drive settings updates
  const handleUpdateBusiness = (patch: Partial<BusinessProfile>) => {
    setData((prev) => {
      const nextData: AppData = {
        ...prev,
        business: { ...prev.business, ...patch },
        businessUpdatedAt: new Date().toISOString(),
      };
      scheduleSilentAutoBackup(nextData);
      return nextData;
    });
  };

  const handleUpdateServiceCatalog = (catalog: ServicePreset[]) => {
    setData((prev) => {
      const nextData: AppData = { ...prev, serviceCatalog: catalog };
      scheduleSilentAutoBackup(nextData);
      return nextData;
    });
  };

  const handleAddToCatalog = (preset: ServicePreset) => {
    setData((prev) => {
      const nextData: AppData = {
        ...prev,
        serviceCatalog: [...prev.serviceCatalog, preset],
      };
      scheduleSilentAutoBackup(nextData);
      return nextData;
    });
    notify(
      'success',
      'Saved to Price List',
      `"${preset.label}" will now appear as a 1-tap quick-add button.`
    );
  };

  const handleAddTermSnippet = (snippet: SavedTermSnippet) => {
    setData((prev) => {
      const existing = Array.isArray(prev.business.savedTerms)
        ? prev.business.savedTerms
        : DEFAULT_TERMS_SNIPPETS;
      const nextData: AppData = {
        ...prev,
        business: {
          ...prev.business,
          savedTerms: [...existing, snippet],
        },
        businessUpdatedAt: new Date().toISOString(),
      };
      scheduleSilentAutoBackup(nextData);
      return nextData;
    });
    notify(
      'success',
      'Saved Terms Clause',
      `"${snippet.title}" is now ready for 1-tap toggling on future quotes and invoices.`
    );
  };

  const handleManageTerms = () => {
    setSettingsSection('templates');
    setActiveTab('settings');
    setScreen({ type: 'list' });
    window.setTimeout(() => {
      document
        .getElementById('terms-snippets-section')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
  };

  const handleExportInvoicesCsv = async () => {
    try {
      const filename = await exportInvoicesCsv(data.invoices);
      notify(
        'success',
        `Exported ${filename}`,
        'Spreadsheet ready for Excel, Google Sheets, or your accountant.'
      );
    } catch (err) {
      notify(
        'error',
        'CSV Export Failed',
        err instanceof Error ? err.message : 'Unable to export CSV.'
      );
    }
  };

  const handleUpdateGoogleDrive = (patch: Partial<GoogleDriveSettings>) => {
    setData((prev) => ({
      ...prev,
      googleDrive: { ...prev.googleDrive, ...patch },
    }));
  };

  // Direct PDF Generation & Download
  const handleDownloadQuotePdf = async (quote: Quote) => {
    try {
      const filename = await generateAndDownloadPdf({
        kind: 'quote',
        doc: quote,
        business: data.business,
        isPro: access.hasFullAccess,
      });
      notify('success', `Downloaded ${filename}`, 'Ready to text or email to your client.');
    } catch (err) {
      notify(
        'error',
        'PDF generation failed',
        err instanceof Error ? err.message : 'Please try again.'
      );
    }
  };

  const handleDownloadInvoicePdf = async (invoice: Invoice, asReceipt = false) => {
    try {
      const filename = await generateAndDownloadPdf({
        kind: 'invoice',
        doc: invoice,
        business: data.business,
        isPro: access.hasFullAccess,
        asReceipt,
      });
      notify(
        'success',
        `Downloaded ${filename}`,
        asReceipt
          ? 'Paid Receipt stamped PAID IN FULL — ready to send to your client.'
          : 'Ready to send to your client.'
      );
    } catch (err) {
      notify(
        'error',
        'PDF generation failed',
        err instanceof Error ? err.message : 'Please try again.'
      );
    }
  };

  const handleShareQuoteImage = async (quote: Quote) => {
    try {
      const result = await generateAndShareImage({
        kind: 'quote',
        doc: quote,
        business: data.business,
        isPro: access.hasFullAccess,
      });
      notify(
        'success',
        result.method === 'download' ? `Saved ${result.filename}` : `Shared ${result.filename}`,
        'Crisp PNG image ready to drop straight into WhatsApp or SMS.'
      );
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      notify(
        'error',
        'Image export failed',
        err instanceof Error ? err.message : 'Please try again.'
      );
    }
  };

  const handleShareInvoiceImage = async (invoice: Invoice, asReceipt = false) => {
    try {
      const result = await generateAndShareImage({
        kind: 'invoice',
        doc: invoice,
        business: data.business,
        isPro: access.hasFullAccess,
        asReceipt,
      });
      notify(
        'success',
        result.method === 'download' ? `Saved ${result.filename}` : `Shared ${result.filename}`,
        asReceipt
          ? 'Paid Receipt PNG ready to send in WhatsApp or SMS.'
          : 'Invoice PNG image ready to send in WhatsApp or SMS.'
      );
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      notify(
        'error',
        'Image export failed',
        err instanceof Error ? err.message : 'Please try again.'
      );
    }
  };

  // Direct Email Send Handler
  const handleEmailSent = (result: EmailSendResult, shouldMarkSent: boolean) => {
    if (shouldMarkSent && emailModal.kind === 'quote' && emailModal.doc) {
      handleQuoteStatusChange(emailModal.doc.id, 'Sent');
    }

    if (
      emailModal.mode === 'reminder' &&
      emailModal.kind === 'invoice' &&
      emailModal.doc
    ) {
      const invId = emailModal.doc.id;
      const now = new Date().toISOString();
      setData((prev) => {
        const nextData: AppData = {
          ...prev,
          invoices: prev.invoices.map((inv) =>
            inv.id === invId
              ? {
                  ...inv,
                  lastReminderSentAt: now,
                  reminderCount: (inv.reminderCount || 0) + 1,
                  updatedAt: now,
                }
              : inv
          ),
        };
        scheduleSilentAutoBackup(nextData);
        return nextData;
      });
    }

    if (result.mode === 'native-android') {
      notify(
        'success',
        'Opened Email App',
        result.filename
          ? `${result.filename} was attached automatically.`
          : 'Email draft opened in your email app.'
      );
    } else if (result.mode === 'web-share') {
      notify('success', 'Shared PDF', `${result.filename} shared cleanly.`);
    } else {
      notify(
        'success',
        'Opened Email Draft',
        result.filename
          ? `Downloaded ${result.filename} — attach it in your email app and hit Send.`
          : 'Your default email app was opened with the details pre-filled.'
      );
    }
  };

  const formatSyncSummary = (stats: MergeStats, sizeKb: number): string => {
    const parts: string[] = [];
    if (stats.pulledNewQuotes > 0) parts.push(`${stats.pulledNewQuotes} quote(s)`);
    if (stats.pulledNewInvoices > 0) parts.push(`${stats.pulledNewInvoices} invoice(s)`);
    if (stats.pulledUpdatedDocs > 0) parts.push(`${stats.pulledUpdatedDocs} update(s)`);
    if (stats.removedDeletedDocs > 0) {
      parts.push(`${stats.removedDeletedDocs} deletion(s)`);
    }
    if (parts.length > 0) {
      return `Synced ${parts.join(', ')} from your other device (${sizeKb} KB).`;
    }
    return `All devices are up to date (${sizeKb} KB saved privately in Google Drive).`;
  };

  // Google Drive Cloud Backup Actions
  const handleConnectDrive = async (switchAccount = false) => {
    const clientId = getEffectiveGoogleClientId(data.googleDrive.customClientId);
    setCloudError(null);
    setCloudStatus('syncing');
    try {
      const session = await requestGoogleDriveToken(
        clientId,
        switchAccount ? 'select_account' : '',
        {
          hint: switchAccount ? undefined : data.googleDrive.accountEmail || undefined,
        }
      );
      setDriveSession(session);

      if (switchAccount) {
        setData((prev) => ({
          ...prev,
          googleDrive: {
            ...prev.googleDrive,
            accountEmail: null,
          },
        }));
      }

      // Immediately perform a safe 2-way smart merge sync upon connecting
      const result = await runSmartDriveSync({
        allowInteractive: true,
        markLinked: true,
      });

      notify(
        'success',
        'Connected & Synced with Google Drive',
        result
          ? formatSyncSummary(result.stats, result.sizeKb)
          : 'All quotes, estimates & invoices are safely backed up.'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to connect Google Drive.';
      const wasCancelled =
        msg.toLowerCase().includes('cancelled') || msg.toLowerCase().includes('popup was closed');
      if (wasCancelled && dataRef.current.googleDrive.isLinked) {
        setCloudStatus(
          driveSessionRef.current && driveSessionRef.current.expiresAt > Date.now()
            ? 'connected'
            : 'needs_refresh'
        );
        setCloudError(null);
      } else {
        setCloudStatus(dataRef.current.googleDrive.isLinked ? 'needs_refresh' : 'error');
        setCloudError(msg);
        notify('error', 'Google Drive Sign-In', msg);
      }
    }
  };

  const handleDisconnectDrive = () => {
    revokeGoogleDriveToken(driveSessionRef.current?.accessToken || null);
    clearSavedDriveSession();
    setDriveSession(null);
    setData((prev) => ({
      ...prev,
      googleDrive: {
        ...prev.googleDrive,
        isLinked: false,
        accountEmail: null,
      },
    }));
    setCloudStatus('disconnected');
    setCloudError(null);
    notify('info', 'Disconnected from Google Drive');
  };

  const handleBackupNow = async () => {
    setCloudStatus('syncing');
    setCloudError(null);
    try {
      const result = await runSmartDriveSync({
        allowInteractive: true,
        markLinked: true,
      });
      notify(
        'success',
        '2-Way Google Drive Sync Complete',
        result
          ? formatSyncSummary(result.stats, result.sizeKb)
          : 'Sync is already running and will finish momentarily.'
      );
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : 'Google Drive sync failed.';
      const wasCancelled =
        rawMsg.toLowerCase().includes('cancelled') ||
        rawMsg.toLowerCase().includes('popup was closed');
      if (wasCancelled) {
        setCloudStatus(dataRef.current.googleDrive.isLinked ? 'needs_refresh' : 'disconnected');
        setCloudError(null);
        return;
      }
      const msg =
        rawMsg === 'GOOGLE_TOKEN_EXPIRED' || rawMsg === 'GOOGLE_REAUTH_REQUIRED'
          ? 'Google Drive session expired. Tap Refresh & Sync to reconnect.'
          : rawMsg;
      if (rawMsg === 'GOOGLE_TOKEN_EXPIRED' || rawMsg === 'GOOGLE_REAUTH_REQUIRED') {
        setDriveSession(null);
        setCloudStatus(dataRef.current.googleDrive.isLinked ? 'needs_refresh' : 'error');
      } else {
        setCloudStatus('error');
      }
      setCloudError(msg);
      notify('error', 'Sync Failed', msg);
    }
  };

  const handleRestoreFromDrive = async () => {
    setCloudStatus('syncing');
    setCloudError(null);
    try {
      let token = await ensureValidDriveToken({ allowInteractive: true });
      let downloaded;
      try {
        downloaded = await downloadDriveBackup(token);
      } catch (err) {
        if (err instanceof Error && err.message === 'GOOGLE_TOKEN_EXPIRED') {
          token = await ensureValidDriveToken({
            allowInteractive: true,
            forceRefresh: true,
            staleToken: token,
          });
          downloaded = await downloadDriveBackup(token);
        } else {
          throw err;
        }
      }
      const { payload, modifiedTime } = downloaded;

      const confirmed = window.confirm(
        `Restore backup from ${new Date(modifiedTime).toLocaleString()}?\n\n` +
          `Contains: ${payload.quotes.length} quote/estimate(s), ${payload.invoices.length} invoice(s), and ${payload.clients.length} client(s).\n\n` +
          `This will replace your current local data.`
      );

      if (!confirmed) {
        setCloudStatus('connected');
        return;
      }

      setData((prev) => ({
        ...prev,
        business: payload.business,
        serviceCatalog: payload.serviceCatalog ?? prev.serviceCatalog,
        clients: payload.clients,
        quotes: payload.quotes,
        invoices: payload.invoices,
        nextQuoteSeq: payload.nextQuoteSeq,
        nextEstimateSeq: payload.nextEstimateSeq ?? prev.nextEstimateSeq,
        nextInvoiceSeq: payload.nextInvoiceSeq,
        googleDrive: {
          ...prev.googleDrive,
          isLinked: true,
          lastBackedUpAt: modifiedTime,
        },
      }));
      setCloudStatus('connected');
      setScreen({ type: 'list' });
      notify(
        'success',
        'Restored from Google Drive',
        `Loaded ${payload.quotes.length} quotes/estimates, ${payload.invoices.length} invoices, and ${payload.clients.length} clients.`
      );
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : 'Restore from Google Drive failed.';
      const msg =
        rawMsg === 'GOOGLE_TOKEN_EXPIRED' || rawMsg === 'GOOGLE_REAUTH_REQUIRED'
          ? 'Google Drive session expired. Tap Refresh & Sync and try again.'
          : rawMsg;
      if (rawMsg === 'GOOGLE_TOKEN_EXPIRED' || rawMsg === 'GOOGLE_REAUTH_REQUIRED') {
        setDriveSession(null);
        setCloudStatus(dataRef.current.googleDrive.isLinked ? 'needs_refresh' : 'error');
      } else {
        setCloudStatus('error');
      }
      setCloudError(msg);
      notify('error', 'Restore Failed', msg);
    }
  };

  // Offline JSON File Export / Import
  const handleExportJson = async () => {
    try {
      await downloadBackupFile(data);
      notify(
        'success',
        'Backup File Exported',
        'Saved tabtally-quotes-backup JSON file to your device.'
      );
    } catch (err) {
      notify(
        'error',
        'Export Failed',
        err instanceof Error ? err.message : 'Unable to export backup file.'
      );
    }
  };

  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const payload = validateBackupPayload(parsed);

      const confirmed = window.confirm(
        `Import backup from "${file.name}"?\n\n` +
          `Contains: ${payload.quotes.length} quote/estimate(s), ${payload.invoices.length} invoice(s), and ${payload.clients.length} client(s).\n\n` +
          `This will replace your current local data.`
      );
      if (!confirmed) return;

      setData((prev) => ({
        ...prev,
        business: payload.business,
        serviceCatalog: payload.serviceCatalog ?? prev.serviceCatalog,
        clients: payload.clients,
        quotes: payload.quotes,
        invoices: payload.invoices,
        nextQuoteSeq: payload.nextQuoteSeq,
        nextEstimateSeq: payload.nextEstimateSeq ?? prev.nextEstimateSeq,
        nextInvoiceSeq: payload.nextInvoiceSeq,
      }));
      setScreen({ type: 'list' });
      notify(
        'success',
        'Backup Imported',
        `Restored ${payload.quotes.length} quotes/estimates and ${payload.invoices.length} invoices.`
      );
    } catch (err) {
      notify(
        'error',
        'Import Failed',
        err instanceof Error ? err.message : 'Selected file is not a valid TabTally backup.'
      );
    }
  };

  const handleResetSampleData = () => {
    const now = new Date().toISOString();
    setData((prev) => {
      const nonSampleClients = prev.clients.filter((c) => !c.isSample);
      const nonSampleQuotes = prev.quotes.filter((q) => !q.isSample);
      const nonSampleInvoices = prev.invoices.filter((i) => !i.isSample);
      const nextDeletedIds = { ...(prev.deletedIds || {}) };
      delete nextDeletedIds['client_sample_1'];
      delete nextDeletedIds['client_sample_2'];
      delete nextDeletedIds['quote_sample_1'];
      delete nextDeletedIds['inv_sample_1'];

      const nextData: AppData = {
        ...prev,
        clients: [...nonSampleClients, ...createSampleClients(now)],
        quotes: [...nonSampleQuotes, ...createSampleQuotes(prev.business, now)],
        invoices: [...nonSampleInvoices, ...createSampleInvoices(prev.business, now)],
        deletedIds: nextDeletedIds,
      };
      scheduleSilentAutoBackup(nextData);
      return nextData;
    });
    notify(
      'success',
      'Sample Data Restored',
      '1 sample estimate and 1 sample invoice are ready to explore anytime.'
    );
  };

  const handleEraseAllLocalData = () => {
    const confirmed = window.confirm(
      'Erase ALL local data on this device?\n\n' +
        'This permanently deletes all quotes, estimates, invoices, clients, business profile details, logos, signatures, and job photos stored on this device, and disconnects Google Drive here.\n\n' +
        'Tip: Export a local backup first if you want a copy. Any existing Google Drive backup is left untouched unless removed in Google Drive Settings.'
    );
    if (!confirmed) return;

    if (driveSession?.accessToken) {
      revokeGoogleDriveToken(driveSession.accessToken);
    }
    clearSavedDriveSession();
    setDriveSessionState(null);
    setCloudError(null);
    setCloudStatus(isOnline ? 'disconnected' : 'offline');

    setData((prev) => {
      const fresh = createInitialAppData();
      const cleared: AppData = {
        ...fresh,
        // Keep original trial/subscription entitlement metadata while wiping all user content
        isPro: prev.isPro,
        trialStartedAt: prev.trialStartedAt || fresh.trialStartedAt,
        proSubscription: prev.proSubscription,
        setupCompleted: true,
        clients: [],
        quotes: [],
        invoices: [],
      };
      saveAppData(cleared);
      return cleared;
    });
    setScreen({ type: 'list' });
    setActiveTab('quotes');
    notify(
      'info',
      'Local Data Erased',
      'All local quotes, invoices, clients, and business info have been removed from this device.'
    );
  };

  // Handle Android hardware / gesture Back button (called from MainActivity.java)
  useEffect(() => {
    const win = window as Window & { __tabtallyHandleBack?: () => boolean };
    win.__tabtallyHandleBack = () => {
      // 1. Close top-level modals first
      if (privacyModalOpen) {
        setPrivacyModalOpen(false);
        return true;
      }
      if (disclaimerModalOpen) {
        setDisclaimerModalOpen(false);
        return true;
      }
      if (userGuideOpen) {
        setUserGuideOpen(false);
        return true;
      }
      if (installModalOpen) {
        setInstallModalOpen(false);
        return true;
      }
      if (upgradeModal.open) {
        setUpgradeModal({ open: false });
        return true;
      }
      if (emailModal.open) {
        setEmailModal({
          open: false,
          kind: 'quote',
          doc: null,
          mode: 'default',
          asReceipt: false,
        });
        return true;
      }
      if (shareModal.open) {
        setShareModal({ open: false, kind: 'quote', doc: null });
        return true;
      }
      if (quickSetupOpen) {
        setData((prev) =>
          prev.setupCompleted ? prev : { ...prev, setupCompleted: true }
        );
        setQuickSetupOpen(false);
        return true;
      }

      // 2. Close any child modal / photo lightbox (Revenue Summary, Signature Pad, Photo Preview, etc.)
      const closeBtns = document.querySelectorAll<HTMLButtonElement>(
        '[role="dialog"] button[aria-label^="Close" i], button[aria-label="Close photo preview"]'
      );
      if (closeBtns.length > 0) {
        closeBtns[closeBtns.length - 1].click();
        return true;
      }

      // 3. Navigate back from detail / builder screens to the list
      if (screen.type === 'invoice-builder' && screen.invoice) {
        setScreen({ type: 'invoice-detail', invoiceId: screen.invoice.id });
        return true;
      }
      if (screen.type !== 'list') {
        setScreen({ type: 'list' });
        return true;
      }

      // 4. Return to Quotes home tab from another tab before backgrounding the app
      if (activeTab !== 'quotes') {
        setActiveTab('quotes');
        return true;
      }

      return false;
    };

    return () => {
      delete win.__tabtallyHandleBack;
    };
  }, [
    privacyModalOpen,
    disclaimerModalOpen,
    userGuideOpen,
    installModalOpen,
    upgradeModal.open,
    emailModal.open,
    shareModal.open,
    quickSetupOpen,
    screen,
    activeTab,
  ]);

  const handleTriggerNativeInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setDeferredPrompt(null);
      setInstallModalOpen(false);
    }
  };

  const handleClickHeaderCloud = () => {
    if (isOnline && isDriveLinked && cloudStatus === 'needs_refresh') {
      void handleBackupNow();
      return;
    }
    setSettingsSection('sync');
    setActiveTab('settings');
    setScreen({ type: 'list' });
    window.setTimeout(() => {
      document
        .getElementById('google-drive-backup-section')
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
  };

  const handleSyncDriveForPro = async () => {
    if (isDriveLinked) {
      await handleBackupNow();
    } else {
      await handleConnectDrive(false);
    }
    // Check updated state on next tick via ref
    if (getAccessState(dataRef.current).isSubscribed) {
      setUpgradeModal({ open: false });
      notify(
        'success',
        'Desktop Web Pro Unlocked!',
        'Your Android Google Play subscription synced via Google Drive.'
      );
    }
  };

  const activeQuote =
    screen.type === 'quote-detail'
      ? data.quotes.find((q) => q.id === screen.quoteId) || null
      : null;

  const activeInvoice =
    screen.type === 'invoice-detail'
      ? data.invoices.find((i) => i.id === screen.invoiceId) || null
      : null;

  const onboardingChecklist = {
    businessConfigured:
      data.business.name.trim() !== '' &&
      data.business.name !== 'Apex Field Services',
    brandingConfigured: Boolean(
      data.business.logoBase64 ||
        (data.business.docStyle &&
          (data.business.docStyle.template !== 'modern' ||
            data.business.docStyle.accentColor !== '#2563eb' ||
            (data.business.docStyle.defaultLanguage &&
              data.business.docStyle.defaultLanguage !== 'en')))
    ),
    firstDocCreated: usedDocs > 0,
    onOpenQuickSetup: () => setQuickSetupOpen(true),
    onOpenDesignSettings: () => {
      setSettingsSection('templates');
      setActiveTab('settings');
      setScreen({ type: 'list' });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        isPro={access.isSubscribed}
        isTrialActive={access.isTrialActive}
        trialDaysRemaining={access.trialDaysRemaining}
        cloudStatus={isOnline ? cloudStatus : 'offline'}
        isOnline={isOnline}
        canNativeInstall={Boolean(deferredPrompt)}
        onOpenUpgrade={openUpgrade}
        onOpenInstall={() => setInstallModalOpen(true)}
        onClickCloudStatus={handleClickHeaderCloud}
        quoteCount={data.quotes.length}
        unpaidInvoiceCount={unpaidInvoiceCount}
      />

      {!isOnline && (
        <div className="bg-slate-800 text-slate-100 text-xs font-medium py-2 px-4 text-center flex items-center justify-center gap-2">
          <WifiOff className="h-3.5 w-3.5 text-blue-400" />
          <span>
            Offline Mode — All quotes, estimates, invoices, and PDF downloads continue working from your device cache.
          </span>
        </div>
      )}

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-24 md:pb-12">
        {screen.type === 'quote-builder' ? (
          <QuoteBuilder
            mode="quote"
            existingQuote={screen.quote}
            initialDocType={screen.initialDocType}
            initialClient={screen.initialClient}
            clients={data.clients}
            business={data.business}
            serviceCatalog={data.serviceCatalog}
            nextQuoteNumber={`${getDocPrefixes().quote}${data.nextQuoteSeq}`}
            nextEstimateNumber={`${getDocPrefixes().estimate}${data.nextEstimateSeq}`}
            onSave={handleSaveQuote}
            onAddToCatalog={handleAddToCatalog}
            onManageCatalog={() => {
              setSettingsSection('templates');
              setActiveTab('settings');
              setScreen({ type: 'list' });
              window.setTimeout(() => {
                document
                  .getElementById('service-catalog-section')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }, 120);
            }}
            onAddTermSnippet={handleAddTermSnippet}
            onManageTerms={handleManageTerms}
            onCancel={() => setScreen({ type: 'list' })}
          />
        ) : screen.type === 'invoice-builder' ? (
          <QuoteBuilder
            mode="invoice"
            existingQuote={null}
            existingInvoice={screen.invoice}
            initialClient={screen.initialClient}
            clients={data.clients}
            business={data.business}
            serviceCatalog={data.serviceCatalog}
            nextQuoteNumber={`${getDocPrefixes().quote}${data.nextQuoteSeq}`}
            nextEstimateNumber={`${getDocPrefixes().estimate}${data.nextEstimateSeq}`}
            nextInvoiceNumber={`${getDocPrefixes().invoice}${data.nextInvoiceSeq}`}
            onSave={handleSaveQuote}
            onSaveInvoice={handleSaveDirectInvoice}
            onAddToCatalog={handleAddToCatalog}
            onManageCatalog={() => {
              setSettingsSection('templates');
              setActiveTab('settings');
              setScreen({ type: 'list' });
              window.setTimeout(() => {
                document
                  .getElementById('service-catalog-section')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }, 120);
            }}
            onAddTermSnippet={handleAddTermSnippet}
            onManageTerms={handleManageTerms}
            onCancel={() =>
              screen.invoice
                ? setScreen({ type: 'invoice-detail', invoiceId: screen.invoice.id })
                : setScreen({ type: 'list' })
            }
          />
        ) : screen.type === 'quote-detail' && activeQuote ? (
          <QuoteDetail
            quote={activeQuote}
            nextInvoiceNumber={`${getDocPrefixes().invoice}${data.nextInvoiceSeq}`}
            onBack={() => setScreen({ type: 'list' })}
            onEdit={(q) => setScreen({ type: 'quote-builder', quote: q })}
            onDuplicate={handleDuplicateQuote}
            onDelete={handleDeleteQuote}
            onStatusChange={handleQuoteStatusChange}
            onSaveSignature={handleSaveQuoteSignature}
            onDownloadPdf={handleDownloadQuotePdf}
            onShareImage={handleShareQuoteImage}
            onOpenEmail={(q) =>
              setEmailModal({ open: true, kind: 'quote', doc: q })
            }
            onOpenShare={(q) =>
              setShareModal({ open: true, kind: 'quote', doc: q })
            }
            onConvertToInvoice={handleConvertQuoteToInvoice}
            onViewLinkedInvoice={(invId) => {
              setActiveTab('invoices');
              setScreen({ type: 'invoice-detail', invoiceId: invId });
            }}
          />
        ) : screen.type === 'invoice-detail' && activeInvoice ? (
          <InvoiceDetail
            invoice={activeInvoice}
            business={data.business}
            onBack={() => setScreen({ type: 'list' })}
            onEdit={(inv) => setScreen({ type: 'invoice-builder', invoice: inv })}
            onDuplicate={handleDuplicateInvoice}
            onTogglePaid={handleToggleInvoicePaid}
            onUpdateInvoice={handleUpdateInvoice}
            onDelete={handleDeleteInvoice}
            onDownloadPdf={(inv) => handleDownloadInvoicePdf(inv, false)}
            onDownloadReceipt={(inv) => handleDownloadInvoicePdf(inv, true)}
            onShareImage={handleShareInvoiceImage}
            onOpenEmail={(inv) =>
              setEmailModal({
                open: true,
                kind: 'invoice',
                doc: inv,
                mode: 'default',
                asReceipt: false,
              })
            }
            onOpenEmailReceipt={(inv) =>
              setEmailModal({
                open: true,
                kind: 'invoice',
                doc: inv,
                mode: 'receipt',
                asReceipt: true,
              })
            }
            onOpenReminder={(inv) =>
              setEmailModal({
                open: true,
                kind: 'invoice',
                doc: inv,
                mode: 'reminder',
                asReceipt: false,
              })
            }
            onOpenShare={(inv) =>
              setShareModal({ open: true, kind: 'invoice', doc: inv })
            }
            onViewSourceQuote={(qId) => {
              setActiveTab('quotes');
              setScreen({ type: 'quote-detail', quoteId: qId });
            }}
            onOpenDisclaimer={() => setDisclaimerModalOpen(true)}
            onGoToPaymentSettings={() => {
              setSettingsSection('payments');
              setActiveTab('settings');
              setScreen({ type: 'list' });
              window.setTimeout(() => {
                document
                  .getElementById('payment-methods-section')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }, 120);
            }}
            onAddTermSnippet={handleAddTermSnippet}
            onManageTerms={handleManageTerms}
          />
        ) : activeTab === 'quotes' ? (
          <QuotesListView
            quotes={data.quotes}
            currency={data.business.currency}
            isPro={access.isSubscribed}
            isTrialActive={access.isTrialActive}
            trialDaysRemaining={access.trialDaysRemaining}
            onboarding={onboardingChecklist}
            onCreateNew={(docType) => handleStartNewQuote(docType)}
            onOpenQuote={(q) => setScreen({ type: 'quote-detail', quoteId: q.id })}
            onDownloadPdf={handleDownloadQuotePdf}
            onOpenEmail={(q) =>
              setEmailModal({
                open: true,
                kind: 'quote',
                doc: q,
                mode: 'default',
                asReceipt: false,
              })
            }
            onOpenUpgrade={openUpgrade}
          />
        ) : activeTab === 'invoices' ? (
          <InvoicesListView
            invoices={data.invoices}
            currency={data.business.currency}
            onCreateInvoice={() => handleStartNewInvoice()}
            onGenerateNextRecurring={handleGenerateNextRecurringInvoice}
            onExportCsv={handleExportInvoicesCsv}
            onOpenInvoice={(inv) =>
              setScreen({ type: 'invoice-detail', invoiceId: inv.id })
            }
            onTogglePaid={handleToggleInvoicePaid}
            onDownloadPdf={(inv) => handleDownloadInvoicePdf(inv, false)}
            onOpenEmail={(inv) =>
              setEmailModal({
                open: true,
                kind: 'invoice',
                doc: inv,
                mode: 'default',
                asReceipt: false,
              })
            }
            onOpenDisclaimer={() => setDisclaimerModalOpen(true)}
            onNotify={notify}
            onGoToQuotes={() => handleSelectTab('quotes')}
          />
        ) : activeTab === 'clients' ? (
          <ClientsView
            clients={data.clients}
            quotes={data.quotes}
            invoices={data.invoices}
            onSaveClient={handleSaveClient}
            onDeleteClient={handleDeleteClient}
            onStartQuoteForClient={(client) => handleStartNewQuote('Quote', client)}
          />
        ) : (
          <SettingsView
            isPro={access.hasFullAccess}
            access={access}
            playPriceLabel={playPriceLabel}
            business={data.business}
            serviceCatalog={data.serviceCatalog}
            googleDrive={data.googleDrive}
            cloudStatus={isOnline ? cloudStatus : 'offline'}
            cloudError={cloudError}
            isDriveConnected={isDriveConnected}
            isDriveLinked={isDriveLinked}
            isOnline={isOnline}
            backupSizeKb={backupSizeKb}
            activeSection={settingsSection}
            onChangeSection={setSettingsSection}
            onUpdateBusiness={handleUpdateBusiness}
            onUpdateServiceCatalog={handleUpdateServiceCatalog}
            onUpdateGoogleDrive={handleUpdateGoogleDrive}
            onConnectDrive={() => handleConnectDrive(false)}
            onSwitchDriveAccount={() => handleConnectDrive(true)}
            onDisconnectDrive={handleDisconnectDrive}
            onBackupNow={handleBackupNow}
            onRestoreFromDrive={handleRestoreFromDrive}
            onExportJson={handleExportJson}
            onImportJson={handleImportJson}
            onResetSampleData={handleResetSampleData}
            onEraseAllLocalData={handleEraseAllLocalData}
            onOpenUpgrade={openUpgrade}
            onOpenInstall={() => setInstallModalOpen(true)}
            onOpenUserGuide={() => setUserGuideOpen(true)}
            onOpenQuickSetup={() => setQuickSetupOpen(true)}
            onOpenDisclaimer={() => setDisclaimerModalOpen(true)}
            onOpenPrivacyPolicy={() => setPrivacyModalOpen(true)}
            onNotify={notify}
          />
        )}
      </main>

      {/* Subtle Brand Footer */}
      <footer className="border-t border-slate-200/80 bg-white/70 py-4 px-4 text-center text-xs text-slate-500 mb-16 md:mb-0">
        <div className="mx-auto max-w-6xl flex flex-wrap items-center justify-center sm:justify-between gap-2">
          <span>TabTally Quote &amp; Invoice &bull; Quotes, Estimates &amp; Invoices</span>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              id="footer-user-guide-btn"
              onClick={() => setUserGuideOpen(true)}
              className="font-medium text-slate-500 hover:text-slate-800 hover:underline"
            >
              User Guide
            </button>
            <button
              type="button"
              id="footer-privacy-btn"
              onClick={() => setPrivacyModalOpen(true)}
              className="font-medium text-slate-500 hover:text-slate-800 hover:underline"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              id="footer-disclaimer-btn"
              onClick={() => setDisclaimerModalOpen(true)}
              className="font-medium text-slate-500 hover:text-slate-800 hover:underline"
            >
              Disclaimer &amp; Terms
            </button>
            <a
              href="https://tabtallystudio.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:text-blue-800 hover:underline"
            >
              By TabTally Studio
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </footer>

      <MobileBottomNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        unpaidInvoiceCount={unpaidInvoiceCount}
      />

      <SendEmailModal
        isOpen={emailModal.open}
        kind={emailModal.kind}
        doc={emailModal.doc}
        mode={emailModal.mode}
        asReceipt={emailModal.asReceipt}
        business={data.business}
        isPro={access.hasFullAccess}
        onClose={() =>
          setEmailModal({
            open: false,
            kind: 'quote',
            doc: null,
            mode: 'default',
            asReceipt: false,
          })
        }
        onSent={handleEmailSent}
        onOpenDisclaimer={() => setDisclaimerModalOpen(true)}
      />

      <ShareMessageModal
        isOpen={shareModal.open}
        kind={shareModal.kind}
        doc={shareModal.doc}
        business={data.business}
        isPro={access.hasFullAccess}
        onClose={() => setShareModal({ open: false, kind: 'quote', doc: null })}
        onShared={(msg) => notify('success', 'Ready to Share', msg)}
      />

      <QuickSetupModal
        isOpen={quickSetupOpen}
        business={data.business}
        isFirstRun={data.setupCompleted === false}
        onComplete={(result: QuickSetupResult) => {
          const now = new Date().toISOString();
          setData((prev) => {
            const nextBusiness: BusinessProfile = {
              ...prev.business,
              name: result.name,
              phone: result.phone,
              email: result.email,
              taxNumber: result.taxNumber,
              currency: result.currency,
              taxLabel: result.taxLabel,
              taxRate: result.taxRate,
              taxInclusive: result.taxInclusive,
              docStyle: {
                ...DEFAULT_DOCUMENT_STYLE,
                ...(prev.business.docStyle || {}),
                defaultLanguage: result.defaultLanguage,
              },
            };
            const nextQuotes = prev.quotes.map((q) =>
              q.isSample
                ? {
                    ...q,
                    currency: result.currency,
                    taxLabel: result.taxLabel,
                    taxRate: result.taxRate,
                    taxInclusive: result.taxInclusive,
                    language: result.defaultLanguage,
                  }
                : q
            );
            const nextInvoices = prev.invoices.map((inv) =>
              inv.isSample
                ? {
                    ...inv,
                    currency: result.currency,
                    taxLabel: result.taxLabel,
                    taxRate: result.taxRate,
                    taxInclusive: result.taxInclusive,
                    language: result.defaultLanguage,
                  }
                : inv
            );
            const nextData: AppData = {
              ...prev,
              setupCompleted: true,
              business: nextBusiness,
              businessUpdatedAt: now,
              quotes: nextQuotes,
              invoices: nextInvoices,
            };
            scheduleSilentAutoBackup(nextData);
            return nextData;
          });
          setQuickSetupOpen(false);
          notify(
            'success',
            'Business Setup Saved!',
            `${result.currency} • ${
              result.taxRate > 0
                ? `${result.taxLabel} ${result.taxRate}% (${
                    result.taxInclusive ? 'Included in prices' : 'Added on top'
                  })`
                : 'No Tax (0%)'
            }`
          );
        }}
        onSkip={() => {
          setData((prev) =>
            prev.setupCompleted ? prev : { ...prev, setupCompleted: true }
          );
          setQuickSetupOpen(false);
        }}
      />

      <UserGuideModal
        isOpen={userGuideOpen}
        onClose={() => setUserGuideOpen(false)}
      />

      <DisclaimerModal
        isOpen={disclaimerModalOpen}
        onClose={() => setDisclaimerModalOpen(false)}
      />

      <PrivacyPolicyModal
        isOpen={privacyModalOpen}
        onClose={() => setPrivacyModalOpen(false)}
      />

      <UpgradeModal
        isOpen={upgradeModal.open}
        reason={upgradeModal.reason}
        access={access}
        playPriceLabel={playPriceLabel}
        isDriveLinked={isDriveLinked}
        onClose={() => setUpgradeModal({ open: false })}
        onUnlockPro={handleUnlockPro}
        onSubscribePlay={handleSubscribePlay}
        onRestorePlay={handleRestorePlay}
        onManagePlay={handleManagePlay}
        onSyncDriveForPro={handleSyncDriveForPro}
      />

      <InstallModal
        isOpen={installModalOpen}
        onClose={() => setInstallModalOpen(false)}
        canNativeInstall={Boolean(deferredPrompt)}
        isStandalone={isStandalone}
        onTriggerNativeInstall={handleTriggerNativeInstall}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
