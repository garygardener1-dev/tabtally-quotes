import type { BackupPayload } from '../types';
import { validateBackupPayload } from './storage';
import { authorizeNativeGoogleDrive, isNativeAndroid } from './nativeShare';

export const BACKUP_FILENAME = 'tabtally-quotes-backup.json';
export const DRIVE_APPDATA_SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
export const DEFAULT_GOOGLE_CLIENT_ID =
  '552122589767-7a14itns7khlciamrklff3o74n4g73l0.apps.googleusercontent.com';

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            hint?: string;
            callback: (response: {
              access_token?: string;
              expires_in?: number;
              error?: string;
              error_description?: string;
            }) => void;
            error_callback?: (error: { type?: string; message?: string }) => void;
          }) => {
            requestAccessToken: (overrideConfig?: {
              prompt?: string;
              hint?: string;
            }) => void;
          };
          revoke: (accessToken: string, done?: () => void) => void;
        };
      };
    };
  }
}

export interface DriveSession {
  accessToken: string;
  expiresAt: number;
}

const DRIVE_SESSION_STORAGE_KEY = 'tabtally_drive_session_v1';

export function loadSavedDriveSession(): DriveSession | null {
  try {
    const raw = localStorage.getItem(DRIVE_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DriveSession>;
    if (
      typeof parsed.accessToken === 'string' &&
      parsed.accessToken.length > 0 &&
      typeof parsed.expiresAt === 'number' &&
      parsed.expiresAt > Date.now()
    ) {
      return {
        accessToken: parsed.accessToken,
        expiresAt: parsed.expiresAt,
      };
    }
    localStorage.removeItem(DRIVE_SESSION_STORAGE_KEY);
    return null;
  } catch {
    return null;
  }
}

export function saveDriveSession(session: DriveSession | null): void {
  try {
    if (!session) {
      localStorage.removeItem(DRIVE_SESSION_STORAGE_KEY);
      return;
    }
    localStorage.setItem(DRIVE_SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage errors
  }
}

export function clearSavedDriveSession(): void {
  saveDriveSession(null);
}

export interface DriveFileMeta {
  id: string;
  name: string;
  modifiedTime?: string;
  size?: string;
}

export function getEffectiveGoogleClientId(customClientId?: string): string {
  const custom = (customClientId || '').trim();
  if (custom) return custom;
  const envId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();
  if (envId) return envId;
  return DEFAULT_GOOGLE_CLIENT_ID;
}

export function isGisLoaded(): boolean {
  return Boolean(window.google?.accounts?.oauth2?.initTokenClient);
}

export interface GoogleDriveTokenOptions {
  hint?: string | null;
  clearToken?: string | null;
  silentOnly?: boolean;
}

/**
 * Prompts the user via native Android Play Services AuthorizationClient (on Android APK)
 * or Google Identity Services (on Web/PWA) to authorize the Drive AppData scope.
 */
export function requestGoogleDriveToken(
  clientId: string,
  promptMode: '' | 'consent' | 'select_account' = '',
  options?: GoogleDriveTokenOptions
): Promise<DriveSession> {
  return new Promise((resolve, reject) => {
    if (!navigator.onLine) {
      reject(new Error('You are currently offline. Connect to the internet to sign in with Google.'));
      return;
    }

    if (isNativeAndroid()) {
      authorizeNativeGoogleDrive({
        clearToken: options?.clearToken || undefined,
        silentOnly: Boolean(options?.silentOnly),
      })
        .then((result) => {
          if (!result?.accessToken) {
            reject(new Error('Google Sign-In did not return an access token.'));
            return;
          }
          const expiresInSec = Number(result.expiresIn) || 3500;
          resolve({
            accessToken: result.accessToken,
            expiresAt: Date.now() + (expiresInSec - 60) * 1000,
          });
        })
        .catch((err) => {
          reject(
            err instanceof Error
              ? err
              : new Error(typeof err === 'string' ? err : 'Android Google Sign-In failed.')
          );
        });
      return;
    }

    if (!clientId.trim()) {
      reject(
        new Error(
          'Google Client ID is not configured. Paste your OAuth 2.0 Web Client ID in Settings or set VITE_GOOGLE_CLIENT_ID.'
        )
      );
      return;
    }

    if (!isGisLoaded()) {
      reject(
        new Error(
          'Google Identity Services script has not loaded yet. Please check your connection or disable script blockers and try again.'
        )
      );
      return;
    }

    try {
      const cleanHint =
        promptMode === 'select_account'
          ? undefined
          : options?.hint?.trim() || undefined;

      const tokenClient = window.google!.accounts!.oauth2!.initTokenClient({
        client_id: clientId.trim(),
        scope: DRIVE_APPDATA_SCOPE,
        ...(cleanHint ? { hint: cleanHint } : {}),
        callback: (response) => {
          if (response.error) {
            reject(
              new Error(
                response.error_description ||
                  `Google Sign-In failed (${response.error}).`
              )
            );
            return;
          }
          if (!response.access_token) {
            reject(new Error('Google Sign-In did not return an access token.'));
            return;
          }
          const expiresInSec = Number(response.expires_in) || 3500;
          resolve({
            accessToken: response.access_token,
            expiresAt: Date.now() + (expiresInSec - 60) * 1000,
          });
        },
        error_callback: (err) => {
          if (err?.type === 'popup_closed') {
            reject(new Error('Google Sign-In popup was closed before completing authorization.'));
          } else if (err?.type === 'popup_failed_to_open') {
            reject(new Error('Sign-In popup was blocked by the browser. Please allow popups for this site.'));
          } else {
            reject(new Error(err?.message || 'Google Sign-In could not be completed.'));
          }
        },
      });

      tokenClient.requestAccessToken({
        prompt: promptMode,
        ...(cleanHint ? { hint: cleanHint } : {}),
      });
    } catch (err) {
      reject(
        err instanceof Error
          ? err
          : new Error('Failed to initialize Google Identity Services client.')
      );
    }
  });
}

/**
 * Best-effort lookup of the linked Google account's email using the existing drive.appdata token.
 * Used to display the linked account and pass `hint` on Web reconnects so Google skips the account picker.
 */
export async function fetchDriveUserEmail(accessToken: string): Promise<string | null> {
  try {
    const response = await fetch(
      'https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)',
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );
    if (!response.ok) return null;
    const body = (await response.json()) as {
      user?: { emailAddress?: string };
    };
    const email = body?.user?.emailAddress?.trim();
    return email || null;
  } catch {
    return null;
  }
}

export function revokeGoogleDriveToken(accessToken: string | null): void {
  if (!accessToken) return;
  try {
    if (isNativeAndroid()) {
      if (navigator.onLine) {
        fetch(
          `https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(accessToken)}`,
          { method: 'POST' }
        ).catch(() => {
          // Ignore revoke errors
        });
      }
      return;
    }
    window.google?.accounts?.oauth2?.revoke(accessToken, () => {
      // Token revoked
    });
  } catch {
    // Ignore revoke errors if offline
  }
}

async function handleDriveResponse(response: Response): Promise<Response> {
  if (response.ok) return response;
  if (response.status === 401) {
    throw new Error('GOOGLE_TOKEN_EXPIRED');
  }
  let detail = `HTTP ${response.status}`;
  try {
    const body = await response.json();
    if (body?.error?.message) {
      detail = body.error.message;
    }
  } catch {
    // ignore json parse failure
  }
  throw new Error(`Google Drive API error: ${detail}`);
}

/**
 * Finds tabtally-quotes-backup.json inside the user's hidden Google Drive appDataFolder.
 */
export async function findDriveBackupFile(
  accessToken: string
): Promise<DriveFileMeta | null> {
  const query = encodeURIComponent(`name='${BACKUP_FILENAME}' and trashed=false`);
  const url = `https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=${query}&fields=files(id,name,modifiedTime,size)&orderBy=modifiedTime desc&pageSize=5`;

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  await handleDriveResponse(response);
  const data = (await response.json()) as { files?: DriveFileMeta[] };
  if (!data.files || data.files.length === 0) {
    return null;
  }
  return data.files[0];
}

/**
 * Creates or overwrites tabtally-quotes-backup.json in the hidden Google Drive appDataFolder.
 */
export async function uploadDriveBackup(
  accessToken: string,
  payload: BackupPayload
): Promise<{ fileId: string; modifiedTime: string; sizeKb: number }> {
  const jsonBody = JSON.stringify(payload);
  const sizeKb = Math.max(1, Math.round((new Blob([jsonBody]).size / 1024) * 10) / 10);

  const existing = await findDriveBackupFile(accessToken);

  if (existing) {
    // Overwrite existing backup file using simple media upload PATCH
    const updateUrl = `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(
      existing.id
    )}?uploadType=media&fields=id,name,modifiedTime`;

    const response = await fetch(updateUrl, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json; charset=UTF-8',
      },
      body: jsonBody,
    });

    await handleDriveResponse(response);
    const updated = (await response.json()) as DriveFileMeta;
    return {
      fileId: updated.id,
      modifiedTime: updated.modifiedTime || new Date().toISOString(),
      sizeKb,
    };
  }

  // Create new file inside appDataFolder using multipart/related upload
  const boundary = `tabtally_boundary_${Date.now()}`;
  const metadata = JSON.stringify({
    name: BACKUP_FILENAME,
    mimeType: 'application/json',
    parents: ['appDataFolder'],
  });

  const multipartBody = [
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    metadata,
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    jsonBody,
    `--${boundary}--`,
  ].join('\r\n');

  const createUrl =
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,modifiedTime';

  const response = await fetch(createUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body: multipartBody,
  });

  await handleDriveResponse(response);
  const created = (await response.json()) as DriveFileMeta;
  return {
    fileId: created.id,
    modifiedTime: created.modifiedTime || new Date().toISOString(),
    sizeKb,
  };
}

