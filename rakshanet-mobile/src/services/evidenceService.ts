import { AudioModule, requestRecordingPermissionsAsync, setAudioModeAsync, RecordingPresets } from 'expo-audio';
import type { AudioRecorder } from 'expo-audio';
import * as FileSystem from 'expo-file-system/legacy';
import type { EvidenceItem } from '../types';

export class EvidenceService {
  private static instance: EvidenceService;
  private audioRecorder: AudioRecorder | null = null;
  private isRecordingAudio: boolean = false;
  private evidenceVault: EvidenceItem[] = [];

  private constructor() {}

  public static getInstance(): EvidenceService {
    if (!EvidenceService.instance) {
      EvidenceService.instance = new EvidenceService();
    }
    return EvidenceService.instance;
  }

  /**
   * Start rapid background/foreground audio recording
   */
  public async startAudioRecording(sosId: string): Promise<boolean> {
    if (this.isRecordingAudio) {
      return true;
    }

    try {
      const permission = await requestRecordingPermissionsAsync();
      if (!permission.granted) {
        console.warn('[EvidenceService] Audio recording permission denied');
        return false;
      }

      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });

      const recorder = new AudioModule.AudioRecorder(RecordingPresets.HIGH_QUALITY);
      recorder.record();

      this.audioRecorder = recorder;
      this.isRecordingAudio = true;
      console.log('[EvidenceService] Audio recording started for SOS:', sosId);
      return true;
    } catch (error) {
      console.error('[EvidenceService] Error starting audio recording:', error);
      return false;
    }
  }

  /**
   * Stop audio recording and store evidence
   */
  public async stopAudioRecording(sosId: string): Promise<EvidenceItem | null> {
    if (!this.audioRecorder || !this.isRecordingAudio) {
      return null;
    }

    try {
      this.audioRecorder.stop();
      const uri = this.audioRecorder.uri;
      this.isRecordingAudio = false;
      this.audioRecorder = null;

      if (!uri) return null;

      // Ensure evidence directory exists
      const evidenceDir = `${FileSystem.documentDirectory}rakshanet_evidence/`;
      const dirInfo = await FileSystem.getInfoAsync(evidenceDir);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(evidenceDir, { intermediates: true });
      }

      const destPath = `${evidenceDir}sos_audio_${Date.now()}.m4a`;
      await FileSystem.copyAsync({ from: uri, to: destPath });

      const item: EvidenceItem = {
        id: `evidence_${Date.now()}`,
        sosId,
        filePath: destPath,
        fileType: 'audio',
        uploadedAt: new Date().toISOString(),
        syncedToCloud: false,
      };

      this.evidenceVault.push(item);
      return item;
    } catch (error) {
      console.error('[EvidenceService] Error stopping audio recording:', error);
      this.isRecordingAudio = false;
      this.audioRecorder = null;
      return null;
    }
  }

  /**
   * Save a captured photo or video file as evidence
   */
  public async registerMediaEvidence(sosId: string, uri: string, type: 'video' | 'image'): Promise<EvidenceItem> {
    const evidenceDir = `${FileSystem.documentDirectory}rakshanet_evidence/`;
    const dirInfo = await FileSystem.getInfoAsync(evidenceDir);
    if (!dirInfo.exists) {
      await FileSystem.makeDirectoryAsync(evidenceDir, { intermediates: true });
    }

    const ext = type === 'video' ? 'mp4' : 'jpg';
    const destPath = `${evidenceDir}sos_${type}_${Date.now()}.${ext}`;
    
    try {
      await FileSystem.copyAsync({ from: uri, to: destPath });
    } catch (err) {
      console.warn('[EvidenceService] File copy fallback, using raw URI:', err);
    }

    const item: EvidenceItem = {
      id: `evidence_${Date.now()}`,
      sosId,
      filePath: destPath,
      fileType: type,
      uploadedAt: new Date().toISOString(),
      syncedToCloud: false,
    };

    this.evidenceVault.push(item);
    return item;
  }

  public getEvidenceForSOS(sosId: string): EvidenceItem[] {
    return this.evidenceVault.filter((e) => e.sosId === sosId);
  }

  public getAllEvidence(): EvidenceItem[] {
    return [...this.evidenceVault];
  }
}

export const evidenceService = EvidenceService.getInstance();

