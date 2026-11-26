export type AppMode = 'production' | 'demo';

export interface LocationCoordinates {
  latitude: number;
  longitude: number;
  altitude?: number | null;
  accuracy?: number | null;
  speed?: number | null;
  heading?: number | null;
  timestamp?: number;
  address?: string;
}

// For compatibility with web codebase (lat/lng aliases)
export interface Location {
  lat: number;
  lng: number;
  latitude?: number;
  longitude?: number;
  address?: string;
  accuracy?: number;
  speed?: number;
  heading?: number;
  timestamp?: string;
  isUnavailable?: boolean;
  error?: string;
}

export type DeliveryChannel =
  | 'SMS'
  | 'CELLULAR_VOICE'
  | 'TELEPHONY'
  | 'INTERNET_PUSH'
  | 'INTERNET_BACKEND'
  | 'BLUETOOTH_LE'
  | 'WIFI_DIRECT'
  | 'LORA_EXTERNAL_HARDWARE'
  | 'SATELLITE_EXTERNAL_HARDWARE';

export type HardwareChannelSupportStatus =
  | 'AVAILABLE_ACTIVE'
  | 'AVAILABLE_IDLE'
  | 'UNSUPPORTED_ON_DEVICE'
  | 'HARDWARE_DISCONNECTED'
  | 'DISABLED_BY_USER'
  | 'PERMISSION_DENIED';

export interface HardwareChannelState {
  channel: DeliveryChannel;
  displayName: string;
  isStandardPhoneHardware: boolean;
  status: HardwareChannelSupportStatus;
  lastTestedAt?: string;
  notes: string;
}

export type DeliveryStatus = 'PENDING' | 'QUEUED_OFFLINE' | 'DELIVERED' | 'FAILED' | 'UNAVAILABLE';

export interface DeliveryAttempt {
  contactId: string;
  contactName: string;
  phone: string;
  channel: DeliveryChannel;
  status: DeliveryStatus;
  timestamp: string;
  error?: string;
  acknowledged?: boolean;
  retryCount?: number;
  lastRetryAt?: string;
}

export interface CachedLastKnownLocation {
  lat: number;
  lng: number;
  accuracy: number | null;
  timestamp: number;
  formattedTime: string;
  address?: string;
  isStale: boolean;
}

export interface QueuedEmergencyEvent {
  queueId: string;
  incidentId: string;
  type: SOSType;
  category: EmergencyCategory;
  alertMode: AlertMode;
  source: ActivationSource;
  timestamp: string;
  location: CachedLastKnownLocation | null;
  deliveryAttempts: DeliveryAttempt[];
  retryCount: number;
  maxRetries: number;
  status: 'PENDING_RETRY' | 'SYNCING' | 'RESOLVED_SYNCED' | 'FAILED_PERMANENT';
  conflictResolutionStrategy: 'SERVER_AUTHORITATIVE' | 'CLIENT_MERGE_APPEND' | 'LATEST_TIMESTAMP_WINS';
  lastAttemptAt?: string;
  lastSyncError?: string;
}

export interface OfflineSafetyGuide {
  id: string;
  category: 'SELF_DEFENCE' | 'FIRST_AID' | 'DOMESTIC_ABUSE' | 'CYBER_CRIME' | 'LEGAL_RIGHTS' | 'TRAVEL_SECURITY';
  title: string;
  summary: string;
  steps: string[];
  helpline: string;
  statutorySource: string;
  lastVerifiedDate: string;
}

export interface OfflineFirstAidInstruction {
  id: string;
  condition: string;
  criticalStep1: string;
  immediateActions: string[];
  contraindications: string[]; // What NEVER to do
  callEmergencyNumber: string;
}

export interface EmergencyEventRecord {
  id: string;
  sosId: string;
  type: SOSType;
  timestamp: string;
  location: Location | null;
  status: SOSStatus;
  resolvedAt?: string;
  resolvedBy?: string;
  deliveryAttempts: DeliveryAttempt[];
  evidenceCount: number;
}

export interface EmergencyContact {
  id: string;
  userId?: string;
  name: string;
  phone: string;
  relationship: string;
  priority: number;
  isPrimary?: boolean;
}

