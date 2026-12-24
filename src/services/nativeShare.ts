import { Capacitor, registerPlugin } from '@capacitor/core';

export interface NativeCapturedPhoto {
  cancelled: boolean;
  base64?: string;
  width?: number;
  height?: number;
  sizeKb?: number;
}

export interface NativeGoogleAuthResult {
  accessToken: string;
  expiresIn?: number;
}

interface NativeFileSharePlugin {
  capturePhoto(options?: { maxDimension?: number }): Promise<NativeCapturedPhoto>;
  shareFile(options: {
    filename: string;
    base64Data: string;
    mimeType: string;
    title?: string;
  }): Promise<void>;
  emailFile(options: {
    to: string;
    subject: string;
    body: string;
    filename?: string;
    base64Data?: string;
    mimeType?: string;
  }): Promise<void>;
  shareText(options: { text: string; title?: string }): Promise<void>;
  authorizeGoogleDrive(options?: {
    clearToken?: string;
    silentOnly?: boolean;
  }): Promise<NativeGoogleAuthResult>;
}

const NativeFileShare = registerPlugin<NativeFileSharePlugin>('NativeFileShare');

export function isNativeAndroid(): boolean {
  return Capacitor.isNativePlatform();
}

export async function captureNativePhoto(
  maxDimension = 900
): Promise<NativeCapturedPhoto> {
  return NativeFileShare.capturePhoto({ maxDimension });
}

export async function shareNativeFile(options: {
  filename: string;
  base64Data: string;
  mimeType: string;
  title?: string;
}): Promise<void> {
  await NativeFileShare.shareFile(options);
}

export async function emailNativeFile(options: {
  to: string;
  subject: string;
  body: string;
  filename?: string;
  base64Data?: string;
  mimeType?: string;
}): Promise<void> {
  await NativeFileShare.emailFile(options);
}

export async function shareNativeText(options: {
  text: string;
  title?: string;
}): Promise<void> {
  await NativeFileShare.shareText(options);
}

export async function authorizeNativeGoogleDrive(options?: {
  clearToken?: string;
  silentOnly?: boolean;
}): Promise<NativeGoogleAuthResult> {
  return NativeFileShare.authorizeGoogleDrive(options || {});
}
