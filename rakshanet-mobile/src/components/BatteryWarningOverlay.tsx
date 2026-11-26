/**
 * BatteryWarningOverlay
 *
 * A non-blocking bottom-sheet-style warning that appears when battery
 * drops below a threshold during an active safety session.
 * The user can dismiss it, acknowledge it, or activate savings mode.
 */

import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Easing,
} from 'react-native';
import {
  BatteryLow,
  BatteryWarning,
  Zap,
  X,
  MapPin,
} from 'lucide-react-native';
import { Colors, Spacing, Radius } from '../theme';
import type { BatteryWarningLevel, BatterySafetyEvent } from '../types';

interface BatteryWarningOverlayProps {
  event: BatterySafetyEvent;
  warningLevel: BatteryWarningLevel;
  isSavingsModeActive: boolean;
  onActivateSavings: () => void;
  onSaveLocation: () => void;
  onDismiss: () => void;
}

export const BatteryWarningOverlay: React.FC<BatteryWarningOverlayProps> = ({
  event,
  warningLevel,
  isSavingsModeActive,
  onActivateSavings,
  onSaveLocation,
  onDismiss,
}) => {
  const slideAnim = useRef(new Animated.Value(120)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 320,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 280,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const handleDismiss = () => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 160,
        duration: 240,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => onDismiss());
  };

  const accentColor =
    warningLevel === 'CRITICAL'
      ? Colors.emergencyRed
      : warningLevel === 'LOW'
      ? '#F97316'
      : Colors.warningAmber;

  const icon =
    warningLevel === 'CRITICAL' ? (
      <BatteryWarning size={22} color={accentColor} />
    ) : (
      <BatteryLow size={22} color={accentColor} />
    );

  const title =
    warningLevel === 'CRITICAL'
      ? `🔴 Critical Battery: ${event.level}%`
      : warningLevel === 'LOW'
      ? `🟠 Low Battery: ${event.level}%`
      : `🟡 Battery Advisory: ${event.level}%`;

  return (
    <Animated.View
      style={[
        styles.container,
        {
          transform: [{ translateY: slideAnim }],
          opacity: opacityAnim,
          borderTopColor: accentColor,
        },
      ]}
      pointerEvents="box-none"
    >
      {/* Header row */}
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          {icon}
          <Text style={[styles.title, { color: accentColor }]}>{title}</Text>
        </View>
        <TouchableOpacity onPress={handleDismiss} hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}>
          <X size={18} color={Colors.textMuted} />
        </TouchableOpacity>
      </View>

      <Text style={styles.message}>{event.message}</Text>

      {/* Action buttons */}
      <View style={styles.actions}>
        {/* Save location — always first */}
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => {
            onSaveLocation();
            handleDismiss();
          }}
          activeOpacity={0.8}
        >
          <MapPin size={15} color={Colors.infoBlue} />
          <Text style={[styles.actionBtnText, { color: Colors.infoBlue }]}>
            Save Location
          </Text>
        </TouchableOpacity>

        {/* Activate savings mode — if not already active */}
        {!isSavingsModeActive && (warningLevel === 'LOW' || warningLevel === 'CRITICAL') && (
          <TouchableOpacity
            style={[styles.actionBtn, styles.savingsBtn, { borderColor: accentColor }]}
            onPress={() => {
              onActivateSavings();
              handleDismiss();
            }}
            activeOpacity={0.8}
          >
            <Zap size={15} color={accentColor} />
            <Text style={[styles.actionBtnText, { color: accentColor }]}>
              Enable Savings Mode
            </Text>
          </TouchableOpacity>
        )}

        {/* Dismiss */}
        <TouchableOpacity
          style={styles.dismissBtn}
          onPress={handleDismiss}
          activeOpacity={0.7}
        >
          <Text style={styles.dismissBtnText}>Dismiss</Text>
        </TouchableOpacity>
      </View>

      {/* Guarantee strip */}
      <View style={styles.guaranteeStrip}>
        <Text style={styles.guaranteeText}>
          🛡️ Emergency SOS and all alert features are always preserved regardless of battery mode.
        </Text>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 72,   // above BottomTabBar
    left: Spacing.md,
    right: Spacing.md,
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.lg,
    borderTopWidth: 3,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    padding: Spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 16,
    zIndex: 999,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  title: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  message: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 18,
    marginBottom: Spacing.sm,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: Spacing.sm,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.md,
    backgroundColor: Colors.backgroundDark,
    borderWidth: 1,
    borderColor: Colors.infoBlue + '55',
  },
  savingsBtn: {
    borderWidth: 1.5,
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  dismissBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.md,
  },
  dismissBtnText: {
    fontSize: 12,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  guaranteeStrip: {
    backgroundColor: Colors.safeGreenMuted,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
  },
  guaranteeText: {
    fontSize: 10,
    color: Colors.safeGreen,
    fontWeight: '600',
    lineHeight: 15,
  },
});

