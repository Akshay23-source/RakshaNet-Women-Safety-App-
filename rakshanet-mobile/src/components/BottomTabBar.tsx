import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Home, Navigation, AlertTriangle, ShieldCheck, User, ShieldAlert } from 'lucide-react-native';
import { Colors, Radius, Spacing } from '../theme';

export type TabName = 'home' | 'journey' | 'sos' | 'safety' | 'profile' | 'ride' | 'checkin' | 'fakecall' | 'battery';

interface BottomTabBarProps {
  currentTab: TabName;
  onSelectTab: (tab: TabName) => void;
  isSOSActive?: boolean;
  isRideActive?: boolean;
  isJourneyActive?: boolean;
  pendingCheckInCount?: number;
  /** Whether Threat Mode is currently active */
  isThreatModeActive?: boolean;
  /** Called when user taps the Threat Mode indicator pill */
  onThreatModePress?: () => void;
}

export const BottomTabBar: React.FC<BottomTabBarProps> = ({
  currentTab,
  onSelectTab,
  isSOSActive,
  isRideActive,
  isJourneyActive,
  pendingCheckInCount = 0,
  isThreatModeActive = false,
  onThreatModePress,
}) => {
  return (
    <View>
      {/* Threat Mode active banner — shown above the tab bar */}
      {isThreatModeActive && (
        <TouchableOpacity
          style={styles.threatModeBanner}
          onPress={onThreatModePress}
          activeOpacity={0.85}
        >
          <ShieldAlert size={14} color={Colors.warningAmber} />
          <Text style={styles.threatModeBannerText}>
            ⚠️ THREAT MODE ACTIVE — Tap to open
          </Text>
        </TouchableOpacity>
      )}

      {/* 5-Tab Navigation Bar: Home | Journey | SOS (Hero) | Safety | Profile */}
      <View style={styles.container}>
        {/* 1. Home Tab */}
        <TouchableOpacity
          style={styles.tabItem}
          onPress={() => onSelectTab('home')}
          activeOpacity={0.7}
          accessible={true}
          accessibilityRole="tab"
          accessibilityState={{ selected: currentTab === 'home' }}
          accessibilityLabel="Home screen"
        >
          <Home size={22} color={currentTab === 'home' ? Colors.primary : Colors.textMuted} />
          <Text style={[styles.tabLabel, currentTab === 'home' && styles.tabLabelActive]}>Home</Text>
        </TouchableOpacity>

        {/* 2. Journey Tab */}
        <TouchableOpacity
          style={styles.tabItem}
          onPress={() => onSelectTab('journey')}
          activeOpacity={0.7}
          accessible={true}
          accessibilityRole="tab"
          accessibilityState={{ selected: currentTab === 'journey' }}
          accessibilityLabel="Journey tracking"
        >
          <View>
            <Navigation
              size={22}
              color={
                currentTab === 'journey'
                  ? Colors.infoBlue
                  : isJourneyActive
                  ? Colors.infoBlue
                  : Colors.textMuted
              }
            />
            {isJourneyActive && currentTab !== 'journey' && (
              <View style={styles.activeDot} />
            )}
          </View>
          <Text
            style={[
              styles.tabLabel,
              (currentTab === 'journey' || isJourneyActive) && styles.tabLabelJourney,
            ]}
          >
            Journey
          </Text>
        </TouchableOpacity>

        {/* 3. Center SOS Hero Button (Accessible from every tab) */}
        <View style={styles.sosCenterWrapper}>
          <TouchableOpacity
            style={[styles.sosCenterBtn, isSOSActive && styles.sosCenterBtnActive]}
            onPress={() => onSelectTab('sos')}
            activeOpacity={0.85}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Emergency SOS Center"
          >
            <AlertTriangle size={26} color={Colors.textLight} />
            <Text style={styles.sosCenterText}>SOS</Text>
          </TouchableOpacity>
        </View>

        {/* 4. Safety Hub Tab */}
        <TouchableOpacity
          style={styles.tabItem}
          onPress={() => onSelectTab('safety')}
          activeOpacity={0.7}
          accessible={true}
          accessibilityRole="tab"
          accessibilityState={{ selected: currentTab === 'safety' }}
          accessibilityLabel="Safety services and safe places"
        >
          <ShieldCheck
            size={22}
            color={currentTab === 'safety' ? Colors.safeGreen : Colors.textMuted}
          />
          <Text
            style={[
              styles.tabLabel,
              currentTab === 'safety' && styles.tabLabelRide,
            ]}
          >
            Safety
          </Text>
        </TouchableOpacity>

        {/* 5. Profile Tab */}
        <TouchableOpacity
          style={styles.tabItem}
          onPress={() => onSelectTab('profile')}
          activeOpacity={0.7}
          accessible={true}
          accessibilityRole="tab"
          accessibilityState={{ selected: currentTab === 'profile' }}
          accessibilityLabel="Profile, trusted contacts, and emergency medical card"
        >
          <User
            size={22}
            color={currentTab === 'profile' ? Colors.tealAccent : Colors.textMuted}
          />
          <Text style={[styles.tabLabel, currentTab === 'profile' && styles.tabLabelCheckIn]}>
            Profile
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: Colors.surfaceDark,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    paddingVertical: Platform.OS === 'ios' ? 14 : 10,
    paddingHorizontal: Spacing.xs,
    position: 'relative',
  },
  threatModeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderTopWidth: 1.5,
    borderTopColor: 'rgba(245, 158, 11, 0.4)',
    paddingVertical: 7,
    paddingHorizontal: Spacing.md,
  },
  threatModeBannerText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.warningAmber,
    letterSpacing: 0.3,
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    paddingVertical: 4,
  },
  tabLabel: {
    fontSize: 10,
    color: Colors.textMuted,
    fontWeight: '500',
    marginTop: 4,
  },
  tabLabelActive: {
    color: Colors.primary,
    fontWeight: '700',
  },
  tabLabelJourney: {
    color: Colors.infoBlue,
    fontWeight: '700',
  },
  tabLabelRide: {
    color: Colors.safeGreen,
    fontWeight: '700',
  },
  tabLabelCheckIn: {
    color: Colors.tealAccent,
    fontWeight: '700',
  },
  activeDot: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.infoBlue,
    borderWidth: 1.5,
    borderColor: Colors.surfaceDark,
  },
  badgeCircle: {
    position: 'absolute',
    top: -4,
    right: -6,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.tealAccent,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: Colors.surfaceDark,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '900',
    color: Colors.textDark,
  },
  sosCenterWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -26,
    zIndex: 10,
    width: 68,
  },
  sosCenterBtn: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3.5,
    borderColor: Colors.surfaceDark,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 8,
  },
  sosCenterBtnActive: {
    backgroundColor: Colors.emergencyRed,
    borderColor: '#FFFFFF',
    shadowColor: Colors.emergencyRed,
  },
  sosCenterText: {
    fontSize: 10,
    fontWeight: '900',
    color: Colors.textLight,
    marginTop: 1,
  },
});
