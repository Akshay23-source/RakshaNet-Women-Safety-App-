import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import {
  ShieldCheck,
  X,
  Check,
  XCircle,
  Clock,
  MapPin,
  AlertTriangle,
  RefreshCw,
  Archive,
} from 'lucide-react-native';
import { Colors, Spacing, Radius } from '../theme';
import { communityHazardReportingService } from '../services/communityHazardReportingService';
import type { CommunityHazardReport } from '../types';

interface HazardModerationModalProps {
  visible: boolean;
  onClose: () => void;
  onModerationChanged?: () => void;
}

type ModerationTab = 'PENDING' | 'APPROVED' | 'RESOLVED_REJECTED';

export const HazardModerationModal: React.FC<HazardModerationModalProps> = ({
  visible,
  onClose,
  onModerationChanged,
}) => {
  const [activeTab, setActiveTab] = useState<ModerationTab>('PENDING');
  const [reports, setReports] = useState<CommunityHazardReport[]>([]);
  const [loading, setLoading] = useState(false);

  const loadReports = async () => {
    setLoading(true);
    try {
      const all = await communityHazardReportingService.getAllReportsForModeration();
      setReports(all);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (visible) {
      loadReports();
    }
  }, [visible]);

  const handleApprove = async (id: string) => {
    await communityHazardReportingService.approveReport(id, 'Civic Safety Moderator #1', 'Verified objective environmental hazard');
    Alert.alert('Report Approved', 'Hazard report is now visible on the public safety map.');
    await loadReports();
    if (onModerationChanged) onModerationChanged();
  };

  const handleReject = async (id: string) => {
    await communityHazardReportingService.rejectReport(id, 'Insufficient detail or non-safety report');
    Alert.alert('Report Rejected', 'Report has been rejected and will not be displayed on the public map.');
    await loadReports();
    if (onModerationChanged) onModerationChanged();
  };

  const handleResolve = async (id: string) => {
    await communityHazardReportingService.markHazardResolved(id, 'Resolved by civic municipal intervention / inspection');
    Alert.alert('Hazard Marked Resolved', 'Hazard has been marked resolved.');
    await loadReports();
    if (onModerationChanged) onModerationChanged();
  };

  const filteredReports = reports.filter((r) => {
    if (activeTab === 'PENDING') return r.status === 'PENDING_REVIEW';
    if (activeTab === 'APPROVED') return r.status === 'APPROVED' && !r.isResolved;
    return r.status === 'RESOLVED' || r.status === 'REJECTED';
  });

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen">
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerTitleBox}>
            <ShieldCheck size={20} color="#10B981" />
            <Text style={styles.headerTitle}>Community Hazard Moderation Desk</Text>
          </View>
          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <X size={20} color={Colors.textLight} />
          </TouchableOpacity>
        </View>

        {/* Tab Selector */}
        <View style={styles.tabRow}>
          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'PENDING' && styles.tabBtnActive]}
            onPress={() => setActiveTab('PENDING')}
          >
            <Clock size={14} color={activeTab === 'PENDING' ? '#FFFFFF' : Colors.textMuted} />
            <Text style={[styles.tabBtnText, activeTab === 'PENDING' && styles.tabBtnTextActive]}>
              Pending ({reports.filter((r) => r.status === 'PENDING_REVIEW').length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'APPROVED' && styles.tabBtnActive]}
            onPress={() => setActiveTab('APPROVED')}
          >
            <AlertTriangle size={14} color={activeTab === 'APPROVED' ? '#FFFFFF' : Colors.textMuted} />
            <Text style={[styles.tabBtnText, activeTab === 'APPROVED' && styles.tabBtnTextActive]}>
              Active ({reports.filter((r) => r.status === 'APPROVED' && !r.isResolved).length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'RESOLVED_REJECTED' && styles.tabBtnActive]}
            onPress={() => setActiveTab('RESOLVED_REJECTED')}
          >
            <Archive size={14} color={activeTab === 'RESOLVED_REJECTED' ? '#FFFFFF' : Colors.textMuted} />
            <Text style={[styles.tabBtnText, activeTab === 'RESOLVED_REJECTED' && styles.tabBtnTextActive]}>
              Archive
            </Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.listContainer}>
            {filteredReports.length === 0 ? (
              <View style={styles.emptyBox}>
                <Check size={32} color="#10B981" />
                <Text style={styles.emptyTitle}>No reports in this queue</Text>
                <Text style={styles.emptySub}>All community hazard reports have been reviewed.</Text>
              </View>
            ) : (
              filteredReports.map((report) => (
                <View key={report.id} style={styles.reportCard}>
                  {/* Card Header */}
                  <View style={styles.cardHeaderRow}>
                    <View style={styles.badgeCategory}>
                      <Text style={styles.badgeCategoryText}>{report.categoryLabel}</Text>
                    </View>
                    <View
                      style={[
                        styles.badgeSeverity,
                        report.severity === 'HIGH' && { backgroundColor: '#7F1D1D' },
                        report.severity === 'MEDIUM' && { backgroundColor: '#78350F' },
                        report.severity === 'LOW' && { backgroundColor: '#064E3B' },
                      ]}
                    >
                      <Text style={styles.badgeSeverityText}>{report.severity}</Text>
                    </View>
                    <Text style={styles.timestampText}>
                      {new Date(report.timestamp).toLocaleDateString()}
                    </Text>
                  </View>

                  {/* Title & Description */}
                  <Text style={styles.reportTitle}>{report.title}</Text>
                  <Text style={styles.reportDesc}>{report.description}</Text>

                  {/* Location & Anonymous Reporter Info */}
                  <View style={styles.metaRow}>
                    <MapPin size={12} color={Colors.textMuted} />
                    <Text style={styles.metaText}>{report.approximateArea}</Text>
                  </View>
                  <View style={styles.metaRow}>
                    <Text style={styles.metaText}>
                      Reporter: <Text style={{ fontFamily: 'monospace', color: Colors.textLight }}>{report.reporterAnonymousId}</Text>
                    </Text>
                    <Text style={styles.metaText}>• Blurred Grid: {report.blurredLatitude}, {report.blurredLongitude}</Text>
                  </View>

                  {report.moderationNotes && (
                    <View style={styles.notesBox}>
                      <Text style={styles.notesText}>Moderator Note: {report.moderationNotes}</Text>
                    </View>
                  )}

                  {/* Moderation Actions */}
                  {report.status === 'PENDING_REVIEW' && (
                    <View style={styles.actionRow}>
                      <TouchableOpacity
                        style={styles.approveBtn}
                        onPress={() => handleApprove(report.id)}
                      >
                        <Check size={14} color="#FFFFFF" />
                        <Text style={styles.actionBtnText}>Approve & Publish</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.rejectBtn}
                        onPress={() => handleReject(report.id)}
                      >
                        <XCircle size={14} color="#FFFFFF" />
                        <Text style={styles.actionBtnText}>Reject</Text>
                      </TouchableOpacity>
                    </View>
                  )}

                  {report.status === 'APPROVED' && !report.isResolved && (
                    <TouchableOpacity
                      style={styles.resolveBtn}
                      onPress={() => handleResolve(report.id)}
                    >
                      <Check size={14} color="#FFFFFF" />
                      <Text style={styles.actionBtnText}>Mark Resolved (Fixed by Civic Body)</Text>
                    </TouchableOpacity>
                  )}
                </View>
              ))
            )}
          </ScrollView>
        )}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.backgroundDark,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder,
    backgroundColor: Colors.surfaceDark,
  },
  headerTitleBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  headerTitle: {
    color: Colors.textLight,
    fontSize: 15,
    fontWeight: '800',
  },
  closeBtn: {
    padding: 6,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceDark,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 8,
    gap: 6,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: Radius.md,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  tabBtnActive: {
    backgroundColor: Colors.primary,
  },
  tabBtnText: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  tabBtnTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  loadingBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContainer: {
    padding: Spacing.md,
    gap: 12,
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    gap: 8,
  },
  emptyTitle: {
    color: Colors.textLight,
    fontSize: 16,
    fontWeight: '700',
  },
  emptySub: {
    color: Colors.textMuted,
    fontSize: 12,
  },
  reportCard: {
    backgroundColor: Colors.surfaceDark,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    gap: 8,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  badgeCategory: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.sm,
  },
  badgeCategoryText: {
    color: Colors.textLight,
    fontSize: 10,
    fontWeight: '700',
  },
  badgeSeverity: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  badgeSeverityText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
  timestampText: {
    color: Colors.textMuted,
    fontSize: 10,
    marginLeft: 'auto',
  },
  reportTitle: {
    color: Colors.textLight,
    fontSize: 14,
    fontWeight: '800',
  },
  reportDesc: {
    color: Colors.textMuted,
    fontSize: 12,
    lineHeight: 16,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    color: Colors.textMuted,
    fontSize: 10,
  },
  notesBox: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: Radius.sm,
    padding: 6,
  },
  notesText: {
    color: '#F59E0B',
    fontSize: 10,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  approveBtn: {
    flex: 1,
    backgroundColor: '#059669',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: Radius.md,
  },
  rejectBtn: {
    flex: 1,
    backgroundColor: '#DC2626',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: Radius.md,
  },
  resolveBtn: {
    backgroundColor: '#374151',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: Radius.md,
  },
  actionBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 11,
  },
});
