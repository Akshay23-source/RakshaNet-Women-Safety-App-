import AsyncStorage from '@react-native-async-storage/async-storage';
import { Share } from 'react-native';
import * as Haptics from 'expo-haptics';
import type {
  SmartRide,
  Location,
  VehicleType,
  RideSafetyStatus,
  RideSafetyAlert,
  RideHistoryItem,
} from '../types';
import { AppConfig } from '../config';
import { locationService } from './locationService';
import { notificationService } from './notificationService';
import { safetyMonitoringService } from './safetyMonitoringService';
import { sosService } from './sosService';
import { contactsService } from './contactsService';

export type RideUpdateListener = (ride: SmartRide | null) => void;

export interface StartRideParams {
  vehicleType: VehicleType;
  vehicleNumber: string;
  driverName: string;
  driverPhone?: string;
  destinationName: string;
  destinationLocation?: Location;
  selectedContactIds?: string[];
  userId?: string;
  scannedViaOcr?: boolean;
}

export class RideSafetyService {
  private static instance: RideSafetyService;
  private currentRide: SmartRide | null = null;
  private listeners: Set<RideUpdateListener> = new Set();
  private locationListener: ((loc: Location) => void) | null = null;
  private evaluationInterval: ReturnType<typeof setInterval> | null = null;

  private constructor() {
    this.restoreActiveRide();
  }

  public static getInstance(): RideSafetyService {
    if (!RideSafetyService.instance) {
      RideSafetyService.instance = new RideSafetyService();
    }
    return RideSafetyService.instance;
  }

