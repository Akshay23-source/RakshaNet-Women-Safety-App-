/**
 * threatModeService.ts
 *
 * Manages the THREAT MODE lifecycle:
 *   - Activation / deactivation
 *   - Action logging (share location, silent SOS, loud SOS, etc.)
 *   - Nearby safe-place data (static curated list; real integration needs
 *     a Places API key — clearly labelled below)
 *   - Subscriber pattern so SafetyContext can react to state changes
 *
 * IMPORTANT DESIGN NOTES:
 *   - This service does NOT claim to detect stalkers or threats automatically.
 *   - Activation is entirely user-initiated.
 *   - No sensor data is interpreted as evidence of danger without user consent.
 *   - Location is only shared when the user explicitly enables it.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppConfig } from '../config';
import type {
  ThreatModeSession,
  ThreatModeAction,
  NearbyPlace,
  Location,
} from '../types';

// ─── Types ───────────────────────────────────────────────────────────────────

type ThreatModeSubscriber = (session: ThreatModeSession | null) => void;

// ─── Curated Safe Place Categories ───────────────────────────────────────────
//
// NOTE: Real nearby places require a live Places API (Google Maps, OSM Overpass,
// etc.) and an API key. The data below is a DEMONSTRATION placeholder only.
// Label every entry clearly so the user knows it is not live-verified.

export const NEARBY_PLACE_NOTICE =
  '⚠️ Showing demonstration data. Real-time nearby places require a Maps API integration (not yet connected).';

/** Returns a curated set of illustrative nearby safe places. */
export function getDemoNearbyPlaces(): NearbyPlace[] {
  return [
    {
      id: 'np_police_1',
      name: 'Nearest Police Station',
      type: 'POLICE_STATION',
      address: 'Open Maps to find nearest police station',
      distanceMeters: 0,
      phone: '100',
      isOpen: true,
      typeLabel: 'Police',
    },
    {
      id: 'np_hospital_1',
      name: 'Nearest Hospital / Clinic',
      type: 'HOSPITAL',
      address: 'Open Maps to find nearest hospital',
      distanceMeters: 0,
      phone: '108',
      isOpen: true,
      typeLabel: 'Hospital',
    },
    {
      id: 'np_metro_1',
      name: 'Nearest Metro / Bus Station',
      type: 'METRO_STATION',
      address: 'Open Maps to find nearest transit stop',
      distanceMeters: 0,
      isOpen: true,
      typeLabel: 'Transit',
    },
    {
      id: 'np_mall_1',
      name: 'Nearest Shopping Mall / Market',
      type: 'MALL',
      address: 'Open Maps to find nearest crowded place',
      distanceMeters: 0,
      isOpen: true,
      typeLabel: 'Public Space',
    },
  ];
}

// ─── Service Class ────────────────────────────────────────────────────────────

class ThreatModeService {
  private _session: ThreatModeSession | null = null;
  private _subscribers: Set<ThreatModeSubscriber> = new Set();

  // ── Subscriber pattern ──────────────────────────────────────────────────

  subscribe(fn: ThreatModeSubscriber): () => void {
    this._subscribers.add(fn);
    // Immediately call with current state so subscriber can initialise
    fn(this._session);
    return () => this._subscribers.delete(fn);
  }

  private _notify(): void {
    this._subscribers.forEach((fn) => fn(this._session));
  }

  // ── Persistence ─────────────────────────────────────────────────────────

  /** Call once on app startup to restore any active session from storage. */
  async bootstrap(): Promise<void> {
    try {
      const raw = await AsyncStorage.getItem(
        AppConfig.storageKeys.activeThreatMode
      );
      if (raw) {
        const parsed: ThreatModeSession = JSON.parse(raw);
        // Only restore ACTIVE / ESCALATED sessions — RESOLVED ones stay in history
        if (parsed.status === 'ACTIVE' || parsed.status === 'ESCALATED') {
          this._session = parsed;
          this._notify();
        }
      }
    } catch {
      // Silently ignore storage errors on startup
    }
  }

  private async _persist(): Promise<void> {
    try {
      if (this._session) {
        await AsyncStorage.setItem(
          AppConfig.storageKeys.activeThreatMode,
          JSON.stringify(this._session)
        );
      } else {
        await AsyncStorage.removeItem(AppConfig.storageKeys.activeThreatMode);
      }
    } catch {
      // Non-fatal
    }
  }

  private async _archiveToHistory(session: ThreatModeSession): Promise<void> {
    try {
      const raw = await AsyncStorage.getItem(
        AppConfig.storageKeys.threatModeHistory
      );
      const history: ThreatModeSession[] = raw ? JSON.parse(raw) : [];
      history.unshift(session);
      const trimmed = history.slice(0, AppConfig.threatMode.maxHistoryItems);
      await AsyncStorage.setItem(
        AppConfig.storageKeys.threatModeHistory,
        JSON.stringify(trimmed)
      );
    } catch {
      // Non-fatal
    }
  }

