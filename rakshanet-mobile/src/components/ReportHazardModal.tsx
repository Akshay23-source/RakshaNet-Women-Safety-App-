import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import {
  AlertTriangle,
  X,
  MapPin,
  Shield,
  Eye,
  CheckCircle,
  Lightbulb,
  AlertOctagon,
  Car,
  HelpCircle,
} from 'lucide-react-native';
import { Colors, Spacing, Radius } from '../theme';
import { useSafety } from '../context/SafetyContext';
import {
  communityHazardReportingService,
  COMMUNITY_HAZARD_CATEGORY_LABELS,
} from '../services/communityHazardReportingService';
import type { CommunityHazardCategory, HazardSeverity } from '../types';

interface ReportHazardModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmitted?: () => void;
}

const CATEGORIES: { id: CommunityHazardCategory; label: string; icon: any }[] = [
  { id: 'POOR_LIGHTING', label: 'Poor Street Lighting', icon: Lightbulb },
  { id: 'HARASSMENT_INCIDENT', label: 'Harassment / Stalking Concern', icon: AlertOctagon },
  { id: 'UNSAFE_ROAD', label: 'Unsafe Road / Isolated Route', icon: AlertTriangle },
  { id: 'SUSPICIOUS_ACTIVITY', label: 'Suspicious Activity', icon: Eye },
  { id: 'TRANSPORT_CONCERN', label: 'Transport / Transit Concern', icon: Car },
  { id: 'OTHER_HAZARD', label: 'Other Environmental Hazard', icon: HelpCircle },
];

