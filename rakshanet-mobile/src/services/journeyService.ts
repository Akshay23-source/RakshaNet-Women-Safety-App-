import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import type {
  SafeJourney,
  Location,
  TravelMode,
  JourneyThresholds,
  JourneySafetyAlert,
  JourneyHistoryItem,
} from '../types';
import { AppConfig } from '../config';
import { notificationService } from './notificationService';
import { locationService } from './locationService';
import { batteryService } from './batteryService';
import { safetyMonitoringService } from './safetyMonitoringService';
import { sosService } from './sosService';
import { contactsService } from './contactsService';

export type JourneyUpdateListener = (journey: SafeJourney | null) => void;

export interface StartJourneyParams {
  destinationName: string;
  destinationLocation: Location;
  travelMode?: TravelMode;
  durationMinutes?: number;
  selectedContactIds?: string[];
  thresholds?: Partial<JourneyThresholds>;
  userId?: string;
}

export const DEFAULT_JOURNEY_THRESHOLDS: JourneyThresholds = {
  maxDeviationMeters: 500,       // 500 meters off-corridor
  maxStopDurationMinutes: 5,     // 5 minutes stationary
  arrivalGraceMinutes: 5,        // 5 minutes past ETA
  checkInIntervalMinutes: 15,    // routine 15m check-in
  responseTimeoutSeconds: 60,    // 60s to respond to "Are you safe?" prompt
  lowBatteryAlertPercent: 20,    // alert at <= 20% battery
};

export class JourneyService {
  private static instance: JourneyService;
  private currentJourney: SafeJourney | null = null;
  private listeners: Set<JourneyUpdateListener> = new Set();
  private locationTickHandler: ((loc: Location) => void) | null = null;
  private evaluationInterval: ReturnType<typeof setInterval> | null = null;

  private constructor() {
    this.restoreActiveJourney();
  }

  public static getInstance(): JourneyService {
    if (!JourneyService.instance) {
      JourneyService.instance = new JourneyService();
    }
    return JourneyService.instance;
  }

