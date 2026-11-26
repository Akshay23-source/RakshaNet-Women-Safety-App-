/**
 * fakeCallService.ts
 *
 * Manages the FAKE CALL feature lifecycle:
 *   - Preset caller profiles (Mom, Dad, Friend, Emergency Contact)
 *   - Custom caller configuration
 *   - Countdown timer before call activates
 *   - Call session state
 *   - Subscriber pattern for UI reactivity
 *
 * IMPORTANT:
 *   - This service does NOT make real phone calls.
 *   - All calls are simulated within the app UI only.
 *   - Every call session is clearly marked as SIMULATED.
 *   - Audio playback uses expo-audio and local assets only.
 *   - This feature must never interfere with real emergency calling.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppConfig } from '../config';
import type { FakeCallConfig, FakeCallSession, FakeCallPreset } from '../types';

// ─── Built-in Presets ─────────────────────────────────────────────────────────

export const FAKE_CALL_PRESETS: FakeCallPreset[] = [
  {
    id: 'preset_mom',
    label: 'Mom',
    callerName: 'Mom',
    callerInitials: 'M',
    avatarColor: '#E11D48',
    phoneDisplay: '+91 98765 XXXXX',
    audioScenario: 'concerned_parent',
    audioLabel: 'Concerned parent asking where you are',
  },
  {
    id: 'preset_dad',
    label: 'Dad',
    callerName: 'Dad',
    callerInitials: 'D',
    avatarColor: '#1D4ED8',
    phoneDisplay: '+91 98765 XXXXX',
    audioScenario: 'concerned_parent',
    audioLabel: 'Parent checking in on you',
  },
  {
    id: 'preset_friend',
    label: 'Friend',
    callerName: 'Preethi',
    callerInitials: 'P',
    avatarColor: '#7C3AED',
    phoneDisplay: '+91 87654 XXXXX',
    audioScenario: 'friend_casual',
    audioLabel: 'Friend asking if you need pickup',
  },
  {
    id: 'preset_emergency_contact',
    label: 'Emergency Contact',
    callerName: 'Anjali (Guardian)',
    callerInitials: 'A',
    avatarColor: '#059669',
    phoneDisplay: '+91 76543 XXXXX',
    audioScenario: 'guardian_urgent',
    audioLabel: 'Guardian urgently asking for your location',
  },
];

export const DEFAULT_FAKE_CALL_CONFIG: FakeCallConfig = {
  callerName: 'Mom',
  callerInitials: 'M',
  avatarColor: '#E11D48',
  phoneDisplay: '+91 98765 XXXXX',
  delaySeconds: 5,
  audioScenario: null,
  repeatRinging: true,
};

// ─── Subscriber Type ──────────────────────────────────────────────────────────

type FakeCallSubscriber = (session: FakeCallSession | null) => void;

// ─── Service ──────────────────────────────────────────────────────────────────

class FakeCallService {
  private _session: FakeCallSession | null = null;
  private _subscribers: Set<FakeCallSubscriber> = new Set();
  private _countdownTimer: ReturnType<typeof setInterval> | null = null;
  private _callTimer: ReturnType<typeof setTimeout> | null = null;

  // ── Subscriber ──────────────────────────────────────────────────────────

  subscribe(fn: FakeCallSubscriber): () => void {
    this._subscribers.add(fn);
    fn(this._session);
    return () => this._subscribers.delete(fn);
  }

  private _notify(): void {
    this._subscribers.forEach((fn) => fn(this._session));
  }

  // ── Accessors ────────────────────────────────────────────────────────────

  getSession(): FakeCallSession | null {
    return this._session;
  }

  // ── Persistence ─────────────────────────────────────────────────────────

  async loadSavedConfig(): Promise<FakeCallConfig> {
    try {
      const raw = await AsyncStorage.getItem(AppConfig.storageKeys.fakeCallConfig);
      return raw ? { ...DEFAULT_FAKE_CALL_CONFIG, ...JSON.parse(raw) } : DEFAULT_FAKE_CALL_CONFIG;
    } catch {
      return DEFAULT_FAKE_CALL_CONFIG;
    }
  }

  async saveConfig(config: Partial<FakeCallConfig>): Promise<void> {
    try {
      const existing = await this.loadSavedConfig();
      const updated = { ...existing, ...config };
      await AsyncStorage.setItem(
        AppConfig.storageKeys.fakeCallConfig,
        JSON.stringify(updated)
      );
    } catch {
      // Non-fatal
    }
  }

  // ── Lifecycle ────────────────────────────────────────────────────────────

  /**
   * Schedule a fake call.
   * @param config  Caller configuration to use.
   * @param onRinging  Called when the "ringing" phase begins (UI should show incoming call).
   */
  schedule(
    config: FakeCallConfig,
    onRinging: () => void
  ): FakeCallSession {
    // Cancel any existing pending call
    this._clearTimers();

    const session: FakeCallSession = {
      id: `fc_${Date.now()}`,
      config,
      phase: 'COUNTDOWN',
      countdownRemaining: config.delaySeconds,
      startedAt: new Date().toISOString(),
      isSimulated: true,                  // Always true — never a real call
    };

    this._session = session;
    this._notify();

    if (config.delaySeconds <= 0) {
      // Immediate
      this._beginRinging(onRinging);
    } else {
      // Countdown tick every second
      this._countdownTimer = setInterval(() => {
        if (!this._session || this._session.phase !== 'COUNTDOWN') {
          this._clearTimers();
          return;
        }
        const remaining = (this._session.countdownRemaining ?? 1) - 1;
        if (remaining <= 0) {
          this._clearTimers();
          this._beginRinging(onRinging);
        } else {
          this._session = { ...this._session, countdownRemaining: remaining };
          this._notify();
        }
      }, 1000);
    }

    return session;
  }

  private _beginRinging(onRinging: () => void): void {
    if (!this._session) return;
    this._session = { ...this._session, phase: 'RINGING', countdownRemaining: 0 };
    this._notify();
    onRinging();
  }

  /** User "answers" the simulated call. */
  answer(): void {
    if (!this._session || this._session.phase !== 'RINGING') return;
    this._session = { ...this._session, phase: 'ACTIVE', answeredAt: new Date().toISOString() };
    this._notify();
  }

  /** User declines or ends the simulated call. */
  endCall(): void {
    this._clearTimers();
    if (!this._session) return;
    this._session = { ...this._session, phase: 'ENDED', endedAt: new Date().toISOString() };
    this._notify();
    // Auto-clear after a brief pause
    this._callTimer = setTimeout(() => {
      this._session = null;
      this._notify();
    }, 800);
  }

  /** Cancel a pending countdown — before the call starts ringing. */
  cancelCountdown(): void {
    this._clearTimers();
    this._session = null;
    this._notify();
  }

  private _clearTimers(): void {
    if (this._countdownTimer !== null) {
      clearInterval(this._countdownTimer);
      this._countdownTimer = null;
    }
    if (this._callTimer !== null) {
      clearTimeout(this._callTimer);
      this._callTimer = null;
    }
  }
}

export const fakeCallService = new FakeCallService();

