/**
 * PrivacySettingsModal.tsx
 *
 * RAKSHANET STATUTORY DATA PRIVACY & DPDP GOVERNANCE DASHBOARD
 *
 * Implements:
 * 1. Granular Consent Controls per DPDP Act, 2023.
 * 2. Unconditional Consent Withdrawal toggles.
 * 3. Personal Data Portability / Export in machine-readable JSON.
 * 4. Permanent Right to Erasure / Secure Account Scrubbing.
 * 5. Transparent Data Access History Log.
 * 6. Evidence Retention Window Configuration (7, 30, 90 days).
 * 7. Designated Statutory Grievance Redressal Officer contact details.
 */

import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  Switch,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  Alert,
  Share,
} from 'react-native';
import {
  ShieldCheck,
  Lock,
  Download,
  Trash2,
  FileText,
  Mail,
  History,
  AlertCircle,
  X,
  ChevronRight,
} from 'lucide-react-native';
import { useAccessibility } from '../context/AccessibilityContext';
import {
  privacyGovernanceService,
  ConsentRecord,
  DataAccessLogEntry,
  STATUTORY_GRIEVANCE_OFFICER,
} from '../services/privacyGovernanceService';

interface PrivacySettingsModalProps {
  visible: boolean;
  onClose: () => void;
}

