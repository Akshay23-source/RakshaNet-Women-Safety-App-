# RakshaNet Backend System of Record (SoR) Architectural Specification

## 1. Executive Summary & Source of Truth Mandate

To eliminate data ambiguity, state divergence, and synchronization split-brains between client applications (Web, PWA, Android, iOS), **RakshaNet designates a Single Primary System of Record (SoR) for each business domain**.

Prior analysis detected:
- **Firebase**: Legacy configuration stub in mobile config, no functional backend schemas or database usage.
- **Supabase (PostgreSQL + PostGIS)**: Active production client utilized for live tracking sessions and coordinates.

### Primary System of Record Assignment Matrix

| Domain | Primary System of Record (SoR) | Secondary / Cache Layer | Conflict Resolution Strategy |
| :--- | :--- | :--- | :--- |
| **1. Authentication & Identity** | **Supabase Auth (Postgres `auth.users`)** | Client SecureStorage (JWT) | Supabase Auth Authority |
| **2. User Profiles & Settings** | **PostgreSQL (`public.user_profiles`)** | Local Cache | Source: DB; Local edit synced with optimistic update |
| **3. Emergency Contacts** | **PostgreSQL (`public.emergency_contacts`)** | Local Secure Cache | Server-enforced per-user isolation; local cached copy |
| **4. SOS Incidents** | **PostgreSQL (`public.sos_incidents`)** | Local Emergency Event Queue | Idempotent event UUID; `LATEST_TIMESTAMP_WINS` |
| **5. Live Location Sessions** | **PostgreSQL (`public.live_tracking_sessions`)** | Client Local State | Active session flag; auto-expires after 24 hrs |
| **6. Breadcrumb Updates** | **PostgreSQL + PostGIS (`public.location_updates`)**| RAM Buffer / Batch Queue | Append-only sequence; temporal monotonic order |
| **7. Safety Journeys** | **PostgreSQL (`public.safety_journeys`)** | Client Journey State | Server-authoritative state machine |
| **8. Scheduled Check-ins** | **PostgreSQL (`public.safety_check_ins`)** | Local Notification Scheduler| Server escalation timer triggers worker alert |
| **9. Community Hazard Reports** | **PostgreSQL (`public.community_hazards`)** | Client Radar View | Verification status gating with moderator review |
| **10. Evidence Metadata** | **PostgreSQL (`public.evidence_records`)** | Client Vault Metadata | Server HMAC validation; binary in private S3/Storage |
| **11. Institutions & Zones** | **PostgreSQL (`public.institutions`)** | Read-only Client Cache | Official administrative approval flag required |
| **12. Authorized Responders** | **PostgreSQL (`public.authorized_responders`)**| Ephemeral CAD Dispatch | MoU-verified role permissions; audit logged |
| **13. Notification Lifecycle** | **PostgreSQL (`public.notifications`)** | Queue / Outbox Worker | State Machine: CREATED → QUEUED → SENT → DELIVERED |
| **14. Audit Logs (CERT-In)** | **PostgreSQL (`public.audit_logs`)** | Read-only Append Ledger | Write-once append only; strictly non-modifiable |
| **15. User Consent Ledger** | **PostgreSQL (`public.user_consents`)** | Local Consent Cache | Explicit DPDP 2023 purpose hash; immutable log |
| **16. Device Registrations** | **PostgreSQL (`public.device_registrations`)** | Client Device Storage | Token rotation per device; push token registration |

---

## 2. Notification Delivery Lifecycle Contract

In strict compliance with mission-critical life safety principles:
**SENT IS NEVER EQUATED WITH DELIVERED.**

```
   [CREATED]
       │ (Enqueued into outbox)
       ▼
   [QUEUED]
       │ (Provider API dispatch: Twilio/MSG91/FCM/APNs)
       ▼
     [SENT] ───────────────┐ (Webhook DLR / Carrier confirmation received)
       │                   ▼
       │              [DELIVERED]
       │ (Provider error / Carrier failure)
       ▼
    [FAILED] ──(Retry exhausted)──► [DEAD_LETTER_QUEUE]
       │
       ▼ (Timeout > 180s without DLR)
   [UNKNOWN]
```

- **CREATED**: Emergency event occurred, recipient notification record formed.
- **QUEUED**: Ready in the persistent outbox table with priority index.
- **SENT**: Downstream carrier/gateway (SMS gateway, FCM push, APNs) acknowledged ingestion.
- **DELIVERED**: Carrier Delivery Receipt (DLR) or device receipt callback confirms physical arrival on hardware.
- **FAILED**: Permanent delivery failure (invalid MSISDN, carrier unreachable).
- **UNKNOWN**: Transient gateway timeout without delivery confirmation within 180 seconds; triggers failover adapter.
