import React, { useState } from 'react';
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
  Navigation,
  MapPin,
  Clock,
  Shield,
  ShieldCheck,
  Car,
  Footprints,
  Train,
  Bike,
  Users,
  CheckSquare,
  Square,
  Sliders,
  ChevronDown,
  ChevronUp,
  History,
  CheckCircle,
  AlertTriangle,
  Radio,
} from 'lucide-react-native';
import { Colors, Spacing, Radius } from '../theme';
import { useSafety } from '../context/SafetyContext';
import { ActiveJourneyScreen } from './ActiveJourneyScreen';
import type { TravelMode, JourneyThresholds, Location } from '../types';

const POPULAR_SAFE_DESTINATIONS = [
  { name: 'Indiranagar Metro Station', lat: 12.9784, lng: 77.6408, label: '🚇 Metro Hub' },
  { name: 'Manyata Tech Park, Nagavara', lat: 13.0475, lng: 77.6202, label: '🏢 Tech Park' },
  { name: 'Christ University Central Campus', lat: 12.9344, lng: 77.606, label: '🎓 Campus Zone' },
  { name: 'Apollo Hospital, Bannerghatta', lat: 12.8953, lng: 77.5985, label: '🏥 24/7 Hospital' },
  { name: 'Kempegowda Bus Station (Majestic)', lat: 12.9774, lng: 77.5708, label: '🚍 Central Transit' },
];