export const PrivacySettingsModal: React.FC<PrivacySettingsModalProps> = ({
  visible,
  onClose,
}) => {
  const { theme, scaleFontSize, announceToScreenReader } = useAccessibility();

  const [consents, setConsents] = useState<ConsentRecord[]>([]);
  const [accessLogs, setAccessLogs] = useState<DataAccessLogEntry[]>([]);
  const [retentionDays, setRetentionDays] = useState<number>(30);
  const [showLogs, setShowLogs] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    if (visible) {
      setConsents(privacyGovernanceService.getAllConsentRecords());
      setAccessLogs(privacyGovernanceService.getDataAccessHistory());
      setRetentionDays(privacyGovernanceService.getRetentionSettings().autoDeleteAfterDays);
    }
  }, [visible]);

  const handleToggleConsent = async (purpose: any, currentStatus: boolean) => {
    const nextStatus = !currentStatus;
    await privacyGovernanceService.setConsent(purpose, nextStatus);
    setConsents(privacyGovernanceService.getAllConsentRecords());
    announceToScreenReader(`Consent updated for ${purpose}: ${nextStatus ? 'Granted' : 'Revoked'}`);
  };

  const handleExportData = async () => {
    setIsExporting(true);
    announceToScreenReader('Exporting personal data archive');
    try {
      const jsonString = await privacyGovernanceService.exportUserDataArchive();
      await Share.share({
        title: 'RakshaNet Personal Data Export (DPDP Sec 12)',
        message: jsonString,
      });
    } catch (err) {
      Alert.alert('Export Notice', 'Unable to open system share sheet.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleConfirmAccountDeletion = () => {
    Alert.alert(
      '⚠️ Confirm Permanent Data Deletion',
      'This will irreversibly purge all personal profiles, emergency contacts, incident histories, and cached coordinates from this device in accordance with Sec 12(3) of the DPDP Act, 2023.\n\nThis action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Permanently Erase All Data',
          style: 'destructive',
          onPress: async () => {
            const result = await privacyGovernanceService.executeCompleteDataDeletion();
            Alert.alert(
              'Data Purged',
              `Successfully scrubbed ${result.clearedKeysCount} local data partitions. Application reset.`,
              [{ text: 'OK', onPress: onClose }]
            );
          },
        },
      ]
    );
  };

  const handleRetentionChange = async (days: number) => {
    setRetentionDays(days);
    await privacyGovernanceService.updateRetentionSettings({ autoDeleteAfterDays: days });
    announceToScreenReader(`Evidence auto-retention window set to ${days} days`);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={onClose}>
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: theme.cardBorder }]}>
          <View>
            <View style={styles.titleRow}>
              <ShieldCheck size={20} color={theme.accentGreen} />
              <Text style={[styles.title, { color: theme.textPrimary, fontSize: scaleFontSize(18) }]}>
                Privacy & Data Governance
              </Text>
            </View>
            <Text style={[styles.subtitle, { color: theme.textSecondary, fontSize: scaleFontSize(12) }]}>
              DPDP Act, 2023 & Indian Statutory Compliance Dashboard
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.closeButton, { minHeight: theme.buttonMinHeight }]}
            onPress={onClose}
            accessible={true}
            accessibilityLabel="Close privacy dashboard"
          >
            <X size={24} color={theme.textPrimary} />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* 1. STATUTORY NOTICE BANNER */}
          <View style={[styles.statutoryBanner, { backgroundColor: 'rgba(59, 130, 246, 0.1)', borderColor: theme.accentBlue }]}>
            <AlertCircle size={18} color={theme.accentBlue} />
            <Text style={[styles.bannerText, { color: theme.textPrimary, fontSize: scaleFontSize(12) }]}>
              RakshaNet processes personal data strictly for life safety and emergency response purposes under Sec 6 & 7 of the Digital Personal Data Protection Act, 2023. You retain full control over consent withdrawal and data erasure.
            </Text>
          </View>

          {/* 2. PURPOSE-SPECIFIC CONSENT TOGGLES */}
          <View style={[styles.sectionCard, { backgroundColor: theme.cardBackground, borderColor: theme.cardBorder }]}>
            <Text style={[styles.sectionTitle, { color: theme.textPrimary, fontSize: scaleFontSize(15) }]}>
              Purpose-Specific Consent Management
            </Text>
            <Text style={[styles.sectionDesc, { color: theme.textSecondary, fontSize: scaleFontSize(12) }]}>
              Manage individual processing authorizations. Withdrawing consent does not affect previous emergency responses.
            </Text>

            {consents.map((c) => (
              <View key={c.purpose} style={[styles.consentRow, { borderBottomColor: theme.cardBorder }]}>
                <View style={styles.consentTextContainer}>
                  <Text style={[styles.consentTitle, { color: theme.textPrimary, fontSize: scaleFontSize(14) }]}>
                    {c.title}
                  </Text>
                  <Text style={[styles.consentDesc, { color: theme.textMuted, fontSize: scaleFontSize(11) }]}>
                    {c.description}
                  </Text>
                </View>
                <Switch
                  value={c.granted}
                  onValueChange={() => handleToggleConsent(c.purpose, c.granted)}
                  trackColor={{ false: '#334155', true: theme.accentGreen }}
                  thumbColor="#FFFFFF"
                  accessibilityLabel={`Toggle consent for ${c.title}`}
                />
              </View>
            ))}
          </View>

          {/* 3. EVIDENCE RETENTION WINDOWS */}
          <View style={[styles.sectionCard, { backgroundColor: theme.cardBackground, borderColor: theme.cardBorder }]}>
            <Text style={[styles.sectionTitle, { color: theme.textPrimary, fontSize: scaleFontSize(15) }]}>
              Evidence Retention & Auto-Purge Window
            </Text>
            <Text style={[styles.sectionDesc, { color: theme.textSecondary, fontSize: scaleFontSize(12) }]}>
              Emergency audio and coordinate evidence is automatically erased from your device after the selected period.
            </Text>

            <View style={styles.retentionRow}>
              {[7, 30, 90].map((days) => {
                const isSelected = retentionDays === days;
                return (
                  <TouchableOpacity
                    key={days}
                    style={[
                      styles.retentionButton,
                      {
                        backgroundColor: isSelected ? theme.primaryRed : 'transparent',
                        borderColor: isSelected ? theme.primaryRed : theme.cardBorder,
                        minHeight: theme.buttonMinHeight,
                      },
                    ]}
                    onPress={() => handleRetentionChange(days)}
                    accessible={true}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: isSelected }}
                    accessibilityLabel={`Set retention window to ${days} days`}
                  >
                    <Text
                      style={[
                        styles.retentionText,
                        { color: isSelected ? '#FFFFFF' : theme.textPrimary, fontWeight: isSelected ? '700' : '500' },
                      ]}
                    >
                      {days} Days
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* 4. STATUTORY RIGHTS: EXPORT & ERASURE */}
          <View style={[styles.sectionCard, { backgroundColor: theme.cardBackground, borderColor: theme.cardBorder }]}>
            <Text style={[styles.sectionTitle, { color: theme.textPrimary, fontSize: scaleFontSize(15) }]}>
              Your Statutory Rights (DPDP Sec 12)
            </Text>

            <TouchableOpacity
              style={[styles.actionBtn, { borderColor: theme.cardBorder, minHeight: theme.buttonMinHeight }]}
              onPress={handleExportData}
              disabled={isExporting}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Download and export personal data archive"
            >
              <Download size={18} color={theme.accentBlue} />
              <View style={styles.actionBtnTextCol}>
                <Text style={[styles.actionBtnTitle, { color: theme.textPrimary, fontSize: scaleFontSize(13) }]}>
                  {isExporting ? 'Generating JSON Bundle...' : 'Export Personal Data Archive (Sec 12(1))'}
                </Text>
                <Text style={[styles.actionBtnSub, { color: theme.textMuted, fontSize: scaleFontSize(11) }]}>
                  Download a machine-readable JSON copy of your local data.
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionBtn, { borderColor: theme.primaryRed, marginTop: 10, minHeight: theme.buttonMinHeight }]}
              onPress={handleConfirmAccountDeletion}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Permanently delete all personal data and reset application"
            >
              <Trash2 size={18} color={theme.primaryRed} />
              <View style={styles.actionBtnTextCol}>
                <Text style={[styles.actionBtnTitle, { color: theme.primaryRed, fontSize: scaleFontSize(13) }]}>
                  Right to Erasure / Delete Account (Sec 12(3))
                </Text>
                <Text style={[styles.actionBtnSub, { color: theme.textMuted, fontSize: scaleFontSize(11) }]}>
                  Permanently scrub all stored data, contacts, and logs.
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          {/* 5. DATA ACCESS AUDIT LOG VIEW */}
          <View style={[styles.sectionCard, { backgroundColor: theme.cardBackground, borderColor: theme.cardBorder }]}>
            <TouchableOpacity
              style={styles.collapseHeader}
              onPress={() => setShowLogs(!showLogs)}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Toggle data access history log"
            >
              <View style={styles.collapseTitleRow}>
                <History size={18} color={theme.accentYellow} />
                <Text style={[styles.sectionTitle, { color: theme.textPrimary, fontSize: scaleFontSize(14), marginBottom: 0 }]}>
                  Data Access Audit History (Sec 12(1)(a))
                </Text>
              </View>
              <ChevronRight size={18} color={theme.textMuted} />
            </TouchableOpacity>

            {showLogs && (
              <View style={styles.logsContainer}>
                {accessLogs.slice(0, 5).map((log) => (
                  <View key={log.id} style={[styles.logItem, { borderBottomColor: theme.cardBorder }]}>
                    <Text style={[styles.logMeta, { color: theme.textSecondary }]}>
                      [{log.actor}] • {new Date(log.timestamp).toLocaleTimeString()}
                    </Text>
                    <Text style={[styles.logDetails, { color: theme.textPrimary }]}>{log.details}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* 6. STATUTORY GRIEVANCE REDRESSAL OFFICER */}
          <View style={[styles.sectionCard, { backgroundColor: theme.cardBackground, borderColor: theme.cardBorder }]}>
            <View style={styles.collapseTitleRow}>
              <Mail size={18} color={theme.accentPurple} />
              <Text style={[styles.sectionTitle, { color: theme.textPrimary, fontSize: scaleFontSize(14), marginBottom: 0 }]}>
                Designated Grievance Redressal Officer (Sec 13)
              </Text>
            </View>
            <Text style={[styles.grievanceText, { color: theme.textSecondary, fontSize: scaleFontSize(12), marginTop: 8 }]}>
              Officer: {STATUTORY_GRIEVANCE_OFFICER.name}
            </Text>
            <Text style={[styles.grievanceText, { color: theme.textSecondary, fontSize: scaleFontSize(12) }]}>
              Designation: {STATUTORY_GRIEVANCE_OFFICER.designation}
            </Text>
            <Text style={[styles.grievanceText, { color: theme.accentBlue, fontSize: scaleFontSize(12) }]}>
              Email: {STATUTORY_GRIEVANCE_OFFICER.email}
            </Text>
            <Text style={[styles.grievanceText, { color: theme.textMuted, fontSize: scaleFontSize(11) }]}>
              Statutory Turnaround Deadline: {STATUTORY_GRIEVANCE_OFFICER.turnaroundDays} Calendar Days
            </Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontWeight: '800',
  },
  subtitle: {
    marginTop: 2,
  },
  closeButton: {
    padding: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    padding: 16,
    gap: 14,
  },
  statutoryBanner: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
  },
  bannerText: {
    flex: 1,
    lineHeight: 16,
  },
  sectionCard: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  sectionTitle: {
    fontWeight: '700',
    marginBottom: 4,
  },
  sectionDesc: {
    marginBottom: 12,
    lineHeight: 16,
  },
  consentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  consentTextContainer: {
    flex: 1,
    paddingRight: 12,
  },
  consentTitle: {
    fontWeight: '600',
  },
  consentDesc: {
    marginTop: 2,
    lineHeight: 14,
  },
  retentionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  retentionButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retentionText: {
    fontSize: 13,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    gap: 12,
  },
  actionBtnTextCol: {
    flex: 1,
  },
  actionBtnTitle: {
    fontWeight: '700',
  },
  actionBtnSub: {
    marginTop: 2,
  },
  collapseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  collapseTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logsContainer: {
    marginTop: 10,
  },
  logItem: {
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  logMeta: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  logDetails: {
    fontSize: 12,
    marginTop: 2,
  },
  grievanceText: {
    marginBottom: 2,
  },
});
