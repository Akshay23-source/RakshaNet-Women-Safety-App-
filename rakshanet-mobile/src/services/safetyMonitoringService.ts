import type {
  SafeJourney,
  Location,
  JourneySafetyStatus,
  JourneySafetyAlert,
  JourneyThresholds,
} from '../types';
import { locationService } from './locationService';

export interface MonitoringEvaluationResult {
  safetyStatus: JourneySafetyStatus;
  shouldPromptUser: boolean;
  promptReason?: string;
  newAlert?: JourneySafetyAlert;
  remainingDistanceKm: number;
}

export class SafetyMonitoringService {
  private static instance: SafetyMonitoringService;

  private constructor() {}

  public static getInstance(): SafetyMonitoringService {
    if (!SafetyMonitoringService.instance) {
      SafetyMonitoringService.instance = new SafetyMonitoringService();
    }
    return SafetyMonitoringService.instance;
  }

  /**
   * Main evaluation runner called on each GPS tick or periodic check
   */
  public evaluateJourney(
    journey: SafeJourney,
    currentLoc: Location,
    batteryLevel: number
  ): MonitoringEvaluationResult {
    const thresholds = journey.thresholds;
    const now = Date.now();

    // 1. Calculate remaining distance to destination
    const remainingDistanceKm = locationService.calculateDistanceKm(
      currentLoc,
      journey.destinationLocation
    );

    // 2. Check Arrival (Within 80 meters)
    if (remainingDistanceKm <= 0.08) {
      return {
        safetyStatus: 'SAFE',
        shouldPromptUser: false,
        remainingDistanceKm,
      };
    }

    // If an escalation is already active, maintain it
    if (journey.status === 'EMERGENCY_TRIGGERED' || journey.safetyStatus === 'ESCALATED') {
      return {
        safetyStatus: 'ESCALATED',
        shouldPromptUser: false,
        remainingDistanceKm,
      };
    }

    // If the user is already being prompted for a safety check, check if timeout expired
    if (journey.isPromptingSafetyCheck && journey.safetyPromptTimeoutAt) {
      const timeoutTime = new Date(journey.safetyPromptTimeoutAt).getTime();
      if (now > timeoutTime) {
        // User did not respond within timeout: escalate!
        const escalationAlert: JourneySafetyAlert = {
          id: `alert_escalate_${now}`,
          type: 'MISSED_CHECKIN',
          title: 'Emergency Escalation Triggered',
          message: 'No response received to safety check prompt within configured grace period.',
          timestamp: new Date().toISOString(),
          resolved: false,
        };
        return {
          safetyStatus: 'ESCALATED',
          shouldPromptUser: false,
          newAlert: escalationAlert,
          remainingDistanceKm,
        };
      }
      return {
        safetyStatus: journey.safetyStatus,
        shouldPromptUser: true,
        promptReason: journey.safetyPromptReason,
        remainingDistanceKm,
      };
    }

    // 3. Check Route Deviation
    const deviation = this.calculateCorridorDeviationMeters(
      journey.startLocation,
      journey.destinationLocation,
      currentLoc
    );

    if (deviation > thresholds.maxDeviationMeters) {
      const alert: JourneySafetyAlert = {
        id: `alert_dev_${now}`,
        type: 'DEVIATION',
        title: 'Route Deviation Advisory',
        message: `You are approximately ${Math.round(deviation)}m away from the direct corridor.`,
        timestamp: new Date().toISOString(),
        resolved: false,
      };
      return {
        safetyStatus: 'ADVISORY_DEVIATION',
        shouldPromptUser: true,
        promptReason: `Route detour detected (${Math.round(deviation)}m from expected corridor). Are you safe?`,
        newAlert: alert,
        remainingDistanceKm,
      };
    }

    // 4. Check Unexpected Long Stop
    if (journey.lastMovementLocation && journey.lastMovementTimestamp) {
      const distanceSinceLastMovement = locationService.calculateDistanceKm(
        journey.lastMovementLocation,
        currentLoc
      ) * 1000; // in meters

      const stopDurationMinutes =
        (now - new Date(journey.lastMovementTimestamp).getTime()) / 60000;

      // If user has stayed in the same spot (< 50m) longer than threshold
      if (
        distanceSinceLastMovement < 50 &&
        stopDurationMinutes > thresholds.maxStopDurationMinutes
      ) {
        const alert: JourneySafetyAlert = {
          id: `alert_stop_${now}`,
          type: 'UNEXPECTED_STOP',
          title: 'Unexpected Stop Advisory',
          message: `Stationary position detected for ${Math.round(stopDurationMinutes)} minutes.`,
          timestamp: new Date().toISOString(),
          resolved: false,
        };
        return {
          safetyStatus: 'ADVISORY_STOP',
          shouldPromptUser: true,
          promptReason: `Stationary for ${Math.round(stopDurationMinutes)} minutes. Are you safe?`,
          newAlert: alert,
          remainingDistanceKm,
        };
      }
    }

    // 5. Check Arrival Delay (Time > Expected arrival + grace minutes)
    const expectedTime = new Date(journey.expectedArrivalTime).getTime();
    const graceMs = thresholds.arrivalGraceMinutes * 60000;

    if (now > expectedTime + graceMs) {
      const delayMinutes = Math.round((now - expectedTime) / 60000);
      const alert: JourneySafetyAlert = {
        id: `alert_delay_${now}`,
        type: 'ARRIVAL_DELAY',
        title: 'Arrival Delay Advisory',
        message: `Trip is ${delayMinutes} minutes beyond expected arrival schedule.`,
        timestamp: new Date().toISOString(),
        resolved: false,
      };
      return {
        safetyStatus: 'ADVISORY_DELAY',
        shouldPromptUser: true,
        promptReason: `Trip is delayed by ${delayMinutes} mins. Are you safe?`,
        newAlert: alert,
        remainingDistanceKm,
      };
    }

    // 6. Check Periodic Missed Safety Check-in
    const nextCheckInTime = new Date(journey.nextCheckInDueAt).getTime();
    if (now > nextCheckInTime) {
      const alert: JourneySafetyAlert = {
        id: `alert_checkin_${now}`,
        type: 'MISSED_CHECKIN',
        title: 'Safety Check-in Due',
        message: 'Routine periodic safety confirmation is due.',
        timestamp: new Date().toISOString(),
        resolved: false,
      };
      return {
        safetyStatus: 'CHECK_IN_DUE',
        shouldPromptUser: true,
        promptReason: 'Routine safety check-in is due. Please confirm your status.',
        newAlert: alert,
        remainingDistanceKm,
      };
    }

    // 7. Check Low Battery
    if (batteryLevel <= thresholds.lowBatteryAlertPercent) {
      const hasRecentBatteryAlert = journey.alerts.some(
        (a) => a.type === 'LOW_BATTERY' && now - new Date(a.timestamp).getTime() < 300000
      );
      if (!hasRecentBatteryAlert) {
        const alert: JourneySafetyAlert = {
          id: `alert_bat_${now}`,
          type: 'LOW_BATTERY',
          title: `Low Battery Advisory (${batteryLevel}%)`,
          message: 'Battery level is low. Power-preserving GPS active.',
          timestamp: new Date().toISOString(),
          resolved: false,
        };
        return {
          safetyStatus: 'SAFE',
          shouldPromptUser: false,
          newAlert: alert,
          remainingDistanceKm,
        };
      }
    }

    return {
      safetyStatus: 'SAFE',
      shouldPromptUser: false,
      remainingDistanceKm,
    };
  }

