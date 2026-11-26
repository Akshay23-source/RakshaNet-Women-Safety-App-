import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Share,
} from 'react-native';
import Svg, { Circle, Line, Rect, Text as SvgText, G } from 'react-native-svg';
import {
  MapPin,
  Search,
  Navigation,
  Phone,
  Shield,
  Clock,
  Compass,
  Footprints,
  Car,
  AlertTriangle,
  RefreshCw,
  ExternalLink,
  ShieldAlert,
  Filter,
  CheckCircle,
  Building,
  HeartPulse,
} from 'lucide-react-native';
import { Colors, Spacing, Radius } from '../theme';
import { useSafety } from '../context/SafetyContext';
import {
  safePlacesService,
  SAFE_PLACE_CATEGORY_LABELS,
} from '../services/safePlacesService';
import { communityHazardReportingService } from '../services/communityHazardReportingService';
import { ReportHazardModal } from '../components/ReportHazardModal';
import { HazardModerationModal } from '../components/HazardModerationModal';
import type {
  VerifiedSafePlace,
  SafePlaceCategory,
  CommunityHazardReport,
} from '../types';

interface SafePlacesMapScreenProps {
  onBack?: () => void;
}

const ALL_CATEGORIES: { id: SafePlaceCategory; label: string }[] = [
  { id: 'POLICE_STATION', label: 'Police Stations' },
  { id: 'HOSPITAL', label: 'Hospitals' },
  { id: 'EMERGENCY_MEDICAL', label: 'Emergency Medical' },
  { id: 'PHARMACY_VERIFIED', label: 'Verified Pharmacies' },
  { id: 'ONE_STOP_CENTRE', label: 'Govt One Stop Centres' },
  { id: 'WOMEN_SUPPORT_ORG', label: 'Women Support Orgs' },
  { id: 'PUBLIC_TRANSPORT', label: 'Transit Stations' },
  { id: 'SAFE_ESTABLISHMENT', label: 'Safe Establishments' },
  { id: 'LEGAL_AID_CENTRE', label: 'Legal Aid Centres' },
  { id: 'EMERGENCY_SHELTER', label: 'Emergency Shelters' },
];

