/**
 * RakshaNet Safe Check-In Service
 * ---
 * Manages scheduled safety check-ins with configurable escalation.
 * Completely independent of JourneyService and RideSafetyService.
 * Uses AsyncStorage for persistence and expo-notifications for scheduling.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import type {
  CheckIn,
  CheckInTemplate,
  CheckInHistoryItem,
  CheckInEscalationBehavior,
} from '../types';

// ─── Storage Keys ─────────────────────────────────────────────────────────────
const KEYS = {
  pendingCheckIns: '@rakshanet_pending_checkins',
  checkInHistory: '@rakshanet_checkin_history',
};

// ─── Default Templates ────────────────────────────────────────────────────────
export const DEFAULT_CHECKIN_TEMPLATES: CheckInTemplate[] = [
  { id: 'tpl_home',    label: 'Reached Home',    icon: '🏠', defaultMinutes: 30 },
  { id: 'tpl_hostel',  label: 'Reached Hostel',  icon: '🏢', defaultMinutes: 45 },
  { id: 'tpl_office',  label: 'Reached Office',  icon: '💼', defaultMinutes: 60 },
  { id: 'tpl_college', label: 'Reached College', icon: '🎓', defaultMinutes: 45 },
  { id: 'tpl_custom',  label: 'Custom Check-In', icon: '📍', defaultMinutes: 30 },
];

export type CheckInUpdateListener = (checkIns: CheckIn[]) => void;

export class CheckInService {
  private static instance: CheckInService;
  private pendingCheckIns: CheckIn[] = [];
  private listeners: Set<CheckInUpdateListener> = new Set();
  /** Maps checkInId → expo notification id for cancellation */
  private notifIdMap: Map<string, string[]> = new Map();

  private constructor() {
    this.setupAndroidChannel();
    this.restore();
  }

  public static getInstance(): CheckInService {
    if (!CheckInService.instance) {
      CheckInService.instance = new CheckInService();
    }
    return CheckInService.instance;
  }

  // ─── Android Notification Channel ─────────────────────────────────────────
  private async setupAndroidChannel(): Promise<void> {
    if (Platform.OS !== 'android') return;
    try {
      await Notifications.setNotificationChannelAsync('checkin_reminders', {
        name: 'Safe Check-In Reminders',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 400, 200, 400],
        lightColor: '#10B981',
        sound: 'default',
        enableLights: true,
        enableVibrate: true,
      });
    } catch (err) {
      console.warn('[CheckInService] Channel setup error:', err);
    }
  }

  // ─── Persistence ───────────────────────────────────────────────────────────
  private async restore(): Promise<void> {
    try {
      const raw = await AsyncStorage.getItem(KEYS.pendingCheckIns);
      if (raw) {
        this.pendingCheckIns = JSON.parse(raw);
        // Re-emit to any listeners that just subscribed
        this.notify();
      }
    } catch (err) {
      console.warn('[CheckInService] Restore error:', err);
    }
  }

  private async persist(): Promise<void> {
    try {
      await AsyncStorage.setItem(
        KEYS.pendingCheckIns,
        JSON.stringify(this.pendingCheckIns)
      );
    } catch (err) {
      console.warn('[CheckInService] Persist error:', err);
    }
  }

  // ─── Create Check-In ───────────────────────────────────────────────────────
  /**
   * Schedule a new safety check-in.
   * @param label       Human-readable name ("Reached Home")
   * @param scheduledAt ISO timestamp when the check-in fires
   * @param escalation  What to do if the user does not respond
   * @param contactIds  Which trusted contact IDs to alert on escalation
   * @param templateId  Optional template reference
   */
  public async scheduleCheckIn(params: {
    label: string;
    icon?: string;
    scheduledAt: string;         // ISO timestamp
    reminderBeforeSeconds?: number;  // default: 0 (no pre-reminder)
    escalation: CheckInEscalationBehavior;
    selectedContactIds: string[];
    templateId?: string;
  }): Promise<CheckIn> {
    const now = new Date();
    const scheduledDate = new Date(params.scheduledAt);
    const secondsUntil = Math.max(1, (scheduledDate.getTime() - now.getTime()) / 1000);

    if (secondsUntil < 10) {
      throw new Error('Check-in must be scheduled at least 10 seconds in the future.');
    }

    const checkIn: CheckIn = {
      id: `checkin_${Date.now()}`,
      label: params.label.trim(),
      icon: params.icon || '📍',
      scheduledAt: params.scheduledAt,
      createdAt: now.toISOString(),
      status: 'PENDING',
      escalation: params.escalation,
      selectedContactIds: params.selectedContactIds,
      templateId: params.templateId,
      notificationIds: [],
    };

    // Schedule primary "Are you safe?" notification
    const primaryNotifId = await this.scheduleNotification(
      checkIn.id,
      `🛡️ Safety Check-In: ${checkIn.label}`,
      'Are you safe? Tap to confirm your status.',
      Math.round(secondsUntil),
      'checkin_reminders'
    );
    checkIn.notificationIds.push(primaryNotifId);

    // Optional pre-reminder
    if (params.reminderBeforeSeconds && params.reminderBeforeSeconds > 0) {
      const preReminderDelay = Math.round(secondsUntil - params.reminderBeforeSeconds);
      if (preReminderDelay > 5) {
        const preId = await this.scheduleNotification(
          checkIn.id,
          `⏰ Upcoming Check-In: ${checkIn.label}`,
          `Your check-in is due in ${Math.round(params.reminderBeforeSeconds / 60)} minutes.`,
          preReminderDelay,
          'journey_reminders'
        );
        checkIn.notificationIds.push(preId);
      }
    }

    // Map for cancellation
    this.notifIdMap.set(checkIn.id, checkIn.notificationIds);

    this.pendingCheckIns.push(checkIn);
    await this.persist();
    this.notify();

    return checkIn;
  }

  // ─── Confirm Safe ──────────────────────────────────────────────────────────
  public async confirmSafe(checkInId: string): Promise<CheckIn | null> {
    const idx = this.pendingCheckIns.findIndex((c) => c.id === checkInId);
    if (idx === -1) return null;

    const checkIn = this.pendingCheckIns[idx];
    checkIn.status = 'CONFIRMED_SAFE';
    checkIn.respondedAt = new Date().toISOString();

    // Cancel any pending follow-up notifications
    await this.cancelCheckInNotifications(checkInId);

    // Move to history
    await this.archiveCheckIn(checkIn);
    this.pendingCheckIns.splice(idx, 1);

    await this.persist();
    this.notify();

    try { await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); } catch {}

    return checkIn;
  }

  // ─── Escalate / Need Help ─────────────────────────────────────────────────
  public async escalateCheckIn(checkInId: string, reason: string = 'USER_REQUESTED'): Promise<CheckIn | null> {
    const idx = this.pendingCheckIns.findIndex((c) => c.id === checkInId);
    if (idx === -1) return null;

    const checkIn = this.pendingCheckIns[idx];
    checkIn.status = 'ESCALATED';
    checkIn.respondedAt = new Date().toISOString();
    checkIn.escalationReason = reason;

    await this.cancelCheckInNotifications(checkInId);

    // Send immediate emergency notification
    await this.scheduleNotification(
      checkIn.id,
      '🚨 Check-In Escalation Alert',
      `Emergency escalated for "${checkIn.label}". RakshaNet is alerting your trusted contacts.`,
      0,
      'checkin_reminders'
    );

    // Move to history
    await this.archiveCheckIn(checkIn);
    this.pendingCheckIns.splice(idx, 1);

    await this.persist();
    this.notify();

    try { await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error); } catch {}

    return checkIn;
  }

  // ─── Missed / Timeout ─────────────────────────────────────────────────────
  /**
   * Called when the escalation timeout expires without user response.
   * Schedules a "missed" escalation notification and archives the check-in.
   */
  public async markMissed(checkInId: string): Promise<void> {
    const idx = this.pendingCheckIns.findIndex((c) => c.id === checkInId);
    if (idx === -1) return;

    const checkIn = this.pendingCheckIns[idx];
    checkIn.status = 'MISSED';
    checkIn.escalationReason = 'NO_RESPONSE_TIMEOUT';

    if (checkIn.escalation.triggerSOSOnTimeout) {
      await this.scheduleNotification(
        checkIn.id,
        '🚨 Missed Safety Check-In',
        `No response to "${checkIn.label}". Emergency contacts are being alerted per your configuration.`,
        0,
        'checkin_reminders'
      );
    }

    await this.archiveCheckIn(checkIn);
    this.pendingCheckIns.splice(idx, 1);

    await this.persist();
    this.notify();
  }

  // ─── Delete Pending Check-In ──────────────────────────────────────────────
  public async deleteCheckIn(checkInId: string): Promise<void> {
    await this.cancelCheckInNotifications(checkInId);
    this.pendingCheckIns = this.pendingCheckIns.filter((c) => c.id !== checkInId);
    await this.persist();
    this.notify();
  }

  // ─── Getters ───────────────────────────────────────────────────────────────
  public getPendingCheckIns(): CheckIn[] {
    return [...this.pendingCheckIns];
  }

  public async getCheckInHistory(): Promise<CheckInHistoryItem[]> {
    try {
      const raw = await AsyncStorage.getItem(KEYS.checkInHistory);
      if (raw) return JSON.parse(raw);
    } catch (err) {
      console.warn('[CheckInService] History load error:', err);
    }
    return [];
  }

  public async clearHistory(): Promise<void> {
    try {
      await AsyncStorage.removeItem(KEYS.checkInHistory);
    } catch {}
  }

  // ─── Subscribe ─────────────────────────────────────────────────────────────
  public subscribe(listener: CheckInUpdateListener): () => void {
    this.listeners.add(listener);
    listener(this.getPendingCheckIns());
    return () => this.listeners.delete(listener);
  }

  // ─── Internal Helpers ──────────────────────────────────────────────────────
  private notify(): void {
    const snapshot = this.getPendingCheckIns();
    this.listeners.forEach((l) => l(snapshot));
  }

  private async scheduleNotification(
    checkInId: string,
    title: string,
    body: string,
    delaySeconds: number,
    channelId: string
  ): Promise<string> {
    try {
      const id = await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          sound: 'default',
          priority: Notifications.AndroidNotificationPriority.MAX,
          data: { type: 'CHECKIN_PROMPT', checkInId },
          ...(Platform.OS === 'android' ? { channelId } : {}),
        },
        trigger:
          delaySeconds <= 1
            ? null
            : ({ seconds: delaySeconds } as Notifications.NotificationTriggerInput),
      });
      return id;
    } catch (err) {
      console.warn('[CheckInService] Schedule notification error:', err);
      return 'notif_error';
    }
  }

  private async cancelCheckInNotifications(checkInId: string): Promise<void> {
    const ids = this.notifIdMap.get(checkInId) || [];
    for (const id of ids) {
      try {
        await Notifications.cancelScheduledNotificationAsync(id);
      } catch {}
    }
    this.notifIdMap.delete(checkInId);
  }

  private async archiveCheckIn(checkIn: CheckIn): Promise<void> {
    try {
      const history = await this.getCheckInHistory();
      const item: CheckInHistoryItem = {
        id: checkIn.id,
        label: checkIn.label,
        icon: checkIn.icon,
        scheduledAt: checkIn.scheduledAt,
        respondedAt: checkIn.respondedAt,
        createdAt: checkIn.createdAt,
        status: checkIn.status as CheckInHistoryItem['status'],
        escalationReason: checkIn.escalationReason,
        selectedContactIds: checkIn.selectedContactIds,
      };
      const updated = [item, ...history].slice(0, 100); // Keep last 100
      await AsyncStorage.setItem(KEYS.checkInHistory, JSON.stringify(updated));
    } catch (err) {
      console.warn('[CheckInService] Archive error:', err);
    }
  }
}

export const checkInService = CheckInService.getInstance();

