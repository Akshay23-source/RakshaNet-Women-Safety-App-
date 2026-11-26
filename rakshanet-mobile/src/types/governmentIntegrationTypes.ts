/**
 * governmentIntegrationTypes.ts
 *
 * RAKSHANET GOVERNMENT & PUBLIC-INSTITUTION INTEGRATION ARCHITECTURE
 *
 * Formal contracts for:
 * - Module 1: Institutional Dashboard (Colleges, Universities, Hostels, Workplaces)
 * - Module 2: Authorized Responder Dashboard (MoU-Gated, Role-Based Access)
 * - Module 3: Government Integration Adapters (ERSS-112, Police CAD, 181, Sakhi, NALSA)
 * - Module 4: Public Impact Reporting (Differential privacy, k-anonymity threshold >= 10)
 * - Module 5: Government Presentation Mode (Synthetic Demo Data, Pilot Deployment Proposal)
 *
 * NON-NEGOTIABLE GUARANTEES:
 * 1. Integration readiness, NOT claim of direct government authorization.
 * 2. Institutional admins NEVER receive personal live locations or evidence without explicit consent.
 * 3. Zero fake government API endpoints or simulated dispatch confirmations.
 * 4. Zero unauthorized government seals, logos or false state endorsements.
 */

export type InstitutionType =
  | 'COLLEGE_UNIVERSITY'
  | 'WOMENS_HOSTEL'
  | 'WORKPLACE_OFFICE'
  | 'PUBLIC_TRANSIT_STATION'
  | 'MUNICIPAL_FACILITY';

export type InstitutionVerificationStatus =
  | 'PENDING_DOCUMENTATION'
  | 'VERIFIED_OFFICIAL'
  | 'SUSPENDED'
  | 'REVOKED';

export interface CampusSafetyZone {
  zoneId: string;
  name: string;
  boundaryType: 'GEO_POLYGON' | 'RADIAL_GEO_FENCE';
  centerLatitude: number;
  centerLongitude: number;
  radiusMeters: number;
  securityContactNumber: string;
  lightingStatus: 'WELL_LIT' | 'PARTIALLY_LIT' | 'POORLY_LIT';
  cctvSurveillance: boolean;
  emergencyPostAvailable: boolean;
}

export interface InstitutionalContact {
  id: string;
  name: string;
  role: 'CHIEF_WARDEN' | 'SECURITY_HEAD' | 'ICC_PRESIDING_OFFICER' | 'CAMPUS_COUNSELOR' | 'NODAL_OFFICER';
  phone: string;
  email: string;
  isAvailable24x7: boolean;
  jurisdictionNotes: string;
}

export interface InstitutionalProfile {
  institutionId: string;
  legalEntityName: string;
  type: InstitutionType;
  registrationNumber: string; // e.g. AISHE code / CIN / Trust Registration
  verificationStatus: InstitutionVerificationStatus;
  state: string;
  district: string;
  address: string;
  primaryNodalOfficer: InstitutionalContact;
  safetyZones: CampusSafetyZone[];
  emergencyContacts: InstitutionalContact[];
  authorizedStaffCount: number;
  createdAt: string;
}

// ─── MODULE 2: AUTHORIZED RESPONDER DASHBOARD (MoU GATED) ──────────────────

export type ResponderRole =
  | 'UNAUTHORIZED_VIEWER' // Access blocked
  | 'DESK_CALL_TAKER'    // Initial triage
  | 'FIELD_DISPATCHER'   // Patrol assignment
  | 'NODAL_SUPERVISOR'   // Escalation & signoff
  | 'STATUTORY_AUDITOR'; // Read-only audit log

export type IncidentTriageStatus =
  | 'NEW_UNACKNOWLEDGED'
  | 'DISPATCHED_TO_FIELD'
  | 'RESPONDER_ON_SCENE'
  | 'RESOLVED_CITIZEN_SAFE'
  | 'ESCALATED_TO_CRIMINAL_JUSTICE'
  | 'FALSE_ALARM_VERIFIED';

