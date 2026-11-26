import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  Alert,
} from 'react-native';
import { Camera, X, Check, Scan, AlertTriangle, Info, RefreshCw } from 'lucide-react-native';
import { Colors, Spacing, Radius } from '../theme';
import { vehiclePlateOcrService } from '../services/vehiclePlateOcrService';

interface PlateScannerModalProps {
  visible: boolean;
  onClose: () => void;
  onPlateCaptured: (plateNumber: string, viaOcr: boolean) => void;
}

export const PlateScannerModal: React.FC<PlateScannerModalProps> = ({
  visible,
  onClose,
  onPlateCaptured,
}) => {
  const [isScanning, setIsScanning] = useState(false);
  const [detectedPlate, setDetectedPlate] = useState<string>('');
  const [confidence, setConfidence] = useState<number | null>(null);

  const handleTriggerScan = async () => {
    setIsScanning(true);
    // Simulate optical scan delay
    setTimeout(async () => {
      const result = await vehiclePlateOcrService.scanPlateFromImage('file:///camera/plate_preview.jpg');
      setIsScanning(false);
      if (result.success && result.plateNumber) {
        setDetectedPlate(result.plateNumber);
        setConfidence(result.confidence || 0.94);
      } else {
        Alert.alert('Scan Advisory', 'Could not clearly recognize plate characters. Please enter manually.');
      }
    }, 900);
  };

  const handleConfirm = () => {
    if (!detectedPlate.trim()) {
      Alert.alert('No Plate Number', 'Please enter or scan a vehicle number first.');
      return;
    }
    const formatted = vehiclePlateOcrService.formatPlate(detectedPlate);
    onPlateCaptured(formatted, true);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <View style={styles.sheetContainer}>
          {/* Header */}
          <View style={styles.headerRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Scan size={20} color={Colors.infoBlue} />
              <Text style={styles.title}>Vehicle Plate Scanner</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={20} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Mandatory Disclaimer Badge */}
          <View style={styles.disclaimerBox}>
            <AlertTriangle size={16} color={Colors.warningAmber} />
            <Text style={styles.disclaimerText}>
              <Text style={{ fontWeight: '800' }}>Local Optical Recognition Only: </Text>
              RakshaNet does not verify identity against government RTO / VAHAN databases.
              Always visually verify the vehicle number plate before boarding.
            </Text>
          </View>

          {/* Scanner Viewfinder Box */}
          <View style={styles.viewfinderBox}>
            <View style={styles.viewfinderTarget}>
              <Text style={styles.viewfinderTargetText}>
                {isScanning ? 'Processing Optical Frame...' : 'Align Number Plate Within Frame'}
              </Text>
              <View style={styles.plateExampleBox}>
                <Text style={styles.plateExampleState}>IND</Text>
                <Text style={styles.plateExampleDigits}>
                  {detectedPlate || 'KA •• •• ••••'}
                </Text>
              </View>
            </View>
          </View>

          {/* Extracted Output Input */}
          <Text style={styles.fieldLabel}>Recognized Vehicle Plate (Editable)</Text>
          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.plateInput}
              value={detectedPlate}
              onChangeText={setDetectedPlate}
              placeholder="e.g. KA 01 AB 1234"
              placeholderTextColor={Colors.textMuted}
              autoCapitalize="characters"
            />
            {confidence && (
              <View style={styles.confidenceBadge}>
                <Text style={styles.confidenceText}>{Math.round(confidence * 100)}% Match</Text>
              </View>
            )}
          </View>

          {/* Action Buttons */}
          <View style={styles.actionButtonsRow}>
            <TouchableOpacity
              style={styles.scanButton}
              onPress={handleTriggerScan}
              activeOpacity={0.85}
              disabled={isScanning}
            >
              {isScanning ? (
                <RefreshCw size={18} color={Colors.textLight} />
              ) : (
                <Camera size={18} color={Colors.textLight} />
              )}
              <Text style={styles.scanButtonText}>
                {isScanning ? 'Scanning...' : 'Capture Plate Photo'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.confirmButton, !detectedPlate && styles.confirmButtonDisabled]}
              onPress={handleConfirm}
              activeOpacity={0.85}
              disabled={!detectedPlate}
            >
              <Check size={18} color={Colors.textLight} />
              <Text style={styles.confirmButtonText}>Use Plate</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: Colors.surfaceCard,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    borderBottomWidth: 0,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.textLight,
  },
  closeBtn: {
    padding: 6,
  },
  disclaimerBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    borderRadius: Radius.md,
    padding: 10,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.25)',
  },
  disclaimerText: {
    fontSize: 11,
    color: Colors.textSecondary,
    flex: 1,
    lineHeight: 16,
  },
  viewfinderBox: {
    height: 140,
    backgroundColor: Colors.surfaceDark,
    borderRadius: Radius.lg,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: Colors.infoBlue,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.md,
    padding: Spacing.md,
  },
  viewfinderTarget: {
    alignItems: 'center',
    width: '100%',
  },
  viewfinderTargetText: {
    fontSize: 11,
    color: Colors.textMuted,
    marginBottom: 8,
    fontWeight: '600',
  },
  plateExampleBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 2,
    borderColor: '#000000',
    gap: 8,
  },
  plateExampleState: {
    fontSize: 10,
    fontWeight: '900',
    color: '#1e3a8a',
  },
  plateExampleDigits: {
    fontSize: 18,
    fontWeight: '900',
    color: '#000000',
    letterSpacing: 2,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceDark,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    paddingHorizontal: 12,
    marginBottom: Spacing.md,
  },
  plateInput: {
    flex: 1,
    color: Colors.textLight,
    paddingVertical: 12,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 1,
  },
  confidenceBadge: {
    backgroundColor: Colors.safeGreenMuted,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
  },
  confidenceText: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.safeGreen,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: Spacing.xs,
  },
  scanButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.surfaceDark,
    borderWidth: 1.5,
    borderColor: Colors.infoBlue,
    borderRadius: Radius.md,
    paddingVertical: 14,
  },
  scanButtonText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.infoBlue,
  },
  confirmButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.safeGreen,
    borderRadius: Radius.md,
    paddingVertical: 14,
  },
  confirmButtonDisabled: {
    opacity: 0.5,
  },
  confirmButtonText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textLight,
  },
});

