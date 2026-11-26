import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { ShieldCheck, ShieldAlert, MapPin, RefreshCw, Smartphone } from 'lucide-react-native';
import { Colors, Spacing, Radius } from '../theme';
import { useSafety } from '../context/SafetyContext';

export const SafetyStatusCard: React.FC = () => {
  const { activeSOS, currentLocation, refreshLocation, contacts, isShakeEnabled, resolveSOS } = useSafety();

  const isEmergency = !!activeSOS;

  return (
    <View style={[styles.card, isEmergency ? styles.cardEmergency : styles.cardSafe]}>
      {/* Status Header */}
      <View style={styles.headerRow}>
        <View style={[styles.iconBadge, isEmergency ? styles.iconEmergency : styles.iconSafe]}>
          {isEmergency ? (
            <ShieldAlert size={22} color={Colors.emergencyRed} />
          ) : (
            <ShieldCheck size={22} color={Colors.safeGreen} />
          )}
        </View>

        <View style={styles.statusInfo}>
          <Text style={[styles.statusTitle, { color: isEmergency ? Colors.emergencyRed : Colors.safeGreen }]}>
            {isEmergency ? 'EMERGENCY SOS ACTIVE' : 'YOU ARE PROTECTED'}
          </Text>
          <Text style={styles.statusSubtitle}>
            {isEmergency
              ? 'Broadcasting live location & alerting network'
              : 'Continuous background safety monitoring'}
          </Text>
        </View>
      </View>

      {/* Location Bar */}
      <View style={styles.locationContainer}>
        <MapPin size={16} color={Colors.textSecondary} style={{ marginTop: 2 }} />
        <Text style={styles.locationText} numberOfLines={2}>
          {currentLocation?.address || 'Detecting high-precision GPS coordinates...'}
        </Text>
        <TouchableOpacity onPress={refreshLocation} style={styles.refreshBtn} activeOpacity={0.7}>
          <RefreshCw size={14} color={Colors.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* Feature Micro-Badges */}
      <View style={styles.microBadgesRow}>
        <View style={styles.pill}>
          <Text style={styles.pillText}>GPS: {currentLocation ? 'High Accuracy' : 'Searching'}</Text>
        </View>
        <View style={styles.pill}>
          <Text style={styles.pillText}>{contacts.length} Trusted Contacts</Text>
        </View>
        <View style={styles.pill}>
          <Smartphone size={10} color={Colors.textSecondary} style={{ marginRight: 3 }} />
          <Text style={styles.pillText}>Shake: {isShakeEnabled ? '4x ON' : 'OFF'}</Text>
        </View>
      </View>

      {/* Emergency Action if SOS is active */}
      {isEmergency && (
        <TouchableOpacity style={styles.markSafeBtn} onPress={resolveSOS} activeOpacity={0.85}>
          <Text style={styles.markSafeText}>Mark Safe & Conclude Emergency</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginHorizontal: Spacing.md,
    marginTop: Spacing.sm,
    borderWidth: 1.5,
  },
  cardSafe: {
    backgroundColor: Colors.surfaceCard,
    borderColor: 'rgba(16, 185, 129, 0.25)',
  },
  cardEmergency: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderColor: Colors.emergencyRed,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  iconBadge: {
    width: 42,
    height: 42,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconSafe: {
    backgroundColor: Colors.safeGreenMuted,
  },
  iconEmergency: {
    backgroundColor: Colors.emergencyRedGlow,
  },
  statusInfo: {
    flex: 1,
  },
  statusTitle: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  statusSubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: Colors.surfaceDark,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    marginTop: Spacing.md,
    gap: Spacing.xs + 2,
  },
  locationText: {
    flex: 1,
    fontSize: 12,
    color: Colors.textLight,
    lineHeight: 18,
  },
  refreshBtn: {
    padding: 4,
  },
  microBadgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: Spacing.sm + 2,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  pillText: {
    fontSize: 10,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  markSafeBtn: {
    backgroundColor: Colors.safeGreen,
    borderRadius: Radius.md,
    paddingVertical: 10,
    alignItems: 'center',
    marginTop: Spacing.md,
  },
  markSafeText: {
    color: Colors.textLight,
    fontWeight: '700',
    fontSize: 14,
  },
});