export const JourneyScreen: React.FC = () => {
  const {
    activeJourney,
    startJourney,
    currentLocation,
    contacts,
    journeyHistory,
    defaultThresholds,
  } = useSafety();

  // If a journey is currently active, immediately render the live HUD
  if (activeJourney) {
    return <ActiveJourneyScreen />;
  }

  // Setup State
  const [destinationInput, setDestinationInput] = useState<string>('Indiranagar Metro Station');
  const [selectedDestinationLoc, setSelectedDestinationLoc] = useState<Location>({
    lat: 12.9784,
    lng: 77.6408,
    address: 'Indiranagar Metro Station, Bengaluru',
  });
  const [travelMode, setTravelMode] = useState<TravelMode>('CAB_AUTO');
  const [durationMinutes, setDurationMinutes] = useState<number>(30);
  const [selectedContactIds, setSelectedContactIds] = useState<string[]>(
    contacts.map((c) => c.id)
  );

  // Configurable Monitoring Thresholds
  const [showThresholdSettings, setShowThresholdSettings] = useState<boolean>(false);
  const [maxDeviationMeters, setMaxDeviationMeters] = useState<number>(defaultThresholds.maxDeviationMeters);
  const [maxStopDurationMinutes, setMaxStopDurationMinutes] = useState<number>(defaultThresholds.maxStopDurationMinutes);
  const [checkInIntervalMinutes, setCheckInIntervalMinutes] = useState<number>(defaultThresholds.checkInIntervalMinutes);
  const [responseTimeoutSeconds, setResponseTimeoutSeconds] = useState<number>(defaultThresholds.responseTimeoutSeconds);

  // History Tab Toggle
  const [showHistory, setShowHistory] = useState<boolean>(false);

  const handleSelectSafeHub = (hub: (typeof POPULAR_SAFE_DESTINATIONS)[0]) => {
    setDestinationInput(hub.name);
    setSelectedDestinationLoc({
      lat: hub.lat,
      lng: hub.lng,
      address: hub.name,
    });
  };

  const toggleContactSelection = (contactId: string) => {
    setSelectedContactIds((prev) =>
      prev.includes(contactId) ? prev.filter((id) => id !== contactId) : [...prev, contactId]
    );
  };

  const toggleSelectAllContacts = () => {
    if (selectedContactIds.length === contacts.length) {
      setSelectedContactIds([]);
    } else {
      setSelectedContactIds(contacts.map((c) => c.id));
    }
  };

  const calculateEtaString = (minutes: number) => {
    const arrivalTime = new Date(Date.now() + minutes * 60000);
    return arrivalTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const handleStartJourney = async () => {
    if (!destinationInput.trim()) {
      Alert.alert('Destination Required', 'Please enter or select a destination.');
      return;
    }

    const hasCoords = currentLocation && !currentLocation.isUnavailable && (currentLocation.lat !== 0 || currentLocation.lng !== 0);
    const destLoc: Location = {
      lat: selectedDestinationLoc.lat || (hasCoords ? (currentLocation?.lat || 0) + 0.02 : 0),
      lng: selectedDestinationLoc.lng || (hasCoords ? (currentLocation?.lng || 0) + 0.02 : 0),
      address: destinationInput,
      isUnavailable: !selectedDestinationLoc.lat && !hasCoords,
    };

    const customThresholds: Partial<JourneyThresholds> = {
      maxDeviationMeters,
      maxStopDurationMinutes,
      checkInIntervalMinutes,
      responseTimeoutSeconds,
      arrivalGraceMinutes: 5,
      lowBatteryAlertPercent: 20,
    };

    try {
      await startJourney({
        destinationName: destinationInput,
        destinationLocation: destLoc,
        travelMode,
        durationMinutes,
        selectedContactIds,
        thresholds: customThresholds,
      });
    } catch (err: any) {
      Alert.alert('Unable to Start Journey', err?.message || 'Check location permissions and try again.');
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      {/* Header Banner */}
      <View style={styles.headerArea}>
        <View style={styles.iconCircle}>
          <Navigation size={24} color={Colors.infoBlue} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Safety Journey Mode</Text>
          <Text style={styles.headerSub}>
            Guarded real-time travel protection with anomaly detection
          </Text>
        </View>
      </View>

      {/* Tab Switch: New Journey vs Past History */}
      <View style={styles.tabSwitchRow}>
        <TouchableOpacity
          style={[styles.tabButton, !showHistory && styles.tabButtonActive]}
          onPress={() => setShowHistory(false)}
        >
          <Navigation size={16} color={!showHistory ? Colors.infoBlue : Colors.textMuted} />
          <Text style={[styles.tabButtonText, !showHistory && styles.tabButtonTextActive]}>
            Plan New Journey
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabButton, showHistory && styles.tabButtonActive]}
          onPress={() => setShowHistory(true)}
        >
          <History size={16} color={showHistory ? Colors.infoBlue : Colors.textMuted} />
          <Text style={[styles.tabButtonText, showHistory && styles.tabButtonTextActive]}>
            Past Journeys ({journeyHistory.length})
          </Text>
        </TouchableOpacity>
      </View>

      {!showHistory ? (
        <View style={styles.setupCard}>
          {/* SECTION 1: Destination Selection */}
          <Text style={styles.sectionHeading}>1. Where are you heading?</Text>
          <View style={styles.inputBox}>
            <MapPin size={18} color={Colors.infoBlue} />
            <TextInput
              style={styles.textInput}
              value={destinationInput}
              onChangeText={(text) => {
                setDestinationInput(text);
                setSelectedDestinationLoc((prev) => ({ ...prev, address: text }));
              }}
              placeholder="Enter destination, area, or address..."
              placeholderTextColor={Colors.textMuted}
            />
          </View>

          {/* Quick Select Popular Safe Hubs */}
          <Text style={styles.subHeading}>Suggested Safe Hubs</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.safeHubsScroll}>
            {POPULAR_SAFE_DESTINATIONS.map((hub) => (
              <TouchableOpacity
                key={hub.name}
                style={[
                  styles.hubChip,
                  destinationInput === hub.name && styles.hubChipActive,
                ]}
                onPress={() => handleSelectSafeHub(hub)}
              >
                <Text
                  style={[
                    styles.hubChipText,
                    destinationInput === hub.name && styles.hubChipTextActive,
                  ]}
                >
                  {hub.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* SECTION 2: Travel Mode Selector */}
          <Text style={[styles.sectionHeading, { marginTop: Spacing.md }]}>2. Travel Mode</Text>
          <View style={styles.modeGrid}>
            {[
              { mode: 'WALKING' as TravelMode, label: 'Walking', icon: Footprints },
              { mode: 'CAB_AUTO' as TravelMode, label: 'Cab / Auto', icon: Car },
              { mode: 'TRANSIT_METRO' as TravelMode, label: 'Metro / Bus', icon: Train },
              { mode: 'DRIVING_TWO_WHEELER' as TravelMode, label: 'Bike / Car', icon: Bike },
            ].map(({ mode, label, icon: IconComponent }) => (
              <TouchableOpacity
                key={mode}
                style={[
                  styles.modeCard,
                  travelMode === mode && styles.modeCardActive,
                ]}
                onPress={() => setTravelMode(mode)}
              >
                <IconComponent
                  size={20}
                  color={travelMode === mode ? Colors.infoBlue : Colors.textMuted}
                />
                <Text
                  style={[
                    styles.modeCardText,
                    travelMode === mode && styles.modeCardTextActive,
                  ]}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* SECTION 3: Estimated Duration & ETA */}
          <View style={styles.rowBetween}>
            <Text style={styles.sectionHeading}>3. Estimated Travel Time</Text>
            <Text style={styles.etaPreviewText}>ETA ~ {calculateEtaString(durationMinutes)}</Text>
          </View>

          <View style={styles.durationSelector}>
            {[15, 30, 45, 60, 90].map((mins) => (
              <TouchableOpacity
                key={mins}
                style={[
                  styles.durationOption,
                  durationMinutes === mins && styles.durationOptionActive,
                ]}
                onPress={() => setDurationMinutes(mins)}
              >
                <Text
                  style={[
                    styles.durationOptionText,
                    durationMinutes === mins && styles.durationOptionTextActive,
                  ]}
                >
                  {mins}m
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* SECTION 4: Select Trusted Contacts */}
          <View style={styles.rowBetween}>
            <Text style={styles.sectionHeading}>4. Trusted Contacts to Alert</Text>
            {contacts.length > 0 && (
              <TouchableOpacity onPress={toggleSelectAllContacts}>
                <Text style={styles.linkText}>
                  {selectedContactIds.length === contacts.length ? 'Deselect All' : 'Select All'}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {contacts.length === 0 ? (
            <View style={styles.noContactsBox}>
              <Users size={16} color={Colors.textMuted} />
              <Text style={styles.noContactsText}>
                No contacts saved. Add contacts from your Profile tab.
              </Text>
            </View>
          ) : (
            <View style={styles.contactsList}>
              {contacts.map((contact) => {
                const isSelected = selectedContactIds.includes(contact.id);
                return (
                  <TouchableOpacity
                    key={contact.id}
                    style={[
                      styles.contactRow,
                      isSelected && styles.contactRowSelected,
                    ]}
                    onPress={() => toggleContactSelection(contact.id)}
                  >
                    {isSelected ? (
                      <CheckSquare size={18} color={Colors.safeGreen} />
                    ) : (
                      <Square size={18} color={Colors.textMuted} />
                    )}
                    <View style={{ flex: 1 }}>
                      <Text style={styles.contactName}>{contact.name}</Text>
                      <Text style={styles.contactPhone}>
                        {contact.phone} • {contact.relationship}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {/* SECTION 5: Configurable Thresholds Accordion */}
          <TouchableOpacity
            style={styles.thresholdHeader}
            onPress={() => setShowThresholdSettings(!showThresholdSettings)}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Sliders size={16} color={Colors.infoBlue} />
              <Text style={styles.thresholdTitle}>Configurable Safety Thresholds</Text>
            </View>
            {showThresholdSettings ? (
              <ChevronUp size={16} color={Colors.textSecondary} />
            ) : (
              <ChevronDown size={16} color={Colors.textSecondary} />
            )}
          </TouchableOpacity>

          {showThresholdSettings && (
            <View style={styles.thresholdBody}>
              {/* Threshold A: Route Corridor Deviation */}
              <Text style={styles.thresholdSub}>Route Deviation Distance</Text>
              <View style={styles.pillOptionsRow}>
                {[200, 500, 1000].map((meters) => (
                  <TouchableOpacity
                    key={meters}
                    style={[
                      styles.pillOption,
                      maxDeviationMeters === meters && styles.pillOptionActive,
                    ]}
                    onPress={() => setMaxDeviationMeters(meters)}
                  >
                    <Text
                      style={[
                        styles.pillOptionText,
                        maxDeviationMeters === meters && styles.pillOptionTextActive,
                      ]}
                    >
                      {meters}m {meters === 500 ? '(Default)' : ''}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Threshold B: Unexpected Stop Duration */}
              <Text style={styles.thresholdSub}>Stationary Stop Tolerance</Text>
              <View style={styles.pillOptionsRow}>
                {[3, 5, 10].map((mins) => (
                  <TouchableOpacity
                    key={mins}
                    style={[
                      styles.pillOption,
                      maxStopDurationMinutes === mins && styles.pillOptionActive,
                    ]}
                    onPress={() => setMaxStopDurationMinutes(mins)}
                  >
                    <Text
                      style={[
                        styles.pillOptionText,
                        maxStopDurationMinutes === mins && styles.pillOptionTextActive,
                      ]}
                    >
                      {mins} mins {mins === 5 ? '(Default)' : ''}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Threshold C: Routine Safety Check-In Frequency */}
              <Text style={styles.thresholdSub}>Periodic Check-in Interval</Text>
              <View style={styles.pillOptionsRow}>
                {[10, 15, 30].map((interval) => (
                  <TouchableOpacity
                    key={interval}
                    style={[
                      styles.pillOption,
                      checkInIntervalMinutes === interval && styles.pillOptionActive,
                    ]}
                    onPress={() => setCheckInIntervalMinutes(interval)}
                  >
                    <Text
                      style={[
                        styles.pillOptionText,
                        checkInIntervalMinutes === interval && styles.pillOptionTextActive,
                      ]}
                    >
                      Every {interval}m {interval === 15 ? '(Default)' : ''}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Threshold D: "Are you safe?" response timeout */}
              <Text style={styles.thresholdSub}>"Are you safe?" Response Timeout</Text>
              <View style={styles.pillOptionsRow}>
                {[30, 60, 120].map((secs) => (
                  <TouchableOpacity
                    key={secs}
                    style={[
                      styles.pillOption,
                      responseTimeoutSeconds === secs && styles.pillOptionActive,
                    ]}
                    onPress={() => setResponseTimeoutSeconds(secs)}
                  >
                    <Text
                      style={[
                        styles.pillOptionText,
                        responseTimeoutSeconds === secs && styles.pillOptionTextActive,
                      ]}
                    >
                      {secs}s {secs === 60 ? '(Default)' : ''}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* Corridor Safety Preview */}
          <View style={styles.corridorPreview}>
            <View style={styles.previewHeader}>
              <ShieldCheck size={18} color={Colors.safeGreen} />
              <Text style={styles.previewTitle}>Corridor Safety Analysis</Text>
            </View>
            <Text style={styles.previewDesc}>
              Active corridor coverage with 24/7 safe havens and police patrol presence along the
              route. Geofenced anomaly supervision activates as soon as monitoring begins.
            </Text>
            <View style={styles.previewPills}>
              <Text style={styles.pillTag}>✓ Streetlights Verified</Text>
              <Text style={styles.pillTag}>✓ 2 Police Booths</Text>
              <Text style={styles.pillTag}>✓ Safe Havens en Route</Text>
            </View>
          </View>

          {/* CTA: Start Journey Button */}
          <TouchableOpacity
            style={styles.startBtn}
            onPress={handleStartJourney}
            activeOpacity={0.85}
          >
            <Navigation size={20} color={Colors.textLight} />
            <Text style={styles.startBtnText}>Start Safety Journey</Text>
          </TouchableOpacity>
        </View>
      ) : (
        /* PAST JOURNEY HISTORY VIEW */
        <View style={styles.historyContainer}>
          {journeyHistory.length === 0 ? (
            <View style={styles.emptyHistoryBox}>
              <History size={32} color={Colors.textMuted} />
              <Text style={styles.emptyHistoryTitle}>No Past Journeys Yet</Text>
              <Text style={styles.emptyHistorySub}>
                When you complete monitored journeys, your logs will appear here.
              </Text>
            </View>
          ) : (
            journeyHistory.map((item) => (
              <View key={item.id} style={styles.historyCard}>
                <View style={styles.historyTopRow}>
                  <Text style={styles.historyDestTitle}>{item.destinationName}</Text>
                  <View
                    style={[
                      styles.historyStatusBadge,
                      item.status === 'COMPLETED'
                        ? styles.badgeCompleted
                        : item.status === 'ESCALATED'
                        ? styles.badgeEscalated
                        : styles.badgeCancelled,
                    ]}
                  >
                    <Text
                      style={[
                        styles.historyStatusText,
                        item.status === 'COMPLETED'
                          ? { color: Colors.safeGreen }
                          : item.status === 'ESCALATED'
                          ? { color: Colors.emergencyRed }
                          : { color: Colors.textMuted },
                      ]}
                    >
                      {item.status}
                    </Text>
                  </View>
                </View>

                <View style={styles.historyMetaRow}>
                  <Text style={styles.historyMetaText}>
                    📅 {new Date(item.startedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })} at{' '}
                    {new Date(item.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </Text>
                  <Text style={styles.historyMetaText}>
                    ⏱️ {item.totalDurationMinutes} mins • {item.totalDistanceKm} km
                  </Text>
                </View>

                {item.incidentAlertsCount > 0 && (
                  <View style={styles.historyAlertNote}>
                    <AlertTriangle size={12} color={Colors.warningAmber} />
                    <Text style={styles.historyAlertText}>
                      {item.incidentAlertsCount} safety advisory events logged
                    </Text>
                  </View>
                )}
              </View>
            ))
          )}
        </View>
      )}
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
  headerArea: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm + 2,
    marginBottom: Spacing.md,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.infoBlueMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textLight,
  },
  headerSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  tabSwitchRow: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceDark,
    borderRadius: Radius.md,
    padding: 4,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: Radius.sm,
  },
  tabButtonActive: {
    backgroundColor: Colors.surfaceCard,
  },
  tabButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  tabButtonTextActive: {
    color: Colors.infoBlue,
  },
  setupCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  sectionHeading: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textLight,
    marginBottom: 8,
  },
  subHeading: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
    marginBottom: 6,
    marginTop: 4,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceDark,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.sm + 2,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    gap: 8,
    marginBottom: Spacing.sm,
  },
  textInput: {
    flex: 1,
    color: Colors.textLight,
    paddingVertical: 12,
    fontSize: 14,
  },
  safeHubsScroll: {
    flexDirection: 'row',
    marginBottom: Spacing.md,
  },
  hubChip: {
    backgroundColor: Colors.surfaceDark,
    borderRadius: Radius.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    marginRight: 8,
  },
  hubChipActive: {
    backgroundColor: Colors.infoBlueMuted,
    borderColor: Colors.infoBlue,
  },
  hubChipText: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  hubChipTextActive: {
    color: Colors.infoBlue,
    fontWeight: '800',
  },
  modeGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: Spacing.md,
  },
  modeCard: {
    flex: 1,
    backgroundColor: Colors.surfaceDark,
    borderRadius: Radius.md,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    gap: 4,
  },
  modeCardActive: {
    backgroundColor: Colors.infoBlueMuted,
    borderColor: Colors.infoBlue,
  },
  modeCardText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
    textAlign: 'center',
  },
  modeCardTextActive: {
    color: Colors.infoBlue,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  etaPreviewText: {
    fontSize: 12,
    color: Colors.safeGreen,
    fontWeight: '700',
  },
  durationSelector: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: Spacing.md,
  },
  durationOption: {
    flex: 1,
    backgroundColor: Colors.surfaceDark,
    borderRadius: Radius.md,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  durationOptionActive: {
    backgroundColor: Colors.infoBlueMuted,
    borderColor: Colors.infoBlue,
  },
  durationOptionText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  durationOptionTextActive: {
    color: Colors.infoBlue,
  },
  linkText: {
    fontSize: 11,
    color: Colors.infoBlue,
    fontWeight: '700',
  },
  noContactsBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.surfaceDark,
    padding: Spacing.md,
    borderRadius: Radius.md,
    marginBottom: Spacing.md,
  },
  noContactsText: {
    fontSize: 12,
    color: Colors.textMuted,
    flex: 1,
  },
  contactsList: {
    gap: 6,
    marginBottom: Spacing.md,
  },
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
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
  },
  contactName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textLight,
  },
  contactPhone: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  thresholdHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surfaceDark,
    padding: 12,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    marginBottom: Spacing.sm,
  },
  thresholdTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textLight,
  },
  thresholdBody: {
    backgroundColor: Colors.surfaceDark,
    padding: 12,
    borderRadius: Radius.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  thresholdSub: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginTop: 6,
    marginBottom: 4,
  },
  pillOptionsRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 8,
  },
  pillOption: {
    flex: 1,
    backgroundColor: Colors.surfaceCard,
    paddingVertical: 7,
    alignItems: 'center',
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  pillOptionActive: {
    borderColor: Colors.infoBlue,
    backgroundColor: Colors.infoBlueMuted,
  },
  pillOptionText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  pillOptionTextActive: {
    color: Colors.infoBlue,
  },
  corridorPreview: {
    backgroundColor: Colors.surfaceDark,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.25)',
    marginVertical: Spacing.sm,
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  previewTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.safeGreen,
  },
  previewDesc: {
    fontSize: 11,
    color: Colors.textSecondary,
    lineHeight: 16,
    marginTop: 4,
  },
  previewPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  pillTag: {
    fontSize: 10,
    color: Colors.textLight,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
  },
  startBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.infoBlue,
    borderRadius: Radius.md,
    paddingVertical: 14,
    marginTop: Spacing.md,
  },
  startBtnText: {
    fontSize: 15,
    fontWeight: '900',
    color: Colors.textLight,
  },
  // History Styles
  historyContainer: {
    gap: 10,
  },
  emptyHistoryBox: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    marginTop: Spacing.md,
  },
  emptyHistoryTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textLight,
    marginTop: 10,
  },
  emptyHistorySub: {
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 4,
  },
  historyCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  historyTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  historyDestTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textLight,
    flex: 1,
  },
  historyStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
  },
  badgeCompleted: {
    backgroundColor: Colors.safeGreenMuted,
  },
  badgeEscalated: {
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
  },
  badgeCancelled: {
    backgroundColor: Colors.surfaceDark,
  },
  historyStatusText: {
    fontSize: 10,
    fontWeight: '900',
  },
  historyMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  historyMetaText: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  historyAlertNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
  },
  historyAlertText: {
    fontSize: 10,
    color: Colors.warningAmber,
    fontWeight: '700',
  },
});
