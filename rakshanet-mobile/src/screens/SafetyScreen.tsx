import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert } from 'react-native';
import {
  Shield,
  ShieldAlert,
  MapPin,
  FileText,
  Car,
  Heart,
  BookOpen,
  MessageCircle,
  Phone,
  Droplet,
  Check,
  ChevronRight,
  ExternalLink,
} from 'lucide-react-native';
import { Colors, Spacing, Radius } from '../theme';
import { useSafety } from '../context/SafetyContext';
import {
  SAFE_LOCATIONS_DATA,
  LEGAL_RIGHTS_DATA,
  FIRST_AID_DATA,
  safetyDataService,
} from '../services/safetyDataService';
import { EmergencyNumbers } from '../config';
import type { Location } from '../types';

type SafetySubTab = 'hub' | 'locations' | 'complaints' | 'legal' | 'firstaid' | 'rides' | 'blood';

interface SafetyScreenProps {
  initialSubTab?: SafetySubTab;
  onOpenAIAssistant: () => void;
  onOpenSafePlacesMap?: () => void;
}

export const SafetyScreen: React.FC<SafetyScreenProps> = ({ initialSubTab = 'hub', onOpenAIAssistant, onOpenSafePlacesMap }) => {
  const [activeSubTab, setActiveSubTab] = useState<SafetySubTab>(initialSubTab);
  const { callEmergencyNumber, currentLocation } = useSafety();

  // Police complaint state
  const [complaintCategory, setComplaintCategory] = useState<'HARASSMENT' | 'STALKING' | 'DOMESTIC_VIOLENCE' | 'OTHER'>('HARASSMENT');
  const [complaintDesc, setComplaintDesc] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [complaintSubmitted, setComplaintSubmitted] = useState(false);

  // Blood donor state
  const [donorRegistered, setDonorRegistered] = useState(false);
  const [selectedBloodGroup, setSelectedBloodGroup] = useState('O+');

  const handleComplaintSubmit = async () => {
    if (!complaintDesc.trim()) {
      Alert.alert('Details Required', 'Please describe the incident for the police report.');
      return;
    }

    const hasCoords = currentLocation && !currentLocation.isUnavailable && (currentLocation.lat !== 0 || currentLocation.lng !== 0);
    const complaintLoc: Location = hasCoords && currentLocation
      ? currentLocation
      : { lat: 0, lng: 0, isUnavailable: true, address: 'Location unavailable at report time' };

    await safetyDataService.submitPoliceComplaint({
      userId: 'citizen_local',
      category: complaintCategory,
      description: complaintDesc,
      location: complaintLoc,
      timestamp: new Date().toISOString(),
      isAnonymous,
      evidenceUris: [],
    });

    setComplaintSubmitted(true);
    setComplaintDesc('');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer} showsVerticalScrollIndicator={false}>
      {/* Top Navigation Pill Bar */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.subTabBar}>
        {[
          { id: 'hub', label: 'Safety Hub' },
          { id: 'locations', label: 'Safe Havens' },
          { id: 'complaints', label: 'File Complaint' },
          { id: 'legal', label: 'Legal Rights' },
          { id: 'firstaid', label: 'First Aid' },
          { id: 'rides', label: 'Emergency Rides' },
          { id: 'blood', label: 'Blood Donors' },
        ].map((tab) => (
          <TouchableOpacity
            key={tab.id}
            style={[styles.subTabPill, activeSubTab === tab.id && styles.subTabPillActive]}
            onPress={() => setActiveSubTab(tab.id as SafetySubTab)}
          >
            <Text style={[styles.subTabText, activeSubTab === tab.id && styles.subTabTextActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* VIEW 1: SAFETY HUB (Overview) */}
      {activeSubTab === 'hub' && (
        <View style={styles.hubContainer}>
          {/* AI Safety Assistant Hero Card */}
          <TouchableOpacity style={styles.aiHeroCard} onPress={onOpenAIAssistant} activeOpacity={0.85}>
            <View style={styles.aiIconBadge}>
              <Shield size={22} color={Colors.textLight} />
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={styles.aiHeroTitle}>RAKSHA AI</Text>
                <View style={{ backgroundColor: 'rgba(239, 68, 68, 0.2)', paddingHorizontal: 6, paddingVertical: 1, borderRadius: 4, borderWidth: 1, borderColor: 'rgba(239, 68, 68, 0.4)' }}>
                  <Text style={{ color: Colors.emergencyRed, fontSize: 9, fontWeight: '800' }}>EMERGENCY</Text>
                </View>
              </View>
              <Text style={styles.aiHeroSub}>
                Action-oriented safety response, instant SOS & live defense guidance
              </Text>
            </View>
            <ChevronRight size={20} color={Colors.textLight} />
          </TouchableOpacity>

          {/* Module Grid */}
          <View style={styles.hubGrid}>
            <TouchableOpacity
              style={styles.moduleCard}
              onPress={() => setActiveSubTab('locations')}
              activeOpacity={0.8}
            >
              <View style={[styles.moduleIconBox, { backgroundColor: 'rgba(16, 185, 129, 0.15)' }]}>
                <MapPin size={22} color={Colors.safeGreen} />
              </View>
              <Text style={styles.moduleTitle}>Safe Havens</Text>
              <Text style={styles.moduleDesc}>Police stations, verified stays & hospitals</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.moduleCard}
              onPress={() => setActiveSubTab('complaints')}
              activeOpacity={0.8}
            >
              <View style={[styles.moduleIconBox, { backgroundColor: 'rgba(59, 130, 246, 0.15)' }]}>
                <ShieldAlert size={22} color={Colors.infoBlue} />
              </View>
              <Text style={styles.moduleTitle}>Police Complaints</Text>
              <Text style={styles.moduleDesc}>Direct incident filing & anonymous reporting</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.moduleCard}
              onPress={() => setActiveSubTab('legal')}
              activeOpacity={0.8}
            >
              <View style={[styles.moduleIconBox, { backgroundColor: 'rgba(245, 158, 11, 0.15)' }]}>
                <BookOpen size={22} color={Colors.warningAmber} />
              </View>
              <Text style={styles.moduleTitle}>Legal Rights</Text>
              <Text style={styles.moduleDesc}>Zero FIR, virtual reporting & legal aid</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.moduleCard}
              onPress={() => setActiveSubTab('firstaid')}
              activeOpacity={0.8}
            >
              <View style={[styles.moduleIconBox, { backgroundColor: 'rgba(239, 68, 68, 0.15)' }]}>
                <Heart size={22} color={Colors.emergencyRed} />
              </View>
              <Text style={styles.moduleTitle}>First Aid Guides</Text>
              <Text style={styles.moduleDesc}>Trauma response, pepper spray rinse</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.moduleCard}
              onPress={() => setActiveSubTab('rides')}
              activeOpacity={0.8}
            >
              <View style={[styles.moduleIconBox, { backgroundColor: 'rgba(139, 92, 246, 0.15)' }]}>
                <Car size={22} color={Colors.purpleAccent} />
              </View>
              <Text style={styles.moduleTitle}>Emergency Rides</Text>
              <Text style={styles.moduleDesc}>Verified Pink Cabs & Safe Transit</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.moduleCard}
              onPress={() => setActiveSubTab('blood')}
              activeOpacity={0.8}
            >
              <View style={[styles.moduleIconBox, { backgroundColor: 'rgba(225, 29, 72, 0.15)' }]}>
                <Droplet size={22} color={Colors.primary} />
              </View>
              <Text style={styles.moduleTitle}>Blood Donors</Text>
              <Text style={styles.moduleDesc}>Emergency blood matching registry</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* VIEW 2: SAFE LOCATIONS */}
      {activeSubTab === 'locations' && (
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>Nearby Verified Safe Havens</Text>
          <Text style={styles.sectionSubtitle}>
            Locations manned 24/7 with emergency assistance and security staff.
          </Text>

          {onOpenSafePlacesMap && (
            <TouchableOpacity
              style={styles.openMapIntelligenceBtn}
              onPress={onOpenSafePlacesMap}
              activeOpacity={0.85}
            >
              <MapPin size={18} color="#3B82F6" />
              <View style={{ flex: 1 }}>
                <Text style={styles.openMapBtnTitle}>Open Live Radar & Safe Places Map</Text>
                <Text style={styles.openMapBtnSub}>10 verified categories • ETAs • Community hazard reporting</Text>
              </View>
              <ExternalLink size={16} color="#3B82F6" />
            </TouchableOpacity>
          )}

          {SAFE_LOCATIONS_DATA.map((loc) => (
            <View key={loc.id} style={styles.locationCard}>
              <View style={styles.locationTopRow}>
                <Text style={styles.locationName}>{loc.name}</Text>
                <Text style={styles.locationDistance}>{loc.distanceKm} km</Text>
              </View>
              <Text style={styles.locationAddress}>{loc.address}</Text>
              <View style={styles.locationFooter}>
                <Text style={styles.open24Badge}>
                  {loc.isOpen24Hours ? '✓ Open 24/7' : 'Standard Operating Hours'}
                </Text>
                <TouchableOpacity
                  style={styles.callLocationBtn}
                  onPress={() => callEmergencyNumber(loc.phone)}
                >
                  <Phone size={13} color={Colors.textLight} />
                  <Text style={styles.callLocationBtnText}>Call Point</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* VIEW 3: POLICE COMPLAINTS */}
      {activeSubTab === 'complaints' && (
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>File Police / Incident Complaint</Text>
          <Text style={styles.sectionSubtitle}>
            Submit reports directly to the nearest Women Helpdesk or Crime Cell.
          </Text>

          {complaintSubmitted ? (
            <View style={styles.submittedCard}>
              <Check size={32} color={Colors.safeGreen} />
              <Text style={styles.submittedTitle}>Zero FIR Incident Report Preserved</Text>
              <Text style={styles.submittedText}>
                Your report has been saved locally with timestamped evidence. Under statutory Zero FIR provisions (Section 154 CrPC / BNSS), you can present this record at any police station without jurisdictional refusal.
              </Text>
              <Text style={[styles.submittedText, { color: '#EF4444', fontWeight: '700', marginTop: 4 }]}>
                Notice: Formal FIR registration requires official police station submission or State Police Citizen Portal filing.
              </Text>
              <TouchableOpacity
                style={styles.fileAnotherBtn}
                onPress={() => setComplaintSubmitted(false)}
              >
                <Text style={styles.fileAnotherBtnText}>Draft Another Report</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.complaintForm}>
              <Text style={styles.formLabel}>Incident Category</Text>
              <View style={styles.categoryGrid}>
                {(['HARASSMENT', 'STALKING', 'DOMESTIC_VIOLENCE', 'OTHER'] as const).map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[
                      styles.categoryPill,
                      complaintCategory === cat && styles.categoryPillActive,
                    ]}
                    onPress={() => setComplaintCategory(cat)}
                  >
                    <Text
                      style={[
                        styles.categoryPillText,
                        complaintCategory === cat && styles.categoryPillTextActive,
                      ]}
                    >
                      {cat.replace('_', ' ')}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.formLabel}>Incident Description & Location</Text>
              <TextInput
                style={styles.complaintTextInput}
                multiline
                numberOfLines={4}
                value={complaintDesc}
                onChangeText={setComplaintDesc}
                placeholder="Describe what occurred, date/time, and physical details..."
                placeholderTextColor={Colors.textMuted}
              />

              <TouchableOpacity
                style={styles.anonToggle}
                onPress={() => setIsAnonymous(!isAnonymous)}
                activeOpacity={0.8}
              >
                <View style={[styles.checkbox, isAnonymous && styles.checkboxActive]}>
                  {isAnonymous && <Check size={12} color={Colors.textLight} />}
                </View>
                <Text style={styles.anonText}>Submit report anonymously (hide personal phone)</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.submitComplaintBtn} onPress={handleComplaintSubmit} activeOpacity={0.85}>
                <ShieldAlert size={18} color={Colors.textLight} />
                <Text style={styles.submitComplaintBtnText}>Submit Complaint Report</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}

      {/* VIEW 4: LEGAL RIGHTS */}
      {activeSubTab === 'legal' && (
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>Women's Legal Rights & Protections</Text>
          <Text style={styles.sectionSubtitle}>
            Statutory rights under Indian Law to protect your safety and dignity.
          </Text>

          {LEGAL_RIGHTS_DATA.map((item) => (
            <View key={item.id} style={styles.legalCard}>
              <Text style={styles.legalCategory}>{item.category}</Text>
              <Text style={styles.legalTitle}>{item.title}</Text>
              <Text style={styles.legalDesc}>{item.description}</Text>
              <Text style={styles.legalStatute}>📜 Reference: {item.statute}</Text>
            </View>
          ))}
        </View>
      )}

      {/* VIEW 5: FIRST AID */}
      {activeSubTab === 'firstaid' && (
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>Emergency First Aid Action</Text>
          <Text style={styles.sectionSubtitle}>
            Immediate medical response procedures during crises.
          </Text>

          {FIRST_AID_DATA.map((fa) => (
            <View key={fa.id} style={styles.faCard}>
              <Text style={styles.faTitle}>{fa.title}</Text>
              {fa.steps.map((step, idx) => (
                <View key={idx} style={styles.faStepRow}>
                  <Text style={styles.stepNumber}>{idx + 1}.</Text>
                  <Text style={styles.stepText}>{step}</Text>
                </View>
              ))}
            </View>
          ))}
        </View>
      )}

      {/* VIEW 6: EMERGENCY RIDES */}
      {activeSubTab === 'rides' && (
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>Emergency Safe Rides Network</Text>
          <Text style={styles.sectionSubtitle}>
            Verified Pink Cabs and safe night transit with GPS police monitoring.
          </Text>

          {[
            { name: 'Pink Cab Emergency Transit', eta: '4 mins away', rating: '4.9 ★', phone: '080-22221091' },
            { name: 'Safe Ride City Escort', eta: '7 mins away', rating: '4.8 ★', phone: '080-22221092' },
          ].map((ride) => (
            <View key={ride.name} style={styles.rideCard}>
              <View style={styles.rideTopRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rideName}>{ride.name}</Text>
                  <Text style={styles.rideSub}>
                    ETA: {ride.eta} • Verified Driver • {ride.rating}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.rideBookBtn}
                  onPress={() => callEmergencyNumber(ride.phone)}
                >
                  <Car size={16} color={Colors.textLight} />
                  <Text style={styles.rideBookBtnText}>Book Now</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* VIEW 7: BLOOD DONORS */}
      {activeSubTab === 'blood' && (
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>Emergency Blood Donor Registry</Text>
          <Text style={styles.sectionSubtitle}>
            Connect with verified volunteer blood donors in your area.
          </Text>

          <View style={styles.bloodDonorCard}>
            <Text style={styles.formLabel}>Select Blood Group Needed</Text>
            <View style={styles.bloodGroupSelector}>
              {['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map((bg) => (
                <TouchableOpacity
                  key={bg}
                  style={[
                    styles.bgPill,
                    selectedBloodGroup === bg && styles.bgPillActive,
                  ]}
                  onPress={() => setSelectedBloodGroup(bg)}
                >
                  <Text style={[styles.bgText, selectedBloodGroup === bg && styles.bgTextActive]}>
                    {bg}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              style={styles.donorSearchBtn}
              onPress={() => Alert.alert('Matching Donors', `Searching for 4 verified ${selectedBloodGroup} donors near Bengaluru.`)}
            >
              <Droplet size={16} color={Colors.textLight} />
              <Text style={styles.donorSearchBtnText}>Find Available {selectedBloodGroup} Donors</Text>
            </TouchableOpacity>
          </View>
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
  subTabBar: {
    marginBottom: Spacing.md,
  },
  subTabPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceCard,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    marginRight: 8,
  },
  subTabPillActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  subTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  subTabTextActive: {
    color: Colors.textLight,
    fontWeight: '700',
  },
  hubContainer: {},
  aiHeroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm + 4,
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1.5,
    borderColor: Colors.purpleAccent,
    marginBottom: Spacing.md,
  },
  aiIconBadge: {
    width: 46,
    height: 46,
    borderRadius: Radius.md,
    backgroundColor: Colors.purpleAccent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiHeroTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textLight,
  },
  aiHeroSub: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  hubGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  moduleCard: {
    width: '48%',
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  moduleIconBox: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  moduleTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textLight,
  },
  moduleDesc: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 4,
    lineHeight: 16,
  },
  sectionContainer: {},
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textLight,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
    marginBottom: Spacing.md,
  },
  openMapIntelligenceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    borderWidth: 1.5,
    borderColor: 'rgba(59, 130, 246, 0.4)',
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  openMapBtnTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#60A5FA',
    marginBottom: 2,
  },
  openMapBtnSub: {
    fontSize: 10,
    color: Colors.textSecondary,
  },
  locationCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  locationTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  locationName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textLight,
    flex: 1,
  },
  locationDistance: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.safeGreen,
  },
  locationAddress: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  locationFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
  },
  open24Badge: {
    fontSize: 10,
    color: Colors.safeGreen,
    fontWeight: '600',
  },
  callLocationBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.infoBlue,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.sm,
  },
  callLocationBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textLight,
  },
  complaintForm: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  formLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginBottom: 8,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: Spacing.md,
  },
  categoryPill: {
    backgroundColor: Colors.surfaceDark,
    borderRadius: Radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  categoryPillActive: {
    backgroundColor: Colors.primaryMuted,
    borderColor: Colors.primary,
  },
  categoryPillText: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  categoryPillTextActive: {
    color: Colors.primary,
    fontWeight: '700',
  },
  complaintTextInput: {
    backgroundColor: Colors.surfaceDark,
    borderRadius: Radius.md,
    padding: Spacing.md,
    color: Colors.textLight,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    textAlignVertical: 'top',
    fontSize: 13,
    marginBottom: Spacing.md,
  },
  anonToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: Spacing.md,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: Colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  anonText: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  submitComplaintBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    paddingVertical: 14,
  },
  submitComplaintBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textLight,
  },
  submittedCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.safeGreen,
  },
  submittedTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.safeGreen,
    marginTop: Spacing.sm,
  },
  submittedText: {
    fontSize: 12,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
  fileAnotherBtn: {
    backgroundColor: Colors.surfaceDark,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Radius.md,
    marginTop: Spacing.md,
  },
  fileAnotherBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textLight,
  },
  legalCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  legalCategory: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.warningAmber,
    textTransform: 'uppercase',
  },
  legalTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textLight,
    marginTop: 2,
  },
  legalDesc: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 18,
    marginTop: 4,
  },
  legalStatute: {
    fontSize: 11,
    color: Colors.infoBlue,
    fontWeight: '600',
    marginTop: 8,
  },
  faCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  faTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.emergencyRed,
    marginBottom: 8,
  },
  faStepRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 6,
  },
  stepNumber: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textLight,
  },
  stepText: {
    fontSize: 12,
    color: Colors.textSecondary,
    flex: 1,
    lineHeight: 18,
  },
  rideCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  rideTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rideName: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textLight,
  },
  rideSub: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  rideBookBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.purpleAccent,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  rideBookBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textLight,
  },
  bloodDonorCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  bloodGroupSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: Spacing.md,
  },
  bgPill: {
    width: 48,
    height: 40,
    backgroundColor: Colors.surfaceDark,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  bgPillActive: {
    backgroundColor: Colors.primaryMuted,
    borderColor: Colors.primary,
  },
  bgText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  bgTextActive: {
    color: Colors.primary,
  },
  donorSearchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    paddingVertical: 12,
  },
  donorSearchBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textLight,
  },
});

