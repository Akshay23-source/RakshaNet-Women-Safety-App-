import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  SOS,
  Location,
  LocationCoordinates,
  EmergencyContact,
  BatteryStatus,
  BatterySafetyState,
  BatterySafetyEvent,
  BatteryThresholds,
  BatteryWarningLevel,
  AppMode,
  SafeJourney,
  UserProfile,
  SOSType,
  JourneyHistoryItem,
  JourneyThresholds,
  SmartRide,
  RideHistoryItem,
  CheckIn,
  CheckInHistoryItem,
  ThreatModeSession,
  FakeCallSession,
  FakeCallConfig,
  EmergencyCategory,
  AlertMode,
  ActivationSource,
  ShakeConfig,
  VoiceSosConfig,
  MedicalSafetyDetails,
} from '../types';
import { AppConfig } from '../config';
import { sosService, TriggerSOSOptions } from '../services/sosService';
import { locationService } from '../services/locationService';
import { contactsService } from '../services/contactsService';
import { batteryService } from '../services/batteryService';
import { sensorService } from '../services/sensorService';
import { voiceSosService } from '../services/voiceSosService';
import { journeyService, StartJourneyParams, DEFAULT_JOURNEY_THRESHOLDS } from '../services/journeyService';
import { rideSafetyService, StartRideParams } from '../services/rideSafetyService';
import { checkInService } from '../services/checkInService';
import { permissionService } from '../services/permissionService';
import { threatModeService } from '../services/threatModeService';
import { fakeCallService } from '../services/fakeCallService';
import { batterySafetyService, DEFAULT_BATTERY_THRESHOLDS } from '../services/batterySafetyService';

