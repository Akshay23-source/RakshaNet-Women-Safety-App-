/**
 * ThreatModeScreen.tsx
 *
 * Full-screen overlay shown when THREAT MODE is active.
 *
 * Action hierarchy (as specified):
 *   1. Find Safe Place
 *   2. Contact Trusted Person
 *   3. Start Silent SOS
 *   4. Emergency Call
 *
 * Additional actions available:
 *   - Share live location
 *   - Loud SOS (siren)
 *   - Record evidence
 *   - Deactivate (I Am Safe)
 *
 * IMPORTANT DISCLOSURES:
 *   - The app does NOT claim to detect stalkers or threat actors.
 *   - Activation is entirely user-initiated.
 *   - Nearby safe places require a live Maps API (shown as placeholder).
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  Alert,
  Linking,
  Animated,
  Platform,
  Vibration,
} from 'react-native';
import {
  Shield,
  MapPin,
  Phone,
  Mic,
  Volume2,
  Eye,
  EyeOff,
  Share2,
  X,
  AlertTriangle,
  Navigation,
  CheckCircle,
  Radio,
  Zap,
  Users,
  Lock,
} from 'lucide-react-native';
import { Colors, Spacing, Radius } from '../theme';
import { useSafety } from '../context/SafetyContext';
import { EmergencyNumbers } from '../config';
import { getDemoNearbyPlaces, NEARBY_PLACE_NOTICE } from '../services/threatModeService';
import type { NearbyPlace, EmergencyContact, ThreatModeSession } from '../types';

// ─── Sub-components ───────────────────────────────────────────────────────────

interface ActionButtonProps {
  icon: React.ReactNode;
  label: string;
  sublabel?: string;
  color: string;
  bgColor: string;
  onPress: () => void;
  isActive?: boolean;
  activeColor?: string;
  size?: 'large' | 'normal';
  disabled?: boolean;
}

const ActionButton: React.FC<ActionButtonProps> = ({
  icon,
  label,
  sublabel,
  color,
  bgColor,
  onPress,
  isActive,
  activeColor,
  size = 'normal',
  disabled,
}) => {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePress = () => {
    Animated.sequence([
      Animated.timing(scale, { toValue: 0.93, duration: 80, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1, duration: 100, useNativeDriver: true }),
    ]).start();
    onPress();
  };

  const resolvedColor = isActive && activeColor ? activeColor : color;
  const resolvedBg = isActive && activeColor ? `${activeColor}25` : bgColor;

  return (
    <Animated.View style={{ transform: [{ scale }], flex: size === 'large' ? undefined : 1 }}>
      <TouchableOpacity
        style={[
          styles.actionBtn,
          size === 'large' && styles.actionBtnLarge,
          { backgroundColor: resolvedBg, borderColor: resolvedColor },
          isActive && { borderWidth: 2 },
          disabled && { opacity: 0.45 },
        ]}
        onPress={handlePress}
        activeOpacity={0.8}
        disabled={disabled}
      >
        <View style={[styles.actionBtnIcon, { backgroundColor: `${resolvedColor}20` }]}>
          {icon}
        </View>
        <Text style={[styles.actionBtnLabel, { color: resolvedColor }]}>{label}</Text>
        {sublabel ? (
          <Text style={[styles.actionBtnSublabel, { color: `${resolvedColor}99` }]}>
            {sublabel}
          </Text>
        ) : null}
      </TouchableOpacity>
    </Animated.View>
  );
};

// ─── Safe Places Panel ────────────────────────────────────────────────────────

interface SafePlacesPanelProps {
  onClose: () => void;
}

const SafePlacesPanel: React.FC<SafePlacesPanelProps> = ({ onClose }) => {
  const places = getDemoNearbyPlaces();

  const openMaps = (query: string) => {
    const url = Platform.OS === 'ios'
      ? `maps:?q=${encodeURIComponent(query)}`
      : `geo:0,0?q=${encodeURIComponent(query)}`;
    Linking.openURL(url).catch(() =>
      Linking.openURL(`https://www.google.com/maps/search/${encodeURIComponent(query)}`)
    );
  };

  const typeConfig: Record<NearbyPlace['type'], { emoji: string; color: string; mapQuery: string }> = {
    POLICE_STATION: { emoji: '🚔', color: '#3B82F6', mapQuery: 'police station near me' },
    HOSPITAL: { emoji: '🏥', color: '#EF4444', mapQuery: 'hospital near me' },
    PHARMACY: { emoji: '💊', color: '#10B981', mapQuery: 'pharmacy near me' },
    METRO_STATION: { emoji: '🚇', color: '#8B5CF6', mapQuery: 'metro station near me' },
    MALL: { emoji: '🏬', color: '#F59E0B', mapQuery: 'shopping mall near me' },
    PETROL_PUMP: { emoji: '⛽', color: '#64748B', mapQuery: 'petrol pump near me' },
    FIRE_STATION: { emoji: '🚒', color: '#EF4444', mapQuery: 'fire station near me' },
  };

  return (
    <View style={styles.panel}>
      <View style={styles.panelHeader}>
        <Text style={styles.panelTitle}>Safe Places Nearby</Text>
        <TouchableOpacity onPress={onClose} style={styles.panelCloseBtn}>
          <X size={18} color={Colors.textMuted} />
        </TouchableOpacity>
      </View>

      {/* Notice: live data not connected */}
      <View style={styles.apiNotice}>
        <AlertTriangle size={12} color={Colors.warningAmber} />
        <Text style={styles.apiNoticeText}>{NEARBY_PLACE_NOTICE}</Text>
      </View>

      {places.map((place) => {
        const cfg = typeConfig[place.type];
        return (
          <TouchableOpacity
            key={place.id}
            style={styles.placeCard}
            onPress={() => openMaps(cfg.mapQuery)}
            activeOpacity={0.75}
          >
            <View style={[styles.placeEmoji, { backgroundColor: `${cfg.color}18` }]}>
              <Text style={styles.placeEmojiText}>{cfg.emoji}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.placeName}>{place.name}</Text>
              <Text style={styles.placeAddress}>{place.address}</Text>
              {place.phone && (
                <TouchableOpacity
                  onPress={() => Linking.openURL(`tel:${place.phone}`)}
                  style={styles.placeCallPill}
                >
                  <Phone size={10} color={cfg.color} />
                  <Text style={[styles.placeCallText, { color: cfg.color }]}>
                    Call {place.phone}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
            <Navigation size={16} color={cfg.color} />
          </TouchableOpacity>
        );
      })}

      <TouchableOpacity
        style={styles.openFullMapsBtn}
        onPress={() => Linking.openURL('https://www.google.com/maps/search/police+station')}
        activeOpacity={0.8}
      >
        <Navigation size={14} color={Colors.textLight} />
        <Text style={styles.openFullMapsText}>Open Google Maps</Text>
      </TouchableOpacity>
    </View>
  );
};

