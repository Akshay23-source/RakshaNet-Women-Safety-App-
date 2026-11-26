/**
 * BatterySafetyService — Low Battery Safety Mode
 *
 * Monitors battery levels against configurable thresholds and coordinates
 * protective actions during active safety sessions (journeys, rides, SOS).
 *
 * Design principles:
 * - Never fake battery readings. All levels come directly from expo-battery.
 * - If the native platform does not expose battery info, we degrade gracefully
 *   and clearly communicate this to the user.
 * - Every significant automated action notifies the user BEFORE taking effect.
 * - Emergency functionality (SOS, location) is always preserved.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Battery from 'expo-battery';
import { AppConfig } from '../config';
import type { LocationCoordinates } from '../types';

// ─── Types ────────────────────────────────────────────────────────────────────

export type BatteryWarningLevel = 'MODERATE' | 'LOW' | 'CRITICAL';

export interface BatteryThresholds {
  moderate: number;   // e.g. 20% — first advisory
  low: number;        // e.g. 10% — activate savings mode
  critical: number;   // e.g. 5%  — maximum savings
}

export const DEFAULT_BATTERY_THRESHOLDS: BatteryThresholds = {
  moderate: 20,
  low: 10,
  critical: 5,
};

export interface BatterySafetyState {
  /** Current battery level 0-100 (or null if unreadable) */
  level: number | null;
  isCharging: boolean;
  isNativeBatteryAvailable: boolean;
  warningLevel: BatteryWarningLevel | null;    // null = OK
  isSavingsModeActive: boolean;
  lastKnownLocation: LocationCoordinates | null;
  lastSavedAt: string | null;
  thresholds: BatteryThresholds;
  /** Whether we have already shown the warning at this level */
  acknowledgedLevels: Set<BatteryWarningLevel>;
}

export interface BatterySafetyEvent {
  type:
    | 'WARNING_MODERATE'
    | 'WARNING_LOW'
    | 'WARNING_CRITICAL'
    | 'SAVINGS_MODE_ACTIVATED'
    | 'SAVINGS_MODE_DEACTIVATED'
    | 'LOCATION_SAVED'
    | 'CHARGING_RESUMED'
    | 'PLATFORM_UNAVAILABLE';
  level: number | null;
  timestamp: string;
  message: string;
}

export type BatterySafetyListener = (
  state: BatterySafetyState,
  event: BatterySafetyEvent | null
) => void;

// ─── Storage key ──────────────────────────────────────────────────────────────

const STORAGE_KEY = '@rakshanet_battery_safety_state';
const THRESHOLDS_KEY = '@rakshanet_battery_thresholds';

// ─── Service ──────────────────────────────────────────────────────────────────

export class BatterySafetyService {
  private static instance: BatterySafetyService;

  private state: BatterySafetyState = {
    level: null,
    isCharging: false,
    isNativeBatteryAvailable: false,
    warningLevel: null,
    isSavingsModeActive: false,
    lastKnownLocation: null,
    lastSavedAt: null,
    thresholds: { ...DEFAULT_BATTERY_THRESHOLDS },
    acknowledgedLevels: new Set(),
  };

  private listeners: Set<BatterySafetyListener> = new Set();
  private levelSub: Battery.Subscription | null = null;
  private stateSub: Battery.Subscription | null = null;

  /** Whether any active safety session is running (set externally by context) */
  private isSessionActive = false;

  private constructor() {}

  public static getInstance(): BatterySafetyService {
    if (!BatterySafetyService.instance) {
      BatterySafetyService.instance = new BatterySafetyService();
    }
    return BatterySafetyService.instance;
  }

  // ─── Initialization ────────────────────────────────────────────────────────

