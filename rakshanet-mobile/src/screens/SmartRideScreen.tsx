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
  Car,
  Shield,
  Scan,
  MapPin,
  User,
  Phone,
  CheckSquare,
  Square,
  Info,
  History,
  AlertTriangle,
  ChevronRight,
  Clock,
  CheckCircle,
} from 'lucide-react-native';
import { Colors, Spacing, Radius } from '../theme';
import { useSafety } from '../context/SafetyContext';
import { ActiveRideScreen } from './ActiveRideScreen';
import { PlateScannerModal } from '../components/PlateScannerModal';
import type { VehicleType, Location } from '../types';

const POPULAR_RIDE_DESTINATIONS = [
  'Kempegowda International Airport (BLR)',
  'Indiranagar Metro Station',
  'Manyata Tech Park, Gate 1',
  'Koramangala 5th Block',
  'Central Railway Station, Majestic',
];

export const SmartRideScreen: React.FC = () => {
  const {
    activeRide,
    startRide,
    currentLocation,
    contacts,
    rideHistory,
  } = useSafety();

  // If a ride is active, display the Active Ride HUD directly
  if (activeRide) {
    return <ActiveRideScreen ride={activeRide} />;
  }

  // Setup form states
  const [activeTab, setActiveTab] = useState<'plan' | 'history'>('plan');
  const [vehicleType, setVehicleType] = useState<VehicleType>('CAB');
  const [vehicleNumber, setVehicleNumber] = useState<string>('');
  const [driverName, setDriverName] = useState<string>('');
  const [driverPhone, setDriverPhone] = useState<string>('');
  const [destinationInput, setDestinationInput] = useState<string>('Indiranagar Metro Station');
  const [selectedContactIds, setSelectedContactIds] = useState<string[]>(
    contacts.map((c) => c.id)
  );
  const [scannedViaOcr, setScannedViaOcr] = useState<boolean>(false);
  const [showScannerModal, setShowScannerModal] = useState<boolean>(false);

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

  const handlePlateCaptured = (plate: string, viaOcr: boolean) => {
    setVehicleNumber(plate);
    setScannedViaOcr(viaOcr);
  };

  const handleStartRide = async () => {
    if (!vehicleNumber.trim()) {
      Alert.alert('Vehicle Number Required', 'Please enter or scan the vehicle registration number.');
      return;
    }

    if (!driverName.trim()) {
      Alert.alert('Driver Name Required', 'Please enter the driver name.');
      return;
    }

    if (!destinationInput.trim()) {
      Alert.alert('Destination Required', 'Please enter your ride destination.');
      return;
    }

    const hasCoords = currentLocation && !currentLocation.isUnavailable && (currentLocation.lat !== 0 || currentLocation.lng !== 0);
    const destLoc: Location = {
      lat: hasCoords ? (currentLocation?.lat || 0) + 0.025 : 0,
      lng: hasCoords ? (currentLocation?.lng || 0) + 0.035 : 0,
      address: destinationInput,
      isUnavailable: !hasCoords,
    };

    try {
      await startRide({
        vehicleType,
        vehicleNumber: vehicleNumber.trim().toUpperCase(),
        driverName: driverName.trim(),
        driverPhone: driverPhone.trim() || undefined,
        destinationName: destinationInput,
        destinationLocation: destLoc,
        selectedContactIds,
        scannedViaOcr,
      });
    } catch (err: any) {
      Alert.alert('Unable to Start Ride', err?.message || 'Check location permissions and try again.');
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
          <Car size={24} color={Colors.infoBlue} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Smart Ride Safety</Text>
          <Text style={styles.headerSub}>
            Protected ride tracking for taxis, autos, cabs & private transit
          </Text>
        </View>
      </View>

      {/* Tabs: Plan Ride vs Past History */}
      <View style={styles.tabSwitchRow}>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'plan' && styles.tabButtonActive]}
          onPress={() => setActiveTab('plan')}
        >
          <Car size={16} color={activeTab === 'plan' ? Colors.infoBlue : Colors.textMuted} />
          <Text style={[styles.tabButtonText, activeTab === 'plan' && styles.tabButtonTextActive]}>
            Start Protected Ride
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'history' && styles.tabButtonActive]}
          onPress={() => setActiveTab('history')}
        >
          <History size={16} color={activeTab === 'history' ? Colors.infoBlue : Colors.textMuted} />
          <Text style={[styles.tabButtonText, activeTab === 'history' && styles.tabButtonTextActive]}>
            Ride History ({rideHistory.length})
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'plan' ? (
        <View style={styles.setupCard}>
          {/* External Integration Notice */}
          <View style={styles.integrationNotice}>
            <Info size={16} color={Colors.warningAmber} />
            <View style={{ flex: 1 }}>
              <Text style={styles.integrationTitle}>Integration Status Notice</Text>
              <Text style={styles.integrationDesc}>
                Commercial ride provider syncs (Uber / Ola / Rapido) and Government VAHAN RTO
                databases are currently <Text style={{ fontWeight: '800' }}>DISCONNECTED</Text>.
                Manual Protection Mode is active with live GPS corridor tracking and guardian SMS alerts.
              </Text>
            </View>
          </View>

          {/* Section 1: Vehicle Type Selector */}
          <Text style={styles.sectionHeading}>1. Select Vehicle Type</Text>
          <View style={styles.vehicleTypeGrid}>
            {[
              { type: 'CAB' as VehicleType, label: 'Cab / Sedan' },
              { type: 'AUTO' as VehicleType, label: 'Auto Rickshaw' },
              { type: 'TAXI' as VehicleType, label: 'Taxi' },
              { type: 'OTHER' as VehicleType, label: 'Other / Private' },
            ].map(({ type, label }) => (
              <TouchableOpacity
                key={type}
                style={[
                  styles.vehicleTypeCard,
                  vehicleType === type && styles.vehicleTypeCardActive,
                ]}
                onPress={() => setVehicleType(type)}
              >
                <Text
                  style={[
                    styles.vehicleTypeText,
                    vehicleType === type && styles.vehicleTypeTextActive,
                  ]}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Section 2: Vehicle Number & Scanner Action */}
          <Text style={styles.sectionHeading}>2. Vehicle Registration Number</Text>
          <View style={styles.inputWithAction}>
            <TextInput
              style={styles.textInput}
              value={vehicleNumber}
              onChangeText={setVehicleNumber}
              placeholder="e.g. KA 01 AB 1234"
              placeholderTextColor={Colors.textMuted}
              autoCapitalize="characters"
            />
            <TouchableOpacity
              style={styles.scanActionBtn}
              onPress={() => setShowScannerModal(true)}
              activeOpacity={0.85}
            >
              <Scan size={16} color={Colors.infoBlue} />
              <Text style={styles.scanActionBtnText}>Scan Plate</Text>
            </TouchableOpacity>
          </View>
          {scannedViaOcr && (
            <Text style={styles.ocrTag}>✓ Extracted via Camera Optical Scanner</Text>
          )}

          {/* Section 3: Driver Details */}
          <Text style={styles.sectionHeading}>3. Driver Information</Text>
          <View style={styles.inputBox}>
            <User size={16} color={Colors.textMuted} />
            <TextInput
              style={styles.textInput}
              value={driverName}
              onChangeText={setDriverName}
              placeholder="Driver's Full Name"
              placeholderTextColor={Colors.textMuted}
            />
          </View>

          <View style={styles.inputBox}>
            <Phone size={16} color={Colors.textMuted} />
            <TextInput
              style={styles.textInput}
              value={driverPhone}
              onChangeText={setDriverPhone}
              placeholder="Driver Phone Number (Optional)"
              placeholderTextColor={Colors.textMuted}
              keyboardType="phone-pad"
            />
          </View>

          {/* Section 4: Destination */}
          <Text style={styles.sectionHeading}>4. Destination</Text>
          <View style={styles.inputBox}>
            <MapPin size={16} color={Colors.infoBlue} />
            <TextInput
              style={styles.textInput}
              value={destinationInput}
              onChangeText={setDestinationInput}
              placeholder="Where is the vehicle taking you?"
              placeholderTextColor={Colors.textMuted}
            />
          </View>

          <Text style={styles.subHeading}>Suggested Destinations</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.destScroll}>
            {POPULAR_RIDE_DESTINATIONS.map((dest) => (
              <TouchableOpacity
                key={dest}
                style={[
                  styles.destChip,
                  destinationInput === dest && styles.destChipActive,
                ]}
                onPress={() => setDestinationInput(dest)}
              >
                <Text
                  style={[
                    styles.destChipText,
                    destinationInput === dest && styles.destChipTextActive,
                  ]}
                  numberOfLines={1}
                >
                  {dest}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Section 5: Trusted Contacts */}
          <View style={styles.rowBetween}>
            <Text style={styles.sectionHeading}>5. Trusted Contacts to Alert</Text>
            {contacts.length > 0 && (
              <TouchableOpacity onPress={toggleSelectAllContacts}>
                <Text style={styles.linkText}>
                  {selectedContactIds.length === contacts.length ? 'Deselect All' : 'Select All'}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.contactsList}>
            {contacts.map((contact) => {
              const isSelected = selectedContactIds.includes(contact.id);
              return (
                <TouchableOpacity
                  key={contact.id}
                  style={[styles.contactRow, isSelected && styles.contactRowSelected]}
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

          {/* CTA: Start Protected Ride Button */}
          <TouchableOpacity
            style={styles.startRideBtn}
            onPress={handleStartRide}
            activeOpacity={0.85}
          >
            <Shield size={20} color={Colors.textLight} />
            <Text style={styles.startRideBtnText}>Start Protected Smart Ride</Text>
          </TouchableOpacity>
        </View>
      ) : (
        /* Ride History Tab */
        <View style={styles.historyContainer}>
          {rideHistory.length === 0 ? (
            <View style={styles.emptyHistoryBox}>
              <History size={32} color={Colors.textMuted} />
              <Text style={styles.emptyHistoryTitle}>No Past Protected Rides</Text>
              <Text style={styles.emptyHistorySub}>
                When you complete protected taxi or cab rides, records will appear here.
              </Text>
            </View>
          ) : (
            rideHistory.map((item) => (
              <View key={item.id} style={styles.historyCard}>
                <View style={styles.historyTopRow}>
                  <Text style={styles.historyVehicleNumber}>{item.vehicleNumber}</Text>
                  <View
                    style={[
                      styles.historyStatusBadge,
                      item.status === 'ARRIVED_SAFELY'
                        ? styles.badgeCompleted
                        : item.status === 'ESCALATED'
                        ? styles.badgeEscalated
                        : styles.badgeCancelled,
                    ]}
                  >
                    <Text
                      style={[
                        styles.historyStatusText,
                        item.status === 'ARRIVED_SAFELY'
                          ? { color: Colors.safeGreen }
                          : item.status === 'ESCALATED'
                          ? { color: Colors.emergencyRed }
                          : { color: Colors.textMuted },
                      ]}
                    >
                      {item.status === 'ARRIVED_SAFELY' ? 'ARRIVED SAFELY' : item.status}
                    </Text>
                  </View>
                </View>

                <Text style={styles.historyDestText}>To: {item.destinationName}</Text>
                <Text style={styles.historyDriverText}>
                  Driver: {item.driverName} • {item.vehicleType}
                </Text>

                <View style={styles.historyMetaRow}>
                  <Text style={styles.historyMetaText}>
                    📅 {new Date(item.startedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })} at{' '}
                    {new Date(item.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </Text>
                  <Text style={styles.historyMetaText}>⏱️ {item.totalDurationMinutes} mins</Text>
                </View>

                {item.alertsCount > 0 && (
                  <View style={styles.historyAlertNote}>
                    <AlertTriangle size={12} color={Colors.warningAmber} />
                    <Text style={styles.historyAlertText}>
                      {item.alertsCount} telemetry alerts logged
                    </Text>
                  </View>
                )}
              </View>
            ))
          )}
        </View>
      )}

      {/* Plate Scanner Modal */}
      <PlateScannerModal
        visible={showScannerModal}
        onClose={() => setShowScannerModal(false)}
        onPlateCaptured={handlePlateCaptured}
      />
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
  integrationNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    borderRadius: Radius.md,
    padding: 10,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.25)',
  },
  integrationTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.warningAmber,
  },
  integrationDesc: {
    fontSize: 11,
    color: Colors.textSecondary,
    lineHeight: 16,
    marginTop: 2,
  },
  sectionHeading: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textLight,
    marginBottom: 8,
    marginTop: 6,
  },
  vehicleTypeGrid: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: Spacing.md,
  },
  vehicleTypeCard: {
    flex: 1,
    backgroundColor: Colors.surfaceDark,
    borderRadius: Radius.md,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  vehicleTypeCardActive: {
    backgroundColor: Colors.infoBlueMuted,
    borderColor: Colors.infoBlue,
  },
  vehicleTypeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  vehicleTypeTextActive: {
    color: Colors.infoBlue,
  },
  inputWithAction: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceDark,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    paddingLeft: Spacing.sm + 2,
    paddingRight: 6,
    marginBottom: 4,
  },
  textInput: {
    flex: 1,
    color: Colors.textLight,
    paddingVertical: 12,
    fontSize: 14,
  },
  scanActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.infoBlueMuted,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: Radius.sm,
  },
  scanActionBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.infoBlue,
  },
  ocrTag: {
    fontSize: 11,
    color: Colors.safeGreen,
    fontWeight: '700',
    marginBottom: Spacing.sm,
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
  subHeading: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
    marginBottom: 6,
  },
  destScroll: {
    flexDirection: 'row',
    marginBottom: Spacing.md,
  },
  destChip: {
    backgroundColor: Colors.surfaceDark,
    borderRadius: Radius.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    marginRight: 6,
    maxWidth: 240,
  },
  destChipActive: {
    backgroundColor: Colors.infoBlueMuted,
    borderColor: Colors.infoBlue,
  },
  destChipText: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  destChipTextActive: {
    color: Colors.infoBlue,
    fontWeight: '800',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  linkText: {
    fontSize: 11,
    color: Colors.infoBlue,
    fontWeight: '700',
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
  startRideBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.infoBlue,
    borderRadius: Radius.md,
    paddingVertical: 14,
    marginTop: Spacing.sm,
  },
  startRideBtnText: {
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
  historyVehicleNumber: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.textLight,
    letterSpacing: 0.5,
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
  historyDestText: {
    fontSize: 13,
    color: Colors.textLight,
    fontWeight: '700',
  },
  historyDriverText: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  historyMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  historyMetaText: {
    fontSize: 10,
    color: Colors.textMuted,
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