/**
 * Downloads and validates tabtally-quotes-backup.json from the hidden Google Drive appDataFolder.
 */
export async function downloadDriveBackup(
  accessToken: string
): Promise<{ payload: BackupPayload; modifiedTime: string }> {
  const existing = await findDriveBackupFile(accessToken);
  if (!existing) {
    throw new Error(
      'No TabTally backup file was found in your Google Drive App Data folder yet. Click "Back Up Now" on your original device first.'
    );
  }

  const downloadUrl = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
    existing.id
  )}?alt=media`;

  const response = await fetch(downloadUrl, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  await handleDriveResponse(response);
  const rawJson = await response.json();
  const payload = validateBackupPayload(rawJson);

  return {
    payload,
    modifiedTime: existing.modifiedTime || payload.exportedAt,
  };
}

/**
 * 2-Way Smart Sync: downloads any existing Google Drive backup, merges quotes/invoices/clients
 * by ID + timestamp so documents created on either phone or desktop are never lost,
 * and uploads the merged state back to Google Drive.
 */
export async function smartSyncWithDrive(
  accessToken: string,
  localPayload: BackupPayload
): Promise<{
  mergedPayload: BackupPayload;
  modifiedTime: string;
  sizeKb: number;
  stats: import('../utils/syncMerge').MergeStats;
}> {
  const { mergeBackups } = await import('../utils/syncMerge');
  const existing = await findDriveBackupFile(accessToken);

  if (!existing) {
    const uploaded = await uploadDriveBackup(accessToken, localPayload);
    return {
      mergedPayload: localPayload,
      modifiedTime: uploaded.modifiedTime,
      sizeKb: uploaded.sizeKb,
      stats: {
        pulledNewQuotes: 0,
        pulledNewInvoices: 0,
        pulledUpdatedDocs: 0,
        removedDeletedDocs: 0,
        pushedLocalDocs: localPayload.quotes.length + localPayload.invoices.length,
      },
    };
  }

  const downloadUrl = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
    existing.id
  )}?alt=media`;
  const response = await fetch(downloadUrl, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  await handleDriveResponse(response);
  const rawJson = await response.json();
  const remotePayload = validateBackupPayload(rawJson);

  const { merged, stats } = mergeBackups(localPayload, remotePayload);
  const uploaded = await uploadDriveBackup(accessToken, merged);

  return {
    mergedPayload: merged,
    modifiedTime: uploaded.modifiedTime,
    sizeKb: uploaded.sizeKb,
    stats,
  };
}
