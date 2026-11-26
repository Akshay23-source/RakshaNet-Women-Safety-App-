import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  TransitSession,
  PublicTransitMode,
  TransitAdvisory,
  Location,
} from '../types';
import { AppConfig } from '../config';
import { locationService } from './locationService';
import { contactsService } from './contactsService';
import { notificationService } from './notificationService';

export type TransitSessionListener = (session: TransitSession | null) => void;

export interface StartTransitParams {
  mode: PublicTransitMode;
  lineOrRoute?: string;
  vehicleNumber?: string;
  origin: string;
  destination: string;
  destinationLocation?: Location;
  estimatedDurationMinutes?: number;
  checkInIntervalMinutes?: number;
  trustedContactIds?: string[];
  shareWithContacts?: boolean;
}

/**
 * PublicTransportService
 *
 * Dedicated safety management for daily public transport commutes:
 * - Bus journey mode
 * - Train journey mode
 * - Metro journey mode
 * - Auto and taxi journey mode
 *
 * PRIVACY GUARANTEE:
 * Does NOT track continuous background location unless a commute session
 * has been explicitly started by the user.
 *
 * TRANSPARENCY NOTICE:
 * Advisories are rule-based timing/deviation indicators.
 * The system does not claim to definitively detect danger or harassment.
 */
export class PublicTransportService {
  private static instance: PublicTransportService;
  private activeSession: TransitSession | null = null;
  private listeners: Set<TransitSessionListener> = new Set();
  private checkInTimer: any = null;

  private constructor() {
    this.restoreActiveSession();
  }

  public static getInstance(): PublicTransportService {
    if (!PublicTransportService.instance) {
      PublicTransportService.instance = new PublicTransportService();
    }
    return PublicTransportService.instance;
  }

