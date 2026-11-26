import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Modal, AppState, AppStateStatus } from 'react-native';
import * as Linking from 'expo-linking';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from './src/theme';
import { SafetyProvider, useSafety } from './src/context/SafetyContext';
import { HeaderBar } from './src/components/HeaderBar';
import { BottomTabBar, TabName } from './src/components/BottomTabBar';
import { HomeScreen } from './src/screens/HomeScreen';
import { JourneyScreen } from './src/screens/JourneyScreen';
import { SOSScreen } from './src/screens/SOSScreen';
import { SafetyScreen } from './src/screens/SafetyScreen';
import { SmartRideScreen } from './src/screens/SmartRideScreen';
import { CheckInScreen } from './src/screens/CheckInScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { ThreatModeScreen } from './src/screens/ThreatModeScreen';
import { FakeCallScreen } from './src/screens/FakeCallScreen';
import { IncomingCallScreen } from './src/screens/IncomingCallScreen';
import { BatterySafetyScreen } from './src/screens/BatterySafetyScreen';
import { EvidenceModal } from './src/components/EvidenceModal';
import { AIAssistantModal } from './src/components/AIAssistantModal';
import { BatteryWarningOverlay } from './src/components/BatteryWarningOverlay';
import { PublicServiceScreen } from './src/screens/PublicServiceScreen';
import { DailyLifeProtectionScreen } from './src/screens/DailyLifeProtectionScreen';
import { SafePlacesMapScreen } from './src/screens/SafePlacesMapScreen';
import { AccessibilityProvider, useAccessibility } from './src/context/AccessibilityContext';
import { LanguageSelectorModal } from './src/components/LanguageSelectorModal';
import { AccessibilitySettingsModal } from './src/components/AccessibilitySettingsModal';
import { OfflineEmergencyScreen } from './src/screens/OfflineEmergencyScreen';
import { PrivacySettingsModal } from './src/components/PrivacySettingsModal';
import { GovernmentPresentationScreen } from './src/screens/GovernmentPresentationScreen';

