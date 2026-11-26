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
  Battery,
  Navigation,
  Car,
  Footprints,
  Train,
  Bike,
  Flag,
  Radio,
  BellRing,
} from 'lucide-react-native';
import { Colors, Spacing, Radius } from '../theme';
import { useSafety } from '../context/SafetyContext';
import type { SafeJourney, TravelMode, JourneySafetyStatus } from '../types';

export const ActiveJourneyScreen: React.FC = () => {
  const {
    activeJourney,
    currentLocation,
    battery,
    respondToSafetyPrompt,
    checkInJourney,
    endJourney,
    triggerSOS,
  } = useSafety();

  const [promptSecondsLeft, setPromptSecondsLeft] = useState<number>(60);
  const [checkInSecondsLeft, setCheckInSecondsLeft] = useState<number>(0);
  const [tripElapsedMinutes, setTripElapsedMinutes] = useState<number>(0);

  // Countdown timer for Safety Prompt ("Are you safe?")
  useEffect(() => {
    if (!activeJourney?.isPromptingSafetyCheck || !activeJourney.safetyPromptTimeoutAt) {
      return;
    }

    const updatePromptCountdown = () => {
      const timeoutMs = new Date(activeJourney.safetyPromptTimeoutAt!).getTime();
      const diffSec = Math.max(0, Math.ceil((timeoutMs - Date.now()) / 1000));
      setPromptSecondsLeft(diffSec);
    };

    updatePromptCountdown();
    const timer = setInterval(updatePromptCountdown, 1000);
    return () => clearInterval(timer);
  }, [activeJourney?.isPromptingSafetyCheck, activeJourney?.safetyPromptTimeoutAt]);

  // Routine Check-In Countdown & Trip Elapsed Timer
  useEffect(() => {
    if (!activeJourney) return;

    const interval = setInterval(() => {
      // 1. Check-in countdown
      const dueMs = new Date(activeJourney.nextCheckInDueAt).getTime();
      const diffSec = Math.max(0, Math.floor((dueMs - Date.now()) / 1000));
      setCheckInSecondsLeft(diffSec);

      // 2. Elapsed duration
      const startMs = new Date(activeJourney.startedAt).getTime();
      const elapsedMins = Math.floor((Date.now() - startMs) / 60000);
      setTripElapsedMinutes(elapsedMins);
    }, 1000);

    return () => clearInterval(interval);
  }, [activeJourney?.nextCheckInDueAt, activeJourney?.startedAt]);

  if (!activeJourney) return null;

  const formatCountdown = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getTravelModeIcon = (mode: TravelMode) => {
    switch (mode) {
      case 'WALKING':
        return <Footprints size={18} color={Colors.infoBlue} />;
      case 'CAB_AUTO':
        return <Car size={18} color={Colors.infoBlue} />;
      case 'TRANSIT_METRO':
        return <Train size={18} color={Colors.infoBlue} />;
      case 'DRIVING_TWO_WHEELER':
        return <Bike size={18} color={Colors.infoBlue} />;
      default:
        return <Car size={18} color={Colors.infoBlue} />;
    }
  };

  const getTravelModeLabel = (mode: TravelMode) => {
    switch (mode) {
      case 'WALKING':
        return 'Walking';
      case 'CAB_AUTO':
        return 'Cab / Auto';
      case 'TRANSIT_METRO':
        return 'Metro / Transit';
      case 'DRIVING_TWO_WHEELER':
        return 'Driving / Two-Wheeler';
      default:
        return 'In Transit';
    }
  };

  const getStatusColor = (status: JourneySafetyStatus) => {
    switch (status) {
      case 'SAFE':
        return Colors.safeGreen;
      case 'ADVISORY_STOP':
      case 'ADVISORY_DEVIATION':
      case 'ADVISORY_DELAY':
      case 'CHECK_IN_DUE':
        return Colors.warningAmber;
      case 'ESCALATED':
        return Colors.emergencyRed;
      default:
        return Colors.safeGreen;
    }
  };

  const getStatusLabel = (status: JourneySafetyStatus) => {
    switch (status) {
      case 'SAFE':
        return 'CORRIDOR SECURE';
      case 'ADVISORY_STOP':
        return 'STATIONARY ADVISORY';
      case 'ADVISORY_DEVIATION':
        return 'ROUTE DETOUR ADVISORY';
      case 'ADVISORY_DELAY':
        return 'SCHEDULE DELAY ADVISORY';
      case 'CHECK_IN_DUE':
        return 'CHECK-IN DUE';
      case 'ESCALATED':
        return 'EMERGENCY ESCALATED';
      default:
        return 'MONITORING ACTIVE';
    }
  };

  const handleConfirmArrival = () => {
    Alert.alert(
      'Confirm Safe Arrival',
      `Have you reached ${activeJourney.destinationName} safely? This will conclude journey monitoring.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Yes, I Arrived Safely',
          style: 'default',
          onPress: async () => {
            await endJourney(true);
          },
        },
      ]
    );
  };

  const handleCancelJourney = () => {
    Alert.alert(
      'End Journey Monitoring?',
      'Are you sure you want to cancel monitoring before reaching your destination?',
      [
        { text: 'Keep Monitoring', style: 'cancel' },
        {
          text: 'End Journey',
          style: 'destructive',
          onPress: async () => {
            await endJourney(false);
          },
        },
      ]
    );
  };

  const statusColor = getStatusColor(activeJourney.safetyStatus);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      {/* 1. Dynamic Safety Status HUD Card */}
      <View style={[styles.statusCard, { borderColor: statusColor }]}>
        <View style={styles.statusHeaderRow}>
          <View style={[styles.statusBadge, { backgroundColor: `${statusColor}22` }]}>
            <Radio size={12} color={statusColor} />
            <Text style={[styles.statusBadgeText, { color: statusColor }]}>
              {getStatusLabel(activeJourney.safetyStatus)}
            </Text>
          </View>

          <View style={styles.modeBadge}>
            {getTravelModeIcon(activeJourney.travelMode)}
            <Text style={styles.modeBadgeText}>
              {getTravelModeLabel(activeJourney.travelMode)}
            </Text>
          </View>
        </View>

        {/* Destination Information */}
        <Text style={styles.destinationLabel}>DESTINATION</Text>
        <Text style={styles.destinationTitle}>{activeJourney.destinationName}</Text>
        {activeJourney.destinationLocation.address ? (
          <Text style={styles.destinationAddress} numberOfLines={2}>
            {activeJourney.destinationLocation.address}
          </Text>
        ) : null}

        {/* Live GPS Coordinates / Current Location Readout */}
        <View style={styles.liveLocationRow}>
          <MapPin size={14} color={Colors.safeGreen} />
          <Text style={styles.liveLocationText} numberOfLines={1}>
            {currentLocation && !currentLocation.isUnavailable && (currentLocation.lat !== 0 || currentLocation.lng !== 0)
              ? (currentLocation.address || `Live GPS: ${currentLocation.lat.toFixed(4)}, ${currentLocation.lng.toFixed(4)}`)
              : 'Live GPS: Acquiring satellite lock...'}
          </Text>
        </View>
      </View>

      {/* 2. Key Metrics Grid (Distance, ETA, Check-in, Battery) */}
      <View style={styles.metricsGrid}>
        {/* Metric 1: Remaining Distance */}
        <View style={styles.metricCard}>
          <Navigation size={18} color={Colors.infoBlue} />
          <Text style={styles.metricValue}>
            {activeJourney.remainingDistanceKm.toFixed(1)} km
          </Text>
          <Text style={styles.metricLabel}>Remaining</Text>
        </View>

        {/* Metric 2: Estimated Time / Duration */}
        <View style={styles.metricCard}>
          <Clock size={18} color={Colors.textLight} />
          <Text style={styles.metricValue}>
            {Math.max(1, activeJourney.estimatedDurationMinutes - tripElapsedMinutes)}m
          </Text>
          <Text style={styles.metricLabel}>Est. Arrival</Text>
        </View>

        {/* Metric 3: Next Check-in */}
        <View
          style={[
            styles.metricCard,
            activeJourney.status === 'OVERDUE' && styles.metricCardAlert,
          ]}
        >
          <BellRing
            size={18}
            color={activeJourney.status === 'OVERDUE' ? Colors.emergencyRed : Colors.safeGreen}
          />
          <Text
            style={[
              styles.metricValue,
              activeJourney.status === 'OVERDUE' && { color: Colors.emergencyRed },
            ]}
          >
            {activeJourney.status === 'OVERDUE' ? 'DUE' : formatCountdown(checkInSecondsLeft)}
          </Text>
          <Text style={styles.metricLabel}>Check-In Due</Text>
        </View>

        {/* Metric 4: Battery Status */}
        <View style={styles.metricCard}>
          <Battery
            size={18}
            color={battery.isLowBattery ? Colors.emergencyRed : Colors.safeGreen}
          />
          <Text style={styles.metricValue}>{battery.level}%</Text>
          <Text style={styles.metricLabel}>
            {battery.isCharging ? 'Charging' : 'Battery'}
          </Text>
        </View>
      </View>

      {/* 3. Primary Safe Actions */}
      <View style={styles.actionSection}>
        {/* Safe Arrival Button */}
        <TouchableOpacity
          style={styles.arrivedButton}
          onPress={handleConfirmArrival}
          activeOpacity={0.85}
        >
          <CheckCircle size={22} color={Colors.textLight} />
          <Text style={styles.arrivedButtonText}>I Have Arrived Safely</Text>
        </TouchableOpacity>

        {/* Routine Check-In Button */}
        <TouchableOpacity
          style={styles.checkInButton}
          onPress={checkInJourney}
          activeOpacity={0.85}
        >
          <ShieldCheck size={18} color={Colors.safeGreen} />
          <Text style={styles.checkInButtonText}>Confirm Routine Check-in ("I'm Safe")</Text>
        </TouchableOpacity>

        {/* Cancel Button */}
        <TouchableOpacity
          style={styles.cancelButton}
          onPress={handleCancelJourney}
          activeOpacity={0.85}
        >
          <Flag size={16} color={Colors.textMuted} />
          <Text style={styles.cancelButtonText}>End Journey Early</Text>
        </TouchableOpacity>
      </View>

      {/* 4. Route Corridor & Protection Summary */}
      <View style={styles.corridorCard}>
        <View style={styles.corridorHeader}>
          <Shield size={18} color={Colors.safeGreen} />
          <Text style={styles.corridorTitle}>
            Safety Corridor Protection ({activeJourney.safetyScore}% Score)
          </Text>
        </View>

        <Text style={styles.corridorNote}>
          Automated geofencing checks for route deviation (&gt;
          {activeJourney.thresholds.maxDeviationMeters}m), sudden stops (&gt;
          {activeJourney.thresholds.maxStopDurationMinutes}m), and schedule anomalies.
        </Text>

        <View style={styles.corridorBadgeRow}>
          <View style={styles.corridorPill}>
            <Text style={styles.corridorPillText}>
              🛡️ {activeJourney.selectedContactIds.length || 'All'} Trusted Contacts Linked
            </Text>
          </View>
          <View style={styles.corridorPill}>
            <Text style={styles.corridorPillText}>
              🛰️ GPS Polling Active
            </Text>
          </View>
        </View>
      </View>

      {/* 5. Recent Alerts on This Journey */}
      {activeJourney.alerts.length > 0 && (
        <View style={styles.alertsCard}>
          <Text style={styles.alertsTitle}>Journey Advisory History</Text>
          {activeJourney.alerts.map((alert) => (
            <View key={alert.id} style={styles.alertItem}>
              <AlertTriangle size={16} color={Colors.warningAmber} />
              <View style={{ flex: 1 }}>
                <Text style={styles.alertItemTitle}>{alert.title}</Text>
                <Text style={styles.alertItemMsg}>{alert.message}</Text>
                <Text style={styles.alertItemTime}>
                  {new Date(alert.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                  {alert.resolved ? ' • Resolved ✓' : ' • Active'}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* 6. Emergency Quick Action Trigger */}
      <TouchableOpacity
        style={styles.emergencySosButton}
        onPress={() => triggerSOS('JOURNEY_ANOMALY')}
        activeOpacity={0.85}
      >
        <ShieldAlert size={20} color={Colors.textLight} />
        <Text style={styles.emergencySosText}>Trip Emergency (Trigger Immediate SOS)</Text>
      </TouchableOpacity>

      {/* 7. POPUP / MODAL: "Are You Safe?" Advisory Verification */}
      <Modal
        visible={!!activeJourney.isPromptingSafetyCheck}
        transparent={true}
        animationType="fade"
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.promptDialog}>
            <View style={styles.promptIconCircle}>
              <AlertTriangle size={36} color={Colors.warningAmber} />
            </View>

            <Text style={styles.promptTitle}>Are You Safe?</Text>
            <Text style={styles.promptSubtitle}>
              {activeJourney.safetyPromptReason ||
                'RakshaNet detected an anomaly during your journey (such as a route detour or unexpected stop).'}
            </Text>

            {/* Countdown Badge */}
            <View style={styles.countdownBadge}>
              <Clock size={16} color={Colors.emergencyRed} />
              <Text style={styles.countdownBadgeText}>
                Escalating in {promptSecondsLeft}s if no response
              </Text>
            </View>

            <Text style={styles.promptHelpText}>
              If you don't respond, RakshaNet will automatically notify your emergency contacts
              with your live GPS coordinates.
            </Text>

            {/* Response Buttons */}
            <View style={styles.promptButtonsCol}>
              {/* Option A: I'm Safe */}
              <TouchableOpacity
                style={styles.imSafeButton}
                onPress={() => respondToSafetyPrompt(true)}
                activeOpacity={0.85}
              >
                <CheckCircle size={22} color={Colors.textLight} />
                <Text style={styles.imSafeButtonText}>I'm Safe</Text>
              </TouchableOpacity>

              {/* Option B: Need Help (Escalates Immediately) */}
              <TouchableOpacity
                style={styles.needHelpButton}
                onPress={() => respondToSafetyPrompt(false)}
                activeOpacity={0.85}
              >
                <AlertTriangle size={22} color={Colors.textLight} />
                <Text style={styles.needHelpButtonText}>Need Help (Alert Contacts Now)</Text>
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
  statusCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 2,
    marginBottom: Spacing.md,
  },
  statusHeaderRow: {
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
    paddingVertical: 5,
    borderRadius: Radius.full,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  modeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.surfaceDark,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  modeBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  destinationLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 1,
    marginTop: 6,
  },
  destinationTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: Colors.textLight,
    marginTop: 2,
  },
  destinationAddress: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
    lineHeight: 16,
  },
  liveLocationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: Spacing.sm + 4,
    backgroundColor: Colors.surfaceDark,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 8,
    borderRadius: Radius.sm,
  },
  liveLocationText: {
    fontSize: 12,
    color: Colors.safeGreen,
    fontWeight: '600',
    flex: 1,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: Spacing.md,
  },
  metricCard: {
    flex: 1,
    minWidth: '47%',
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    alignItems: 'center',
  },
  metricCardAlert: {
    borderColor: Colors.emergencyRed,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
  },
  metricValue: {
    fontSize: 20,
    fontWeight: '900',
    color: Colors.textLight,
    marginTop: 6,
  },
  metricLabel: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
    fontWeight: '600',
  },
  actionSection: {
    gap: 10,
    marginBottom: Spacing.md,
  },
  arrivedButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: Colors.safeGreen,
    borderRadius: Radius.lg,
    paddingVertical: 15,
  },
  arrivedButtonText: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.textLight,
  },
  checkInButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.surfaceDark,
    borderRadius: Radius.md,
    paddingVertical: 12,
    borderWidth: 1.5,
    borderColor: Colors.safeGreen,
  },
  checkInButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.safeGreen,
  },
  cancelButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
  },
  cancelButtonText: {
    fontSize: 12,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  corridorCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    marginBottom: Spacing.md,
  },
  corridorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  corridorTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textLight,
  },
  corridorNote: {
    fontSize: 11,
    color: Colors.textSecondary,
    lineHeight: 16,
    marginBottom: 10,
  },
  corridorBadgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  corridorPill: {
    backgroundColor: Colors.surfaceDark,
    borderRadius: Radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  corridorPillText: {
    fontSize: 10,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  alertsCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    marginBottom: Spacing.md,
  },
  alertsTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textLight,
    marginBottom: 8,
  },
  alertItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: Colors.surfaceDark,
    borderRadius: Radius.md,
    padding: 10,
    marginBottom: 6,
  },
  alertItemTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.warningAmber,
  },
  alertItemMsg: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  alertItemTime: {
    fontSize: 10,
    color: Colors.textMuted,
    marginTop: 4,
  },
  emergencySosButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.emergencyRed,
    borderRadius: Radius.md,
    paddingVertical: 14,
    marginBottom: 20,
  },
  emergencySosText: {
    fontSize: 14,
    fontWeight: '900',
    color: Colors.textLight,
  },
  // Modal Prompt Styles
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  promptDialog: {
    width: '100%',
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 2,
    borderColor: Colors.warningAmber,
    alignItems: 'center',
  },
  promptIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  promptTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: Colors.textLight,
    textAlign: 'center',
  },
  promptSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 6,
  },
  countdownBadge: {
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
  countdownBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.emergencyRed,
  },
  promptHelpText: {
    fontSize: 11,
    color: Colors.textMuted,
    textAlign: 'center',
    lineHeight: 16,
    marginTop: Spacing.md,
    marginBottom: Spacing.lg,
  },
  promptButtonsCol: {
    width: '100%',
    gap: 12,
  },
  imSafeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.safeGreen,
    borderRadius: Radius.md,
    paddingVertical: 15,
  },
  imSafeButtonText: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.textLight,
  },
  needHelpButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.emergencyRed,
    borderRadius: Radius.md,
    paddingVertical: 14,
  },
  needHelpButtonText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textLight,
  },
});

