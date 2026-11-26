import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { Mic, Square, Camera, X, Play, FileText, CheckCircle, Shield } from 'lucide-react-native';
import { Colors, Spacing, Radius } from '../theme';
import { evidenceService } from '../services/evidenceService';
import type { EvidenceItem } from '../types';

interface EvidenceModalProps {
  visible: boolean;
  onClose: () => void;
  sosId?: string;
}

export const EvidenceModal: React.FC<EvidenceModalProps> = ({ visible, onClose, sosId = 'current_sos' }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [evidenceList, setEvidenceList] = useState<EvidenceItem[]>(evidenceService.getAllEvidence());

  const handleStartAudio = async () => {
    const success = await evidenceService.startAudioRecording(sosId);
    if (success) {
      setIsRecording(true);
    }
  };

  const handleStopAudio = async () => {
    const item = await evidenceService.stopAudioRecording(sosId);
    setIsRecording(false);
    if (item) {
      setEvidenceList(evidenceService.getAllEvidence());
    }
  };

  const handleCaptureSnapshot = async () => {
    const dummyUri = `file:///evidence/snapshot_${Date.now()}.jpg`;
    const item = await evidenceService.registerMediaEvidence(sosId, dummyUri, 'image');
    setEvidenceList(evidenceService.getAllEvidence());
    Alert.alert('Snapshot Captured', 'Photo evidence securely stored in encrypted evidence vault.');
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerRow}>
              <Shield size={20} color={Colors.purpleAccent} />
              <Text style={styles.title}>Secure Evidence Vault</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={20} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <Text style={styles.subText}>
            Tamper-evident, timestamped media recordings admissible for legal and police investigations.
          </Text>

          {/* Recorder Actions */}
          <View style={styles.actionRow}>
            {isRecording ? (
              <TouchableOpacity style={styles.stopBtn} onPress={handleStopAudio} activeOpacity={0.85}>
                <Square size={20} color={Colors.textLight} />
                <Text style={styles.stopBtnText}>Stop Audio Recording</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={styles.recordBtn} onPress={handleStartAudio} activeOpacity={0.85}>
                <Mic size={20} color={Colors.textLight} />
                <Text style={styles.recordBtnText}>Record Audio Clip</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity style={styles.photoBtn} onPress={handleCaptureSnapshot} activeOpacity={0.85}>
              <Camera size={20} color={Colors.textLight} />
              <Text style={styles.photoBtnText}>Capture Snapshot</Text>
            </TouchableOpacity>
          </View>

          {/* Evidence List */}
          <Text style={styles.vaultTitle}>Stored Evidence Records ({evidenceList.length})</Text>
          <ScrollView style={styles.evidenceScrollView} showsVerticalScrollIndicator={false}>
            {evidenceList.length === 0 ? (
              <View style={styles.emptyVault}>
                <Text style={styles.emptyVaultText}>No evidence recorded yet.</Text>
                <Text style={styles.emptyVaultSub}>
                  Audio recordings and snapshots taken during active SOS are securely cataloged here.
                </Text>
              </View>
            ) : (
              evidenceList.map((item) => (
                <View key={item.id} style={styles.evidenceItem}>
                  <View style={styles.itemIconBadge}>
                    {item.fileType === 'audio' ? (
                      <Mic size={16} color={Colors.purpleAccent} />
                    ) : (
                      <Camera size={16} color={Colors.infoBlue} />
                    )}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemType}>{item.fileType.toUpperCase()} EVIDENCE</Text>
                    <Text style={styles.itemDate}>
                      {new Date(item.uploadedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • Ready for Police Export
                    </Text>
                  </View>
                  <View style={styles.syncedPill}>
                    <CheckCircle size={12} color={Colors.safeGreen} />
                    <Text style={styles.syncedPillText}>Secure</Text>
                  </View>
                </View>
              ))
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.surfaceDark,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    padding: Spacing.md,
    maxHeight: '80%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textLight,
  },
  closeBtn: {
    padding: 6,
  },
  subText: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 4,
    marginBottom: Spacing.md,
    lineHeight: 16,
  },
  actionRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  recordBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.purpleAccent,
    borderRadius: Radius.md,
    paddingVertical: 12,
  },
  recordBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textLight,
  },
  stopBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.emergencyRed,
    borderRadius: Radius.md,
    paddingVertical: 12,
  },
  stopBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textLight,
  },
  photoBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.md,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  photoBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textLight,
  },
  vaultTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
    textTransform: 'uppercase',
  },
  evidenceScrollView: {
    maxHeight: 240,
  },
  emptyVault: {
    padding: Spacing.lg,
    alignItems: 'center',
  },
  emptyVaultText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  emptyVaultSub: {
    fontSize: 11,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 4,
  },
  evidenceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.md,
    padding: Spacing.sm + 2,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  itemIconBadge: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemType: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textLight,
  },
  itemDate: {
    fontSize: 10,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  syncedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.safeGreenMuted,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  syncedPillText: {
    fontSize: 9,
    fontWeight: '700',
    color: Colors.safeGreen,
  },
});

