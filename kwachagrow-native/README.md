# KwachaGrow — Native iOS & Android App
## Built with Capacitor 6 · mw.kwachagrow.app

---

## What this is

KwachaGrow is a **real native iOS and Android app** using Capacitor to wrap the
web UI into a genuine native shell. This means:

- Submitted to **Apple App Store** and **Google Play Store**
- Uses **real native APIs**: camera (KYC), biometrics, push notifications, haptics
- Has a **real native splash screen**, status bar, and back-button behaviour
- **Not a PWA** — runs fully offline-capable, no browser chrome

---

## Prerequisites

| Tool | Version | Install |
|------|---------|---------|
| Node.js | 18+ | https://nodejs.org |
| npm | 9+ | bundled with Node |
| Android Studio | Hedgehog+ | https://developer.android.com/studio |
| Xcode | 15+ (Mac only) | Mac App Store |
| CocoaPods | 1.13+ | `sudo gem install cocoapods` |
| JDK | 17 | `brew install openjdk@17` |

---

## 1 · Setup (first time)

```bash
# Clone / unzip the project, then:
cd kwachagrow-native

# Install JS dependencies
npm install

# Add Android platform
npx cap add android

# Add iOS platform (Mac only)
npx cap add ios

# Install iOS CocoaPods
cd ios/App && pod install && cd ../..
```

---

## 2 · Development

```bash
# Sync web files to native projects (run after every HTML change)
npx cap sync

# Open in Android Studio (builds & runs on emulator or device)
npx cap open android

# Open in Xcode (Mac only)
npx cap open ios
```

### Live reload during development
```bash
# Start a local server
npx serve www -l 3001

# Then in capacitor.config.ts, temporarily set:
server: { url: 'http://YOUR_LOCAL_IP:3001', cleartext: true }

# Sync and run — the app loads from your dev server with hot reload
npx cap sync && npx cap open android
```

---

## 3 · Building release APK (Android)

### Generate a signing keystore (one-time)
```bash
cd android/app
keytool -genkey -v \
  -keystore kwachagrow-release.keystore \
  -alias kwachagrow \
  -keyalg RSA -keysize 2048 \
  -validity 10000 \
  -storepass kwg2025release \
  -keypass kwg2025release \
  -dname "CN=KwachaGrow Ltd, OU=Mobile, O=KwachaGrow, L=Lilongwe, S=Central, C=MW"
```

### Build release APK
```bash
cd android
./gradlew assembleRelease

# Output: android/app/build/outputs/apk/release/app-release.apk
```

### Build release AAB (required for Play Store)
```bash
cd android
./gradlew bundleRelease

# Output: android/app/build/outputs/bundle/release/app-release.aab
```

---

## 4 · Building iOS .ipa (Mac only)

```bash
# 1. Open Xcode
npx cap open ios

# 2. In Xcode:
#    - Select "App" target
#    - Set Bundle ID: mw.kwachagrow.app
#    - Set Team: your Apple Developer account
#    - Select "Any iOS Device" as destination
#    - Product → Archive
#    - Organizer → Distribute App → App Store Connect

# For a development .ipa (testing):
#    - Product → Build
#    - Product → Archive
#    - Organizer → Distribute App → Development
```

---

## 5 · App Store submission checklist

### Google Play Store
- [ ] `app-release.aab` built and signed
- [ ] App icon: 512×512 PNG (no alpha) — place in `android/app/src/main/res/`
- [ ] Feature graphic: 1024×500 PNG
- [ ] Screenshots: phone + 7-inch tablet
- [ ] Privacy Policy URL: `https://kwachagrow.mw/privacy`
- [ ] Content rating: Finance
- [ ] Target API: 34 (already set)
- [ ] Data safety form completed (camera, financial data)

### Apple App Store
- [ ] Apple Developer account ($99/year)
- [ ] Bundle ID `mw.kwachagrow.app` registered at developer.apple.com
- [ ] Push Notification entitlement enabled
- [ ] Associated Domains entitlement: `applinks:kwachagrow.mw`
- [ ] Screenshots: 6.7" + 6.1" + iPad 12.9"
- [ ] App Privacy responses (camera, face ID, financial info)
- [ ] TestFlight internal testing first

---

## 6 · Native features wired up

| Feature | Native API | File |
|---------|-----------|------|
| KYC camera / gallery upload | `@capacitor/camera` | `www/native/bridge.js` |
| Push notifications (loan due, deposit, interest) | `@capacitor/push-notifications` | `bridge.js` |
| Local notifications (scheduled loan reminders) | `@capacitor/local-notifications` | `bridge.js` |
| Haptic feedback on every tap | `@capacitor/haptics` | `bridge.js` |
| Status bar (green) | `@capacitor/status-bar` | `bridge.js` |
| Splash screen | `@capacitor/splash-screen` | `bridge.js` |
| Android hardware back button | `@capacitor/app` | `bridge.js` |
| Auto-lock on background (5 min) | `@capacitor/app` | `bridge.js` |
| Face ID / Touch ID | `@capacitor/preferences` | Add `capacitor-native-biometric` |
| Deep links `kwachagrow://` | AndroidManifest + Info.plist | Already configured |

---

## 7 · Backend connection

When your backend is live at `https://api.kwachagrow.mw`, set:

```js
// In www/index.html, replace:
window.KWG_API_BASE = 'http://localhost:3000';

// With:
window.KWG_API_BASE = 'https://api.kwachagrow.mw';
```

All API calls (`API.auth.login`, `API.deposits.initiate`, etc.) then use the live backend.
For push notifications, register the device token via:
```
POST /api/devices/register
{ token: "FCM_or_APNS_token", platform: "android" | "ios" }
```

---

## 8 · Firebase setup (push notifications)

```bash
# 1. Create project at console.firebase.google.com
# 2. Add Android app: package mw.kwachagrow.app
# 3. Download google-services.json → android/app/google-services.json
# 4. Add iOS app: bundle mw.kwachagrow.app
# 5. Download GoogleService-Info.plist → ios/App/App/GoogleService-Info.plist
# 6. Add to android/build.gradle:
#      classpath 'com.google.gms:google-services:4.4.1'
# 7. Add to android/app/build.gradle:
#      apply plugin: 'com.google.gms.google-services'
# 8. npx cap sync
```

---

## 9 · App icon generation

Place a 1024×1024 PNG named `icon.png` in the project root, then:

```bash
npm install -g @capacitor/assets
npx capacitor-assets generate --ios --android
# Generates all required sizes automatically
```

---

## Project structure

```
kwachagrow-native/
├── www/                        ← Web app (synced to native)
│   ├── index.html              ← Full KwachaGrow app
│   └── native/
│       └── bridge.js           ← Capacitor plugin bridge
├── android/                    ← Android Studio project
│   ├── app/
│   │   ├── build.gradle
│   │   ├── kwachagrow-release.keystore   ← (generate this)
│   │   └── src/main/
│   │       ├── AndroidManifest.xml
│   │       ├── java/mw/kwachagrow/app/
│   │       │   └── MainActivity.java
│   │       └── res/
│   ├── build.gradle
│   ├── settings.gradle
│   └── variables.gradle
├── ios/                        ← Xcode project
│   └── App/
│       ├── Podfile
│       └── App/
│           ├── AppDelegate.swift
│           └── Info.plist
├── capacitor.config.ts         ← Capacitor configuration
├── package.json
└── README.md                   ← This file
```
