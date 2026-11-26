import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  WorkplaceCheckInRecord,
  WorkplaceCheckInType,
  WorkplaceContact,
  LateNightWorkMonitoring,
  Location,
} from '../types';
import { AppConfig } from '../config';
import { locationService } from './locationService';
import { notificationService } from './notificationService';
import { contactsService } from './contactsService';

const DEFAULT_WORKPLACE_CONTACTS: WorkplaceContact[] = [
  {
    id: 'work_sec_1',
    name: 'Facility Security Control Room',
    role: 'SECURITY_DESK',
    phone: '080-41002000',
    companyName: 'Tech Park Central Gate Desk',
    isVerified: true,
  },
  {
    id: 'work_posh_1',
    name: 'Internal Committee (POSH)',
    role: 'INTERNAL_COMMITTEE_POSH',
    phone: '+91 99000 88776',
    companyName: 'Workplace Harassment Prevention Cell',
    isVerified: true,
  },
  {
    id: 'work_cab_1',
    name: 'Night Transport & Escort Helpdesk',
    role: 'TRANSPORT_HELPDESK',
    phone: '080-41002222',
    companyName: 'Official Employee Night Roster Support',
    isVerified: true,
  },
];

export class WorkplaceSafetyService {
  private static instance: WorkplaceSafetyService;
  private checkInsCache: WorkplaceCheckInRecord[] = [];
  private contactsCache: WorkplaceContact[] = [];
  private lateMonitoring: LateNightWorkMonitoring = {
    isActive: false,
    monitoringIntervalMinutes: 15,
    trustedContactIds: [],
  };

  private constructor() {
    this.bootstrap();
  }

  public static getInstance(): WorkplaceSafetyService {
    if (!WorkplaceSafetyService.instance) {
      WorkplaceSafetyService.instance = new WorkplaceSafetyService();
    }
    return WorkplaceSafetyService.instance;
  }

  private async bootstrap(): Promise<void> {
    try {
      const storedChecks = await AsyncStorage.getItem(AppConfig.storageKeys.workplaceCheckIns);
      if (storedChecks) this.checkInsCache = JSON.parse(storedChecks);

      const storedContacts = await AsyncStorage.getItem(AppConfig.storageKeys.workplaceContacts);
      if (storedContacts) {
        this.contactsCache = JSON.parse(storedContacts);
      } else {
        this.contactsCache = DEFAULT_WORKPLACE_CONTACTS;
        await AsyncStorage.setItem(
          AppConfig.storageKeys.workplaceContacts,
          JSON.stringify(DEFAULT_WORKPLACE_CONTACTS)
        );
      }

      const storedLate = await AsyncStorage.getItem(AppConfig.storageKeys.lateWorkMonitoring);
      if (storedLate) this.lateMonitoring = JSON.parse(storedLate);
    } catch (err) {
      console.warn('[WorkplaceSafetyService] Bootstrap error:', err);
    }
  }

  /**
   * Log workplace arrival, departure, or cab boarding
   */
  public async recordCheckIn(
    type: WorkplaceCheckInType,
    officeName: string,
    etaMinutes?: number,
    cabVehicleNumber?: string,
    notes?: string
  ): Promise<WorkplaceCheckInRecord> {
    const loc = await locationService.getCurrentLocation();
    const id = `WORK_${Date.now()}_${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    const record: WorkplaceCheckInRecord = {
      id,
      type,
      officeName,
      timestamp: new Date().toISOString(),
      etaMinutes,
      location: loc,
      cabVehicleNumber,
      status: 'CONFIRMED',
      notes,
    };

    this.checkInsCache.unshift(record);
    await AsyncStorage.setItem(
      AppConfig.storageKeys.workplaceCheckIns,
      JSON.stringify(this.checkInsCache.slice(0, 100))
    );

    const typeLabel = type.replace(/_/g, ' ');
    await notificationService.sendEmergencyAlert(
      '✓ Workplace Safety Check-In Logged',
      `${typeLabel} recorded for ${officeName}.${cabVehicleNumber ? ` Vehicle: ${cabVehicleNumber}` : ''}`
    );

    return record;
  }

  /**
   * Safe Departure Confirmation (broadcast to family or trusted contacts)
   */
  public async confirmSafeDeparture(
    officeName: string,
    etaMinutes: number = 45,
    cabNumber?: string,
    notifyTrustedContacts: boolean = true
  ): Promise<WorkplaceCheckInRecord> {
    const rec = await this.recordCheckIn(
      'OFFICE_DEPARTURE',
      officeName,
      etaMinutes,
      cabNumber,
      `Departed safely from office, ETA: ${etaMinutes} mins`
    );

    if (notifyTrustedContacts) {
      const contacts = await contactsService.getContacts();
      const cabInfo = cabNumber ? ` in Cab ${cabNumber}` : '';
      const msg = `[RakshaNet Work] I have safely departed from ${officeName}${cabInfo}. Expected arrival home in ~${etaMinutes} mins.`;
      for (const contact of contacts) {
        try {
          await contactsService.sendSMS(contact.phone, msg);
        } catch {}
      }
    }

    return rec;
  }

  /**
   * Start Late-Night Travel Monitoring for evening/night shifts
   */
  public async startLateNightMonitoring(
    commuteMode: string = 'Office Cab',
    monitoringIntervalMinutes: number = 15,
    trustedContactIds: string[] = []
  ): Promise<LateNightWorkMonitoring> {
    this.lateMonitoring = {
      isActive: true,
      departureTime: new Date().toISOString(),
      commuteMode,
      monitoringIntervalMinutes,
      lastCheckIn: new Date().toISOString(),
      trustedContactIds,
    };

    await AsyncStorage.setItem(
      AppConfig.storageKeys.lateWorkMonitoring,
      JSON.stringify(this.lateMonitoring)
    );

    await notificationService.sendEmergencyAlert(
      '🌙 Late-Night Commute Monitoring Active',
      `Shift departure logged. Periodic check-ins active every ${monitoringIntervalMinutes} mins.`
    );

    return this.lateMonitoring;
  }

  public async stopLateNightMonitoring(): Promise<void> {
    this.lateMonitoring.isActive = false;
    await AsyncStorage.setItem(
      AppConfig.storageKeys.lateWorkMonitoring,
      JSON.stringify(this.lateMonitoring)
    );
  }

  public getLateNightMonitoring(): LateNightWorkMonitoring {
    return { ...this.lateMonitoring };
  }

  /**
   * Workplace Emergency Contacts Directory
   */
  public async getWorkplaceContacts(): Promise<WorkplaceContact[]> {
    if (this.contactsCache.length === 0) {
      await this.bootstrap();
    }
    return [...this.contactsCache];
  }

  public async addWorkplaceContact(contact: Omit<WorkplaceContact, 'id'>): Promise<WorkplaceContact> {
    const newContact: WorkplaceContact = {
      ...contact,
      id: `work_${Date.now()}`,
    };
    this.contactsCache.push(newContact);
    await AsyncStorage.setItem(
      AppConfig.storageKeys.workplaceContacts,
      JSON.stringify(this.contactsCache)
    );
    return newContact;
  }

  public async deleteWorkplaceContact(id: string): Promise<boolean> {
    this.contactsCache = this.contactsCache.filter((c) => c.id !== id);
    await AsyncStorage.setItem(
      AppConfig.storageKeys.workplaceContacts,
      JSON.stringify(this.contactsCache)
    );
    return true;
  }

  public async getCheckInHistory(): Promise<WorkplaceCheckInRecord[]> {
    return [...this.checkInsCache];
  }
}

export const workplaceSafetyService = WorkplaceSafetyService.getInstance();
