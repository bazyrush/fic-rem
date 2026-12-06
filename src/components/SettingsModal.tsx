import React, { useEffect, useRef, useState } from 'react';
import {
  Cloud,
  CloudOff,
  Download,
  FileSpreadsheet,
  HelpCircle,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import {
  buildProgressExportPayload,
  buildTrackerCsv,
  parseImportedProgressJson,
  triggerDownload,
} from '../lib/exportUtils';
import { ThemePreference } from '../types';
import { ByronAvatar, RemiAvatar } from './Mascots';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ open, onClose }) => {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const {
    syllabus,
    cases,
    state,
    topicMetrics,
    syncStatus,
    updateSettings,
    importAndMerge,
    resetAllProgress,
    connectAndSyncDrive,
    triggerDriveSync,
    disconnectDrive,
  } = useAppStore();

  const [feedback, setFeedback] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  // Open/close native modal <dialog> via showModal()
  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open && !dlg.open) {
      dlg.showModal();
    } else if (!open && dlg.open) {
      dlg.close();
    }
  }, [open]);

  // Mandatory fallback for browsers without <dialog closedby="any"> support (modern-web-guidance)
  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;

    const onCloseEvent = () => onClose();
    dlg.addEventListener('close', onCloseEvent);

    const onBackdropClick = (event: MouseEvent) => {
      if ('closedBy' in HTMLDialogElement.prototype) return;
      if (event.target !== dlg) return;
      const rect = dlg.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) dlg.close();
    };
    dlg.addEventListener('click', onBackdropClick);

    return () => {
      dlg.removeEventListener('close', onCloseEvent);
      dlg.removeEventListener('click', onBackdropClick);
    };
  }, [onClose]);

  const handleExportJson = () => {
    const payload = buildProgressExportPayload(state);
    const stamp = new Date().toISOString().slice(0, 10);
    triggerDownload(`grace-fficm-sba-backup-${stamp}.json`, payload, 'application/json');
    setFeedback('Exported JSON progress backup.');
  };

  const handleExportCsv = () => {
    const csv = buildTrackerCsv(syllabus, cases, state, topicMetrics);
    const stamp = new Date().toISOString().slice(0, 10);
    triggerDownload(`grace-fficm-syllabus-tracker-${stamp}.csv`, csv, 'text/csv;charset=utf-8');
    setFeedback('Exported Excel-compatible CSV tracker.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const txt = await file.text();
      const parsed = parseImportedProgressJson(txt);
      importAndMerge(parsed);
      setFeedback('Progress merged cleanly with your existing local data!');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to import file.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby="settings-dialog-title"
      className="app-dialog w-full"
    >
      <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4 dark:border-slate-700">
        <div className="flex items-center gap-3">
          {state.settings.doggoMode && <RemiAvatar mood="happy" size={38} />}
          <div>
            <h1 id="settings-dialog-title" className="text-lg font-bold">
              Settings, Sync &amp; Comfort
            </h1>
            <p className="text-xs text-stone-500 dark:text-slate-400">
              Personalised for {state.settings.userName}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          className="touch-target rounded-lg p-2 text-stone-500 hover:bg-stone-100 dark:text-slate-400 dark:hover:bg-slate-700"
          aria-label="Close settings"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="max-h-[75dvh] space-y-6 overflow-y-auto px-5 py-5 text-sm">
        {feedback && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-lg border border-teal-300 bg-teal-50 px-3 py-2 text-xs font-medium text-teal-900 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-200"
          >
            {feedback}
          </div>
        )}

        {/* Section 1: ADHD & Personalisation */}
        <section className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-slate-400">
            ADHD Focus &amp; Personalisation
          </h2>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="theme-select" className="mb-1 block text-xs font-medium">
                Appearance Theme
              </label>
              <select
                id="theme-select"
                value={state.settings.theme}
                onChange={(e) => updateSettings({ theme: e.target.value as ThemePreference })}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800"
              >
                <option value="light">Warm Paper Light (Low Glare)</option>
                <option value="dark">Calm Night Dark</option>
                <option value="system">Match Device System</option>
              </select>
            </div>

            <div>
              <label htmlFor="display-name-input" className="mb-1 block text-xs font-medium">
                Trainee Name
              </label>
              <input
                id="display-name-input"
                type="text"
                value={state.settings.userName}
                onChange={(e) => updateSettings({ userName: e.target.value })}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800"
              />
            </div>
          </div>

          <div className="space-y-2.5 pt-1">
            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-stone-200 p-3 dark:border-slate-700">
              <input
                type="checkbox"
                checked={state.settings.readingComfort}
                onChange={(e) => updateSettings({ readingComfort: e.target.checked })}
                className="mt-0.5 h-4 w-4"
              />
              <div>
                <span className="font-medium">Reading Comfort Mode</span>
                <p className="text-xs text-stone-500 dark:text-slate-400">
                  Slightly larger text and wider line spacing to ease scanning long clinical vignettes.
                </p>
              </div>
            </label>

            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-stone-200 p-3 dark:border-slate-700">
              <input
                type="checkbox"
                checked={state.settings.doggoMode}
                onChange={(e) => updateSettings({ doggoMode: e.target.checked })}
                className="mt-0.5 h-4 w-4"
              />
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium">Remi &amp; Byron Companions</span>
                  {state.settings.doggoMode && <ByronAvatar size={22} />}
                </div>
                <p className="text-xs text-stone-500 dark:text-slate-400">
                  Show Remi (Rhodesian Ridgeback) and occasional Byron (Border Terrier) encouragements.
                </p>
              </div>
            </label>

            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-stone-200 p-3 dark:border-slate-700">
              <input
                type="checkbox"
                checked={state.settings.hideHighFrcaByDefault}
                onChange={(e) => updateSettings({ hideHighFrcaByDefault: e.target.checked })}
                className="mt-0.5 h-4 w-4"
              />
              <div>
                <span className="font-medium">De-emphasise High-FRCA Topics by Default</span>
                <p className="text-xs text-stone-500 dark:text-slate-400">
                  Start the Syllabus Tracker with High-FRCA overlap topics tucked away so you focus on FICM-unique gaps.
                </p>
              </div>
            </label>

            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-stone-200 p-3 dark:border-slate-700">
              <input
                type="checkbox"
                checked={state.settings.prioritizeFicmUnique}
                onChange={(e) => updateSettings({ prioritizeFicmUnique: e.target.checked })}
                className="mt-0.5 h-4 w-4"
              />
              <div>
                <span className="font-medium">Weight FICM-Unique Topics Higher in Readiness Queue</span>
                <p className="text-xs text-stone-500 dark:text-slate-400">
                  Applies a 1.45× priority boost to FICM-unique topics and 0.55× to High-FRCA topics.
                </p>
              </div>
            </label>
          </div>
        </section>

        {/* Section 2: Automated Google Drive Background Sync */}
        <section className="space-y-3 border-t border-stone-200 pt-4 dark:border-slate-700">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-slate-400">
              Automated Google Drive Sync (Windows ARM ↔ Android)
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium dark:bg-slate-700">
              {syncStatus.state === 'synced' ? (
                <Cloud className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
              ) : (
                <CloudOff className="h-3.5 w-3.5 text-stone-500" />
              )}
              {syncStatus.message}
            </span>
          </div>

          <div>
            <label htmlFor="gdrive-client-id" className="mb-1 block text-xs font-medium">
              Google OAuth Client ID (stored locally on this device)
            </label>
            <input
              id="gdrive-client-id"
              type="text"
              placeholder="e.g. 1234567890-abc...apps.googleusercontent.com"
              value={state.settings.googleClientId}
              onChange={(e) => updateSettings({ googleClientId: e.target.value })}
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 font-mono text-xs dark:border-slate-600 dark:bg-slate-800"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!state.settings.googleClientId.trim() || syncStatus.state === 'syncing'}
              onClick={() => void connectAndSyncDrive()}
              className="touch-target inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
            >
              <Cloud className="h-4 w-4" />
              Connect &amp; Sync Drive
            </button>
            <button
              type="button"
              disabled={!state.settings.googleClientId.trim() || syncStatus.state === 'syncing'}
              onClick={() => void triggerDriveSync(false)}
              className="touch-target inline-flex items-center gap-1.5 rounded-lg border border-stone-300 px-3 py-2 text-xs font-medium hover:bg-stone-100 disabled:opacity-50 dark:border-slate-600 dark:hover:bg-slate-700"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncStatus.state === 'syncing' ? 'animate-spin' : ''}`} />
              Sync Now
            </button>
            <button
              type="button"
              onClick={disconnectDrive}
              className="touch-target rounded-lg border border-stone-300 px-3 py-2 text-xs font-medium text-stone-600 hover:bg-stone-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              Disconnect
            </button>
          </div>

          <details className="rounded-lg border border-stone-200 bg-stone-50 p-3 text-xs dark:border-slate-700 dark:bg-slate-800/60">
            <summary className="flex cursor-pointer items-center gap-1.5 font-medium text-teal-800 dark:text-teal-300">
              <HelpCircle className="h-4 w-4" />
              3-minute setup: Create your free personal Google Drive Client ID
            </summary>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-stone-600 dark:text-slate-300">
              <li>Open Google Cloud Console → create a new project (e.g. <code>Grace-FFICM-Sync</code>).</li>
              <li>Enable the <strong>Google Drive API</strong> under APIs &amp; Services.</li>
              <li>Configure OAuth Consent Screen as <strong>External</strong> (Testing mode), add scope <code>.../auth/drive.appdata</code>, and add your own Gmail address under Test Users.</li>
              <li>Create Credentials → <strong>OAuth client ID → Web application</strong>; add your app URL (e.g. <code>http://localhost:4173</code> or your GitHub Pages URL) under Authorised JavaScript Origins.</li>
              <li>Paste the Client ID above on both your Windows ARM laptop and Android phone — progress will then merge and sync automatically in the background!</li>
            </ol>
          </details>
        </section>

        {/* Section 3: Manual Backup & Excel Export */}
        <section className="space-y-3 border-t border-stone-200 pt-4 dark:border-slate-700">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-slate-400">
            Manual Sync File &amp; Excel Export
          </h2>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExportJson}
              className="touch-target inline-flex items-center gap-1.5 rounded-lg border border-stone-300 px-3 py-2 text-xs font-medium hover:bg-stone-100 dark:border-slate-600 dark:hover:bg-slate-700"
            >
              <Download className="h-4 w-4 text-teal-700 dark:text-teal-400" />
              Export Sync JSON
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="touch-target inline-flex items-center gap-1.5 rounded-lg border border-stone-300 px-3 py-2 text-xs font-medium hover:bg-stone-100 dark:border-slate-600 dark:hover:bg-slate-700"
            >
              <Upload className="h-4 w-4 text-amber-600" />
              Import &amp; Merge JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={(e) => void handleImportFile(e)}
              className="hidden"
            />

            <button
              type="button"
              onClick={handleExportCsv}
              className="touch-target inline-flex items-center gap-1.5 rounded-lg border border-stone-300 px-3 py-2 text-xs font-medium hover:bg-stone-100 dark:border-slate-600 dark:hover:bg-slate-700"
            >
              <FileSpreadsheet className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
              Export Excel / CSV Tracker
            </button>
          </div>
        </section>

        {/* Danger Zone */}
        <section className="border-t border-stone-200 pt-4 dark:border-slate-700">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700 hover:underline dark:text-rose-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Reset all local revision progress…
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-rose-300 bg-rose-50 p-3 text-xs dark:border-rose-800 dark:bg-rose-950/50">
              <span className="font-medium text-rose-900 dark:text-rose-200">
                Clear all topic ticks, notes, and SBA history on this device?
              </span>
              <button
                type="button"
                onClick={() => {
                  resetAllProgress();
                  setConfirmReset(false);
                  setFeedback('Local revision progress reset.');
                }}
                className="rounded-md bg-rose-700 px-2.5 py-1 font-semibold text-white"
              >
                Yes, Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-md bg-white px-2.5 py-1 font-medium text-stone-700 dark:bg-slate-700 dark:text-slate-200"
              >
                Cancel
              </button>
            </div>
          )}
        </section>
      </div>
    </dialog>
  );
};