export type SOSType =
  | 'EMERGENCY'
  | 'ATTACK'
  | 'HARASSMENT'
  | 'ACCIDENT'
  | 'MEDICAL'
  | 'SHAKE'
  | 'JOURNEY_ANOMALY'
  | 'RIDE_ANOMALY';

export type AlertMode = 'LOUD' | 'SILENT';

export type ActivationSource =
  | 'IN_APP_BUTTON'
  | 'SHAKE_SENSOR'
  | 'VOICE_COMMAND'
  | 'SMARTWATCH_BLE'
  | 'THREAT_MODE'
  | 'JOURNEY_DEVIATION'
  | 'RIDE_PANIC'
  | 'WIDGET';

export type EmergencyCategory =
  | 'GENERAL_EMERGENCY'
  | 'HARASSMENT_ASSAULT'
  | 'MEDICAL_EMERGENCY'
  | 'ACCIDENT_TRANSPORT'
  | 'STALKING_THREAT';

export type SOSResolutionStatus =
  | 'ACTIVE'
  | 'PENDING_CANCELLATION'
  | 'CANCELLED_ACCIDENTAL'
  | 'RESOLVED_SAFE'
  | 'ESCALATED';

export interface MedicalSafetyDetails {
  bloodGroup?: string;
  allergies?: string;
  medications?: string;
  emergencyNotes?: string;
}

export type ShakeSensitivity = 'LOW' | 'MEDIUM' | 'HIGH';

export interface ShakeConfig {
  enabled: boolean;
  sensitivity: ShakeSensitivity;
  alertMode: AlertMode;
  requiredShakes: number;
  windowMs: number;
}

export interface VoiceSosConfig {
  enabled: boolean;
  alertMode: AlertMode;
  triggerPhrases: string[];
  userConsentGranted: boolean;
  isListening?: boolean;
}

export type SOSStatus = 'ACTIVE' | 'RESOLVED' | 'CANCELLED';

export type NetworkStage = 'CONTACT' | 'MESH' | 'ESP' | 'LORA' | 'SATELLITE' | 'DELIVERED';

export interface EscalationLog {
  stage: string;
  timestamp: string;
  status: 'SUCCESS' | 'FAILED' | 'TIMEOUT';
  message: string;
}

export interface EvidenceItem {
  id: string;
  sosId: string;
  filePath: string;
  fileType: 'audio' | 'video' | 'image';
  duration?: number;
  uploadedAt: string;
  syncedToCloud: boolean;
  fileSize?: number;
}

export interface SOS {
  id: string;
  incidentId: string;
  userId: string;
  type: SOSType;
  category: EmergencyCategory;
  alertMode: AlertMode;
  activationSource: ActivationSource;
  timestamp: string;
  location: Location;
  confidence: number;
  status: SOSStatus;
  resolutionStatus?: SOSResolutionStatus;
  isGracePeriodActive?: boolean;
  cancelCountdownSeconds?: number;
  networkStage: NetworkStage;
  networkUsed: string | null;
  helpersAlerted: number;
  respondedBy: string | null;
  responderETA?: string;
  responseTime?: string;
  evidence: EvidenceItem[];
  escalationLog: EscalationLog[];
  deliveryAttempts?: DeliveryAttempt[];
  deliverySummary?: {
    totalContacts: number;
    deliveredCount: number;
    failedCount: number;
    pendingCount: number;
  };
  medicalDetails?: MedicalSafetyDetails;
  resolvedAt?: string;
  resolvedBy?: string;
}

export interface Helper {
  id: string;
  userId: string;
  name: string;
  phone: string;
  location: Location;
  availability: boolean;
  rating: number;
  distance: number;
  responseTime: string;
  helpedCount: number;
}

export type TravelMode = 'WALKING' | 'CAB_AUTO' | 'TRANSIT_METRO' | 'DRIVING_TWO_WHEELER';

export type JourneySafetyStatus =
  | 'SAFE'
  | 'ADVISORY_STOP'
  | 'ADVISORY_DEVIATION'
  | 'ADVISORY_DELAY'
  | 'CHECK_IN_DUE'
  | 'ESCALATED';

