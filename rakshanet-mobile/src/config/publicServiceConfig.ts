/**
 * publicServiceConfig.ts
 *
 * RAKSHANET – PUBLIC SERVICE EDITION
 *
 * Core Principles:
 * 1. 100% FREE for all citizens, students, women, and families forever.
 * 2. ZERO subscriptions, paywalls, or feature restrictions.
 * 3. ZERO advertisements on any screen.
 * 4. ZERO data monetization: No tracking, selling, or commercial broker sharing.
 * 5. NO payment method or financial information is ever required.
 * 6. Government partnership & institutional/campus deployment ready.
 * 7. TRANSPARENT AFFILIATION POLICY: Does NOT claim official government
 *    approval or endorsement unless an executed bilateral MoU exists.
 */

import { EmergencyNumbers } from './index';
import type {
  GovernmentIntegrationConfig,
  CampusSecurityEndpoint,
  PublicServiceCharter,
} from '../types';

export const PUBLIC_SERVICE_CHARTER: PublicServiceCharter = {
  editionName: 'RakshaNet Public Service Edition',
  isCompletelyFree: true,
  zeroAdsGuarantee: true,
  zeroDataMonetization: true,
  noPaymentRequired: true,
  privacyArchitecture: 'Local-first, client-encrypted, zero tracking telemetry sales',
  contactAllowance: 'Unlimited guardians for all citizens',
  evidenceRetention: '90 days encrypted local vault',
};

/**
 * Explicit non-endorsement legal disclosure.
 * Displayed prominently in the Public Service Hub & about sections.
 */
export const OFFICIAL_STATUS_NOTICE =
  'RakshaNet is an independent, open public-service initiative designed for citizen protection, campus safety, and potential institutional adoption. RakshaNet is NOT currently operated, officially endorsed, or directly funded by the Government of India, any State Government, or Police Department. Emergency helpline buttons initiate native telephone calls to national helplines (112, 1091, 100).';

/**
 * Standardized integration profiles for future authorized government systems.
 * Clearly states the integration status as 'READY_STANDARDIZED' while operating
 * via native telephony until formal institutional authorization is connected.
 */
export const GOVERNMENT_INTEGRATIONS: GovernmentIntegrationConfig[] = [
  {
    serviceName: 'Emergency Response Support System (ERSS 112)',
    departmentCode: 'MHA_ERSS_112',
    status: 'READY_STANDARDIZED',
    statusLabel: 'Standard Protocol Ready',
    description:
      'Compliant with national CAD (Computer Aided Dispatch) and CAP v1.2 incident data schemas. Ready for direct API dispatch when formal state ERSS authorization is connected.',
    isOfficialEndorsement: false,
    disclaimer:
      'Direct API dispatch is inactive. Emergency SOS connects directly via standard telephony dialer to 112.',
    standardProtocol: 'ERSS CAD XML/JSON & Common Alerting Protocol (CAP v1.2)',
    emergencyDialNumber: EmergencyNumbers.nationalEmergency,
  },
  {
    serviceName: 'National Women Helpline (1091 / 181)',
    departmentCode: 'MWCD_WHL_1091',
    status: 'READY_STANDARDIZED',
    statusLabel: 'Direct Telephony Active',
    description:
      'Direct one-tap connection to national women in distress counseling and emergency response helplines.',
    isOfficialEndorsement: false,
    disclaimer: 'Calls are routed via standard cellular telephony.',
    standardProtocol: 'Universal Toll-Free Telephony Bridge',
    emergencyDialNumber: EmergencyNumbers.womenHelpline,
  },
  {
    serviceName: 'Crime and Criminal Tracking Network & Systems (CCTNS)',
    departmentCode: 'NCRB_CCTNS_FIR',
    status: 'READY_STANDARDIZED',
    statusLabel: 'Schema Ready for Zero FIR',
    description:
      'Incident documentation exports formatted to match Supreme Court mandated Zero FIR legal reporting standards.',
    isOfficialEndorsement: false,
    disclaimer:
      'Provides timestamped incident evidence logs to assist victims in filing official FIRs at physical police stations.',
    standardProtocol: 'Zero FIR Standard Incident Schema (CrPC / BNS Compliant)',
    emergencyDialNumber: EmergencyNumbers.police,
  },
  {
    serviceName: 'National Cyber Crime Reporting Portal (1930)',
    departmentCode: 'MHA_I4C_1930',
    status: 'READY_STANDARDIZED',
    statusLabel: 'Advisory Ready',
    description:
      'Standardized reporting checklist for digital harassment, stalking, and cyber threats.',
    isOfficialEndorsement: false,
    disclaimer: 'Complaints must be filed at cybercrime.gov.in or via helpline 1930.',
    standardProtocol: 'I4C Cyber Incident Standard Format',
    emergencyDialNumber: '1930',
  },
];

/**
 * Institutional & Campus Deployment Profiles.
 * Universities, colleges, tech parks, and hostels can configure localized security desks.
 */
export const CAMPUS_DEPLOYMENT_TEMPLATES: CampusSecurityEndpoint[] = [
  {
    campusId: 'campus_univ_demo',
    institutionName: 'University & College Campus Profile',
    securityControlRoomPhone: '080-22942583',
    wardenHelpdeskPhone: '080-25591325',
    geofenceRadiusKm: 2.5,
    centerLatitude: 12.9716,
    centerLongitude: 77.5946,
    isActive: true,
    deploymentNotes:
      'Configured for localized security booth response, campus hostel safe routes, and warden alert broadcasts.',
  },
  {
    campusId: 'campus_techpark_demo',
    institutionName: 'IT & Industrial Tech Park Corridor',
    securityControlRoomPhone: '080-25191091',
    wardenHelpdeskPhone: undefined,
    geofenceRadiusKm: 3.0,
    centerLatitude: 12.9832,
    centerLongitude: 77.6033,
    isActive: true,
    deploymentNotes:
      'Optimized for late-night commute escort check-ins, transit bus bays, and perimeter patrol communication.',
  },
];