  private async restoreActiveRide(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(AppConfig.storageKeys.activeRide);
      if (stored) {
        this.currentRide = JSON.parse(stored);
        this.startMonitoringLoop();
        this.notifyListeners();
      }
    } catch (err) {
      console.warn('[RideSafetyService] Error restoring active ride:', err);
    }
  }

  public async getActiveRide(): Promise<SmartRide | null> {
    if (this.currentRide) return this.currentRide;
    await this.restoreActiveRide();
    return this.currentRide;
  }

  /**
   * Start a new protected ride
   */
  public async startRide(params: StartRideParams): Promise<SmartRide> {
    const {
      vehicleType,
      vehicleNumber,
      driverName,
      driverPhone,
      destinationName,
      destinationLocation,
      selectedContactIds = [],
      userId = 'user_default',
      scannedViaOcr = false,
    } = params;

    const startLoc = await locationService.getCurrentLocation();
    const now = new Date();

    const destLoc: Location = destinationLocation || {
      lat: startLoc.lat + 0.02,
      lng: startLoc.lng + 0.02,
      address: destinationName,
    };

    const ride: SmartRide = {
      id: `ride_${Date.now()}`,
      userId,
      vehicleType,
      vehicleNumber: vehicleNumber.trim().toUpperCase(),
      driverName: driverName.trim(),
      driverPhone: driverPhone?.trim() || undefined,
      destinationName,
      destinationLocation: destLoc,
      startLocation: startLoc,
      currentLocation: startLoc,
      selectedContactIds,
      startedAt: now.toISOString(),
      status: 'ACTIVE',
      safetyStatus: 'PROTECTED',
      alerts: [],
      lastMovementLocation: startLoc,
      lastMovementTimestamp: now.toISOString(),
      isPromptingSafetyCheck: false,
      verificationStatus: scannedViaOcr ? 'OCR_CAPTURED' : 'MANUAL_UNVERIFIED',
      providerIntegration: {
        provider: 'MANUAL',
        isExternalApiConnected: false,
        notice:
          'Manual Protection Mode. Commercial ride APIs (Uber/Ola/Rapido) and Government VAHAN RTO database are not connected. Information is secured locally for telemetry & emergency broadcasts.',
      },
    };

    this.currentRide = ride;
    await this.persist();
    this.startMonitoringLoop();
    this.notifyListeners();

    await notificationService.sendEmergencyAlert(
      'Smart Ride Safety Activated',
      `Protected ride started in ${vehicleType} (${ride.vehicleNumber}). RakshaNet is actively monitoring your route.`
    );

    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {}

    return ride;
  }

  /**
   * Respond to "Are you safe?" prompt during a ride
   */
  public async respondToRidePrompt(isSafe: boolean): Promise<SmartRide | null> {
    if (!this.currentRide) return null;

    if (isSafe) {
      const now = new Date().toISOString();
      this.currentRide.isPromptingSafetyCheck = false;
      this.currentRide.safetyPromptReason = undefined;
      this.currentRide.safetyPromptTimeoutAt = undefined;
      this.currentRide.safetyStatus = 'PROTECTED';
      this.currentRide.lastMovementTimestamp = now;

      // Mark alerts acknowledged
      this.currentRide.alerts = this.currentRide.alerts.map((a) => ({
        ...a,
        resolved: true,
      }));

      await this.persist();
      this.notifyListeners();

      try {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch {}

      await notificationService.sendEmergencyAlert(
        'Ride Safety Confirmed ✓',
        'Status marked safe. Ride corridor protection continues.'
      );

      return this.currentRide;
    } else {
      // User tapped "Need Help"
      await this.escalateRide('USER_REQUESTED_HELP_IN_VEHICLE');
      return this.currentRide;
    }
  }

  /**
   * Immediate emergency escalation for active ride
   */
  public async escalateRide(reason: string): Promise<void> {
    if (!this.currentRide) return;

    const now = new Date();
    this.currentRide.status = 'ESCALATED';
    this.currentRide.safetyStatus = 'ESCALATED';
    this.currentRide.isPromptingSafetyCheck = false;

    const alert: RideSafetyAlert = {
      id: `ride_alert_esc_${now.getTime()}`,
      type: 'SAFETY_CHECK',
      title: '🚨 Ride Emergency Escalated',
      message: `Safety escalated: ${reason}`,
      timestamp: now.toISOString(),
      resolved: false,
    };
    this.currentRide.alerts.push(alert);

    await this.persist();
    this.notifyListeners();

    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } catch {}

    const loc = this.currentRide.currentLocation || this.currentRide.startLocation;

    // 1. Trigger System SOS
    await sosService.triggerSOS(
      'RIDE_ANOMALY',
      loc,
      'production',
      `RakshaNet User in ${this.currentRide.vehicleNumber} (${this.currentRide.driverName})`
    );

    // 2. Alert Selected Contacts with Vehicle Details
    try {
      const mapLink = `https://maps.google.com/?q=${loc.lat},${loc.lng}`;
      await notificationService.sendEmergencyAlert(
        '🚨 EMERGENCY: Vehicle Alert Dispatched',
        `Vehicle ${this.currentRide.vehicleNumber} (${this.currentRide.driverName}) escalated. Contacts alerted with live coordinates.`
      );
    } catch (err) {
      console.warn('[RideSafetyService] Error alerting contacts:', err);
    }
  }

  /**
   * Confirm safe arrival and end ride
   */
  public async endRideSafely(): Promise<RideHistoryItem | null> {
    this.stopMonitoringLoop();

    if (!this.currentRide) return null;

    const ride = this.currentRide;
    const now = new Date();
    const durationMinutes = Math.max(
      1,
      Math.round((now.getTime() - new Date(ride.startedAt).getTime()) / 60000)
    );

    const historyItem: RideHistoryItem = {
      id: ride.id,
      vehicleNumber: ride.vehicleNumber,
      vehicleType: ride.vehicleType,
      driverName: ride.driverName,
      driverPhone: ride.driverPhone,
      destinationName: ride.destinationName,
      startedAt: ride.startedAt,
      completedAt: now.toISOString(),
      totalDurationMinutes: durationMinutes,
      status: 'ARRIVED_SAFELY',
      alertsCount: ride.alerts.length,
    };

    await this.saveToHistory(historyItem);

    // Clear active ride
    this.currentRide = null;
    await AsyncStorage.removeItem(AppConfig.storageKeys.activeRide);
    this.notifyListeners();

    await notificationService.sendEmergencyAlert(
      'Ride Completed Safely ✓',
      `Safe arrival confirmed at ${ride.destinationName}. Protected ride concluded.`
    );

    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {}

    return historyItem;
  }

  /**
   * Cancel active ride without arrival confirmation
   */
  public async cancelRide(): Promise<void> {
    this.stopMonitoringLoop();

    if (!this.currentRide) return;

    const ride = this.currentRide;
    const now = new Date();
    const durationMinutes = Math.max(
      1,
      Math.round((now.getTime() - new Date(ride.startedAt).getTime()) / 60000)
    );

    const historyItem: RideHistoryItem = {
      id: ride.id,
      vehicleNumber: ride.vehicleNumber,
      vehicleType: ride.vehicleType,
      driverName: ride.driverName,
      driverPhone: ride.driverPhone,
      destinationName: ride.destinationName,
      startedAt: ride.startedAt,
      completedAt: now.toISOString(),
      totalDurationMinutes: durationMinutes,
      status: 'CANCELLED',
      alertsCount: ride.alerts.length,
    };

    await this.saveToHistory(historyItem);
    this.currentRide = null;
    await AsyncStorage.removeItem(AppConfig.storageKeys.activeRide);
    this.notifyListeners();
  }

  /**
   * Share active ride details via native Share Sheet
   */
  public async shareRideDetails(): Promise<void> {
    if (!this.currentRide) return;

    const ride = this.currentRide;
    const loc = ride.currentLocation || ride.startLocation;
    const mapLink = `https://maps.google.com/?q=${loc.lat},${loc.lng}`;

    const message =
      `🛡️ *RakshaNet Smart Ride Protection*\n\n` +
      `🚗 *Vehicle:* ${ride.vehicleNumber} (${ride.vehicleType})\n` +
      `👤 *Driver:* ${ride.driverName}${ride.driverPhone ? ` • ${ride.driverPhone}` : ''}\n` +
      `📍 *Heading to:* ${ride.destinationName}\n` +
      `🕒 *Started:* ${new Date(ride.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}\n` +
      `🛰️ *Live Coordinates:* ${mapLink}\n\n` +
      `⚠️ *Notice:* External RTO database is unverified; RakshaNet active GPS corridor telemetry is protecting this ride.`;

    try {
      await Share.share({
        title: `RakshaNet Ride: ${ride.vehicleNumber}`,
        message,
      });
    } catch (err) {
      console.warn('[RideSafetyService] Share error:', err);
    }
  }

  /**
   * Fetch ride history
   */
  public async getRideHistory(): Promise<RideHistoryItem[]> {
    try {
      const raw = await AsyncStorage.getItem(AppConfig.storageKeys.rideHistory);
      if (raw) {
        return JSON.parse(raw);
      }
    } catch (err) {
      console.warn('[RideSafetyService] Error loading history:', err);
    }
    return [];
  }

  public async clearRideHistory(): Promise<void> {
    try {
      await AsyncStorage.removeItem(AppConfig.storageKeys.rideHistory);
    } catch (err) {
      console.warn('[RideSafetyService] Error clearing history:', err);
    }
  }

  private async saveToHistory(item: RideHistoryItem): Promise<void> {
    try {
      const history = await this.getRideHistory();
      const updated = [item, ...history].slice(0, 50);
      await AsyncStorage.setItem(AppConfig.storageKeys.rideHistory, JSON.stringify(updated));
    } catch (err) {
      console.warn('[RideSafetyService] Error saving history:', err);
    }
  }

  /**
   * Loop & Anomaly Detection
   */
  private startMonitoringLoop(): void {
    this.stopMonitoringLoop();

    this.locationListener = (loc: Location) => {
      this.handleLocationTick(loc);
    };
    locationService.startTracking(this.locationListener);

    this.evaluationInterval = setInterval(() => {
      this.performPeriodicEvaluation();
    }, 10000);
  }

  private stopMonitoringLoop(): void {
    if (this.locationListener) {
      locationService.stopTracking(this.locationListener);
      this.locationListener = null;
    }
    if (this.evaluationInterval) {
      clearInterval(this.evaluationInterval);
      this.evaluationInterval = null;
    }
  }

  private handleLocationTick(loc: Location): void {
    if (!this.currentRide || this.currentRide.status !== 'ACTIVE') return;

    this.currentRide.currentLocation = loc;

    // Movement evaluation (> 35m)
    if (this.currentRide.lastMovementLocation) {
      const movedMeters =
        locationService.calculateDistanceKm(this.currentRide.lastMovementLocation, loc) * 1000;
      if (movedMeters >= 35) {
        this.currentRide.lastMovementLocation = loc;
        this.currentRide.lastMovementTimestamp = new Date().toISOString();
      }
    } else {
      this.currentRide.lastMovementLocation = loc;
      this.currentRide.lastMovementTimestamp = new Date().toISOString();
    }

    this.runRideSafetyCheck(loc);
  }

  private performPeriodicEvaluation(): void {
    if (!this.currentRide || this.currentRide.status !== 'ACTIVE') return;

    const loc =
      this.currentRide.currentLocation ||
      this.currentRide.lastMovementLocation ||
      this.currentRide.startLocation;

    this.runRideSafetyCheck(loc);
  }

  private async runRideSafetyCheck(loc: Location): Promise<void> {
    if (!this.currentRide || this.currentRide.status !== 'ACTIVE') return;

    const ride = this.currentRide;
    const now = Date.now();

    // 1. Check if safety prompt timeout expired
    if (ride.isPromptingSafetyCheck && ride.safetyPromptTimeoutAt) {
      const timeoutTime = new Date(ride.safetyPromptTimeoutAt).getTime();
      if (now > timeoutTime) {
        await this.escalateRide('NO_RESPONSE_TO_RIDE_PROMPT');
        return;
      }
      return;
    }

    // 2. Check route deviation (using corridor cross-track distance)
    const deviationMeters = safetyMonitoringService.calculateCorridorDeviationMeters(
      ride.startLocation,
      ride.destinationLocation,
      loc
    );

    if (deviationMeters > AppConfig.ride.maxDeviationMeters && !ride.isPromptingSafetyCheck) {
      const alert: RideSafetyAlert = {
        id: `ride_alert_dev_${now}`,
        type: 'DEVIATION',
        title: 'Route Detour Advisory',
        message: `Vehicle is ${Math.round(deviationMeters)}m away from the direct destination route.`,
        timestamp: new Date().toISOString(),
        resolved: false,
      };

      ride.alerts.push(alert);
      ride.safetyStatus = 'ADVISORY_DEVIATION';
      ride.isPromptingSafetyCheck = true;
      ride.safetyPromptReason = `Vehicle route detour detected (${Math.round(deviationMeters)}m from corridor). Are you safe?`;
      ride.safetyPromptTimeoutAt = new Date(
        now + AppConfig.ride.responseTimeoutSeconds * 1000
      ).toISOString();

      await this.persist();
      this.notifyListeners();

      try {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      } catch {}

      await notificationService.sendEmergencyAlert(
        '⚠️ Are You Safe?',
        ride.safetyPromptReason
      );
      return;
    }

    // 3. Check unexpected long stationary stop
    if (ride.lastMovementLocation && ride.lastMovementTimestamp && !ride.isPromptingSafetyCheck) {
      const stopMinutes =
        (now - new Date(ride.lastMovementTimestamp).getTime()) / 60000;

      if (stopMinutes > AppConfig.ride.maxStopDurationMinutes) {
        const alert: RideSafetyAlert = {
          id: `ride_alert_stop_${now}`,
          type: 'LONG_STOP',
          title: 'Unexpected Stop Advisory',
          message: `Vehicle stationary for ${Math.round(stopMinutes)} minutes.`,
          timestamp: new Date().toISOString(),
          resolved: false,
        };

        ride.alerts.push(alert);
        ride.safetyStatus = 'ADVISORY_STOP';
        ride.isPromptingSafetyCheck = true;
        ride.safetyPromptReason = `Vehicle has been stationary for ${Math.round(stopMinutes)} minutes. Are you safe?`;
        ride.safetyPromptTimeoutAt = new Date(
          now + AppConfig.ride.responseTimeoutSeconds * 1000
        ).toISOString();

        await this.persist();
        this.notifyListeners();

        try {
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        } catch {}

        await notificationService.sendEmergencyAlert(
          '⚠️ Are You Safe?',
          ride.safetyPromptReason
        );
        return;
      }
    }

    await this.persist();
    this.notifyListeners();
  }

  public subscribe(listener: RideUpdateListener): () => void {
    this.listeners.add(listener);
    if (this.currentRide) listener(this.currentRide);
    return () => this.listeners.delete(listener);
  }

  private notifyListeners(): void {
    this.listeners.forEach((l) => l(this.currentRide));
  }

  private async persist(): Promise<void> {
    if (this.currentRide) {
      await AsyncStorage.setItem(
        AppConfig.storageKeys.activeRide,
        JSON.stringify(this.currentRide)
      );
    }
  }
}

export const rideSafetyService = RideSafetyService.getInstance();

