export const EmergencyNumbers = {
  nationalEmergency: '112',       // ERSS (Emergency Response Support System) - Police, Fire, Ambulance
  erss112: '112',                 // Primary India-wide Emergency
  womenHelpline: '1091',          // National Women Helpline (24x7)
  womenInDistress: '181',         // Women in Distress / Domestic Violence Helpline
  police: '100',                  // Traditional Police Control Room (routes to 112 in ERSS states)
  ambulance: '108',               // Emergency Medical Ambulance Service
  ambulanceMaternal: '102',       // Janani Shishu Suraksha Karyakram (Maternal & Infant)
  fire: '101',                    // Fire and Rescue Services
  cybercrime: '1930',             // National Cyber Crime Reporting Portal Helpline
  legalAid: '15100',              // NALSA - National Legal Services Authority Free Legal Aid
  childline: '1098',              // Childline India (Emergency Child Protection)
};

export const HelplineDirectory = [
  { id: 'erss112', name: 'National Emergency (ERSS)', number: '112', description: 'Immediate Police, Fire & Medical dispatch across India', verified: true, isPrimary: true },
  { id: 'womenHelpline', name: 'Women Helpline', number: '1091', description: '24x7 Emergency helpline dedicated to women safety', verified: true, isPrimary: true },
  { id: 'womenInDistress', name: 'Women in Distress', number: '181', description: 'Domestic violence, abuse & trauma counseling support', verified: true, isPrimary: false },
  { id: 'ambulance', name: 'Ambulance & Trauma', number: '108', description: 'Emergency medical and disaster ambulance services', verified: true, isPrimary: true },
  { id: 'cybercrime', name: 'Cybercrime Incident Help', number: '1930', description: 'Financial fraud, cyber stalking and online harassment', verified: true, isPrimary: false },
  { id: 'legalAid', name: 'NALSA Legal Assistance', number: '15100', description: 'Free legal aid and advisory for women & victims of crime', verified: true, isPrimary: false },
  { id: 'childline', name: 'Childline Emergency', number: '1098', description: '24x7 child protection and rescue service', verified: true, isPrimary: false },
];

