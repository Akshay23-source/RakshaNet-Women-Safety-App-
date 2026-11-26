import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Share, Switch } from 'react-native';
import {
  AlertTriangle,
  Radio,
  Volume2,
  VolumeX,
  Share2,
  Shield,
  Phone,
  Mic,
  Camera,
  CheckCircle,
  MapPin,
  Clock,
  Layers,
  XCircle,
  AlertCircle,
  HeartPulse,
  Flame,
  UserCheck,
  EyeOff,
  Activity,
  Sparkles,
} from 'lucide-react-native';
import { Colors, Spacing, Radius } from '../theme';
import { useSafety } from '../context/SafetyContext';
import { EmergencyNumbers, HelplineDirectory, AppConfig } from '../config';
import type { EmergencyCategory, AlertMode, ShakeSensitivity } from '../types';

interface SOSScreenProps {
  onOpenEvidenceModal: () => void;
}

const CATEGORIES: { id: EmergencyCategory; label: string; icon: any; color: string }[] = [
  { id: 'GENERAL_EMERGENCY', label: 'General Emergency', icon: AlertTriangle, color: '#EF4444' },
  { id: 'HARASSMENT_ASSAULT', label: 'Harassment / Assault', icon: Shield, color: '#F43F5E' },
  { id: 'MEDICAL_EMERGENCY', label: 'Medical Emergency', icon: HeartPulse, color: '#10B981' },
  { id: 'ACCIDENT_TRANSPORT', label: 'Accident / Transit', icon: Activity, color: '#F59E0B' },
  { id: 'STALKING_THREAT', label: 'Stalking & Threat', icon: EyeOff, color: '#8B5CF6' },
];

