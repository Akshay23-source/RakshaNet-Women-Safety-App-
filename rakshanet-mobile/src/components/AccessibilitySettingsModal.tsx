/**
 * RAKSHANET ACCESSIBILITY SETTINGS MODAL
 * 
 * Provides interactive toggles for:
 * - High-Contrast Mode (WCAG AAA >= 7:1)
 * - Font Size Scale (Normal: 1.0x, Large: 1.2x, Extra Large: 1.4x)
 * - Reduced Motion (Disables pulsating animations for vestibular sensitivity)
 * - Screen Reader Voice Announcements
 * - Large Touch Targets (Minimum 56dp for emergency accessibility)
 * - Simple Language Mode (Plain, straightforward safety alerts)
 */

import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  Switch,
  ScrollView,
  StyleSheet,
  SafeAreaView
} from 'react-native';
import {
  Type,
  Sun,
  EyeOff,
  Volume2,
  HandMetal,
  ShieldCheck,
  X
} from 'lucide-react-native';
import { useAccessibility } from '../context/AccessibilityContext';
import { FontSizeScale } from '../types';

interface AccessibilitySettingsModalProps {
  visible: boolean;
  onClose: () => void;
}

export const AccessibilitySettingsModal: React.FC<AccessibilitySettingsModalProps> = ({
  visible,
  onClose,
}) => {
  const { settings, theme, updateSettings, scaleFontSize, announceToScreenReader } = useAccessibility();

  const handleFontScaleChange = (scale: FontSizeScale) => {
    updateSettings({ fontSizeScale: scale });
    announceToScreenReader(`Font size scale set to ${scale.toLowerCase()}`);
  };

  const handleToggle = (key: keyof typeof settings, label: string) => {
    const nextVal = !settings[key];
    updateSettings({ [key]: nextVal });
    announceToScreenReader(`${label} ${nextVal ? 'enabled' : 'disabled'}`);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={onClose}>
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: theme.cardBorder }]}>
          <View>
            <Text
              style={[styles.title, { color: theme.textPrimary, fontSize: scaleFontSize(20) }]}
              accessible={true}
              accessibilityRole="header"
            >
              Accessibility & Inclusivity
            </Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary, fontSize: scaleFontSize(13) }]}>
              Optimized for visual, auditory, and motor preferences
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.closeButton, { minHeight: theme.buttonMinHeight, minWidth: theme.buttonMinHeight }]}
            onPress={onClose}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Close accessibility settings"
          >
            <X size={24} color={theme.textPrimary} />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* FONT SIZE SECTION */}
          <View style={[styles.sectionCard, { backgroundColor: theme.cardBackground, borderColor: theme.cardBorder }]}>
            <View style={styles.sectionHeader}>
              <Type size={20} color={theme.accentBlue} />
              <Text style={[styles.sectionTitle, { color: theme.textPrimary, fontSize: scaleFontSize(16) }]}>
                Text Size Scaling
              </Text>
            </View>
            <Text style={[styles.sectionDesc, { color: theme.textSecondary, fontSize: scaleFontSize(13) }]}>
              Adjust text size across all safety workflows and emergency screens.
            </Text>

            <View style={styles.fontScaleRow}>
              {(['NORMAL', 'LARGE', 'EXTRA_LARGE'] as FontSizeScale[]).map((scale) => {
                const isActive = settings.fontSizeScale === scale;
                const labels: Record<FontSizeScale, string> = {
                  NORMAL: 'Normal (1.0x)',
                  LARGE: 'Large (1.2x)',
                  EXTRA_LARGE: 'Extra Large (1.4x)'
                };

                return (
                  <TouchableOpacity
                    key={scale}
                    style={[
                      styles.scaleButton,
                      {
                        backgroundColor: isActive ? theme.primaryRed : 'transparent',
                        borderColor: isActive ? theme.primaryRed : theme.cardBorder,
                        minHeight: theme.buttonMinHeight
                      }
                    ]}
                    onPress={() => handleFontScaleChange(scale)}
                    accessible={true}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: isActive }}
                    accessibilityLabel={`Set font size to ${labels[scale]}`}
                  >
                    <Text
                      style={[
                        styles.scaleButtonText,
                        {
                          color: isActive ? '#FFFFFF' : theme.textPrimary,
                          fontSize: scaleFontSize(13),
                          fontWeight: isActive ? '700' : '500'
                        }
                      ]}
                    >
                      {labels[scale]}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* HIGH CONTRAST MODE */}
          <View style={[styles.settingRow, { backgroundColor: theme.cardBackground, borderColor: theme.cardBorder }]}>
            <View style={styles.settingTextContainer}>
              <View style={styles.rowLabelWithIcon}>
                <Sun size={18} color={theme.accentYellow} />
                <Text style={[styles.settingLabel, { color: theme.textPrimary, fontSize: scaleFontSize(15) }]}>
                  High-Contrast Mode (WCAG AAA)
                </Text>
              </View>
              <Text style={[styles.settingDesc, { color: theme.textSecondary, fontSize: scaleFontSize(12) }]}>
                Maximum visual contrast with pure blacks and vivid safety indicators.
              </Text>
            </View>
            <Switch
              value={settings.highContrast}
              onValueChange={() => handleToggle('highContrast', 'High Contrast Mode')}
              trackColor={{ false: '#334155', true: theme.primaryRed }}
              thumbColor="#FFFFFF"
              accessibilityLabel="Toggle High-Contrast Mode"
            />
          </View>

          {/* REDUCED MOTION */}
          <View style={[styles.settingRow, { backgroundColor: theme.cardBackground, borderColor: theme.cardBorder }]}>
            <View style={styles.settingTextContainer}>
              <View style={styles.rowLabelWithIcon}>
                <EyeOff size={18} color={theme.accentPurple} />
                <Text style={[styles.settingLabel, { color: theme.textPrimary, fontSize: scaleFontSize(15) }]}>
                  Reduced Motion
                </Text>
              </View>
              <Text style={[styles.settingDesc, { color: theme.textSecondary, fontSize: scaleFontSize(12) }]}>
                Disables flashing and pulsating animations for vestibular sensitivity.
              </Text>
            </View>
            <Switch
              value={settings.reducedMotion}
              onValueChange={() => handleToggle('reducedMotion', 'Reduced Motion')}
              trackColor={{ false: '#334155', true: theme.primaryRed }}
              thumbColor="#FFFFFF"
              accessibilityLabel="Toggle Reduced Motion"
            />
          </View>

          {/* SCREEN READER VOICE ANNOUNCEMENT */}
          <View style={[styles.settingRow, { backgroundColor: theme.cardBackground, borderColor: theme.cardBorder }]}>
            <View style={styles.settingTextContainer}>
              <View style={styles.rowLabelWithIcon}>
                <Volume2 size={18} color={theme.accentGreen} />
                <Text style={[styles.settingLabel, { color: theme.textPrimary, fontSize: scaleFontSize(15) }]}>
                  Spoken Safety Announcements
                </Text>
              </View>
              <Text style={[styles.settingDesc, { color: theme.textSecondary, fontSize: scaleFontSize(12) }]}>
                Automatically reads out critical emergency updates through device speaker.
              </Text>
            </View>
            <Switch
              value={settings.screenReaderVoiceAnnounce}
              onValueChange={() => handleToggle('screenReaderVoiceAnnounce', 'Spoken Safety Announcements')}
              trackColor={{ false: '#334155', true: theme.primaryRed }}
              thumbColor="#FFFFFF"
              accessibilityLabel="Toggle Spoken Safety Announcements"
            />
          </View>

          {/* LARGE TOUCH TARGETS */}
          <View style={[styles.settingRow, { backgroundColor: theme.cardBackground, borderColor: theme.cardBorder }]}>
            <View style={styles.settingTextContainer}>
              <View style={styles.rowLabelWithIcon}>
                <HandMetal size={18} color={theme.accentBlue} />
                <Text style={[styles.settingLabel, { color: theme.textPrimary, fontSize: scaleFontSize(15) }]}>
                  Large Touch Targets (56dp)
                </Text>
              </View>
              <Text style={[styles.settingDesc, { color: theme.textSecondary, fontSize: scaleFontSize(12) }]}>
                Enlarges all interactive SOS triggers and action buttons for easy motor access.
              </Text>
            </View>
            <Switch
              value={settings.largeTouchTargets}
              onValueChange={() => handleToggle('largeTouchTargets', 'Large Touch Targets')}
              trackColor={{ false: '#334155', true: theme.primaryRed }}
              thumbColor="#FFFFFF"
              accessibilityLabel="Toggle Large Touch Targets"
            />
          </View>

          {/* SIMPLE LANGUAGE MODE */}
          <View style={[styles.settingRow, { backgroundColor: theme.cardBackground, borderColor: theme.cardBorder }]}>
            <View style={styles.settingTextContainer}>
              <View style={styles.rowLabelWithIcon}>
                <ShieldCheck size={18} color={theme.primaryRed} />
                <Text style={[styles.settingLabel, { color: theme.textPrimary, fontSize: scaleFontSize(15) }]}>
                  Simple Language Mode
                </Text>
              </View>
              <Text style={[styles.settingDesc, { color: theme.textSecondary, fontSize: scaleFontSize(12) }]}>
                Presents emergency instructions in short, direct, and straightforward phrasing.
              </Text>
            </View>
            <Switch
              value={settings.simpleLanguageMode}
              onValueChange={() => handleToggle('simpleLanguageMode', 'Simple Language Mode')}
              trackColor={{ false: '#334155', true: theme.primaryRed }}
              thumbColor="#FFFFFF"
              accessibilityLabel="Toggle Simple Language Mode"
            />
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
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
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  title: {
    fontWeight: '700',
  },
  subtitle: {
    marginTop: 4,
  },
  closeButton: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 8,
  },
  scrollContent: {
    padding: 16,
    gap: 16,
  },
  sectionCard: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  sectionTitle: {
    fontWeight: '700',
  },
  sectionDesc: {
    marginBottom: 14,
    lineHeight: 18,
  },
  fontScaleRow: {
    flexDirection: 'column',
    gap: 8,
  },
  scaleButton: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scaleButtonText: {
    textAlign: 'center',
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  settingTextContainer: {
    flex: 1,
    paddingRight: 16,
  },
  rowLabelWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  settingLabel: {
    fontWeight: '600',
  },
  settingDesc: {
    lineHeight: 16,
  },
});
