import { Accelerometer } from 'expo-sensors';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppConfig } from '../config';
import type { ShakeConfig, ShakeSensitivity, AlertMode } from '../types';

export type ShakeTriggerCallback = (config: ShakeConfig) => void;

export class SensorService {
  private static instance: SensorService;
  private subscription: { remove: () => void } | null = null;
  private shakeCount: number = 0;
  private lastShakeTime: number = 0;
  private callbacks: Set<ShakeTriggerCallback> = new Set();

  private config: ShakeConfig = {
    enabled: true,
    sensitivity: AppConfig.shake.defaultSensitivity,
    alertMode: 'LOUD',
    requiredShakes: AppConfig.shake.presets.MEDIUM.requiredShakes,
    windowMs: AppConfig.shake.presets.MEDIUM.windowMs,
  };

  private constructor() {
    this.restoreConfig();
  }

  public static getInstance(): SensorService {
    if (!SensorService.instance) {
      SensorService.instance = new SensorService();
    }
    return SensorService.instance;
  }

  private async restoreConfig(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(AppConfig.storageKeys.shakeConfig);
      if (stored) {
        const parsed = JSON.parse(stored);
        this.config = { ...this.config, ...parsed };
      }
    } catch (err) {
      console.warn('[SensorService] Failed to restore shake config:', err);
    }
  }

  public getConfig(): ShakeConfig {
    return { ...this.config };
  }

  public async updateConfig(updates: Partial<ShakeConfig>): Promise<ShakeConfig> {
    const newConfig = { ...this.config, ...updates };

    // If sensitivity changed, update preset thresholds
    if (updates.sensitivity && AppConfig.shake.presets[updates.sensitivity]) {
      const preset = AppConfig.shake.presets[updates.sensitivity];
      newConfig.requiredShakes = preset.requiredShakes;
      newConfig.windowMs = preset.windowMs;
    }

    this.config = newConfig;

    try {
      await AsyncStorage.setItem(AppConfig.storageKeys.shakeConfig, JSON.stringify(this.config));
    } catch (err) {
      console.warn('[SensorService] Failed to persist shake config:', err);
    }

    if (this.config.enabled && !this.subscription) {
      this.startShakeDetection();
    } else if (!this.config.enabled && this.subscription) {
      this.stopShakeDetection();
    }

    return this.config;
  }

  /**
   * Start listening for device shakes with configurable sensitivity
   */
  public startShakeDetection(): void {
    if (this.subscription) return;
    if (!this.config.enabled) return;

    Accelerometer.setUpdateInterval(100); // 10Hz sampling

    this.subscription = Accelerometer.addListener((data) => {
      const { x, y, z } = data;
      // Calculate total acceleration magnitude minus 1G Earth gravity
      const magnitude = Math.sqrt(x * x + y * y + z * z);
      const delta = Math.abs(magnitude - 1.0);

      const preset = AppConfig.shake.presets[this.config.sensitivity] || AppConfig.shake.presets.MEDIUM;

      if (delta > preset.threshold) {
        const now = Date.now();

        // Reset if window expired
        if (now - this.lastShakeTime > this.config.windowMs) {
          this.shakeCount = 0;
        }

        this.shakeCount += 1;
        this.lastShakeTime = now;

        // Mild haptic click for feedback
        try {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        } catch {}

        if (this.shakeCount >= this.config.requiredShakes) {
          console.log(`[SensorService] ${this.config.requiredShakes}x Shakes detected! Triggering SOS emergency.`);
          this.shakeCount = 0;
          this.triggerSOS();
        }
      }
    });
  }

  /**
   * Stop shake detection
   */
  public stopShakeDetection(): void {
    if (this.subscription) {
      this.subscription.remove();
      this.subscription = null;
    }
    this.shakeCount = 0;
  }

  public onShakeDetected(cb: ShakeTriggerCallback): () => void {
    this.callbacks.add(cb);
    return () => this.callbacks.delete(cb);
  }

  private triggerSOS(): void {
    try {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } catch {}

    this.callbacks.forEach((cb) => {
      try {
        cb(this.config);
      } catch (err) {
        console.error('[SensorService] Callback error:', err);
      }
    });
  }

  public isShakeDetectionActive(): boolean {
    return !!this.subscription && this.config.enabled;
  }
}

export const sensorService = SensorService.getInstance();