  // ── Accessors ────────────────────────────────────────────────────────────

  getActiveSession(): ThreatModeSession | null {
    return this._session;
  }

  async getHistory(): Promise<ThreatModeSession[]> {
    try {
      const raw = await AsyncStorage.getItem(
        AppConfig.storageKeys.threatModeHistory
      );
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  // ── Lifecycle ────────────────────────────────────────────────────────────

  /**
   * Activate Threat Mode.
   * Called when user manually presses "I Feel Unsafe / Activate Threat Mode".
   * Does NOT automatically notify contacts — user must explicitly choose actions.
   */
  async activate(params: {
    userId: string;
    location?: Location;
  }): Promise<ThreatModeSession> {
    if (this._session && this._session.status === 'ACTIVE') {
      return this._session;
    }

    const session: ThreatModeSession = {
      id: `threat_${Date.now()}`,
      userId: params.userId,
      activatedAt: new Date().toISOString(),
      status: 'ACTIVE',
      activationLocation: params.location,
      currentLocation: params.location,
      isLocationShared: false,
      isEvidenceRecording: false,
      actionsLog: [],
      notifiedContactIds: [],
      silentSOSTriggered: false,
      loudSOSTriggered: false,
    };

    this._session = session;
    await this._persist();
    this._notify();
    return session;
  }

  /**
   * Log a user-initiated action during Threat Mode.
   * Returns the updated session, or null if no session is active.
   */
  async logAction(
    type: ThreatModeAction['type'],
    note?: string
  ): Promise<ThreatModeSession | null> {
    if (!this._session) return null;

    const action: ThreatModeAction = {
      id: `ta_${Date.now()}`,
      type,
      timestamp: new Date().toISOString(),
      note,
    };

    this._session = {
      ...this._session,
      actionsLog: [...this._session.actionsLog, action],
    };

    await this._persist();
    this._notify();
    return this._session;
  }

  /**
   * Mark location as being shared with trusted contacts.
   * The actual SMS/notification sending is delegated to contactsService / sosService.
   */
  async enableLocationSharing(
    contactIds: string[]
  ): Promise<ThreatModeSession | null> {
    if (!this._session) return null;

    this._session = {
      ...this._session,
      isLocationShared: true,
      notifiedContactIds: [
        ...new Set([...this._session.notifiedContactIds, ...contactIds]),
      ],
    };

    await this.logAction('SHARE_LOCATION', `Shared with ${contactIds.length} contact(s)`);
    return this._session;
  }

  /** Mark evidence recording as started (coordinates with evidenceService). */
  async startEvidenceRecording(): Promise<ThreatModeSession | null> {
    if (!this._session) return null;

    this._session = { ...this._session, isEvidenceRecording: true };
    await this.logAction('RECORD_EVIDENCE', 'Started evidence recording');
    return this._session;
  }

  /** Mark evidence recording stopped. */
  async stopEvidenceRecording(): Promise<ThreatModeSession | null> {
    if (!this._session) return null;

    this._session = { ...this._session, isEvidenceRecording: false };
    await this._persist();
    this._notify();
    return this._session;
  }

  /**
   * Silent SOS: logs the action and marks the session as ESCALATED.
   * The actual SOS alert (contacts, etc.) is triggered by SafetyContext
   * using sosService — this service only tracks the state transition.
   */
  async triggerSilentSOS(): Promise<ThreatModeSession | null> {
    if (!this._session) return null;

    this._session = {
      ...this._session,
      status: 'ESCALATED',
      silentSOSTriggered: true,
    };

    await this.logAction('SILENT_SOS', 'Silent SOS triggered by user');
    return this._session;
  }

  /**
   * Loud SOS: logs the action.
   * The actual siren is handled by sosService.startSiren() in SafetyContext.
   */
  async triggerLoudSOS(): Promise<ThreatModeSession | null> {
    if (!this._session) return null;

    this._session = {
      ...this._session,
      loudSOSTriggered: true,
    };

    await this.logAction('LOUD_SOS', 'Loud siren activated by user');
    return this._session;
  }

  /** Update current location inside the active session. */
  async updateLocation(location: Location): Promise<void> {
    if (!this._session) return;
    this._session = { ...this._session, currentLocation: location };
    await this._persist();
    this._notify();
  }

  /**
   * Resolve Threat Mode — user confirms they are safe.
   * Archives the session to history and clears active state.
   */
  async resolve(): Promise<void> {
    if (!this._session) return;

    const resolved: ThreatModeSession = {
      ...this._session,
      status: 'RESOLVED',
      resolvedAt: new Date().toISOString(),
      isEvidenceRecording: false,
    };

    await this._archiveToHistory(resolved);
    this._session = null;
    await this._persist();
    this._notify();
  }

  /** Cancel and discard the session without archiving (e.g., accidental trigger). */
  async cancel(): Promise<void> {
    if (!this._session) return;
    this._session = null;
    await this._persist();
    this._notify();
  }
}

export const threatModeService = new ThreatModeService();

