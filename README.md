# SCAN HUB — QR Scanner & Generator

A privacy-conscious QR scanner and QR generator for web and Android.

## Features
- Scan QR codes with the camera (permission requested only when you tap Scan with Camera).
- Scan a QR code from an image you explicitly choose from Gallery.
- Generate QR codes for text, website URLs, Wi-Fi, phone numbers, and email.
- Save generated QR codes as PNG.
- Local activity history with a clear-history control.
- Scanned web links are never opened automatically.

## Privacy and security
- No login, analytics, advertising SDK, remote database, or tracking is included.
- Gallery access is limited to the image you select.
- History stays on this device using local storage; clearing browser/app storage removes it.
- Camera stops when the page is backgrounded.
- URL schemes such as javascript:, data:, file:, and intent: are not opened.
- QR contents are rendered as text, not inserted as HTML.
- Gallery image size is limited to 12 MB.

## Run as a website locally
Install Node.js LTS, then:
```bash
npm install
npm run dev
```
Open the local URL printed by Vite. Camera access on a hosted website requires HTTPS.

## Build website files
```bash
npm run build
npm run preview
```
Upload the generated dist/ folder to an HTTPS static host to publish the website.

## Build Android APK
Requirements: Node.js LTS, Android Studio, Android SDK.

From this folder:
```bash
npm install
npm run build
npx cap add android
npx cap sync android
npx cap open android
```
In Android Studio, wait for Gradle sync, then choose Build > Build Bundle(s) / APK(s) > Build APK(s).

If you change web code later:
```bash
npm run android:sync
```
Then rebuild the APK in Android Studio.

Camera permission: Android/WebView asks when camera scanning starts. If Android Studio's generated manifest does not include camera permission, add the CAMERA permission to android/app/src/main/AndroidManifest.xml. Do not add broad photo-library permissions; the system file picker is used for selected images.

## GitHub
Repository: https://github.com/keshavbindal19sep/scan-hub
