import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import {
  Navigation,
  Phone,
  MapPin,
  AlertTriangle,
  Volume2,
  VolumeX,
  Shield,
  Radio,
  ChevronRight,
  Battery,
  BatteryLow,
  BatteryWarning,
  Car,
  Clock,
  ShieldAlert,
  PhoneIncoming,
  Zap,
  Sparkles,
  ShieldCheck,
  HeartHandshake,
} from 'lucide-react-native';
import { Colors, Spacing, Radius } from '../theme';
import { useSafety } from '../context/SafetyContext';
import { SOSBigButton } from '../components/SOSBigButton';
import { SafetyStatusCard } from '../components/SafetyStatusCard';
import { SAFETY_ALERTS_DATA } from '../services/safetyDataService';
import { EmergencyNumbers } from '../config';

interface HomeScreenProps {
  onNavigateToJourney: () => void;
  onNavigateToRide: () => void;
  onNavigateToCheckIn: () => void;
  onNavigateToSafety: (subview?: string) => void;
  onNavigateToContacts: () => void;
  onNavigateToSOSCenter: () => void;
  onActivateThreatMode: () => void;
  onNavigateToFakeCall: () => void;
  onNavigateToBatterySafety: () => void;
  onOpenRakshaAi?: () => void;
  onOpenPublicServiceHub?: () => void;
  onOpenDailyLifeProtection?: () => void;
  onOpenSafePlacesMap?: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onNavigateToJourney,
  onNavigateToRide,
  onNavigateToCheckIn,
  onNavigateToSafety,
  onNavigateToContacts,
  onNavigateToSOSCenter,
  onActivateThreatMode,
  onNavigateToFakeCall,
  onNavigateToBatterySafety,
  onOpenRakshaAi,
  onOpenPublicServiceHub,
  onOpenDailyLifeProtection,
  onOpenSafePlacesMap,
}) => {
  const {
    activeSOS,
    triggerSOS,
    resolveSOS,
    cancelAccidentalSOS,
    isSirenActive,
    toggleSiren,
    contacts,
    battery,
    batterySafetyState,
    callEmergencyNumber,
    activeJourney,
    activeRide,
  } = useSafety();

  const isGracePeriod = activeSOS?.isGracePeriodActive && (activeSOS.cancelCountdownSeconds ?? 0) > 0;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer} showsVerticalScrollIndicator={false}>
      {/* 1. Top Safety Status & Location Card */}
      <SafetyStatusCard />

      {/* 2. Hero Centerpiece: Large SOS Button */}
      <View style={styles.sosSection}>
        {/* Accidental cancellation countdown banner */}
        {isGracePeriod && (
          <View style={styles.gracePeriodHomeBanner}>
            <Text style={styles.gracePeriodHomeTitle}>
              ⚠️ BROADCASTING IN {activeSOS?.cancelCountdownSeconds}s...
            </Text>
            <TouchableOpacity
              style={styles.gracePeriodHomeBtn}
              onPress={() => cancelAccidentalSOS('Accidental tap on Home screen')}
              activeOpacity={0.85}
            >
              <Text style={styles.gracePeriodHomeBtnText}>CANCEL (ACCIDENTAL TAP)</Text>
            </TouchableOpacity>
          </View>
        )}

        <SOSBigButton
          isActive={!!activeSOS}
          onPress={() => triggerSOS({ alertMode: 'LOUD', category: 'GENERAL_EMERGENCY' })}
          onResolve={resolveSOS}
        />
        <Text style={styles.sosDescription}>
          {activeSOS
            ? `🚨 ${activeSOS.alertMode} SOS ACTIVE • Category: ${activeSOS.category}`
            : 'One-tap alerts trusted contacts, triggers siren & broadcasts live GPS'}
        </Text>

        <View style={styles.sosActionsRow}>
          {/* Siren Sound Toggle Quick Action */}
          <TouchableOpacity
            style={[styles.sirenQuickPill, isSirenActive && styles.sirenQuickPillActive]}
            onPress={toggleSiren}
            activeOpacity={0.75}
          >
            {isSirenActive ? (
              <VolumeX size={15} color={Colors.textLight} />
            ) : (
              <Volume2 size={15} color={Colors.emergencyRed} />
            )}
            <Text style={[styles.sirenQuickText, isSirenActive && { color: Colors.textLight }]}>
              {isSirenActive ? 'Silence Siren' : 'Test Siren'}
            </Text>
          </TouchableOpacity>

          {/* Covert Silent SOS Trigger */}
          {!activeSOS && (
            <TouchableOpacity
              style={styles.silentQuickPill}
              onPress={() =>
                triggerSOS({
                  alertMode: 'SILENT',
                  category: 'GENERAL_EMERGENCY',
                  source: 'IN_APP_BUTTON',
                })
              }
              activeOpacity={0.75}
            >
              <ShieldAlert size={15} color="#A78BFA" />
              <Text style={styles.silentQuickText}>Silent SOS</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* 3. Battery Awareness Advisory (if low battery) */}
      {battery.isLowBattery && (
        <TouchableOpacity
          style={styles.lowBatteryAlert}
          onPress={onNavigateToBatterySafety}
          activeOpacity={0.85}
        >
          {batterySafetyState?.warningLevel === 'CRITICAL' ? (
            <BatteryWarning size={18} color={Colors.emergencyRed} />
          ) : batterySafetyState?.warningLevel === 'LOW' ? (
            <BatteryLow size={18} color={'#F97316'} />
          ) : (
            <Battery size={18} color={Colors.warningAmber} />
          )}
          <View style={{ flex: 1 }}>
            <Text style={[
              styles.lowBatteryTitle,
              batterySafetyState?.warningLevel === 'CRITICAL' && { color: Colors.emergencyRed },
              batterySafetyState?.warningLevel === 'LOW' && { color: '#F97316' },
            ]}>
              {batterySafetyState?.warningLevel === 'CRITICAL'
                ? `Critical Battery (${battery.level}%)`
                : batterySafetyState?.warningLevel === 'LOW'
                ? `Low Battery (${battery.level}%)`
                : `Battery Advisory (${battery.level}%)`}
            </Text>
            <Text style={styles.lowBatteryText}>
              {batterySafetyState?.isSavingsModeActive
                ? '⚡ Savings mode active — SOS fully preserved. Tap to manage.'
                : 'Enable Battery Safety Mode to extend emergency tracking. Tap to manage.'}
            </Text>
          </View>
          {batterySafetyState?.isSavingsModeActive ? (
            <Zap size={16} color={Colors.warningAmber} />
          ) : (
            <ChevronRight size={16} color={Colors.textMuted} />
          )}
        </TouchableOpacity>
      )}

      {/* 4. Active Safe Journey Banner (if journey ongoing) */}
      {activeJourney && (
        <TouchableOpacity
          style={styles.activeJourneyBanner}
          onPress={onNavigateToJourney}
          activeOpacity={0.85}
        >
          <View style={styles.journeyIconBadge}>
            <Radio size={18} color={Colors.infoBlue} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.activeJourneyTitle}>Journey Active: {activeJourney.destinationName}</Text>
            <Text style={styles.activeJourneySub}>Next check-in due soon • Tap to manage</Text>
          </View>
          <ChevronRight size={18} color={Colors.textMuted} />
        </TouchableOpacity>
      )}

      {/* 4b. Active Smart Ride Banner (if ride ongoing) */}
      {activeRide && (
        <TouchableOpacity
          style={styles.activeRideBanner}
          onPress={onNavigateToRide}
          activeOpacity={0.85}
        >
          <View style={styles.rideIconBadge}>
            <Car size={18} color={Colors.safeGreen} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.activeRideTitle}>
              Ride Active: {activeRide.vehicleNumber} ({activeRide.vehicleType})
            </Text>
            <Text style={styles.activeRideSub}>
              Driver: {activeRide.driverName} • Tap to manage
            </Text>
          </View>
          <ChevronRight size={18} color={Colors.textMuted} />
        </TouchableOpacity>
      )}

      {/* 5. THREAT MODE — Full-width activation card */}
      <TouchableOpacity
        style={styles.threatModeCard}
        onPress={onActivateThreatMode}
        activeOpacity={0.85}
      >
        <View style={styles.threatModeLeft}>
          <View style={styles.threatModeIconBox}>
            <ShieldAlert size={26} color={Colors.warningAmber} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.threatModeTitle}>I Feel Unsafe</Text>
            <Text style={styles.threatModeDesc}>
              Activate Threat Mode — find safe places, alert contacts, silent SOS
            </Text>
          </View>
        </View>
        <View style={styles.threatModeArrow}>
          <ChevronRight size={16} color={Colors.warningAmber} />
        </View>
      </TouchableOpacity>

      {/* 5b. DAILY LIFE PROTECTION HUB CARD */}
      <TouchableOpacity
        style={styles.dailyLifeCard}
        onPress={onOpenDailyLifeProtection}
        activeOpacity={0.85}
      >
        <View style={styles.threatModeLeft}>
          <View style={styles.dailyLifeIconBox}>
            <ShieldCheck size={26} color="#10B981" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.dailyLifeTitle}>Daily Life Protection</Text>
            <Text style={styles.dailyLifeDesc}>
              Public transit, college/hostel, workplace, family circles & domestic safety
            </Text>
          </View>
        </View>
        <View style={styles.threatModeArrow}>
          <ChevronRight size={16} color="#10B981" />
        </View>
      </TouchableOpacity>

      {/* 5c. SAFE PLACES & RADAR MAP INTELLIGENCE CARD */}
      <TouchableOpacity
        style={styles.safePlacesCard}
        onPress={onOpenSafePlacesMap}
        activeOpacity={0.85}
      >
        <View style={styles.threatModeLeft}>
          <View style={styles.safePlacesIconBox}>
            <MapPin size={26} color="#3B82F6" />
          </View>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={styles.safePlacesTitle}>Safe Places & Radar Map</Text>
              <View style={styles.verifiedTag}>
                <Text style={styles.verifiedTagText}>GOVT VERIFIED</Text>
              </View>
            </View>
            <Text style={styles.safePlacesDesc}>
              10 civic categories: Police, Hospitals, Sakhi Centres, Shelters & Hazard reporting
            </Text>
          </View>
        </View>
        <View style={styles.threatModeArrow}>
          <ChevronRight size={16} color="#3B82F6" />
        </View>
      </TouchableOpacity>

      {/* RAKSHA AI Emergency Assistant Card */}
      <TouchableOpacity
        style={styles.rakshaAiCard}
        onPress={onOpenRakshaAi}
        activeOpacity={0.85}
      >
        <View style={styles.rakshaAiIconBox}>
          <Sparkles size={22} color={Colors.textLight} />
        </View>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={styles.rakshaAiTitle}>RAKSHA AI</Text>
            <View style={styles.rakshaAiTag}>
              <Text style={styles.rakshaAiTagText}>EMERGENCY ASSISTANT</Text>
            </View>
          </View>
          <Text style={styles.rakshaAiDesc}>
            Action-oriented safety response for harassment, lost, or suspicious threats
          </Text>
        </View>
        <ChevronRight size={16} color={Colors.primary} />
      </TouchableOpacity>

      {/* Fake Call — discreet safety tool */}
      <TouchableOpacity
        style={styles.fakeCallCard}
        onPress={onNavigateToFakeCall}
        activeOpacity={0.85}
      >
        <View style={styles.fakeCallIconBox}>
          <PhoneIncoming size={22} color={Colors.infoBlue} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.fakeCallTitle}>Fake Call</Text>
          <Text style={styles.fakeCallDesc}>
            Trigger a simulated call to safely exit an uncomfortable situation
          </Text>
        </View>
        <ChevronRight size={16} color={Colors.infoBlue} />
      </TouchableOpacity>

      {/* Battery Safety Mode — tappable card */}
      <TouchableOpacity
        style={[
          styles.batteryCard,
          batterySafetyState?.isSavingsModeActive && styles.batteryCardActive,
        ]}
        onPress={onNavigateToBatterySafety}
        activeOpacity={0.85}
      >
        <View style={[
          styles.batteryIconBox,
          batterySafetyState?.isSavingsModeActive && { backgroundColor: 'rgba(245,158,11,0.15)' },
        ]}>
          {batterySafetyState?.isSavingsModeActive ? (
            <Zap size={20} color={Colors.warningAmber} />
          ) : (
            <Battery size={20} color={Colors.textMuted} />
          )}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[
            styles.batteryCardTitle,
            batterySafetyState?.isSavingsModeActive && { color: Colors.warningAmber },
          ]}>
            {batterySafetyState?.isSavingsModeActive
              ? 'Battery Safety Mode: ON'
              : 'Battery Safety Mode'}
          </Text>
          <Text style={styles.batteryCardDesc}>
            {batterySafetyState?.isSavingsModeActive
              ? `Savings active — ${battery.level ?? '?'}% battery. SOS preserved.`
              : `Configure low-battery protection thresholds and emergency location saving`}
          </Text>
        </View>
        <ChevronRight size={16} color={Colors.textMuted} />
      </TouchableOpacity>

      {/* 6. Quick Action Grid: Journey, Ride, Check-In, SOS Center */}
      <View style={styles.actionsGrid}>        {/* Quick Start Journey */}
        <TouchableOpacity
          style={[styles.actionCard, { borderColor: 'rgba(59, 130, 246, 0.3)' }]}
          onPress={onNavigateToJourney}
          activeOpacity={0.8}
        >
          <View style={[styles.actionIconBox, { backgroundColor: 'rgba(59, 130, 246, 0.15)' }]}>
            <Navigation size={22} color={Colors.infoBlue} />
          </View>
          <Text style={styles.actionCardTitle}>Safe Journey</Text>
          <Text style={styles.actionCardDesc}>Route check-ins & arrival alerts</Text>
        </TouchableOpacity>

        {/* Smart Ride Safety */}
        <TouchableOpacity
          style={[styles.actionCard, { borderColor: 'rgba(16, 185, 129, 0.3)' }]}
          onPress={onNavigateToRide}
          activeOpacity={0.8}
        >
          <View style={[styles.actionIconBox, { backgroundColor: 'rgba(16, 185, 129, 0.15)' }]}>
            <Car size={22} color={Colors.safeGreen} />
          </View>
          <Text style={styles.actionCardTitle}>Smart Ride</Text>
          <Text style={styles.actionCardDesc}>Protect taxi, cab & auto rides</Text>
        </TouchableOpacity>

        {/* Safe Check-In */}
        <TouchableOpacity
          style={[styles.actionCard, { borderColor: 'rgba(20, 184, 166, 0.3)' }]}
          onPress={onNavigateToCheckIn}
          activeOpacity={0.8}
        >
          <View style={[styles.actionIconBox, { backgroundColor: 'rgba(20, 184, 166, 0.15)' }]}>
            <Clock size={22} color={Colors.tealAccent} />
          </View>
          <Text style={styles.actionCardTitle}>Check-In</Text>
          <Text style={styles.actionCardDesc}>Scheduled safety confirmations</Text>
        </TouchableOpacity>

        {/* SOS Center */}
        <TouchableOpacity
          style={[styles.actionCard, { borderColor: 'rgba(225, 29, 72, 0.3)' }]}
          onPress={onNavigateToSOSCenter}
          activeOpacity={0.8}
        >
          <View style={[styles.actionIconBox, { backgroundColor: 'rgba(225, 29, 72, 0.15)' }]}>
            <Shield size={22} color={Colors.primary} />
          </View>
          <Text style={styles.actionCardTitle}>SOS Center</Text>
          <Text style={styles.actionCardDesc}>Evidence, siren & dispatch hub</Text>
        </TouchableOpacity>
      </View>

      {/* 6. Trusted Contacts Shortcut Row */}
      <TouchableOpacity
        style={styles.contactsShortcutCard}
        onPress={onNavigateToContacts}
        activeOpacity={0.85}
      >
        <View style={styles.contactsIconBox}>
          <Phone size={20} color={Colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <View style={styles.contactsTitleRow}>
            <Text style={styles.contactsCardTitle}>Trusted Emergency Contacts</Text>
            <Text style={styles.contactsCountBadge}>{contacts.length} Active</Text>
          </View>
          <Text style={styles.contactsCardSub}>
            {contacts[0]?.name ? `Primary: ${contacts[0].name}` : 'Tap to configure trusted guardian contacts'}
          </Text>
        </View>
        <ChevronRight size={18} color={Colors.textMuted} />
      </TouchableOpacity>

      {/* Public Service Edition Banner */}
      <TouchableOpacity
        style={styles.publicServiceBanner}
        onPress={onOpenPublicServiceHub}
        activeOpacity={0.85}
      >
        <View style={styles.publicServiceBannerLeft}>
          <View style={styles.publicServiceBannerIconBox}>
            <ShieldCheck size={22} color={Colors.safeGreen} />
          </View>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={styles.publicServiceBannerTitle}>Public Service Edition</Text>
              <View style={styles.publicServiceTag}>
                <Text style={styles.publicServiceTagText}>100% FREE</Text>
              </View>
            </View>
            <Text style={styles.publicServiceBannerDesc}>
              Zero subscriptions • Zero ads • Zero data monetization • Tap for Citizen Charter
            </Text>
          </View>
        </View>
        <ChevronRight size={16} color={Colors.safeGreen} />
      </TouchableOpacity>

      {/* 7. Quick Emergency Speed Dial Bar (1091, 112, 100) */}
      <View style={styles.speedDialSection}>
        <Text style={styles.sectionHeaderTitle}>Immediate Helplines</Text>
        <View style={styles.speedDialRow}>
          <TouchableOpacity
            style={styles.speedDialBtn}
            onPress={() => callEmergencyNumber(EmergencyNumbers.womenHelpline)}
            activeOpacity={0.75}
          >
            <Phone size={14} color={Colors.textLight} />
            <Text style={styles.speedDialLabel}>1091 Women</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.speedDialBtn, { backgroundColor: '#B91C1C' }]}
            onPress={() => callEmergencyNumber(EmergencyNumbers.nationalEmergency)}
            activeOpacity={0.75}
          >
            <AlertTriangle size={14} color={Colors.textLight} />
            <Text style={styles.speedDialLabel}>112 Emergency</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.speedDialBtn, { backgroundColor: '#1E3A8A' }]}
            onPress={() => callEmergencyNumber(EmergencyNumbers.police)}
            activeOpacity={0.75}
          >
            <Shield size={14} color={Colors.textLight} />
            <Text style={styles.speedDialLabel}>100 Police</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 8. Recent Safety Alerts */}
      <View style={styles.alertsSection}>
        <View style={styles.alertsSectionHeader}>
          <Text style={styles.sectionHeaderTitle}>Recent Safety Alerts</Text>
          <TouchableOpacity onPress={() => onNavigateToSafety('alerts')}>
            <Text style={styles.viewAllText}>View All</Text>
          </TouchableOpacity>
        </View>

        {SAFETY_ALERTS_DATA.slice(0, 2).map((alert) => (
          <View key={alert.id} style={styles.alertItem}>
            <View
              style={[
                styles.alertDot,
                { backgroundColor: alert.severity === 'high' ? Colors.emergencyRed : Colors.warningAmber },
              ]}
            />
            <View style={{ flex: 1 }}>
              <View style={styles.alertHeaderRow}>
                <Text style={styles.alertTitle}>{alert.title}</Text>
                <Text style={styles.alertTime}>{alert.timestamp}</Text>
              </View>
              <Text style={styles.alertDesc}>{alert.description}</Text>
              <Text style={styles.alertArea}>📍 {alert.area}</Text>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.backgroundDark,
  },
  contentContainer: {
    paddingBottom: 40,
  },
  sosSection: {
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  gracePeriodHomeBanner: {
    backgroundColor: '#78350F',
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: '#F59E0B',
    padding: Spacing.sm + 2,
    alignItems: 'center',
    marginBottom: Spacing.sm,
    width: '90%',
  },
  gracePeriodHomeTitle: {
    color: '#FDE68A',
    fontWeight: '800',
    fontSize: 12,
    marginBottom: 6,
  },
  gracePeriodHomeBtn: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
  gracePeriodHomeBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 11,
  },
  sosDescription: {
    fontSize: 12,
    color: Colors.textSecondary,
    textAlign: 'center',
    maxWidth: 290,
    marginTop: 4,
    lineHeight: 18,
  },
  sosActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  sirenQuickPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.4)',
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
  },
  sirenQuickPillActive: {
    backgroundColor: Colors.emergencyRed,
    borderColor: '#FFFFFF',
  },
  sirenQuickText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.emergencyRed,
  },
  silentQuickPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: 'rgba(167, 139, 250, 0.4)',
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
  },
  silentQuickText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#A78BFA',
  },
  lowBatteryAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.warningAmberMuted,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.4)',
    padding: Spacing.md,
    marginHorizontal: Spacing.md,
    marginTop: Spacing.sm,
  },
  lowBatteryTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.warningAmber,
  },
  lowBatteryText: {
    fontSize: 11,
    color: Colors.textLight,
    marginTop: 2,
  },
  activeJourneyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.infoBlue,
    padding: Spacing.md,
    marginHorizontal: Spacing.md,
    marginTop: Spacing.sm,
  },
  journeyIconBadge: {
    width: 38,
    height: 38,
    borderRadius: Radius.md,
    backgroundColor: Colors.infoBlueMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeJourneyTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textLight,
  },
  activeJourneySub: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  activeRideBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.safeGreen,
    padding: Spacing.md,
    marginHorizontal: Spacing.md,
    marginTop: Spacing.sm,
  },
  rideIconBadge: {
    width: 38,
    height: 38,
    borderRadius: Radius.md,
    backgroundColor: Colors.safeGreenMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeRideTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textLight,
  },
  activeRideSub: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  // Threat Mode card
  threatModeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(245, 158, 11, 0.08)',
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: 'rgba(245, 158, 11, 0.45)',
    padding: Spacing.md,
    marginHorizontal: Spacing.md,
    marginTop: Spacing.sm,
    gap: 10,
  },
  threatModeLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1,
  },
  threatModeIconBox: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  threatModeTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.warningAmber,
    marginBottom: 2,
  },
  threatModeDesc: {
    fontSize: 11,
    color: Colors.textSecondary,
    lineHeight: 16,
  },
  threatModeArrow: {
    padding: 4,
  },
  // Daily Life Protection card
  dailyLifeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: 'rgba(16, 185, 129, 0.45)',
    padding: Spacing.md,
    marginHorizontal: Spacing.md,
    marginTop: Spacing.sm,
    gap: 10,
  },
  dailyLifeIconBox: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dailyLifeTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#10B981',
    marginBottom: 2,
  },
  dailyLifeDesc: {
    fontSize: 11,
    color: Colors.textSecondary,
    lineHeight: 16,
  },
  // Safe Places & Radar Map card
  safePlacesCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(59, 130, 246, 0.08)',
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: 'rgba(59, 130, 246, 0.45)',
    padding: Spacing.md,
    marginHorizontal: Spacing.md,
    marginTop: Spacing.sm,
    gap: 10,
  },
  safePlacesIconBox: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    backgroundColor: 'rgba(59, 130, 246, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  safePlacesTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#3B82F6',
    marginBottom: 2,
  },
  safePlacesDesc: {
    fontSize: 11,
    color: Colors.textSecondary,
    lineHeight: 16,
  },
  verifiedTag: {
    backgroundColor: 'rgba(59, 130, 246, 0.25)',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 3,
  },
  verifiedTagText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#60A5FA',
    letterSpacing: 0.5,
  },
  // RAKSHA AI card
  rakshaAiCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: 'rgba(225, 29, 72, 0.08)',
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: 'rgba(225, 29, 72, 0.35)',
    padding: Spacing.md,
    marginHorizontal: Spacing.md,
    marginTop: Spacing.sm,
  },
  rakshaAiIconBox: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rakshaAiTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: Colors.textLight,
  },
  rakshaAiTag: {
    backgroundColor: 'rgba(225, 29, 72, 0.25)',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 3,
  },
  rakshaAiTagText: {
    fontSize: 8,
    fontWeight: '800',
    color: Colors.primary,
    letterSpacing: 0.4,
  },
  rakshaAiDesc: {
    fontSize: 11,
    color: Colors.textSecondary,
    lineHeight: 16,
    marginTop: 2,
  },
  // Fake Call card
  fakeCallCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: 'rgba(59,130,246,0.07)',
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: 'rgba(59,130,246,0.3)',
    padding: Spacing.md,
    marginHorizontal: Spacing.md,
    marginTop: Spacing.sm,
  },
  fakeCallIconBox: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: 'rgba(59,130,246,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fakeCallTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.infoBlue,
    marginBottom: 2,
  },
  fakeCallDesc: {
    fontSize: 11,
    color: Colors.textSecondary,
    lineHeight: 16,
  },
  // Battery Safety card
  batteryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    padding: Spacing.md,
    marginHorizontal: Spacing.md,
    marginTop: Spacing.sm,
  },
  batteryCardActive: {
    backgroundColor: 'rgba(245,158,11,0.07)',
    borderColor: 'rgba(245,158,11,0.4)',
  },
  batteryIconBox: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    backgroundColor: 'rgba(100,116,139,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  batteryCardTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginBottom: 2,
  },
  batteryCardDesc: {
    fontSize: 11,
    color: Colors.textMuted,
    lineHeight: 16,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    marginTop: Spacing.md,
  },
  actionCard: {
    width: '48%',
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
  },
  actionIconBox: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  actionCardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textLight,
  },
  actionCardDesc: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 4,
    lineHeight: 16,
  },
  contactsShortcutCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginHorizontal: Spacing.md,
    marginTop: Spacing.sm + 4,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    gap: Spacing.sm,
  },
  contactsIconBox: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactsTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  contactsCardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textLight,
  },
  contactsCountBadge: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.primary,
    backgroundColor: Colors.primaryMuted,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  contactsCardSub: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  // Public Service Banner
  publicServiceBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: 'rgba(16, 185, 129, 0.4)',
    padding: Spacing.md,
    marginHorizontal: Spacing.md,
    marginTop: Spacing.sm + 4,
    gap: Spacing.sm,
  },
  publicServiceBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1,
  },
  publicServiceBannerIconBox: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  publicServiceBannerTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textLight,
  },
  publicServiceTag: {
    backgroundColor: 'rgba(16, 185, 129, 0.25)',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.5)',
  },
  publicServiceTagText: {
    fontSize: 8,
    fontWeight: '900',
    color: Colors.safeGreen,
    letterSpacing: 0.5,
  },
  publicServiceBannerDesc: {
    fontSize: 11,
    color: Colors.textSecondary,
    lineHeight: 16,
    marginTop: 2,
  },
  speedDialSection: {
    marginTop: Spacing.md + 4,
    paddingHorizontal: Spacing.md,
  },
  sectionHeaderTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: Spacing.sm,
  },
  speedDialRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  speedDialBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.primaryDark,
    borderRadius: Radius.md,
    paddingVertical: 10,
  },
  speedDialLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textLight,
  },
  alertsSection: {
    marginTop: Spacing.lg,
    paddingHorizontal: Spacing.md,
  },
  alertsSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  viewAllText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.primary,
  },
  alertItem: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  alertDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 5,
  },
  alertHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  alertTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textLight,
    flex: 1,
  },
  alertTime: {
    fontSize: 10,
    color: Colors.textMuted,
  },
  alertDesc: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 3,
    lineHeight: 16,
  },
  alertArea: {
    fontSize: 10,
    color: Colors.infoBlue,
    fontWeight: '600',
    marginTop: 4,
  },
});