  /**
   * Approximate cross-track distance (in meters) from a point to a corridor line
   */
  public calculateCorridorDeviationMeters(
    start: Location,
    end: Location,
    current: Location
  ): number {
    const lat1 = (start.lat * Math.PI) / 180;
    const lng1 = (start.lng * Math.PI) / 180;
    const lat2 = (end.lat * Math.PI) / 180;
    const lng2 = (end.lng * Math.PI) / 180;
    const lat3 = (current.lat * Math.PI) / 180;
    const lng3 = (current.lng * Math.PI) / 180;

    const R = 6371000; // Earth radius in meters

    // Distance from start to current
    const d13 = locationService.calculateDistanceKm(start, current) * 1000;
    if (d13 === 0) return 0;

    // Bearing start -> end
    const y12 = Math.sin(lng2 - lng1) * Math.cos(lat2);
    const x12 =
      Math.cos(lat1) * Math.sin(lat2) -
      Math.sin(lat1) * Math.cos(lat2) * Math.cos(lng2 - lng1);
    const brng12 = Math.atan2(y12, x12);

    // Bearing start -> current
    const y13 = Math.sin(lng3 - lng1) * Math.cos(lat3);
    const x13 =
      Math.cos(lat1) * Math.sin(lat3) -
      Math.sin(lat1) * Math.cos(lat3) * Math.cos(lng3 - lng1);
    const brng13 = Math.atan2(y13, x13);

    // Cross-track distance formula
    const dxt = Math.asin(Math.sin(d13 / R) * Math.sin(brng13 - brng12)) * R;

    return Math.abs(dxt);
  }
}

export const safetyMonitoringService = SafetyMonitoringService.getInstance();