export const SafePlacesMapScreen: React.FC<SafePlacesMapScreenProps> = ({ onBack }) => {
  const { currentLocation, refreshLocation } = useSafety();

  const [places, setPlaces] = useState<VerifiedSafePlace[]>([]);
  const [activeCategory, setActiveCategory] = useState<SafePlaceCategory | undefined>(undefined);
  const [only24x7, setOnly24x7] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [nearbyHazards, setNearbyHazards] = useState<CommunityHazardReport[]>([]);

  // Modals
  const [showReportModal, setShowReportModal] = useState(false);
  const [showModerationModal, setShowModerationModal] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const results = await safePlacesService.getNearbyPlaces({
        category: activeCategory,
        only24x7,
        searchQuery,
      });
      setPlaces(results);

      // Load active hazards near current location
      const lat = currentLocation?.latitude || currentLocation?.lat || 28.6139;
      const lng = currentLocation?.longitude || currentLocation?.lng || 77.2090;
      const hazards = await communityHazardReportingService.getApprovedHazardsNear(lat, lng, 10.0);
      setNearbyHazards(hazards);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeCategory, only24x7, searchQuery, currentLocation]);

  const handleOpenNavigation = async (place: VerifiedSafePlace) => {
    const opened = await safePlacesService.openNavigation(place);
    if (!opened) {
      Alert.alert('Navigation Error', 'Could not open maps application.');
    }
  };

  const handleCallPlace = async (phone: string) => {
    await safePlacesService.callPlacePhone(phone);
  };

  const handleSharePlace = async (place: VerifiedSafePlace) => {
    try {
      await Share.share({
        message: `🛡️ Verified Safe Place via RakshaNet:\n${place.name} (${place.categoryLabel})\nAddress: ${place.address}\nOpening Hours: ${place.openingHours}\nDirections: ${place.navigationLinks?.googleMaps || ''}`,
      });
    } catch {}
  };

  const hasValidCoords =
    currentLocation &&
    !currentLocation.isUnavailable &&
    (currentLocation.lat !== 0 || currentLocation.lng !== 0);

  return (
    <View style={styles.container}>
      {/* Top Header */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Safe Places & Location Intelligence</Text>
          <Text style={styles.headerSub}>Verified public safe havens, routes & community hazard alerts</Text>
        </View>
        <TouchableOpacity
          style={styles.moderationBadgeBtn}
          onPress={() => setShowModerationModal(true)}
          activeOpacity={0.8}
        >
          <Shield size={14} color="#10B981" />
          <Text style={styles.moderationBadgeText}>Moderation</Text>
        </TouchableOpacity>
      </View>

      {/* GPS Status & Action Row */}
      <View style={styles.gpsRow}>
        <View style={styles.gpsIndicatorBox}>
          <MapPin size={16} color={hasValidCoords ? Colors.primary : '#EF4444'} />
          <Text style={styles.gpsText}>
            {hasValidCoords
              ? `GPS Locked: ±${Math.round(currentLocation?.accuracy || 10)}m`
              : 'GPS Pending: Using Civic Center Anchor'}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.reportHazardBtn}
          onPress={() => setShowReportModal(true)}
          activeOpacity={0.8}
        >
          <AlertTriangle size={14} color="#FFFFFF" />
          <Text style={styles.reportHazardBtnText}>Report Hazard</Text>
        </TouchableOpacity>
      </View>

      {/* Interactive Map Visualizer Canvas (SVG + Coordinate Pins) */}
      <View style={styles.mapCanvasCard}>
        <View style={styles.mapHeaderRow}>
          <Text style={styles.mapCanvasTitle}>Interactive Proximity Map</Text>
          <Text style={styles.mapRadiusText}>Radius: 5.0 km • {places.length} Places Found</Text>
        </View>

        <View style={styles.svgWrapper}>
          <Svg height="150" width="100%" viewBox="0 0 340 150">
            {/* Background grid */}
            <Rect x="0" y="0" width="340" height="150" fill="#111827" rx="8" />
            <Line x1="170" y1="0" x2="170" y2="150" stroke="#1F2937" strokeWidth="1" strokeDasharray="4,4" />
            <Line x1="0" y1="75" x2="340" y2="75" stroke="#1F2937" strokeWidth="1" strokeDasharray="4,4" />

            {/* Radar Circles */}
            <Circle cx="170" cy="75" r="30" stroke="rgba(225,29,72,0.15)" strokeWidth="1" fill="none" />
            <Circle cx="170" cy="75" r="55" stroke="rgba(225,29,72,0.1)" strokeWidth="1" fill="none" />

            {/* User Center Dot */}
            <Circle cx="170" cy="75" r="7" fill={Colors.primary} />
            <Circle cx="170" cy="75" r="14" fill="rgba(225,29,72,0.25)" />
            <SvgText x="170" y="98" fill="#FFFFFF" fontSize="9" fontWeight="bold" textAnchor="middle">
              YOU
            </SvgText>

            {/* Place Pins on Map */}
            {places.slice(0, 6).map((p, idx) => {
              // Projected relative scatter coordinates
              const angles = [0.4, 1.8, 3.2, 4.5, 5.2, 2.5];
              const dists = [28, 48, 52, 38, 45, 58];
              const angle = angles[idx % angles.length];
              const rad = dists[idx % dists.length];
              const px = 170 + Math.cos(angle) * rad;
              const py = 75 + Math.sin(angle) * rad;

              const isPolice = p.category === 'POLICE_STATION';
              const isHosp = p.category === 'HOSPITAL' || p.category === 'EMERGENCY_MEDICAL';
              const color = isPolice ? '#3B82F6' : isHosp ? '#10B981' : '#F59E0B';

              return (
                <G key={p.id}>
                  <Circle cx={px} cy={py} r="5" fill={color} />
                  <SvgText x={px} y={py - 7} fill="#D1D5DB" fontSize="8" fontWeight="600" textAnchor="middle">
                    {p.name.slice(0, 10)}..
                  </SvgText>
                </G>
              );
            })}

            {/* Active Hazard Markers on Map */}
            {nearbyHazards.map((h, hIdx) => (
              <G key={h.id}>
                <Circle cx={110 + hIdx * 90} cy={35 + hIdx * 50} r="6" fill="#DC2626" />
                <SvgText x={110 + hIdx * 90} y={35 + hIdx * 50 + 12} fill="#EF4444" fontSize="8" fontWeight="bold" textAnchor="middle">
                  HAZARD
                </SvgText>
              </G>
            ))}
          </Svg>
        </View>

        {nearbyHazards.length > 0 && (
          <View style={styles.hazardAlertStrip}>
            <AlertTriangle size={14} color="#EF4444" />
            <Text style={styles.hazardAlertStripText}>
              {nearbyHazards.length} Community hazard(s) verified in current 5km radius.
            </Text>
          </View>
        )}
      </View>

      {/* Search Input Bar */}
      <View style={styles.searchBarRow}>
        <Search size={16} color={Colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by name, landmark, assistance (e.g. trauma, FIR, pharmacy)..."
          placeholderTextColor={Colors.textMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Text style={styles.clearSearchText}>Clear</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* 10 Category Filter Chips */}
      <View style={styles.categoryFiltersContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          <TouchableOpacity
            style={[styles.filterChip, activeCategory === undefined && styles.filterChipActive]}
            onPress={() => setActiveCategory(undefined)}
          >
            <Text style={[styles.filterChipText, activeCategory === undefined && styles.filterChipTextActive]}>
              All Categories ({places.length})
            </Text>
          </TouchableOpacity>

          {ALL_CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              style={[styles.filterChip, activeCategory === cat.id && styles.filterChipActive]}
              onPress={() => setActiveCategory(activeCategory === cat.id ? undefined : cat.id)}
            >
              <Text style={[styles.filterChipText, activeCategory === cat.id && styles.filterChipTextActive]}>
                {cat.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* 24x7 Quick Toggle */}
      <View style={styles.subFilterRow}>
        <TouchableOpacity
          style={[styles.subFilterBtn, only24x7 && styles.subFilterBtnActive]}
          onPress={() => setOnly24x7(!only24x7)}
        >
          <Clock size={12} color={only24x7 ? '#FFFFFF' : Colors.textMuted} />
          <Text style={[styles.subFilterText, only24x7 && styles.subFilterTextActive]}>
            Open 24x7 Only
          </Text>
        </TouchableOpacity>
      </View>

      {/* List of Verified Safe Places */}
      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Locating verified public safety facilities...</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.listContainer}>
          {places.length === 0 ? (
            <View style={styles.emptyCard}>
              <AlertTriangle size={24} color="#F59E0B" />
              <Text style={styles.emptyTitle}>No facilities matching current filters</Text>
              <Text style={styles.emptySub}>Try clearing search terms or selecting 'All Categories'.</Text>
            </View>
          ) : (
            places.map((place) => (
              <View key={place.id} style={styles.placeCard}>
                {/* Header */}
                <View style={styles.cardTopRow}>
                  <View style={styles.categoryBadge}>
                    <Text style={styles.categoryBadgeText}>{place.categoryLabel}</Text>
                  </View>
                  {place.is24x7 && (
                    <View style={styles.badge24x7}>
                      <Text style={styles.badge24x7Text}>24x7 OPEN</Text>
                    </View>
                  )}
                  {place.distanceKm !== undefined && (
                    <View style={styles.distanceBox}>
                      <Text style={styles.distanceKmText}>{place.distanceKm} km</Text>
                    </View>
                  )}
                </View>

                {/* Name & Address */}
                <Text style={styles.placeName}>{place.name}</Text>
                <Text style={styles.placeAddress}>{place.address}</Text>

                {/* Walking & Driving ETAs */}
                {place.walkingTimeMinutes !== undefined && place.drivingTimeMinutes !== undefined && (
                  <View style={styles.travelTimeRow}>
                    <View style={styles.etaItem}>
                      <Footprints size={14} color="#10B981" />
                      <Text style={styles.etaText}>~{place.walkingTimeMinutes} min walk</Text>
                    </View>
                    <View style={styles.etaItem}>
                      <Car size={14} color="#3B82F6" />
                      <Text style={styles.etaText}>~{place.drivingTimeMinutes} min drive</Text>
                    </View>
                    <View style={styles.hoursBox}>
                      <Clock size={12} color={Colors.textMuted} />
                      <Text style={styles.hoursText}>{place.openingHours}</Text>
                    </View>
                  </View>
                )}

                {/* Available Assistance Tags */}
                <View style={styles.tagSection}>
                  <Text style={styles.tagSectionLabel}>Verified Assistance Available:</Text>
                  <View style={styles.tagWrap}>
                    {place.availableAssistance.map((assist, aIdx) => (
                      <View key={aIdx} style={styles.assistanceTag}>
                        <CheckCircle size={10} color="#10B981" />
                        <Text style={styles.assistanceTagText}>{assist}</Text>
                      </View>
                    ))}
                  </View>
                </View>

                {/* Accessibility Features */}
                <View style={styles.tagSection}>
                  <Text style={styles.tagSectionLabel}>Accessibility & Security:</Text>
                  <View style={styles.tagWrap}>
                    {place.accessibility.map((acc, acIdx) => (
                      <View key={acIdx} style={styles.accessibilityTag}>
                        <Text style={styles.accessibilityTagText}>{acc}</Text>
                      </View>
                    ))}
                  </View>
                </View>

                {/* Verification Source Box (Transparency Model) */}
                <View style={styles.verificationBox}>
                  <Shield size={12} color="#93C5FD" />
                  <Text style={styles.verificationText}>
                    Source: <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>{place.verificationSource}</Text> • Verified: {new Date(place.lastVerifiedDate).toLocaleDateString()}
                  </Text>
                </View>

                {/* Action Buttons */}
                <View style={styles.cardActionsRow}>
                  <TouchableOpacity
                    style={styles.navigateBtn}
                    onPress={() => handleOpenNavigation(place)}
                  >
                    <Navigation size={15} color="#FFFFFF" />
                    <Text style={styles.navigateBtnText}>Navigate (Google Maps)</Text>
                  </TouchableOpacity>

                  {place.phone && (
                    <TouchableOpacity
                      style={styles.callBtn}
                      onPress={() => handleCallPlace(place.phone!)}
                    >
                      <Phone size={15} color="#FFFFFF" />
                      <Text style={styles.callBtnText}>Call</Text>
                    </TouchableOpacity>
                  )}

                  <TouchableOpacity
                    style={styles.shareIconBtn}
                    onPress={() => handleSharePlace(place)}
                  >
                    <ExternalLink size={15} color={Colors.textLight} />
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}

          {/* Model Transparency Disclaimer Notice */}
          <View style={styles.disclaimerCard}>
            <Text style={styles.disclaimerCardText}>
              ℹ️ {safePlacesService.getSafetyModelNotice()}
            </Text>
          </View>
        </ScrollView>
      )}

      {/* Report Hazard Modal */}
      <ReportHazardModal
        visible={showReportModal}
        onClose={() => setShowReportModal(false)}
        onSubmitted={() => loadData()}
      />

      {/* Moderation Modal */}
      <HazardModerationModal
        visible={showModerationModal}
        onClose={() => setShowModerationModal(false)}
        onModerationChanged={() => loadData()}
      />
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
  headerSub: {
    color: Colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  moderationBadgeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: '#10B981',
  },
  moderationBadgeText: {
    color: '#10B981',
    fontWeight: '800',
    fontSize: 11,
  },
  gpsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder,
  },
  gpsIndicatorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  gpsText: {
    color: Colors.textLight,
    fontSize: 11,
    fontWeight: '600',
  },
  reportHazardBtn: {
    backgroundColor: '#DC2626',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
  },
  reportHazardBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 11,
  },
  mapCanvasCard: {
    backgroundColor: Colors.surfaceDark,
    margin: Spacing.md,
    borderRadius: Radius.lg,
    padding: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  mapHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  mapCanvasTitle: {
    color: Colors.textLight,
    fontSize: 12,
    fontWeight: '800',
  },
  mapRadiusText: {
    color: Colors.textMuted,
    fontSize: 10,
  },
  svgWrapper: {
    borderRadius: Radius.md,
    overflow: 'hidden',
  },
  hazardAlertStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: Radius.sm,
    marginTop: 6,
  },
  hazardAlertStripText: {
    color: '#F87171',
    fontSize: 11,
    fontWeight: '700',
  },
  searchBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.surfaceDark,
    marginHorizontal: Spacing.md,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  searchInput: {
    flex: 1,
    color: Colors.textLight,
    fontSize: 12,
  },
  clearSearchText: {
    color: Colors.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  categoryFiltersContainer: {
    marginHorizontal: Spacing.md,
    marginBottom: 6,
  },
  filterScroll: {
    gap: 6,
  },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  filterChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterChipText: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  filterChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  subFilterRow: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.md,
    marginBottom: 8,
  },
  subFilterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  subFilterBtnActive: {
    backgroundColor: '#059669',
    borderColor: '#10B981',
  },
  subFilterText: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  subFilterTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  loadingBox: {
    paddingVertical: 40,
    alignItems: 'center',
    gap: 8,
  },
  loadingText: {
    color: Colors.textMuted,
    fontSize: 12,
  },
  listContainer: {
    paddingHorizontal: Spacing.md,
    paddingBottom: 40,
    gap: 12,
  },
  emptyCard: {
    backgroundColor: Colors.surfaceDark,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  emptyTitle: {
    color: Colors.textLight,
    fontWeight: '700',
    fontSize: 14,
  },
  emptySub: {
    color: Colors.textMuted,
    fontSize: 12,
    textAlign: 'center',
  },
  placeCard: {
    backgroundColor: Colors.surfaceDark,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    gap: 8,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  categoryBadge: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.sm,
  },
  categoryBadgeText: {
    color: Colors.textLight,
    fontSize: 10,
    fontWeight: '700',
  },
  badge24x7: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: '#10B981',
  },
  badge24x7Text: {
    color: '#10B981',
    fontWeight: '800',
    fontSize: 9,
  },
  distanceBox: {
    marginLeft: 'auto',
  },
  distanceKmText: {
    color: Colors.primary,
    fontWeight: '900',
    fontSize: 14,
  },
  placeName: {
    color: Colors.textLight,
    fontSize: 15,
    fontWeight: '800',
  },
  placeAddress: {
    color: Colors.textMuted,
    fontSize: 12,
    lineHeight: 16,
  },
  travelTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexWrap: 'wrap',
    paddingVertical: 4,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  etaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  etaText: {
    color: Colors.textLight,
    fontSize: 11,
    fontWeight: '600',
  },
  hoursBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginLeft: 'auto',
  },
  hoursText: {
    color: Colors.textMuted,
    fontSize: 11,
  },
  tagSection: {
    gap: 4,
  },
  tagSectionLabel: {
    color: Colors.textMuted,
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  tagWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  assistanceTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.2)',
  },
  assistanceTagText: {
    color: '#6EE7B7',
    fontSize: 10,
    fontWeight: '600',
  },
  accessibilityTag: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: Radius.sm,
  },
  accessibilityTagText: {
    color: Colors.textMuted,
    fontSize: 10,
  },
  verificationBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(59, 130, 246, 0.08)',
    padding: 6,
    borderRadius: Radius.sm,
  },
  verificationText: {
    color: '#93C5FD',
    fontSize: 10,
  },
  cardActionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  navigateBtn: {
    flex: 1,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: Radius.md,
  },
  navigateBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 12,
  },
  callBtn: {
    backgroundColor: '#059669',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radius.md,
  },
  callBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 12,
  },
  shareIconBtn: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: Radius.md,
  },
  disclaimerCard: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: Radius.md,
    padding: Spacing.sm,
    marginTop: 10,
  },
  disclaimerCardText: {
    color: Colors.textMuted,
    fontSize: 10,
    lineHeight: 14,
  },
});
