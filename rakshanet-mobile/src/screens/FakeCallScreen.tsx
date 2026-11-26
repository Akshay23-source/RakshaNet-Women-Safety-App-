/**
 * FakeCallScreen.tsx
 *
 * Two-panel screen:
 *   1. FakeCallConfigPanel  — configure caller, delay, audio preset
 *   2. CountdownPanel       — live countdown before call triggers
 *
 * The actual incoming-call UI lives in IncomingCallScreen.tsx
 * and is shown as a full-screen Modal overlay from App.tsx.
 *
 * IMPORTANT: This screen clearly labels the feature as a simulation.
 * It never initiates a real phone call.
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
} from 'react-native';
import {
  Phone,
  PhoneOff,
  Clock,
  User,
  Volume2,
  VolumeX,
  ChevronRight,
  X,
  Play,
  Zap,
  Info,
  ShieldOff,
} from 'lucide-react-native';
import { Colors, Spacing, Radius } from '../theme';
import { useSafety } from '../context/SafetyContext';
import { FAKE_CALL_PRESETS } from '../services/fakeCallService';
import type { FakeCallConfig, FakeCallPreset } from '../types';

// ─── Preset Card ─────────────────────────────────────────────────────────────

interface PresetCardProps {
  preset: FakeCallPreset;
  isSelected: boolean;
  onSelect: () => void;
}

const PresetCard: React.FC<PresetCardProps> = ({ preset, isSelected, onSelect }) => (
  <TouchableOpacity
    style={[styles.presetCard, isSelected && { borderColor: preset.avatarColor, borderWidth: 2 }]}
    onPress={onSelect}
    activeOpacity={0.75}
  >
    <View style={[styles.presetAvatar, { backgroundColor: `${preset.avatarColor}25` }]}>
      <Text style={[styles.presetAvatarText, { color: preset.avatarColor }]}>
        {preset.callerInitials}
      </Text>
    </View>
    <Text style={styles.presetLabel}>{preset.label}</Text>
    {isSelected && (
      <View style={[styles.presetCheckDot, { backgroundColor: preset.avatarColor }]} />
    )}
  </TouchableOpacity>
);

// ─── Delay Selector ───────────────────────────────────────────────────────────

const DELAY_OPTIONS = [
  { label: 'Instant', seconds: 0 },
  { label: '5s', seconds: 5 },
  { label: '10s', seconds: 10 },
  { label: '20s', seconds: 20 },
  { label: '30s', seconds: 30 },
  { label: '60s', seconds: 60 },
];

interface DelaySelectorProps {
  selected: number;
  onChange: (s: number) => void;
}

const DelaySelector: React.FC<DelaySelectorProps> = ({ selected, onChange }) => (
  <View style={styles.delayRow}>
    {DELAY_OPTIONS.map((opt) => (
      <TouchableOpacity
        key={opt.seconds}
        style={[
          styles.delayBtn,
          selected === opt.seconds && styles.delayBtnActive,
        ]}
        onPress={() => onChange(opt.seconds)}
        activeOpacity={0.75}
      >
        <Text
          style={[
            styles.delayBtnText,
            selected === opt.seconds && styles.delayBtnTextActive,
          ]}
        >
          {opt.label}
        </Text>
      </TouchableOpacity>
    ))}
  </View>
);

// ─── Countdown Panel ─────────────────────────────────────────────────────────

interface CountdownPanelProps {
  remaining: number;
  callerName: string;
  avatarColor: string;
  initials: string;
  onCancel: () => void;
}

const CountdownPanel: React.FC<CountdownPanelProps> = ({
  remaining,
  callerName,
  avatarColor,
  initials,
  onCancel,
}) => (
  <View style={styles.countdownRoot}>
    <View style={styles.countdownCard}>
      <Text style={styles.countdownLabel}>Fake call arriving in…</Text>
      <View style={[styles.countdownRing, { borderColor: avatarColor }]}>
        <Text style={[styles.countdownNumber, { color: avatarColor }]}>{remaining}</Text>
      </View>
      <View style={[styles.countdownAvatar, { backgroundColor: `${avatarColor}20` }]}>
        <Text style={[styles.countdownAvatarText, { color: avatarColor }]}>{initials}</Text>
      </View>
      <Text style={styles.countdownCallerName}>{callerName}</Text>
      <Text style={styles.countdownNote}>
        A simulated incoming call will appear on this screen.{'\n'}
        No real call will be made.
      </Text>
      <TouchableOpacity style={styles.countdownCancelBtn} onPress={onCancel} activeOpacity={0.8}>
        <X size={16} color={Colors.emergencyRed} />
        <Text style={styles.countdownCancelText}>Cancel Fake Call</Text>
      </TouchableOpacity>
    </View>
  </View>
);

// ─── Main Screen ──────────────────────────────────────────────────────────────

export const FakeCallScreen: React.FC = () => {
  const { fakeCallSession, scheduleFakeCall, cancelFakeCall, savedFakeCallConfig } = useSafety();

  const [selectedPresetId, setSelectedPresetId] = useState<string>('preset_mom');
  const [callerName, setCallerName] = useState('Mom');
  const [delaySeconds, setDelaySeconds] = useState(5);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [isCustom, setIsCustom] = useState(false);

  // Sync from saved config on mount
  useEffect(() => {
    if (savedFakeCallConfig) {
      setCallerName(savedFakeCallConfig.callerName);
      setDelaySeconds(savedFakeCallConfig.delaySeconds);
    }
  }, [savedFakeCallConfig]);

  const handleSelectPreset = useCallback((preset: FakeCallPreset) => {
    setSelectedPresetId(preset.id);
    setCallerName(preset.callerName);
    setIsCustom(false);
  }, []);

  const handleSchedule = useCallback(() => {
    const preset = FAKE_CALL_PRESETS.find((p) => p.id === selectedPresetId);
    const config: FakeCallConfig = {
      callerName: callerName.trim() || 'Unknown',
      callerInitials: (callerName.trim()[0] || 'U').toUpperCase(),
      avatarColor: preset?.avatarColor ?? '#6366F1',
      phoneDisplay: preset?.phoneDisplay ?? '+91 XXXXX XXXXX',
      delaySeconds,
      audioScenario: audioEnabled ? (preset?.audioScenario ?? null) : null,
      repeatRinging: true,
    };
    scheduleFakeCall(config);
  }, [selectedPresetId, callerName, delaySeconds, audioEnabled, scheduleFakeCall]);

  // Show countdown overlay if session is in COUNTDOWN phase
  if (fakeCallSession?.phase === 'COUNTDOWN') {
    return (
      <CountdownPanel
        remaining={fakeCallSession.countdownRemaining ?? delaySeconds}
        callerName={fakeCallSession.config.callerName}
        avatarColor={fakeCallSession.config.avatarColor}
        initials={fakeCallSession.config.callerInitials}
        onCancel={cancelFakeCall}
      />
    );
  }

  // ── Render config UI ──────────────────────────────────────────────────────

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.headerCard}>
        <View style={styles.headerIcon}>
          <Phone size={22} color={Colors.infoBlue} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Fake Call</Text>
          <Text style={styles.headerDesc}>
            Trigger a realistic-looking incoming call to safely exit an uncomfortable situation.
          </Text>
        </View>
      </View>

      {/* Simulation notice */}
      <View style={styles.simulationNotice}>
        <ShieldOff size={12} color={Colors.infoBlue} />
        <Text style={styles.simulationNoticeText}>
          SIMULATED ONLY — This feature never makes real phone calls and does not
          interfere with emergency calling. Use real emergency numbers (112 / 1091)
          when in immediate danger.
        </Text>
      </View>

      {/* Quick Presets */}
      <Text style={styles.sectionLabel}>QUICK PRESETS</Text>
      <View style={styles.presetsGrid}>
        {FAKE_CALL_PRESETS.map((preset) => (
          <PresetCard
            key={preset.id}
            preset={preset}
            isSelected={selectedPresetId === preset.id && !isCustom}
            onSelect={() => handleSelectPreset(preset)}
          />
        ))}
      </View>

      {/* Custom Caller Name */}
      <Text style={styles.sectionLabel}>CALLER NAME</Text>
      <View style={styles.inputCard}>
        <User size={16} color={Colors.textMuted} />
        <TextInput
          style={styles.textInput}
          value={callerName}
          onChangeText={(t) => { setCallerName(t); setIsCustom(true); }}
          placeholder="Enter caller name…"
          placeholderTextColor={Colors.textMuted}
          maxLength={30}
        />
      </View>

      {/* Delay */}
      <Text style={styles.sectionLabel}>CALL DELAY</Text>
      <View style={styles.sectionCard}>
        <View style={styles.sectionCardHeader}>
          <Clock size={15} color={Colors.textSecondary} />
          <Text style={styles.sectionCardTitle}>Time before call rings</Text>
        </View>
        <DelaySelector selected={delaySeconds} onChange={setDelaySeconds} />
      </View>

      {/* Audio */}
      <Text style={styles.sectionLabel}>AUDIO SCENARIO</Text>
      <TouchableOpacity
        style={[styles.sectionCard, styles.audioToggleRow]}
        onPress={() => setAudioEnabled((v) => !v)}
        activeOpacity={0.8}
      >
        <View style={styles.sectionCardHeader}>
          {audioEnabled ? (
            <Volume2 size={15} color={Colors.tealAccent} />
          ) : (
            <VolumeX size={15} color={Colors.textMuted} />
          )}
          <View style={{ flex: 1 }}>
            <Text style={[styles.sectionCardTitle, audioEnabled && { color: Colors.tealAccent }]}>
              {audioEnabled ? 'Audio enabled' : 'Audio disabled (silent call)'}
            </Text>
            <Text style={styles.audioNote}>
              {audioEnabled
                ? 'Selected preset audio plays during the call. Requires audio files in assets/audio/.'
                : 'Call rings with device ringtone. No voice audio plays.'}
            </Text>
          </View>
        </View>
        <View
          style={[
            styles.togglePill,
            audioEnabled && { backgroundColor: Colors.tealAccent },
          ]}
        >
          <View style={[styles.toggleThumb, audioEnabled && styles.toggleThumbOn]} />
        </View>
      </TouchableOpacity>

      {audioEnabled && (
        <View style={styles.audioScenarioCard}>
          <Info size={12} color={Colors.warningAmber} />
          <Text style={styles.audioScenarioNote}>
            Audio scenario: "{FAKE_CALL_PRESETS.find((p) => p.id === selectedPresetId)?.audioLabel ?? 'Default scenario'}".{'\n'}
            To add real audio, place .mp3 files in assets/audio/ and wire them in fakeCallService.ts.
            Audio playback uses expo-audio (already installed).
          </Text>
        </View>
      )}

      {/* Call Preview */}
      <Text style={styles.sectionLabel}>PREVIEW</Text>
      <View style={styles.previewCard}>
        <View
          style={[
            styles.previewAvatar,
            {
              backgroundColor: `${
                FAKE_CALL_PRESETS.find((p) => p.id === selectedPresetId)?.avatarColor ?? '#6366F1'
              }20`,
            },
          ]}
        >
          <Text
            style={[
              styles.previewAvatarText,
              {
                color:
                  FAKE_CALL_PRESETS.find((p) => p.id === selectedPresetId)?.avatarColor ?? '#6366F1',
              },
            ]}
          >
            {(callerName.trim()[0] || 'U').toUpperCase()}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.previewName}>{callerName.trim() || 'Unknown'}</Text>
          <Text style={styles.previewPhone}>
            {FAKE_CALL_PRESETS.find((p) => p.id === selectedPresetId)?.phoneDisplay ??
              '+91 XXXXX XXXXX'}
          </Text>
          <Text style={styles.previewDelay}>
            Rings in: {delaySeconds === 0 ? 'Immediately' : `${delaySeconds} seconds`}
          </Text>
        </View>
        <View style={styles.previewSimBadge}>
          <Text style={styles.previewSimBadgeText}>SIM</Text>
        </View>
      </View>

      {/* Activate Button */}
      <TouchableOpacity style={styles.activateBtn} onPress={handleSchedule} activeOpacity={0.85}>
        <Play size={20} color={Colors.textLight} />
        <Text style={styles.activateBtnText}>
          {delaySeconds === 0 ? 'Trigger Fake Call Now' : `Start ${delaySeconds}s Countdown`}
        </Text>
      </TouchableOpacity>

      {/* Quick-fire 5s button */}
      <TouchableOpacity
        style={styles.quickFireBtn}
        onPress={() => {
          const preset = FAKE_CALL_PRESETS.find((p) => p.id === selectedPresetId)!;
          scheduleFakeCall({
            callerName: preset.callerName,
            callerInitials: preset.callerInitials,
            avatarColor: preset.avatarColor,
            phoneDisplay: preset.phoneDisplay,
            delaySeconds: 5,
            audioScenario: null,
            repeatRinging: true,
          });
        }}
        activeOpacity={0.8}
      >
        <Zap size={15} color={Colors.warningAmber} />
        <Text style={styles.quickFireText}>Quick — 5s fake call from {FAKE_CALL_PRESETS.find(p=>p.id===selectedPresetId)?.label ?? 'Mom'}</Text>
      </TouchableOpacity>

      <View style={{ height: 32 }} />
    </ScrollView>
  );
};

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.backgroundDark },
  contentContainer: { padding: Spacing.md, paddingBottom: 40 },

  headerCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(59,130,246,0.25)',
    marginBottom: Spacing.sm,
  },
  headerIcon: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: 'rgba(59,130,246,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 16, fontWeight: '800', color: Colors.textLight, marginBottom: 2 },
  headerDesc: { fontSize: 11, color: Colors.textSecondary, lineHeight: 16 },

  simulationNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    backgroundColor: 'rgba(59,130,246,0.07)',
    borderRadius: Radius.md,
    padding: 10,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(59,130,246,0.2)',
  },
  simulationNoticeText: { flex: 1, fontSize: 10, color: Colors.textSecondary, lineHeight: 15 },

  sectionLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 1,
    marginBottom: Spacing.sm,
    marginTop: Spacing.sm,
  },

  presetsGrid: { flexDirection: 'row', gap: Spacing.sm, marginBottom: 4 },
  presetCard: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.08)',
    gap: 4,
    position: 'relative',
  },
  presetAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetAvatarText: { fontSize: 18, fontWeight: '800' },
  presetLabel: { fontSize: 10, fontWeight: '700', color: Colors.textSecondary, textAlign: 'center' },
  presetCheckDot: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 8,
    height: 8,
    borderRadius: 4,
  },

  inputCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    marginBottom: 4,
  },
  textInput: { flex: 1, fontSize: 15, color: Colors.textLight, fontWeight: '600' },

  sectionCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: Spacing.md,
    marginBottom: 4,
  },
  sectionCardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  sectionCardTitle: { fontSize: 13, fontWeight: '700', color: Colors.textSecondary },

  delayRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  delayBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  delayBtnActive: { backgroundColor: Colors.infoBlue, borderColor: Colors.infoBlue },
  delayBtnText: { fontSize: 12, fontWeight: '700', color: Colors.textMuted },
  delayBtnTextActive: { color: Colors.textLight },

  audioToggleRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  audioNote: { fontSize: 10, color: Colors.textMuted, marginTop: 2, lineHeight: 14 },
  togglePill: {
    width: 42,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    padding: 3,
  },
  toggleThumb: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.textMuted,
  },
  toggleThumbOn: {
    backgroundColor: Colors.textLight,
    transform: [{ translateX: 18 }],
  },
  audioScenarioCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    backgroundColor: 'rgba(245,158,11,0.07)',
    borderRadius: Radius.md,
    padding: 10,
    marginBottom: 4,
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.2)',
  },
  audioScenarioNote: { flex: 1, fontSize: 10, color: Colors.warningAmber, lineHeight: 15 },

  previewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: Spacing.md,
    marginBottom: 4,
  },
  previewAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewAvatarText: { fontSize: 22, fontWeight: '800' },
  previewName: { fontSize: 15, fontWeight: '700', color: Colors.textLight },
  previewPhone: { fontSize: 11, color: Colors.textSecondary, marginTop: 1 },
  previewDelay: { fontSize: 10, color: Colors.infoBlue, marginTop: 3, fontWeight: '600' },
  previewSimBadge: {
    backgroundColor: 'rgba(99,102,241,0.15)',
    borderRadius: Radius.sm,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: 'rgba(99,102,241,0.3)',
  },
  previewSimBadgeText: { fontSize: 9, fontWeight: '900', color: '#818CF8', letterSpacing: 0.5 },

  activateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: Colors.infoBlue,
    borderRadius: Radius.lg,
    paddingVertical: 16,
    marginTop: Spacing.md,
    shadowColor: Colors.infoBlue,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 6,
  },
  activateBtnText: { fontSize: 16, fontWeight: '800', color: Colors.textLight },

  quickFireBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(245,158,11,0.1)',
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: 'rgba(245,158,11,0.35)',
    paddingVertical: 11,
    marginTop: Spacing.sm,
  },
  quickFireText: { fontSize: 12, fontWeight: '700', color: Colors.warningAmber },

  // ── Countdown Panel styles ──
  countdownRoot: {
    flex: 1,
    backgroundColor: Colors.backgroundDark,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  countdownCard: {
    width: '100%',
    backgroundColor: Colors.surfaceCard,
    borderRadius: 24,
    padding: Spacing.xl ?? 28,
    alignItems: 'center',
    gap: Spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  countdownLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  countdownRing: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countdownNumber: { fontSize: 44, fontWeight: '900' },
  countdownAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countdownAvatarText: { fontSize: 28, fontWeight: '800' },
  countdownCallerName: { fontSize: 20, fontWeight: '800', color: Colors.textLight },
  countdownNote: {
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
  },
  countdownCancelBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(239,68,68,0.1)',
    borderWidth: 1.5,
    borderColor: 'rgba(239,68,68,0.35)',
    marginTop: 4,
  },
  countdownCancelText: { fontSize: 13, fontWeight: '700', color: Colors.emergencyRed },
});

