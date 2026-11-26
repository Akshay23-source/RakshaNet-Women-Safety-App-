/**
 * GovernmentPresentationScreen.tsx
 *
 * RAKSHANET GOVERNMENT & INSTITUTIONAL PRESENTATION MODE
 *
 * Designed for senior stakeholders, state home departments, and university chancellors:
 * - Professional product demonstration mode with synthetic sample data clearly marked as demonstration data.
 * - Tabbed navigation through:
 *   1. Architecture & Security: Offline mesh, zero-trust RBAC, DPDP 2023 compliance.
 *   2. Campus & Institutional Dashboard: DU North Campus synthetic pilot metrics, ICC contacts, safety zones.
 *   3. Authorized Responder CAD: Triage queues, unit dispatching, audit trails (MoU gated).
 *   4. Government Integration Adapters: ERSS-112, Police, 181 Sakhi, 108 ambulance contracts.
 *   5. Privacy-Preserving Public Impact: Aggregated k-anonymity (k >= 10) regional insights.
 *
 * RIGID PROHIBITION:
 * - Never displays official government seals, state emblems, or false endorsements.
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  Alert,
} from 'react-native';
import {
  Building2,
  Shield,
  Layers,
  Radio,
  BarChart3,
  CheckCircle2,
  AlertTriangle,
  X,
  FileText,
  PhoneCall,
  ExternalLink,
} from 'lucide-react-native';
import { useAccessibility } from '../context/AccessibilityContext';
import { institutionalSafetyService } from '../services/institutionalSafetyService';
import { authorizedResponderService } from '../services/authorizedResponderService';
import { governmentIntegrationAdapterRegistry } from '../services/governmentIntegrationAdapters';
import { publicImpactAggregatorService } from '../services/publicImpactAggregatorService';

interface GovernmentPresentationScreenProps {
  onClose: () => void;
}

export const GovernmentPresentationScreen: React.FC<GovernmentPresentationScreenProps> = ({
  onClose,
}) => {
  const { theme, scaleFontSize } = useAccessibility();

  const [activeTab, setActiveTab] = useState<'OVERVIEW' | 'INSTITUTION' | 'RESPONDER' | 'ADAPTERS' | 'IMPACT'>('OVERVIEW');

  // Load sample services
  const campusProfile = institutionalSafetyService.getInstitutionalProfile();
  const campusStats = campusProfile ? institutionalSafetyService.getAggregatedCampusStats(campusProfile.institutionId) : null;
  const responderIncidents = authorizedResponderService.getIncidentQueue();
  const adapters = governmentIntegrationAdapterRegistry.getAllAdapters();
  const impactReport = publicImpactAggregatorService.generatePublicImpactReport();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Top Bar with Clear Demonstration Watermark */}
      <View style={[styles.header, { borderBottomColor: theme.cardBorder }]}>
        <View style={styles.headerLeft}>
          <View style={styles.demoBadge}>
            <Text style={styles.demoBadgeText}>SYNTHETIC DEMONSTRATION MODE</Text>
          </View>
          <Text style={[styles.headerTitle, { color: theme.textPrimary, fontSize: scaleFontSize(16) }]}>
            Government & Institutional Integration Portal
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.closeButton, { minHeight: theme.buttonMinHeight }]}
          onPress={onClose}
          accessible={true}
          accessibilityLabel="Close government presentation portal"
        >
          <X size={22} color={theme.textPrimary} />
        </TouchableOpacity>
      </View>

      {/* Navigation Sub-Tabs */}
      <View style={[styles.tabsRow, { borderBottomColor: theme.cardBorder }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsScroll}>
          {[
            { id: 'OVERVIEW', label: 'Architecture & Pilot' },
            { id: 'INSTITUTION', label: 'Institutional Dashboard' },
            { id: 'RESPONDER', label: 'Responder Queue (CAD)' },
            { id: 'ADAPTERS', label: 'Govt Adapters (112/181)' },
            { id: 'IMPACT', label: 'Public Impact & Stats' },
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[
                  styles.tabButton,
                  {
                    borderBottomColor: isActive ? theme.primaryRed : 'transparent',
                    borderBottomWidth: isActive ? 2 : 0,
                  },
                ]}
                onPress={() => setActiveTab(tab.id as any)}
                accessible={true}
                accessibilityRole="tab"
                accessibilityState={{ selected: isActive }}
              >
                <Text
                  style={[
                    styles.tabButtonText,
                    {
                      color: isActive ? theme.primaryRed : theme.textSecondary,
                      fontWeight: isActive ? '700' : '500',
                      fontSize: scaleFontSize(13),
                    },
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* DISCLAIMER CALLOUT */}
        <View style={[styles.statutoryBanner, { backgroundColor: 'rgba(245, 158, 11, 0.1)', borderColor: theme.accentYellow }]}>
          <AlertTriangle size={18} color={theme.accentYellow} />
          <Text style={[styles.bannerText, { color: theme.textPrimary, fontSize: scaleFontSize(11) }]}>
            NOTICE: This dashboard represents integration readiness architecture. RakshaNet operates as an independent public service platform and does not display official state seals, emblems, or claim unauthorized government endorsement. Direct API connectivity requires formal bilateral MoUs.
          </Text>
        </View>

        {/* ── TAB 1: ARCHITECTURE OVERVIEW & PILOT READINESS ── */}
        {activeTab === 'OVERVIEW' && (
          <View style={styles.tabSection}>
            <View style={[styles.card, { backgroundColor: theme.cardBackground, borderColor: theme.cardBorder }]}>
              <View style={styles.cardHeaderRow}>
                <Layers size={20} color={theme.accentBlue} />
                <Text style={[styles.cardTitle, { color: theme.textPrimary, fontSize: scaleFontSize(15) }]}>
                  Platform Architectural Readiness
                </Text>
              </View>

              <Text style={[styles.bodyText, { color: theme.textSecondary, fontSize: scaleFontSize(13) }]}>
                RakshaNet provides a scalable, zero-license public-service architecture ready for state-level or university-wide deployment:
              </Text>

              <View style={styles.specGrid}>
                <View style={styles.specItem}>
                  <CheckCircle2 size={16} color={theme.accentGreen} />
                  <Text style={[styles.specText, { color: theme.textPrimary }]}>Offline Telephony Emergency Resilience (100% functional without data)</Text>
                </View>
                <View style={styles.specItem}>
                  <CheckCircle2 size={16} color={theme.accentGreen} />
                  <Text style={[styles.specText, { color: theme.textPrimary }]}>Statutory DPDP Act, 2023 & CERT-In Compliant Audit Trail</Text>
                </View>
                <View style={styles.specItem}>
                  <CheckCircle2 size={16} color={theme.accentGreen} />
                  <Text style={[styles.specText, { color: theme.textPrimary }]}>13 Official Indian Languages with Human-Reviewed Safety Terminology</Text>
                </View>
                <View style={styles.specItem}>
                  <CheckCircle2 size={16} color={theme.accentGreen} />
                  <Text style={[styles.specText, { color: theme.textPrimary }]}>Zero Third-Party Advertising, Commercial Monetization, or User Tracking</Text>
                </View>
              </View>
            </View>

            <View style={[styles.card, { backgroundColor: theme.cardBackground, borderColor: theme.cardBorder }]}>
              <Text style={[styles.cardTitle, { color: theme.textPrimary, fontSize: scaleFontSize(14), marginBottom: 8 }]}>
                Turnkey Pilot Deployment Models
              </Text>
              <Text style={[styles.bodyText, { color: theme.textSecondary, fontSize: scaleFontSize(12), lineHeight: 18 }]}>
                1. <Text style={{ fontWeight: 'bold', color: theme.textPrimary }}>University Campus Safety Pilot (60 Days)</Text>: Integrate campus wardens, security posts, and ICC helpline with geo-fenced campus zones.{'\n'}
                2. <Text style={{ fontWeight: 'bold', color: theme.textPrimary }}>Municipal Transit Safety Pilot (90 Days)</Text>: Partner with city bus/metro transit authorities for route deviation and safe-place discovery.{'\n'}
                3. <Text style={{ fontWeight: 'bold', color: theme.textPrimary }}>State Police Control Room Sandbox (MoU Gated)</Text>: Pilot bilateral webhook dispatching to ERSS-112 CAD systems.
              </Text>
            </View>
          </View>
        )}

        {/* ── TAB 2: INSTITUTIONAL DASHBOARD (COLLEGES, HOSTELS, WORKPLACES) ── */}
        {activeTab === 'INSTITUTION' && campusProfile && (
          <View style={styles.tabSection}>
            <View style={[styles.card, { backgroundColor: theme.cardBackground, borderColor: theme.cardBorder }]}>
              <View style={styles.cardHeaderRow}>
                <Building2 size={20} color={theme.accentPurple} />
                <View>
                  <Text style={[styles.cardTitle, { color: theme.textPrimary, fontSize: scaleFontSize(15) }]}>
                    {campusProfile.legalEntityName}
                  </Text>
                  <Text style={[styles.subText, { color: theme.accentGreen, fontSize: scaleFontSize(11) }]}>
                    Status: {campusProfile.verificationStatus} • AISHE ID: {campusProfile.registrationNumber}
                  </Text>
                </View>
              </View>

              {campusStats && (
                <View style={styles.statsGrid}>
                  <View style={styles.statBox}>
                    <Text style={[styles.statNumber, { color: theme.textPrimary }]}>{campusStats.totalDesignatedSafetyZones}</Text>
                    <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Safety Zones</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={[styles.statNumber, { color: theme.accentGreen }]}>{campusStats.monthlyCurfewCheckInsLogged}</Text>
                    <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Monthly Check-ins</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={[styles.statNumber, { color: theme.accentBlue }]}>{campusStats.safeArrivalConfirmationRatePercent}%</Text>
                    <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Arrival Success</Text>
                  </View>
                </View>
              )}
            </View>

            <View style={[styles.card, { backgroundColor: theme.cardBackground, borderColor: theme.cardBorder }]}>
              <Text style={[styles.cardTitle, { color: theme.textPrimary, fontSize: scaleFontSize(14), marginBottom: 8 }]}>
                Designated Campus Safety Zones & Geo-fences
              </Text>
              {campusProfile.safetyZones.map((z) => (
                <View key={z.zoneId} style={[styles.zoneRow, { borderBottomColor: theme.cardBorder }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.zoneName, { color: theme.textPrimary }]}>{z.name}</Text>
                    <Text style={[styles.zoneMeta, { color: theme.textMuted }]}>
                      Radius: {z.radiusMeters}m • CCTV: {z.cctvSurveillance ? 'Yes' : 'No'} • Emergency Post: {z.emergencyPostAvailable ? 'Active' : 'None'}
                    </Text>
                  </View>
                  <View style={styles.zoneTag}>
                    <Text style={styles.zoneTagText}>{z.lightingStatus}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* ── TAB 3: AUTHORIZED RESPONDER QUEUE (MoU GATED) ── */}
        {activeTab === 'RESPONDER' && (
          <View style={styles.tabSection}>
            <View style={[styles.card, { backgroundColor: theme.cardBackground, borderColor: theme.primaryRed }]}>
              <View style={styles.cardHeaderRow}>
                <Radio size={20} color={theme.primaryRed} />
                <View>
                  <Text style={[styles.cardTitle, { color: theme.textPrimary, fontSize: scaleFontSize(15) }]}>
                    Authorized Responder Incident Triage Queue
                  </Text>
                  <Text style={[styles.subText, { color: theme.textSecondary, fontSize: scaleFontSize(11) }]}>
                    Active Dispatch Role: FIELD_DISPATCHER (Bilateral Agreement Mode)
                  </Text>
                </View>
              </View>
            </View>

            {responderIncidents.map((inc) => (
              <View key={inc.incidentId} style={[styles.card, { backgroundColor: theme.cardBackground, borderColor: theme.cardBorder }]}>
                <View style={styles.incidentTop}>
                  <View>
                    <Text style={[styles.incidentId, { color: theme.textPrimary }]}>{inc.incidentId}</Text>
                    <Text style={[styles.incidentCategory, { color: theme.accentYellow }]}>{inc.category} • {inc.urgency}</Text>
                  </View>
                  <View style={[styles.statusBadge, inc.triageStatus === 'DISPATCHED_TO_FIELD' ? styles.statusDispatched : styles.statusNew]}>
                    <Text style={styles.statusBadgeText}>{inc.triageStatus.replace(/_/g, ' ')}</Text>
                  </View>
                </View>

                <Text style={[styles.incidentLoc, { color: theme.textSecondary }]}>
                  📍 {inc.roughLocation.neighborhood}, {inc.roughLocation.district} ({inc.roughLocation.landmark})
                </Text>

                {inc.assignedResponderName && (
                  <Text style={[styles.assignedText, { color: theme.accentGreen }]}>
                    Assigned Unit: {inc.assignedUnitId} ({inc.assignedResponderName})
                  </Text>
                )}

                <View style={styles.auditMiniBox}>
                  <Text style={[styles.auditMiniTitle, { color: theme.textMuted }]}>Audit History:</Text>
                  {inc.auditTrail.map((a, i) => (
                    <Text key={i} style={[styles.auditMiniText, { color: theme.textSecondary }]}>
                      • [{new Date(a.timestamp).toLocaleTimeString()}] {a.action}: {a.notes}
                    </Text>
                  ))}
                </View>
              </View>
            ))}
          </View>
        )}

        {/* ── TAB 4: GOVERNMENT INTEGRATION ADAPTERS ── */}
        {activeTab === 'ADAPTERS' && (
          <View style={styles.tabSection}>
            <View style={[styles.card, { backgroundColor: theme.cardBackground, borderColor: theme.cardBorder }]}>
              <Text style={[styles.cardTitle, { color: theme.textPrimary, fontSize: scaleFontSize(15), marginBottom: 4 }]}>
                Modular Public Safety Adapters (Integration Contracts)
              </Text>
              <Text style={[styles.bodyText, { color: theme.textSecondary, fontSize: scaleFontSize(12), marginBottom: 12 }]}>
                Statutory API contracts prepared for bilateral deployment with designated ministries. Zero fake mock dispatch confirmations.
              </Text>

              {adapters.map((ad) => (
                <View key={ad.adapterType} style={[styles.adapterRow, { borderBottomColor: theme.cardBorder }]}>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={[styles.adapterName, { color: theme.textPrimary }]}>{ad.officialServiceName}</Text>
                    <Text style={[styles.adapterDept, { color: theme.textMuted }]}>{ad.controllingMinistryOrDept}</Text>
                    <Text style={[styles.adapterPhone, { color: theme.accentBlue }]}>Official Helpline: {ad.statutoryHelpline}</Text>
                  </View>
                  <View style={[styles.adapterStatusBadge, ad.authorizationStatus === 'PRODUCTION_AUTHORIZED' ? styles.statusDispatched : styles.statusPending]}>
                    <Text style={styles.adapterStatusText}>{ad.authorizationStatus.replace(/_/g, ' ')}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* ── TAB 5: PUBLIC IMPACT & PRIVACY-PRESERVING REPORTING ── */}
        {activeTab === 'IMPACT' && (
          <View style={styles.tabSection}>
            <View style={[styles.card, { backgroundColor: theme.cardBackground, borderColor: theme.cardBorder }]}>
              <View style={styles.cardHeaderRow}>
                <BarChart3 size={20} color={theme.accentGreen} />
                <View>
                  <Text style={[styles.cardTitle, { color: theme.textPrimary, fontSize: scaleFontSize(15) }]}>
                    Public Safety Impact & Metrics ({impactReport.reportingPeriod})
                  </Text>
                  <Text style={[styles.subText, { color: theme.accentGreen, fontSize: scaleFontSize(11) }]}>
                    {impactReport.privacyGuarantee} (No individual citizen re-identification)
                  </Text>
                </View>
              </View>

              <View style={styles.statsGrid}>
                <View style={styles.statBox}>
                  <Text style={[styles.statNumber, { color: theme.textPrimary }]}>{impactReport.metrics.totalRegisteredCitizensAggregated}</Text>
                  <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Protected Citizens</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={[styles.statNumber, { color: theme.accentGreen }]}>{impactReport.metrics.civicHazardsResolvedByMunicipalities}</Text>
                  <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Hazards Resolved</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={[styles.statNumber, { color: theme.accentBlue }]}>{impactReport.metrics.averageSOSDispatchLatencySeconds}s</Text>
                  <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Avg SOS Latency</Text>
                </View>
              </View>
            </View>

            <View style={[styles.card, { backgroundColor: theme.cardBackground, borderColor: theme.cardBorder }]}>
              <Text style={[styles.cardTitle, { color: theme.textPrimary, fontSize: scaleFontSize(14), marginBottom: 8 }]}>
                Regional Incident Volumes (Rounded to Tens for Anonymity)
              </Text>
              {impactReport.regionalSummaries.map((reg, idx) => (
                <View key={idx} style={[styles.zoneRow, { borderBottomColor: theme.cardBorder }]}>
                  <View>
                    <Text style={[styles.zoneName, { color: theme.textPrimary }]}>{reg.district}, {reg.state}</Text>
                    <Text style={[styles.zoneMeta, { color: theme.textMuted }]}>Predominant Category: {reg.predominantCategory}</Text>
                  </View>
                  <Text style={[styles.statNumber, { color: theme.primaryRed, fontSize: 16 }]}>
                    ~{reg.totalIncidentsRoundedToTens}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}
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
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flex: 1,
  },
  demoBadge: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
    marginBottom: 4,
  },
  demoBadgeText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 9,
    letterSpacing: 0.5,
  },
  headerTitle: {
    fontWeight: '800',
  },
  closeButton: {
    padding: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabsRow: {
    borderBottomWidth: 1,
  },
  tabsScroll: {
    paddingHorizontal: 16,
    gap: 16,
  },
  tabButton: {
    paddingVertical: 12,
  },
  tabButtonText: {},
  scrollContent: {
    padding: 16,
    gap: 14,
  },
  statutoryBanner: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
  },
  bannerText: {
    flex: 1,
    lineHeight: 16,
  },
  tabSection: {
    gap: 14,
  },
  card: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  cardTitle: {
    fontWeight: '700',
  },
  subText: {
    marginTop: 1,
  },
  bodyText: {
    lineHeight: 18,
  },
  specGrid: {
    marginTop: 12,
    gap: 8,
  },
  specItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  specText: {
    fontSize: 12,
    flex: 1,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  statBox: {
    alignItems: 'center',
    flex: 1,
  },
  statNumber: {
    fontSize: 20,
    fontWeight: '900',
  },
  statLabel: {
    fontSize: 10,
    marginTop: 2,
  },
  zoneRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  zoneName: {
    fontWeight: '700',
    fontSize: 13,
  },
  zoneMeta: {
    fontSize: 11,
    marginTop: 2,
  },
  zoneTag: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4,
  },
  zoneTagText: {
    color: '#E2E8F0',
    fontSize: 10,
  },
  incidentTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  incidentId: {
    fontWeight: '800',
    fontSize: 14,
  },
  incidentCategory: {
    fontSize: 11,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusDispatched: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
  },
  statusNew: {
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
  },
  statusBadgeText: {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  incidentLoc: {
    fontSize: 12,
    marginTop: 8,
  },
  assignedText: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 4,
  },
  auditMiniBox: {
    marginTop: 10,
    padding: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderRadius: 6,
    gap: 3,
  },
  auditMiniTitle: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  auditMiniText: {
    fontSize: 10,
  },
  adapterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  adapterName: {
    fontWeight: '700',
    fontSize: 13,
  },
  adapterDept: {
    fontSize: 11,
    marginTop: 1,
  },
  adapterPhone: {
    fontSize: 11,
    marginTop: 2,
  },
  adapterStatusBadge: {
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 4,
  },
  statusPending: {
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
  },
  adapterStatusText: {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
});
