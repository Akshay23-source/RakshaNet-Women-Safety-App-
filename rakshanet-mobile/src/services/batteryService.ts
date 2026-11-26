import * as Battery from 'expo-battery';
import type { BatteryStatus } from '../types';
import { AppConfig } from '../config';

export type BatteryListener = (status: BatteryStatus) => void;

export class BatteryService {
  private static instance: BatteryService;
  private currentStatus: BatteryStatus = {
    level: 85,
    isCharging: false,
    isLowBattery: false,
  };
  private listeners: Set<BatteryListener> = new Set();
  private levelSubscription: Battery.Subscription | null = null;
  private stateSubscription: Battery.Subscription | null = null;

  private constructor() {
    this.init();
  }

  public static getInstance(): BatteryService {
    if (!BatteryService.instance) {
      BatteryService.instance = new BatteryService();
    }
    return BatteryService.instance;
  }

  private async init(): Promise<void> {
    try {
      const level = await Battery.getBatteryLevelAsync();
      const state = await Battery.getBatteryStateAsync();

      const pct = level >= 0 ? Math.round(level * 100) : 85;
      const isCharging = state === Battery.BatteryState.CHARGING || state === Battery.BatteryState.FULL;

      this.currentStatus = {
        level: pct,
        isCharging,
        isLowBattery: pct <= AppConfig.battery.lowThresholdPercent,
      };

      this.levelSubscription = Battery.addBatteryLevelListener(({ batteryLevel }) => {
        const p = Math.round(batteryLevel * 100);
        this.currentStatus.level = p;
        this.currentStatus.isLowBattery = p <= AppConfig.battery.lowThresholdPercent;
        this.notifyListeners();
      });

      this.stateSubscription = Battery.addBatteryStateListener(({ batteryState }) => {
        this.currentStatus.isCharging =
          batteryState === Battery.BatteryState.CHARGING || batteryState === Battery.BatteryState.FULL;
        this.notifyListeners();
      });
    } catch (err) {
      console.warn('[BatteryService] Failed to initialize native battery listener, using defaults:', err);
    }
  }

  public getBatteryStatus(): BatteryStatus {
    return this.currentStatus;
  }

  public subscribe(listener: BatteryListener): () => void {
    this.listeners.add(listener);
    listener(this.currentStatus);
    return () => this.listeners.delete(listener);
  }

  private notifyListeners(): void {
    this.listeners.forEach((l) => l(this.currentStatus));
  }

  public cleanup(): void {
    if (this.levelSubscription) this.levelSubscription.remove();
    if (this.stateSubscription) this.stateSubscription.remove();
  }
}

export const batteryService = BatteryService.getInstance();

