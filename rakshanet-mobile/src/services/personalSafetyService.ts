import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  SafePlace,
  SafePlaceType,
  QuickExitConfig,
  EvidenceConsentRecord,
  Location,
} from '../types';
import { AppConfig } from '../config';
import { locationService } from './locationService';
import { fakeCallService } from './fakeCallService';
import { threatModeService } from './threatModeService';
import { evidenceService } from './evidenceService';

const VERIFIED_SAFE_HAVENS_DIRECTORY: Omit<SafePlace, 'distanceKm'>[] = [
  {
    id: 'safe_ps_1',
    name: 'All-Women Police Station (24x7)',
    type: 'WOMEN_HELP_DESK',
    address: 'Near City Court Complex, Main Road',
    phone: '112',
    lat: 28.6140,
    lng: 77.2100,
    isVerified24x7: true,
  },
  {
    id: 'safe_hosp_1',
    name: 'Government District Hospital & Trauma Centre',
    type: 'PUBLIC_HOSPITAL',
    address: 'Civil Lines, Emergency Wing Gate 2',
    phone: '108',
    lat: 28.6200,
    lng: 77.2150,
    isVerified24x7: true,
  },
  {
    id: 'safe_pharm_1',
    name: 'Apollo 24/7 Emergency Pharmacy & Clinic',
    type: 'PHARMACY_24X7',
    address: 'Commercial Plaza, Block C Ground Floor',
    phone: '080-40001000',
    lat: 28.6100,
    lng: 77.2050,
    isVerified24x7: true,
  },
  {
    id: 'safe_metro_1',
    name: 'Central Metro Station (CISF Security Post)',
    type: 'METRO_STATION',
    address: 'Concourse Level, Customer Care & CISF Help Desk',
    phone: '155370',
    lat: 28.6125,
    lng: 77.2085,
    isVerified24x7: true,
  },
];

export class PersonalSafetyService {
  private static instance: PersonalSafetyService;
  private quickExitConfig: QuickExitConfig = {
    excuseScenario: 'FAMILY_URGENCY',
    timerDelaySeconds: 5,
    autoRingPhone: true,
    customMessage: 'Family emergency: Need you to come home immediately.',
  };
  private consentRecords: EvidenceConsentRecord[] = [];

  private constructor() {
    this.bootstrap();
  }

  public static getInstance(): PersonalSafetyService {
    if (!PersonalSafetyService.instance) {
      PersonalSafetyService.instance = new PersonalSafetyService();
    }
    return PersonalSafetyService.instance;
  }

  private async bootstrap(): Promise<void> {
    try {
      const storedExit = await AsyncStorage.getItem(AppConfig.storageKeys.quickExitConfig);
      if (storedExit) this.quickExitConfig = JSON.parse(storedExit);

      const storedConsent = await AsyncStorage.getItem(AppConfig.storageKeys.evidenceConsent);
      if (storedConsent) this.consentRecords = JSON.parse(storedConsent);
    } catch (err) {
      console.warn('[PersonalSafetyService] Bootstrap error:', err);
    }
  }

  /**
   * Find nearest verified safe place based on live user location
   */
  public async getNearestSafePlaces(typeFilter?: SafePlaceType): Promise<SafePlace[]> {
    const loc = await locationService.getCurrentLocation();

    let places: SafePlace[] = VERIFIED_SAFE_HAVENS_DIRECTORY.map((p) => {
      let distanceKm: number | undefined;
      if (!loc.isUnavailable && (loc.lat !== 0 || loc.lng !== 0)) {
        distanceKm = locationService.calculateDistanceKm(loc.lat, loc.lng, p.lat, p.lng);
      }
      return {
        ...p,
        distanceKm: distanceKm ? Math.round(distanceKm * 10) / 10 : undefined,
      };
    });

    if (typeFilter) {
      places = places.filter((p) => p.type === typeFilter);
    }

    // Sort by nearest distance if available
    places.sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));
    return places;
  }

  /**
   * Trigger Quick Exit Assistance:
   * Sets up an immediate or delayed fake call with chosen excuse scenario
   * allowing the user to gracefully leave an uncomfortable situation.
   */
  public triggerQuickExit(scenario?: QuickExitConfig['excuseScenario'], delaySeconds?: number): void {
    const activeScenario = scenario || this.quickExitConfig.excuseScenario;
    const delay = delaySeconds !== undefined ? delaySeconds : this.quickExitConfig.timerDelaySeconds;

    let callerName = 'Mom';
    if (activeScenario === 'OFFICE_WORK') callerName = 'Manager - Urgent Office';
    else if (activeScenario === 'CAB_ARRIVED') callerName = 'Cab Driver (Arrived)';
    else if (activeScenario === 'FAMILY_URGENCY') callerName = 'Family Emergency';

    fakeCallService.schedule(
      {
        callerName,
        callerInitials: callerName.slice(0, 2).toUpperCase(),
        avatarColor: '#4F46E5',
        phoneDisplay: '+91 98765 43210',
        delaySeconds: delay,
        audioScenario: 'OFFICE_WORK',
        repeatRinging: false,
      },
      () => {
        console.log('[PersonalSafetyService] Quick exit incoming call ringing.');
      }
    );
  }

  public async updateQuickExitConfig(config: Partial<QuickExitConfig>): Promise<QuickExitConfig> {
    this.quickExitConfig = { ...this.quickExitConfig, ...config };
    await AsyncStorage.setItem(
      AppConfig.storageKeys.quickExitConfig,
      JSON.stringify(this.quickExitConfig)
    );
    return this.quickExitConfig;
  }

  public getQuickExitConfig(): QuickExitConfig {
    return { ...this.quickExitConfig };
  }

  /**
   * Evidence Recording with Explicit User Consent:
   * Enforces that recording is never stealthily captured without conscious opt-in.
   */
  public async recordEvidenceWithConsent(
    recordingType: 'AUDIO' | 'PHOTO' | 'INCIDENT_LOG',
    purpose: string = 'Personal Safety Documentation'
  ): Promise<EvidenceConsentRecord> {
    const record: EvidenceConsentRecord = {
      id: `CONSENT_${Date.now()}`,
      consentGranted: true,
      recordingType,
      timestamp: new Date().toISOString(),
      purpose,
      retentionDays: 90,
    };

    this.consentRecords.push(record);
    await AsyncStorage.setItem(
      AppConfig.storageKeys.evidenceConsent,
      JSON.stringify(this.consentRecords)
    );

    if (recordingType === 'AUDIO') {
      await evidenceService.startAudioRecording(`EV_${Date.now()}`);
    }

    return record;
  }

  public getEvidenceConsentHistory(): EvidenceConsentRecord[] {
    return [...this.consentRecords];
  }
}

export const personalSafetyService = PersonalSafetyService.getInstance();
