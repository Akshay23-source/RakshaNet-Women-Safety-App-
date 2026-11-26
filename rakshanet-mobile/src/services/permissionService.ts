import * as Location from 'expo-location';
import { Camera } from 'expo-camera';
import { getRecordingPermissionsAsync, requestRecordingPermissionsAsync } from 'expo-audio';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

export interface PermissionStatusSummary {
  location: boolean;
  backgroundLocation: boolean;
  camera: boolean;
  microphone: boolean;
  notifications: boolean;
}

export class PermissionService {
  private static instance: PermissionService;

  private constructor() {}

  public static getInstance(): PermissionService {
    if (!PermissionService.instance) {
      PermissionService.instance = new PermissionService();
    }
    return PermissionService.instance;
  }

  /**
   * Check all permissions without prompting
   */
  public async checkAllPermissions(): Promise<PermissionStatusSummary> {
    const summary: PermissionStatusSummary = {
      location: false,
      backgroundLocation: false,
      camera: false,
      microphone: false,
      notifications: false,
    };

    try {
      const locStatus = await Location.getForegroundPermissionsAsync();
      summary.location = locStatus.granted;

      if (locStatus.granted && Platform.OS !== 'web') {
        const bgStatus = await Location.getBackgroundPermissionsAsync();
        summary.backgroundLocation = bgStatus.granted;
      }

      const camStatus = await Camera.getCameraPermissionsAsync();
      summary.camera = camStatus.granted;

      const micStatus = await getRecordingPermissionsAsync();
      summary.microphone = micStatus.granted;

      const notifStatus = await Notifications.getPermissionsAsync();
      summary.notifications = notifStatus.granted;
    } catch (error) {
      console.warn('[PermissionService] Error checking permissions:', error);
    }

    return summary;
  }

  /**
   * Request Location Permissions (Foreground + Background)
   */
  public async requestLocationPermissions(): Promise<{ foreground: boolean; background: boolean }> {
    try {
      const fg = await Location.requestForegroundPermissionsAsync();
      if (!fg.granted) {
        return { foreground: false, background: false };
      }

      let bgGranted = false;
      if (Platform.OS !== 'web') {
        try {
          const bg = await Location.requestBackgroundPermissionsAsync();
          bgGranted = bg.granted;
        } catch {
          bgGranted = false;
        }
      }

      return { foreground: true, background: bgGranted };
    } catch (error) {
      console.error('[PermissionService] Location permission error:', error);
      return { foreground: false, background: false };
    }
  }

  /**
   * Request Camera Permission
   */
  public async requestCameraPermission(): Promise<boolean> {
    try {
      const res = await Camera.requestCameraPermissionsAsync();
      return res.granted;
    } catch (error) {
      console.error('[PermissionService] Camera permission error:', error);
      return false;
    }
  }

  /**
   * Request Microphone Permission
   */
  public async requestMicrophonePermission(): Promise<boolean> {
    try {
      const res = await requestRecordingPermissionsAsync();
      return res.granted;
    } catch (error) {
      console.error('[PermissionService] Microphone permission error:', error);
      return false;
    }
  }

  /**
   * Request Notification Permission
   */
  public async requestNotificationPermission(): Promise<boolean> {
    try {
      const res = await Notifications.requestPermissionsAsync();
      return res.granted;
    } catch (error) {
      console.error('[PermissionService] Notification permission error:', error);
      return false;
    }
  }

  /**
   * Request full onboarding safety bundle
   */
  public async requestFullSafetyBundle(): Promise<PermissionStatusSummary> {
    const loc = await this.requestLocationPermissions();
    const cam = await this.requestCameraPermission();
    const mic = await this.requestMicrophonePermission();
    const notif = await this.requestNotificationPermission();

    return {
      location: loc.foreground,
      backgroundLocation: loc.background,
      camera: cam,
      microphone: mic,
      notifications: notif,
    };
  }
}

export const permissionService = PermissionService.getInstance();

