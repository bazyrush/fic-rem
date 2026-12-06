# Remi & Grace · FFICM / FCICM SBA Revision Hub

An installable, offline-capable, ADHD-friendly revision Progressive Web App (PWA) built for **Dr Grace Monnery** (UK ICM & Anaesthetics dual trainee who recently passed the FRCA), featuring companions **Remi** (Rhodesian Ridgeback, short for remifentanil) and **Byron** (Border Terrier).

---

## Features

- **Complete Official FICM Syllabus Tracker (119 topics across 12 Domains + Basic Sciences + 14 HiLLOs)**:
  - Parsed directly from the official `FFICM Examinations Syllabus v1.0 (March 2022)` and `2021 ICM Curriculum` HiLLO mapping.
  - **FRCA-Aware Filtering**: Every topic is tagged `FICM-Unique`, `Partial Overlap (ICU Depth)`, or `High FRCA Overlap` so you can hide High-FRCA material and focus on ICM-specific gaps.
  - **2024–2025 Examiner Red-Flag Alerts**: Highlights topics recently flagged in FICM Chair of Examiners reports (e.g., iron studies, dexmedetomidine, oseltamivir, CPR in pregnancy, CVVH practicalities, starvation ketosis, blood transfusion refusal, bronchoscopy, child weight estimation, capacity/Best Interests).
- **All 68 FICM Cases of the Month Reviewed & Linked (#1–#67, including #45 Parts 1 & 2)**:
  - Every published case from `ficm.ac.uk` with clinical summary, key take-home pearls, direct official link, read-tracking, and bidirectional syllabus links.
- **200+ Exam-Fidelity SBAs**:
  - Follows the official March 2022 FICM sample SBA structure: **Short SBAs (1 mark)** and **Long Clinical Vignettes (2 marks)** with structured observations/lab tables, 5 options (`A`–`E`), distractor cross-out, keyboard shortcuts (`A–E`/`1–5`, `Enter`, `F`), strict answer locking until submission, and full UK-guideline rationale + why each distractor is less appropriate.
- **ADHD-Friendly UX & Readiness Analytics**:
  - Low-friction *"One Next Thing"* 5-minute sprint launcher, Focus Mode, calm Pomodoro sprint timer, Reading Comfort typography toggle, Warm Paper Light & Calm Dark themes.
  - Weighted 1-mark / 2-mark readiness metrics and a **Focus Next** priority queue.
- **Local-First + Automated Google Drive Sync + Excel/CSV Export**:
  - Works completely offline via `localStorage` + PWA precaching.
  - Manual **Export / Import JSON** sync file AND **1-click Excel/CSV Tracker** download.
  - Optional **Automated Background Google Drive Sync** (`drive.appdata`) between Windows ARM and Android.

---

## Running Locally on Windows (ARM / x64)

```powershell
npm.cmd install
npm.cmd run dev
```

For production preview (which enables the offline PWA service worker):

```powershell
npm.cmd run build
npm.cmd run preview -- --port 4173
```

Open `http://localhost:4173` in Microsoft Edge or Google Chrome on Windows ARM and click **Install App** in the address bar.

---

## Installing on Android & Hosting Free (GitHub Pages / Netlify)

To install as a standalone app on your Android phone and sync with your Windows ARM laptop:

1. Build the static bundle (`npm.cmd run build` outputs to `dist/`).
2. Deploy `dist/` to **GitHub Pages**, **Netlify Drop**, or **Cloudflare Pages** (all free for static sites with HTTPS, which Android Chrome requires for PWA installation).
3. Open the HTTPS URL in **Chrome on Android** → tap **⋮ → Add to Home screen / Install app**.

---

## 3-Minute Setup: Automated Background Google Drive Sync

1. Open [Google Cloud Console](https://console.cloud.google.com/) and create a project (e.g., `Grace-FFICM-Sync`).
2. Enable the **Google Drive API** under *APIs & Services → Library*.
3. Under *APIs & Services → OAuth consent screen*:
   - Choose **External** (leave in *Testing* mode — no Google verification needed for personal use!).
   - Add the scope `https://www.googleapis.com/auth/drive.appdata` (only grants access to this app's hidden app-data folder, never your personal Drive files).
   - Add your Gmail address under **Test users**.
4. Under *Credentials → Create Credentials → OAuth client ID → Web application*:
   - Under **Authorised JavaScript origins**, add your app origin(s), e.g. `http://localhost:4173` and/or your GitHub Pages/Netlify HTTPS URL.
5. Copy the generated **Client ID**, open **Settings & Sync** inside the app on both your Windows ARM laptop and Android phone, paste the Client ID, and click **Connect & Sync Drive**.

From then on, edits merge automatically in the background (timestamp-based per topic/case + deduplicated SBA attempts).

---

## Data Refresh & Validation Scripts

```powershell
scripts\.venv\Scripts\python.exe scripts\fetch_syllabus.py
scripts\.venv\Scripts\python.exe scripts\fetch_cases.py
scripts\.venv\Scripts\python.exe scripts\build_cases_json.py
scripts\.venv\Scripts\python.exe scripts\validate_data.py
npm.cmd test
```