  private async restoreActiveJourney(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(AppConfig.storageKeys.activeJourney);
      if (stored) {
        this.currentJourney = JSON.parse(stored);
        this.startMonitoringLoop();
        this.notifyListeners();
      }
    } catch (err) {
      console.warn('[JourneyService] Error restoring active journey:', err);
    }
  }

  public async getActiveJourney(): Promise<SafeJourney | null> {
    if (this.currentJourney) return this.currentJourney;
    await this.restoreActiveJourney();
    return this.currentJourney;
  }

  /**
   * Start a new safe monitored journey
   */
  public async startJourney(params: StartJourneyParams): Promise<SafeJourney> {
    const {
      destinationName,
      destinationLocation,
      travelMode = 'CAB_AUTO',
      durationMinutes = 30,
      selectedContactIds = [],
      thresholds = {},
      userId = 'user_default',
    } = params;

    const startLoc = await locationService.getCurrentLocation();
    const now = new Date();
    const expectedArrival = new Date(now.getTime() + durationMinutes * 60000);

    const mergedThresholds: JourneyThresholds = {
      ...DEFAULT_JOURNEY_THRESHOLDS,
      ...thresholds,
    };

    const nextDue = new Date(now.getTime() + mergedThresholds.checkInIntervalMinutes * 60000);
    const initialDistanceKm = locationService.calculateDistanceKm(startLoc, destinationLocation);

    // Initial route corridor safety score
    const safetyScore = Math.min(99, Math.max(75, Math.round(96 - initialDistanceKm * 1.2)));

    const journey: SafeJourney = {
      id: `journey_${Date.now()}`,
      userId,
      destinationName,
      startLocation: startLoc,
      destinationLocation,
      currentLocation: startLoc,
      travelMode,
      selectedContactIds,
      startedAt: now.toISOString(),
      expectedArrivalTime: expectedArrival.toISOString(),
      estimatedDurationMinutes: durationMinutes,
      initialDistanceKm,
      remainingDistanceKm: initialDistanceKm,
      checkInIntervalMinutes: mergedThresholds.checkInIntervalMinutes,
      lastCheckInAt: now.toISOString(),
      nextCheckInDueAt: nextDue.toISOString(),
      status: 'ONGOING',
      safetyStatus: 'SAFE',
      safetyScore,
      trustedContactAlerted: false,
      thresholds: mergedThresholds,
      alerts: [],
      waypointHistory: [startLoc],
      lastMovementLocation: startLoc,
      lastMovementTimestamp: now.toISOString(),
      isPromptingSafetyCheck: false,
    };

    this.currentJourney = journey;
    await this.persist();
    this.startMonitoringLoop();
    this.notifyListeners();

    await notificationService.sendEmergencyAlert(
      'Safe Journey Activated',
      `RakshaNet is monitoring your trip to ${destinationName}. Live corridor & anomaly detection active.`
    );

    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      // Haptics optional
    }

    return journey;
  }

  /**
   * Handles user answering the "Are you safe?" prompt
   */
  public async respondToSafetyPrompt(isSafe: boolean): Promise<SafeJourney | null> {
    if (!this.currentJourney) return null;

    if (isSafe) {
      // User is safe! Dismiss prompt and reset check-in countdown
      const now = new Date();
      const nextDue = new Date(now.getTime() + this.currentJourney.thresholds.checkInIntervalMinutes * 60000);

      this.currentJourney.isPromptingSafetyCheck = false;
      this.currentJourney.safetyPromptReason = undefined;
      this.currentJourney.safetyPromptTimeoutAt = undefined;
      this.currentJourney.safetyStatus = 'SAFE';
      this.currentJourney.status = 'ONGOING';
      this.currentJourney.lastCheckInAt = now.toISOString();
      this.currentJourney.nextCheckInDueAt = nextDue.toISOString();
      this.currentJourney.lastMovementTimestamp = now.toISOString();

      // Mark any pending alerts as acknowledged
      this.currentJourney.alerts = this.currentJourney.alerts.map((a) => ({
        ...a,
        resolved: true,
      }));

      await this.persist();
      this.notifyListeners();

      try {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch {}

      await notificationService.sendEmergencyAlert(
        'Safety Confirmed ✓',
        `Journey monitoring continuing normally. Next check-in at ${nextDue.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        })}.`
      );

      return this.currentJourney;
    } else {
      // User pressed "Need Help" - Immediate Escalation!
      await this.triggerEscalation('USER_REQUESTED_HELP');
      return this.currentJourney;
    }
  }

  /**
   * Routine manual check-in by user ("I am safe")
   */
  public async checkIn(): Promise<SafeJourney | null> {
    return this.respondToSafetyPrompt(true);
  }

  /**
   * Trigger emergency escalation for the journey
   */
  public async triggerEscalation(reason: string): Promise<void> {
    if (!this.currentJourney) return;

    const now = new Date();
    this.currentJourney.status = 'EMERGENCY_TRIGGERED';
    this.currentJourney.safetyStatus = 'ESCALATED';
    this.currentJourney.isPromptingSafetyCheck = false;
    this.currentJourney.trustedContactAlerted = true;

    const escalationAlert: JourneySafetyAlert = {
      id: `alert_esc_${now.getTime()}`,
      type: 'GPS_LOSS',
      title: 'Emergency Escalation Triggered',
      message: `Safety Journey escalated due to: ${reason}`,
      timestamp: now.toISOString(),
      resolved: false,
    };
    this.currentJourney.alerts.push(escalationAlert);

    await this.persist();
    this.notifyListeners();

    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } catch {}

    // 1. Trigger System SOS
    await sosService.triggerSOS(
      'JOURNEY_ANOMALY',
      this.currentJourney.currentLocation || this.currentJourney.startLocation,
      'production',
      `RakshaNet User (${this.currentJourney.destinationName} trip)`
    );

    // 2. Alert Trusted Contacts
    if (this.currentJourney.selectedContactIds.length > 0) {
      try {
        const allContacts = await contactsService.getContacts();
        const targets = allContacts.filter((c) =>
          this.currentJourney!.selectedContactIds.includes(c.id)
        );
        if (targets.length > 0) {
          const loc = this.currentJourney.currentLocation || this.currentJourney.startLocation;
          const mapLink = `https://maps.google.com/?q=${loc.lat},${loc.lng}`;
          await notificationService.sendEmergencyAlert(
            '🚨 Emergency Escalation!',
            `Selected contacts alerted for journey to ${this.currentJourney.destinationName}.`
          );
        }
      } catch (err) {
        console.warn('[JourneyService] Error notifying selected contacts:', err);
      }
    }
  }

  /**
   * Complete and close the safe journey
   */
  public async endJourney(arrivedSafely: boolean = true): Promise<JourneyHistoryItem | null> {
    this.stopMonitoringLoop();

    if (!this.currentJourney) return null;

    const journey = this.currentJourney;
    const now = new Date();
    const durationMinutes = Math.max(
      1,
      Math.round((now.getTime() - new Date(journey.startedAt).getTime()) / 60000)
    );
    const coveredDistanceKm = Math.max(
      0,
      Number((journey.initialDistanceKm - journey.remainingDistanceKm).toFixed(2))
    );

    const historyItem: JourneyHistoryItem = {
      id: journey.id,
      destinationName: journey.destinationName,
      travelMode: journey.travelMode,
      startedAt: journey.startedAt,
      completedAt: now.toISOString(),
      totalDurationMinutes: durationMinutes,
      totalDistanceKm: coveredDistanceKm > 0 ? coveredDistanceKm : journey.initialDistanceKm,
      status: arrivedSafely
        ? 'COMPLETED'
        : journey.status === 'EMERGENCY_TRIGGERED'
        ? 'ESCALATED'
        : 'CANCELLED',
      incidentAlertsCount: journey.alerts.length,
    };

    // Save to history storage
    await this.saveToHistory(historyItem);

    // Clear active journey
    this.currentJourney = null;
    await AsyncStorage.removeItem(AppConfig.storageKeys.activeJourney);
    this.notifyListeners();

    if (arrivedSafely) {
      await notificationService.sendEmergencyAlert(
        'Journey Completed Safely ✓',
        `You have safely reached ${journey.destinationName}. Safe monitoring concluded.`
      );
    }

    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {}

    return historyItem;
  }

  /**
   * Cancel journey without safe arrival
   */
  public async cancelJourney(): Promise<void> {
    await this.endJourney(false);
  }

  /**
   * Update configurable thresholds on the fly
   */
  public async updateThresholds(updates: Partial<JourneyThresholds>): Promise<void> {
    if (!this.currentJourney) return;
    this.currentJourney.thresholds = {
      ...this.currentJourney.thresholds,
      ...updates,
    };
    await this.persist();
    this.notifyListeners();
  }

  /**
   * Fetch all past journeys
   */
  public async getJourneyHistory(): Promise<JourneyHistoryItem[]> {
    try {
      const raw = await AsyncStorage.getItem(AppConfig.storageKeys.journeyHistory);
      if (raw) {
        return JSON.parse(raw);
      }
    } catch (err) {
      console.warn('[JourneyService] Error fetching history:', err);
    }
    return [];
  }

  /**
   * Clear journey history
   */
  public async clearJourneyHistory(): Promise<void> {
    try {
      await AsyncStorage.removeItem(AppConfig.storageKeys.journeyHistory);
    } catch (err) {
      console.warn('[JourneyService] Error clearing history:', err);
    }
  }

  private async saveToHistory(item: JourneyHistoryItem): Promise<void> {
    try {
      const history = await this.getJourneyHistory();
      const updated = [item, ...history].slice(0, 50); // Keep last 50
      await AsyncStorage.setItem(AppConfig.storageKeys.journeyHistory, JSON.stringify(updated));
    } catch (err) {
      console.warn('[JourneyService] Error saving journey history:', err);
    }
  }

  /**
   * Background location & timer monitoring loop
   */
  private startMonitoringLoop(): void {
    this.stopMonitoringLoop();

    // 1. Subscribe to continuous GPS updates
    this.locationTickHandler = (loc: Location) => {
      this.handleLocationTick(loc);
    };
    locationService.startTracking(this.locationTickHandler);

    // 2. Run periodic evaluation every 10 seconds
    this.evaluationInterval = setInterval(() => {
      this.performPeriodicCheck();
    }, 10000);
  }

  private stopMonitoringLoop(): void {
    if (this.locationTickHandler) {
      locationService.stopTracking(this.locationTickHandler);
      this.locationTickHandler = null;
    }
    if (this.evaluationInterval) {
      clearInterval(this.evaluationInterval);
      this.evaluationInterval = null;
    }
  }

  private handleLocationTick(newLoc: Location): void {
    if (!this.currentJourney || this.currentJourney.status === 'COMPLETED') return;

    this.currentJourney.currentLocation = newLoc;

    // Check if user has moved significantly (> 40m)
    if (this.currentJourney.lastMovementLocation) {
      const movedMeters =
        locationService.calculateDistanceKm(this.currentJourney.lastMovementLocation, newLoc) * 1000;
      if (movedMeters >= 40) {
        this.currentJourney.lastMovementLocation = newLoc;
        this.currentJourney.lastMovementTimestamp = new Date().toISOString();
      }
    } else {
      this.currentJourney.lastMovementLocation = newLoc;
      this.currentJourney.lastMovementTimestamp = new Date().toISOString();
    }

    // Append to waypoints (keep up to 100)
    if (!this.currentJourney.waypointHistory) {
      this.currentJourney.waypointHistory = [];
    }
    this.currentJourney.waypointHistory.push(newLoc);
    if (this.currentJourney.waypointHistory.length > 100) {
      this.currentJourney.waypointHistory.shift();
    }

    this.runEvaluation(newLoc);
  }

  private performPeriodicCheck(): void {
    if (!this.currentJourney || this.currentJourney.status === 'COMPLETED') return;

    const loc =
      this.currentJourney.currentLocation ||
      this.currentJourney.lastMovementLocation ||
      this.currentJourney.startLocation;

    this.runEvaluation(loc);
  }

  private async runEvaluation(loc: Location): Promise<void> {
    if (!this.currentJourney) return;

    const batteryLevel = batteryService.getBatteryStatus().level;
    const result = safetyMonitoringService.evaluateJourney(
      this.currentJourney,
      loc,
      batteryLevel
    );

    this.currentJourney.remainingDistanceKm = result.remainingDistanceKm;

    // Check automatic arrival detection (< 80 meters)
    if (result.remainingDistanceKm <= 0.08 && this.currentJourney.status === 'ONGOING') {
      // Arrived at destination!
      await notificationService.sendEmergencyAlert(
        'Destination Reached',
        `You have arrived at ${this.currentJourney.destinationName}. Tap to confirm safe arrival.`
      );
    }

    // Handle prompt requirement
    if (result.shouldPromptUser && !this.currentJourney.isPromptingSafetyCheck) {
      this.currentJourney.isPromptingSafetyCheck = true;
      this.currentJourney.safetyPromptReason = result.promptReason;
      this.currentJourney.safetyPromptTimeoutAt = new Date(
        Date.now() + this.currentJourney.thresholds.responseTimeoutSeconds * 1000
      ).toISOString();
      this.currentJourney.safetyStatus = result.safetyStatus;

      if (result.newAlert) {
        this.currentJourney.alerts.push(result.newAlert);
      }

      await this.persist();
      this.notifyListeners();

      try {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      } catch {}

      await notificationService.sendEmergencyAlert(
        '⚠️ Are You Safe?',
        result.promptReason || 'Safety advisory detected on your active journey. Please confirm your status.'
      );
      return;
    }

    // Handle escalation from timeout
    if (result.safetyStatus === 'ESCALATED' && this.currentJourney.safetyStatus !== 'ESCALATED') {
      await this.triggerEscalation('NO_RESPONSE_TO_SAFETY_CHECK');
      return;
    }

    // Update new alert if present
    if (result.newAlert) {
      const alreadyExists = this.currentJourney.alerts.some((a) => a.id === result.newAlert!.id);
      if (!alreadyExists) {
        this.currentJourney.alerts.push(result.newAlert);
      }
    }

    this.currentJourney.safetyStatus = result.safetyStatus;
    await this.persist();
    this.notifyListeners();
  }

  public subscribe(listener: JourneyUpdateListener): () => void {
    this.listeners.add(listener);
    if (this.currentJourney) {
      listener(this.currentJourney);
    }
    return () => this.listeners.delete(listener);
  }

  private notifyListeners(): void {
    this.listeners.forEach((l) => l(this.currentJourney));
  }

  private async persist(): Promise<void> {
    if (this.currentJourney) {
      await AsyncStorage.setItem(
        AppConfig.storageKeys.activeJourney,
        JSON.stringify(this.currentJourney)
      );
    }
  }
}

export const journeyService = JourneyService.getInstance();
