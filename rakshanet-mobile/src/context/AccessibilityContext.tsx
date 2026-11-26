/**
 * RAKSHANET ACCESSIBILITY CONTEXT & HOOK
 * 
 * Provides:
 * - High Contrast Mode (WCAG AAA compliant colors)
 * - Adjustable Font Sizes (Normal, Large, Extra Large)
 * - Reduced Motion flag (disables pulsating animations)
 * - Screen Reader Voice Announcements via React Native AccessibilityInfo
 * - Large Touch Targets flag
 * - Simple Language Mode flag
 * - Haptic Feedback preference
 * - Persistent storage of accessibility settings
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AccessibilitySettings, FontSizeScale } from '../types';
import { standardTheme, highContrastTheme, scaleFont } from '../theme/accessibilityTheme';

const ACCESSIBILITY_STORAGE_KEY = '@rakshanet_accessibility_settings';

const defaultSettings: AccessibilitySettings = {
  highContrast: false,
  fontSizeScale: 'NORMAL',
  reducedMotion: false,
  screenReaderVoiceAnnounce: true,
  largeTouchTargets: true,
  hapticFeedbackEnabled: true,
  simpleLanguageMode: false,
};

interface AccessibilityContextValue {
  settings: AccessibilitySettings;
  theme: typeof standardTheme;
  updateSettings: (newSettings: Partial<AccessibilitySettings>) => Promise<void>;
  scaleFontSize: (size: number) => number;
  announceToScreenReader: (message: string) => void;
  isScreenReaderActive: boolean;
}

const AccessibilityContext = createContext<AccessibilityContextValue>({
  settings: defaultSettings,
  theme: standardTheme,
  updateSettings: async () => {},
  scaleFontSize: (size: number) => size,
  announceToScreenReader: () => {},
  isScreenReaderActive: false,
});

export const AccessibilityProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<AccessibilitySettings>(defaultSettings);
  const [isScreenReaderActive, setIsScreenReaderActive] = useState<boolean>(false);

  useEffect(() => {
    // 1. Load saved user accessibility preferences
    const loadSettings = async () => {
      try {
        const stored = await AsyncStorage.getItem(ACCESSIBILITY_STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          setSettings(prev => ({ ...prev, ...parsed }));
        }
      } catch (err) {
        console.warn('Failed to load accessibility settings:', err);
      }
    };
    loadSettings();

    // 2. Detect OS screen reader status
    AccessibilityInfo.isScreenReaderEnabled().then(enabled => {
      setIsScreenReaderActive(enabled);
    });

    const subscription = AccessibilityInfo.addEventListener(
      'screenReaderChanged',
      (enabled: boolean) => {
        setIsScreenReaderActive(enabled);
      }
    );

    return () => {
      if (subscription && typeof subscription.remove === 'function') {
        subscription.remove();
      }
    };
  }, []);

  const updateSettings = async (newSettings: Partial<AccessibilitySettings>) => {
    const updated = { ...settings, ...newSettings };
    setSettings(updated);
    try {
      await AsyncStorage.setItem(ACCESSIBILITY_STORAGE_KEY, JSON.stringify(updated));
    } catch (err) {
      console.warn('Failed to save accessibility settings:', err);
    }
  };

  const scaleFontSize = (size: number): number => {
    return scaleFont(size, settings.fontSizeScale);
  };

  const announceToScreenReader = (message: string) => {
    if (settings.screenReaderVoiceAnnounce) {
      AccessibilityInfo.announceForAccessibility(message);
    }
  };

  const activeTheme = settings.highContrast ? highContrastTheme : standardTheme;

  return (
    <AccessibilityContext.Provider
      value={{
        settings,
        theme: activeTheme,
        updateSettings,
        scaleFontSize,
        announceToScreenReader,
        isScreenReaderActive,
      }}
    >
      {children}
    </AccessibilityContext.Provider>
  );
};

export const useAccessibility = () => useContext(AccessibilityContext);
