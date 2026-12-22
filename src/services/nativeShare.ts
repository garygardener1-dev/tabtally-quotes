import { Capacitor, registerPlugin } from '@capacitor/core';

interface NativeFileSharePlugin {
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
}

const NativeFileShare = registerPlugin<NativeFileSharePlugin>('NativeFileShare');

export function isNativeAndroid(): boolean {
  return Capacitor.isNativePlatform();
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
