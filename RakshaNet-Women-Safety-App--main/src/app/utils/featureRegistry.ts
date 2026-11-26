/**
 * featureRegistry.ts
 *
 * Feature Status Registry for RakshaNet Web.
 * Transparent tracking of system integrations and operational fidelity.
 */

export type FeatureStatus = 'OPERATIONAL' | 'PARTIALLY_OPERATIONAL' | 'REQUIRES_CONFIGURATION' | 'UNAVAILABLE';

export interface FeatureDescriptor {
  id: string;
  name: string;
  description: string;
  status: FeatureStatus;
  statusDetails: string;
  isMissionCritical: boolean;
  fallbackStrategy?: string;
}

const REGISTRY: Record<string, FeatureDescriptor> = {
  EMERGENCY_SOS: {
    id: 'EMERGENCY_SOS',
    name: 'Urgent Emergency SOS Engine',
    description: 'Multi-channel alarm, tracking coordination, and SMS alert dispatch.',
    status: 'OPERATIONAL',
    statusDetails: 'Operating with synthesized siren, persistent storage, and live GPS tracking.',
    isMissionCritical: true,
  },
  POLICE_HELPLINE_DIALER: {
    id: 'POLICE_HELPLINE_DIALER',
    name: 'National Emergency Dialing (112 / 1091)',
    description: 'Direct browser telephony link (tel:112, tel:1091) to emergency helplines.',
    status: 'OPERATIONAL',
    statusDetails: 'Direct telephone dialer links active for 112, 1091, 181.',
    isMissionCritical: true,
  },
  DEVICE_LOCATION_GPS: {
    id: 'DEVICE_LOCATION_GPS',
    name: 'Browser Geolocation API',
    description: 'HTML5 High Accuracy Geolocation with accuracy radius and timestamp.',
    status: 'OPERATIONAL',
    statusDetails: 'Retrieves actual device coordinates; strictly returns null if unavailable.',
    isMissionCritical: true,
    fallbackStrategy: 'Explicitly prompts user to enable GPS; never substitutes fake Bangalore coordinates.',
  },
  EMERGENCY_SMS_DISPATCH: {
    id: 'EMERGENCY_SMS_DISPATCH',
    name: 'SMS Emergency Alert Service',
    description: 'Dispatches emergency SMS alerts via configured Twilio / Supabase Edge Functions.',
    status: 'PARTIALLY_OPERATIONAL',
    statusDetails: 'Active when Twilio credentials are configured in Supabase. Fails safely if unconfigured.',
    isMissionCritical: true,
    fallbackStrategy: 'Displays: "Unable to send alert. Please call emergency services directly." with direct 112/1091 call links.',
  },
  COMMUNITY_HELPERS: {
    id: 'COMMUNITY_HELPERS',
    name: 'Verified Nearby Community Helpers',
    description: 'Dispatches alerts to verified community responders registered within geographic radius.',
    status: 'REQUIRES_CONFIGURATION',
    statusDetails: 'Requires connected community database feed. In production, returns only verified users.',
    isMissionCritical: false,
    fallbackStrategy: 'Informs user if no registered helpers exist in radius; directs user to 112.',
  },
  SMARTWATCH_INTEGRATION: {
    id: 'SMARTWATCH_INTEGRATION',
    name: 'Web Bluetooth Smartwatch Integration',
    description: 'Connects to Web Bluetooth GATT servers for external emergency button triggers.',
    status: 'PARTIALLY_OPERATIONAL',
    statusDetails: 'Requires browser with Web Bluetooth support (Chrome/Edge) and paired physical watch.',
    isMissionCritical: false,
    fallbackStrategy: 'On-screen SOS button is always available.',
  },
  BATTERY_MONITORING: {
    id: 'BATTERY_MONITORING',
    name: 'Device Battery Status API',
    description: 'Monitors battery level via navigator.getBattery().',
    status: 'OPERATIONAL',
    statusDetails: 'Reads genuine hardware battery when supported by browser; reports unavailable otherwise.',
    isMissionCritical: false,
    fallbackStrategy: 'Reports battery unavailable without running simulated drain timers.',
  },
};

export function getFeatureStatus(id: string): FeatureDescriptor | undefined {
  return REGISTRY[id];
}

export function getAllFeatures(): FeatureDescriptor[] {
  return Object.values(REGISTRY);
}

export function isFeatureOperational(id: string): boolean {
  return REGISTRY[id]?.status === 'OPERATIONAL';
}
