# TabTally Quote & Invoice (`TabTally Quotes`)

Offline-first quoting and invoicing PWA + Android Studio (Capacitor) app for residential & commercial cleaners and small service businesses.

## Features
- **Quote Builder & Selective Invoice Conversion:** Quick-add cleaning presets, reusable client directory, custom taxes (`HST`, `VAT`, `GST`), per-item checkboxes to convert only approved items into an Invoice (`INV-1001+`).
- **Direct Branded PDF Generation:** Generates crisp Quote/Invoice PDFs (`Quote-1001.pdf` / `Invoice-1001.pdf`) — direct download on web/PWA, native Android Share/Save sheet inside the Android app.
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
