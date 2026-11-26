import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  FamilyCircle,
  FamilyMember,
  ArrivalNotification,
  Location,
} from '../types';
import { AppConfig } from '../config';
import { locationService } from './locationService';
import { notificationService } from './notificationService';
import { contactsService } from './contactsService';

const DEFAULT_CIRCLES: FamilyCircle[] = [
  {
    id: 'circle_primary_home',
    name: 'Immediate Family',
    inviteCode: 'RAKSHA-FAM-4892',
    createdAt: new Date().toISOString(),
    members: [
      {
        id: 'mem_1',
        name: 'Sunita (Mother)',
        relation: 'Mother',
        phone: '+91 98765 43210',
        consentGranted: true,
        locationSharingActive: false,
        isPrimaryGuardian: true,
      },
      {
        id: 'mem_2',
        name: 'Rajesh (Brother)',
        relation: 'Brother',
        phone: '+91 98765 12345',
        consentGranted: true,
        locationSharingActive: false,
        isPrimaryGuardian: false,
      },
    ],
  },
];

/**
 * FamilyCircleService
 *
 * Manages consent-based family safety circles:
 * - Explicit opt-in location sharing
 * - Arrival notifications to family members
 * - Emergency alerts broadcast to family
 * - Immediate location-sharing revocation
 *
 * PRIVACY GUARANTEE:
 * Location sharing is never permanent. Users can revoke location access
 * for any or all circle members with a single tap.
 */
export class FamilyCircleService {
  private static instance: FamilyCircleService;
  private circlesCache: FamilyCircle[] = [];

  private constructor() {
    this.bootstrap();
  }

  public static getInstance(): FamilyCircleService {
    if (!FamilyCircleService.instance) {
      FamilyCircleService.instance = new FamilyCircleService();
    }
    return FamilyCircleService.instance;
  }

  private async bootstrap(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(AppConfig.storageKeys.familyCircles);
      if (stored) {
        this.circlesCache = JSON.parse(stored);
      } else {
        this.circlesCache = DEFAULT_CIRCLES;
        await AsyncStorage.setItem(
          AppConfig.storageKeys.familyCircles,
          JSON.stringify(DEFAULT_CIRCLES)
        );
      }
    } catch (err) {
      console.warn('[FamilyCircleService] Bootstrap error:', err);
    }
  }

  public async getCircles(): Promise<FamilyCircle[]> {
    if (this.circlesCache.length === 0) {
      await this.bootstrap();
    }
    return [...this.circlesCache];
  }

  /**
   * Create a new consent-based family circle
   */
  public async createCircle(name: string): Promise<FamilyCircle> {
    const inviteCode = `RAKSHA-${Math.random().toString(36).substring(2, 6).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const newCircle: FamilyCircle = {
      id: `circle_${Date.now()}`,
      name,
      inviteCode,
      members: [],
      createdAt: new Date().toISOString(),
    };

    this.circlesCache.push(newCircle);
    await this.persist();
    return newCircle;
  }

  /**
   * Add a member to a family circle with explicit consent flag
   */
  public async addMember(
    circleId: string,
    member: Omit<FamilyMember, 'id'>
  ): Promise<FamilyMember> {
    const circle = this.circlesCache.find((c) => c.id === circleId);
    if (!circle) throw new Error('Family circle not found');

    const newMember: FamilyMember = {
      ...member,
      id: `mem_${Date.now()}`,
      consentGranted: !!member.consentGranted,
      locationSharingActive: false, // Default to inactive until user explicitly starts sharing
    };

    circle.members.push(newMember);
    await this.persist();
    return newMember;
  }

  /**
   * Toggle location sharing for a specific family member (requires consent)
   */
  public async toggleLocationSharing(
    circleId: string,
    memberId: string,
    active: boolean
  ): Promise<boolean> {
    const circle = this.circlesCache.find((c) => c.id === circleId);
    if (!circle) return false;

    const member = circle.members.find((m) => m.id === memberId);
    if (!member) return false;

    if (active && !member.consentGranted) {
      throw new Error('Location sharing requires mutual consent from circle member.');
    }

    member.locationSharingActive = active;
    if (active) {
      const loc = await locationService.getCurrentLocation();
      member.lastKnownLocation = loc;
      member.lastLocationUpdate = new Date().toISOString();
    } else {
      member.lastKnownLocation = undefined;
    }

    await this.persist();

    await notificationService.sendEmergencyAlert(
      active ? '📍 Location Sharing Enabled' : '🔒 Location Sharing Revoked',
      `Live coordinates sharing with ${member.name} is now ${active ? 'active' : 'revoked'}.`
    );

    return true;
  }

  /**
   * Complete revocation of all location sharing in a circle
   */
  public async revokeAllLocationSharing(circleId?: string): Promise<void> {
    this.circlesCache.forEach((circle) => {
      if (!circleId || circle.id === circleId) {
        circle.locationSharingRevokedAt = new Date().toISOString();
        circle.members.forEach((m) => {
          m.locationSharingActive = false;
          m.lastKnownLocation = undefined;
        });
      }
    });

    await this.persist();

    await notificationService.sendEmergencyAlert(
      '🔒 All Family Location Sharing Revoked',
      'Location broadcasts to all family circle members have been ceased immediately.'
    );
  }

  /**
   * Send safe arrival confirmation to family circle
   */
  public async broadcastArrival(
    circleId: string,
    placeName: string,
    userName: string = 'RakshaNet User'
  ): Promise<ArrivalNotification> {
    const circle = this.circlesCache.find((c) => c.id === circleId);
    if (!circle) throw new Error('Circle not found');

    const loc = await locationService.getCurrentLocation();
    const notif: ArrivalNotification = {
      id: `ARRIV_${Date.now()}`,
      circleId,
      memberName: userName,
      placeName,
      timestamp: new Date().toISOString(),
      lat: loc.isUnavailable ? undefined : loc.lat,
      lng: loc.isUnavailable ? undefined : loc.lng,
    };

    const msg = `[RakshaNet Family] ${userName} has arrived safely at ${placeName}. Time: ${new Date().toLocaleTimeString()}.`;

    for (const member of circle.members) {
      try {
        await contactsService.sendSMS(member.phone, msg);
      } catch {}
    }

    await notificationService.sendEmergencyAlert(
      '✓ Arrival Confirmed to Family',
      `Safe arrival notification sent to ${circle.members.length} member(s) of ${circle.name}.`
    );

    return notif;
  }

  /**
   * Broadcast emergency alert to entire family circle
   */
  public async notifyFamilyEmergency(
    circleId: string,
    incidentId: string,
    loc?: Location
  ): Promise<void> {
    const circle = this.circlesCache.find((c) => c.id === circleId);
    if (!circle) return;

    const locCoords = loc && !loc.isUnavailable ? `Lat: ${loc.lat.toFixed(4)}, Lng: ${loc.lng.toFixed(4)}` : 'Coordinates pending';
    const msg = `🚨 [URGENT FAMILY EMERGENCY ALERT]\nIncident ID: ${incidentId}\nLocation: ${locCoords}\nPlease check RakshaNet or call 112 immediately!`;

    for (const member of circle.members) {
      try {
        await contactsService.sendSMS(member.phone, msg);
      } catch {}
    }
  }

  private async persist(): Promise<void> {
    try {
      await AsyncStorage.setItem(
        AppConfig.storageKeys.familyCircles,
        JSON.stringify(this.circlesCache)
      );
    } catch (err) {
      console.warn('[FamilyCircleService] Persist error:', err);
    }
  }
}

export const familyCircleService = FamilyCircleService.getInstance();