  public async initialize(): Promise<void> {
    // Load persisted thresholds
    try {
      const stored = await AsyncStorage.getItem(THRESHOLDS_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as BatteryThresholds;
        this.state.thresholds = { ...DEFAULT_BATTERY_THRESHOLDS, ...parsed };
      }
    } catch {
      // Use defaults
    }

    // Try to read native battery
    try {
      const level = await Battery.getBatteryLevelAsync();
      const batteryState = await Battery.getBatteryStateAsync();

      if (level < 0) {
        // Platform returned -1 — battery info unavailable (e.g. web/desktop)
        this.handleNativeBatteryUnavailable();
        return;
      }

      this.state.isNativeBatteryAvailable = true;
      this.state.level = Math.round(level * 100);
      this.state.isCharging =
        batteryState === Battery.BatteryState.CHARGING ||
        batteryState === Battery.BatteryState.FULL;

      this.evaluateThresholds();

      // Subscribe to live changes
      this.levelSub = Battery.addBatteryLevelListener(({ batteryLevel }) => {
        const pct = Math.round(batteryLevel * 100);
        const wasCharging = this.state.isCharging;
        this.state.level = pct;
        this.evaluateThresholds();

        // If we're now above all thresholds and was in savings mode, deactivate
        if (
          this.state.isSavingsModeActive &&
          !this.shouldActivateSavingsMode()
        ) {
          this.deactivateSavingsMode();
        }

        // If charging resumed and was in savings mode
        if (this.state.isCharging && !wasCharging && this.state.isSavingsModeActive) {
          this.deactivateSavingsMode();
          this.emit({
            type: 'CHARGING_RESUMED',
            level: this.state.level,
            timestamp: new Date().toISOString(),
            message: 'Charging detected. Battery Safety Mode deactivated.',
          });
        }
      });

      this.stateSub = Battery.addBatteryStateListener(({ batteryState: bs }) => {
        const prevCharging = this.state.isCharging;
        this.state.isCharging =
          bs === Battery.BatteryState.CHARGING || bs === Battery.BatteryState.FULL;

        if (this.state.isCharging && !prevCharging) {
          // Charging began — reset acknowledged levels so warnings re-arm
          this.state.acknowledgedLevels = new Set();
          if (this.state.isSavingsModeActive) {
            this.deactivateSavingsMode();
            this.emit({
              type: 'CHARGING_RESUMED',
              level: this.state.level,
              timestamp: new Date().toISOString(),
              message: 'Charging detected. Battery Safety Mode deactivated.',
            });
          }
        }
        this.notifyListeners(null);
      });
    } catch (err) {
      console.warn('[BatterySafetyService] Native battery init failed:', err);
      this.handleNativeBatteryUnavailable();
    }
  }

  private handleNativeBatteryUnavailable(): void {
    this.state.isNativeBatteryAvailable = false;
    this.state.level = null;
    const event: BatterySafetyEvent = {
      type: 'PLATFORM_UNAVAILABLE',
      level: null,
      timestamp: new Date().toISOString(),
      message:
        'Battery level information is not available on this platform. ' +
        'Emergency features remain fully active.',
    };
    this.notifyListeners(event);
  }

  // ─── Threshold Evaluation ─────────────────────────────────────────────────

  private evaluateThresholds(): void {
    if (this.state.level === null || this.state.isCharging) {
      this.notifyListeners(null);
      return;
    }

    const { thresholds, level, acknowledgedLevels } = this.state;
    let newWarningLevel: BatteryWarningLevel | null = null;
    let eventType: BatterySafetyEvent['type'] | null = null;

    if (level <= thresholds.critical) {
      newWarningLevel = 'CRITICAL';
      eventType = 'WARNING_CRITICAL';
    } else if (level <= thresholds.low) {
      newWarningLevel = 'LOW';
      eventType = 'WARNING_LOW';
    } else if (level <= thresholds.moderate) {
      newWarningLevel = 'MODERATE';
      eventType = 'WARNING_MODERATE';
    }

    const prevWarningLevel = this.state.warningLevel;
    this.state.warningLevel = newWarningLevel;

    // Only emit a new warning event if we've crossed a new threshold
    // and haven't already acknowledged it at this severity
    if (
      newWarningLevel &&
      eventType &&
      !acknowledgedLevels.has(newWarningLevel) &&
      (prevWarningLevel !== newWarningLevel) &&
      this.isSessionActive
    ) {
      const event: BatterySafetyEvent = {
        type: eventType,
        level,
        timestamp: new Date().toISOString(),
        message: this.getWarningMessage(newWarningLevel, level),
      };
      this.notifyListeners(event);
    } else {
      this.notifyListeners(null);
    }
  }

  private getWarningMessage(level: BatteryWarningLevel, pct: number): string {
    switch (level) {
      case 'MODERATE':
        return `Battery at ${pct}%. Consider charging soon. Emergency features remain active.`;
      case 'LOW':
        return `Battery at ${pct}%. Low Battery Safety Mode recommended — preserves emergency functionality.`;
      case 'CRITICAL':
        return `Battery critically low at ${pct}%. Activating maximum battery saving. Emergency SOS is preserved.`;
    }
  }

  private shouldActivateSavingsMode(): boolean {
    if (this.state.level === null || this.state.isCharging) return false;
    return this.state.level <= this.state.thresholds.low;
  }

  // ─── Savings Mode ─────────────────────────────────────────────────────────

  /**
   * User explicitly activates Battery Safety Mode (or auto-activated at CRITICAL).
   * This does NOT stop emergency functionality — it only signals to consumers
   * to reduce non-essential background activity.
   */
  public activateSavingsMode(autoTriggered = false): void {
    if (this.state.isSavingsModeActive) return;
    this.state.isSavingsModeActive = true;

    const event: BatterySafetyEvent = {
      type: 'SAVINGS_MODE_ACTIVATED',
      level: this.state.level,
      timestamp: new Date().toISOString(),
      message: autoTriggered
        ? 'Battery Safety Mode auto-activated. Non-essential tracking reduced. Emergency SOS preserved.'
        : 'Battery Safety Mode activated. Emergency features remain fully functional.',
    };
    this.notifyListeners(event);
    this.persistState();
  }

