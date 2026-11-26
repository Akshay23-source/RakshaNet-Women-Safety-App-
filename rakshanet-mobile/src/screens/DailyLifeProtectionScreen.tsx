import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Switch,
  Alert,
  Modal,
} from 'react-native';
import {
  Bus,
  Train,
  Car,
  Navigation,
  GraduationCap,
  Building,
  Briefcase,
  Users,
  Home,
  Shield,
  EyeOff,
  LogOut,
  Phone,
  CheckCircle,
  AlertTriangle,
  Clock,
  MapPin,
  Moon,
  Plus,
  Lock,
  PhoneIncoming,
  Compass,
  FileText,
  HeartPulse,
} from 'lucide-react-native';
import { Colors, Spacing, Radius } from '../theme';
import { useSafety } from '../context/SafetyContext';
import { publicTransportService } from '../services/publicTransportService';
import { campusHostelSafetyService } from '../services/campusHostelSafetyService';
import { workplaceSafetyService } from '../services/workplaceSafetyService';
import { familyCircleService } from '../services/familyCircleService';
import { domesticSafetyService, VERIFIED_DOMESTIC_SERVICES } from '../services/domesticSafetyService';
import { personalSafetyService } from '../services/personalSafetyService';
import type {
  PublicTransitMode,
  TransitSession,
  CampusContact,
  WorkplaceContact,
  FamilyCircle,
  SafePlace,
  SafePlaceType,
} from '../types';

type DailyLifeTab = 'TRANSIT' | 'CAMPUS' | 'WORK' | 'FAMILY' | 'DOMESTIC' | 'PERSONAL';

interface DailyLifeProtectionScreenProps {
  onClose?: () => void;
  onOpenThreatMode?: () => void;
  onOpenFakeCall?: () => void;
}