export interface AuthorizedResponderIncident {
  incidentId: string;
  category: 'HARASSMENT_ASSAULT' | 'STALKING_THREAT' | 'MEDICAL_EMERGENCY' | 'TRANSIT_DEVIATION' | 'ACCIDENT';
  urgency: 'CRITICAL_IMMEDIATE' | 'HIGH_ELEVATED' | 'MEDIUM_ASSISTANCE';
  timestamp: string;
  roughLocation: {
    district: string;
    neighborhood: string;
    landmark?: string;
    approxLat?: number; // Only exposed if citizen explicitly opted into Institutional Escalation
    approxLng?: number;
    hasConsentForPreciseLocation: boolean;
  };
  triageStatus: IncidentTriageStatus;
  assignedUnitId?: string;
  assignedResponderName?: string;
  acknowledgedAt?: string;
  resolvedAt?: string;
  resolutionSummary?: string;
  auditTrail: {
    timestamp: string;
    officerId: string;
    action: string;
    notes: string;
  }[];
}

// ─── MODULE 3: GOVERNMENT INTEGRATION ADAPTERS ──────────────────────────────

export type GovernmentServiceAdapterType =
  | 'ERSS_112_CAD'               // Emergency Response Support System (MHA)
  | 'STATE_POLICE_CCR'           // State Police Dial 100/112 Central Control Room
  | 'WOMEN_HELPLINE_181'         // Ministry of Women & Child Development
  | 'ONE_STOP_CENTRE_SAKHI'      // Sakhi OSC Management Directory
  | 'LEGAL_AID_NALSA'            // National Legal Services Authority 15100
  | 'HEALTH_AMBULANCE_108';      // National Health Mission EMRI 108

export type IntegrationAuthorizationStatus =
  | 'NOT_CONFIGURED'             // Standard citizen device default
  | 'FORMAL_MOU_PENDING'         // Under government evaluation
  | 'PILOT_AUTHORIZED'           // Test sandbox with state dept
  | 'PRODUCTION_AUTHORIZED';     // Active bilateral government API

export interface GovernmentAdapterConfig {
  adapterType: GovernmentServiceAdapterType;
  officialServiceName: string;
  controllingMinistryOrDept: string;
  statutoryHelpline: string;
  verifiedExternalPortalUrl: string;
  authorizationStatus: IntegrationAuthorizationStatus;
  endpointUrl?: string; // Undefined until formal production authorization
  authType: 'MUTUAL_TLS_CERT' | 'OAUTH2_GOVT_BEARER' | 'TELEPHONY_FALLBACK';
  maxRetries: number;
  retryBackoffMs: number;
}

export interface AdapterTransmissionResult {
  adapterType: GovernmentServiceAdapterType;
  success: boolean;
  deliveryChannelUsed: 'GOVERNMENT_API' | 'TELEPHONY_112_CALL_ACTION' | 'OFFICIAL_SMS_GATEWAY';
  trackingReferenceId: string;
  timestamp: string;
  statusNotice: string;
  statutoryHelplineFallback: string;
}

// ─── MODULE 4: PUBLIC IMPACT & AGGREGATED REPORTING (K-ANONYMITY >= 10) ────

export interface PublicImpactReport {
  reportingPeriod: string;
  generatedAt: string;
  privacyGuarantee: 'K_ANONYMITY_THRESHOLD_10_APPLIED';
  metrics: {
    totalRegisteredCitizensAggregated: number;
    activeProtectedJourneysCount: number;
    emergencyIncidentsLogged: number;
    incidentCategoryBreakdown: {
      harassmentAssault: number;
      medicalEmergency: number;
      transitDeviations: number;
      domesticSafetyEscalations: number;
      accidentalTriggersCancelled: number;
    };
    civicHazardsReported: number;
    civicHazardsResolvedByMunicipalities: number;
    averageSOSDispatchLatencySeconds: number;
    offlineIncidentQueueDrainRatePercent: number;
  };
  regionalSummaries: {
    state: string;
    district: string;
    totalIncidentsRoundedToTens: number; // e.g. 40, 50 (never exact small counts like 1 or 2)
    predominantCategory: string;
  }[];
}
