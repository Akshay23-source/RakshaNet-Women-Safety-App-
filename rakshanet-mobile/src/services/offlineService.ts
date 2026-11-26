import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppConfig } from '../config';

export interface QueuedOfflineAction {
  id: string;
  type: 'SOS_TRIGGER' | 'EVIDENCE_SYNC' | 'COMPLAINT_SUBMISSION';
  payload: any;
  queuedAt: string;
}

export class OfflineService {
  private static instance: OfflineService;
  private queue: QueuedOfflineAction[] = [];

  private constructor() {
    this.loadQueue();
  }

  public static getInstance(): OfflineService {
    if (!OfflineService.instance) {
      OfflineService.instance = new OfflineService();
    }
    return OfflineService.instance;
  }

  private async loadQueue(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(AppConfig.storageKeys.offlineQueue);
      if (stored) {
        this.queue = JSON.parse(stored);
      }
    } catch (err) {
      console.warn('[OfflineService] Failed to load offline queue:', err);
    }
  }

  public async enqueue(type: QueuedOfflineAction['type'], payload: any): Promise<void> {
    const item: QueuedOfflineAction = {
      id: `queue_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      type,
      payload,
      queuedAt: new Date().toISOString(),
    };

    this.queue.push(item);
    await this.persist();
    console.log('[OfflineService] Action enqueued for offline replay:', type);
  }

  public async getQueue(): Promise<QueuedOfflineAction[]> {
    return [...this.queue];
  }

  public async clearQueue(): Promise<void> {
    this.queue = [];
    await AsyncStorage.removeItem(AppConfig.storageKeys.offlineQueue);
  }

  private async persist(): Promise<void> {
    try {
      await AsyncStorage.setItem(AppConfig.storageKeys.offlineQueue, JSON.stringify(this.queue));
    } catch (err) {
      console.error('[OfflineService] Error saving offline queue:', err);
    }
  }
}

export const offlineService = OfflineService.getInstance();

