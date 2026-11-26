# RAKSHANET STATUTORY COMPLIANCE & PRIVACY FRAMEWORK (INDIA)

> [!IMPORTANT]
> **LEGAL NOTICE & MANDATORY COUNSEL REVIEW**:
> This documentation constitutes the technical, organizational, and operational privacy framework of the RakshaNet Women's Safety Platform. In accordance with Indian legal professional standards, this document does not constitute formal legal certification or substitute for customized legal advice. **All statutory clauses herein must be formally reviewed and ratified by qualified Indian legal counsel prior to formal government deployment.**

---

## 1. APPLICABLE INDIAN STATUTORY REGIME & COMMENCEMENT TIMELINES

### 1.1 Digital Personal Data Protection Act, 2023 (DPDP Act, 2023)
- **Act Enactment**: Passed by Parliament and received Presidential assent on August 11, 2023.
- **Rules Formulation**: Digital Personal Data Protection Rules, 2025.
- **Applicable Commencement Timelines**: Phased enforcement by the Central Government via notification in the Official Gazette under Section 1(2). Provisions relating to Data Protection Board of India (DPBI), Consent Manager framework, and Data Fiduciary obligations have designated transition compliance grace periods (ranging from 12 to 24 months for general entities, with expedited adherence expected for public service entities handling sensitive citizen data).

### 1.2 Information Technology Act, 2000 & CERT-In Directions (Sec 70B)
- **Cyber Security Directions (April 28, 2022)**: Mandates reporting of cyber incidents to the Indian Computer Emergency Response Team (CERT-In) **within 6 hours** of noticing the incident.
- **Log Retention**: Secure maintenance of system, audit, and connection logs for **180 calendar days within Indian jurisdiction**.

---

## 2. STATUTORY PRIVACY POLICY & TERMS OF USE SUMMARY

### 2.1 Purpose Limitation (Section 6 DPDP)
RakshaNet collects personal data exclusively for the following specified, legitimate public safety purposes:
1. **Emergency SOS Broadcast**: Transmitting live GPS coordinates and distress flags to designated contacts and statutory responders (112 / ERSS).
2. **Transit & Commute Protection**: Monitoring journey progress and detecting route deviation during active transit.
3. **Evidence Preservation**: Encrypting ambient audio and photo documentation strictly during active distress.
4. **Civic Hazard Warning**: Disseminating community hazard warnings with location anonymized to a 100m grid.

### 2.2 Unconditional Right to Withdraw Consent (Section 6(4) DPDP)
- Any registered citizen may withdraw consent for any processing activity via the in-app **Privacy & Data Governance Dashboard** at any time.
- Withdrawal of consent does not affect the legality of emergency operations conducted prior to revocation.

### 2.3 Right to Erasure / Account Deletion (Section 12(3) DPDP)
- The user has an absolute statutory right to demand the irreversible deletion of their personal data.
- RakshaNet provides a one-tap cryptographic purge mechanism that cleanses local secure storage partitions, cached GPS coordinates, evidence logs, and contact associations.

### 2.4 Right to Data Portability (Section 12(1) DPDP)
- Users can export a machine-readable JSON archive of all personal data, consent timestamps, and access audit logs directly from the application.

---

## 3. EVIDENCE & DATA RETENTION POLICY

| Data Category | Purpose | Retention Period | Storage Location | Purge Mechanism |
| :--- | :--- | :--- | :--- | :--- |
| **Live GPS Stream** | Emergency navigation & response | Active session + 24 hours | Encrypted in-memory & local cache | Auto-purged; overwritten by newer fix |
| **Emergency Audio Recording** | Forensic incident evidence | Configurable: 7, 30, or 90 days (Default: 30 days) | Encrypted sandbox application directory | Cryptographic shredding upon window expiry |
| **Emergency Contacts** | Distress SMS and call dispatch | Until edited or deleted by user | Encrypted device storage | User-controlled instant deletion |
| **Civic Hazard Reports** | Community danger alerts | 48 hours active; 30 days archived | Local/server municipal database | Coordinate blurred (100m grid); auto-archived |
| **System Security Logs** | CERT-In statutory compliance | 180 calendar days | Isolated audit storage | FIFO circular log rotation |

---

## 4. CERT-In INCIDENT RESPONSE & DATA BREACH WORKFLOW

In compliance with CERT-In directions under Section 70B(6) of the Information Technology Act, 2000:

```mermaid
flowchart TD
    D["Anomaly / Security Event Detected"] --> T["Triage & Impact Assessment (Hour 0 - 1)"]
    T --> Contain["Containment & Isolation (Hour 1 - 2)"]
    Contain --> Eval{"Affects Sensitive Citizen Data?"}
    
    Eval -- YES --> CERT["1. Report to CERT-In (Within 6 Hours)"]
    Eval -- YES --> DPBI["2. Intimate DPBI & Affected Citizens (DPDP Sec 8(6))"]
    Eval -- NO --> InternalLog["Log in Internal CERT-In Audit Ledger"]
    
    CERT --> Remediation["Forensic Remediation & Log Preservation (180 Days)"]
    DPBI --> Remediation
    Remediation --> Close["Post-Incident Root-Cause Review & Closure"]
```

### 4.1 Statutory Notification Contacts:
- **CERT-In Incident Reporting Desk**: `incident@cert-in.org.in` | Toll-Free: `1800-11-4949`
- **Designated Incident Response Officer**: Chief Information Security Officer (CISO), RakshaNet Public Service Trust.
- **Reporting Deadline**: Strictly within **6 hours** of incident confirmation.

---

## 5. STATUTORY GRIEVANCE REDRESSAL MECHANISM (SECTION 13 DPDP)

Any citizen or data principal may file a privacy grievance regarding data handling or rights enforcement:

- **Designated Grievance Redressal Officer**: Statutory Privacy & Compliance Officer
- **Email Address**: `grievance.officer@rakshanet.in`
- **Physical Address**: RakshaNet Public Service Trust, Legal & Compliance Dept, New Delhi - 110001, India
- **Statutory Resolution Period**: A formal written resolution must be communicated **within 30 calendar days** of receiving the grievance.
- **Appellate Recourse**: If unsatisfied with the Grievance Officer's resolution, the citizen may appeal to the **Data Protection Board of India (DPBI)**.

---

## 6. VENDOR & DATA PROCESSOR REGISTER

| Vendor / Processor | Service Provided | Data Shared | Privacy Safeguard | Jurisdiction |
| :--- | :--- | :--- | :--- | :--- |
| **Telecom Operators (Cellular)** | Emergency SMS & Voice Calls | Recipient phone number, distress text | Standard SIM baseband / No cloud storage | India |
| **OpenStreetMap / MapTiler** | Map raster visual tiles | Anonymized bounding box tile request | Zero PII or GPS coordinates transmitted | Global / Cached locally |
| **Local Device OS (Android/iOS)** | Hardware sensor access | Accelerometer, GPS, Audio | Sandboxed permissions governed by OS | Local Device |
| **Government ERSS-112** | Emergency CAD integration *(when formally authorized via MoU)* | Caller phone, live coordinates, incident type | Encrypted API over HTTPS/TLS 1.3 | Indian Government Server |

*Note: RakshaNet utilizes zero third-party commercial advertising, behavioral tracking, or data monetization SDKs.*