function MainAppNavigator() {
  const [currentTab, setCurrentTab] = useState<TabName>('home');
  const [safetyInitialSubTab, setSafetyInitialSubTab] = useState<any>('hub');
  const [showEvidenceModal, setShowEvidenceModal] = useState(false);
  const [showAIAssistantModal, setShowAIAssistantModal] = useState(false);
  const [showThreatMode, setShowThreatMode] = useState(false);
  const [showPublicServiceHub, setShowPublicServiceHub] = useState(false);
  const [showDailyLifeProtection, setShowDailyLifeProtection] = useState(false);
  const [showSafePlacesMap, setShowSafePlacesMap] = useState(false);
  const [showLanguageModal, setShowLanguageModal] = useState(false);
  const [showAccessibilityModal, setShowAccessibilityModal] = useState(false);
  const [showOfflineHub, setShowOfflineHub] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [showGovernmentPortal, setShowGovernmentPortal] = useState(false);

  const { theme } = useAccessibility();

  const { activeSOS, activeJourney, activeRide, pendingCheckIns, activeThreatSession, activateThreatMode, fakeCallSession, pendingBatteryEvent, batterySafetyState, activateBatterySavingsMode, saveCurrentLocation, dismissBatteryEvent } = useSafety();

  const handleNavigateToSafetyWithSubTab = (subtab?: string) => {
    if (subtab) setSafetyInitialSubTab(subtab);
    setCurrentTab('safety');
  };

  const handleActivateThreatMode = async () => {
    await activateThreatMode();
    setShowThreatMode(true);
  };

  const handleDeactivateThreatMode = () => {
    setShowThreatMode(false);
  };

  // Handle Deep Links (e.g. rakshanet://sos or rakshanet://journey)
  useEffect(() => {
    const handleUrl = (event: { url: string }) => {
      try {
        const parsed = Linking.parse(event.url);
        if (parsed.hostname === 'sos' || parsed.path === 'sos') {
          setCurrentTab('sos');
        } else if (parsed.hostname === 'journey' || parsed.path === 'journey') {
          setCurrentTab('journey');
        } else if (parsed.hostname === 'safety' || parsed.path === 'safety') {
          setCurrentTab('safety');
        }
      } catch (e) {
        console.warn('[App] Error parsing deep link:', e);
      }
    };

    Linking.getInitialURL().then((url) => {
      if (url) handleUrl({ url });
    });

    const subscription = Linking.addEventListener('url', handleUrl);
    return () => subscription.remove();
  }, []);

  // Handle AppState lifecycle for battery & active tracking recovery
  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active') {
        // App returned to foreground, check active state recovery
        if (activeSOS) {
          setCurrentTab('sos');
        }
      }
    };

    const sub = AppState.addEventListener('change', handleAppStateChange);
    return () => sub.remove();
  }, [activeSOS]);

  // If a session was persisted and restored, auto-show the screen
  useEffect(() => {
    if (activeThreatSession && !showThreatMode) {
      setShowThreatMode(true);
    }
  }, [activeThreatSession]);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]} edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar style="light" />

      <HeaderBar
        onOpenLanguageModal={() => setShowLanguageModal(true)}
        onOpenAccessibilityModal={() => setShowAccessibilityModal(true)}
        onOpenOfflineHub={() => setShowOfflineHub(true)}
        onOpenPrivacyModal={() => setShowPrivacyModal(true)}
        onOpenGovernmentPortal={() => setShowGovernmentPortal(true)}
      />

      <View style={styles.screenContainer}>
        {currentTab === 'home' && (
          <HomeScreen
            onNavigateToJourney={() => setCurrentTab('journey')}
            onNavigateToRide={() => setCurrentTab('ride')}
            onNavigateToCheckIn={() => setCurrentTab('checkin')}
            onNavigateToSafety={handleNavigateToSafetyWithSubTab}
            onNavigateToContacts={() => setCurrentTab('profile')}
            onNavigateToSOSCenter={() => setCurrentTab('sos')}
            onActivateThreatMode={handleActivateThreatMode}
            onNavigateToFakeCall={() => setCurrentTab('fakecall')}
            onNavigateToBatterySafety={() => setCurrentTab('battery')}
            onOpenRakshaAi={() => setShowAIAssistantModal(true)}
            onOpenPublicServiceHub={() => setShowPublicServiceHub(true)}
            onOpenDailyLifeProtection={() => setShowDailyLifeProtection(true)}
            onOpenSafePlacesMap={() => setShowSafePlacesMap(true)}
          />
        )}

        {currentTab === 'journey' && <JourneyScreen />}

        {currentTab === 'sos' && (
          <SOSScreen onOpenEvidenceModal={() => setShowEvidenceModal(true)} />
        )}

        {currentTab === 'ride' && <SmartRideScreen />}

        {currentTab === 'checkin' && <CheckInScreen />}

        {currentTab === 'safety' && (
          <SafetyScreen
            initialSubTab={safetyInitialSubTab}
            onOpenAIAssistant={() => setShowAIAssistantModal(true)}
            onOpenSafePlacesMap={() => setShowSafePlacesMap(true)}
          />
        )}

        {currentTab === 'profile' && (
          <ProfileScreen onOpenPublicServiceHub={() => setShowPublicServiceHub(true)} />
        )}

        {currentTab === 'fakecall' && <FakeCallScreen />}

        {currentTab === 'battery' && <BatterySafetyScreen />}
      </View>

      <BottomTabBar
        currentTab={currentTab}
        onSelectTab={(tab) => {
          if (tab === 'safety') setSafetyInitialSubTab('hub');
          setCurrentTab(tab);
        }}
        isSOSActive={!!activeSOS}
        isJourneyActive={!!activeJourney}
        isRideActive={!!activeRide}
        pendingCheckInCount={pendingCheckIns.length}
        isThreatModeActive={!!activeThreatSession}
        onThreatModePress={() => activeThreatSession ? setShowThreatMode(true) : handleActivateThreatMode()}
      />

      <EvidenceModal
        visible={showEvidenceModal}
        onClose={() => setShowEvidenceModal(false)}
        sosId={activeSOS?.id}
      />

      <AIAssistantModal
        visible={showAIAssistantModal}
        onClose={() => setShowAIAssistantModal(false)}
        onOpenThreatMode={() => setShowThreatMode(true)}
        onNavigateToTab={(t) => setCurrentTab(t as any)}
      />

      {/* Threat Mode Full-Screen Overlay */}
      <Modal
        visible={showThreatMode}
        animationType="slide"
        presentationStyle="fullScreen"
        statusBarTranslucent
      >
        <ThreatModeScreen onDeactivate={handleDeactivateThreatMode} />
      </Modal>

      {/* Fake Call — Incoming Call Overlay (highest z-order) */}
      <Modal
        visible={
          !!fakeCallSession &&
          (fakeCallSession.phase === 'RINGING' || fakeCallSession.phase === 'ACTIVE')
        }
        animationType="slide"
        presentationStyle="fullScreen"
        statusBarTranslucent
      >
        {fakeCallSession && (fakeCallSession.phase === 'RINGING' || fakeCallSession.phase === 'ACTIVE') && (
          <IncomingCallScreen session={fakeCallSession} />
        )}
      </Modal>

      {/* Battery Warning Overlay — slides up from bottom during active sessions */}
      {pendingBatteryEvent && batterySafetyState.warningLevel && (
        <BatteryWarningOverlay
          event={pendingBatteryEvent}
          warningLevel={batterySafetyState.warningLevel}
          isSavingsModeActive={batterySafetyState.isSavingsModeActive}
          onActivateSavings={activateBatterySavingsMode}
          onSaveLocation={saveCurrentLocation}
          onDismiss={dismissBatteryEvent}
        />
      )}

      {/* RakshaNet Public Service & Government Readiness Hub */}
      <PublicServiceScreen
        visible={showPublicServiceHub}
        onClose={() => setShowPublicServiceHub(false)}
      />

      {/* Daily Life Protection Hub Overlay */}
      <Modal
        visible={showDailyLifeProtection}
        animationType="slide"
        presentationStyle="fullScreen"
        statusBarTranslucent
      >
        <DailyLifeProtectionScreen
          onClose={() => setShowDailyLifeProtection(false)}
          onOpenThreatMode={() => {
            setShowDailyLifeProtection(false);
            handleActivateThreatMode();
          }}
          onOpenFakeCall={() => {
            setShowDailyLifeProtection(false);
            setCurrentTab('fakecall');
          }}
        />
      </Modal>

      {/* Safe Places & Location Intelligence Radar Map Overlay */}
      <Modal
        visible={showSafePlacesMap}
        animationType="slide"
        presentationStyle="fullScreen"
        statusBarTranslucent
      >
        <SafePlacesMapScreen
          onBack={() => setShowSafePlacesMap(false)}
        />
      </Modal>

      {/* Language Selector Modal */}
      <LanguageSelectorModal
        visible={showLanguageModal}
        onClose={() => setShowLanguageModal(false)}
      />

      {/* Accessibility & Inclusivity Settings Modal */}
      <AccessibilitySettingsModal
        visible={showAccessibilityModal}
        onClose={() => setShowAccessibilityModal(false)}
      />

      {/* Offline Emergency Infrastructure Hub Overlay */}
      <Modal
        visible={showOfflineHub}
        animationType="slide"
        presentationStyle="fullScreen"
        statusBarTranslucent
      >
        <OfflineEmergencyScreen
          onClose={() => setShowOfflineHub(false)}
          onOpenSOSScreen={() => {
            setShowOfflineHub(false);
            setCurrentTab('sos');
          }}
        />
      </Modal>

      {/* Statutory Privacy & Data Governance Dashboard Modal */}
      <PrivacySettingsModal
        visible={showPrivacyModal}
        onClose={() => setShowPrivacyModal(false)}
      />

      {/* Government & Institutional Integration Presentation Portal */}
      <Modal
        visible={showGovernmentPortal}
        animationType="slide"
        presentationStyle="fullScreen"
        statusBarTranslucent
      >
        <GovernmentPresentationScreen
          onClose={() => setShowGovernmentPortal(false)}
        />
      </Modal>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AccessibilityProvider>
        <SafetyProvider>
          <MainAppNavigator />
        </SafetyProvider>
      </AccessibilityProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.backgroundDark,
  },
  screenContainer: {
    flex: 1,
  },
});
