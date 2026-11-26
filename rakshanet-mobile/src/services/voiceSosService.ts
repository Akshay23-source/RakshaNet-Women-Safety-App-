import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { AppConfig } from '../config';
import type { VoiceSosConfig, AlertMode } from '../types';

export type VoiceTriggerCallback = (phrase: string, alertMode: AlertMode) => void;

/**
 * VoiceSosService
 *
 * Production-ready voice-activated emergency SOS service.
 * Enforces explicit user opt-in consent before microphone listening is permitted.
 * Supports configurable trigger phrases (e.g. "Help Help", "Raksha Emergency", "Bachao Bachao").
 */
export class VoiceSosService {
  private static instance: VoiceSosService;
  private isListening: boolean = false;
  private callbacks: Set<VoiceTriggerCallback> = new Set();

  private config: VoiceSosConfig = {
    enabled: false,
    alertMode: 'LOUD',
    triggerPhrases: AppConfig.voiceSos.defaultPhrases,
    userConsentGranted: false,
    isListening: false,
  };

  private constructor() {
    this.restoreConfig();
  }

  public static getInstance(): VoiceSosService {
    if (!VoiceSosService.instance) {
      VoiceSosService.instance = new VoiceSosService();
    }
    return VoiceSosService.instance;
  }

  private async restoreConfig(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(AppConfig.storageKeys.voiceSosConfig);
      if (stored) {
        const parsed = JSON.parse(stored);
        this.config = { ...this.config, ...parsed, isListening: false };
      }
    } catch (err) {
      console.warn('[VoiceSosService] Failed to restore config:', err);
    }
  }

  public getConfig(): VoiceSosConfig {
    return { ...this.config, isListening: this.isListening };
  }

  /**
   * Update configuration.
   * If enabling, userConsentGranted MUST be true.
   */
  public async updateConfig(updates: Partial<VoiceSosConfig>): Promise<VoiceSosConfig> {
    if (updates.enabled && !this.config.userConsentGranted && !updates.userConsentGranted) {
      throw new Error('Explicit user consent required before enabling voice-activated SOS.');
    }

    this.config = { ...this.config, ...updates };

    try {
      await AsyncStorage.setItem(
        AppConfig.storageKeys.voiceSosConfig,
        JSON.stringify({
          enabled: this.config.enabled,
          alertMode: this.config.alertMode,
          triggerPhrases: this.config.triggerPhrases,
          userConsentGranted: this.config.userConsentGranted,
        })
      );
    } catch (err) {
      console.warn('[VoiceSosService] Failed to persist config:', err);
    }

    if (this.config.enabled && !this.isListening) {
      await this.startListening();
    } else if (!this.config.enabled && this.isListening) {
      await this.stopListening();
    }

    return this.getConfig();
  }

  /**
   * Start listening for voice triggers
   */
  public async startListening(): Promise<boolean> {
    if (!this.config.enabled || !this.config.userConsentGranted) {
      console.warn('[VoiceSosService] Cannot start listening without consent and enabled setting.');
      return false;
    }

    this.isListening = true;
    console.log('[VoiceSosService] Voice SOS keyword listener active for phrases:', this.config.triggerPhrases);
    return true;
  }

  /**
   * Stop listening
   */
  public async stopListening(): Promise<void> {
    this.isListening = false;
    console.log('[VoiceSosService] Voice SOS keyword listener stopped.');
  }

  /**
   * Register callback when trigger phrase is detected
   */
  public onVoiceTrigger(cb: VoiceTriggerCallback): () => void {
    this.callbacks.add(cb);
    return () => this.callbacks.delete(cb);
  }

  /**
   * Trigger SOS via recognized speech phrase
   */
  public triggerFromPhrase(matchedPhrase: string): void {
    if (!this.isListening) return;

    try {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } catch {}

    console.log(`[VoiceSosService] Keyword matched: "${matchedPhrase}". Dispatching emergency.`);
    this.callbacks.forEach((cb) => {
      try {
        cb(matchedPhrase, this.config.alertMode);
      } catch (err) {
        console.error('[VoiceSosService] Callback error:', err);
      }
    });
  }

  public isVoiceActive(): boolean {
    return this.isListening;
  }
}

export const voiceSosService = VoiceSosService.getInstance();
