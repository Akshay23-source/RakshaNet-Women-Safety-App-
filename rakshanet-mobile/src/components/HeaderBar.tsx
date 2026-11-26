import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Shield, Battery, BatteryCharging, Radio, Globe, Eye, WifiOff, ShieldCheck, Building2 } from 'lucide-react-native';
import { Colors, Spacing, Radius } from '../theme';
import { useSafety } from '../context/SafetyContext';
import { useAccessibility } from '../context/AccessibilityContext';

interface HeaderBarProps {
  onOpenSOSModal?: () => void;
  onOpenLanguageModal?: () => void;
  onOpenAccessibilityModal?: () => void;
  onOpenOfflineHub?: () => void;
  onOpenPrivacyModal?: () => void;
  onOpenGovernmentPortal?: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  onOpenLanguageModal,
  onOpenAccessibilityModal,
  onOpenOfflineHub,
  onOpenPrivacyModal,
  onOpenGovernmentPortal,
}) => {
  const { battery, appMode, setAppMode, isTrackingActive, activeSOS } = useSafety();
  const { theme, scaleFontSize } = useAccessibility();

  const getBatteryColor = () => {
    if (battery.level > 50) return Colors.safeGreen;
    if (battery.level > 20) return Colors.warningAmber;
    return Colors.emergencyRed;
  };

  return (
    <View style={styles.container}>
      {/* Brand & Logo */}
      <View style={styles.brandRow}>
        <View style={styles.logoBadge}>
          <Shield size={20} color={Colors.textLight} />
        </View>
        <View>
          <Text style={styles.brandTitle}>RakshaNet</Text>
          <Text style={styles.brandSubtitle}>Personal Safety Network</Text>
        </View>
      </View>

      {/* Right Controls: Tracking, Battery, Mode */}
      <View style={styles.actionsRow}>
        {/* Tracking indicator */}
        {isTrackingActive && (
          <View style={[styles.trackingPill, activeSOS ? styles.trackingSOS : styles.trackingSafe]}>
            <Radio size={12} color={activeSOS ? Colors.emergencyRed : Colors.safeGreen} />
            <Text style={[styles.trackingText, { color: activeSOS ? Colors.emergencyRed : Colors.safeGreen }]}>
              {activeSOS ? 'SOS LIVE' : 'TRACKING'}
            </Text>
          </View>
        )}

        {/* Battery Indicator */}
        <View style={styles.batteryBadge}>
          {battery.isCharging ? (
            <BatteryCharging size={14} color={getBatteryColor()} />
          ) : (
            <Battery size={14} color={getBatteryColor()} />
          )}
          <Text style={[styles.batteryText, { color: getBatteryColor() }]}>{battery.level}%</Text>
        </View>

        {/* Mode Toggle Pill */}
        <TouchableOpacity
          style={[styles.modeToggle, appMode === 'production' ? styles.prodMode : styles.demoMode]}
          onPress={() => setAppMode(appMode === 'production' ? 'demo' : 'production')}
          activeOpacity={0.8}
        >
          <Text style={[styles.modeText, { color: appMode === 'production' ? '#10B981' : '#F59E0B' }]}>
            {appMode === 'production' ? 'PROD' : 'DEMO'}
          </Text>
        </TouchableOpacity>

        {/* Government & Institutional Portal Button */}
        {onOpenGovernmentPortal && (
          <TouchableOpacity
            style={styles.iconButton}
            onPress={onOpenGovernmentPortal}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Open Government & Institutional Portal"
          >
            <Building2 size={16} color={Colors.infoBlue} />
          </TouchableOpacity>
        )}

        {/* Privacy & Governance Dashboard Button */}
        {onOpenPrivacyModal && (
          <TouchableOpacity
            style={styles.iconButton}
            onPress={onOpenPrivacyModal}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Open Privacy and Data Governance Settings"
          >
            <ShieldCheck size={16} color={Colors.safeGreen} />
          </TouchableOpacity>
        )}

        {/* Offline Emergency Hub Button */}
        {onOpenOfflineHub && (
          <TouchableOpacity
            style={[styles.iconButton, { backgroundColor: 'rgba(239, 68, 68, 0.15)', borderColor: theme.primaryRed }]}
            onPress={onOpenOfflineHub}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Open Offline Emergency Infrastructure Hub"
          >
            <WifiOff size={16} color={theme.primaryRed} />
          </TouchableOpacity>
        )}

        {/* Language Selection Button */}
        {onOpenLanguageModal && (
          <TouchableOpacity
            style={styles.iconButton}
            onPress={onOpenLanguageModal}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Select Application Language"
          >
            <Globe size={16} color={Colors.textLight} />
          </TouchableOpacity>
        )}

        {/* Accessibility Settings Button */}
        {onOpenAccessibilityModal && (
          <TouchableOpacity
            style={styles.iconButton}
            onPress={onOpenAccessibilityModal}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Open Accessibility and Inclusivity Settings"
          >
            <Eye size={16} color={Colors.textLight} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 4,
    backgroundColor: Colors.backgroundDark,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  logoBadge: {
    width: 36,
    height: 36,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
    elevation: 4,
  },
  brandTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textLight,
    letterSpacing: -0.3,
  },
  brandSubtitle: {
    fontSize: 10,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs + 2,
  },
  trackingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  trackingSOS: {
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  trackingSafe: {
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  trackingText: {
    fontSize: 10,
    fontWeight: '700',
  },
  batteryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceDark,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  batteryText: {
    fontSize: 11,
    fontWeight: '600',
  },
  modeToggle: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  prodMode: {
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderColor: 'rgba(16, 185, 129, 0.35)',
  },
  demoMode: {
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    borderColor: 'rgba(245, 158, 11, 0.35)',
  },
  modeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  iconButton: {
    padding: 6,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceDark,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

