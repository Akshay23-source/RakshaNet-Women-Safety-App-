/**
 * featureRegistry.ts
 *
 * Feature Status Registry for RakshaNet Mobile.
 * Provides transparent, honest visibility into the operational state of every safety capability.
 *
 * Statuses:
 * - OPERATIONAL: Live, verified, functional
 * - PARTIALLY_OPERATIONAL: Functioning with local fallback or reduced fidelity
 * - REQUIRES_CONFIGURATION: Unconfigured external credentials or missing MoUs
 * - UNAVAILABLE: Unsupported on this platform or hardware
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

export class FeatureRegistry {
  private static instance: FeatureRegistry;

  private registry: Map<string, FeatureDescriptor> = new Map();

  private constructor() {
    this.initializeRegistry();
  }

  public static getInstance(): FeatureRegistry {
    if (!FeatureRegistry.instance) {
      FeatureRegistry.instance = new FeatureRegistry();
    }
    return FeatureRegistry.instance;
  }

  private initializeRegistry(): void {
    const defaultFeatures: FeatureDescriptor[] = [
      {
        id: 'EMERGENCY_SOS',
        name: 'Urgent Emergency SOS Engine',
        description: 'Multi-channel alarm, local evidence recording, and emergency alert coordinator.',
        status: 'OPERATIONAL',
        statusDetails: 'Operating locally with high-decibel siren, haptics, and evidence capture.',
        isMissionCritical: true,
      },
      {
        id: 'POLICE_HELPLINE_DIALER',
        name: 'Direct Telephony Emergency Dialing (112 / 1091)',
        description: 'Direct native hardware dialer routing to National Emergency 112 and Women Helpline 1091.',
        status: 'OPERATIONAL',
        statusDetails: 'Direct telephone dialer link active via native cellular network.',
        isMissionCritical: true,
      },
      {
        id: 'DEVICE_LOCATION_GPS',
        name: 'Hardware GPS Location & Geocoding',
        description: 'Device GPS receiver with accuracy metrics and reverse geocoding.',
        status: 'OPERATIONAL',
        statusDetails: 'Real-time GPS coordinates with accuracy (meters) and timestamp.',
        isMissionCritical: true,
        fallbackStrategy: 'Explicitly flags location as unavailable if permission denied or GPS off; never uses fake coordinates.',
      },
      {
        id: 'EMERGENCY_SMS_DISPATCH',
        name: 'SMS Alert Dispatch to Trusted Contacts',
        description: 'Dispatches emergency SMS alerts with live GPS coordinates to configured contacts.',
        status: 'OPERATIONAL',
        statusDetails: 'Dispatched via native SMS composer / device messaging client.',
        isMissionCritical: true,
        fallbackStrategy: 'Prompts immediate direct phone call to 112 or primary contact if SMS is dismissed or fails.',
      },
      {
        id: 'EVIDENCE_VAULT',
        name: 'Local Encrypted Evidence Vault',
        description: 'Captures background audio and snapshots, storing them locally with 90-day retention.',
        status: 'OPERATIONAL',
        statusDetails: 'Encrypted device storage active with 1-click police complaint export.',
        isMissionCritical: false,
      },
      {
        id: 'RAKSHA_AI_LOCAL_PROTOCOL',
        name: 'Action-Oriented Situational AI Protocol',
        description: 'Deterministic local safety triage engine presenting immediate action cards.',
        status: 'OPERATIONAL',
        statusDetails: 'Offline deterministic safety rules active; does not falsely claim external dispatch.',
        isMissionCritical: false,
      },
      {
        id: 'BATTERY_GUARDIAN',
        name: 'Low Battery Emergency Guardian',
        description: 'Monitors real device battery level (20%, 10%, 5%) and triggers power-saving safety mode.',
        status: 'OPERATIONAL',
        statusDetails: 'Native expo-battery listener active.',
        isMissionCritical: false,
        fallbackStrategy: 'Reports battery unavailable if native module is restricted; never uses simulated battery drain.',
      },
      {
        id: 'SMARTWATCH_BLE',
        name: 'Smartwatch Bluetooth LE Emergency Trigger',
        description: 'Listens for peripheral hardware watch button triggers via Bluetooth Low Energy.',
        status: 'PARTIALLY_OPERATIONAL',
        statusDetails: 'Available when paired with supported BLE hardware. Disabled if no physical watch paired.',
        isMissionCritical: false,
        fallbackStrategy: 'Touchscreen SOS button and 4x Shake detection remain primary hardware triggers.',
      },
      {
        id: 'COMMUNITY_HELPERS',
        name: 'Verified Community Helper Network',
        description: 'Alerts verified civic safety responders registered within geographic radius.',
        status: 'REQUIRES_CONFIGURATION',
        statusDetails: 'Requires connected community database feed. In production, returns only verified users.',
        isMissionCritical: false,
        fallbackStrategy: 'Directly informs citizen if no registered helpers exist in radius; directs to 112.',
      },
      {
        id: 'GOVERNMENT_CAD_INTEGRATION',
        name: 'Direct Government CAD / ERSS 112 API Dispatch',
        description: 'Automated digital dispatch into Police Command & Control centers via CAP 1.2 protocol.',
        status: 'REQUIRES_CONFIGURATION',
        statusDetails: 'Standardized schema ready; requires bilateral Memorandum of Understanding (MoU) with State ERSS.',
        isMissionCritical: false,
        fallbackStrategy: 'Falls back reliably to native device telephony dialer (tel:112).',
      },
    ];

    defaultFeatures.forEach((f) => this.registry.set(f.id, f));
  }

  public getFeature(id: string): FeatureDescriptor | undefined {
    return this.registry.get(id);
  }

  public getAllFeatures(): FeatureDescriptor[] {
    return Array.from(this.registry.values());
  }

  public updateStatus(id: string, status: FeatureStatus, details?: string): void {
    const feat = this.registry.get(id);
    if (feat) {
      feat.status = status;
      if (details) feat.statusDetails = details;
    }
  }

  public isOperational(id: string): boolean {
    const feat = this.registry.get(id);
    return feat ? feat.status === 'OPERATIONAL' : false;
  }
}

export const featureRegistry = FeatureRegistry.getInstance();
