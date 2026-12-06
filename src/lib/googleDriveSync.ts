import { UserProgressState } from '../types';
import { mergeProgressStates } from './syncMerge';

const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
const SYNC_FILENAME = 'grace-fficm-sba-progress.json';

interface TokenClient {
  requestAccessToken: (opts?: { prompt?: string }) => void;
}

interface GoogleAccountsOauth2 {
  initTokenClient: (config: {
    client_id: string;
    scope: string;
    callback: (resp: { access_token?: string; error?: string; expires_in?: number }) => void;
    error_callback?: (err: { type?: string; message?: string }) => void;
  }) => TokenClient;
  revoke: (token: string, done?: () => void) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: GoogleAccountsOauth2;
      };
    };
  }
}

let gisLoadPromise: Promise<void> | null = null;
let cachedToken: string | null = null;
let tokenExpiresAt = 0;

const TOKEN_STORAGE_KEY = 'grace_fficm_gdrive_connected';

export function isDrivePreviouslyConnected(): boolean {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function setDriveConnectedFlag(connected: boolean): void {
  try {
    if (connected) localStorage.setItem(TOKEN_STORAGE_KEY, 'true');
    else localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function loadGisScript(): Promise<void> {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'));
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  if (gisLoadPromise) return gisLoadPromise;

  gisLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]',
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Offline or GIS blocked')), {
        once: true,
      });
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gisLoadPromise = null;
      reject(new Error('Could not load Google Sign-In script (offline?)'));
    };
    document.head.appendChild(script);
  });

  return gisLoadPromise;
}

export function requestAccessToken(clientId: string, prompt: '' | 'consent' = 'consent'): Promise<string> {
  return new Promise(async (resolve, reject) => {
    if (!clientId.trim()) {
      reject(new Error('No Google OAuth Client ID configured.'));
      return;
    }
    if (cachedToken && Date.now() < tokenExpiresAt - 60_000) {
      resolve(cachedToken);
      return;
    }
    try {
      await loadGisScript();
    } catch (err) {
      reject(err);
      return;
    }

    const oauth2 = window.google?.accounts?.oauth2;
    if (!oauth2) {
      reject(new Error('Google Identity Services unavailable.'));
      return;
    }

    const tokenClient = oauth2.initTokenClient({
      client_id: clientId.trim(),
      scope: DRIVE_SCOPE,
      callback: (resp) => {
        if (resp.error || !resp.access_token) {
          reject(new Error(resp.error ?? 'Google authorisation was cancelled.'));
          return;
        }
        cachedToken = resp.access_token;
        tokenExpiresAt = Date.now() + (resp.expires_in ?? 3600) * 1000;
        setDriveConnectedFlag(true);
        resolve(resp.access_token);
      },
      error_callback: (err) => {
        reject(new Error(err.message ?? err.type ?? 'Google Sign-In popup error'));
      },
    });

    tokenClient.requestAccessToken({ prompt });
  });
}

async function findSyncFileId(token: string): Promise<string | null> {
  const url =
    'https://www.googleapis.com/drive/v3/files?' +
    new URLSearchParams({
      spaces: 'appDataFolder',
      q: `name='${SYNC_FILENAME}' and trashed=false`,
      fields: 'files(id, name, modifiedTime)',
    }).toString();

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 401) {
    cachedToken = null;
    throw new Error('TOKEN_EXPIRED');
  }
  if (!res.ok) throw new Error(`Drive search failed (${res.status})`);
  const data = (await res.json()) as { files?: Array<{ id: string }> };
  return data.files?.[0]?.id ?? null;
}

async function downloadSyncFile(token: string, fileId: string): Promise<Partial<UserProgressState>> {
  const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 401) {
    cachedToken = null;
    throw new Error('TOKEN_EXPIRED');
  }
  if (!res.ok) throw new Error(`Drive download failed (${res.status})`);
  return (await res.json()) as Partial<UserProgressState>;
}

async function uploadSyncFile(
  token: string,
  existingFileId: string | null,
  state: UserProgressState,
): Promise<string> {
  const boundary = '-------grace_fficm_sync_boundary';
  const metadata = existingFileId
    ? { name: SYNC_FILENAME }
    : { name: SYNC_FILENAME, parents: ['appDataFolder'] };

  const body =
    `--${boundary}\r\n` +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    JSON.stringify(metadata) +
    `\r\n--${boundary}\r\n` +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    JSON.stringify(state) +
    `\r\n--${boundary}--`;

  const baseUrl = existingFileId
    ? `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(existingFileId)}?uploadType=multipart`
    : 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart';

  const res = await fetch(baseUrl, {
    method: existingFileId ? 'PATCH' : 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': `multipart/related; boundary="${boundary}"`,
    },
    body,
  });
  if (res.status === 401) {
    cachedToken = null;
    throw new Error('TOKEN_EXPIRED');
  }
  if (!res.ok) throw new Error(`Drive upload failed (${res.status})`);
  const data = (await res.json()) as { id: string };
  return data.id;
}

export async function syncWithGoogleDrive(
  clientId: string,
  localState: UserProgressState,
  interactive = false,
): Promise<{ merged: UserProgressState; syncedAt: string }> {
  const token = await requestAccessToken(clientId, interactive ? 'consent' : '');
  const fileId = await findSyncFileId(token);

  let merged = localState;
  if (fileId) {
    const remote = await downloadSyncFile(token, fileId);
    merged = mergeProgressStates(localState, remote);
  }
  await uploadSyncFile(token, fileId, merged);
  return { merged, syncedAt: new Date().toISOString() };
}

export function disconnectGoogleDrive(): void {
  if (cachedToken && window.google?.accounts?.oauth2) {
    try {
      window.google.accounts.oauth2.revoke(cachedToken);
    } catch {
      // ignore revoke errors
    }
  }
  cachedToken = null;
  tokenExpiresAt = 0;
  setDriveConnectedFlag(false);
}
