import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  CampusCheckInRecord,
  CampusCheckInType,
  CampusContact,
  NightTravelModeConfig,
  Location,
} from '../types';
import { AppConfig } from '../config';
import { locationService } from './locationService';
import { notificationService } from './notificationService';
import { contactsService } from './contactsService';

const DEFAULT_CAMPUS_CONTACTS: CampusContact[] = [
  {
    id: 'camp_warden_1',
    name: 'Chief Women Hostel Warden',
    role: 'WARDEN',
    phone: '+91 98450 11223',
    institution: 'City Central University / Girls Hostel Block A',
    isVerified: true,
  },
  {
    id: 'camp_sec_1',
    name: 'Campus Main Gate Security Control',
    role: 'SECURITY_CONTROL',
    phone: '080-22991001',
    institution: 'University Security Desk (24x7)',
    isVerified: true,
  },
  {
    id: 'camp_icc_1',
    name: 'Internal Complaints Committee (POSH/UGC)',
    role: 'ICC_POSH',
    phone: '080-22991050',
    institution: 'Anti-Harassment & Student Grievance Cell',
    isVerified: true,
  },
];

export class CampusHostelSafetyService {
  private static instance: CampusHostelSafetyService;
  private checkInsCache: CampusCheckInRecord[] = [];
  private contactsCache: CampusContact[] = [];
  private nightMode: NightTravelModeConfig = {
    enabled: false,
    elevatedCheckInIntervalMinutes: 10,
    autoNotifyWarden: true,
    activeNightSession: false,
  };

  private constructor() {
    this.bootstrap();
  }

  public static getInstance(): CampusHostelSafetyService {
    if (!CampusHostelSafetyService.instance) {
      CampusHostelSafetyService.instance = new CampusHostelSafetyService();
    }
    return CampusHostelSafetyService.instance;
  }

  private async bootstrap(): Promise<void> {
    try {
      const storedChecks = await AsyncStorage.getItem(AppConfig.storageKeys.campusCheckIns);
      if (storedChecks) this.checkInsCache = JSON.parse(storedChecks);

      const storedContacts = await AsyncStorage.getItem(AppConfig.storageKeys.campusContacts);
      if (storedContacts) {
        this.contactsCache = JSON.parse(storedContacts);
      } else {
        this.contactsCache = DEFAULT_CAMPUS_CONTACTS;
        await AsyncStorage.setItem(AppConfig.storageKeys.campusContacts, JSON.stringify(DEFAULT_CAMPUS_CONTACTS));
      }

      const storedNight = await AsyncStorage.getItem(AppConfig.storageKeys.nightTravelMode);
      if (storedNight) this.nightMode = JSON.parse(storedNight);
    } catch (err) {
      console.warn('[CampusHostelSafetyService] Bootstrap error:', err);
    }
  }

  /**
   * Record college or hostel check-in
   */
  public async recordCheckIn(
    type: CampusCheckInType,
    campusName: string,
    hostelBlock?: string,
    notes?: string
  ): Promise<CampusCheckInRecord> {
    const loc = await locationService.getCurrentLocation();
    const id = `CAMP_${Date.now()}_${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    const record: CampusCheckInRecord = {
      id,
      type,
      campusName,
      hostelBlock,
      timestamp: new Date().toISOString(),
      location: loc,
      status: 'CONFIRMED',
      notes,
    };

    this.checkInsCache.unshift(record);
    await AsyncStorage.setItem(
      AppConfig.storageKeys.campusCheckIns,
      JSON.stringify(this.checkInsCache.slice(0, 100))
    );

    // If night mode is active and this is hostel arrival, auto-complete night mode
    if (type === 'HOSTEL_ARRIVAL' && this.nightMode.activeNightSession) {
      this.nightMode.activeNightSession = false;
      await this.saveNightMode();
    }

    const typeLabel = type.replace(/_/g, ' ');
    await notificationService.sendEmergencyAlert(
      '✓ Campus Safety Check-In Confirmed',
      `${typeLabel} logged for ${campusName}${hostelBlock ? ` (${hostelBlock})` : ''}.`
    );

    return record;
  }

  /**
   * One-tap hostel arrival confirmation
   */
  public async confirmHostelArrival(hostelBlock: string = 'Girls Hostel'): Promise<CampusCheckInRecord> {
    return this.recordCheckIn('HOSTEL_ARRIVAL', 'Campus Residence', hostelBlock, 'Safe entry confirmed before curfew');
  }

  /**
   * Configure and toggle Night Travel Safety Mode
   */
  public async setNightTravelMode(
    enabled: boolean,
    destinationHostel?: string,
    elevatedInterval: number = 10,
    autoNotifyWarden: boolean = true
  ): Promise<NightTravelModeConfig> {
    this.nightMode = {
      enabled,
      elevatedCheckInIntervalMinutes: elevatedInterval,
      autoNotifyWarden,
      activeNightSession: enabled,
      destinationHostel,
    };

    await this.saveNightMode();

    if (enabled) {
      await notificationService.sendEmergencyAlert(
        '🌙 Night Travel Safety Mode Active',
        `Elevated check-in cadence set to every ${elevatedInterval} mins until reaching ${destinationHostel || 'Hostel'}.`
      );

      // Optional auto-notify warden of night commute
      if (autoNotifyWarden && this.contactsCache.length > 0) {
        const warden = this.contactsCache.find((c) => c.role === 'WARDEN');
        if (warden) {
          try {
            await contactsService.sendSMS(
              warden.phone,
              `[Campus Safe Travel] Student starting night commute to ${destinationHostel || 'Hostel'}. Monitoring active.`
            );
          } catch {}
        }
      }
    }

    return this.nightMode;
  }

  public getNightTravelConfig(): NightTravelModeConfig {
    return { ...this.nightMode };
  }

  /**
   * Verified Campus Contacts Directory
   */
  public async getCampusContacts(): Promise<CampusContact[]> {
    if (this.contactsCache.length === 0) {
      await this.bootstrap();
    }
    return [...this.contactsCache];
  }

  public async addCampusContact(contact: Omit<CampusContact, 'id'>): Promise<CampusContact> {
    const newContact: CampusContact = {
      ...contact,
      id: `camp_${Date.now()}`,
    };
    this.contactsCache.push(newContact);
    await AsyncStorage.setItem(
      AppConfig.storageKeys.campusContacts,
      JSON.stringify(this.contactsCache)
    );
    return newContact;
  }

  public async deleteCampusContact(id: string): Promise<boolean> {
    this.contactsCache = this.contactsCache.filter((c) => c.id !== id);
    await AsyncStorage.setItem(
      AppConfig.storageKeys.campusContacts,
      JSON.stringify(this.contactsCache)
    );
    return true;
  }

  public async getCheckInHistory(): Promise<CampusCheckInRecord[]> {
    return [...this.checkInsCache];
  }

  private async saveNightMode(): Promise<void> {
    try {
      await AsyncStorage.setItem(
        AppConfig.storageKeys.nightTravelMode,
        JSON.stringify(this.nightMode)
      );
    } catch (err) {
      console.warn('[CampusHostelSafetyService] Failed to save night mode:', err);
    }
  }
}

export const campusHostelSafetyService = CampusHostelSafetyService.getInstance();