interface SafetyContextType {
  // SOS
  activeSOS: SOS | null;
  triggerSOS: (optionsOrType?: SOSType | TriggerSOSOptions) => Promise<SOS>;
  resolveSOS: () => Promise<void>;
  cancelAccidentalSOS: (reason?: string) => Promise<void>;
  isSirenActive: boolean;
  toggleSiren: () => Promise<void>;
  // Shake SOS Configuration
  shakeConfig: ShakeConfig;
  updateShakeConfig: (updates: Partial<ShakeConfig>) => Promise<ShakeConfig>;
  // Voice SOS Configuration
  voiceConfig: VoiceSosConfig;
  updateVoiceConfig: (updates: Partial<VoiceSosConfig>) => Promise<VoiceSosConfig>;
  // Medical Emergency Details
  medicalDetails: MedicalSafetyDetails | null;
  saveMedicalDetails: (details: MedicalSafetyDetails) => Promise<void>;
  // Location
  currentLocation: Location | null;
  refreshLocation: () => Promise<Location>;
  // Contacts
  contacts: EmergencyContact[];
  refreshContacts: () => Promise<void>;
  addContact: (c: Omit<EmergencyContact, 'id'>) => Promise<EmergencyContact>;
  deleteContact: (id: string) => Promise<void>;
  // Battery & App
  battery: BatteryStatus;
  appMode: AppMode;
  setAppMode: (mode: AppMode) => void;
  isShakeEnabled: boolean;
  setShakeEnabled: (enabled: boolean) => Promise<void>;
  // Safe Journey
  activeJourney: SafeJourney | null;
  startJourney: (
    destOrParams: string | StartJourneyParams,
    destLoc?: Location,
    durationMinutes?: number
  ) => Promise<SafeJourney>;
  respondToSafetyPrompt: (isSafe: boolean) => Promise<SafeJourney | null>;
  checkInJourney: () => Promise<SafeJourney | null>;
  endJourney: (arrivedSafely?: boolean) => Promise<JourneyHistoryItem | null>;
  updateJourneyThresholds: (thresholds: Partial<JourneyThresholds>) => Promise<void>;
  journeyHistory: JourneyHistoryItem[];
  refreshJourneyHistory: () => Promise<void>;
  defaultThresholds: JourneyThresholds;
  // Smart Ride Safety
  activeRide: SmartRide | null;
  startRide: (params: StartRideParams) => Promise<SmartRide>;
  respondToRidePrompt: (isSafe: boolean) => Promise<SmartRide | null>;
  endRideSafely: () => Promise<RideHistoryItem | null>;
  cancelRide: () => Promise<void>;
  shareActiveRide: () => Promise<void>;
  rideHistory: RideHistoryItem[];
  refreshRideHistory: () => Promise<void>;
  // Profile
  userProfile: UserProfile;
  updateUserProfile: (updates: Partial<UserProfile>) => Promise<void>;
  callEmergencyNumber: (phone: string) => Promise<boolean>;
  isTrackingActive: boolean;
  // Safe Check-In
  pendingCheckIns: CheckIn[];
  checkInHistory: CheckInHistoryItem[];
  scheduleCheckIn: (params: Parameters<typeof checkInService.scheduleCheckIn>[0]) => Promise<CheckIn>;
  confirmCheckInSafe: (id: string) => Promise<CheckIn | null>;
  escalateCheckIn: (id: string, reason?: string) => Promise<CheckIn | null>;
  deleteCheckIn: (id: string) => Promise<void>;
  refreshCheckInHistory: () => Promise<void>;
  // Threat Mode
  activeThreatSession: ThreatModeSession | null;
  activateThreatMode: () => Promise<ThreatModeSession>;
  resolveThreatMode: () => Promise<void>;
  cancelThreatMode: () => Promise<void>;
  threatModeEnableLocationShare: (contactIds: string[]) => Promise<ThreatModeSession | null>;
  threatModeStartEvidenceRecording: () => Promise<ThreatModeSession | null>;
  threatModeStopEvidenceRecording: () => Promise<ThreatModeSession | null>;
  threatModeTriggerSilentSOS: () => Promise<ThreatModeSession | null>;
  threatModeTriggerLoudSOS: () => Promise<ThreatModeSession | null>;
  // Fake Call
  fakeCallSession: FakeCallSession | null;
  savedFakeCallConfig: FakeCallConfig | null;
  scheduleFakeCall: (config: FakeCallConfig) => void;
  answerFakeCall: () => void;
  endFakeCall: () => void;
  cancelFakeCall: () => void;
  // Battery Safety
  batterySafetyState: BatterySafetyState;
  pendingBatteryEvent: BatterySafetyEvent | null;
  activateBatterySavingsMode: () => void;
  deactivateBatterySavingsMode: () => void;
  updateBatteryThresholds: (t: Partial<BatteryThresholds>) => Promise<void>;
  resetBatteryThresholds: () => Promise<void>;
  acknowledgeWarning: (level: BatteryWarningLevel) => void;
  saveCurrentLocation: () => Promise<void>;
  dismissBatteryEvent: () => void;
}

const DEFAULT_PROFILE: UserProfile = {
  id: 'user_priya_default',
  fullName: 'Priya Verma',
  phone: '+91 98765 01234',
  email: 'priya.verma@rakshanet.in',
  bloodGroup: 'O+',
  emergencyNote: 'Asthma patient, carries emergency inhaler',
  isHelper: true,
  registeredAt: new Date().toISOString(),
};

const SafetyContext = createContext<SafetyContextType | undefined>(undefined);

