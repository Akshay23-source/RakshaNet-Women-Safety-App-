import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
} from 'react-native';
import {
  Battery,
  BatteryCharging,
  BatteryFull,
  BatteryLow,
  BatteryWarning,
  MapPin,
  Zap,
  ZapOff,
  ShieldCheck,
  AlertTriangle,
  Info,
  ChevronRight,
  Navigation,
  RefreshCw,
} from 'lucide-react-native';
import { Colors, Spacing, Radius } from '../theme';
import { useSafety } from '../context/SafetyContext';
import {
  DEFAULT_BATTERY_THRESHOLDS,
  BatteryThresholds,
  BatteryWarningLevel,
} from '../services/batterySafetyService';

// ─── Battery level icon selector ─────────────────────────────────────────────

function BatteryIcon({
  level,
  isCharging,
  size = 24,
  color,
}: {
  level: number | null;
  isCharging: boolean;
  size?: number;
  color: string;
}) {
  if (isCharging) return <BatteryCharging size={size} color={color} />;
  if (level === null) return <Battery size={size} color={color} />;
  if (level <= 5) return <BatteryWarning size={size} color={color} />;
  if (level <= 20) return <BatteryLow size={size} color={color} />;
  if (level >= 90) return <BatteryFull size={size} color={color} />;
  return <Battery size={size} color={color} />;
}

// ─── Threshold stepper ────────────────────────────────────────────────────────