export interface JourneyThresholds {
  maxDeviationMeters: number;       // default: 500m
  maxStopDurationMinutes: number;   // default: 5 mins
  arrivalGraceMinutes: number;      // default: 5 mins
  checkInIntervalMinutes: number;   // default: 15 mins
  responseTimeoutSeconds: number;   // default: 60s for "Are you safe?" prompt
  lowBatteryAlertPercent: number;   // default: 20%
}

export interface JourneySafetyAlert {
  id: string;
  type: 'DEVIATION' | 'UNEXPECTED_STOP' | 'ARRIVAL_DELAY' | 'MISSED_CHECKIN' | 'LOW_BATTERY' | 'GPS_LOSS';
  title: string;
  message: string;
  timestamp: string;
  resolved: boolean;
}

export interface JourneyHistoryItem {
  id: string;
  destinationName: string;
  travelMode: TravelMode;
  startedAt: string;
  completedAt: string;
  totalDurationMinutes: number;
  totalDistanceKm: number;
  status: 'COMPLETED' | 'CANCELLED' | 'ESCALATED';
  incidentAlertsCount: number;
}

export interface SafeJourney {
  id: string;
  userId: string;
  destinationName: string;
  startLocation: Location;
  destinationLocation: Location;
  currentLocation?: Location;
  travelMode: TravelMode;
  selectedContactIds: string[];
  startedAt: string;
  expectedArrivalTime: string;
  estimatedDurationMinutes: number;
  initialDistanceKm: number;
  remainingDistanceKm: number;
  checkInIntervalMinutes: number;
  lastCheckInAt: string;
  nextCheckInDueAt: string;
  status: 'ONGOING' | 'COMPLETED' | 'OVERDUE' | 'EMERGENCY_TRIGGERED' | 'CANCELLED';
  safetyStatus: JourneySafetyStatus;
  safetyScore: number;
  trustedContactAlerted: boolean;
  thresholds: JourneyThresholds;
  alerts: JourneySafetyAlert[];
  waypointHistory: Location[];
  lastMovementLocation?: Location;
  lastMovementTimestamp?: string;
  isPromptingSafetyCheck: boolean;
  safetyPromptReason?: string;
  safetyPromptTimeoutAt?: string;
}

export type SafetyLocationType = 'police' | 'hospital' | 'safe_stay' | 'pharmacy' | 'metro';

export interface SafetyLocation {
  id: string;
  name: string;
  type: SafetyLocationType;
  address: string;
  location: Location;
  distanceKm: number;
  phone: string;
  isOpen24Hours: boolean;
}

export interface SafetyAlert {
  id: string;
  title: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  area: string;
  timestamp: string;
  verified: boolean;
}

export interface PoliceComplaint {
  id: string;
  userId: string;
  category: 'HARASSMENT' | 'STALKING' | 'DOMESTIC_VIOLENCE' | 'CYBER_CRIME' | 'PHYSICAL_ASSAULT' | 'OTHER';
  description: string;
  location: Location;
  timestamp: string;
  isAnonymous: boolean;
  victimName?: string;
  victimPhone?: string;
  evidenceUris: string[];
  status: 'SUBMITTED' | 'UNDER_REVIEW' | 'ACTION_TAKEN';
}

export interface UserProfile {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  bloodGroup: string;
  emergencyNote?: string;
  isHelper: boolean;
  registeredAt: string;
}

export interface BatteryStatus {
  level: number;       // 0 - 100
  isCharging: boolean;
  isLowBattery: boolean;
}

// BATTERY SAFETY TYPES

export type BatteryWarningLevel = 'MODERATE' | 'LOW' | 'CRITICAL';

export interface BatteryThresholds {
  moderate: number;   // e.g. 20%
  low: number;        // e.g. 10%
  critical: number;   // e.g. 5%
}

export interface BatterySafetyState {
  level: number | null;
  isCharging: boolean;
  isNativeBatteryAvailable: boolean;
  warningLevel: BatteryWarningLevel | null;
  isSavingsModeActive: boolean;
  lastKnownLocation: LocationCoordinates | null;
  lastSavedAt: string | null;
  thresholds: BatteryThresholds;
  acknowledgedLevels: Set<BatteryWarningLevel>;
}