export const AppConfig = {
  appName: 'RakshaNet',
  edition: 'Public Service Edition',
  version: '2.2.0-public-service',
  build: 102,
  isPublicService: true,

  // Storage Keys for AsyncStorage
  storageKeys: {
    userProfile: '@rakshanet_user_profile',
    contacts: '@rakshanet_contacts',
    activeSOS: '@rakshanet_active_sos',
    appMode: '@rakshanet_app_mode',
    shakeEnabled: '@rakshanet_shake_enabled',
    shakeConfig: '@rakshanet_shake_config',
    voiceSosConfig: '@rakshanet_voice_sos_config',
    medicalSafetyDetails: '@rakshanet_medical_safety_details',
    activeJourney: '@rakshanet_active_journey',
    journeyHistory: '@rakshanet_journey_history',
    activeRide: '@rakshanet_active_ride',
    rideHistory: '@rakshanet_ride_history',
    checkIns: '@rakshanet_pending_checkins',
    checkInHistory: '@rakshanet_checkin_history',
    activeThreatMode: '@rakshanet_active_threat_mode',
    threatModeHistory: '@rakshanet_threat_mode_history',
    fakeCallConfig: '@rakshanet_fake_call_config',
    emergencyHistory: '@rakshanet_emergency_history',
    batteryThresholds: '@rakshanet_battery_thresholds',
    batteryLastLocation: '@rakshanet_last_known_location',
    // Daily Life Protection Storage Keys
    transitSessions: '@rakshanet_transit_sessions',
    activeTransitSession: '@rakshanet_active_transit_session',
    campusCheckIns: '@rakshanet_campus_checkins',
    campusContacts: '@rakshanet_campus_contacts',
    nightTravelMode: '@rakshanet_night_travel_mode',
    workplaceCheckIns: '@rakshanet_workplace_checkins',
    workplaceContacts: '@rakshanet_workplace_contacts',
    lateWorkMonitoring: '@rakshanet_late_work_monitoring',
    familyCircles: '@rakshanet_family_circles',
    domesticSafetyPlan: '@rakshanet_domestic_safety_plan',
    stealthDisguise: '@rakshanet_stealth_disguise',
    safePlaces: '@rakshanet_safe_places',
    verifiedSafePlaces: '@rakshanet_verified_safe_places',
    communityHazards: '@rakshanet_community_hazards',
    hazardModerationQueue: '@rakshanet_hazard_moderation_queue',
    userHazardReports: '@rakshanet_user_hazard_reports',
    quickExitConfig: '@rakshanet_quick_exit_config',
    evidenceConsent: '@rakshanet_evidence_consent',
    offlineQueue: '@rakshanet_offline_queue',
    onboardingDone: '@rakshanet_onboarding_done',
  },

  // Tracking Configuration
  tracking: {
    intervalMs: 20000,         // 20-second tracking broadcast interval
    distanceFilterMeters: 5,   // Minimal movement filter
    highAccuracy: true,
  },

  // SOS Emergency Management Defaults
  sos: {
    gracePeriodSeconds: 5,             // 5-second accidental cancellation grace window
    debounceWindowMs: 3000,            // 3-second trigger debounce protection
    maxEmergencyHistory: 100,          // Permanent incident log capacity
    disclaimerNotice: 'Emergency calls are placed directly through device telephony (tel:112). Direct CAD API connectivity requires formal government MoU authorization.',
  },

  // Shake Detection Sensitivity Presets
  shake: {
    presets: {
      LOW: {
        threshold: 2.4,                  // Higher G-force to avoid jogging / running triggers
        requiredShakes: 4,
        windowMs: 3000,
      },
      MEDIUM: {
        threshold: 1.8,                  // Default balanced sensitivity
        requiredShakes: 3,
        windowMs: 3000,
      },
      HIGH: {
        threshold: 1.4,                  // Very sensitive (e.g. elderly or restricted mobility)
        requiredShakes: 3,
        windowMs: 2500,
      },
    },
    defaultSensitivity: 'MEDIUM' as const,
  },

  // Voice SOS Configuration
  voiceSos: {
    defaultPhrases: ['Help Help', 'Raksha Emergency', 'Bachao Bachao'],
    sampleRate: 16000,
  },

  // Battery Awareness
  battery: {
    lowThresholdPercent: 20,   // Low battery trigger threshold
  },

  // Journey Configuration
  journey: {
    defaultCheckInMinutes: 15,
    gracePeriodMinutes: 5,
  },

  // Ride Safety Configuration
  ride: {
    maxStopDurationMinutes: 4,
    maxDeviationMeters: 600,
    responseTimeoutSeconds: 60,
  },

  // Safe Check-In Configuration
  checkIn: {
    defaultReminderAfterSeconds: 60,       // Remind after 60s of silence
    defaultEscalationTimeoutSeconds: 180,  // Auto-escalate after 3 min no response
    maxHistoryItems: 100,
  },

  // Threat Mode Configuration
  threatMode: {
    /** After activation, remind to check-in after this many seconds (0 = disabled) */
    autoReminderSeconds: 300,              // 5 minutes
    /** Default: do NOT auto-share location — user must explicitly enable it */
    autoShareLocation: false,
    /** Default: do NOT auto-record evidence — user must tap to start */
    autoStartRecording: false,
    /** Max history items to retain */
    maxHistoryItems: 50,
  },

  // Fake Call Configuration
  fakeCall: {
    defaultDelaySeconds: 5,
  },

  // Battery Safety Configuration
  batterySafety: {
    moderateThresholdPercent: 20,
    lowThresholdPercent: 10,
    criticalThresholdPercent: 5,
    savingsModeIntervalMs: 45_000,     // 45s GPS interval in savings mode
    criticalModeIntervalMs: 90_000,    // 90s GPS interval in critical mode
  },

  // Backend Defaults
  firebase: {
    projectId: 'women-safety-application-96a91',
  },
};