// ─── Contact Trusted Person Panel ─────────────────────────────────────────────

interface ContactPanelProps {
  contacts: EmergencyContact[];
  notifiedIds: string[];
  onShare: (contact: EmergencyContact) => void;
  onCall: (phone: string) => void;
  onClose: () => void;
}

const ContactPanel: React.FC<ContactPanelProps> = ({
  contacts,
  notifiedIds,
  onShare,
  onCall,
  onClose,
}) => (
  <View style={styles.panel}>
    <View style={styles.panelHeader}>
      <Text style={styles.panelTitle}>Contact Trusted Person</Text>
      <TouchableOpacity onPress={onClose} style={styles.panelCloseBtn}>
        <X size={18} color={Colors.textMuted} />
      </TouchableOpacity>
    </View>

    {contacts.length === 0 ? (
      <View style={styles.emptyContactsBox}>
        <Users size={32} color={Colors.textMuted} />
        <Text style={styles.emptyContactsText}>
          No trusted contacts configured.{'\n'}Add contacts in the Profile tab.
        </Text>
      </View>
    ) : (
      contacts.map((contact) => {
        const isNotified = notifiedIds.includes(contact.id);
        return (
          <View key={contact.id} style={styles.contactRow}>
            <View style={styles.contactAvatar}>
              <Text style={styles.contactAvatarText}>
                {contact.name.charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.contactName}>{contact.name}</Text>
              <Text style={styles.contactRelation}>{contact.relationship}</Text>
              {isNotified && (
                <View style={styles.notifiedBadge}>
                  <CheckCircle size={10} color={Colors.safeGreen} />
                  <Text style={styles.notifiedBadgeText}>Location sent</Text>
                </View>
              )}
            </View>
            <View style={styles.contactActions}>
              <TouchableOpacity
                style={[styles.contactActionBtn, { backgroundColor: 'rgba(59,130,246,0.15)' }]}
                onPress={() => onShare(contact)}
                activeOpacity={0.8}
              >
                <Share2 size={14} color={Colors.infoBlue} />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.contactActionBtn, { backgroundColor: 'rgba(16,185,129,0.15)' }]}
                onPress={() => onCall(contact.phone)}
                activeOpacity={0.8}
              >
                <Phone size={14} color={Colors.safeGreen} />
              </TouchableOpacity>
            </View>
          </View>
        );
      })
    )}
  </View>
);

