/**
 * PublicServiceScreen.tsx
 *
 * RAKSHANET – PUBLIC SERVICE & INSTITUTIONAL READINESS HUB
 *
 * Details the public-service mission, 100% free citizen safety guarantee,
 * zero data monetization charter, government ERSS 112 standardized integration
 * readiness, and campus/institutional deployment architecture.
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
  Alert,
  Modal,
} from 'react-native';
import {
  Shield,
  ShieldCheck,
  Building,
  School,
  Lock,
  HeartHandshake,
  CheckCircle,
  AlertTriangle,
  Info,
  Phone,
  Radio,
  FileText,
  ChevronRight,
  ExternalLink,
  X,
} from 'lucide-react-native';
import { Colors, Spacing, Radius } from '../theme';
import {
  PUBLIC_SERVICE_CHARTER,
  OFFICIAL_STATUS_NOTICE,
  GOVERNMENT_INTEGRATIONS,
  CAMPUS_DEPLOYMENT_TEMPLATES,
} from '../config/publicServiceConfig';
import { EmergencyNumbers } from '../config';

interface PublicServiceScreenProps {
  visible?: boolean;
  onClose?: () => void;
}

export const PublicServiceScreen: React.FC<PublicServiceScreenProps> = ({
  visible,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'charter' | 'government' | 'campus'>('charter');

  const content = (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      {/* ── Close Header (if modal) ── */}
      {onClose && (
        <TouchableOpacity style={styles.closeHeaderBtn} onPress={onClose} hitSlop={{ top: 10, right: 10, bottom: 10, left: 10 }}>
          <X size={22} color={Colors.textSecondary} />
        </TouchableOpacity>
      )}

      {/* ── Hero Header ── */}
      <View style={styles.heroSection}>
        <View style={styles.badgeCircle}>
          <ShieldCheck size={36} color={Colors.safeGreen} />
        </View>
        <Text style={styles.heroTitle}>Public Service Edition</Text>
        <Text style={styles.heroSub}>
          100% Free Women's Safety • Zero Paywalls • Zero Data Monetization
        </Text>
      </View>

      {/* ── Official Affiliation & Legal Disclosure (Mandatory) ── */}
      <View style={styles.legalNoticeCard}>
        <View style={styles.legalNoticeHeader}>
          <Info size={16} color={Colors.infoBlue} />
          <Text style={styles.legalNoticeTitle}>Public Service Transparency Disclosure</Text>
        </View>
        <Text style={styles.legalNoticeText}>{OFFICIAL_STATUS_NOTICE}</Text>
      </View>

      {/* ── Navigation Tabs ── */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'charter' && styles.tabButtonActive]}
          onPress={() => setActiveTab('charter')}
        >
          <HeartHandshake size={14} color={activeTab === 'charter' ? Colors.textLight : Colors.textMuted} />
          <Text style={[styles.tabButtonText, activeTab === 'charter' && styles.tabButtonTextActive]}>
            Citizen Charter
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'government' && styles.tabButtonActive]}
          onPress={() => setActiveTab('government')}
        >
          <Building size={14} color={activeTab === 'government' ? Colors.textLight : Colors.textMuted} />
          <Text style={[styles.tabButtonText, activeTab === 'government' && styles.tabButtonTextActive]}>
            Gov & ERSS 112
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'campus' && styles.tabButtonActive]}
          onPress={() => setActiveTab('campus')}
        >
          <School size={14} color={activeTab === 'campus' ? Colors.textLight : Colors.textMuted} />
          <Text style={[styles.tabButtonText, activeTab === 'campus' && styles.tabButtonTextActive]}>
            Campus Deployment
          </Text>
        </TouchableOpacity>
      </View>

      {/* ══════════════════════════════════════════════════════════════════════
          TAB 1: CITIZEN CHARTER
          ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'charter' && (
        <View style={styles.tabContent}>
          <Text style={styles.sectionHeading}>NON-NEGOTIABLE PUBLIC COMMITMENTS</Text>

          <View style={styles.commitmentGrid}>
            <View style={styles.commitmentCard}>
              <View style={[styles.commitmentIcon, { backgroundColor: 'rgba(16, 185, 129, 0.15)' }]}>
                <CheckCircle size={20} color={Colors.safeGreen} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.commitmentTitle}>100% Free For Everyone</Text>
                <Text style={styles.commitmentDesc}>
                  Every feature — SOS, Safe Journey, Smart Ride, Safe Check-In, Threat Mode, Fake Call,
                  RAKSHA AI, and 90-day evidence vault — is completely free. Zero subscriptions or paywalls.
                </Text>
              </View>
            </View>

            <View style={styles.commitmentCard}>
              <View style={[styles.commitmentIcon, { backgroundColor: 'rgba(59, 130, 246, 0.15)' }]}>
                <Lock size={20} color={Colors.infoBlue} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.commitmentTitle}>Zero Data Monetization</Text>
                <Text style={styles.commitmentDesc}>
                  We do NOT track, collect, rent, or sell user location, telemetry, or personal identity
                  to advertisers, data brokers, or commercial entities. All data stays client-side.
                </Text>
              </View>
            </View>

            <View style={styles.commitmentCard}>
              <View style={[styles.commitmentIcon, { backgroundColor: 'rgba(239, 68, 68, 0.15)' }]}>
                <Shield size={20} color={Colors.emergencyRed} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.commitmentTitle}>Zero Ads Guarantee</Text>
                <Text style={styles.commitmentDesc}>
                  Advertisements will NEVER be placed on emergency screens, SOS triggers, or journey trackers.
                  Emergency interfaces are strictly optimized for rapid human safety.
                </Text>
              </View>
            </View>

            <View style={styles.commitmentCard}>
              <View style={[styles.commitmentIcon, { backgroundColor: 'rgba(245, 158, 11, 0.15)' }]}>
                <HeartHandshake size={20} color={Colors.warningAmber} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.commitmentTitle}>No Payment Details Required</Text>
                <Text style={styles.commitmentDesc}>
                  No credit card, debit card, UPI ID, or financial information is ever required to download,
                  register, or access the full capability of RakshaNet.
                </Text>
              </View>
            </View>
          </View>

          {/* Full Citizen Safety Entitlements */}
          <Text style={[styles.sectionHeading, { marginTop: Spacing.lg }]}>CITIZEN SAFETY CAPABILITIES (ALL UNLOCKED)</Text>
          <View style={styles.entitlementsList}>
            {[
              { name: 'One-Tap Loud & Silent SOS', desc: 'Instant siren, strobe flashlight & emergency evidence capture' },
              { name: 'Unlimited Trusted Guardians', desc: 'Add family, friends & mentors with zero quota restrictions' },
              { name: 'Safe Journey Anomaly Tracking', desc: 'Route deviation detection & automated unexpected stop check-ins' },
              { name: 'Smart Ride Verification', desc: 'Driver & vehicle registration logs with arrival confirmation' },
              { name: 'Threat Mode & Safe Havens', desc: 'Locate 24/7 verified police stations, hospitals, and safe shelters' },
              { name: 'Low Battery Safety Mode', desc: 'Auto-saves last GPS location while preserving emergency calling' },
              { name: 'RAKSHA AI Emergency Assistant', desc: 'Action-oriented safety directives for harassment or being followed' },
              { name: '90-Day Encrypted Evidence Vault', desc: 'Timestamped audio/video logs for official Zero FIR proceedings' },
            ].map((item, idx) => (
              <View key={idx} style={styles.entitlementRow}>
                <CheckCircle size={16} color={Colors.safeGreen} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.entitlementName}>{item.name}</Text>
                  <Text style={styles.entitlementDesc}>{item.desc}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          TAB 2: GOVERNMENT & ERSS 112 READINESS
          ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'government' && (
        <View style={styles.tabContent}>
          <Text style={styles.sectionHeading}>STANDARDIZED PUBLIC SAFETY ARCHITECTURE</Text>
          <Text style={styles.tabIntroText}>
            RakshaNet’s architecture is engineered to adhere to Indian public safety standards,
            allowing direct linkage into municipal emergency response centers once authorized.
          </Text>

          <View style={styles.integrationCardsContainer}>
            {GOVERNMENT_INTEGRATIONS.map((integ) => (
              <View key={integ.departmentCode} style={styles.integrationCard}>
                <View style={styles.integrationCardTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.integName}>{integ.serviceName}</Text>
                    <Text style={styles.integDeptCode}>{integ.departmentCode}</Text>
                  </View>
                  <View style={styles.statusBadge}>
                    <Text style={styles.statusBadgeText}>{integ.statusLabel}</Text>
                  </View>
                </View>

                <Text style={styles.integDesc}>{integ.description}</Text>

                <View style={styles.protocolRow}>
                  <Radio size={12} color={Colors.infoBlue} />
                  <Text style={styles.protocolText}>Protocol: {integ.standardProtocol}</Text>
                </View>

                <View style={styles.integDisclaimerBox}>
                  <Info size={12} color={Colors.textMuted} />
                  <Text style={styles.integDisclaimerText}>{integ.disclaimer}</Text>
                </View>

                <TouchableOpacity
                  style={styles.directDialBtn}
                  onPress={() => Linking.openURL(`tel:${integ.emergencyDialNumber}`)}
                  activeOpacity={0.8}
                >
                  <Phone size={14} color={Colors.textLight} />
                  <Text style={styles.directDialBtnText}>
                    Speed Dial {integ.emergencyDialNumber}
                  </Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>

          <View style={styles.partnershipBox}>
            <Building size={20} color={Colors.warningAmber} />
            <View style={{ flex: 1 }}>
              <Text style={styles.partnershipTitle}>Government Partnership Protocol</Text>
              <Text style={styles.partnershipDesc}>
                State Police Departments, Smart City Command Centers, and Disaster Management Authorities
                can integrate via our standardized ERSS/CAD open schema. Formal authorization is required.
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          TAB 3: CAMPUS & INSTITUTIONAL DEPLOYMENT
          ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'campus' && (
        <View style={styles.tabContent}>
          <Text style={styles.sectionHeading}>CAMPUS & HOSTEL SAFETY DEPLOYMENT</Text>
          <Text style={styles.tabIntroText}>
            Universities, women’s hostels, colleges, and IT tech parks can deploy localized
            RakshaNet safety nodes to protect students and employees across their perimeter.
          </Text>

          <View style={styles.campusTemplatesContainer}>
            {CAMPUS_DEPLOYMENT_TEMPLATES.map((campus) => (
              <View key={campus.campusId} style={styles.campusCard}>
                <View style={styles.campusCardHeader}>
                  <School size={18} color={Colors.infoBlue} />
                  <Text style={styles.campusName}>{campus.institutionName}</Text>
                </View>

                <Text style={styles.campusNotes}>{campus.deploymentNotes}</Text>

                <View style={styles.campusSpecsGrid}>
                  <View style={styles.specItem}>
                    <Text style={styles.specLabel}>Geofence Radius</Text>
                    <Text style={styles.specValue}>{campus.geofenceRadiusKm} km coverage</Text>
                  </View>
                  <View style={styles.specItem}>
                    <Text style={styles.specLabel}>Security Desk</Text>
                    <Text style={styles.specValue}>{campus.securityControlRoomPhone}</Text>
                  </View>
                </View>

                {campus.wardenHelpdeskPhone && (
                  <View style={styles.specItemFull}>
                    <Text style={styles.specLabel}>Hostel Warden Helpdesk</Text>
                    <Text style={styles.specValue}>{campus.wardenHelpdeskPhone}</Text>
                  </View>
                )}
              </View>
            ))}
          </View>

          <View style={styles.deploymentStepsBox}>
            <Text style={styles.stepsHeading}>Institutional Deployment In 3 Steps:</Text>
            <Text style={styles.stepItem}>1. Define campus geofence boundary & security desk hotline</Text>
            <Text style={styles.stepItem}>2. Distribute zero-cost RakshaNet to enrolled students & staff</Text>
            <Text style={styles.stepItem}>3. Connect security room phone for immediate perimeter dispatch</Text>
          </View>
        </View>
      )}
    </ScrollView>
  );

  if (visible !== undefined) {
    return (
      <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalWrapper}>{content}</View>
      </Modal>
    );
  }

  return content;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.backgroundDark,
  },
  modalWrapper: {
    flex: 1,
    backgroundColor: Colors.backgroundDark,
  },
  contentContainer: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.lg,
    paddingBottom: 48,
  },
  closeHeaderBtn: {
    alignSelf: 'flex-end',
    padding: 6,
    marginBottom: Spacing.sm,
  },
  heroSection: {
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  badgeCircle: {
    width: 68,
    height: 68,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderWidth: 1.5,
    borderColor: 'rgba(16, 185, 129, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: Colors.textLight,
    letterSpacing: -0.3,
  },
  heroSub: {
    fontSize: 12,
    color: Colors.safeGreen,
    fontWeight: '700',
    textAlign: 'center',
    maxWidth: 320,
    marginTop: 4,
    lineHeight: 18,
  },
  legalNoticeCard: {
    backgroundColor: 'rgba(59, 130, 246, 0.08)',
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: 'rgba(59, 130, 246, 0.35)',
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  legalNoticeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  legalNoticeTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.infoBlue,
  },
  legalNoticeText: {
    fontSize: 11,
    color: Colors.textLight,
    lineHeight: 16,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.md,
    padding: 3,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    borderRadius: Radius.sm,
  },
  tabButtonActive: {
    backgroundColor: Colors.primaryDark,
  },
  tabButtonText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  tabButtonTextActive: {
    color: Colors.textLight,
  },
  tabContent: {
    gap: Spacing.sm,
  },
  sectionHeading: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textSecondary,
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  tabIntroText: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 18,
    marginBottom: Spacing.sm,
  },
  commitmentGrid: {
    gap: 10,
  },
  commitmentCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  commitmentIcon: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  commitmentTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textLight,
    marginBottom: 2,
  },
  commitmentDesc: {
    fontSize: 11,
    color: Colors.textSecondary,
    lineHeight: 16,
  },
  entitlementsList: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    gap: 10,
  },
  entitlementRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  entitlementName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textLight,
  },
  entitlementDesc: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
    lineHeight: 15,
  },
  // Government Tab
  integrationCardsContainer: {
    gap: 10,
  },
  integrationCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    gap: 6,
  },
  integrationCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  integName: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textLight,
  },
  integDeptCode: {
    fontSize: 10,
    color: Colors.infoBlue,
    fontWeight: '700',
    marginTop: 2,
  },
  statusBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.4)',
  },
  statusBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.safeGreen,
  },
  integDesc: {
    fontSize: 11,
    color: Colors.textSecondary,
    lineHeight: 16,
  },
  protocolRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  protocolText: {
    fontSize: 10,
    color: Colors.infoBlue,
    fontWeight: '600',
  },
  integDisclaimerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.backgroundDark,
    borderRadius: Radius.sm,
    padding: 6,
    marginTop: 4,
  },
  integDisclaimerText: {
    fontSize: 10,
    color: Colors.textMuted,
    flex: 1,
    lineHeight: 14,
  },
  directDialBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.primaryDark,
    borderRadius: Radius.sm,
    paddingVertical: 8,
    marginTop: 6,
  },
  directDialBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textLight,
  },
  partnershipBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: 'rgba(245, 158, 11, 0.08)',
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.35)',
    padding: Spacing.md,
    marginTop: Spacing.sm,
  },
  partnershipTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.warningAmber,
    marginBottom: 2,
  },
  partnershipDesc: {
    fontSize: 11,
    color: Colors.textSecondary,
    lineHeight: 16,
  },
  // Campus Tab
  campusTemplatesContainer: {
    gap: 10,
  },
  campusCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    gap: 6,
  },
  campusCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  campusName: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textLight,
  },
  campusNotes: {
    fontSize: 11,
    color: Colors.textSecondary,
    lineHeight: 16,
  },
  campusSpecsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  specItem: {
    flex: 1,
    backgroundColor: Colors.backgroundDark,
    borderRadius: Radius.sm,
    padding: 6,
  },
  specItemFull: {
    backgroundColor: Colors.backgroundDark,
    borderRadius: Radius.sm,
    padding: 6,
    marginTop: 4,
  },
  specLabel: {
    fontSize: 9,
    color: Colors.textMuted,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  specValue: {
    fontSize: 11,
    color: Colors.textLight,
    fontWeight: '600',
    marginTop: 1,
  },
  deploymentStepsBox: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    gap: 6,
    marginTop: Spacing.sm,
  },
  stepsHeading: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textLight,
    marginBottom: 4,
  },
  stepItem: {
    fontSize: 11,
    color: Colors.textSecondary,
    lineHeight: 17,
  },
});
