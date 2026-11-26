import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
} from 'react-native';
import {
  Shield,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  CheckCircle,
  Clock,
  MapPin,
  Car,
  Share2,
  Phone,
  Radio,
  User,
  Info,
  Flag,
} from 'lucide-react-native';
import { Colors, Spacing, Radius } from '../theme';
import { useSafety } from '../context/SafetyContext';
import type { SmartRide, RideSafetyStatus } from '../types';

interface ActiveRideScreenProps {
  ride: SmartRide;
}

export const ActiveRideScreen: React.FC<ActiveRideScreenProps> = ({ ride }) => {
  const {
    currentLocation,
    respondToRidePrompt,
    endRideSafely,
    shareActiveRide,
    triggerSOS,
  } = useSafety();

  const [promptSecondsLeft, setPromptSecondsLeft] = useState<number>(60);
  const [elapsedMinutes, setElapsedMinutes] = useState<number>(0);

  // Countdown for "Are you safe?" prompt
  useEffect(() => {
    if (!ride.isPromptingSafetyCheck || !ride.safetyPromptTimeoutAt) return;

    const timer = setInterval(() => {
      const timeoutMs = new Date(ride.safetyPromptTimeoutAt!).getTime();
      const diffSec = Math.max(0, Math.ceil((timeoutMs - Date.now()) / 1000));
      setPromptSecondsLeft(diffSec);
    }, 1000);

    return () => clearInterval(timer);
  }, [ride.isPromptingSafetyCheck, ride.safetyPromptTimeoutAt]);

  // Elapsed ride timer
  useEffect(() => {
    const timer = setInterval(() => {
      const startMs = new Date(ride.startedAt).getTime();
      setElapsedMinutes(Math.floor((Date.now() - startMs) / 60000));
    }, 1000);
    return () => clearInterval(timer);
  }, [ride.startedAt]);

  const getStatusColor = (status: RideSafetyStatus) => {
    switch (status) {
      case 'PROTECTED':
        return Colors.safeGreen;
      case 'ADVISORY_STOP':
      case 'ADVISORY_DEVIATION':
        return Colors.warningAmber;
      case 'ESCALATED':
        return Colors.emergencyRed;
      default:
        return Colors.safeGreen;
    }
  };

  const getStatusText = (status: RideSafetyStatus) => {
    switch (status) {
      case 'PROTECTED':
        return 'RIDE PROTECTED';
      case 'ADVISORY_STOP':
        return 'UNEXPECTED STOP ADVISORY';
      case 'ADVISORY_DEVIATION':
        return 'ROUTE DETOUR ADVISORY';
      case 'ESCALATED':
        return 'EMERGENCY ESCALATED';
      default:
        return 'MONITORING ACTIVE';
    }
  };

  const handleArrivalConfirm = () => {
    Alert.alert(
      'Confirm Safe Arrival',
      'Are you sure you have arrived safely at your destination? This will conclude ride tracking.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'I have arrived safely',
          style: 'default',
          onPress: async () => {
            await endRideSafely();
          },
        },
      ]
    );
  };

  const statusColor = getStatusColor(ride.safetyStatus);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      {/* 1. Main Status Card */}
      <View style={[styles.mainCard, { borderColor: statusColor }]}>
        <View style={styles.topStatusRow}>
          <View style={[styles.statusBadge, { backgroundColor: `${statusColor}22` }]}>
            <Radio size={12} color={statusColor} />
            <Text style={[styles.statusBadgeText, { color: statusColor }]}>
              {getStatusText(ride.safetyStatus)}
            </Text>
          </View>
          <View style={styles.elapsedBadge}>
            <Clock size={12} color={Colors.textSecondary} />
            <Text style={styles.elapsedText}>{elapsedMinutes}m elapsed</Text>
          </View>
        </View>

        {/* Vehicle & Driver Details */}
        <View style={styles.vehicleRow}>
          <View style={styles.vehicleIconCircle}>
            <Car size={24} color={Colors.infoBlue} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.vehicleNumber}>{ride.vehicleNumber}</Text>
            <Text style={styles.vehicleType}>{ride.vehicleType} • Manual Protection Mode</Text>
          </View>
        </View>

        <View style={styles.driverInfoRow}>
          <User size={14} color={Colors.textSecondary} />
          <Text style={styles.driverName}>Driver: {ride.driverName}</Text>
          {ride.driverPhone ? (
            <Text style={styles.driverPhone}>({ride.driverPhone})</Text>
          ) : null}
        </View>

        {/* Unverified Integration Notice */}
        <View style={styles.unverifiedBanner}>
          <Info size={14} color={Colors.warningAmber} />
          <Text style={styles.unverifiedText}>
            External RTO VAHAN database identity verification is disconnected. Vehicle details
            are saved locally for active telemetry.
          </Text>
        </View>

        {/* Destination & Live Location */}
        <View style={styles.destBox}>
          <Text style={styles.destLabel}>DESTINATION</Text>
          <Text style={styles.destValue}>{ride.destinationName}</Text>
        </View>

        <View style={styles.liveLocationBox}>
          <MapPin size={14} color={Colors.safeGreen} />
          <Text style={styles.liveLocationText} numberOfLines={1}>
            {currentLocation && !currentLocation.isUnavailable && (currentLocation.lat !== 0 || currentLocation.lng !== 0)
              ? (currentLocation.address || `Live GPS: ${currentLocation.lat.toFixed(4)}, ${currentLocation.lng.toFixed(4)}`)
              : 'Live GPS: Acquiring satellite lock...'}
          </Text>
        </View>
      </View>

      {/* 2. Key Action Buttons: Share Ride & Safe Arrival */}
      <View style={styles.actionsContainer}>
        {/* Share Ride Button */}
        <TouchableOpacity
          style={styles.shareRideBtn}
          onPress={shareActiveRide}
          activeOpacity={0.85}
        >
          <Share2 size={20} color={Colors.textLight} />
          <Text style={styles.shareRideBtnText}>Share Ride With Contacts</Text>
        </TouchableOpacity>

        {/* Safe Arrival Button */}
        <TouchableOpacity
          style={styles.arrivalBtn}
          onPress={handleArrivalConfirm}
          activeOpacity={0.85}
        >
          <CheckCircle size={20} color={Colors.textLight} />
          <Text style={styles.arrivalBtnText}>I Have Arrived Safely</Text>
        </TouchableOpacity>
      </View>

      {/* 3. Safety Corridor & Geofence Status */}
      <View style={styles.telemetryCard}>
        <View style={styles.telemetryHeader}>
          <Shield size={16} color={Colors.safeGreen} />
          <Text style={styles.telemetryTitle}>Ride Telemetry Protection Active</Text>
        </View>
        <Text style={styles.telemetrySub}>
          RakshaNet automatically monitors for route detours (&gt; 600m off corridor) and
          unexpected stationary stops (&gt; 4 mins).
        </Text>
        <View style={styles.pillRow}>
          <View style={styles.pill}>
            <Text style={styles.pillText}>
              🛡️ {ride.selectedContactIds.length || 'All'} Trusted Contacts Linked
            </Text>
          </View>
          <View style={styles.pill}>
            <Text style={styles.pillText}>🛰️ Corridor Geofencing</Text>
          </View>
        </View>
      </View>

      {/* 4. Large Emergency SOS Button */}
      <TouchableOpacity
        style={styles.sosButton}
        onPress={() => triggerSOS('RIDE_ANOMALY')}
        activeOpacity={0.85}
      >
        <ShieldAlert size={22} color={Colors.textLight} />
        <Text style={styles.sosButtonText}>Ride Emergency (Trigger Immediate SOS)</Text>
      </TouchableOpacity>

      {/* 5. In-App "Are you safe?" Prompt Modal */}
      <Modal visible={!!ride.isPromptingSafetyCheck} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.promptCard}>
            <View style={styles.promptIconCircle}>
              <AlertTriangle size={34} color={Colors.warningAmber} />
            </View>

            <Text style={styles.promptTitle}>Are You Safe?</Text>
            <Text style={styles.promptReason}>
              {ride.safetyPromptReason ||
                'RakshaNet detected an anomaly during your ride (unexpected stop or route detour).'}
            </Text>

            <View style={styles.promptCountdown}>
              <Clock size={16} color={Colors.emergencyRed} />
              <Text style={styles.promptCountdownText}>
                Auto-escalating in {promptSecondsLeft}s
              </Text>
            </View>

            <Text style={styles.promptNote}>
              Failure to respond will immediately alert your emergency contacts and trigger the
              RakshaNet emergency dispatch protocol.
            </Text>

            <View style={styles.promptButtons}>
              <TouchableOpacity
                style={styles.imSafeBtn}
                onPress={() => respondToRidePrompt(true)}
                activeOpacity={0.85}
              >
                <CheckCircle size={20} color={Colors.textLight} />
                <Text style={styles.imSafeBtnText}>I'm Safe</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.needHelpBtn}
                onPress={() => respondToRidePrompt(false)}
                activeOpacity={0.85}
              >
                <AlertTriangle size={20} color={Colors.textLight} />
                <Text style={styles.needHelpBtnText}>Need Help (Alert Contacts Now)</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.backgroundDark,
  },
  contentContainer: {
    padding: Spacing.md,
    paddingBottom: 40,
  },
  mainCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 2,
    marginBottom: Spacing.md,
  },
  topStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  elapsedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.surfaceDark,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
  },
  elapsedText: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '700',
  },
  vehicleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 4,
  },
  vehicleIconCircle: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    backgroundColor: Colors.infoBlueMuted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  vehicleNumber: {
    fontSize: 22,
    fontWeight: '900',
    color: Colors.textLight,
    letterSpacing: 1,
  },
  vehicleType: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  driverInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    backgroundColor: Colors.surfaceDark,
    padding: 8,
    borderRadius: Radius.sm,
  },
  driverName: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textLight,
  },
  driverPhone: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  unverifiedBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    borderRadius: Radius.sm,
    padding: 8,
    marginTop: 8,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.2)',
  },
  unverifiedText: {
    fontSize: 10,
    color: Colors.textSecondary,
    flex: 1,
    lineHeight: 14,
  },
  destBox: {
    marginTop: Spacing.sm,
  },
  destLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 1,
  },
  destValue: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textLight,
    marginTop: 2,
  },
  liveLocationBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    backgroundColor: Colors.surfaceDark,
    padding: 8,
    borderRadius: Radius.sm,
  },
  liveLocationText: {
    fontSize: 11,
    color: Colors.safeGreen,
    fontWeight: '600',
    flex: 1,
  },
  actionsContainer: {
    gap: 10,
    marginBottom: Spacing.md,
  },
  shareRideBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.infoBlue,
    borderRadius: Radius.md,
    paddingVertical: 14,
  },
  shareRideBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textLight,
  },
  arrivalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.safeGreen,
    borderRadius: Radius.md,
    paddingVertical: 14,
  },
  arrivalBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textLight,
  },
  telemetryCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    marginBottom: Spacing.md,
  },
  telemetryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  telemetryTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textLight,
  },
  telemetrySub: {
    fontSize: 11,
    color: Colors.textSecondary,
    lineHeight: 16,
    marginBottom: 8,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  pill: {
    backgroundColor: Colors.surfaceDark,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  pillText: {
    fontSize: 10,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  sosButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.emergencyRed,
    borderRadius: Radius.md,
    paddingVertical: 14,
    marginBottom: 20,
  },
  sosButtonText: {
    fontSize: 14,
    fontWeight: '900',
    color: Colors.textLight,
  },
  // Modal Prompt Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  promptCard: {
    width: '100%',
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 2,
    borderColor: Colors.warningAmber,
    alignItems: 'center',
  },
  promptIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  promptTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: Colors.textLight,
  },
  promptReason: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
  promptCountdown: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.full,
    marginTop: Spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  promptCountdownText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.emergencyRed,
  },
  promptNote: {
    fontSize: 11,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: Spacing.md,
    marginBottom: Spacing.lg,
    lineHeight: 16,
  },
  promptButtons: {
    width: '100%',
    gap: 10,
  },
  imSafeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.safeGreen,
    borderRadius: Radius.md,
    paddingVertical: 14,
  },
  imSafeBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textLight,
  },
  needHelpBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.emergencyRed,
    borderRadius: Radius.md,
    paddingVertical: 14,
  },
  needHelpBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textLight,
  },
});

