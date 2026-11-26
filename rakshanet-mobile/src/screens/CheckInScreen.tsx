import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
  Switch,
} from 'react-native';
import {
  Clock,
  Shield,
  Home,
  Briefcase,
  GraduationCap,
  Building2,
  MapPin,
  Plus,
  CheckCircle,
  AlertTriangle,
  History,
  Trash2,
  ChevronRight,
  Bell,
  CheckSquare,
  Square,
  X,
  Info,
} from 'lucide-react-native';
import { Colors, Spacing, Radius } from '../theme';
import { useSafety } from '../context/SafetyContext';
import type { CheckInTemplate, CheckInEscalationBehavior, CheckIn, CheckInHistoryItem } from '../types';
import { DEFAULT_CHECKIN_TEMPLATES } from '../services/checkInService';

// ─── Helper: Format time remaining ────────────────────────────────────────────
function formatTimeUntil(isoDate: string): string {
  const diff = new Date(isoDate).getTime() - Date.now();
  if (diff <= 0) return 'Due now';
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(mins / 60);
  if (hours > 0) return `${hours}h ${mins % 60}m`;
  if (mins > 0) return `${mins}m`;
  return `${Math.floor(diff / 1000)}s`;
}

function formatScheduledTime(isoDate: string): string {
  return new Date(isoDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatHistoryDate(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString([], { month: 'short', day: 'numeric' });
}

const TEMPLATE_ICONS: Record<string, React.ReactNode> = {
  tpl_home:    <Home size={20} color={Colors.safeGreen} />,
  tpl_hostel:  <Building2 size={20} color={Colors.infoBlue} />,
  tpl_office:  <Briefcase size={20} color={Colors.warningAmber} />,
  tpl_college: <GraduationCap size={20} color={Colors.purpleAccent} />,
  tpl_custom:  <MapPin size={20} color={Colors.primary} />,
};

const TEMPLATE_COLORS: Record<string, string> = {
  tpl_home:    Colors.safeGreen,
  tpl_hostel:  Colors.infoBlue,
  tpl_office:  Colors.warningAmber,
  tpl_college: Colors.purpleAccent,
  tpl_custom:  Colors.primary,
};

const TEMPLATE_BG: Record<string, string> = {
  tpl_home:    Colors.safeGreenMuted,
  tpl_hostel:  Colors.infoBlueMuted,
  tpl_office:  Colors.warningAmberMuted,
  tpl_college: 'rgba(139,92,246,0.15)',
  tpl_custom:  Colors.primaryMuted,
};

// ─── Add Check-In Modal ────────────────────────────────────────────────────────
interface AddCheckInModalProps {
  visible: boolean;
  onClose: () => void;
  template?: CheckInTemplate;
  contacts: Array<{ id: string; name: string; phone: string; relationship: string }>;
  onSchedule: (params: {
    label: string;
    icon: string;
    scheduledAt: string;
    reminderBeforeSeconds: number;
    escalation: CheckInEscalationBehavior;
    selectedContactIds: string[];
    templateId?: string;
  }) => Promise<void>;
}

const AddCheckInModal: React.FC<AddCheckInModalProps> = ({
  visible,
  onClose,
  template,
  contacts,
  onSchedule,
}) => {
  const [label, setLabel] = useState(template?.label || '');
  const [minutesFromNow, setMinutesFromNow] = useState(
    String(template?.defaultMinutes || 30)
  );
  const [selectedContactIds, setSelectedContactIds] = useState<string[]>(
    contacts.map((c) => c.id)
  );
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [triggerSOS, setTriggerSOS] = useState(false);
  const [loading, setLoading] = useState(false);

  // Reset when template changes
  useEffect(() => {
    setLabel(template?.label || '');
    setMinutesFromNow(String(template?.defaultMinutes || 30));
    setSelectedContactIds(contacts.map((c) => c.id));
    setReminderEnabled(true);
    setTriggerSOS(false);
  }, [template, contacts]);

  const toggleContact = (id: string) => {
    setSelectedContactIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSchedule = async () => {
    const mins = parseInt(minutesFromNow, 10);
    if (!label.trim()) {
      Alert.alert('Label Required', 'Please enter a name for this check-in.');
      return;
    }
    if (isNaN(mins) || mins < 1) {
      Alert.alert('Invalid Time', 'Please enter a valid number of minutes (minimum 1).');
      return;
    }
    if (selectedContactIds.length === 0) {
      Alert.alert('Select Contacts', 'Please select at least one trusted contact to alert.');
      return;
    }

    setLoading(true);
    try {
      const scheduledAt = new Date(Date.now() + mins * 60 * 1000).toISOString();
      await onSchedule({
        label: label.trim(),
        icon: template?.icon || '📍',
        scheduledAt,
        reminderBeforeSeconds: reminderEnabled ? 300 : 0, // 5-min pre-reminder
        escalation: {
          reminderAfterSeconds: 60,
          escalationTimeoutSeconds: 180,
          triggerSOSOnTimeout: triggerSOS,
        },
        selectedContactIds,
        templateId: template?.id,
      });
      onClose();
    } catch (err: any) {
      Alert.alert('Could Not Schedule', err?.message || 'An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={modalStyles.overlay}>
        <View style={modalStyles.sheet}>
          {/* Header */}
          <View style={modalStyles.headerRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              {template && TEMPLATE_ICONS[template.id]}
              <Text style={modalStyles.title}>{template?.label || 'Custom Check-In'}</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={modalStyles.closeBtn}>
              <X size={20} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Check-In Label */}
            <Text style={modalStyles.fieldLabel}>Check-In Name</Text>
            <TextInput
              style={modalStyles.input}
              value={label}
              onChangeText={setLabel}
              placeholder="e.g. Reached home safely"
              placeholderTextColor={Colors.textMuted}
            />

            {/* Time Selector */}
            <Text style={modalStyles.fieldLabel}>Due In (Minutes from now)</Text>
            <View style={modalStyles.minuteRow}>
              {[15, 30, 45, 60, 90].map((m) => (
                <TouchableOpacity
                  key={m}
                  style={[
                    modalStyles.minutePill,
                    minutesFromNow === String(m) && modalStyles.minutePillActive,
                  ]}
                  onPress={() => setMinutesFromNow(String(m))}
                >
                  <Text
                    style={[
                      modalStyles.minutePillText,
                      minutesFromNow === String(m) && modalStyles.minutePillTextActive,
                    ]}
                  >
                    {m}m
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <TextInput
              style={modalStyles.input}
              value={minutesFromNow}
              onChangeText={setMinutesFromNow}
              keyboardType="numeric"
              placeholder="Or enter custom minutes"
              placeholderTextColor={Colors.textMuted}
            />

            {/* Contacts */}
            <Text style={modalStyles.fieldLabel}>Alert These Contacts If No Response</Text>
            <View style={modalStyles.contactsList}>
              {contacts.length === 0 ? (
                <View style={modalStyles.noContactsBox}>
                  <Info size={16} color={Colors.textMuted} />
                  <Text style={modalStyles.noContactsText}>
                    Add trusted contacts in the Profile tab to enable escalation alerts.
                  </Text>
                </View>
              ) : (
                contacts.map((c) => {
                  const sel = selectedContactIds.includes(c.id);
                  return (
                    <TouchableOpacity
                      key={c.id}
                      style={[modalStyles.contactRow, sel && modalStyles.contactRowSelected]}
                      onPress={() => toggleContact(c.id)}
                    >
                      {sel ? (
                        <CheckSquare size={18} color={Colors.safeGreen} />
                      ) : (
                        <Square size={18} color={Colors.textMuted} />
                      )}
                      <View style={{ flex: 1 }}>
                        <Text style={modalStyles.contactName}>{c.name}</Text>
                        <Text style={modalStyles.contactSub}>
                          {c.phone} · {c.relationship}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })
              )}
            </View>

            {/* Options */}
            <Text style={modalStyles.fieldLabel}>Escalation Settings</Text>
            <View style={modalStyles.optionCard}>
              <View style={modalStyles.optionRow}>
                <Bell size={16} color={Colors.infoBlue} />
                <View style={{ flex: 1 }}>
                  <Text style={modalStyles.optionTitle}>5-Minute Pre-Reminder</Text>
                  <Text style={modalStyles.optionDesc}>
                    Remind you 5 minutes before your check-in is due
                  </Text>
                </View>
                <Switch
                  value={reminderEnabled}
                  onValueChange={setReminderEnabled}
                  trackColor={{ false: Colors.surfaceBorder, true: Colors.infoBlueMuted }}
                  thumbColor={reminderEnabled ? Colors.infoBlue : Colors.textMuted}
                />
              </View>

              <View style={[modalStyles.optionRow, { borderTopWidth: 1, borderTopColor: Colors.surfaceBorder, marginTop: 10, paddingTop: 10 }]}>
                <AlertTriangle size={16} color={Colors.warningAmber} />
                <View style={{ flex: 1 }}>
                  <Text style={modalStyles.optionTitle}>Trigger SOS on Timeout</Text>
                  <Text style={modalStyles.optionDesc}>
                    Auto-trigger emergency SOS if no response after 3 minutes (use carefully)
                  </Text>
                </View>
                <Switch
                  value={triggerSOS}
                  onValueChange={setTriggerSOS}
                  trackColor={{ false: Colors.surfaceBorder, true: 'rgba(239,68,68,0.3)' }}
                  thumbColor={triggerSOS ? Colors.emergencyRed : Colors.textMuted}
                />
              </View>
            </View>

            {/* Privacy Note */}
            <View style={modalStyles.privacyNote}>
              <Shield size={14} color={Colors.safeGreen} />
              <Text style={modalStyles.privacyText}>
                Check-ins are stored locally on your device. Contact alerts use
                your phone's messaging — no external server receives your schedule.
              </Text>
            </View>

            {/* CTA */}
            <TouchableOpacity
              style={[modalStyles.scheduleBtn, loading && { opacity: 0.7 }]}
              onPress={handleSchedule}
              disabled={loading}
              activeOpacity={0.85}
            >
              <Clock size={18} color={Colors.textLight} />
              <Text style={modalStyles.scheduleBtnText}>
                {loading ? 'Scheduling...' : 'Schedule Check-In'}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

// ─── Confirm Safe Modal ────────────────────────────────────────────────────────
interface ConfirmSafeModalProps {
  visible: boolean;
  checkIn: CheckIn | null;
  onConfirmSafe: () => void;
  onNeedHelp: () => void;
  onDismiss: () => void;
}

const ConfirmSafeModal: React.FC<ConfirmSafeModalProps> = ({
  visible,
  checkIn,
  onConfirmSafe,
  onNeedHelp,
  onDismiss,
}) => {
  const [countdown, setCountdown] = useState(180);

  useEffect(() => {
    if (!visible) { setCountdown(180); return; }
    const t = setInterval(() => setCountdown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [visible]);

  if (!checkIn) return null;

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={confirmStyles.overlay}>
        <View style={confirmStyles.card}>
          <View style={confirmStyles.iconCircle}>
            <Shield size={36} color={Colors.safeGreen} />
          </View>
          <Text style={confirmStyles.title}>Are You Safe?</Text>
          <Text style={confirmStyles.subtitle}>{checkIn.icon} {checkIn.label}</Text>
          <Text style={confirmStyles.desc}>
            Your scheduled check-in is due. Please confirm your safety status.
          </Text>

          <View style={confirmStyles.countdownPill}>
            <Clock size={14} color={countdown < 60 ? Colors.emergencyRed : Colors.warningAmber} />
            <Text
              style={[
                confirmStyles.countdownText,
                { color: countdown < 60 ? Colors.emergencyRed : Colors.warningAmber },
              ]}
            >
              Auto-escalates in {countdown}s
            </Text>
          </View>

          <View style={confirmStyles.buttons}>
            <TouchableOpacity
              style={confirmStyles.safeBtn}
              onPress={onConfirmSafe}
              activeOpacity={0.85}
            >
              <CheckCircle size={20} color={Colors.textLight} />
              <Text style={confirmStyles.safeBtnText}>Yes, I'm Safe</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={confirmStyles.helpBtn}
              onPress={onNeedHelp}
              activeOpacity={0.85}
            >
              <AlertTriangle size={20} color={Colors.textLight} />
              <Text style={confirmStyles.helpBtnText}>I Need Help</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity onPress={onDismiss} style={confirmStyles.dismissRow}>
            <Text style={confirmStyles.dismissText}>Dismiss (without confirming)</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

// ─── Main Check-In Screen ──────────────────────────────────────────────────────
export const CheckInScreen: React.FC = () => {
  const {
    contacts,
    pendingCheckIns,
    checkInHistory,
    scheduleCheckIn,
    confirmCheckInSafe,
    escalateCheckIn,
    deleteCheckIn,
    refreshCheckInHistory,
  } = useSafety();

  const [activeTab, setActiveTab] = useState<'active' | 'history'>('active');
  const [selectedTemplate, setSelectedTemplate] = useState<CheckInTemplate | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState<CheckIn | null>(null);
  const [tick, setTick] = useState(0);

  // Refresh countdown every 30 seconds
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 30000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    refreshCheckInHistory();
  }, []);

  const handleOpenTemplate = (tpl: CheckInTemplate) => {
    setSelectedTemplate(tpl);
    setShowAddModal(true);
  };

  const handleSchedule = useCallback(
    async (params: Parameters<typeof scheduleCheckIn>[0]) => {
      await scheduleCheckIn(params);
    },
    [scheduleCheckIn]
  );

  const handleDelete = (checkIn: CheckIn) => {
    Alert.alert(
      'Delete Check-In',
      `Remove "${checkIn.label}" scheduled for ${formatScheduledTime(checkIn.scheduledAt)}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteCheckIn(checkIn.id),
        },
      ]
    );
  };

  const statusColor = (status: CheckInHistoryItem['status']) => {
    switch (status) {
      case 'CONFIRMED_SAFE': return Colors.safeGreen;
      case 'ESCALATED': return Colors.emergencyRed;
      case 'MISSED': return Colors.warningAmber;
      default: return Colors.textMuted;
    }
  };

  const statusLabel = (status: CheckInHistoryItem['status']) => {
    switch (status) {
      case 'CONFIRMED_SAFE': return 'CONFIRMED SAFE';
      case 'ESCALATED': return 'ESCALATED';
      case 'MISSED': return 'MISSED';
      case 'CANCELLED': return 'CANCELLED';
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.headerArea}>
        <View style={styles.headerIconCircle}>
          <Clock size={22} color={Colors.tealAccent} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Safe Check-In System</Text>
          <Text style={styles.headerSub}>
            Schedule arrival confirmations with trusted contacts
          </Text>
        </View>
      </View>

      {/* Tab switcher */}
      <View style={styles.tabRow}>
        <TouchableOpacity
          style={[styles.tabBtn, activeTab === 'active' && styles.tabBtnActive]}
          onPress={() => setActiveTab('active')}
        >
          <Clock size={15} color={activeTab === 'active' ? Colors.tealAccent : Colors.textMuted} />
          <Text style={[styles.tabBtnText, activeTab === 'active' && styles.tabBtnTextActive]}>
            Scheduled ({pendingCheckIns.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, activeTab === 'history' && styles.tabBtnActive]}
          onPress={() => { setActiveTab('history'); refreshCheckInHistory(); }}
        >
          <History size={15} color={activeTab === 'history' ? Colors.tealAccent : Colors.textMuted} />
          <Text style={[styles.tabBtnText, activeTab === 'history' && styles.tabBtnTextActive]}>
            History ({checkInHistory.length})
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'active' ? (
        <>
          {/* Quick Template Picker */}
          <Text style={styles.sectionTitle}>Quick Check-In Templates</Text>
          <View style={styles.templateGrid}>
            {DEFAULT_CHECKIN_TEMPLATES.map((tpl) => (
              <TouchableOpacity
                key={tpl.id}
                style={[styles.templateCard, { borderColor: `${TEMPLATE_COLORS[tpl.id]}44` }]}
                onPress={() => handleOpenTemplate(tpl)}
                activeOpacity={0.8}
              >
                <View style={[styles.templateIconBox, { backgroundColor: TEMPLATE_BG[tpl.id] }]}>
                  {TEMPLATE_ICONS[tpl.id]}
                </View>
                <Text style={styles.templateLabel}>{tpl.label}</Text>
                <Text style={styles.templateDefault}>~{tpl.defaultMinutes} min</Text>
                <View style={styles.templateAddBtn}>
                  <Plus size={12} color={TEMPLATE_COLORS[tpl.id]} />
                </View>
              </TouchableOpacity>
            ))}
          </View>

          {/* Pending Check-Ins List */}
          <Text style={styles.sectionTitle}>
            Scheduled Check-Ins
          </Text>

          {pendingCheckIns.length === 0 ? (
            <View style={styles.emptyBox}>
              <Clock size={32} color={Colors.textMuted} />
              <Text style={styles.emptyTitle}>No Scheduled Check-Ins</Text>
              <Text style={styles.emptySub}>
                Tap a template above or use Custom to schedule a safety check-in.
                Your trusted contacts will be alerted if you don't respond.
              </Text>
            </View>
          ) : (
            <View style={styles.checkInList}>
              {pendingCheckIns.map((ci) => (
                <View key={ci.id} style={styles.checkInCard}>
                  <View style={styles.checkInTopRow}>
                    <Text style={styles.checkInIcon}>{ci.icon}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.checkInLabel}>{ci.label}</Text>
                      <Text style={styles.checkInTime}>
                        Due at {formatScheduledTime(ci.scheduledAt)} · {formatTimeUntil(ci.scheduledAt)}
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => handleDelete(ci)}
                      style={styles.deleteBtn}
                    >
                      <Trash2 size={16} color={Colors.textMuted} />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.checkInMeta}>
                    <View style={styles.metaPill}>
                      <Bell size={11} color={Colors.textMuted} />
                      <Text style={styles.metaText}>
                        Remind after 60s · Escalate after 3min
                      </Text>
                    </View>
                    {ci.escalation.triggerSOSOnTimeout && (
                      <View style={[styles.metaPill, { borderColor: 'rgba(239,68,68,0.3)', backgroundColor: 'rgba(239,68,68,0.08)' }]}>
                        <AlertTriangle size={11} color={Colors.emergencyRed} />
                        <Text style={[styles.metaText, { color: Colors.emergencyRed }]}>SOS on timeout</Text>
                      </View>
                    )}
                  </View>

                  <View style={styles.checkInActions}>
                    <TouchableOpacity
                      style={styles.confirmNowBtn}
                      onPress={() => setConfirmTarget(ci)}
                    >
                      <CheckCircle size={15} color={Colors.safeGreen} />
                      <Text style={styles.confirmNowBtnText}>Confirm Safe Now</Text>
                    </TouchableOpacity>
                    <Text style={styles.contactsCount}>
                      {ci.selectedContactIds.length} contact{ci.selectedContactIds.length !== 1 ? 's' : ''} linked
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Privacy Information Banner */}
          <View style={styles.privacyBanner}>
            <Shield size={16} color={Colors.tealAccent} />
            <View style={{ flex: 1 }}>
              <Text style={styles.privacyBannerTitle}>Privacy-First Design</Text>
              <Text style={styles.privacyBannerText}>
                All check-in data is stored locally on your device. No schedules
                are uploaded to servers. Contact alerts fire from your device only.
              </Text>
            </View>
          </View>
        </>
      ) : (
        /* History Tab */
        <View style={styles.historyList}>
          {checkInHistory.length === 0 ? (
            <View style={styles.emptyBox}>
              <History size={32} color={Colors.textMuted} />
              <Text style={styles.emptyTitle}>No Check-In History</Text>
              <Text style={styles.emptySub}>
                Completed check-ins will appear here with their status.
              </Text>
            </View>
          ) : (
            checkInHistory.map((item) => (
              <View key={item.id} style={styles.historyCard}>
                <View style={styles.historyTopRow}>
                  <Text style={styles.historyIcon}>{item.icon}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.historyLabel}>{item.label}</Text>
                    <Text style={styles.historyDate}>
                      {formatHistoryDate(item.scheduledAt)} at{' '}
                      {formatScheduledTime(item.scheduledAt)}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.historyBadge,
                      { backgroundColor: `${statusColor(item.status)}22` },
                    ]}
                  >
                    <Text style={[styles.historyBadgeText, { color: statusColor(item.status) }]}>
                      {statusLabel(item.status)}
                    </Text>
                  </View>
                </View>
                {item.respondedAt && (
                  <Text style={styles.historyRespondedAt}>
                    Responded: {formatScheduledTime(item.respondedAt)}
                  </Text>
                )}
                {item.escalationReason && (
                  <View style={styles.escalationNote}>
                    <AlertTriangle size={12} color={Colors.warningAmber} />
                    <Text style={styles.escalationNoteText}>
                      {item.escalationReason.replace(/_/g, ' ')}
                    </Text>
                  </View>
                )}
              </View>
            ))
          )}
        </View>
      )}

      {/* Add Check-In Modal */}
      <AddCheckInModal
        visible={showAddModal}
        onClose={() => { setShowAddModal(false); setSelectedTemplate(null); }}
        template={selectedTemplate || undefined}
        contacts={contacts}
        onSchedule={handleSchedule}
      />

      {/* Confirm Safe Modal (manual trigger from pending list) */}
      <ConfirmSafeModal
        visible={!!confirmTarget}
        checkIn={confirmTarget}
        onConfirmSafe={async () => {
          if (confirmTarget) await confirmCheckInSafe(confirmTarget.id);
          setConfirmTarget(null);
        }}
        onNeedHelp={async () => {
          if (confirmTarget) await escalateCheckIn(confirmTarget.id, 'USER_REQUESTED_HELP');
          setConfirmTarget(null);
        }}
        onDismiss={() => setConfirmTarget(null)}
      />
    </ScrollView>
  );
};

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.backgroundDark },
  contentContainer: { padding: Spacing.md, paddingBottom: 50 },

  headerArea: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm + 2,
    marginBottom: Spacing.md,
  },
  headerIconCircle: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: 'rgba(20,184,166,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 18, fontWeight: '800', color: Colors.textLight },
  headerSub: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },

  tabRow: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceDark,
    borderRadius: Radius.md,
    padding: 4,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: Radius.sm,
  },
  tabBtnActive: { backgroundColor: Colors.surfaceCard },
  tabBtnText: { fontSize: 12, fontWeight: '700', color: Colors.textMuted },
  tabBtnTextActive: { color: Colors.tealAccent },

  sectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: Spacing.sm,
    marginTop: 4,
  },

  templateGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  templateCard: {
    width: '48%',
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1.5,
    position: 'relative',
  },
  templateIconBox: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  templateLabel: { fontSize: 13, fontWeight: '700', color: Colors.textLight },
  templateDefault: { fontSize: 11, color: Colors.textMuted, marginTop: 2 },
  templateAddBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.surfaceDark,
    alignItems: 'center',
    justifyContent: 'center',
  },

  emptyBox: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    marginBottom: Spacing.md,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textLight,
    marginTop: 10,
  },
  emptySub: {
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },

  checkInList: { gap: 10, marginBottom: Spacing.md },
  checkInCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  checkInTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 8,
  },
  checkInIcon: { fontSize: 22, lineHeight: 26 },
  checkInLabel: { fontSize: 14, fontWeight: '700', color: Colors.textLight },
  checkInTime: { fontSize: 12, color: Colors.tealAccent, marginTop: 2, fontWeight: '600' },
  deleteBtn: { padding: 4 },
  checkInMeta: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.surfaceDark,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  metaText: { fontSize: 10, color: Colors.textMuted, fontWeight: '600' },
  checkInActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceBorder,
    paddingTop: 10,
  },
  confirmNowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.safeGreenMuted,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.3)',
  },
  confirmNowBtnText: { fontSize: 12, fontWeight: '700', color: Colors.safeGreen },
  contactsCount: { fontSize: 11, color: Colors.textMuted },

  privacyBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: 'rgba(20,184,166,0.1)',
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(20,184,166,0.25)',
    marginTop: 4,
  },
  privacyBannerTitle: { fontSize: 12, fontWeight: '800', color: Colors.tealAccent },
  privacyBannerText: {
    fontSize: 11,
    color: Colors.textSecondary,
    lineHeight: 16,
    marginTop: 2,
  },

  historyList: { gap: 10 },
  historyCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  historyTopRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  historyIcon: { fontSize: 20 },
  historyLabel: { fontSize: 13, fontWeight: '700', color: Colors.textLight },
  historyDate: { fontSize: 11, color: Colors.textSecondary, marginTop: 2 },
  historyBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
  },
  historyBadgeText: { fontSize: 9, fontWeight: '900', letterSpacing: 0.5 },
  historyRespondedAt: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 6,
    paddingLeft: 30,
  },
  escalationNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
    paddingLeft: 30,
  },
  escalationNoteText: { fontSize: 11, color: Colors.warningAmber, fontWeight: '600' },
});

// ─── Modal Styles ─────────────────────────────────────────────────────────────
const modalStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.surfaceCard,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    borderBottomWidth: 0,
    maxHeight: '90%',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  title: { fontSize: 17, fontWeight: '800', color: Colors.textLight },
  closeBtn: { padding: 6 },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginBottom: 6,
    marginTop: 4,
  },
  input: {
    backgroundColor: Colors.surfaceDark,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    color: Colors.textLight,
    fontSize: 14,
    marginBottom: Spacing.sm,
  },
  minuteRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 8,
  },
  minutePill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceDark,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    alignItems: 'center',
  },
  minutePillActive: {
    backgroundColor: 'rgba(20,184,166,0.15)',
    borderColor: Colors.tealAccent,
  },
  minutePillText: { fontSize: 12, fontWeight: '700', color: Colors.textMuted },
  minutePillTextActive: { color: Colors.tealAccent },
  contactsList: { gap: 6, marginBottom: Spacing.md },
  noContactsBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.surfaceDark,
    borderRadius: Radius.md,
    padding: Spacing.md,
  },
  noContactsText: { fontSize: 12, color: Colors.textMuted, flex: 1 },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.surfaceDark,
    padding: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  contactRowSelected: {
    borderColor: Colors.safeGreen,
    backgroundColor: 'rgba(16,185,129,0.08)',
  },
  contactName: { fontSize: 13, fontWeight: '700', color: Colors.textLight },
  contactSub: { fontSize: 11, color: Colors.textSecondary, marginTop: 2 },
  optionCard: {
    backgroundColor: Colors.surfaceDark,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    marginBottom: Spacing.md,
  },
  optionRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  optionTitle: { fontSize: 13, fontWeight: '700', color: Colors.textLight },
  optionDesc: { fontSize: 11, color: Colors.textSecondary, marginTop: 2, lineHeight: 15 },
  privacyNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: 'rgba(20,184,166,0.1)',
    borderRadius: Radius.md,
    padding: 10,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(20,184,166,0.25)',
  },
  privacyText: { fontSize: 11, color: Colors.textSecondary, flex: 1, lineHeight: 16 },
  scheduleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.tealAccent,
    borderRadius: Radius.md,
    paddingVertical: 14,
    marginBottom: 10,
  },
  scheduleBtnText: { fontSize: 15, fontWeight: '900', color: Colors.textLight },
});

// ─── Confirm Modal Styles ─────────────────────────────────────────────────────
const confirmStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  card: {
    width: '100%',
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: Colors.safeGreen,
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: Colors.safeGreenMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  title: { fontSize: 24, fontWeight: '900', color: Colors.textLight },
  subtitle: { fontSize: 16, fontWeight: '700', color: Colors.tealAccent, marginTop: 4 },
  desc: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: Spacing.sm,
    lineHeight: 18,
  },
  countdownPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(245,158,11,0.15)',
    borderRadius: Radius.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginTop: Spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.3)',
  },
  countdownText: { fontSize: 12, fontWeight: '800' },
  buttons: { width: '100%', gap: 10, marginTop: Spacing.lg },
  safeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.safeGreen,
    borderRadius: Radius.md,
    paddingVertical: 16,
  },
  safeBtnText: { fontSize: 16, fontWeight: '900', color: Colors.textLight },
  helpBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.emergencyRed,
    borderRadius: Radius.md,
    paddingVertical: 14,
  },
  helpBtnText: { fontSize: 15, fontWeight: '800', color: Colors.textLight },
  dismissRow: { marginTop: Spacing.md, padding: 8 },
  dismissText: { fontSize: 12, color: Colors.textMuted, textDecorationLine: 'underline' },
});

