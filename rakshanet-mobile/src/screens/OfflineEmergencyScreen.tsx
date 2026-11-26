/**
 * OfflineEmergencyScreen.tsx
 *
 * RAKSHANET 100% OFFLINE EMERGENCY INTERFACE
 *
 * Designed to provide life-critical functionality when mobile data and Wi-Fi are disconnected.
 *
 * FEATURES:
 * 1. Live Hardware Communication Channel Status (Cellular Voice, SMS, BLE, Wi-Fi Direct, LoRa disclaimer).
 * 2. Cached Last Known GPS Location with exact timestamp, accuracy, and staleness warning.
 * 3. Quick Native Emergency Dialers (112, 1091, 108, 181) via cellular telephony.
 * 4. Local Emergency Event Queue status with pending sync counter and manual retry.
 * 5. Instant access to offline Self-Defence, First-Aid, Legal Rights, and Go-Bag protocols.
 * 6. High-Contrast, accessible touch buttons and screen-reader labels.
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  Linking,
  Alert,
} from 'react-native';
import {
  ShieldAlert,
  Phone,
  MessageSquare,
  MapPin,
  Radio,
  RefreshCw,
  BookOpen,
  HeartPulse,
  Scale,
  WifiOff,
  Battery,
  AlertTriangle,
  ChevronRight,
  X,
} from 'lucide-react-native';
import { useSafety } from '../context/SafetyContext';
import { useAccessibility } from '../context/AccessibilityContext';
import { offlineEmergencyService } from '../services/offlineEmergencyService';
import { OFFLINE_SAFETY_GUIDES, OFFLINE_FIRST_AID_INSTRUCTIONS } from '../services/offlineSafetyDatabase';
import { EmergencyNumbers } from '../config';
import {
  HardwareChannelState,
  CachedLastKnownLocation,
  QueuedEmergencyEvent,
  OfflineSafetyGuide,
  OfflineFirstAidInstruction,
} from '../types';

interface OfflineEmergencyScreenProps {
  onClose: () => void;
  onOpenSOSScreen?: () => void;
}

export const OfflineEmergencyScreen: React.FC<OfflineEmergencyScreenProps> = ({
  onClose,
  onOpenSOSScreen,
}) => {
  const { callEmergencyNumber, triggerSOS } = useSafety();
  const { theme, scaleFontSize, announceToScreenReader } = useAccessibility();

  const [channels, setChannels] = useState<HardwareChannelState[]>([]);
  const [lastLocation, setLastLocation] = useState<CachedLastKnownLocation | null>(null);
  const [queuedEvents, setQueuedEvents] = useState<QueuedEmergencyEvent[]>([]);
  const [selectedGuide, setSelectedGuide] = useState<OfflineSafetyGuide | null>(null);
  const [selectedAid, setSelectedAid] = useState<OfflineFirstAidInstruction | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    // 1. Fetch channel status & location
    const caps = offlineEmergencyService.getHardwareChannelCapabilities();
    setChannels(caps);

    offlineEmergencyService.getLastKnownLocation().then(loc => {
      setLastLocation(loc);
    });

    setQueuedEvents(offlineEmergencyService.getQueue());

    // 2. Subscribe to queue & network updates
    const unsubscribe = offlineEmergencyService.subscribe(() => {
      setQueuedEvents(offlineEmergencyService.getQueue());
      setChannels(offlineEmergencyService.getHardwareChannelCapabilities());
    });

    return () => unsubscribe();
  }, []);

  const handleManualSync = async () => {
    setIsSyncing(true);
    announceToScreenReader('Attempting to synchronize offline emergency queue');
    const result = await offlineEmergencyService.synchronizePendingEvents();
    setIsSyncing(false);

    if (result.synchronizedCount > 0) {
      Alert.alert(
        'Sync Successful',
        `Synchronized ${result.synchronizedCount} queued emergency event(s) to cloud.`
      );
    } else {
      Alert.alert(
        'Offline Mode Active',
        'No active internet connection detected. Emergency events remain securely queued on device with zero data loss.'
      );
    }
  };

  const handleDirectDial = (phone: string, serviceName: string) => {
    announceToScreenReader(`Dialing ${serviceName}`);
    callEmergencyNumber(phone);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Top Header */}
      <View style={[styles.header, { borderBottomColor: theme.cardBorder }]}>
        <View style={styles.headerLeft}>
          <View style={styles.offlineBadge}>
            <WifiOff size={16} color="#FFFFFF" />
            <Text style={styles.offlineBadgeText}>OFFLINE MODE ACTIVE</Text>
          </View>
          <Text style={[styles.headerSubtitle, { color: theme.textSecondary, fontSize: scaleFontSize(12) }]}>
            Zero-data cellular & local safety operations
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.closeButton, { minHeight: theme.buttonMinHeight }]}
          onPress={onClose}
          accessible={true}
          accessibilityLabel="Close offline emergency hub"
        >
          <X size={22} color={theme.textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* 1. CRITICAL CELLULAR TELEPHONY ACTIONS (Works 100% Offline via SIM) */}
        <View style={[styles.actionCard, { backgroundColor: theme.cardBackground, borderColor: theme.primaryRed }]}>
          <View style={styles.cardHeaderRow}>
            <Phone size={18} color={theme.primaryRed} />
            <Text style={[styles.cardTitle, { color: theme.textPrimary, fontSize: scaleFontSize(15) }]}>
              Immediate Cellular Voice Call (No Data Required)
            </Text>
          </View>
          <Text style={[styles.cardSubtitle, { color: theme.textSecondary, fontSize: scaleFontSize(12) }]}>
            SIM-based standard telephony connects directly to national emergency dispatchers.
          </Text>

          <View style={styles.dialerGrid}>
            <TouchableOpacity
              style={[styles.dialerButton, { backgroundColor: theme.primaryRed, minHeight: theme.buttonMinHeight }]}
              onPress={() => handleDirectDial(EmergencyNumbers.nationalEmergency, '112 National Emergency')}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Call 112 National Emergency"
            >
              <Text style={styles.dialerNumber}>112</Text>
              <Text style={styles.dialerLabel}>National Emergency</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.dialerButton, { backgroundColor: '#1E293B', borderColor: theme.cardBorder, borderWidth: 1, minHeight: theme.buttonMinHeight }]}
              onPress={() => handleDirectDial(EmergencyNumbers.womenHelpline, '1091 Women Helpline')}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Call 1091 Women Helpline"
            >
              <Text style={[styles.dialerNumber, { color: theme.textPrimary }]}>1091</Text>
              <Text style={[styles.dialerLabel, { color: theme.textSecondary }]}>Women Helpline</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.dialerButton, { backgroundColor: '#1E293B', borderColor: theme.cardBorder, borderWidth: 1, minHeight: theme.buttonMinHeight }]}
              onPress={() => handleDirectDial(EmergencyNumbers.ambulance, '108 Ambulance')}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Call 108 Ambulance"
            >
              <Text style={[styles.dialerNumber, { color: theme.accentGreen }]}>108</Text>
              <Text style={[styles.dialerLabel, { color: theme.textSecondary }]}>Ambulance</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.dialerButton, { backgroundColor: '#1E293B', borderColor: theme.cardBorder, borderWidth: 1, minHeight: theme.buttonMinHeight }]}
              onPress={() => handleDirectDial('181', '181 Women in Distress')}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Call 181 Women in Distress"
            >
              <Text style={[styles.dialerNumber, { color: theme.accentYellow }]}>181</Text>
              <Text style={[styles.dialerLabel, { color: theme.textSecondary }]}>Sakhi Helpline</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 2. CACHED LAST KNOWN GPS LOCATION */}
        <View style={[styles.card, { backgroundColor: theme.cardBackground, borderColor: theme.cardBorder }]}>
          <View style={styles.cardHeaderRow}>
            <MapPin size={18} color={theme.accentBlue} />
            <Text style={[styles.cardTitle, { color: theme.textPrimary, fontSize: scaleFontSize(14) }]}>
              Last Known Device Coordinates
            </Text>
          </View>

          {lastLocation ? (
            <View style={styles.locationContainer}>
              <View style={styles.locationRow}>
                <Text style={[styles.locationCoords, { color: theme.textPrimary, fontSize: scaleFontSize(15) }]}>
                  {lastLocation.lat.toFixed(5)}, {lastLocation.lng.toFixed(5)}
                </Text>
                {lastLocation.isStale && (
                  <View style={styles.staleBadge}>
                    <Text style={styles.staleBadgeText}>STALE (&gt; 30m)</Text>
                  </View>
                )}
              </View>
              <Text style={[styles.locationMeta, { color: theme.textSecondary, fontSize: scaleFontSize(12) }]}>
                Timestamp: {lastLocation.formattedTime} • Accuracy: ±{lastLocation.accuracy ? `${Math.round(lastLocation.accuracy)}m` : 'Unknown'}
              </Text>
              <Text style={[styles.locationAddress, { color: theme.textMuted, fontSize: scaleFontSize(11) }]}>
                {lastLocation.address}
              </Text>
            </View>
          ) : (
            <Text style={[styles.emptyNotice, { color: theme.textMuted, fontSize: scaleFontSize(12) }]}>
              No cached location record available yet. Location caches automatically on GPS acquisition.
            </Text>
          )}
        </View>

        {/* 3. LOCAL EMERGENCY EVENT QUEUE STATUS */}
        <View style={[styles.card, { backgroundColor: theme.cardBackground, borderColor: theme.cardBorder }]}>
          <View style={styles.cardHeaderBetween}>
            <View style={styles.cardHeaderRow}>
              <Radio size={18} color={theme.accentYellow} />
              <Text style={[styles.cardTitle, { color: theme.textPrimary, fontSize: scaleFontSize(14) }]}>
                Local Emergency Event Queue
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.syncButton, { minHeight: theme.buttonMinHeight }]}
              onPress={handleManualSync}
              disabled={isSyncing}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Retry cloud synchronization"
            >
              <RefreshCw size={14} color="#FFFFFF" />
              <Text style={styles.syncButtonText}>{isSyncing ? 'Syncing...' : 'Sync Now'}</Text>
            </TouchableOpacity>
          </View>

          <Text style={[styles.queueCountText, { color: theme.textSecondary, fontSize: scaleFontSize(12) }]}>
            {queuedEvents.length === 0
              ? 'All emergency incidents fully synchronized. Local queue clean.'
              : `${queuedEvents.filter(e => e.status === 'PENDING_RETRY').length} event(s) waiting for cloud connectivity.`}
          </Text>

          {queuedEvents.slice(0, 3).map((evt) => (
            <View key={evt.queueId} style={[styles.queueItem, { borderColor: theme.cardBorder }]}>
              <View style={styles.queueItemTop}>
                <Text style={[styles.queueItemType, { color: theme.textPrimary }]}>{evt.category}</Text>
                <Text style={[styles.queueItemStatus, { color: evt.status === 'RESOLVED_SYNCED' ? theme.accentGreen : theme.accentYellow }]}>
                  {evt.status}
                </Text>
              </View>
              <Text style={[styles.queueItemMeta, { color: theme.textMuted }]}>
                Incident ID: {evt.incidentId} • Retries: {evt.retryCount}/{evt.maxRetries}
              </Text>
            </View>
          ))}
        </View>

        {/* 4. HARDWARE COMMUNICATION CHANNELS BREAKDOWN */}
        <View style={[styles.card, { backgroundColor: theme.cardBackground, borderColor: theme.cardBorder }]}>
          <Text style={[styles.cardTitle, { color: theme.textPrimary, fontSize: scaleFontSize(14), marginBottom: 8 }]}>
            Hardware Channel Capability Audit
          </Text>

          {channels.map((chan) => (
            <View key={chan.channel} style={[styles.channelRow, { borderBottomColor: theme.cardBorder }]}>
              <View style={styles.channelInfo}>
                <Text style={[styles.channelName, { color: theme.textPrimary, fontSize: scaleFontSize(13) }]}>
                  {chan.displayName}
                </Text>
                <Text style={[styles.channelNotes, { color: theme.textMuted, fontSize: scaleFontSize(11) }]}>
                  {chan.notes}
                </Text>
              </View>
              <View
                style={[
                  styles.channelBadge,
                  chan.status === 'AVAILABLE_ACTIVE'
                    ? styles.badgeActive
                    : chan.status === 'UNSUPPORTED_ON_DEVICE'
                    ? styles.badgeUnsupported
                    : styles.badgeIdle,
                ]}
              >
                <Text style={styles.channelBadgeText}>{chan.status.replace(/_/g, ' ')}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* 5. OFFLINE EMERGENCY SAFETY GUIDES */}
        <View style={[styles.card, { backgroundColor: theme.cardBackground, borderColor: theme.cardBorder }]}>
          <View style={styles.cardHeaderRow}>
            <BookOpen size={18} color={theme.accentPurple} />
            <Text style={[styles.cardTitle, { color: theme.textPrimary, fontSize: scaleFontSize(14) }]}>
              Offline Safety & Self-Defence Guides
            </Text>
          </View>

          {OFFLINE_SAFETY_GUIDES.map((guide) => (
            <TouchableOpacity
              key={guide.id}
              style={[styles.guideItem, { borderBottomColor: theme.cardBorder, minHeight: theme.buttonMinHeight }]}
              onPress={() => setSelectedGuide(selectedGuide?.id === guide.id ? null : guide)}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel={`${guide.title}. Tap to read instructions`}
            >
              <View style={styles.guideItemLeft}>
                <Text style={[styles.guideTitle, { color: theme.textPrimary, fontSize: scaleFontSize(13) }]}>
                  {guide.title}
                </Text>
                <Text style={[styles.guideSummary, { color: theme.textSecondary, fontSize: scaleFontSize(11) }]}>
                  {guide.summary}
                </Text>

                {selectedGuide?.id === guide.id && (
                  <View style={styles.guideExpandedBox}>
                    {guide.steps.map((st, idx) => (
                      <Text key={idx} style={[styles.guideStepText, { color: theme.textPrimary, fontSize: scaleFontSize(12) }]}>
                        {st}
                      </Text>
                    ))}
                    <Text style={[styles.guideSource, { color: theme.accentYellow, fontSize: scaleFontSize(11) }]}>
                      Statutory Basis: {guide.statutorySource}
                    </Text>
                  </View>
                )}
              </View>
              <ChevronRight size={18} color={theme.textMuted} />
            </TouchableOpacity>
          ))}
        </View>

        {/* 6. OFFLINE MEDICAL FIRST-AID PROTOCOLS */}
        <View style={[styles.card, { backgroundColor: theme.cardBackground, borderColor: theme.cardBorder }]}>
          <View style={styles.cardHeaderRow}>
            <HeartPulse size={18} color={theme.primaryRed} />
            <Text style={[styles.cardTitle, { color: theme.textPrimary, fontSize: scaleFontSize(14) }]}>
              Offline Medical First-Aid Protocol Cards
            </Text>
          </View>

          {OFFLINE_FIRST_AID_INSTRUCTIONS.map((aid) => (
            <TouchableOpacity
              key={aid.id}
              style={[styles.guideItem, { borderBottomColor: theme.cardBorder, minHeight: theme.buttonMinHeight }]}
              onPress={() => setSelectedAid(selectedAid?.id === aid.id ? null : aid)}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel={`${aid.condition}. Tap to view medical procedure`}
            >
              <View style={styles.guideItemLeft}>
                <Text style={[styles.aidCondition, { color: theme.accentGreen, fontSize: scaleFontSize(13) }]}>
                  {aid.condition}
                </Text>
                <Text style={[styles.aidStep1, { color: theme.textPrimary, fontSize: scaleFontSize(12) }]}>
                  🚨 {aid.criticalStep1}
                </Text>

                {selectedAid?.id === aid.id && (
                  <View style={styles.guideExpandedBox}>
                    <Text style={[styles.subSectionTitle, { color: theme.textPrimary }]}>Action Steps:</Text>
                    {aid.immediateActions.map((act, idx) => (
                      <Text key={idx} style={[styles.guideStepText, { color: theme.textSecondary, fontSize: scaleFontSize(12) }]}>
                        {act}
                      </Text>
                    ))}
                    <Text style={[styles.subSectionTitle, { color: theme.primaryRed, marginTop: 6 }]}>NEVER DO:</Text>
                    {aid.contraindications.map((contra, idx) => (
                      <Text key={idx} style={[styles.contraText, { color: theme.primaryRed, fontSize: scaleFontSize(11) }]}>
                        ⚠️ {contra}
                      </Text>
                    ))}
                  </View>
                )}
              </View>
              <ChevronRight size={18} color={theme.textMuted} />
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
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
  headerLeft: {
    flex: 1,
  },
  offlineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DC2626',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
    gap: 6,
  },
  offlineBadgeText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 11,
    letterSpacing: 0.5,
  },
  headerSubtitle: {
    marginTop: 4,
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
  actionCard: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  card: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  cardHeaderBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  cardTitle: {
    fontWeight: '700',
  },
  cardSubtitle: {
    marginBottom: 12,
    lineHeight: 16,
  },
  dialerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  dialerButton: {
    flex: 1,
    minWidth: '46%',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialerNumber: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
  },
  dialerLabel: {
    color: '#FEE2E2',
    fontSize: 10,
    fontWeight: '700',
    marginTop: 2,
  },
  locationContainer: {
    marginTop: 6,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  locationCoords: {
    fontWeight: '800',
  },
  staleBadge: {
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  staleBadgeText: {
    color: '#F59E0B',
    fontSize: 9,
    fontWeight: 'bold',
  },
  locationMeta: {
    marginTop: 3,
  },
  locationAddress: {
    marginTop: 2,
  },
  emptyNotice: {
    marginTop: 4,
    fontStyle: 'italic',
  },
  syncButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3B82F6',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    gap: 6,
  },
  syncButtonText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: 'bold',
  },
  queueCountText: {
    marginBottom: 10,
  },
  queueItem: {
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 6,
  },
  queueItemTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  queueItemType: {
    fontSize: 12,
    fontWeight: '700',
  },
  queueItemStatus: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  queueItemMeta: {
    fontSize: 10,
    marginTop: 2,
  },
  channelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  channelInfo: {
    flex: 1,
    paddingRight: 10,
  },
  channelName: {
    fontWeight: '700',
  },
  channelNotes: {
    marginTop: 2,
    lineHeight: 14,
  },
  channelBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeActive: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
  },
  badgeIdle: {
    backgroundColor: 'rgba(148, 163, 184, 0.2)',
  },
  badgeUnsupported: {
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
  },
  channelBadgeText: {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  guideItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  guideItemLeft: {
    flex: 1,
    paddingRight: 8,
  },
  guideTitle: {
    fontWeight: '700',
  },
  guideSummary: {
    marginTop: 2,
    lineHeight: 15,
  },
  guideExpandedBox: {
    marginTop: 8,
    padding: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderRadius: 8,
    gap: 4,
  },
  guideStepText: {
    lineHeight: 17,
  },
  guideSource: {
    marginTop: 6,
    fontStyle: 'italic',
  },
  aidCondition: {
    fontWeight: '800',
  },
  aidStep1: {
    fontWeight: '700',
    marginTop: 2,
  },
  subSectionTitle: {
    fontWeight: '700',
    fontSize: 11,
  },
  contraText: {
    lineHeight: 15,
  },
});
