# TabTally Quote & Invoice (`TabTally Quotes`)

Offline-first quoting, estimating, and invoicing PWA + Android Studio (Capacitor) app for contractors, service technicians, freelancers, and small businesses.

## Features
- **Quotes, Estimates & Selective Invoice Conversion:** Create Quotes (`QT-1001+`) or Estimates (`EST-1001+`) with quick-add line items, reusable client directory, custom taxes (`HST`, `VAT`, `GST`), and per-item checkboxes to convert only approved items into an Invoice (`INV-1001+`).
- **Multi-Currency Support:** Quote, estimate, and invoice in 11 currencies (`CAD`, `USD`, `GBP`, `EUR`, `AUD`, `NZD`, `MXN`, `CHF`, `JPY`, `INR`, `ZAR`) per document or as a business default.
- **Job-Site Photo Attachments:** Snap or upload photos with captions on Quotes & Estimates — automatically compressed and embedded in generated PDFs.
- **Direct Email & Branded PDFs:** Email quotes, estimates, and invoices directly from the app (attaches the PDF automatically in Android's email composer, or downloads PDF + opens pre-filled email on web).
- **Freemium & TabTally Pro Unlock:** 3 free user-created documents (excluding samples), Pro badge locks for Logo Upload & Google Drive Backup, unlockable via Pro Key `TABTALLYPRO` or `?pro=true`.
- **Google Drive Cloud Backup + Offline JSON Fallback:** Zero-backend sync to the hidden Google Drive `appDataFolder` (`tabtally-quotes-backup.json`) using `VITE_GOOGLE_CLIENT_ID` (or custom Client ID in Settings).

## Local Web Development
```bash
npm install
npm run dev
```

## Build & Open in Android Studio (`.aab` / `.apk`)
1. Clone this repository and install dependencies:
   ```bash
   npm install
   npm run android:sync
   ```
2. Open the **`android/`** folder in **Android Studio** (or run `npm run android:open`).
3. Wait for Gradle sync to finish, then:
   - Click **Run ▶** to install directly onto your connected Android phone.
   - Or go to **Build → Generate Signed App Bundle / APK** to create your signed **`.aab`** (for Google Play Console) or **`.apk`** (for direct sideloading).

- **Android Package ID:** `com.tabtallystudio.quotes`
- **App Name:** `TabTally Quotes`

Whenever you edit the React/Tailwind code in `src/`, run `npm run android:sync` before rebuilding in Android Studio.