  private async restoreActiveSession(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(AppConfig.storageKeys.activeTransitSession);
      if (stored) {
        this.activeSession = JSON.parse(stored);
        this.notifyListeners();
        this.startSessionTimers();
      }
    } catch (err) {
      console.warn('[PublicTransportService] Restore error:', err);
    }
  }

  /**
   * Start a public transit commute session
   */
  public async startTransitSession(params: StartTransitParams): Promise<TransitSession> {
    // Obtain initial location at session start
    const startLoc = await locationService.getCurrentLocation();

    const sessionId = `TRANSIT_${Date.now()}_${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    const checkInInterval = params.checkInIntervalMinutes || 15;
    const estDuration = params.estimatedDurationMinutes || 45;

    const newSession: TransitSession = {
      id: sessionId,
      mode: params.mode,
      lineOrRoute: params.lineOrRoute,
      vehicleNumber: params.vehicleNumber,
      origin: params.origin,
      destination: params.destination,
      destinationLocation: params.destinationLocation,
      startTime: new Date().toISOString(),
      estimatedDurationMinutes: estDuration,
      checkInIntervalMinutes: checkInInterval,
      lastCheckInTime: new Date().toISOString(),
      trustedContactIds: params.trustedContactIds || [],
      shareWithContacts: !!params.shareWithContacts,
      status: 'ACTIVE',
      missedCheckInsCount: 0,
      unexpectedStopsCount: 0,
      routeDeviationsCount: 0,
      advisories: [],
      lastKnownLocation: startLoc,
    };

    this.activeSession = newSession;
    await this.persist();
    this.notifyListeners();
    this.startSessionTimers();

    // Send departure alert to trusted contacts if requested
    if (newSession.shareWithContacts) {
      await this.broadcastDeparture(newSession);
    }

    await notificationService.sendEmergencyAlert(
      `🚌 ${newSession.mode} Commute Started`,
      `Commute to ${newSession.destination} active. Safe check-ins scheduled every ${checkInInterval} mins.`
    );

    return newSession;
  }

  /**
   * Perform safety check-in during transit
   */
  public async performCheckIn(isSafe: boolean = true): Promise<TransitSession | null> {
    if (!this.activeSession) return null;

    const now = new Date().toISOString();
    this.activeSession.lastCheckInTime = now;

    if (!isSafe) {
      this.activeSession.status = 'ADVISORY_DELAY';
      const adv: TransitAdvisory = {
        id: `ADV_${Date.now()}`,
        type: 'MISSED_CHECKIN',
        timestamp: now,
        message: 'Citizen indicated safety advisory needed or feeling uneasy.',
      };
      this.activeSession.advisories.push(adv);
    }

    await this.persist();
    this.notifyListeners();
    return this.activeSession;
  }

  /**
   * Record unexpected transit halt/stop warning
   */
  public async recordUnexpectedStop(loc?: Location): Promise<void> {
    if (!this.activeSession) return;

    this.activeSession.unexpectedStopsCount += 1;
    const now = new Date().toISOString();
    const adv: TransitAdvisory = {
      id: `ADV_STOP_${Date.now()}`,
      type: 'UNEXPECTED_STOP',
      timestamp: now,
      message: 'Unusual stop duration detected outside scheduled route points.',
    };
    this.activeSession.advisories.push(adv);

    if (loc) {
      this.activeSession.lastKnownLocation = loc;
    }

    await this.persist();
    this.notifyListeners();

    await notificationService.sendEmergencyAlert(
      '⚠️ Transit Stop Advisory',
      `Unusual halt detected on your ${this.activeSession.mode} commute. Are you safe?`
    );
  }

  /**
   * Record route deviation advisory
   */
  public async recordRouteVariation(currentLoc: Location, deviationDistanceMeters: number): Promise<void> {
    if (!this.activeSession) return;

    this.activeSession.routeDeviationsCount += 1;
    this.activeSession.lastKnownLocation = currentLoc;
    const now = new Date().toISOString();

    const adv: TransitAdvisory = {
      id: `ADV_ROUTE_${Date.now()}`,
      type: 'ROUTE_VARIATION',
      timestamp: now,
      message: `Transit variation detected: ~${Math.round(deviationDistanceMeters)}m from expected trajectory.`,
    };
    this.activeSession.advisories.push(adv);

    await this.persist();
    this.notifyListeners();

    await notificationService.sendEmergencyAlert(
      '⚠️ Route Variation Advisory',
      `Transit movement deviated ~${Math.round(deviationDistanceMeters)}m from typical corridor.`
    );
  }

  /**
   * End transit commute safely
   */
  public async endTransitSession(arrivedSafely: boolean = true): Promise<TransitSession | null> {
    if (!this.activeSession) return null;

    this.stopSessionTimers();

    const completed = { ...this.activeSession };
    completed.status = arrivedSafely ? 'COMPLETED_SAFE' : 'CANCELLED';
    completed.endTime = new Date().toISOString();

    // Save to permanent commute history
    await this.saveToHistory(completed);

    if (completed.shareWithContacts && arrivedSafely) {
      await this.broadcastArrival(completed);
    }

    this.activeSession = null;
    await AsyncStorage.removeItem(AppConfig.storageKeys.activeTransitSession);
    this.notifyListeners();

    await notificationService.sendEmergencyAlert(
      '✓ Commute Completed Safely',
      `Your ${completed.mode} journey to ${completed.destination} has ended safely.`
    );

    return completed;
  }

  private startSessionTimers(): void {
    this.stopSessionTimers();
    if (!this.activeSession) return;

    const intervalMs = (this.activeSession.checkInIntervalMinutes || 15) * 60 * 1000;
    this.checkInTimer = setInterval(async () => {
      if (this.activeSession) {
        this.activeSession.missedCheckInsCount += 1;
        await notificationService.sendEmergencyAlert(
          '⏰ Commute Check-In Reminder',
          `Are you still safely en-route to ${this.activeSession.destination}? Tap to confirm.`
        );
        this.notifyListeners();
      }
    }, intervalMs);
  }

  private stopSessionTimers(): void {
    if (this.checkInTimer) {
      clearInterval(this.checkInTimer);
      this.checkInTimer = null;
    }
  }

  private async broadcastDeparture(session: TransitSession): Promise<void> {
    const contacts = await contactsService.getContacts();
    const targeted = session.trustedContactIds.length > 0
      ? contacts.filter((c) => session.trustedContactIds.includes(c.id))
      : contacts;

    const vehicleInfo = session.vehicleNumber ? ` (Vehicle/Line: ${session.vehicleNumber})` : '';
    const msg = `[RakshaNet Transit] I have boarded a ${session.mode} from ${session.origin} to ${session.destination}${vehicleInfo}. Estimated time: ${session.estimatedDurationMinutes} mins.`;

    for (const contact of targeted) {
      try {
        await contactsService.sendSMS(contact.phone, msg);
      } catch (err) {
        console.warn(`[PublicTransportService] Failed SMS to ${contact.name}:`, err);
      }
    }
  }

  private async broadcastArrival(session: TransitSession): Promise<void> {
    const contacts = await contactsService.getContacts();
    const targeted = session.trustedContactIds.length > 0
      ? contacts.filter((c) => session.trustedContactIds.includes(c.id))
      : contacts;

    const msg = `[RakshaNet Transit] I have arrived safely at ${session.destination} via ${session.mode}. Thank you!`;

    for (const contact of targeted) {
      try {
        await contactsService.sendSMS(contact.phone, msg);
      } catch {}
    }
  }

  private async saveToHistory(session: TransitSession): Promise<void> {
    try {
      const raw = await AsyncStorage.getItem(AppConfig.storageKeys.transitSessions);
      const list: TransitSession[] = raw ? JSON.parse(raw) : [];
      list.unshift(session);
      await AsyncStorage.setItem(AppConfig.storageKeys.transitSessions, JSON.stringify(list.slice(0, 50)));
    } catch (err) {
      console.warn('[PublicTransportService] Failed to save history:', err);
    }
  }

  public async getHistory(): Promise<TransitSession[]> {
    try {
      const raw = await AsyncStorage.getItem(AppConfig.storageKeys.transitSessions);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  public getActiveSession(): TransitSession | null {
    return this.activeSession;
  }

  public subscribe(listener: TransitSessionListener): () => void {
    this.listeners.add(listener);
    listener(this.activeSession);
    return () => this.listeners.delete(listener);
  }

  private notifyListeners(): void {
    this.listeners.forEach((l) => l(this.activeSession));
  }

  private async persist(): Promise<void> {
    if (this.activeSession) {
      await AsyncStorage.setItem(
        AppConfig.storageKeys.activeTransitSession,
        JSON.stringify(this.activeSession)
      );
    }
  }
}

export const publicTransportService = PublicTransportService.getInstance();
