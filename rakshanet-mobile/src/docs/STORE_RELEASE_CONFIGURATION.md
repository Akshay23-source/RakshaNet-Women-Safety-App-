# RakshaNet Mobile App Store Release & Native Deployment Guide

This document details the complete native release, signing, foreground service, battery optimization, and store submission architecture for **RakshaNet** on Android (Google Play Store) and iOS (Apple App Store).

---

## 1. Tri-Deliverable Architecture

RakshaNet maintains three synchronized deliverables sharing standard TypeScript data schemas and business logic:
1. **Responsive Web Application** (`RakshaNet-Women-Safety-App--main`): Vite + React + TypeScript + Tailwind CSS.
2. **Installable Progressive Web App (PWA)**: Standalone web app with service worker (`sw.js`), web app manifest (`manifest.json`), home screen shortcuts for SOS (`/#sos`) and 112 speed-dial (`tel:112`), and full offline caching.
3. **Native Mobile Applications** (`rakshanet-mobile`): Native Android and iOS binaries via Expo SDK 52 + React Native 0.76.

---

## 2. Android Release & Store Configuration

### Application Identifiers
- **Package Name**: `com.rakshanet.safety`
- **Version Name**: `2.2.0`
- **Version Code**: `102`
- **Build Output**: Android App Bundle (`.aab`) for Google Play Console; optional Universal APK (`.apk`) for internal testing.

### Play Store Permission Disclosures & Compliance

| Permission | Category | User Safety & Functional Justification |
| :--- | :--- | :--- |
| `ACCESS_FINE_LOCATION` | Core Safety | Precise GPS coordinate acquisition to dispatch emergency responders and safe place routing. |
| `ACCESS_BACKGROUND_LOCATION` | Background Safety | Mandatory for continuous breadcrumb tracking **exclusively** during an active SOS, public transport journey, or high-risk taxi ride. Terminated immediately upon journey conclusion. |
| `FOREGROUND_SERVICE` | System Service | Keeps the safety monitor alive while the phone screen is locked or another app is open. |
| `FOREGROUND_SERVICE_LOCATION` | Android 14+ | Declared under Android 14 `location` foreground service type for live journey/SOS tracking. |
| `FOREGROUND_SERVICE_MICROPHONE` | Android 14+ | Declared under Android 14 `microphone` foreground service type for ambient evidence capture during SOS. |
| `POST_NOTIFICATIONS` | Android 13+ | Delivers high-priority missed check-in warnings and battery safety alerts. |
| `CAMERA` & `RECORD_AUDIO` | Evidence Gathering | User-initiated photo, video, and audio evidence capture strictly during active threats. |
| `CALL_PHONE` | Emergency Dialing | Immediate zero-latency dialing of India's National Emergency Number (112) and Women Helpline (181). |
| `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` | Power Management | Guides users to allow unthrottled background execution so active journeys are not terminated by aggressive OEM task killers (e.g. Xiaomi MIUI/HyperOS, Samsung OneUI). |

### Notification Channels
Pre-configured in `NotificationService`:
1. `emergency_alerts`: High urgency, max importance (`IMPORTANCE_MAX`), red LED flash, custom vibration cadence (`[0, 500, 250, 500, 250, 500]`).
2. `journey_reminders`: High urgency (`IMPORTANCE_HIGH`), check-in reminders and unexpected stop warnings.

### Android Deep Links & Shortcuts
- URI Schemes: `rakshanet://sos`, `rakshanet://journey`, `rakshanet://safety`
- App Shortcuts: Long-pressing the app icon exposes immediate "Emergency SOS" and "Start Safe Journey" shortcuts.

### Keystore Generation & Signing
To sign release builds for the Play Store:
```bash
# Generate release keystore
keytool -genkey -v -keystore rakshanet-release-key.jks -keyalg RSA -keysize 2048 -validity 10000 -alias rakshanet-key-alias
```

EAS Build automatically manages Google Play App Signing keys when using:
```bash
eas build --platform android --profile production
```

---

## 3. iOS Release & Store Configuration

### Application Identifiers
- **Bundle Identifier**: `com.rakshanet.safety`
- **Version**: `2.2.0`
- **Build**: `102`

### Background Modes (`UIBackgroundModes`)
1. `location`: Continuous GPS updates during active SOS or active transit journeys.
2. `audio`: Ambient audio evidence recording during active emergency sessions.
3. `fetch`: Periodic background synchronization of queued offline emergency events when connectivity recovers.
4. `remote-notification`: Silent push notifications for family circle check-ins and institutional emergency broadcasts.

### iOS Privacy Disclosures (`Info.plist`)
- `NSLocationWhenInUseUsageDescription`: "RakshaNet requires precise location to guide emergency responders (112) and alert trusted family during active incidents."
- `NSLocationAlwaysAndWhenInUseUsageDescription`: "RakshaNet requires continuous background location monitoring exclusively while an emergency SOS or transit journey mode is active."
- `NSCameraUsageDescription`: "RakshaNet captures secure photographic and video evidence during emergency threats upon user trigger."
- `NSMicrophoneUsageDescription`: "RakshaNet records ambient audio evidence strictly during an active emergency SOS session."
- `NSBluetoothAlwaysUsageDescription`: "RakshaNet connects to bonded wearables to enable physical hardware emergency SOS triggers."

---

## 4. Building with EAS (Expo Application Services)

The included `eas.json` defines development, preview (APK), and production (AAB/IPA) profiles:

```bash
# 1. Preview APK for testing on physical Android devices
eas build --platform android --profile preview

# 2. Production Android App Bundle (.aab) for Google Play Console
eas build --platform android --profile production

# 3. Production iOS Archive (.ipa) for App Store Connect
eas build --platform ios --profile production
```