function ThresholdRow({
  label,
  sublabel,
  value,
  onDecrement,
  onIncrement,
  min,
  max,
  accentColor,
}: {
  label: string;
  sublabel: string;
  value: number;
  onDecrement: () => void;
  onIncrement: () => void;
  min: number;
  max: number;
  accentColor: string;
}) {
  return (
    <View style={styles.thresholdRow}>
      <View style={styles.thresholdLabels}>
        <Text style={styles.thresholdLabel}>{label}</Text>
        <Text style={styles.thresholdSublabel}>{sublabel}</Text>
      </View>
      <View style={styles.thresholdStepper}>
        <TouchableOpacity
          style={[styles.stepBtn, value <= min && styles.stepBtnDisabled]}
          onPress={onDecrement}
          disabled={value <= min}
          activeOpacity={0.7}
        >
          <Text style={[styles.stepBtnText, { color: value <= min ? Colors.textMuted : accentColor }]}>−</Text>
        </TouchableOpacity>
        <View style={[styles.stepValue, { borderColor: accentColor }]}>
          <Text style={[styles.stepValueText, { color: accentColor }]}>{value}%</Text>
        </View>
        <TouchableOpacity
          style={[styles.stepBtn, value >= max && styles.stepBtnDisabled]}
          onPress={onIncrement}
          disabled={value >= max}
          activeOpacity={0.7}
        >
          <Text style={[styles.stepBtnText, { color: value >= max ? Colors.textMuted : accentColor }]}>+</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ─── Main Screen ─────────────────────────────────────────────────────────────

export const BatterySafetyScreen: React.FC = () => {
  const {
    battery,
    batterySafetyState,
    activateBatterySavingsMode,
    deactivateBatterySavingsMode,
    updateBatteryThresholds,
    resetBatteryThresholds,
    acknowledgeWarning,
    saveCurrentLocation,
    currentLocation,
    activeJourney,
    activeRide,
    activeSOS,
  } = useSafety();

  const [localThresholds, setLocalThresholds] = useState<BatteryThresholds>(
    batterySafetyState.thresholds
  );
  const [thresholdsChanged, setThresholdsChanged] = useState(false);

  const isAnySessionActive = !!activeJourney || !!activeRide || !!activeSOS;

  // ─── Derived visual state ─────────────────────────────────────────────────

  const level = batterySafetyState.level ?? battery.level;
  const isCharging = battery.isCharging;
  const isNativeAvailable = batterySafetyState.isNativeBatteryAvailable;

  const getBatteryColor = (): string => {
    if (isCharging) return Colors.safeGreen;
    if (level === null) return Colors.textMuted;
    if (level <= 5) return Colors.emergencyRed;
    if (level <= 10) return '#F97316'; // orange
    if (level <= 20) return Colors.warningAmber;
    return Colors.safeGreen;
  };

  const getWarningLevelColor = (wl: BatteryWarningLevel | null): string => {
    if (!wl) return Colors.safeGreen;
    if (wl === 'CRITICAL') return Colors.emergencyRed;
    if (wl === 'LOW') return '#F97316';
    return Colors.warningAmber;
  };

  const batteryColor = getBatteryColor();
  const warningColor = getWarningLevelColor(batterySafetyState.warningLevel);

  // ─── Threshold stepper helpers ────────────────────────────────────────────

  const stepThreshold = useCallback(
    (key: keyof BatteryThresholds, delta: number) => {
      setLocalThresholds((prev) => {
        const next = { ...prev, [key]: Math.min(100, Math.max(1, prev[key] + delta)) };
        // Enforce ordering: critical < low < moderate
        if (key === 'critical' && next.critical >= next.low) next.low = next.critical + 5;
        if (key === 'low' && next.low >= next.moderate) next.moderate = next.low + 5;
        if (key === 'moderate' && next.moderate <= next.low) next.low = next.moderate - 5;
        if (key === 'low' && next.low <= next.critical) next.critical = next.low - 5;
        return next;
      });
      setThresholdsChanged(true);
    },
    []
  );

  const handleSaveThresholds = async () => {
    await updateBatteryThresholds(localThresholds);
    setThresholdsChanged(false);
    Alert.alert('Saved', 'Battery warning thresholds updated.');
  };

  const handleResetThresholds = async () => {
    setLocalThresholds({ ...DEFAULT_BATTERY_THRESHOLDS });
    setThresholdsChanged(false);
    await resetBatteryThresholds();
    Alert.alert('Reset', 'Thresholds restored to defaults (20%, 10%, 5%).');
  };

  const handleSaveLocation = async () => {
    if (!currentLocation) {
      Alert.alert('No Location', 'Current location is not available yet.');
      return;
    }
    await saveCurrentLocation();
    Alert.alert(
      'Location Saved',
      `Your current location has been saved locally and will be accessible even if the app is closed.`
    );
  };

  const handleToggleSavingsMode = async () => {
    if (batterySafetyState.isSavingsModeActive) {
      await deactivateBatterySavingsMode();
    } else {
      Alert.alert(
        'Enable Battery Safety Mode?',
        'This will:\n\n• Reduce GPS polling interval to conserve battery\n• Preserve SOS and emergency functionality\n• Save your current location immediately\n\nEmergency features will NOT be affected.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Enable',
            onPress: async () => {
              await saveCurrentLocation();
              await activateBatterySavingsMode();
            },
          },
        ]
      );
    }
  };

  // ─── Battery level bar ───────────────────────────────────────────────────

  const barWidth = level !== null ? `${Math.max(2, level)}%` as const : '0%';

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      {/* ── Header ── */}
      <View style={styles.header}>
        <BatteryIcon level={level} isCharging={isCharging} size={28} color={batteryColor} />
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Battery Safety</Text>
          <Text style={styles.headerSub}>
            Emergency protection during low battery
          </Text>
        </View>
      </View>

      {/* ── Platform Unavailable Notice ── */}
      {!isNativeAvailable && (
        <View style={styles.unavailableNotice}>
          <Info size={16} color={Colors.infoBlue} />
          <Text style={styles.unavailableText}>
            Battery level information is not available on this platform. All safety
            features remain fully active regardless of battery status.
          </Text>
        </View>
      )}

      {/* ── Live Battery Status Card ── */}
      {isNativeAvailable && (
        <View style={[styles.statusCard, { borderColor: batteryColor + '55' }]}>
          <View style={styles.statusCardTop}>
            <BatteryIcon level={level} isCharging={isCharging} size={36} color={batteryColor} />
            <View style={styles.statusCardInfo}>
              <Text style={[styles.levelText, { color: batteryColor }]}>
                {level !== null ? `${level}%` : 'Unknown'}
              </Text>
              <Text style={styles.chargingLabel}>
                {isCharging
                  ? '⚡ Charging'
                  : batterySafetyState.warningLevel === 'CRITICAL'
                  ? '🔴 Critical — activate savings mode now'
                  : batterySafetyState.warningLevel === 'LOW'
                  ? '🟠 Low — savings mode recommended'
                  : batterySafetyState.warningLevel === 'MODERATE'
                  ? '🟡 Moderate — consider charging'
                  : '✅ Battery OK'}
              </Text>
            </View>
          </View>

          {/* Battery bar */}
          <View style={styles.batteryBarTrack}>
            <View
              style={[
                styles.batteryBarFill,
                { width: barWidth, backgroundColor: batteryColor },
              ]}
            />
          </View>

          {/* Threshold markers */}
          <View style={styles.markerRow}>
            <Text style={[styles.markerLabel, { left: `${localThresholds.critical}%` as any }]}>
              {localThresholds.critical}%
            </Text>
            <Text style={[styles.markerLabel, { left: `${localThresholds.low}%` as any }]}>
              {localThresholds.low}%
            </Text>
            <Text style={[styles.markerLabel, { left: `${localThresholds.moderate}%` as any }]}>
              {localThresholds.moderate}%
            </Text>
          </View>
        </View>
      )}

      {/* ── Active Session Warning Banner ── */}
      {isAnySessionActive && batterySafetyState.warningLevel && !isCharging && (
        <View style={[styles.warningBanner, { borderColor: warningColor + '88', backgroundColor: warningColor + '18' }]}>
          <BatteryWarning size={20} color={warningColor} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.warningBannerTitle, { color: warningColor }]}>
              {batterySafetyState.warningLevel === 'CRITICAL'
                ? 'Critical Battery During Active Session'
                : batterySafetyState.warningLevel === 'LOW'
                ? 'Low Battery During Active Session'
                : 'Battery Advisory During Active Session'}
            </Text>
            <Text style={styles.warningBannerSub}>
              {batterySafetyState.warningLevel === 'CRITICAL'
                ? 'Enable Battery Safety Mode immediately to preserve emergency tracking.'
                : 'Consider enabling Battery Safety Mode to extend your session.'}
            </Text>
          </View>
        </View>
      )}

      {/* ── Battery Safety Mode Toggle ── */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Battery Safety Mode</Text>

        <View style={[
          styles.savingsModeCard,
          batterySafetyState.isSavingsModeActive && styles.savingsModeCardActive,
        ]}>
          <View style={styles.savingsModeLeft}>
            {batterySafetyState.isSavingsModeActive ? (
              <Zap size={24} color={Colors.warningAmber} />
            ) : (
              <ZapOff size={24} color={Colors.textMuted} />
            )}
            <View style={{ flex: 1 }}>
              <Text style={[
                styles.savingsModeTitle,
                batterySafetyState.isSavingsModeActive && { color: Colors.warningAmber },
              ]}>
                {batterySafetyState.isSavingsModeActive ? 'Active — Savings Mode ON' : 'Inactive'}
              </Text>
              <Text style={styles.savingsModeDesc}>
                {batterySafetyState.isSavingsModeActive
                  ? `GPS interval extended to ${Math.round(45 / 60)} min 45s. SOS fully preserved.`
                  : 'Activate to reduce background GPS polling and extend battery life.'}
              </Text>
            </View>
          </View>
          <Switch
            value={batterySafetyState.isSavingsModeActive}
            onValueChange={handleToggleSavingsMode}
            trackColor={{ false: Colors.surfaceBorder, true: Colors.warningAmber + 'AA' }}
            thumbColor={batterySafetyState.isSavingsModeActive ? Colors.warningAmber : Colors.textMuted}
          />
        </View>

        {/* What's preserved notice */}
        <View style={styles.preservedCard}>
          <ShieldCheck size={16} color={Colors.safeGreen} />
          <Text style={styles.preservedText}>
            <Text style={{ color: Colors.safeGreen, fontWeight: '700' }}>Always preserved: </Text>
            SOS alerts, emergency calls, live location during active SOS, and all emergency contacts.
          </Text>
        </View>

        {/* What's reduced notice */}
        {batterySafetyState.isSavingsModeActive && (
          <View style={styles.reducedCard}>
            <Info size={16} color={Colors.infoBlue} />
            <Text style={styles.reducedText}>
              <Text style={{ color: Colors.infoBlue, fontWeight: '700' }}>Reduced: </Text>
              Background GPS poll interval · Non-urgent location updates · Journey deviation checks.
            </Text>
          </View>
        )}
      </View>

      {/* ── Location Preservation ── */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Location Preservation</Text>

        <View style={styles.locationCard}>
          <View style={styles.locationCardTop}>
            <MapPin size={18} color={Colors.infoBlue} />
            <Text style={styles.locationCardTitle}>Last Saved Location</Text>
          </View>

          {batterySafetyState.lastKnownLocation ? (
            <View style={styles.locationCoords}>
              <Text style={styles.coordsText}>
                {batterySafetyState.lastKnownLocation.latitude.toFixed(5)},{' '}
                {batterySafetyState.lastKnownLocation.longitude.toFixed(5)}
              </Text>
              {batterySafetyState.lastSavedAt && (
                <Text style={styles.savedAtText}>
                  Saved at {new Date(batterySafetyState.lastSavedAt).toLocaleTimeString()}
                </Text>
              )}
            </View>
          ) : (
            <Text style={styles.noLocationText}>
              No location saved yet. Tap the button below to save your current position.
            </Text>
          )}

          <TouchableOpacity
            style={styles.saveLocationBtn}
            onPress={handleSaveLocation}
            activeOpacity={0.8}
          >
            <Navigation size={16} color={Colors.textLight} />
            <Text style={styles.saveLocationBtnText}>Save Current Location Now</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.locationHint}>
          In Battery Safety Mode, your location is saved to local storage automatically.
          This allows emergency contacts to access your last known position even if the
          app is closed by the operating system.
        </Text>
      </View>

      {/* ── Active Session Status ── */}
      {isAnySessionActive && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Active Safety Sessions</Text>
          {activeJourney && (
            <View style={[styles.sessionPill, { borderColor: Colors.infoBlue + '55' }]}>
              <Navigation size={14} color={Colors.infoBlue} />
              <Text style={styles.sessionPillText}>
                Journey active → {activeJourney.destinationName}
              </Text>
            </View>
          )}
          {activeRide && (
            <View style={[styles.sessionPill, { borderColor: Colors.safeGreen + '55' }]}>
              <Navigation size={14} color={Colors.safeGreen} />
              <Text style={[styles.sessionPillText, { color: Colors.safeGreen }]}>
                Ride active → {activeRide.vehicleNumber} ({activeRide.vehicleType})
              </Text>
            </View>
          )}
          {activeSOS && (
            <View style={[styles.sessionPill, { borderColor: Colors.emergencyRed + '55' }]}>
              <AlertTriangle size={14} color={Colors.emergencyRed} />
              <Text style={[styles.sessionPillText, { color: Colors.emergencyRed }]}>
                SOS active — full power preserved
              </Text>
            </View>
          )}
        </View>
      )}

      {/* ── Threshold Configuration ── */}
      {isNativeAvailable && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Warning Thresholds</Text>
          <Text style={styles.sectionSubtitle}>
            Warnings only fire during active safety sessions (journey, ride, or SOS).
          </Text>

          <View style={styles.thresholdsCard}>
            <ThresholdRow
              label="🟡 Moderate Advisory"
              sublabel="First advisory — recommend charging"
              value={localThresholds.moderate}
              onDecrement={() => stepThreshold('moderate', -5)}
              onIncrement={() => stepThreshold('moderate', 5)}
              min={localThresholds.low + 5}
              max={50}
              accentColor={Colors.warningAmber}
            />
            <View style={styles.thresholdDivider} />
            <ThresholdRow
              label="🟠 Low — Savings Recommended"
              sublabel="Savings mode recommended"
              value={localThresholds.low}
              onDecrement={() => stepThreshold('low', -5)}
              onIncrement={() => stepThreshold('low', 5)}
              min={localThresholds.critical + 5}
              max={localThresholds.moderate - 5}
              accentColor={'#F97316'}
            />
            <View style={styles.thresholdDivider} />
            <ThresholdRow
              label="🔴 Critical — Maximum Savings"
              sublabel="Immediate savings mode"
              value={localThresholds.critical}
              onDecrement={() => stepThreshold('critical', -1)}
              onIncrement={() => stepThreshold('critical', 1)}
              min={1}
              max={localThresholds.low - 5}
              accentColor={Colors.emergencyRed}
            />
          </View>

          {thresholdsChanged && (
            <TouchableOpacity
              style={styles.saveThresholdsBtn}
              onPress={handleSaveThresholds}
              activeOpacity={0.85}
            >
              <Text style={styles.saveThresholdsBtnText}>Save Thresholds</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.resetBtn}
            onPress={handleResetThresholds}
            activeOpacity={0.75}
          >
            <RefreshCw size={14} color={Colors.textSecondary} />
            <Text style={styles.resetBtnText}>Reset to Defaults (20%, 10%, 5%)</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* ── Info Notice ── */}
      <View style={styles.infoNotice}>
        <Info size={15} color={Colors.textMuted} />
        <Text style={styles.infoNoticeText}>
          RakshaNet reads battery level directly from your device OS via expo-battery.
          No readings are simulated or estimated. If your device does not expose battery
          information, this is clearly shown and all safety features remain fully active.
        </Text>
      </View>
    </ScrollView>
  );
};

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.backgroundDark,
  },
  contentContainer: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: 48,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.textLight,
    letterSpacing: -0.3,
  },
  headerSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },

  // Platform unavailable
  unavailableNotice: {
    flexDirection: 'row',
    gap: Spacing.sm,
    backgroundColor: Colors.infoBlueMuted,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.infoBlue + '44',
    padding: Spacing.md,
    marginBottom: Spacing.md,
    alignItems: 'flex-start',
  },
  unavailableText: {
    flex: 1,
    fontSize: 13,
    color: Colors.textLight,
    lineHeight: 20,
  },

  // Status card
  statusCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    gap: Spacing.sm,
  },
  statusCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  statusCardInfo: {
    flex: 1,
  },
  levelText: {
    fontSize: 36,
    fontWeight: '800',
    letterSpacing: -1,
  },
  chargingLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  batteryBarTrack: {
    height: 8,
    backgroundColor: Colors.surfaceBorder,
    borderRadius: Radius.full,
    overflow: 'hidden',
    marginTop: 4,
  },
  batteryBarFill: {
    height: 8,
    borderRadius: Radius.full,
  },
  markerRow: {
    flexDirection: 'row',
    position: 'relative',
    height: 16,
    marginTop: 2,
  },
  markerLabel: {
    position: 'absolute',
    fontSize: 9,
    color: Colors.textMuted,
    fontWeight: '600',
  },

  // Warning banner
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  warningBannerTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 3,
  },
  warningBannerSub: {
    fontSize: 11,
    color: Colors.textSecondary,
    lineHeight: 17,
  },

  // Section
  section: {
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: Spacing.sm,
  },
  sectionSubtitle: {
    fontSize: 11,
    color: Colors.textMuted,
    marginBottom: Spacing.sm,
    marginTop: -4,
    lineHeight: 16,
  },

  // Savings mode
  savingsModeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.surfaceBorder,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  savingsModeCardActive: {
    borderColor: Colors.warningAmber + '88',
    backgroundColor: 'rgba(245, 158, 11, 0.07)',
  },
  savingsModeLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1,
  },
  savingsModeTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textLight,
    marginBottom: 2,
  },
  savingsModeDesc: {
    fontSize: 11,
    color: Colors.textSecondary,
    lineHeight: 16,
  },

  // Preserved / reduced notices
  preservedCard: {
    flexDirection: 'row',
    gap: Spacing.sm,
    backgroundColor: Colors.safeGreenMuted,
    borderRadius: Radius.sm,
    padding: Spacing.sm + 4,
    alignItems: 'flex-start',
    marginBottom: Spacing.sm,
  },
  preservedText: {
    flex: 1,
    fontSize: 12,
    color: Colors.textLight,
    lineHeight: 18,
  },
  reducedCard: {
    flexDirection: 'row',
    gap: Spacing.sm,
    backgroundColor: Colors.infoBlueMuted,
    borderRadius: Radius.sm,
    padding: Spacing.sm + 4,
    alignItems: 'flex-start',
  },
  reducedText: {
    flex: 1,
    fontSize: 12,
    color: Colors.textLight,
    lineHeight: 18,
  },

  // Location
  locationCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    padding: Spacing.md,
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  locationCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  locationCardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textLight,
  },
  locationCoords: {
    backgroundColor: Colors.backgroundDark,
    borderRadius: Radius.sm,
    padding: Spacing.sm,
  },
  coordsText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.infoBlue,
    fontVariant: ['tabular-nums'],
  },
  savedAtText: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 4,
  },
  noLocationText: {
    fontSize: 12,
    color: Colors.textMuted,
    lineHeight: 18,
  },
  saveLocationBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.infoBlue,
    borderRadius: Radius.md,
    paddingVertical: 11,
    marginTop: 4,
  },
  saveLocationBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textLight,
  },
  locationHint: {
    fontSize: 11,
    color: Colors.textMuted,
    lineHeight: 17,
  },

  // Active session pills
  sessionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.sm,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: Spacing.sm + 4,
    marginBottom: 6,
  },
  sessionPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.infoBlue,
  },

  // Thresholds
  thresholdsCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    overflow: 'hidden',
    marginBottom: Spacing.sm,
  },
  thresholdRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  thresholdLabels: {
    flex: 1,
  },
  thresholdLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textLight,
  },
  thresholdSublabel: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  thresholdStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    backgroundColor: Colors.backgroundDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnDisabled: {
    opacity: 0.4,
  },
  stepBtnText: {
    fontSize: 20,
    fontWeight: '300',
    lineHeight: 24,
  },
  stepValue: {
    minWidth: 52,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: Radius.sm,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  stepValueText: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  thresholdDivider: {
    height: 1,
    backgroundColor: Colors.surfaceBorder,
    marginHorizontal: Spacing.md,
  },
  saveThresholdsBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    paddingVertical: 13,
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  saveThresholdsBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textLight,
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: 10,
  },
  resetBtnText: {
    fontSize: 12,
    color: Colors.textSecondary,
  },

  // Info notice
  infoNotice: {
    flexDirection: 'row',
    gap: Spacing.sm,
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.md,
    padding: Spacing.md,
    alignItems: 'flex-start',
    marginBottom: Spacing.sm,
  },
  infoNoticeText: {
    flex: 1,
    fontSize: 11,
    color: Colors.textMuted,
    lineHeight: 17,
  },
});