// ─── Active Session Header ────────────────────────────────────────────────────

interface SessionTimerProps {
  activatedAt: string;
}

const SessionTimer: React.FC<SessionTimerProps> = ({ activatedAt }) => {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const start = new Date(activatedAt).getTime();
    const id = setInterval(() => {
      setElapsed(Math.floor((Date.now() - start) / 1000));
    }, 1000);
    return () => clearInterval(id);
  }, [activatedAt]);

  const mins = Math.floor(elapsed / 60).toString().padStart(2, '0');
  const secs = (elapsed % 60).toString().padStart(2, '0');

  return (
    <View style={styles.timerRow}>
      <Radio size={12} color={Colors.emergencyRed} />
      <Text style={styles.timerText}>THREAT MODE ACTIVE — {mins}:{secs}</Text>
    </View>
  );
};

// ─── Main Screen ──────────────────────────────────────────────────────────────

interface ThreatModeScreenProps {
  onDeactivate: () => void;
}

export const ThreatModeScreen: React.FC<ThreatModeScreenProps> = ({ onDeactivate }) => {
  const {
    activeThreatSession,
    contacts,
    currentLocation,
    callEmergencyNumber,
    triggerSOS,
    toggleSiren,
    isSirenActive,
    threatModeEnableLocationShare,
    threatModeStartEvidenceRecording,
    threatModeStopEvidenceRecording,
    threatModeTriggerSilentSOS,
    threatModeTriggerLoudSOS,
    resolveThreatMode,
  } = useSafety();

  const [activePanel, setActivePanel] = useState<'none' | 'places' | 'contacts'>('none');
  const [silentSOSDone, setSilentSOSDone] = useState(false);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Pulsing ring animation for active state
  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.08, duration: 1000, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, [pulseAnim]);

  // ── Handlers ───────────────────────────────────────────────────────────

  const handleFindSafePlace = useCallback(() => {
    setActivePanel((p) => (p === 'places' ? 'none' : 'places'));
  }, []);

  const handleContactTrusted = useCallback(() => {
    setActivePanel((p) => (p === 'contacts' ? 'none' : 'contacts'));
  }, []);

  const handleShareWithContact = useCallback(
    async (contact: EmergencyContact) => {
      await threatModeEnableLocationShare([contact.id]);
      Alert.alert(
        'Location Shared',
        `Your live location has been shared with ${contact.name}.\n\nNote: Actual SMS/WhatsApp delivery requires a messaging integration.`,
        [{ text: 'OK' }]
      );
    },
    [threatModeEnableLocationShare]
  );

  const handleSilentSOS = useCallback(async () => {
    if (silentSOSDone) return;
    Alert.alert(
      'Silent SOS',
      'This will silently alert your trusted contacts with your location and activate emergency recording.\n\nAre you sure?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Send Silent SOS',
          style: 'destructive',
          onPress: async () => {
            setSilentSOSDone(true);
            Vibration.vibrate(200);
            await threatModeTriggerSilentSOS();
            await triggerSOS('HARASSMENT');
          },
        },
      ]
    );
  }, [silentSOSDone, threatModeTriggerSilentSOS, triggerSOS]);

  const handleLoudSOS = useCallback(async () => {
    await threatModeTriggerLoudSOS();
    await toggleSiren();
  }, [threatModeTriggerLoudSOS, toggleSiren]);

  const handleEmergencyCall = useCallback(() => {
    Alert.alert(
      'Emergency Call',
      'Choose who to call:',
      [
        {
          text: '112 — National Emergency',
          onPress: () => callEmergencyNumber(EmergencyNumbers.nationalEmergency),
        },
        {
          text: '1091 — Women Helpline',
          onPress: () => callEmergencyNumber(EmergencyNumbers.womenHelpline),
        },
        {
          text: '100 — Police',
          onPress: () => callEmergencyNumber(EmergencyNumbers.police),
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  }, [callEmergencyNumber]);

  const handleToggleRecording = useCallback(async () => {
    if (activeThreatSession?.isEvidenceRecording) {
      await threatModeStopEvidenceRecording();
    } else {
      await threatModeStartEvidenceRecording();
    }
  }, [activeThreatSession, threatModeStartEvidenceRecording, threatModeStopEvidenceRecording]);

  const handleShareLocation = useCallback(async () => {
    const allIds = contacts.map((c) => c.id);
    if (allIds.length === 0) {
      Alert.alert('No Contacts', 'Add trusted contacts in the Profile tab first.');
      return;
    }
    await threatModeEnableLocationShare(allIds);
    Alert.alert(
      'Live Location Sharing On',
      `Your location is being shared with ${allIds.length} trusted contact(s).\n\nNote: Real-time sharing requires a backend integration (not yet connected).`,
      [{ text: 'OK' }]
    );
  }, [contacts, threatModeEnableLocationShare]);

  const handleISafe = useCallback(() => {
    Alert.alert(
      'Confirm You Are Safe',
      'Are you in a safe place and no longer in danger?',
      [
        { text: 'Stay in Threat Mode', style: 'cancel' },
        {
          text: "Yes, I'm Safe",
          style: 'default',
          onPress: async () => {
            if (isSirenActive) await toggleSiren();
            await resolveThreatMode();
            onDeactivate();
          },
        },
      ]
    );
  }, [isSirenActive, toggleSiren, resolveThreatMode, onDeactivate]);

  if (!activeThreatSession) return null;

  const isRecording = activeThreatSession.isEvidenceRecording;
  const isLocationShared = activeThreatSession.isLocationShared;

  // ── Render ─────────────────────────────────────────────────────────────

  return (
    <View style={styles.root}>
      {/* ── Top Header ── */}
      <View style={styles.header}>
        <Animated.View style={[styles.headerPulseRing, { transform: [{ scale: pulseAnim }] }]} />
        <View style={styles.headerContent}>
          <View style={styles.headerIconRow}>
            <Shield size={22} color={Colors.warningAmber} />
            <Text style={styles.headerTitle}>THREAT MODE</Text>
          </View>
          <SessionTimer activatedAt={activeThreatSession.activatedAt} />

          {/* Status badges */}
          <View style={styles.statusBadgeRow}>
            <View style={[styles.statusBadge, { backgroundColor: 'rgba(245,158,11,0.18)' }]}>
              <Lock size={9} color={Colors.warningAmber} />
              <Text style={[styles.statusBadgeText, { color: Colors.warningAmber }]}>
                You activated this
              </Text>
            </View>
            {isLocationShared && (
              <View style={[styles.statusBadge, { backgroundColor: 'rgba(59,130,246,0.15)' }]}>
                <Radio size={9} color={Colors.infoBlue} />
                <Text style={[styles.statusBadgeText, { color: Colors.infoBlue }]}>
                  Location shared
                </Text>
              </View>
            )}
            {isRecording && (
              <View style={[styles.statusBadge, { backgroundColor: 'rgba(239,68,68,0.15)' }]}>
                <Mic size={9} color={Colors.emergencyRed} />
                <Text style={[styles.statusBadgeText, { color: Colors.emergencyRed }]}>
                  Recording
                </Text>
              </View>
            )}
          </View>
        </View>
      </View>

      {/* ── Disclaimer ── */}
      <View style={styles.disclaimer}>
        <Eye size={12} color={Colors.textMuted} />
        <Text style={styles.disclaimerText}>
          You reported feeling unsafe. This app assists you — it cannot scientifically
          detect threats or confirm danger automatically.
        </Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ── PRIMARY ACTION HIERARCHY ── */}
        <Text style={styles.sectionLabel}>PRIMARY ACTIONS</Text>

        {/* 1. Find Safe Place */}
        <TouchableOpacity
          style={[
            styles.primaryActionCard,
            { borderColor: '#3B82F6', backgroundColor: 'rgba(59,130,246,0.1)' },
            activePanel === 'places' && { borderWidth: 2.5 },
          ]}
          onPress={handleFindSafePlace}
          activeOpacity={0.8}
        >
          <View style={[styles.primaryActionNum, { backgroundColor: 'rgba(59,130,246,0.2)' }]}>
            <Text style={[styles.primaryActionNumText, { color: '#3B82F6' }]}>1</Text>
          </View>
          <View style={[styles.primaryActionIcon, { backgroundColor: 'rgba(59,130,246,0.15)' }]}>
            <MapPin size={24} color="#3B82F6" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.primaryActionTitle}>Find Safe Place</Text>
            <Text style={styles.primaryActionDesc}>
              Police station, hospital, transit stop — crowded public spaces
            </Text>
          </View>
          <Navigation size={18} color="#3B82F6" />
        </TouchableOpacity>

        {activePanel === 'places' && (
          <SafePlacesPanel onClose={() => setActivePanel('none')} />
        )}

        {/* 2. Contact Trusted Person */}
        <TouchableOpacity
          style={[
            styles.primaryActionCard,
            { borderColor: Colors.safeGreen, backgroundColor: 'rgba(16,185,129,0.1)' },
            activePanel === 'contacts' && { borderWidth: 2.5 },
          ]}
          onPress={handleContactTrusted}
          activeOpacity={0.8}
        >
          <View style={[styles.primaryActionNum, { backgroundColor: 'rgba(16,185,129,0.2)' }]}>
            <Text style={[styles.primaryActionNumText, { color: Colors.safeGreen }]}>2</Text>
          </View>
          <View style={[styles.primaryActionIcon, { backgroundColor: 'rgba(16,185,129,0.15)' }]}>
            <Users size={24} color={Colors.safeGreen} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.primaryActionTitle}>Contact Trusted Person</Text>
            <Text style={styles.primaryActionDesc}>
              Share location · Call a trusted contact directly
            </Text>
          </View>
          <Phone size={18} color={Colors.safeGreen} />
        </TouchableOpacity>

        {activePanel === 'contacts' && (
          <ContactPanel
            contacts={contacts}
            notifiedIds={activeThreatSession.notifiedContactIds}
            onShare={handleShareWithContact}
            onCall={callEmergencyNumber}
            onClose={() => setActivePanel('none')}
          />
        )}

        {/* 3. Silent SOS */}
        <TouchableOpacity
          style={[
            styles.primaryActionCard,
            {
              borderColor: silentSOSDone ? Colors.emergencyRed : Colors.warningAmber,
              backgroundColor: silentSOSDone
                ? 'rgba(239,68,68,0.12)'
                : 'rgba(245,158,11,0.1)',
            },
            silentSOSDone && { borderWidth: 2.5 },
          ]}
          onPress={handleSilentSOS}
          activeOpacity={0.8}
          disabled={silentSOSDone}
        >
          <View
            style={[
              styles.primaryActionNum,
              {
                backgroundColor: silentSOSDone
                  ? 'rgba(239,68,68,0.2)'
                  : 'rgba(245,158,11,0.2)',
              },
            ]}
          >
            <Text
              style={[
                styles.primaryActionNumText,
                { color: silentSOSDone ? Colors.emergencyRed : Colors.warningAmber },
              ]}
            >
              3
            </Text>
          </View>
          <View
            style={[
              styles.primaryActionIcon,
              {
                backgroundColor: silentSOSDone
                  ? 'rgba(239,68,68,0.15)'
                  : 'rgba(245,158,11,0.15)',
              },
            ]}
          >
            {silentSOSDone ? (
              <CheckCircle size={24} color={Colors.emergencyRed} />
            ) : (
              <Zap size={24} color={Colors.warningAmber} />
            )}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.primaryActionTitle}>
              {silentSOSDone ? 'Silent SOS Sent ✓' : 'Start Silent SOS'}
            </Text>
            <Text style={styles.primaryActionDesc}>
              {silentSOSDone
                ? 'Contacts alerted silently — no sound emitted'
                : 'Alert contacts silently — no siren, no visible call'}
            </Text>
          </View>
          {!silentSOSDone && <Zap size={18} color={Colors.warningAmber} />}
        </TouchableOpacity>

        {/* 4. Emergency Call */}
        <TouchableOpacity
          style={[
            styles.primaryActionCard,
            styles.emergencyCallCard,
          ]}
          onPress={handleEmergencyCall}
          activeOpacity={0.8}
        >
          <View style={styles.emergencyCallNum}>
            <Text style={styles.primaryActionNumText}>4</Text>
          </View>
          <View style={styles.emergencyCallIcon}>
            <Phone size={28} color={Colors.textLight} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.emergencyCallTitle}>Emergency Call</Text>
            <Text style={styles.emergencyCallDesc}>
              112 • 1091 Women Helpline • 100 Police
            </Text>
          </View>
          <AlertTriangle size={18} color={Colors.textLight} />
        </TouchableOpacity>

        {/* ── SECONDARY ACTIONS ── */}
        <Text style={[styles.sectionLabel, { marginTop: Spacing.lg }]}>
          ADDITIONAL ACTIONS
        </Text>

        <View style={styles.secondaryGrid}>
          {/* Share Live Location */}
          <ActionButton
            icon={<Share2 size={18} color={isLocationShared ? Colors.infoBlue : Colors.textSecondary} />}
            label={isLocationShared ? 'Location ON' : 'Share Location'}
            sublabel="With all contacts"
            color={isLocationShared ? Colors.infoBlue : Colors.textSecondary}
            bgColor={isLocationShared ? 'rgba(59,130,246,0.12)' : 'rgba(100,116,139,0.1)'}
            isActive={isLocationShared}
            onPress={handleShareLocation}
          />

          {/* Loud SOS Siren */}
          <ActionButton
            icon={<Volume2 size={18} color={isSirenActive ? Colors.emergencyRed : Colors.textSecondary} />}
            label={isSirenActive ? 'Siren ON' : 'Loud SOS'}
            sublabel={isSirenActive ? 'Tap to silence' : 'Activate siren'}
            color={isSirenActive ? Colors.emergencyRed : Colors.textSecondary}
            bgColor={isSirenActive ? 'rgba(239,68,68,0.12)' : 'rgba(100,116,139,0.1)'}
            isActive={isSirenActive}
            onPress={handleLoudSOS}
          />

          {/* Evidence Recording */}
          <ActionButton
            icon={
              isRecording ? (
                <Mic size={18} color={Colors.emergencyRed} />
              ) : (
                <Mic size={18} color={Colors.textSecondary} />
              )
            }
            label={isRecording ? 'Recording…' : 'Record Evidence'}
            sublabel={isRecording ? 'Tap to stop' : 'Audio evidence'}
            color={isRecording ? Colors.emergencyRed : Colors.textSecondary}
            bgColor={isRecording ? 'rgba(239,68,68,0.12)' : 'rgba(100,116,139,0.1)'}
            isActive={isRecording}
            onPress={handleToggleRecording}
          />

          {/* Current Location */}
          <ActionButton
            icon={<MapPin size={18} color={Colors.tealAccent} />}
            label="My Location"
            sublabel={
              currentLocation
                ? `${currentLocation.lat.toFixed(4)}, ${currentLocation.lng.toFixed(4)}`
                : 'Getting location…'
            }
            color={Colors.tealAccent}
            bgColor="rgba(20,184,166,0.1)"
            onPress={() =>
              currentLocation &&
              Linking.openURL(
                `https://www.google.com/maps/search/?api=1&query=${currentLocation.lat},${currentLocation.lng}`
              )
            }
          />
        </View>

        {/* ── Discreet Mode Note ── */}
        <View style={styles.discreetNote}>
          <EyeOff size={13} color={Colors.textMuted} />
          <Text style={styles.discreetNoteText}>
            Threat Mode is active only on your device. No app icon change or external
            indicator is shown unless you share your location or trigger an SOS.
          </Text>
        </View>

        {/* ── Resolve: I Am Safe ── */}
        <TouchableOpacity
          style={styles.iSafeBtn}
          onPress={handleISafe}
          activeOpacity={0.8}
        >
          <CheckCircle size={20} color={Colors.safeGreen} />
          <Text style={styles.iSafeText}>I Am Safe — Deactivate Threat Mode</Text>
        </TouchableOpacity>

        <View style={{ height: 24 }} />
      </ScrollView>
    </View>
  );
};

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0D1117',
  },

  // Header
  header: {
    backgroundColor: 'rgba(245, 158, 11, 0.07)',
    borderBottomWidth: 1.5,
    borderBottomColor: 'rgba(245, 158, 11, 0.3)',
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.md,
    overflow: 'hidden',
  },
  headerPulseRing: {
    position: 'absolute',
    top: -60,
    right: -60,
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(245, 158, 11, 0.06)',
  },
  headerContent: {
    gap: 6,
  },
  headerIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: Colors.warningAmber,
    letterSpacing: 1.5,
  },
  timerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  timerText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.emergencyRed,
    letterSpacing: 0.5,
  },
  statusBadgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },

  // Disclaimer
  disclaimer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    backgroundColor: 'rgba(100, 116, 139, 0.1)',
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  disclaimerText: {
    flex: 1,
    fontSize: 10,
    color: Colors.textMuted,
    lineHeight: 15,
  },

  scroll: { flex: 1 },
  scrollContent: { padding: Spacing.md, paddingBottom: 32 },

  sectionLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 1,
    marginBottom: Spacing.sm,
    marginTop: 4,
  },

  // Primary action cards
  primaryActionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: 'rgba(100,116,139,0.08)',
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  primaryActionNum: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryActionNumText: {
    fontSize: 11,
    fontWeight: '900',
  },
  primaryActionIcon: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryActionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textLight,
    marginBottom: 2,
  },
  primaryActionDesc: {
    fontSize: 11,
    color: Colors.textSecondary,
    lineHeight: 16,
  },

  // Emergency Call card (special)
  emergencyCallCard: {
    backgroundColor: 'rgba(225,29,72,0.14)',
    borderColor: Colors.primary,
    borderWidth: 2,
  },
  emergencyCallNum: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  emergencyCallIcon: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 8,
  },
  emergencyCallTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.textLight,
    marginBottom: 2,
  },
  emergencyCallDesc: {
    fontSize: 11,
    color: Colors.textSecondary,
  },

  // Secondary grid
  secondaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  actionBtn: {
    borderRadius: Radius.md,
    borderWidth: 1.5,
    padding: Spacing.sm,
    alignItems: 'center',
    minWidth: '47%',
    gap: 4,
  },
  actionBtnLarge: {
    width: '100%',
  },
  actionBtnIcon: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  actionBtnLabel: {
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'center',
  },
  actionBtnSublabel: {
    fontSize: 10,
    textAlign: 'center',
  },

  // Discreet mode note
  discreetNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    backgroundColor: 'rgba(100,116,139,0.08)',
    borderRadius: Radius.md,
    padding: Spacing.sm,
    marginTop: Spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(100,116,139,0.15)',
  },
  discreetNoteText: {
    flex: 1,
    fontSize: 11,
    color: Colors.textMuted,
    lineHeight: 16,
  },

  // I Am Safe button
  iSafeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(16,185,129,0.1)',
    borderRadius: Radius.lg,
    borderWidth: 2,
    borderColor: Colors.safeGreen,
    paddingVertical: 16,
    marginTop: Spacing.lg,
  },
  iSafeText: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.safeGreen,
  },

  // Safe Places Panel
  panel: {
    backgroundColor: '#161D2E',
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  panelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  panelTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textLight,
  },
  panelCloseBtn: {
    padding: 4,
  },
  apiNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 5,
    backgroundColor: 'rgba(245,158,11,0.08)',
    borderRadius: Radius.sm,
    padding: 8,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.2)',
  },
  apiNoticeText: {
    flex: 1,
    fontSize: 10,
    color: Colors.warningAmber,
    lineHeight: 14,
  },
  placeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: Radius.md,
    padding: Spacing.sm,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  placeEmoji: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeEmojiText: {
    fontSize: 20,
  },
  placeName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textLight,
  },
  placeAddress: {
    fontSize: 10,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  placeCallPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  placeCallText: {
    fontSize: 10,
    fontWeight: '700',
  },
  openFullMapsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.infoBlue,
    borderRadius: Radius.md,
    paddingVertical: 10,
    marginTop: 4,
  },
  openFullMapsText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textLight,
  },

  // Contact Panel
  emptyContactsBox: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: Spacing.md,
  },
  emptyContactsText: {
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  contactAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },
  contactAvatarText: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.primary,
  },
  contactName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textLight,
  },
  contactRelation: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  notifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  notifiedBadgeText: {
    fontSize: 10,
    color: Colors.safeGreen,
    fontWeight: '600',
  },
  contactActions: {
    flexDirection: 'row',
    gap: 8,
  },
  contactActionBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