export interface BatterySafetyEvent {
  type:
    | 'WARNING_MODERATE'
    | 'WARNING_LOW'
    | 'WARNING_CRITICAL'
    | 'SAVINGS_MODE_ACTIVATED'
    | 'SAVINGS_MODE_DEACTIVATED'
    | 'LOCATION_SAVED'
    | 'CHARGING_RESUMED'
    | 'PLATFORM_UNAVAILABLE';
  level: number | null;
  timestamp: string;
  message: string;
}

// FAKE CALL TYPES

export type FakeCallPhase = 'COUNTDOWN' | 'RINGING' | 'ACTIVE' | 'ENDED';

export interface FakeCallConfig {
  callerName: string;
  callerInitials: string;
  avatarColor: string;
  phoneDisplay: string;
  delaySeconds: number;
  /** Audio scenario key — null means silent */
  audioScenario: string | null;
  repeatRinging: boolean;
}

export interface FakeCallSession {
  id: string;
  config: FakeCallConfig;
  phase: FakeCallPhase;
  countdownRemaining?: number;
  startedAt: string;
  answeredAt?: string;
  endedAt?: string;
  /** Always true — guard against future misuse */
  isSimulated: true;
}

export interface FakeCallPreset {
  id: string;
  label: string;
  callerName: string;
  callerInitials: string;
  avatarColor: string;
  phoneDisplay: string;
  audioScenario: string | null;
  audioLabel: string;
}

// SAFE CHECK-IN SYSTEM TYPES

/** Escalation behavior when user does not respond to a check-in */
export interface CheckInEscalationBehavior {
  /** Send an in-app + push reminder after this many seconds of no response */
  reminderAfterSeconds: number;        // e.g. 60
  /** Auto-escalate to emergency workflow after this many total seconds of no response */
  escalationTimeoutSeconds: number;    // e.g. 180
  /** Whether to trigger system SOS on timeout (requires user confirmation initially) */
  triggerSOSOnTimeout: boolean;
  /** Custom message sent to contacts on escalation */
  escalationMessage?: string;
}

export type CheckInStatus =
  | 'PENDING'
  | 'CONFIRMED_SAFE'
  | 'ESCALATED'
  | 'MISSED'
  | 'CANCELLED';

export interface CheckIn {
  id: string;
  label: string;
  icon: string;
  scheduledAt: string;              // ISO timestamp
  createdAt: string;
  respondedAt?: string;
  status: CheckInStatus;
  escalation: CheckInEscalationBehavior;
  selectedContactIds: string[];
  templateId?: string;
  notificationIds: string[];        // Expo notification IDs for cancellation
  escalationReason?: string;
}

export interface CheckInHistoryItem {
  id: string;
  label: string;
  icon: string;
  scheduledAt: string;
  createdAt: string;
  respondedAt?: string;
  status: 'CONFIRMED_SAFE' | 'ESCALATED' | 'MISSED' | 'CANCELLED';
  escalationReason?: string;
  selectedContactIds: string[];
}

export interface CheckInTemplate {
  id: string;
  label: string;
  icon: string;
  defaultMinutes: number;
}

// THREAT MODE TYPES
export type ThreatModeStatus =
  | 'ACTIVE'           // User manually activated — feeling unsafe
  | 'ESCALATED'        // Silent SOS triggered
  | 'RESOLVED';        // User confirmed safe

export interface ThreatModeAction {
  id: string;
  type: 'SHARE_LOCATION' | 'SILENT_SOS' | 'LOUD_SOS' | 'CONTACT_TRUSTED' | 'CALL_EMERGENCY' | 'RECORD_EVIDENCE';
  timestamp: string;
  note?: string;
}

export interface NearbyPlace {
  id: string;
  name: string;
  type: 'POLICE_STATION' | 'HOSPITAL' | 'PHARMACY' | 'METRO_STATION' | 'MALL' | 'PETROL_PUMP' | 'FIRE_STATION';
  address: string;
  distanceMeters: number;
  phone?: string;
  isOpen: boolean;
  /** User-visible label shown in UI */
  typeLabel: string;
}

export interface ThreatModeSession {
  id: string;
  userId: string;
  activatedAt: string;
  resolvedAt?: string;
  status: ThreatModeStatus;
  activationLocation?: Location;
  currentLocation?: Location;
  isLocationShared: boolean;
  isEvidenceRecording: boolean;
  actionsLog: ThreatModeAction[];
  notifiedContactIds: string[];
  silentSOSTriggered: boolean;
  loudSOSTriggered: boolean;
}

