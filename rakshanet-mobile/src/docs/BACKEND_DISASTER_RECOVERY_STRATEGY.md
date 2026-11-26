# RakshaNet Backend Disaster Recovery (DR) & Business Continuity Strategy

## 1. Objectives & RPO / RTO Targets

Mission-critical women's safety platforms demand near-zero data loss and rapid recovery:
- **Recovery Point Objective (RPO)**: $\le 1$ minute for active SOS incidents & breadcrumbs. Continuous Write-Ahead Logging (WAL) archiving to secondary geo-region.
- **Recovery Time Objective (RTO)**: $\le 5$ minutes for automated failover to standby database cluster.
- **Data Retention**: 180-day immutable storage for audit logs (CERT-In mandate) and DPDP 2023 compliance records.

---

## 2. Multi-Region Replication Architecture

```
  Primary Region: AWS ap-south-1 (Mumbai) / Supabase Core
       │
       ├─► Synchronous Replication ──► Local AZ Standby (Zero RPO)
       │
       └─► Asynchronous Stream (WAL) ─► Disaster Secondary: AWS ap-south-2 (Hyderabad)
                                         (RPO < 1m, Hot Standby Ready)
```

1. **Continuous Backup**:
   - Automated Daily Base Backups at 02:00 IST.
   - Point-in-Time Recovery (PITR) with continuous WAL archiving to encrypted S3 bucket.
2. **Geo-Redundant Failover Protocol**:
   - Automated health probes check `/health` every 10 seconds.
   - If primary region fails 3 consecutive health probes (30 seconds), Route 53 DNS DNS Failover directs API traffic to secondary read/write cluster in Hyderabad.

---

## 3. Failure Mode Matrix & Mitigation Strategies

| Failure Scenario | Impact | Automated Resilience Mechanism |
| :--- | :--- | :--- |
| **1. Sudden SOS Spike (e.g. 10,000 req/sec)** | DB connection exhaustion | Upstream connection pooling (PgBouncer), token-bucket rate limiting, local queue buffer. |
| **2. Primary Database Outage** | Write operations fail | Client falls back to Local Emergency Event Queue (AsyncStorage) with offline retry. Standby promoted. |
| **3. Mobile Network Interruption** | HTTP/REST drops | SIM-based native telephony (Direct 112 speed-dial & SMS broadcast) completely bypassing IP network. |
| **4. Primary SMS Gateway Outage (MSG91)** | SMS delivery halts | Dynamic Failover Adapter switches to Twilio secondary carrier within 15 seconds. |
| **5. Duplicate SOS Requests** | Threat of false alerts | Server-side Idempotency Key deduplication within 10-minute window; only 1 incident generated. |
| **6. GPS / Location Hardware Failure** | Missing coordinates | `lastKnownLocation` cache fallback with staleness meter and cellular cell-tower / IP triangulation advisory. |
| **7. Evidence Storage Failure** | S3 upload failure | Client holds encrypted evidence in local sandbox (`rakshanet_evidence/`) and defers upload until storage health is restored. |

---

## 4. Structured Logging & Health Probes

- Health Endpoint: `GET /health` returns:
  - Database connectivity & replica lag ($< 2$s)
  - Redis / Queue worker depth
  - SMS & Push gateway reachability
- Structured Logging Schema: JSON logs containing `timestamp`, `level`, `traceId`, `userId` (hashed), `action`, `latencyMs`, and `error`.