export function SafetyProvider({ children }: { children: ReactNode }) {
  const [activeSOS, setActiveSOS] = useState<SOS | null>(null);
  const [currentLocation, setCurrentLocation] = useState<Location | null>(null);
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [battery, setBattery] = useState<BatteryStatus>(batteryService.getBatteryStatus());
  const [appMode, setAppModeState] = useState<AppMode>('production');
  const [isShakeEnabled, setIsShakeEnabled] = useState<boolean>(true);
  const [shakeConfig, setShakeConfig] = useState<ShakeConfig>(sensorService.getConfig());
  const [voiceConfig, setVoiceConfig] = useState<VoiceSosConfig>(voiceSosService.getConfig());
  const [medicalDetails, setMedicalDetailsState] = useState<MedicalSafetyDetails | null>(null);
  const [isSirenActive, setIsSirenActive] = useState<boolean>(false);
  // Journey
  const [activeJourney, setActiveJourney] = useState<SafeJourney | null>(null);
  const [journeyHistory, setJourneyHistory] = useState<JourneyHistoryItem[]>([]);
  // Ride
  const [activeRide, setActiveRide] = useState<SmartRide | null>(null);
  const [rideHistory, setRideHistory] = useState<RideHistoryItem[]>([]);
  // Check-In
  const [pendingCheckIns, setPendingCheckIns] = useState<CheckIn[]>([]);
  const [checkInHistory, setCheckInHistory] = useState<CheckInHistoryItem[]>([]);
  // Threat Mode
  const [activeThreatSession, setActiveThreatSession] = useState<ThreatModeSession | null>(null);
  // Fake Call
  const [fakeCallSession, setFakeCallSession] = useState<FakeCallSession | null>(null);
  const [savedFakeCallConfig, setSavedFakeCallConfig] = useState<FakeCallConfig | null>(null);
  // Battery Safety
  const [batterySafetyState, setBatterySafetyState] = useState<BatterySafetyState>(
    batterySafetyService.getState()
  );
  const [pendingBatteryEvent, setPendingBatteryEvent] = useState<BatterySafetyEvent | null>(null);
  // Profile
  const [userProfile, setUserProfile] = useState<UserProfile>(DEFAULT_PROFILE);

  // ─── Bootstrap all services ───────────────────────────────────────────────
  useEffect(() => {
    let isMounted = true;

    // 1. Location
    locationService.getCurrentLocation().then((loc: Location) => {
      if (isMounted) setCurrentLocation(loc);
    });
    const onLocationChange = (loc: Location) => {
      if (isMounted) setCurrentLocation(loc);
    };
    locationService.startTracking(onLocationChange);

    // 2. Contacts
    contactsService.getContacts().then((loaded: EmergencyContact[]) => {
      if (isMounted) setContacts(loaded);
    });

    // 3. Battery
    const batteryUnsub = batteryService.subscribe((status: BatteryStatus) => {
      if (isMounted) setBattery(status);
    });

    // 4. SOS
    const sosUnsub = sosService.subscribe((sos: SOS | null) => {
      if (isMounted) {
        setActiveSOS(sos);
        setIsSirenActive(sosService.isSirenActive());
      }
    });

    // 5. Journey
    const journeyUnsub = journeyService.subscribe((j: SafeJourney | null) => {
      if (isMounted) setActiveJourney(j);
    });
    journeyService.getJourneyHistory().then((hist: JourneyHistoryItem[]) => {
      if (isMounted) setJourneyHistory(hist);
    });

    // 6. Ride
    const rideUnsub = rideSafetyService.subscribe((r: SmartRide | null) => {
      if (isMounted) setActiveRide(r);
    });
    rideSafetyService.getRideHistory().then((hist: RideHistoryItem[]) => {
      if (isMounted) setRideHistory(hist);
    });

    // 7. Check-In
    const checkInUnsub = checkInService.subscribe((pending: CheckIn[]) => {
      if (isMounted) setPendingCheckIns(pending);
    });
    checkInService.getCheckInHistory().then((hist: CheckInHistoryItem[]) => {
      if (isMounted) setCheckInHistory(hist);
    });

    // 8. Threat Mode — restore any persisted active session
    threatModeService.bootstrap().then(() => {
      const session = threatModeService.getActiveSession();
      if (isMounted) setActiveThreatSession(session);
    });
    const threatUnsub = threatModeService.subscribe((session: ThreatModeSession | null) => {
      if (isMounted) setActiveThreatSession(session);
    });

    // 9. Fake Call — load saved config
    fakeCallService.loadSavedConfig().then((cfg) => {
      if (isMounted) setSavedFakeCallConfig(cfg);
    });
    const fakeCallUnsub = fakeCallService.subscribe((session: FakeCallSession | null) => {
      if (isMounted) setFakeCallSession(session);
    });

    // 10. Battery Safety Service — initialize and subscribe
    batterySafetyService.initialize().then(() => {
      if (isMounted) setBatterySafetyState(batterySafetyService.getState());
    });
    const batterySafetyUnsub = batterySafetyService.subscribe(
      (state: BatterySafetyState, event: BatterySafetyEvent | null) => {
        if (isMounted) {
          setBatterySafetyState({ ...state });
          if (event) setPendingBatteryEvent(event);
        }
      }
    );

    // 8. Shake → SOS
    sensorService.startShakeDetection();
    const shakeUnsub = sensorService.onShakeDetected((cfg) => {
      sosService.triggerSOS({
        type: 'SHAKE',
        source: 'SHAKE_SENSOR',
        alertMode: cfg.alertMode,
        location: currentLocation || undefined,
        userName: userProfile.fullName,
      });
    });

    // Voice SOS listener
    const voiceUnsub = voiceSosService.onVoiceTrigger((phrase, alertMode) => {
      sosService.triggerSOS({
        type: 'EMERGENCY',
        category: 'GENERAL_EMERGENCY',
        source: 'VOICE_COMMAND',
        alertMode,
        location: currentLocation || undefined,
        userName: userProfile.fullName,
      });
    });

    // Medical details
    sosService.getMedicalDetails().then((md) => {
      if (isMounted) setMedicalDetailsState(md);
    });

    // 8. Persisted settings
    AsyncStorage.getItem(AppConfig.storageKeys.appMode).then((m) => {
      if (m && isMounted) setAppModeState(m as AppMode);
    });
    AsyncStorage.getItem(AppConfig.storageKeys.userProfile).then((p) => {
      if (p && isMounted) setUserProfile(JSON.parse(p));
    });

    // 9. Permissions
    permissionService.checkAllPermissions();

    return () => {
      isMounted = false;
      locationService.stopTracking(onLocationChange);
      batteryUnsub();
      sosUnsub();
      journeyUnsub();
      rideUnsub();
      shakeUnsub();
      voiceUnsub();
      checkInUnsub();
      threatUnsub();
      fakeCallUnsub();
      batterySafetyUnsub();
      sensorService.stopShakeDetection();
      voiceSosService.stopListening();
    };
  }, [appMode, userProfile.fullName, currentLocation]);

  // ─── Battery Safety — keep session-active flag in sync ───────────────────
  const isAnySessionActive = !!activeSOS || !!activeJourney || !!activeRide;
  useEffect(() => {
    batterySafetyService.setSessionActive(isAnySessionActive);
  }, [isAnySessionActive]);

  // ─── SOS ──────────────────────────────────────────────────────────────────
  const triggerSOS = useCallback(
    async (optionsOrType?: SOSType | TriggerSOSOptions) => {
      let options: TriggerSOSOptions = {};
      if (typeof optionsOrType === 'string') {
        options = { type: optionsOrType };
      } else if (optionsOrType) {
        options = optionsOrType;
      }
      return sosService.triggerSOS({
        location: currentLocation || undefined,
        userName: userProfile.fullName,
        mode: appMode,
        ...options,
      });
    },
    [currentLocation, appMode, userProfile.fullName]
  );

  const resolveSOS = useCallback(async () => {
    if (activeSOS) await sosService.resolveSOS(activeSOS.id, userProfile.fullName);
  }, [activeSOS, userProfile.fullName]);

  const cancelAccidentalSOS = useCallback(async (reason?: string) => {
    await sosService.cancelAccidentalSOS(reason);
  }, []);

  const updateShakeConfig = useCallback(async (updates: Partial<ShakeConfig>) => {
    const updated = await sensorService.updateConfig(updates);
    setShakeConfig(updated);
    setIsShakeEnabled(updated.enabled);
    return updated;
  }, []);

  const updateVoiceConfig = useCallback(async (updates: Partial<VoiceSosConfig>) => {
    const updated = await voiceSosService.updateConfig(updates);
    setVoiceConfig(updated);
    return updated;
  }, []);

  const saveMedicalDetails = useCallback(async (details: MedicalSafetyDetails) => {
    await sosService.saveMedicalDetails(details);
    setMedicalDetailsState(details);
  }, []);

  const toggleSiren = useCallback(async () => {
    if (sosService.isSirenActive()) {
      await sosService.stopSiren();
      setIsSirenActive(false);
    } else {
      await sosService.startSiren();
      setIsSirenActive(true);
    }
  }, []);

  // ─── Location ─────────────────────────────────────────────────────────────
  const refreshLocation = useCallback(async () => {
    const loc = await locationService.getCurrentLocation();
    setCurrentLocation(loc);
    return loc;
  }, []);

  // ─── Contacts ─────────────────────────────────────────────────────────────
  const refreshContacts = useCallback(async () => {
    setContacts(await contactsService.getContacts());
  }, []);

  const addContact = useCallback(async (c: Omit<EmergencyContact, 'id'>) => {
    const res = await contactsService.addContact(c);
    setContacts(await contactsService.getContacts());
    return res;
  }, []);

  const deleteContact = useCallback(async (id: string) => {
    await contactsService.deleteContact(id);
    setContacts(await contactsService.getContacts());
  }, []);

  // ─── App Settings ─────────────────────────────────────────────────────────
  const setAppMode = useCallback(async (mode: AppMode) => {
    setAppModeState(mode);
    await AsyncStorage.setItem(AppConfig.storageKeys.appMode, mode);
  }, []);

  const setShakeEnabled = useCallback(async (enabled: boolean) => {
    setIsShakeEnabled(enabled);
    if (enabled) sensorService.startShakeDetection();
    else sensorService.stopShakeDetection();
    await AsyncStorage.setItem(AppConfig.storageKeys.shakeEnabled, JSON.stringify(enabled));
  }, []);

  // ─── Journey ──────────────────────────────────────────────────────────────
  const refreshJourneyHistory = useCallback(async () => {
    setJourneyHistory(await journeyService.getJourneyHistory());
  }, []);

  const startJourney = useCallback(
    async (
      destOrParams: string | StartJourneyParams,
      destLoc?: Location,
      durationMinutes: number = 30
    ) => {
      let params: StartJourneyParams;
      if (typeof destOrParams === 'string') {
        params = {
          destinationName: destOrParams,
          destinationLocation: destLoc!,
          durationMinutes,
          userId: userProfile.id,
        };
      } else {
        params = { ...destOrParams, userId: destOrParams.userId || userProfile.id };
      }
      const created = await journeyService.startJourney(params);
      await refreshJourneyHistory();
      return created;
    },
    [userProfile.id, refreshJourneyHistory]
  );

  const respondToSafetyPrompt = useCallback(
    async (isSafe: boolean) => journeyService.respondToSafetyPrompt(isSafe),
    []
  );

  const checkInJourney = useCallback(async () => journeyService.checkIn(), []);

  const endJourney = useCallback(
    async (arrivedSafely: boolean = true) => {
      const res = await journeyService.endJourney(arrivedSafely);
      await refreshJourneyHistory();
      return res;
    },
    [refreshJourneyHistory]
  );

  const updateJourneyThresholds = useCallback(
    async (thresholds: Partial<JourneyThresholds>) => journeyService.updateThresholds(thresholds),
    []
  );

  // ─── Smart Ride ───────────────────────────────────────────────────────────
  const refreshRideHistory = useCallback(async () => {
    setRideHistory(await rideSafetyService.getRideHistory());
  }, []);

  const startRide = useCallback(
    async (params: StartRideParams) => {
      const ride = await rideSafetyService.startRide({
        ...params,
        userId: params.userId || userProfile.id,
      });
      await refreshRideHistory();
      return ride;
    },
    [userProfile.id, refreshRideHistory]
  );

  const respondToRidePrompt = useCallback(
    async (isSafe: boolean) => rideSafetyService.respondToRidePrompt(isSafe),
    []
  );

  const endRideSafely = useCallback(async () => {
    const res = await rideSafetyService.endRideSafely();
    await refreshRideHistory();
    return res;
  }, [refreshRideHistory]);

  const cancelRide = useCallback(async () => {
    await rideSafetyService.cancelRide();
    await refreshRideHistory();
  }, [refreshRideHistory]);

  const shareActiveRide = useCallback(async () => {
    await rideSafetyService.shareRideDetails();
  }, []);

  // ─── Profile ──────────────────────────────────────────────────────────────
  const updateUserProfile = useCallback(async (updates: Partial<UserProfile>) => {
    setUserProfile((prev) => {
      const updated = { ...prev, ...updates };
      AsyncStorage.setItem(AppConfig.storageKeys.userProfile, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const callEmergencyNumber = useCallback(
    async (phone: string): Promise<boolean> => contactsService.callContact(phone),
    []
  );

  // ─── Safe Check-In ────────────────────────────────────────────────────────
  const refreshCheckInHistory = useCallback(async () => {
    setCheckInHistory(await checkInService.getCheckInHistory());
  }, []);

  const scheduleCheckIn = useCallback(
    async (params: Parameters<typeof checkInService.scheduleCheckIn>[0]): Promise<CheckIn> => {
      const ci = await checkInService.scheduleCheckIn(params);
      return ci;
    },
    []
  );

  const confirmCheckInSafe = useCallback(
    async (id: string) => checkInService.confirmSafe(id),
    []
  );

  const escalateCheckIn = useCallback(
    async (id: string, reason?: string) => checkInService.escalateCheckIn(id, reason),
    []
  );

  const deleteCheckIn = useCallback(
    async (id: string) => checkInService.deleteCheckIn(id),
    []
  );

  // ─── Threat Mode ──────────────────────────────────────────────────────────
  const activateThreatMode = useCallback(async (): Promise<ThreatModeSession> => {
    return threatModeService.activate({
      userId: userProfile.id,
      location: currentLocation || undefined,
    });
  }, [userProfile.id, currentLocation]);

  const resolveThreatMode = useCallback(async (): Promise<void> => {
    await threatModeService.resolve();
  }, []);

  const cancelThreatMode = useCallback(async (): Promise<void> => {
    await threatModeService.cancel();
  }, []);

  const threatModeEnableLocationShare = useCallback(
    async (contactIds: string[]): Promise<ThreatModeSession | null> =>
      threatModeService.enableLocationSharing(contactIds),
    []
  );

  const threatModeStartEvidenceRecording = useCallback(
    async (): Promise<ThreatModeSession | null> =>
      threatModeService.startEvidenceRecording(),
    []
  );

  const threatModeStopEvidenceRecording = useCallback(
    async (): Promise<ThreatModeSession | null> =>
      threatModeService.stopEvidenceRecording(),
    []
  );

  const threatModeTriggerSilentSOS = useCallback(
    async (): Promise<ThreatModeSession | null> =>
      threatModeService.triggerSilentSOS(),
    []
  );

  const threatModeTriggerLoudSOS = useCallback(
    async (): Promise<ThreatModeSession | null> =>
      threatModeService.triggerLoudSOS(),
    []
  );

  // ─── Fake Call ────────────────────────────────────────────────────────────
  const scheduleFakeCall = useCallback((config: FakeCallConfig): void => {
    fakeCallService.saveConfig(config);
    setSavedFakeCallConfig(config);
    fakeCallService.schedule(config, () => {
      // onRinging callback — session state is already updated via subscriber
    });
  }, []);

  const answerFakeCall = useCallback((): void => {
    fakeCallService.answer();
  }, []);

  const endFakeCall = useCallback((): void => {
    fakeCallService.endCall();
  }, []);

  const cancelFakeCall = useCallback((): void => {
    fakeCallService.cancelCountdown();
  }, []);

  // ─── Battery Safety ───────────────────────────────────────────────────────
  const activateBatterySavingsMode = useCallback((): void => {
    batterySafetyService.activateSavingsMode(false);
  }, []);

  const deactivateBatterySavingsMode = useCallback((): void => {
    batterySafetyService.deactivateSavingsMode();
  }, []);

  const updateBatteryThresholds = useCallback(
    async (t: Partial<BatteryThresholds>): Promise<void> => {
      await batterySafetyService.updateThresholds(t);
      setBatterySafetyState(batterySafetyService.getState());
    },
    []
  );

  const resetBatteryThresholds = useCallback(async (): Promise<void> => {
    await batterySafetyService.resetThresholds();
    setBatterySafetyState(batterySafetyService.getState());
  }, []);

  const acknowledgeWarning = useCallback((level: BatteryWarningLevel): void => {
    batterySafetyService.acknowledgeWarning(level);
  }, []);

  const saveCurrentLocation = useCallback(async (): Promise<void> => {
    if (!currentLocation) return;
    const coords: LocationCoordinates = {
      latitude: currentLocation.latitude ?? (currentLocation as any).lat ?? 0,
      longitude: currentLocation.longitude ?? (currentLocation as any).lng ?? 0,
      timestamp: Date.now(),
    };
    await batterySafetyService.saveLastKnownLocation(coords);
  }, [currentLocation]);

  const dismissBatteryEvent = useCallback((): void => {
    if (batterySafetyState.warningLevel) {
      batterySafetyService.acknowledgeWarning(batterySafetyState.warningLevel);
    }
    setPendingBatteryEvent(null);
  }, [batterySafetyState.warningLevel]);

  // ─── Provider ─────────────────────────────────────────────────────────────
  return (
    <SafetyContext.Provider
      value={{
        activeSOS,
        triggerSOS,
        resolveSOS,
        cancelAccidentalSOS,
        isSirenActive,
        toggleSiren,
        shakeConfig,
        updateShakeConfig,
        voiceConfig,
        updateVoiceConfig,
        medicalDetails,
        saveMedicalDetails,
        currentLocation,
        refreshLocation,
        contacts,
        refreshContacts,
        addContact,
        deleteContact,
        battery,
        appMode,
        setAppMode,
        isShakeEnabled,
        setShakeEnabled,
        activeJourney,
        startJourney,
        respondToSafetyPrompt,
        checkInJourney,
        endJourney,
        updateJourneyThresholds,
        journeyHistory,
        refreshJourneyHistory,
        defaultThresholds: DEFAULT_JOURNEY_THRESHOLDS,
        activeRide,
        startRide,
        respondToRidePrompt,
        endRideSafely,
        cancelRide,
        shareActiveRide,
        rideHistory,
        refreshRideHistory,
        userProfile,
        updateUserProfile,
        callEmergencyNumber,
        isTrackingActive: !!activeSOS || !!activeJourney || !!activeRide,
        pendingCheckIns,
        checkInHistory,
        scheduleCheckIn,
        confirmCheckInSafe,
        escalateCheckIn,
        deleteCheckIn,
        refreshCheckInHistory,
        activeThreatSession,
        activateThreatMode,
        resolveThreatMode,
        cancelThreatMode,
        threatModeEnableLocationShare,
        threatModeStartEvidenceRecording,
        threatModeStopEvidenceRecording,
        threatModeTriggerSilentSOS,
        threatModeTriggerLoudSOS,
        fakeCallSession,
        savedFakeCallConfig,
        scheduleFakeCall,
        answerFakeCall,
        endFakeCall,
        cancelFakeCall,
        batterySafetyState,
        pendingBatteryEvent,
        activateBatterySavingsMode,
        deactivateBatterySavingsMode,
        updateBatteryThresholds,
        resetBatteryThresholds,
        acknowledgeWarning,
        saveCurrentLocation,
        dismissBatteryEvent,
      }}
    >
      {children}
    </SafetyContext.Provider>
  );
}

export function useSafety(): SafetyContextType {
  const context = useContext(SafetyContext);
  if (!context) throw new Error('useSafety must be used within a SafetyProvider');
  return context;
}