export const SOSScreen: React.FC<SOSScreenProps> = ({ onOpenEvidenceModal }) => {
  const {
    activeSOS,
    triggerSOS,
    resolveSOS,
    cancelAccidentalSOS,
    isSirenActive,
    toggleSiren,
    currentLocation,
    callEmergencyNumber,
    shakeConfig,
    updateShakeConfig,
    voiceConfig,
    updateVoiceConfig,
    medicalDetails,
  } = useSafety();

  const [selectedCategory, setSelectedCategory] = useState<EmergencyCategory>('GENERAL_EMERGENCY');
  const [selectedAlertMode, setSelectedAlertMode] = useState<AlertMode>('LOUD');

  const isEmergency = !!activeSOS;
  const isGracePeriod = activeSOS?.isGracePeriodActive && (activeSOS.cancelCountdownSeconds ?? 0) > 0;
  const hasValidCoords =
    currentLocation &&
    !currentLocation.isUnavailable &&
    (currentLocation.lat !== 0 || currentLocation.lng !== 0);

  const handleShareTrackingLink = async () => {
    const lat = currentLocation?.latitude || currentLocation?.lat;
    const lng = currentLocation?.longitude || currentLocation?.lng;
    const link =
      hasValidCoords && lat && lng
        ? `https://www.google.com/maps?q=${lat},${lng}`
        : 'GPS coordinates pending';

    try {
      await Share.share({
        message: `🚨 EMERGENCY! I need urgent help! Track my live location on RakshaNet:\n${link}\nCategory: ${
          activeSOS?.category || selectedCategory
        }\nCurrent Address: ${
          currentLocation?.address ||
          (hasValidCoords ? 'GPS Coordinates Shared' : 'Location signal pending/denied')
        }`,
      });
    } catch (err) {
      console.warn('Share error:', err);
    }
  };

  const hasFailedDelivery =
    activeSOS?.deliverySummary?.failedCount && activeSOS.deliverySummary.failedCount > 0;
  const hasNoContacts =
    activeSOS && (!activeSOS.deliveryAttempts || activeSOS.deliveryAttempts.length === 0);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      {/* 1. Header Banner */}
      <View style={[styles.headerBanner, isEmergency ? styles.headerActive : styles.headerInactive]}>
        <View style={styles.headerIconCircle}>
          <AlertTriangle size={26} color={Colors.textLight} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>
            {isEmergency ? 'SOS EMERGENCY ACTIVE' : 'Emergency Management Center'}
          </Text>
          <Text style={styles.headerSub}>
            {isEmergency
              ? `Category: ${activeSOS.category} • Mode: ${activeSOS.alertMode}`
              : 'Multi-channel rapid dispatch & civic helplines'}
          </Text>
        </View>
        {isEmergency && (
          <View style={styles.liveBadge}>
            <Radio size={12} color={Colors.emergencyRed} />
            <Text style={styles.liveBadgeText}>LIVE</Text>
          </View>
        )}
      </View>

      {/* 2. Accidental Trigger Cancellation Window (5-Second Grace Window) */}
      {isEmergency && isGracePeriod && (
        <View style={styles.gracePeriodCard}>
          <View style={styles.graceHeaderRow}>
            <Clock size={20} color="#F59E0B" />
            <Text style={styles.graceTitle}>
              ACCIDENTAL ACTIVATION PROTECTION
            </Text>
          </View>
          <Text style={styles.graceCountdown}>
            Broadcasting in {activeSOS.cancelCountdownSeconds}s...
          </Text>
          <Text style={styles.graceSub}>
            If you triggered this emergency by mistake, tap below immediately to cancel without alerting contacts.
          </Text>
          <TouchableOpacity
            style={styles.cancelAccidentalBtn}
            onPress={() => cancelAccidentalSOS('User cancelled within 5s grace period')}
            activeOpacity={0.85}
          >
            <XCircle size={18} color="#FFFFFF" />
            <Text style={styles.cancelAccidentalBtnText}>CANCEL (ACCIDENTAL TRIGGER)</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* 3. Category Selector (When not in emergency) */}
      {!isEmergency && (
        <View style={styles.sectionCard}>
          <Text style={styles.sectionCardTitle}>Select Emergency Category</Text>
          <View style={styles.categoryGrid}>
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const isSelected = selectedCategory === cat.id;
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.categoryCard,
                    isSelected && { borderColor: cat.color, backgroundColor: `${cat.color}15` },
                  ]}
                  onPress={() => setSelectedCategory(cat.id)}
                  activeOpacity={0.8}
                >
                  <Icon size={18} color={isSelected ? cat.color : Colors.textMuted} />
                  <Text
                    style={[
                      styles.categoryCardText,
                      isSelected && { color: Colors.textLight, fontWeight: '700' },
                    ]}
                  >
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Alert Mode Toggle: Loud vs Silent */}
          <View style={styles.alertModeRow}>
            <TouchableOpacity
              style={[
                styles.modeBtn,
                selectedAlertMode === 'LOUD' ? styles.modeBtnActiveLoud : styles.modeBtnInactive,
              ]}
              onPress={() => setSelectedAlertMode('LOUD')}
              activeOpacity={0.8}
            >
              <Volume2 size={16} color={selectedAlertMode === 'LOUD' ? '#FFFFFF' : Colors.textMuted} />
              <Text
                style={[
                  styles.modeBtnText,
                  selectedAlertMode === 'LOUD' && styles.modeBtnTextActive,
                ]}
              >
                LOUD SOS (ALARM)
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.modeBtn,
                selectedAlertMode === 'SILENT' ? styles.modeBtnActiveSilent : styles.modeBtnInactive,
              ]}
              onPress={() => setSelectedAlertMode('SILENT')}
              activeOpacity={0.8}
            >
              <EyeOff size={16} color={selectedAlertMode === 'SILENT' ? '#FFFFFF' : Colors.textMuted} />
              <Text
                style={[
                  styles.modeBtnText,
                  selectedAlertMode === 'SILENT' && styles.modeBtnTextActive,
                ]}
              >
                SILENT SOS (COVERT)
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* 4. Main Trigger / Resolve Controls */}
      <View style={styles.actionPanel}>
        {isEmergency ? (
          <TouchableOpacity style={styles.resolveBtn} onPress={resolveSOS} activeOpacity={0.85}>
            <CheckCircle size={22} color={Colors.textLight} />
            <Text style={styles.resolveBtnText}>Mark Safe & Terminate SOS</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[
              styles.triggerBtn,
              selectedAlertMode === 'SILENT' && { backgroundColor: '#4C1D95' },
            ]}
            onPress={() =>
              triggerSOS({
                category: selectedCategory,
                alertMode: selectedAlertMode,
                source: 'IN_APP_BUTTON',
              })
            }
            activeOpacity={0.85}
          >
            {selectedAlertMode === 'SILENT' ? (
              <EyeOff size={22} color={Colors.textLight} />
            ) : (
              <AlertTriangle size={22} color={Colors.textLight} />
            )}
            <Text style={styles.triggerBtnText}>
              {selectedAlertMode === 'SILENT'
                ? 'TRIGGER COVERT SILENT SOS'
                : 'TRIGGER IMMEDIATE EMERGENCY SOS'}
            </Text>
          </TouchableOpacity>
        )}

        {/* Siren Sound Toggle */}
        <TouchableOpacity
          style={[styles.sirenBtn, isSirenActive ? styles.sirenBtnActive : styles.sirenBtnInactive]}
          onPress={toggleSiren}
          activeOpacity={0.8}
        >
          {isSirenActive ? (
            <VolumeX size={18} color={Colors.textLight} />
          ) : (
            <Volume2 size={18} color={Colors.emergencyRed} />
          )}
          <Text style={[styles.sirenBtnText, isSirenActive && { color: Colors.textLight }]}>
            {isSirenActive ? 'Siren Active (Tap to Mute)' : 'Sound Emergency Siren'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* 5. Medical Emergency Mode Details */}
      {(selectedCategory === 'MEDICAL_EMERGENCY' || activeSOS?.category === 'MEDICAL_EMERGENCY') && (
        <View style={[styles.sectionCard, { borderColor: '#10B981' }]}>
          <View style={styles.cardHeaderRow}>
            <HeartPulse size={18} color="#10B981" />
            <Text style={[styles.cardHeaderTitle, { color: '#10B981' }]}>Medical Emergency Mode Active</Text>
          </View>
          <Text style={styles.cardSubText}>
            Medical distress includes Blood Group and critical profile data in SMS alerts.
          </Text>
          <View style={styles.medicalInfoBox}>
            <Text style={styles.medicalInfoText}>
              Blood Group: <Text style={{ fontWeight: '800', color: '#FFFFFF' }}>{medicalDetails?.bloodGroup || 'O+ (Saved)'}</Text>
            </Text>
            <Text style={styles.medicalInfoText}>
              Allergies: <Text style={{ color: '#FFFFFF' }}>{medicalDetails?.allergies || 'Penicillin, Dust'}</Text>
            </Text>
          </View>
          <TouchableOpacity
            style={styles.ambulanceDirectBtn}
            onPress={() => callEmergencyNumber(EmergencyNumbers.ambulance)}
            activeOpacity={0.85}
          >
            <Phone size={16} color="#FFFFFF" />
            <Text style={styles.ambulanceDirectBtnText}>DIAL 108 (AMBULANCE & TRAUMA)</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* 6. Fail-Safe Alert if Alert Delivery Failed or No Contacts */}
      {isEmergency && (hasFailedDelivery || hasNoContacts) && (
        <View style={styles.failureAlertBanner}>
          <AlertCircle size={24} color="#FFFFFF" />
          <View style={{ flex: 1 }}>
            <Text style={styles.failureAlertTitle}>Unable to send alert to all contacts</Text>
            <Text style={styles.failureAlertSub}>
              Please call emergency services directly right now.
            </Text>
          </View>
          <TouchableOpacity
            style={styles.immediateCallBtn}
            onPress={() => callEmergencyNumber(EmergencyNumbers.nationalEmergency)}
            activeOpacity={0.85}
          >
            <Phone size={16} color="#FFFFFF" />
            <Text style={styles.immediateCallBtnText}>DIAL 112</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* 7. Live Location Broadcast Section */}
      <View style={styles.sectionCard}>
        <View style={styles.cardHeaderRow}>
          <MapPin size={18} color={hasValidCoords ? Colors.primary : '#EF4444'} />
          <Text style={styles.cardHeaderTitle}>Live Device GPS Status</Text>
          <View
            style={[
              styles.statusPill,
              hasValidCoords ? styles.statusPillOnline : styles.statusPillOffline,
            ]}
          >
            <Text
              style={[
                styles.statusPillText,
                hasValidCoords ? styles.statusPillTextOnline : styles.statusPillTextOffline,
              ]}
            >
              {hasValidCoords ? 'GPS LOCKED' : 'GPS PENDING'}
            </Text>
          </View>
        </View>

        {hasValidCoords ? (
          <>
            <Text style={styles.locationAddressText}>
              {currentLocation?.address || 'Reverse-geocoded address pending...'}
            </Text>
            <View style={styles.gpsDetailRow}>
              <Text style={styles.locationCoordsText}>
                Lat: {currentLocation?.lat.toFixed(5)}, Lng: {currentLocation?.lng.toFixed(5)}
              </Text>
              {currentLocation?.accuracy && (
                <Text style={styles.accuracyText}>
                  ±{Math.round(currentLocation.accuracy)}m accuracy
                </Text>
              )}
            </View>
            <Text style={styles.timestampText}>
              Acquired: {new Date(currentLocation?.timestamp || Date.now()).toLocaleTimeString()}
            </Text>

            <TouchableOpacity
              style={styles.shareBtn}
              onPress={handleShareTrackingLink}
              activeOpacity={0.8}
            >
              <Share2 size={16} color={Colors.textLight} />
              <Text style={styles.shareBtnText}>Share Real-Time Live Location Link</Text>
            </TouchableOpacity>
          </>
        ) : (
          <View style={styles.unavailableBox}>
            <AlertTriangle size={20} color="#F59E0B" />
            <View style={{ flex: 1 }}>
              <Text style={styles.unavailableTitle}>Real-time GPS is currently unavailable</Text>
              <Text style={styles.unavailableText}>
                {currentLocation?.error ||
                  'Device location could not be determined. Please enable GPS in device settings.'}
              </Text>
              <Text style={styles.noMockNotice}>
                RakshaNet strictly does not substitute fake coordinates during an emergency.
              </Text>
            </View>
          </View>
        )}
      </View>

      {/* 8. Real Contact Delivery Tracking */}
      {isEmergency && (
        <View style={styles.sectionCard}>
          <View style={styles.cardHeaderRow}>
            <Layers size={18} color={Colors.infoBlue} />
            <Text style={styles.cardHeaderTitle}>Emergency Alert Delivery Status</Text>
          </View>

          {activeSOS.deliveryAttempts && activeSOS.deliveryAttempts.length > 0 ? (
            activeSOS.deliveryAttempts.map((attempt, idx) => (
              <View key={`${attempt.contactId}_${idx}`} style={styles.deliveryRow}>
                <View
                  style={[
                    styles.deliveryIconCircle,
                    attempt.status === 'DELIVERED'
                      ? styles.deliveryCircleSuccess
                      : styles.deliveryCircleFailed,
                  ]}
                >
                  {attempt.status === 'DELIVERED' ? (
                    <CheckCircle size={14} color="#10B981" />
                  ) : (
                    <XCircle size={14} color="#EF4444" />
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.deliveryName}>{attempt.contactName}</Text>
                  <Text style={styles.deliveryPhone}>{attempt.phone}</Text>
                  {attempt.error && <Text style={styles.deliveryError}>{attempt.error}</Text>}
                </View>
                <View
                  style={[
                    styles.deliveryBadge,
                    attempt.status === 'DELIVERED'
                      ? styles.deliveryBadgeSuccess
                      : styles.deliveryBadgeFailed,
                  ]}
                >
                  <Text
                    style={[
                      styles.deliveryBadgeText,
                      attempt.status === 'DELIVERED'
                        ? styles.deliveryBadgeTextSuccess
                        : styles.deliveryBadgeTextFailed,
                    ]}
                  >
                    {attempt.status}
                  </Text>
                </View>
              </View>
            ))
          ) : (
            <View style={styles.noContactsAlert}>
              <Text style={styles.noContactsText}>
                No trusted emergency contacts configured on this device.
              </Text>
              <Text style={styles.noContactsSub}>
                Add contacts in Profile to enable automatic SMS dispatch.
              </Text>
            </View>
          )}
        </View>
      )}

      {/* 9. Physical Sensors & Voice Activation Config */}
      <View style={styles.sectionCard}>
        <View style={styles.cardHeaderRow}>
          <Activity size={18} color={Colors.tealAccent} />
          <Text style={styles.cardHeaderTitle}>Hardware Sensors & Voice SOS</Text>
        </View>

        {/* Shake Detection */}
        <View style={styles.settingItemRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.settingLabel}>Shake Activation ({shakeConfig.sensitivity})</Text>
            <Text style={styles.settingSub}>
              {shakeConfig.requiredShakes} firm shakes triggers {shakeConfig.alertMode} SOS
            </Text>
          </View>
          <Switch
            value={shakeConfig.enabled}
            onValueChange={(val) => {
              updateShakeConfig({ enabled: val });
            }}
            trackColor={{ false: '#374151', true: Colors.primary }}
          />
        </View>

        {/* Sensitivity selector pills */}
        {shakeConfig.enabled && (
          <View style={styles.sensitivityPillsRow}>
            {(['LOW', 'MEDIUM', 'HIGH'] as ShakeSensitivity[]).map((sens) => (
              <TouchableOpacity
                key={sens}
                style={[
                  styles.sensPill,
                  shakeConfig.sensitivity === sens && styles.sensPillActive,
                ]}
                onPress={() => updateShakeConfig({ sensitivity: sens })}
              >
                <Text
                  style={[
                    styles.sensPillText,
                    shakeConfig.sensitivity === sens && styles.sensPillTextActive,
                  ]}
                >
                  {sens}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Voice SOS */}
        <View style={[styles.settingItemRow, { marginTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)', paddingTop: 12 }]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.settingLabel}>Voice-Activated SOS</Text>
            <Text style={styles.settingSub}>
              Triggers on "Help Help", "Raksha Emergency" (Requires consent)
            </Text>
          </View>
          <Switch
            value={voiceConfig.enabled}
            onValueChange={(val) => {
              updateVoiceConfig({ enabled: val, userConsentGranted: val });
            }}
            trackColor={{ false: '#374151', true: Colors.primary }}
          />
        </View>
      </View>

      {/* 10. Direct Hardware Telephony Helplines (ERSS 112 & Indian Directory) */}
      <View style={styles.sectionCard}>
        <View style={styles.cardHeaderRow}>
          <Phone size={18} color="#DC2626" />
          <Text style={styles.cardHeaderTitle}>India Emergency Directory (Verified)</Text>
        </View>
        <Text style={styles.cardSubText}>
          Direct native telephony connection. Tap any helpline to dial immediately.
        </Text>

        {/* Prominent ERSS 112 Card */}
        <TouchableOpacity
          style={styles.erssProminentCard}
          onPress={() => callEmergencyNumber(EmergencyNumbers.nationalEmergency)}
          activeOpacity={0.85}
        >
          <View style={styles.erssIconCircle}>
            <Phone size={22} color="#FFFFFF" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.erssTitle}>112 • National Emergency (ERSS)</Text>
            <Text style={styles.erssSub}>Police, Fire & Medical 24x7 all across India</Text>
          </View>
          <View style={styles.callBadge}>
            <Text style={styles.callBadgeText}>CALL</Text>
          </View>
        </TouchableOpacity>

        {/* Verified Directory List */}
        <View style={styles.helplineList}>
          {HelplineDirectory.filter((h) => h.id !== 'erss112').map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.helplineRow}
              onPress={() => callEmergencyNumber(item.number)}
              activeOpacity={0.8}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.helplineRowName}>{item.name}</Text>
                <Text style={styles.helplineRowDesc}>{item.description}</Text>
              </View>
              <View style={styles.helplineNumberBadge}>
                <Text style={styles.helplineNumberText}>{item.number}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Official Non-Affiliation Disclosure */}
        <View style={styles.disclaimerBox}>
          <Text style={styles.disclaimerText}>
            ℹ️ {AppConfig.sos.disclaimerNotice}
          </Text>
        </View>
      </View>

      {/* 11. Quick Evidence Recording Shortcut */}
      <View style={styles.sectionCard}>
        <View style={styles.cardHeaderRow}>
          <Camera size={18} color={Colors.purpleAccent} />
          <Text style={styles.cardHeaderTitle}>Emergency Evidence Vault</Text>
        </View>
        <Text style={styles.cardSubText}>
          Encrypted audio recordings and camera snapshots stored with 90-day retention.
        </Text>
        <TouchableOpacity
          style={styles.evidenceOpenBtn}
          onPress={onOpenEvidenceModal}
          activeOpacity={0.8}
        >
          <Mic size={16} color={Colors.textLight} />
          <Text style={styles.evidenceOpenBtnText}>Open Evidence Recorder & Vault</Text>
        </TouchableOpacity>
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
    padding: Spacing.md,
    paddingBottom: 40,
  },
  headerBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm + 2,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  headerActive: {
    backgroundColor: '#7F1D1D',
    borderWidth: 1.5,
    borderColor: Colors.emergencyRed,
  },
  headerInactive: {
    backgroundColor: Colors.surfaceDark,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  headerIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    color: Colors.textLight,
    fontWeight: '800',
    fontSize: 16,
    letterSpacing: 0.3,
  },
  headerSub: {
    color: Colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(239,68,68,0.2)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.emergencyRed,
  },
  liveBadgeText: {
    color: Colors.emergencyRed,
    fontWeight: '800',
    fontSize: 11,
  },
  gracePeriodCard: {
    backgroundColor: '#451A03',
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 2,
    borderColor: '#F59E0B',
  },
  graceHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  graceTitle: {
    color: '#F59E0B',
    fontWeight: '800',
    fontSize: 13,
    letterSpacing: 0.5,
  },
  graceCountdown: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 18,
    marginTop: 6,
  },
  graceSub: {
    color: '#FDE68A',
    fontSize: 12,
    marginTop: 4,
    lineHeight: 16,
  },
  cancelAccidentalBtn: {
    backgroundColor: '#DC2626',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: Radius.md,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  cancelAccidentalBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
    marginBottom: 12,
  },
  categoryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  categoryCardText: {
    color: Colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  alertModeRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  modeBtnActiveLoud: {
    backgroundColor: '#DC2626',
    borderColor: '#EF4444',
  },
  modeBtnActiveSilent: {
    backgroundColor: '#6D28D9',
    borderColor: '#8B5CF6',
  },
  modeBtnInactive: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderColor: Colors.surfaceBorder,
  },
  modeBtnText: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
  modeBtnTextActive: {
    color: '#FFFFFF',
  },
  actionPanel: {
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  triggerBtn: {
    backgroundColor: Colors.emergencyRed,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.md + 2,
    borderRadius: Radius.lg,
    elevation: 4,
  },
  triggerBtnText: {
    color: Colors.textLight,
    fontWeight: '800',
    fontSize: 14,
    letterSpacing: 0.4,
  },
  resolveBtn: {
    backgroundColor: Colors.safeGreen,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    borderRadius: Radius.lg,
  },
  resolveBtnText: {
    color: Colors.textLight,
    fontWeight: '700',
    fontSize: 15,
  },
  sirenBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs + 2,
    paddingVertical: 12,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  sirenBtnActive: {
    backgroundColor: '#991B1B',
    borderColor: Colors.emergencyRed,
  },
  sirenBtnInactive: {
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  sirenBtnText: {
    color: Colors.emergencyRed,
    fontWeight: '700',
    fontSize: 13,
  },
  medicalInfoBox: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderRadius: Radius.md,
    padding: 10,
    marginVertical: 8,
  },
  medicalInfoText: {
    color: Colors.textMuted,
    fontSize: 12,
    marginBottom: 4,
  },
  ambulanceDirectBtn: {
    backgroundColor: '#10B981',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    borderRadius: Radius.md,
    marginTop: 4,
  },
  ambulanceDirectBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 12,
  },
  failureAlertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#DC2626',
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1.5,
    borderColor: '#F87171',
  },
  failureAlertTitle: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },
  failureAlertSub: {
    color: '#FEE2E2',
    fontSize: 11,
    marginTop: 2,
  },
  immediateCallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#7F1D1D',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  immediateCallBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 12,
  },
  sectionCard: {
    backgroundColor: Colors.surfaceDark,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  sectionCardTitle: {
    color: Colors.textLight,
    fontWeight: '700',
    fontSize: 13,
    marginBottom: 4,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs + 2,
    marginBottom: Spacing.xs,
  },
  cardHeaderTitle: {
    color: Colors.textLight,
    fontWeight: '700',
    fontSize: 14,
    flex: 1,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  statusPillOnline: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderColor: '#10B981',
  },
  statusPillOffline: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderColor: '#EF4444',
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: '800',
  },
  statusPillTextOnline: {
    color: '#10B981',
  },
  statusPillTextOffline: {
    color: '#EF4444',
  },
  cardSubText: {
    color: Colors.textMuted,
    fontSize: 12,
    marginBottom: Spacing.sm,
    lineHeight: 17,
  },
  locationAddressText: {
    color: Colors.textLight,
    fontWeight: '600',
    fontSize: 13,
    marginBottom: 4,
    lineHeight: 18,
  },
  gpsDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  locationCoordsText: {
    color: Colors.textMuted,
    fontSize: 11,
    fontFamily: 'monospace',
  },
  accuracyText: {
    color: '#10B981',
    fontSize: 11,
    fontWeight: '600',
  },
  timestampText: {
    color: Colors.textMuted,
    fontSize: 10,
    marginBottom: Spacing.sm,
  },
  unavailableBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    borderRadius: Radius.md,
    padding: 10,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
    marginTop: 6,
  },
  unavailableTitle: {
    color: '#F59E0B',
    fontWeight: '700',
    fontSize: 12,
  },
  unavailableText: {
    color: Colors.textMuted,
    fontSize: 11,
    marginTop: 2,
    lineHeight: 16,
  },
  noMockNotice: {
    color: '#EF4444',
    fontSize: 10,
    fontWeight: '700',
    marginTop: 4,
  },
  shareBtn: {
    backgroundColor: 'rgba(225, 29, 72, 0.15)',
    borderWidth: 1,
    borderColor: Colors.emergencyRed,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    borderRadius: Radius.md,
    marginTop: 8,
  },
  shareBtnText: {
    color: Colors.emergencyRed,
    fontWeight: '700',
    fontSize: 12,
  },
  deliveryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  deliveryIconCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deliveryCircleSuccess: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
  },
  deliveryCircleFailed: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
  },
  deliveryName: {
    color: Colors.textLight,
    fontWeight: '600',
    fontSize: 12,
  },
  deliveryPhone: {
    color: Colors.textMuted,
    fontSize: 10,
    fontFamily: 'monospace',
  },
  deliveryError: {
    color: '#EF4444',
    fontSize: 10,
    marginTop: 2,
  },
  deliveryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  deliveryBadgeSuccess: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
  },
  deliveryBadgeFailed: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
  },
  deliveryBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  deliveryBadgeTextSuccess: {
    color: '#10B981',
  },
  deliveryBadgeTextFailed: {
    color: '#EF4444',
  },
  noContactsAlert: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderRadius: Radius.md,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  noContactsText: {
    color: '#F87171',
    fontWeight: '700',
    fontSize: 12,
  },
  noContactsSub: {
    color: Colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  settingItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  settingLabel: {
    color: Colors.textLight,
    fontWeight: '600',
    fontSize: 13,
  },
  settingSub: {
    color: Colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  sensitivityPillsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  sensPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  sensPillActive: {
    borderColor: Colors.primary,
    backgroundColor: 'rgba(225, 29, 72, 0.15)',
  },
  sensPillText: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  sensPillTextActive: {
    color: Colors.primary,
    fontWeight: '800',
  },
  erssProminentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#991B1B',
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1.5,
    borderColor: '#EF4444',
  },
  erssIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  erssTitle: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  erssSub: {
    color: '#FEE2E2',
    fontSize: 11,
    marginTop: 2,
  },
  callBadge: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
  },
  callBadgeText: {
    color: '#991B1B',
    fontWeight: '800',
    fontSize: 11,
  },
  helplineList: {
    gap: 6,
  },
  helplineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  helplineRowName: {
    color: Colors.textLight,
    fontWeight: '600',
    fontSize: 12,
  },
  helplineRowDesc: {
    color: Colors.textMuted,
    fontSize: 10,
    marginTop: 2,
  },
  helplineNumberBadge: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
  },
  helplineNumberText: {
    color: Colors.textLight,
    fontWeight: '700',
    fontSize: 12,
    fontFamily: 'monospace',
  },
  disclaimerBox: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: Radius.sm,
    padding: 8,
    marginTop: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  disclaimerText: {
    color: Colors.textMuted,
    fontSize: 10,
    lineHeight: 14,
  },
  evidenceOpenBtn: {
    backgroundColor: Colors.purpleAccent,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    paddingVertical: 10,
    borderRadius: Radius.md,
  },
  evidenceOpenBtnText: {
    color: Colors.textLight,
    fontWeight: '700',
    fontSize: 13,
  },
});