export const DailyLifeProtectionScreen: React.FC<DailyLifeProtectionScreenProps> = ({
  onClose,
  onOpenThreatMode,
  onOpenFakeCall,
}) => {
  const { callEmergencyNumber } = useSafety();

  const [activeTab, setActiveTab] = useState<DailyLifeTab>('TRANSIT');
  const [showStealthCalculator, setShowStealthCalculator] = useState(false);
  const [calcDisplay, setCalcDisplay] = useState('0');

  // Transit state
  const [transitSession, setTransitSession] = useState<TransitSession | null>(
    publicTransportService.getActiveSession()
  );
  const [transitMode, setTransitMode] = useState<PublicTransitMode>('BUS');
  const [transitOrigin, setTransitOrigin] = useState('');
  const [transitDest, setTransitDest] = useState('');
  const [transitVehicleNo, setTransitVehicleNo] = useState('');

  // Campus state
  const [campusContacts, setCampusContacts] = useState<CampusContact[]>([]);
  const [nightModeActive, setNightModeActive] = useState(
    campusHostelSafetyService.getNightTravelConfig().enabled
  );
  const [hostelBlock, setHostelBlock] = useState('Girls Hostel Block A');

  // Workplace state
  const [workContacts, setWorkContacts] = useState<WorkplaceContact[]>([]);
  const [officeName, setOfficeName] = useState('Central Tech Park');
  const [departureEta, setDepartureEta] = useState('45');
  const [cabNo, setCabNo] = useState('');
  const [lateWorkMonitoringActive, setLateWorkMonitoringActive] = useState(
    workplaceSafetyService.getLateNightMonitoring().isActive
  );

  // Family state
  const [familyCircles, setFamilyCircles] = useState<FamilyCircle[]>([]);
  const [newCircleName, setNewCircleName] = useState('');

  // Personal safety state
  const [safePlaces, setSafePlaces] = useState<SafePlace[]>([]);
  const [selectedSafeType, setSelectedSafeType] = useState<SafePlaceType | undefined>(undefined);

  useEffect(() => {
    const unsubTransit = publicTransportService.subscribe((s) => setTransitSession(s));
    campusHostelSafetyService.getCampusContacts().then(setCampusContacts);
    workplaceSafetyService.getWorkplaceContacts().then(setWorkContacts);
    familyCircleService.getCircles().then(setFamilyCircles);
    personalSafetyService.getNearestSafePlaces().then(setSafePlaces);

    return () => {
      unsubTransit();
    };
  }, []);

  // ─── Calculator Stealth Pad ────────────────────────────────────────────────
  const handleCalcInput = (key: string) => {
    if (key === 'C') {
      setCalcDisplay('0');
      return;
    }
    // Secret backdoor PIN to exit stealth mode: 1234=
    if (key === '=') {
      if (calcDisplay === '1234') {
        setShowStealthCalculator(false);
        setCalcDisplay('0');
        return;
      }
      try {
        // Safe evaluation
        const clean = calcDisplay.replace(/[^0-9+\-*/.]/g, '');
        // eslint-disable-next-line no-eval
        const res = eval(clean);
        setCalcDisplay(String(res));
      } catch {
        setCalcDisplay('Error');
      }
      return;
    }

    if (calcDisplay === '0' || calcDisplay === 'Error') {
      setCalcDisplay(key);
    } else {
      setCalcDisplay(calcDisplay + key);
    }
  };

  // ─── Transit Actions ───────────────────────────────────────────────────────
  const handleStartTransit = async () => {
    if (!transitDest.trim()) {
      Alert.alert('Destination Required', 'Please enter your destination.');
      return;
    }
    await publicTransportService.startTransitSession({
      mode: transitMode,
      origin: transitOrigin || 'Current Location',
      destination: transitDest,
      vehicleNumber: transitVehicleNo || undefined,
      shareWithContacts: true,
      checkInIntervalMinutes: 15,
    });
    setTransitDest('');
  };

  const handleEndTransit = async () => {
    await publicTransportService.endTransitSession(true);
  };

  const handleTransitCheckIn = async () => {
    await publicTransportService.performCheckIn(true);
    Alert.alert('Check-In Confirmed', 'Your safe commute check-in has been logged.');
  };

  // ─── Campus Actions ────────────────────────────────────────────────────────
  const handleHostelArrival = async () => {
    await campusHostelSafetyService.confirmHostelArrival(hostelBlock);
    Alert.alert('Hostel Arrival Confirmed', `Safe entry confirmed for ${hostelBlock}.`);
  };

  const handleToggleNightMode = async (val: boolean) => {
    setNightModeActive(val);
    await campusHostelSafetyService.setNightTravelMode(val, hostelBlock, 10, true);
  };

  // ─── Workplace Actions ─────────────────────────────────────────────────────
  const handleSafeDeparture = async () => {
    const eta = parseInt(departureEta, 10) || 45;
    await workplaceSafetyService.confirmSafeDeparture(officeName, eta, cabNo || undefined, true);
    Alert.alert('Safe Departure Logged', `Notified contacts of departure from ${officeName}. ETA: ${eta} mins.`);
  };

  const handleToggleLateMonitoring = async (val: boolean) => {
    setLateWorkMonitoringActive(val);
    if (val) {
      await workplaceSafetyService.startLateNightMonitoring('Office Cab', 15);
    } else {
      await workplaceSafetyService.stopLateNightMonitoring();
    }
  };

  // ─── Family Actions ────────────────────────────────────────────────────────
  const handleCreateCircle = async () => {
    if (!newCircleName.trim()) return;
    const c = await familyCircleService.createCircle(newCircleName);
    setFamilyCircles([...familyCircles, c]);
    setNewCircleName('');
    Alert.alert('Family Circle Created', `Invite Code: ${c.inviteCode}`);
  };

  const handleFamilyArrival = async (circleId: string) => {
    await familyCircleService.broadcastArrival(circleId, 'Home');
    Alert.alert('Arrival Broadcast Sent', 'Safe arrival notified to all family circle members.');
  };

  const handleRevokeAllLocation = async () => {
    await familyCircleService.revokeAllLocationSharing();
    const updated = await familyCircleService.getCircles();
    setFamilyCircles(updated);
    Alert.alert('Sharing Revoked', 'Location sharing has been revoked for all family members.');
  };

  // ─── Personal Safety Actions ───────────────────────────────────────────────
  const handleQuickExit = (scenario: 'FAMILY_URGENCY' | 'OFFICE_WORK' | 'CAB_ARRIVED') => {
    personalSafetyService.triggerQuickExit(scenario, 3);
    Alert.alert('Incoming Call Scheduled', 'A simulated call will ring in 3 seconds to provide an immediate exit excuse.');
  };

  return (
    <View style={styles.container}>
      {/* Top Header with Panic Exit */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Daily Life Protection</Text>
          <Text style={styles.headerSubtitle}>Safety during your normal daily routines</Text>
        </View>
        <TouchableOpacity
          style={styles.panicExitBtn}
          onPress={() => setShowStealthCalculator(true)}
          activeOpacity={0.8}
        >
          <EyeOff size={16} color="#FFFFFF" />
          <Text style={styles.panicExitText}>Stealth Exit</Text>
        </TouchableOpacity>
      </View>

      {/* Module Navigation Tabs */}
      <View style={styles.tabBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabScroll}>
          <TouchableOpacity
            style={[styles.tabItem, activeTab === 'TRANSIT' && styles.tabItemActive]}
            onPress={() => setActiveTab('TRANSIT')}
          >
            <Bus size={15} color={activeTab === 'TRANSIT' ? '#FFFFFF' : Colors.textMuted} />
            <Text style={[styles.tabText, activeTab === 'TRANSIT' && styles.tabTextActive]}>Public Transit</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabItem, activeTab === 'CAMPUS' && styles.tabItemActive]}
            onPress={() => setActiveTab('CAMPUS')}
          >
            <GraduationCap size={15} color={activeTab === 'CAMPUS' ? '#FFFFFF' : Colors.textMuted} />
            <Text style={[styles.tabText, activeTab === 'CAMPUS' && styles.tabTextActive]}>College & Hostel</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabItem, activeTab === 'WORK' && styles.tabItemActive]}
            onPress={() => setActiveTab('WORK')}
          >
            <Briefcase size={15} color={activeTab === 'WORK' ? '#FFFFFF' : Colors.textMuted} />
            <Text style={[styles.tabText, activeTab === 'WORK' && styles.tabTextActive]}>Workplace</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabItem, activeTab === 'FAMILY' && styles.tabItemActive]}
            onPress={() => setActiveTab('FAMILY')}
          >
            <Users size={15} color={activeTab === 'FAMILY' ? '#FFFFFF' : Colors.textMuted} />
            <Text style={[styles.tabText, activeTab === 'FAMILY' && styles.tabTextActive]}>Family Circles</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabItem, activeTab === 'DOMESTIC' && styles.tabItemActive]}
            onPress={() => setActiveTab('DOMESTIC')}
          >
            <Home size={15} color={activeTab === 'DOMESTIC' ? '#FFFFFF' : Colors.textMuted} />
            <Text style={[styles.tabText, activeTab === 'DOMESTIC' && styles.tabTextActive]}>Domestic Safety</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabItem, activeTab === 'PERSONAL' && styles.tabItemActive]}
            onPress={() => setActiveTab('PERSONAL')}
          >
            <Shield size={15} color={activeTab === 'PERSONAL' ? '#FFFFFF' : Colors.textMuted} />
            <Text style={[styles.tabText, activeTab === 'PERSONAL' && styles.tabTextActive]}>Personal Safety</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* ─── TAB A: PUBLIC TRANSPORT ──────────────────────────────────── */}
        {activeTab === 'TRANSIT' && (
          <View style={styles.section}>
            <Text style={styles.sectionHeader}>Public Transport Commute Safety</Text>
            <Text style={styles.sectionSub}>
              Active check-ins, unexpected stop warnings & departure notifications for buses, trains, metros & autos.
            </Text>

            {transitSession && transitSession.status === 'ACTIVE' ? (
              <View style={styles.activeSessionCard}>
                <View style={styles.sessionHeaderRow}>
                  <Bus size={20} color="#10B981" />
                  <Text style={styles.sessionTitle}>
                    {transitSession.mode} Commute En Route
                  </Text>
                  <View style={styles.activePill}>
                    <Text style={styles.activePillText}>ACTIVE</Text>
                  </View>
                </View>
                <Text style={styles.sessionSub}>
                  To: {transitSession.destination} {transitSession.vehicleNumber ? `(${transitSession.vehicleNumber})` : ''}
                </Text>

                <View style={styles.sessionActionRow}>
                  <TouchableOpacity style={styles.checkInBtn} onPress={handleTransitCheckIn}>
                    <CheckCircle size={16} color="#FFFFFF" />
                    <Text style={styles.btnText}>Check-In Safe</Text>
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.endBtn} onPress={handleEndTransit}>
                    <CheckCircle size={16} color="#FFFFFF" />
                    <Text style={styles.btnText}>Arrived Safely</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Start a Transit Commute</Text>
                <View style={styles.modeSelector}>
                  {(['BUS', 'METRO', 'TRAIN', 'AUTO_TAXI'] as PublicTransitMode[]).map((m) => (
                    <TouchableOpacity
                      key={m}
                      style={[styles.modePill, transitMode === m && styles.modePillActive]}
                      onPress={() => setTransitMode(m)}
                    >
                      <Text style={[styles.modePillText, transitMode === m && styles.modePillTextActive]}>{m}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <TextInput
                  style={styles.input}
                  placeholder="Starting point (e.g., MG Road Metro)"
                  placeholderTextColor={Colors.textMuted}
                  value={transitOrigin}
                  onChangeText={setTransitOrigin}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Destination (e.g., Electronic City)"
                  placeholderTextColor={Colors.textMuted}
                  value={transitDest}
                  onChangeText={setTransitDest}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Bus / Vehicle Number (Optional)"
                  placeholderTextColor={Colors.textMuted}
                  value={transitVehicleNo}
                  onChangeText={setTransitVehicleNo}
                />

                <TouchableOpacity style={styles.primaryBtn} onPress={handleStartTransit}>
                  <Navigation size={18} color="#FFFFFF" />
                  <Text style={styles.primaryBtnText}>Start Safe Commute Session</Text>
                </TouchableOpacity>
              </View>
            )}

            <View style={styles.noticeBox}>
              <Text style={styles.noticeText}>
                🔒 Privacy Guarantee: Location is only monitored during an active session that you initiate. RakshaNet never tracks continuous background location when inactive.
              </Text>
            </View>
          </View>
        )}

        {/* ─── TAB B: COLLEGE & HOSTEL ──────────────────────────────────── */}
        {activeTab === 'CAMPUS' && (
          <View style={styles.section}>
            <Text style={styles.sectionHeader}>College & Hostel Safety</Text>
            <Text style={styles.sectionSub}>
              Arrival check-ins, curfew confirmation & 24x7 verified campus wardens.
            </Text>

            {/* Hostel Arrival Confirmation */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Hostel Arrival Confirmation</Text>
              <TextInput
                style={styles.input}
                placeholder="Hostel / Block Name"
                placeholderTextColor={Colors.textMuted}
                value={hostelBlock}
                onChangeText={setHostelBlock}
              />
              <TouchableOpacity style={styles.primaryBtn} onPress={handleHostelArrival}>
                <CheckCircle size={18} color="#FFFFFF" />
                <Text style={styles.primaryBtnText}>Confirm Safe Hostel Arrival</Text>
              </TouchableOpacity>
            </View>

            {/* Night Travel Safety Mode */}
            <View style={styles.card}>
              <View style={styles.switchRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>Night Travel Safety Mode</Text>
                  <Text style={styles.cardSub}>
                    Elevated 10-minute check-ins and auto-standby until reaching your hostel.
                  </Text>
                </View>
                <Switch
                  value={nightModeActive}
                  onValueChange={handleToggleNightMode}
                  trackColor={{ false: '#374151', true: Colors.primary }}
                />
              </View>
            </View>

            {/* Verified Campus Contacts */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Verified Campus Directory</Text>
              {campusContacts.map((c) => (
                <View key={c.id} style={styles.contactRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.contactName}>{c.name}</Text>
                    <Text style={styles.contactSub}>{c.institution} • {c.role}</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.callIconBtn}
                    onPress={() => callEmergencyNumber(c.phone)}
                  >
                    <Phone size={14} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* ─── TAB C: WORKPLACE ─────────────────────────────────────────── */}
        {activeTab === 'WORK' && (
          <View style={styles.section}>
            <Text style={styles.sectionHeader}>Workplace Safety</Text>
            <Text style={styles.sectionSub}>
              Safe departure broadcasts, office cab tracking & late-night shift monitoring.
            </Text>

            {/* Safe Departure Confirmation */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Safe Departure Broadcast</Text>
              <Text style={styles.cardSub}>Notify contacts with your expected arrival time when leaving work.</Text>
              <TextInput
                style={styles.input}
                placeholder="Office Name"
                placeholderTextColor={Colors.textMuted}
                value={officeName}
                onChangeText={setOfficeName}
              />
              <TextInput
                style={styles.input}
                placeholder="ETA in Minutes (e.g. 45)"
                placeholderTextColor={Colors.textMuted}
                keyboardType="numeric"
                value={departureEta}
                onChangeText={setDepartureEta}
              />
              <TextInput
                style={styles.input}
                placeholder="Office Cab / Vehicle No (Optional)"
                placeholderTextColor={Colors.textMuted}
                value={cabNo}
                onChangeText={setCabNo}
              />
              <TouchableOpacity style={styles.primaryBtn} onPress={handleSafeDeparture}>
                <Briefcase size={18} color="#FFFFFF" />
                <Text style={styles.primaryBtnText}>Broadcast Safe Departure</Text>
              </TouchableOpacity>
            </View>

            {/* Late Night Shift Monitoring */}
            <View style={styles.card}>
              <View style={styles.switchRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>Late-Night Shift Commute Monitoring</Text>
                  <Text style={styles.cardSub}>
                    Enforces 15-minute periodic check-ins during late shifts and night commutes.
                  </Text>
                </View>
                <Switch
                  value={lateWorkMonitoringActive}
                  onValueChange={handleToggleLateMonitoring}
                  trackColor={{ false: '#374151', true: Colors.primary }}
                />
              </View>
            </View>

            {/* Workplace Directory */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Workplace Emergency & POSH Directory</Text>
              {workContacts.map((c) => (
                <View key={c.id} style={styles.contactRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.contactName}>{c.name}</Text>
                    <Text style={styles.contactSub}>{c.companyName} • {c.role}</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.callIconBtn}
                    onPress={() => callEmergencyNumber(c.phone)}
                  >
                    <Phone size={14} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* ─── TAB D: FAMILY SAFETY ─────────────────────────────────────── */}
        {activeTab === 'FAMILY' && (
          <View style={styles.section}>
            <Text style={styles.sectionHeader}>Family Safety Circles</Text>
            <Text style={styles.sectionSub}>
              Mutual consent-based circles. Share live updates or revoke location access at any time.
            </Text>

            {/* Create Circle */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Create Family Circle</Text>
              <TextInput
                style={styles.input}
                placeholder="Circle Name (e.g. Home Family)"
                placeholderTextColor={Colors.textMuted}
                value={newCircleName}
                onChangeText={setNewCircleName}
              />
              <TouchableOpacity style={styles.primaryBtn} onPress={handleCreateCircle}>
                <Plus size={18} color="#FFFFFF" />
                <Text style={styles.primaryBtnText}>Create Circle</Text>
              </TouchableOpacity>
            </View>

            {/* Circle Members & Revocation */}
            {familyCircles.map((circle) => (
              <View key={circle.id} style={styles.card}>
                <View style={styles.circleHeaderRow}>
                  <Text style={styles.cardTitle}>{circle.name}</Text>
                  <Text style={styles.inviteCodeBadge}>Code: {circle.inviteCode}</Text>
                </View>

                {circle.members.map((m) => (
                  <View key={m.id} style={styles.memberRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.contactName}>{m.name} ({m.relation})</Text>
                      <Text style={styles.contactSub}>{m.phone} • {m.locationSharingActive ? '📍 Sharing Active' : '🔒 Not Sharing'}</Text>
                    </View>
                  </View>
                ))}

                <View style={styles.sessionActionRow}>
                  <TouchableOpacity
                    style={styles.checkInBtn}
                    onPress={() => handleFamilyArrival(circle.id)}
                  >
                    <CheckCircle size={16} color="#FFFFFF" />
                    <Text style={styles.btnText}>Notify Arrival</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.revokeBtn}
                    onPress={handleRevokeAllLocation}
                  >
                    <Lock size={16} color="#FFFFFF" />
                    <Text style={styles.btnText}>Revoke Sharing</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* ─── TAB E: DOMESTIC SAFETY ───────────────────────────────────── */}
        {activeTab === 'DOMESTIC' && (
          <View style={styles.section}>
            <Text style={styles.sectionHeader}>Domestic Safety & Stealth Resources</Text>
            <Text style={styles.sectionSub}>
              Discreet emergency support, confidential helplines and legal protection rights.
            </Text>

            {/* Stealth Calculator Launcher */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Stealth Screen Camouflage</Text>
              <Text style={styles.cardSub}>
                Instantly replaces the screen with a functional calculator. Enter PIN (1234=) to unlock.
              </Text>
              <TouchableOpacity
                style={styles.stealthBtn}
                onPress={() => setShowStealthCalculator(true)}
              >
                <EyeOff size={18} color="#FFFFFF" />
                <Text style={styles.primaryBtnText}>Activate Stealth Calculator Screen</Text>
              </TouchableOpacity>
            </View>

            {/* Verified Support Directory */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Verified Support Helplines (24x7)</Text>
              {VERIFIED_DOMESTIC_SERVICES.map((serv) => (
                <View key={serv.id} style={styles.serviceRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.serviceName}>{serv.name}</Text>
                    <Text style={styles.serviceSub}>{serv.description}</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.helplineBtn}
                    onPress={() => callEmergencyNumber(serv.helpline)}
                  >
                    <Phone size={14} color="#FFFFFF" />
                    <Text style={styles.helplineBtnText}>{serv.helpline}</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>

            {/* Legal Rights Under PWDVA 2005 */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Legal Rights (PWDVA Act 2005)</Text>
              {domesticSafetyService.getLegalRightsSummary().map((r, idx) => (
                <View key={idx} style={styles.legalItem}>
                  <Text style={styles.legalTitle}>{r.title}</Text>
                  <Text style={styles.legalDetail}>{r.detail}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* ─── TAB F: PERSONAL SAFETY ───────────────────────────────────── */}
        {activeTab === 'PERSONAL' && (
          <View style={styles.section}>
            <Text style={styles.sectionHeader}>Personal Safety & Quick Exit</Text>
            <Text style={styles.sectionSub}>
              Immediate walk-away assistance, verified safe havens & consensual evidence vault.
            </Text>

            {/* Quick Exit Excuses */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Quick Exit Assistance</Text>
              <Text style={styles.cardSub}>
                Rings your phone with a realistic incoming call to help you gracefully leave an uneasy situation.
              </Text>
              <View style={styles.exitActionsRow}>
                <TouchableOpacity
                  style={styles.exitPill}
                  onPress={() => handleQuickExit('FAMILY_URGENCY')}
                >
                  <PhoneIncoming size={14} color="#FFFFFF" />
                  <Text style={styles.exitPillText}>Family Urgency</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.exitPill}
                  onPress={() => handleQuickExit('CAB_ARRIVED')}
                >
                  <Car size={14} color="#FFFFFF" />
                  <Text style={styles.exitPillText}>Cab Arrived</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.exitPill}
                  onPress={() => handleQuickExit('OFFICE_WORK')}
                >
                  <Briefcase size={14} color="#FFFFFF" />
                  <Text style={styles.exitPillText}>Office Work</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Nearest Safe Places */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Nearest 24/7 Verified Safe Places</Text>
              <Text style={styles.cardSub}>Real-time distances to nearest 24/7 police, hospitals & help desks.</Text>
              {safePlaces.map((p) => (
                <View key={p.id} style={styles.safePlaceRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.contactName}>{p.name}</Text>
                    <Text style={styles.contactSub}>{p.address} • {p.type}</Text>
                  </View>
                  {p.distanceKm !== undefined && (
                    <View style={styles.distanceBadge}>
                      <Text style={styles.distanceText}>{p.distanceKm} km</Text>
                    </View>
                  )}
                  {p.phone && (
                    <TouchableOpacity
                      style={styles.callIconBtn}
                      onPress={() => callEmergencyNumber(p.phone!)}
                    >
                      <Phone size={14} color="#FFFFFF" />
                    </TouchableOpacity>
                  )}
                </View>
              ))}
            </View>
          </View>
        )}
      </ScrollView>

      {/* ─── FULL-SCREEN STEALTH CALCULATOR OVERLAY ───────────────────────── */}
      <Modal visible={showStealthCalculator} animationType="fade" presentationStyle="fullScreen">
        <View style={styles.calcContainer}>
          <View style={styles.calcDisplayArea}>
            <Text style={styles.calcDisplayText}>{calcDisplay}</Text>
          </View>

          <View style={styles.calcPad}>
            {[['C', '(', ')', '/'], ['7', '8', '9', '*'], ['4', '5', '6', '-'], ['1', '2', '3', '+'], ['0', '.', '=', 'Exit']].map((row, rIdx) => (
              <View key={rIdx} style={styles.calcRow}>
                {row.map((btn) => (
                  <TouchableOpacity
                    key={btn}
                    style={[
                      styles.calcBtn,
                      btn === '=' ? styles.calcBtnEqual : ['/', '*', '-', '+'].includes(btn) ? styles.calcBtnOp : null,
                    ]}
                    onPress={() => {
                      if (btn === 'Exit') setShowStealthCalculator(false);
                      else handleCalcInput(btn);
                    }}
                  >
                    <Text style={styles.calcBtnText}>{btn}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            ))}
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.backgroundDark,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder,
    backgroundColor: Colors.surfaceDark,
  },
  headerTitle: {
    color: Colors.textLight,
    fontSize: 16,
    fontWeight: '800',
  },
  headerSubtitle: {
    color: Colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  panicExitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#7F1D1D',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: '#EF4444',
  },
  panicExitText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 11,
  },
  tabBar: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder,
    backgroundColor: Colors.surfaceDark,
  },
  tabScroll: {
    paddingHorizontal: Spacing.sm,
    gap: 6,
    paddingVertical: 8,
  },
  tabItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  tabItemActive: {
    backgroundColor: Colors.primary,
  },
  tabText: {
    color: Colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  tabTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  content: {
    padding: Spacing.md,
    paddingBottom: 40,
  },
  section: {
    gap: Spacing.md,
  },
  sectionHeader: {
    color: Colors.textLight,
    fontSize: 15,
    fontWeight: '800',
  },
  sectionSub: {
    color: Colors.textMuted,
    fontSize: 12,
    lineHeight: 16,
  },
  card: {
    backgroundColor: Colors.surfaceDark,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    gap: 10,
  },
  cardTitle: {
    color: Colors.textLight,
    fontSize: 14,
    fontWeight: '700',
  },
  cardSub: {
    color: Colors.textMuted,
    fontSize: 11,
    lineHeight: 15,
  },
  input: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    color: Colors.textLight,
    fontSize: 13,
  },
  modeSelector: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
  modePill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  modePillActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  modePillText: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  modePillTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  primaryBtn: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    borderRadius: Radius.md,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  stealthBtn: {
    backgroundColor: '#374151',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    borderRadius: Radius.md,
  },
  noticeBox: {
    backgroundColor: 'rgba(59, 130, 246, 0.08)',
    borderRadius: Radius.md,
    padding: 10,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.2)',
  },
  noticeText: {
    color: '#93C5FD',
    fontSize: 11,
    lineHeight: 15,
  },
  activeSessionCard: {
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1.5,
    borderColor: '#10B981',
    gap: 8,
  },
  sessionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sessionTitle: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
    flex: 1,
  },
  sessionSub: {
    color: Colors.textMuted,
    fontSize: 12,
  },
  activePill: {
    backgroundColor: '#10B981',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  activePillText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  sessionActionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
  },
  checkInBtn: {
    flex: 1,
    backgroundColor: '#10B981',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: Radius.md,
  },
  endBtn: {
    flex: 1,
    backgroundColor: '#374151',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: Radius.md,
  },
  revokeBtn: {
    flex: 1,
    backgroundColor: '#DC2626',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: Radius.md,
  },
  btnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 12,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  contactName: {
    color: Colors.textLight,
    fontWeight: '600',
    fontSize: 12,
  },
  contactSub: {
    color: Colors.textMuted,
    fontSize: 10,
    marginTop: 2,
  },
  callIconBtn: {
    backgroundColor: '#10B981',
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inviteCodeBadge: {
    color: Colors.primary,
    fontWeight: '700',
    fontSize: 11,
    fontFamily: 'monospace',
  },
  memberRow: {
    paddingVertical: 4,
  },
  serviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  serviceName: {
    color: Colors.textLight,
    fontWeight: '600',
    fontSize: 12,
  },
  serviceSub: {
    color: Colors.textMuted,
    fontSize: 10,
    lineHeight: 14,
    marginTop: 2,
  },
  helplineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DC2626',
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: Radius.md,
  },
  helplineBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 11,
  },
  legalItem: {
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  legalTitle: {
    color: '#F59E0B',
    fontWeight: '700',
    fontSize: 12,
  },
  legalDetail: {
    color: Colors.textMuted,
    fontSize: 11,
    lineHeight: 15,
    marginTop: 2,
  },
  exitActionsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  exitPill: {
    flex: 1,
    backgroundColor: '#4C1D95',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 8,
    borderRadius: Radius.md,
  },
  exitPillText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  safePlaceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  distanceBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: Radius.sm,
  },
  distanceText: {
    color: '#10B981',
    fontWeight: '700',
    fontSize: 10,
  },
  // Calculator Stealth Styles
  calcContainer: {
    flex: 1,
    backgroundColor: '#000000',
    justifyContent: 'flex-end',
    padding: 20,
  },
  calcDisplayArea: {
    paddingBottom: 20,
    alignItems: 'flex-end',
  },
  calcDisplayText: {
    color: '#FFFFFF',
    fontSize: 48,
    fontWeight: '300',
  },
  calcPad: {
    gap: 12,
  },
  calcRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  calcBtn: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 40,
    backgroundColor: '#333333',
    alignItems: 'center',
    justifyContent: 'center',
  },
  calcBtnOp: {
    backgroundColor: '#FF9500',
  },
  calcBtnEqual: {
    backgroundColor: '#FF9500',
  },
  calcBtnText: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '600',
  },
});
