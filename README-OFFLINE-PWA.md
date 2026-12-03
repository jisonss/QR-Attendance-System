# QR Attendance System — Offline PWA + Android

## What changed
- Added a PWA manifest, app icons, and service worker.
- The app shell and its QR/Excel libraries are cached for offline reopening after the first successful online visit.
- Attendance session data is saved to localStorage after student import, excused-student changes, each successful scan, and session completion.
- An interrupted scanner session is restored when the app is reopened. Camera scanning must be resumed by tapping **RESUME QR SCANNER**.
- The **NEW ATTENDANCE** button clears the previous saved session before starting again.

## Publish the iPhone/Android web app
1. Host the **contents of the `www` folder** on an HTTPS static host (for example, Netlify or GitHub Pages).
2. Open the published HTTPS URL once in Safari on iPhone or Chrome on Android while online. Keep the page open until it has loaded completely so the service worker can cache the app.
3. On iPhone, in Safari tap **Share → Add to Home Screen**. Open the new home-screen icon once while online.
4. On Android, use Chrome's **Install app** or **Add to Home screen** prompt.
5. Test by opening the installed app, then enabling Airplane Mode. Check that the app opens, student list loads from saved data, and scanning works after granting camera permission.

## Keep the Android APK
The existing Capacitor Android project is included. After changing files in `www`, from the project root run:
```bash
npx cap sync android
```
Then build the APK using Android Studio or:
```bash
cd android
gradlew.bat assembleDebug
```

## Important limitations
- HTTPS is required for browser camera access and service workers.
- Each device stores its own attendance data. LocalStorage does not automatically synchronize records between iPhone and Android.
- The first online visit is required to cache the app. If the browser/site data is cleared or iOS evicts stored website data, the app may need to be opened online again.
- Keep exporting attendance spreadsheets as backups.
- Camera permission is not automatically restored by the app; the user may need to allow it and tap **RESUME QR SCANNER**.