export const ReportHazardModal: React.FC<ReportHazardModalProps> = ({
  visible,
  onClose,
  onSubmitted,
}) => {
  const { currentLocation } = useSafety();

  const [category, setCategory] = useState<CommunityHazardCategory>('POOR_LIGHTING');
  const [severity, setSeverity] = useState<HazardSeverity>('MEDIUM');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [areaName, setAreaName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!title.trim()) {
      Alert.alert('Title Required', 'Please enter a concise title for the hazard.');
      return;
    }
    if (!description.trim()) {
      Alert.alert('Description Required', 'Please describe the hazard or safety concern.');
      return;
    }

    const lat = currentLocation?.latitude || currentLocation?.lat || 28.6139;
    const lng = currentLocation?.longitude || currentLocation?.lng || 77.2090;

    setIsSubmitting(true);
    try {
      await communityHazardReportingService.submitHazardReport({
        category,
        severity,
        title,
        description,
        latitude: lat,
        longitude: lng,
        approximateArea: areaName.trim() || currentLocation?.address || 'Current Vicinity',
      });

      Alert.alert(
        'Hazard Report Submitted',
        'Thank you for contributing to civic safety. Your report has been submitted to the moderation queue. Coordinates have been blurred to protect your privacy.',
        [{ text: 'OK', onPress: () => {
          setTitle('');
          setDescription('');
          setAreaName('');
          onClose();
          if (onSubmitted) onSubmitted();
        }}]
      );
    } catch (err: any) {
      Alert.alert('Submission Notice', err.message || 'Unable to submit report at this time.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent presentationStyle="overFullScreen">
      <View style={styles.modalBackdrop}>
        <View style={styles.modalContent}>
          {/* Header */}
          <View style={styles.headerRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.headerTitle}>Report Safety Hazard</Text>
              <Text style={styles.headerSub}>Help other women identify environmental hazards</Text>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <X size={20} color={Colors.textLight} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.formContainer}>
            {/* Category Selector */}
            <Text style={styles.inputLabel}>Hazard Category</Text>
            <View style={styles.categoryGrid}>
              {CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                const isSelected = category === cat.id;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    style={[styles.categoryCard, isSelected && styles.categoryCardSelected]}
                    onPress={() => setCategory(cat.id)}
                  >
                    <Icon size={16} color={isSelected ? Colors.primary : Colors.textMuted} />
                    <Text style={[styles.categoryText, isSelected && styles.categoryTextSelected]}>
                      {cat.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Severity Selector */}
            <Text style={styles.inputLabel}>Severity Level</Text>
            <View style={styles.severityRow}>
              {(['LOW', 'MEDIUM', 'HIGH'] as HazardSeverity[]).map((sev) => {
                const isSelected = severity === sev;
                return (
                  <TouchableOpacity
                    key={sev}
                    style={[
                      styles.severityPill,
                      isSelected && sev === 'HIGH' && { backgroundColor: '#DC2626', borderColor: '#EF4444' },
                      isSelected && sev === 'MEDIUM' && { backgroundColor: '#D97706', borderColor: '#F59E0B' },
                      isSelected && sev === 'LOW' && { backgroundColor: '#059669', borderColor: '#10B981' },
                    ]}
                    onPress={() => setSeverity(sev)}
                  >
                    <Text style={[styles.severityText, isSelected && { color: '#FFFFFF', fontWeight: '800' }]}>
                      {sev}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Title */}
            <Text style={styles.inputLabel}>Brief Headline</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., Non-functional streetlights on back-road"
              placeholderTextColor={Colors.textMuted}
              value={title}
              onChangeText={setTitle}
            />

            {/* Area / Landmark */}
            <Text style={styles.inputLabel}>Approximate Landmark / Street</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., Near Metro Pillar 120, Silk Board Junction"
              placeholderTextColor={Colors.textMuted}
              value={areaName}
              onChangeText={setAreaName}
            />

            {/* Description */}
            <Text style={styles.inputLabel}>Detailed Description</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Provide objective facts (e.g., dark stretch, unmonitored road barrier, broken footpath)..."
              placeholderTextColor={Colors.textMuted}
              multiline
              numberOfLines={4}
              value={description}
              onChangeText={setDescription}
            />

            {/* Privacy & Anti-Abuse Notice */}
            <View style={styles.privacyNoticeBox}>
              <Shield size={16} color="#93C5FD" />
              <View style={{ flex: 1 }}>
                <Text style={styles.privacyTitle}>Privacy & Moderation Protection</Text>
                <Text style={styles.privacyText}>
                  • Your live GPS coordinates are strictly blurred to a 100m grid.{'\n'}
                  • Your personal identity is never displayed to other users.{'\n'}
                  • Reports are reviewed by civic safety moderation before public listing.
                </Text>
              </View>
            </View>

            {/* Submit Button */}
            <TouchableOpacity
              style={styles.submitBtn}
              onPress={handleSubmit}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <>
                  <CheckCircle size={18} color="#FFFFFF" />
                  <Text style={styles.submitBtnText}>Submit Report for Moderation</Text>
                </>
              )}
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: Colors.surfaceDark,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    maxHeight: '90%',
    padding: Spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder,
  },
  headerTitle: {
    color: Colors.textLight,
    fontSize: 16,
    fontWeight: '800',
  },
  headerSub: {
    color: Colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  formContainer: {
    gap: 10,
    paddingBottom: 30,
  },
  inputLabel: {
    color: Colors.textLight,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 4,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  categoryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  categoryCardSelected: {
    borderColor: Colors.primary,
    backgroundColor: 'rgba(225, 29, 72, 0.12)',
  },
  categoryText: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  categoryTextSelected: {
    color: Colors.textLight,
    fontWeight: '700',
  },
  severityRow: {
    flexDirection: 'row',
    gap: 8,
  },
  severityPill: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  severityText: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
  input: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    color: Colors.textLight,
    fontSize: 13,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  privacyNoticeBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: 'rgba(59, 130, 246, 0.08)',
    borderRadius: Radius.md,
    padding: 10,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.25)',
    marginTop: 4,
  },
  privacyTitle: {
    color: '#93C5FD',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 2,
  },
  privacyText: {
    color: '#BFDBFE',
    fontSize: 10,
    lineHeight: 14,
  },
  submitBtn: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: Radius.md,
    marginTop: 8,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },
});
