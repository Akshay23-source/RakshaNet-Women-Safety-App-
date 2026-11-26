import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// Configure immediate display behavior for high urgency
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
    priority: Notifications.AndroidNotificationPriority.MAX,
  }),
});

export class NotificationService {
  private static instance: NotificationService;

  private constructor() {
    this.setupChannels();
  }

  public static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  private async setupChannels(): Promise<void> {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('emergency_alerts', {
        name: 'Emergency SOS Alerts',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 500, 250, 500, 250, 500],
        lightColor: '#EF4444',
        sound: 'default',
        enableLights: true,
        enableVibrate: true,
      });

      await Notifications.setNotificationChannelAsync('journey_reminders', {
        name: 'Safe Journey Check-ins',
        importance: Notifications.AndroidImportance.HIGH,
        sound: 'default',
        enableVibrate: true,
      });
    }
  }

  /**
   * Send immediate emergency notification
   */
  public async sendEmergencyAlert(title: string, body: string): Promise<string> {
    return await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: 'default',
        priority: Notifications.AndroidNotificationPriority.MAX,
        data: { type: 'EMERGENCY_ALERT' },
      },
      trigger: null, // send immediately
    });
  }

  /**
   * Schedule a journey check-in reminder
   */
  public async scheduleJourneyReminder(title: string, body: string, delaySeconds: number): Promise<string> {
    return await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: 'default',
        priority: Notifications.AndroidNotificationPriority.HIGH,
        data: { type: 'JOURNEY_REMINDER' },
      },
      trigger: {
        seconds: Math.max(1, delaySeconds),
      } as Notifications.NotificationTriggerInput,
    });
  }

  /**
   * Cancel specific scheduled notification
   */
  public async cancelNotification(id: string): Promise<void> {
    try {
      await Notifications.cancelScheduledNotificationAsync(id);
    } catch (err) {
      console.warn('[NotificationService] Cancel error:', err);
    }
  }

  /**
   * Cancel all pending notifications
   */
  public async cancelAll(): Promise<void> {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
    } catch (err) {
      console.warn('[NotificationService] Cancel all error:', err);
    }
  }
}

export const notificationService = NotificationService.getInstance();