export interface ThreatModeConfig {
  /** Seconds before auto-reminding user to confirm safe (0 = no auto-reminder) */
  autoReminderSeconds: number;
  /** Contacts to notify immediately on activation (subset of emergency contacts) */
  immediateNotifyContactIds: string[];
  /** Whether to share live location automatically on activation */
  autoShareLocation: boolean;
  /** Whether to auto-start evidence recording */
  autoStartRecording: boolean;
}

// SMART RIDE SAFETY TYPES
export type VehicleType = 'CAB' | 'AUTO' | 'TAXI' | 'OTHER';

export type RideSafetyStatus =
  | 'PROTECTED'
  | 'ADVISORY_STOP'
  | 'ADVISORY_DEVIATION'
  | 'ESCALATED'
  | 'ARRIVED_SAFELY';

export interface RideSafetyAlert {
  id: string;
  type: 'DEVIATION' | 'LONG_STOP' | 'PERMISSION_LOSS' | 'SAFETY_CHECK';
  title: string;
  message: string;
  timestamp: string;
  resolved: boolean;
}

export interface RideHistoryItem {
  id: string;
  vehicleNumber: string;
  vehicleType: VehicleType;
  driverName: string;
  driverPhone?: string;
  destinationName: string;
  startedAt: string;
  completedAt: string;
  totalDurationMinutes: number;
  status: 'ARRIVED_SAFELY' | 'ESCALATED' | 'CANCELLED';
  alertsCount: number;
}

export interface PlateScanResult {
  success: boolean;
  plateNumber?: string;
  confidence?: number;
  rawText?: string;
  imageUri?: string;
  source: 'CAMERA_OCR' | 'MANUAL_ENTRY';
  notice: string;
}

export interface SmartRide {
  id: string;
  userId: string;
  vehicleType: VehicleType;
  vehicleNumber: string;
  driverName: string;
  driverPhone?: string;
  destinationName: string;
  destinationLocation: Location;
  startLocation: Location;
  currentLocation?: Location;
  selectedContactIds: string[];
  startedAt: string;
  status: 'ACTIVE' | 'ARRIVED_SAFELY' | 'ESCALATED' | 'CANCELLED';
  safetyStatus: RideSafetyStatus;
  alerts: RideSafetyAlert[];
  lastMovementLocation?: Location;
  lastMovementTimestamp?: string;
  isPromptingSafetyCheck: boolean;
  safetyPromptReason?: string;
  safetyPromptTimeoutAt?: string;
  verificationStatus: 'MANUAL_UNVERIFIED' | 'OCR_CAPTURED' | 'GOVT_API_UNAVAILABLE';
  providerIntegration: {
    provider: 'MANUAL' | 'UBER' | 'OLA' | 'RAPIDO' | 'NAMMA_YATRI';
    isExternalApiConnected: boolean;
    notice: string;
  };
}

// ─── RAKSHA AI TYPES ─────────────────────────────────────────────────────────

export type RakshaIntentCategory =
  | 'EMERGENCY'
  | 'EMERGENCY_SOS'
  | 'HIGH_CONCERN'
  | 'SAFETY_ADVICE'
  | 'GENERAL_INFO'
  | 'GENERAL_SAFETY'
  | 'SELF_DEFENCE'
  | 'CYBER_HARASSMENT'
  | 'DOMESTIC_VIOLENCE'
  | 'LEGAL_RESOURCES'
  | 'MEDICAL_FIRST_AID'
  | 'SAFE_TRAVEL';

export type RakshaActionType =
  | 'START_SOS'
  | 'FIND_SAFE_PLACE'
  | 'SHARE_LOCATION'
  | 'CONTACT_TRUSTED'
  | 'CALL_EMERGENCY'
  | 'CALL_112'
  | 'ACTIVATE_THREAT_MODE'
  | 'TRIGGER_FAKE_CALL'
  | 'VIEW_FIRST_AID'
  | 'VIEW_LEGAL_RIGHTS'
  | 'VIEW_CYBER_SAFETY'
  | 'START_DEFENSIVE_MODE';

