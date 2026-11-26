# RakshaNet Master Production Release Documentation (12 Volumes)

This document consolidates the complete operational, architectural, and governance documentation for the final production release of **RakshaNet**.

---

## Volume 1: Complete Architecture Documentation
RakshaNet adopts a **Tri-Deliverable, Single Primary System of Record Architecture**:
1. **Responsive Web Application** (`RakshaNet-Women-Safety-App--main`): Vite, React 19, TypeScript, Tailwind CSS.
2. **Progressive Web App (PWA)**: Compliant Web App Manifest (`manifest.json`), service worker (`sw.js`) with offline caching, and home-screen direct SOS shortcuts.
3. **Native Mobile Applications** (`rakshanet-mobile`): React Native, Expo SDK 52, TypeScript with native hardware sensors, Android 14 Foreground Services, iOS UIBackgroundModes, and SIM telephony speed dials.
4. **Primary System of Record**: Supabase PostgreSQL 15+ with PostGIS extensions.

---

## Volume 2: API Documentation
All endpoints reside at `https://api.rakshanet.in/api/v1` and require HTTPS and JWT authentication:
- `POST /sos/ingest`: Ingest emergency incident with mandatory `idempotency_key` (header or payload).
- `POST /sos/resolve`: Conclude active incident and stop live tracking.
- `GET /tracking/live/:token`: Retrieve active incident coordinates via secure token.
- `POST /location/batch`: Ingest encrypted breadcrumb array during active transit.
- `POST /notifications/send`: Enqueue outbox notification following `CREATED` $\to$ `QUEUED` $\to$ `SENT` $\to$ `DELIVERED`.
- `GET /hazards/nearby`: Geo-query nearby community hazard reports within radius.
- `GET /health`: System health status (DB connection, queue depth, gateway reachability).

---

## Volume 3: Database Documentation
Managed under PostgreSQL migration `20261126000001_core_safety_schema.sql`:
- **Tables (16)**: `user_profiles`, `emergency_contacts`, `sos_incidents`, `live_tracking_sessions`, `location_updates`, `safety_journeys`, `safety_check_ins`, `community_hazards`, `evidence_records`, `institutions`, `authorized_responders`, `notifications`, `audit_logs`, `user_consents`, `device_registrations`.
- **Security**: Row-Level Security (RLS) active on all user data. Citizen live tracking is inaccessible to institutional administrators without explicit consent.
- **Indexes**: PostGIS spatial indexing (`GIST`) on hazard and location updates.

---

## Volume 4: Web Deployment Guide (Vercel)
1. **Repository Setup**: Connect GitHub repo root to Vercel with Root Directory set to `RakshaNet-Women-Safety-App--main`.
2. **Build Settings**:
   - Framework Preset: `Vite`
   - Build Command: `npm run build`
   - Output Directory: `dist`
3. **Custom Domain & HTTPS**: Add custom domain `rakshanet.in` with DNS `CNAME` pointing to `cname.vercel-dns.com`. Automatic Let's Encrypt SSL/TLS provisioned.
4. **Headers**: Pre-configured in `vercel.json` with HSTS, CSP, and permissions policies.

---

## Volume 5: Mobile Release Guide (Android & iOS)
1. **Android Play Store**:
   - Package: `com.rakshanet.safety` (Version `2.2.0`, Code `102`).
   - Run `eas build --platform android --profile production` to generate signed Android App Bundle (`.aab`).
   - Upload to Google Play Console under Internal Testing $\to$ Production.
2. **iOS App Store**:
   - Bundle ID: `com.rakshanet.safety`.
   - Run `eas build --platform ios --profile production` to generate signed `.ipa`.
   - Distribute to TestFlight for internal validation prior to App Store submission.

---

## Volume 6: Security Audit Report
- **Static Analysis**: Zero hardcoded secrets, private JWT keys, or elevated database credentials in client code.
- **Access Control**: Role-Based Access Control (RBAC) separating Citizens, Campus Wardens, and Dispatchers.
- **CERT-In Compliance**: Immutable 180-day audit logging with IP address, user agent, actor role, and action timestamps.
- **Injection Defense**: Parameterized database queries and sanitized inputs preventing SQLi and XSS.

---

## Volume 7: Privacy and Compliance Checklist (DPDP Act, 2023)
- [x] Clear and explicit notice presented in 13 official Indian languages.
- [x] Unconditional consent withdrawal mechanism in settings.
- [x] Complete Right to Erasure (instant account purge).
- [x] Machine-readable JSON data portability export.
- [x] Appointment of Statutory Grievance Redressal Officer (`grievance.officer@rakshanet.in`).
- [x] Zero monetization or commercial tracking.

---

## Volume 8: User Manual
- **Getting Started**: Add 1 to 5 trusted emergency contacts and fill optional emergency medical profile (Blood Group, Allergies).
- **Daily Commute Mode**: Select transit mode (Bus, Metro, Auto, Cab) and set estimated travel time. App alerts you if an unexpected stop occurs.
- **Emergency Activation**: Tap the red center SOS button or shake phone vigorously. Hold screen for 5 seconds to cancel accidental alarms.

---

## Volume 9: Administrator Manual
- **Authorized Institutions**: College principals, hostel wardens, and HR leads access the institutional dashboard.
- **Campus Safety Zones**: Configure geo-fenced boundaries for campus and residential hostel blocks.
- **Privacy Boundaries**: Administrators cannot access live student locations unless an escalated SOS occurs within a registered zone.

---

## Volume 10: Government Pilot Deployment Proposal
- **Model**: Public-interest, non-commercial technology deployment proposal.
- **Target Partners**: State Police IT Wings, Ministry of Women & Child Development (One Stop Centres), State Transport Undertakings (BMTC, DTC, BEST).
- **Statutory Compliance**: State Emblem of India Act, 2005 strictly observed; demonstration watermarks applied until formal MoU execution.

---

## Volume 11: Known Limitations
1. **Hardware Dependent**: Ordinary smartphones lack internal LoRa or satellite transceivers; standard cellular telephony serves as true offline fallback.
2. **Physical GPS Obstructions**: Deep basements, metro underground tunnels, and dense concrete high-rises can attenuate satellite signals; app degrades to last known cached coordinates.
3. **OEM Battery Killers**: Aggressive power savers (MIUI/HyperOS, ColorOS) require users to whitelist RakshaNet for background journey monitoring.

---

## Volume 12: Incident Response Runbook
1. **Severity 1 (Service Outage)**:
   - Automated Route 53 health check switches traffic to Hyderabad secondary region within 5 minutes.
   - On-call security team alerted via PagerDuty.
2. **Carrier Delivery Failure**:
   - Notification engine switches SMS gateway from MSG91 to Twilio within 15 seconds.
3. **Data Breach Protocol**:
   - Mandatory CERT-In breach notification dispatched within 6 hours to `incident@cert-in.org.in`.