  public deactivateSavingsMode(): void {
    if (!this.state.isSavingsModeActive) return;
    this.state.isSavingsModeActive = false;
    const event: BatterySafetyEvent = {
      type: 'SAVINGS_MODE_DEACTIVATED',
      level: this.state.level,
      timestamp: new Date().toISOString(),
      message: 'Battery Safety Mode deactivated. Full tracking resumed.',
    };
    this.notifyListeners(event);
    this.persistState();
  }

  /**
   * Acknowledge (dismiss) the current warning so it won't re-trigger at the same level.
   * Warnings re-arm when the device is charged or when the level drops to the NEXT tier.
   */
  public acknowledgeWarning(level: BatteryWarningLevel): void {
    this.state.acknowledgedLevels.add(level);
    this.notifyListeners(null);
  }

  // ─── Location Preservation ────────────────────────────────────────────────

  /**
   * Save the latest known location to AsyncStorage so it's recoverable
   * even if the app is killed by the OS under low-memory conditions.
   */
  public async saveLastKnownLocation(coords: LocationCoordinates): Promise<void> {
    this.state.lastKnownLocation = coords;
    this.state.lastSavedAt = new Date().toISOString();

    const event: BatterySafetyEvent = {
      type: 'LOCATION_SAVED',
      level: this.state.level,
      timestamp: this.state.lastSavedAt,
      message: `Last location saved at ${new Date(this.state.lastSavedAt).toLocaleTimeString()}.`,
    };

    try {
      await AsyncStorage.setItem(
        '@rakshanet_last_known_location',
        JSON.stringify({ coords, savedAt: this.state.lastSavedAt })
      );
    } catch {
      // Best-effort persistence
    }

    this.notifyListeners(event);
  }

  public getLastKnownLocation(): LocationCoordinates | null {
    return this.state.lastKnownLocation;
  }

  // ─── Session Awareness ────────────────────────────────────────────────────

  /**
   * Called by SafetyContext when any safety session becomes active/inactive.
   * Warnings only fire when a session is active.
   */
  public setSessionActive(active: boolean): void {
    this.isSessionActive = active;
    if (!active) {
      // Reset acknowledged levels when session ends so next session starts fresh
      this.state.acknowledgedLevels = new Set();
      this.state.warningLevel = null;
    }
    this.notifyListeners(null);
  }

  // ─── Thresholds ───────────────────────────────────────────────────────────

  public async updateThresholds(thresholds: Partial<BatteryThresholds>): Promise<void> {
    this.state.thresholds = { ...this.state.thresholds, ...thresholds };
    // Reset acknowledged levels so new thresholds take effect immediately
    this.state.acknowledgedLevels = new Set();
    try {
      await AsyncStorage.setItem(THRESHOLDS_KEY, JSON.stringify(this.state.thresholds));
    } catch { /* ignore */ }
    this.evaluateThresholds();
  }

  public resetThresholds(): Promise<void> {
    return this.updateThresholds({ ...DEFAULT_BATTERY_THRESHOLDS });
  }

  // ─── Getters ──────────────────────────────────────────────────────────────

  public getState(): BatterySafetyState {
    return { ...this.state };
  }

  public getThresholds(): BatteryThresholds {
    return { ...this.state.thresholds };
  }

  /**
   * Returns the recommended GPS polling interval in milliseconds.
   * In savings mode, non-critical polling is reduced; emergency SOS is unaffected.
   */
  public getRecommendedTrackingIntervalMs(): number {
    if (!this.state.isSavingsModeActive) {
      return AppConfig.tracking.intervalMs; // normal: 20s
    }
    if (this.state.warningLevel === 'CRITICAL') {
      return 90_000; // critical savings: 90s
    }
    return 45_000; // low savings: 45s
  }

  // ─── Pub/Sub ──────────────────────────────────────────────────────────────

  public subscribe(listener: BatterySafetyListener): () => void {
    this.listeners.add(listener);
    listener({ ...this.state }, null);
    return () => this.listeners.delete(listener);
  }

  private emit(event: BatterySafetyEvent): void {
    this.notifyListeners(event);
  }

  private notifyListeners(event: BatterySafetyEvent | null): void {
    const snapshot = { ...this.state };
    this.listeners.forEach((l) => l(snapshot, event));
  }

  // ─── Persistence ──────────────────────────────────────────────────────────

  private async persistState(): Promise<void> {
    try {
      await AsyncStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          isSavingsModeActive: this.state.isSavingsModeActive,
          lastKnownLocation: this.state.lastKnownLocation,
          lastSavedAt: this.state.lastSavedAt,
        })
      );
    } catch { /* Best-effort */ }
  }

  // ─── Cleanup ──────────────────────────────────────────────────────────────

  public cleanup(): void {
    if (this.levelSub) this.levelSub.remove();
    if (this.stateSub) this.stateSub.remove();
  }
}

export const batterySafetyService = BatterySafetyService.getInstance();