export interface RakshaActionCard {
  id: string;
  type: RakshaActionType;
  title: string;
  subtitle: string;
  priority: number;
  badge?: string;
  variant: 'critical' | 'warning' | 'primary' | 'secondary' | 'accent';
  phone?: string;
  integrationNotice?: string;
}

export interface RakshaAiResponse {
  intent: RakshaIntentCategory;
  intentLabel: string;
  confidence: number;
  headline: string;
  conciseMessage: string;
  actionCards: RakshaActionCard[];
  advisorySteps?: string[];
  integrationDisclaimer?: string;
}

export interface RakshaChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
  responsePayload?: RakshaAiResponse;
}

// ─── MULTILINGUAL & ACCESSIBILITY TYPES ─────────────────────────────────────

export type SupportedLanguage =
  | 'en' // English
  | 'hi' // Hindi (हिन्दी)
  | 'kn' // Kannada (ಕನ್ನಡ)
  | 'ml' // Malayalam (മലയാളം)
  | 'ta' // Tamil (தமிழ்)
  | 'te' // Telugu (తెలుగు)
  | 'mr' // Marathi (मराठी)
  | 'bn' // Bengali (বাংলা)
  | 'gu' // Gujarati (ગુજરાતી)
  | 'pa' // Punjabi (ਪੰਜਾਬੀ)
  | 'ur' // Urdu (اردو)
  | 'or' // Odia (ଓଡ଼ିଆ)
  | 'as'; // Assamese (অসমীয়া)

export interface LanguageMetadata {
  code: SupportedLanguage;
  name: string;
  nativeName: string;
  region: string;
  isRTL?: boolean;
}

export type FontSizeScale = 'NORMAL' | 'LARGE' | 'EXTRA_LARGE';

export interface AccessibilitySettings {
  highContrast: boolean;
  fontSizeScale: FontSizeScale;
  reducedMotion: boolean;
  screenReaderVoiceAnnounce: boolean;
  largeTouchTargets: boolean;
  hapticFeedbackEnabled: boolean;
  simpleLanguageMode: boolean;
}

// ─── PUBLIC SERVICE & GOVERNMENT INTEGRATION TYPES ─────────────────────────

export type PublicDeploymentType =
  | 'CITIZEN_PUBLIC_EDITION'
  | 'UNIVERSITY_CAMPUS'
  | 'CORPORATE_TECH_PARK'
  | 'MUNICIPAL_DISTRICT'
  | 'TRANSIT_CORRIDOR';

export type GovernmentIntegrationStatus =
  | 'READY_STANDARDIZED'       // Compliant with ERSS 112 / CCTNS schema; awaiting formal MoU
  | 'UNCONNECTED'              // Default: native telephony dialer fallback (112, 1091, 100)
  | 'ACTIVE_AUTHORIZED_BRIDGE'; // Formal authorization connected

export interface GovernmentIntegrationConfig {
  serviceName: string;
  departmentCode: string;
  status: GovernmentIntegrationStatus;
  statusLabel: string;
  description: string;
  isOfficialEndorsement: boolean; // Always false unless legally executed MoU exists
  disclaimer: string;
  standardProtocol: string;
  emergencyDialNumber: string;
}

export interface CampusSecurityEndpoint {
  campusId: string;
  institutionName: string;
  securityControlRoomPhone: string;
  wardenHelpdeskPhone?: string;
  geofenceRadiusKm: number;
  centerLatitude: number;
  centerLongitude: number;
  isActive: boolean;
  deploymentNotes: string;
}

