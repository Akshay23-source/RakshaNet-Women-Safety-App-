/**
 * RAKSHANET LANGUAGE SELECTOR MODAL
 * 
 * Supports 13 Official Indian Languages:
 * English, Hindi, Kannada, Malayalam, Tamil, Telugu, Marathi,
 * Bengali, Gujarati, Punjabi, Urdu (RTL), Odia, Assamese.
 * 
 * Includes high-contrast, scalable fonts and screen-reader accessibility.
 */

import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  SafeAreaView,
  AccessibilityInfo
} from 'react-native';
import { Check, Circle } from 'lucide-react-native';
import { SupportedLanguage, LanguageMetadata } from '../types';
import { localizationService } from '../services/localizationService';
import { useAccessibility } from '../context/AccessibilityContext';

interface LanguageSelectorModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectLanguage?: (lang: SupportedLanguage) => void;
}

export const LanguageSelectorModal: React.FC<LanguageSelectorModalProps> = ({
  visible,
  onClose,
  onSelectLanguage
}) => {
  const { theme, scaleFontSize, announceToScreenReader } = useAccessibility();
  const languages = localizationService.getAllSupportedLanguages();
  const [currentLang, setCurrentLang] = useState<SupportedLanguage>(
    localizationService.getCurrentLanguage()
  );

  const handleSelect = async (lang: SupportedLanguage, nativeName: string) => {
    await localizationService.setLanguage(lang);
    setCurrentLang(lang);
    announceToScreenReader(`Language switched to ${nativeName}`);
    if (onSelectLanguage) {
      onSelectLanguage(lang);
    }
    onClose();
  };

  const renderItem = ({ item }: { item: LanguageMetadata }) => {
    const isSelected = item.code === currentLang;

    return (
      <TouchableOpacity
        style={[
          styles.languageCard,
          {
            backgroundColor: isSelected ? 'rgba(239, 68, 68, 0.15)' : theme.cardBackground,
            borderColor: isSelected ? theme.primaryRed : theme.cardBorder,
            minHeight: theme.buttonMinHeight
          }
        ]}
        onPress={() => handleSelect(item.code, item.nativeName)}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel={`${item.name}, ${item.nativeName}. Region: ${item.region}. ${isSelected ? 'Currently selected' : 'Tap to select'}`}
        accessibilityState={{ selected: isSelected }}
      >
        <View style={styles.langInfo}>
          <Text
            style={[
              styles.nativeName,
              {
                color: theme.textPrimary,
                fontSize: scaleFontSize(18)
              }
            ]}
          >
            {item.nativeName}
          </Text>
          <Text
            style={[
              styles.englishName,
              {
                color: theme.textSecondary,
                fontSize: scaleFontSize(13)
              }
            ]}
          >
            {item.name} ({item.region})
          </Text>
        </View>

        <View style={styles.indicatorContainer}>
          {item.isRTL && (
            <View style={styles.rtlBadge}>
              <Text style={styles.rtlBadgeText}>RTL</Text>
            </View>
          )}
          {isSelected ? (
            <Check size={22} color={theme.primaryRed} />
          ) : (
            <Circle size={20} color={theme.textMuted} />
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={onClose}>
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: theme.cardBorder }]}>
          <View>
            <Text
              style={[
                styles.title,
                {
                  color: theme.textPrimary,
                  fontSize: scaleFontSize(20)
                }
              ]}
              accessible={true}
              accessibilityRole="header"
            >
              {localizationService.t('select_language', 'Choose Your Language')}
            </Text>
            <Text
              style={[
                styles.subtitle,
                {
                  color: theme.textSecondary,
                  fontSize: scaleFontSize(13)
                }
              ]}
            >
              13 Official Indian Languages with Reviewed Safety Translations
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.closeButton, { minHeight: theme.buttonMinHeight, minWidth: theme.buttonMinHeight }]}
            onPress={onClose}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Close language selector"
          >
            <Text style={{ color: theme.textPrimary, fontSize: 20, fontWeight: '700' }}>✕</Text>
          </TouchableOpacity>
        </View>

        {/* Language List */}
        <FlatList
          data={languages}
          keyExtractor={(item) => item.code}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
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
  listContent: {
    padding: 16,
    gap: 12,
  },
  languageCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  langInfo: {
    flex: 1,
  },
  nativeName: {
    fontWeight: '700',
  },
  englishName: {
    marginTop: 2,
  },
  indicatorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rtlBadge: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  rtlBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
});