export interface PublicServiceCharter {
  editionName: 'RakshaNet Public Service Edition';
  isCompletelyFree: true;
  zeroAdsGuarantee: true;
  zeroDataMonetization: true;
  noPaymentRequired: true;
  privacyArchitecture: string;
  contactAllowance: string;
  evidenceRetention: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// DAILY LIFE PROTECTION TYPES
// ─────────────────────────────────────────────────────────────────────────────

// A. Public Transport Safety
export type PublicTransitMode = 'BUS' | 'TRAIN' | 'METRO' | 'AUTO_TAXI';

export type TransitSessionStatus =
  | 'ACTIVE'
  | 'COMPLETED_SAFE'
  | 'CANCELLED'
  | 'ADVISORY_DELAY'
  | 'ESCALATED';

export interface TransitAdvisory {
  id: string;
  type: 'UNEXPECTED_STOP' | 'ROUTE_VARIATION' | 'MISSED_CHECKIN' | 'LATE_NIGHT_ADVISORY';
  timestamp: string;
  message: string;
  acknowledged?: boolean;
}

export interface TransitSession {
  id: string;
  mode: PublicTransitMode;
  lineOrRoute?: string;
  vehicleNumber?: string;
  origin: string;
  destination: string;
  destinationLocation?: Location;
  startTime: string;
  endTime?: string;
  estimatedDurationMinutes: number;
  checkInIntervalMinutes: number;
  lastCheckInTime?: string;
  trustedContactIds: string[];
  shareWithContacts: boolean;
  status: TransitSessionStatus;
  missedCheckInsCount: number;
  unexpectedStopsCount: number;
  routeDeviationsCount: number;
  advisories: TransitAdvisory[];
  lastKnownLocation?: Location;
}

// B. College and Hostel Safety
export type CampusCheckInType =
  | 'COLLEGE_ARRIVAL'
  | 'COLLEGE_DEPARTURE'
  | 'HOSTEL_ARRIVAL'
  | 'CURFEW_CHECKIN'
  | 'NIGHT_STUDY';

export interface CampusCheckInRecord {
  id: string;
  type: CampusCheckInType;
  campusName: string;
  hostelBlock?: string;
  timestamp: string;
  location?: Location;
  verifiedByContact?: string;
  status: 'CONFIRMED' | 'OVERDUE' | 'CANCELLED';
  notes?: string;
}

export interface CampusContact {
  id: string;
  name: string;
  role: 'WARDEN' | 'SECURITY_CONTROL' | 'ICC_POSH' | 'COUNSELOR' | 'STUDENT_COUNCIL';
  phone: string;
  institution: string;
  isVerified: boolean;
}

export interface NightTravelModeConfig {
  enabled: boolean;
  elevatedCheckInIntervalMinutes: number;
  autoNotifyWarden: boolean;
  activeNightSession: boolean;
  destinationHostel?: string;
}

// C. Workplace Safety
export type WorkplaceCheckInType =
  | 'OFFICE_ARRIVAL'
  | 'OFFICE_DEPARTURE'
  | 'LATE_SHIFT_START'
  | 'LATE_SHIFT_DEPARTURE'
  | 'OFFICE_CAB_BOARDED';

export interface WorkplaceCheckInRecord {
  id: string;
  type: WorkplaceCheckInType;
  officeName: string;
  timestamp: string;
  etaMinutes?: number;
  location?: Location;
  cabVehicleNumber?: string;
  status: 'CONFIRMED' | 'PENDING' | 'OVERDUE';
  notes?: string;
}

export interface WorkplaceContact {
  id: string;
  name: string;
  role: 'SECURITY_DESK' | 'INTERNAL_COMMITTEE_POSH' | 'TRANSPORT_HELPDESK' | 'HR_EMERGENCY';
  phone: string;
  companyName: string;
  isVerified: boolean;
}

export interface LateNightWorkMonitoring {
  isActive: boolean;
  departureTime?: string;
  commuteMode?: string;
  monitoringIntervalMinutes: number;
  lastCheckIn?: string;
  trustedContactIds: string[];
}

// D. Family Safety
export interface FamilyMember {
  id: string;
  name: string;
  relation: string;
  phone: string;
  consentGranted: boolean;
  locationSharingActive: boolean;
  lastKnownLocation?: Location;
  lastLocationUpdate?: string;
  isPrimaryGuardian?: boolean;
}

export interface FamilyCircle {
  id: string;
  name: string;
  inviteCode: string;
  members: FamilyMember[];
  createdAt: string;
  locationSharingRevokedAt?: string;
}

export interface ArrivalNotification {
  id: string;
  circleId: string;
  memberName: string;
  placeName: string;
  timestamp: string;
  lat?: number;
  lng?: number;
}

// E. Domestic Safety
export type StealthDisguiseMode = 'NONE' | 'CALCULATOR' | 'DAILY_NOTES' | 'WEATHER_CALENDAR';

export interface DomesticSupportService {
  id: string;
  name: string;
  helpline: string;
  category: 'GOVERNMENT_HELPLINE' | 'ONE_STOP_CENTRE' | 'LEGAL_AID' | 'SHELTER_HOME';
  stateOrCity: string;
  description: string;
  verified: boolean;
}

export interface DiscreetSafetyPlan {
  id: string;
  emergencyPackList: string[];
  trustedNeighborContact?: string;
  safePlaceAddress?: string;
  codeWordAlertMessage?: string;
  quickExitPin?: string;
  lastUpdated: string;
}

// F. Personal Safety
export type SafePlaceType =
  | 'POLICE_STATION'
  | 'PUBLIC_HOSPITAL'
  | 'PHARMACY_24X7'
  | 'WOMEN_HELP_DESK'
  | 'METRO_STATION';

export interface SafePlace {
  id: string;
  name: string;
  type: SafePlaceType;
  address: string;
  phone?: string;
  distanceKm?: number;
  lat: number;
  lng: number;
  isVerified24x7: boolean;
}

export interface QuickExitConfig {
  excuseScenario: 'FAMILY_URGENCY' | 'OFFICE_WORK' | 'CAB_ARRIVED' | 'CUSTOM';
  customMessage?: string;
  timerDelaySeconds: number;
  autoRingPhone: boolean;
}

export interface EvidenceConsentRecord {
  id: string;
  consentGranted: boolean;
  recordingType: 'AUDIO' | 'PHOTO' | 'INCIDENT_LOG';
  timestamp: string;
  purpose: string;
  retentionDays: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// SAFE PLACES & LOCATION INTELLIGENCE TYPES
// ─────────────────────────────────────────────────────────────────────────────

export type SafePlaceCategory =
  | 'POLICE_STATION'
  | 'HOSPITAL'
  | 'EMERGENCY_MEDICAL'
  | 'PHARMACY_VERIFIED'
  | 'ONE_STOP_CENTRE'
  | 'WOMEN_SUPPORT_ORG'
  | 'PUBLIC_TRANSPORT'
  | 'SAFE_ESTABLISHMENT'
  | 'LEGAL_AID_CENTRE'
  | 'EMERGENCY_SHELTER';

export type DataFreshnessLevel = 'VERIFIED_CURRENT' | 'VERIFIED_RECENT' | 'NEEDS_REVALIDATION';

export interface PlaceNavigationLinks {
  googleMaps: string;
  appleMaps: string;
  geoUri: string;
}

export interface VerifiedSafePlace {
  id: string;
  name: string;
  category: SafePlaceCategory;
  categoryLabel: string;
  address: string;
  latitude: number;
  longitude: number;
  phone?: string;
  openingHours: string;
  is24x7: boolean;
  verificationSource: string;
  lastVerifiedDate: string;
  availableAssistance: string[];
  accessibility: string[];
  dataFreshness: DataFreshnessLevel;
  distanceKm?: number;
  walkingTimeMinutes?: number;
  drivingTimeMinutes?: number;
  navigationLinks?: PlaceNavigationLinks;
  nearbyHazardsCount?: number;
  notes?: string;
}

export type CommunityHazardCategory =
  | 'POOR_LIGHTING'
  | 'HARASSMENT_INCIDENT'
  | 'UNSAFE_ROAD'
  | 'SUSPICIOUS_ACTIVITY'
  | 'TRANSPORT_CONCERN'
  | 'OTHER_HAZARD';

export type HazardSeverity = 'LOW' | 'MEDIUM' | 'HIGH';

export type HazardReportStatus = 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED' | 'RESOLVED';

export interface CommunityHazardReport {
  id: string;
  category: CommunityHazardCategory;
  categoryLabel: string;
  severity: HazardSeverity;
  title: string;
  description: string;
  blurredLatitude: number;
  blurredLongitude: number;
  approximateArea: string;
  timestamp: string;
  status: HazardReportStatus;
  moderatedAt?: string;
  moderatedBy?: string;
  moderationNotes?: string;
  reporterAnonymousId: string;
  upvoteCount: number;
  isResolved: boolean;
  resolvedAt?: string;
}

export interface HazardSubmissionParams {
  category: CommunityHazardCategory;
  severity: HazardSeverity;
  title: string;
  description: string;
  latitude: number;
  longitude: number;
  approximateArea?: string;
}




