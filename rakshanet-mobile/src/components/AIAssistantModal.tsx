import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Share,
  Alert,
  AccessibilityInfo,
} from 'react-native';
import {
  Shield,
  ShieldAlert,
  AlertTriangle,
  MapPin,
  Phone,
  PhoneCall,
  PhoneIncoming,
  Share2,
  Send,
  X,
  Sparkles,
  Info,
  ChevronRight,
  CheckCircle,
} from 'lucide-react-native';
import { Colors, Spacing, Radius } from '../theme';
import { useSafety } from '../context/SafetyContext';
import { rakshaAIService, rakshaAiService } from '../services/rakshaAiService';
import { localizationService } from '../services/localizationService';
import { useAccessibility } from '../context/AccessibilityContext';
import { SAFE_LOCATIONS_DATA } from '../services/safetyDataService';
import { EmergencyNumbers } from '../config';
import type {
  RakshaChatMessage,
  RakshaActionCard,
  RakshaActionType,
  SafetyLocation,
} from '../types';

interface AIAssistantModalProps {
  visible: boolean;
  onClose: () => void;
  onOpenThreatMode?: () => void;
  onNavigateToTab?: (tab: string) => void;
}

const INITIAL_MESSAGES: RakshaChatMessage[] = [
  {
    id: 'msg_welcome',
    sender: 'ai',
    text: 'I am RAKSHA AI, your emergency safety assistant. I prioritize your immediate physical security over conversation.\n\nTell me what is happening or select a safety situation below.',
    timestamp: 'Active Now',
    responsePayload: {
      intent: 'GENERAL_INFO',
      intentLabel: 'DEFENSIVE READINESS',
      confidence: 1.0,
      headline: '🛡️ RAKSHA AI ACTIVE DEFENSE',
      conciseMessage:
        'Safety actions are ready. Speak or choose a situation below for immediate defensive intervention.',
      actionCards: [
        {
          id: 'card_init_sos',
          type: 'START_SOS',
          title: 'Start Emergency SOS',
          subtitle: 'Sounds loud siren, records evidence & broadcasts live GPS',
          priority: 1,
          variant: 'critical',
          badge: 'EMERGENCY',
        },
        {
          id: 'card_init_safe',
          type: 'FIND_SAFE_PLACE',
          title: 'Find Nearest Safe Haven',
          subtitle: 'Police stations, 24/7 stays, verified havens & hospitals',
          priority: 2,
          variant: 'primary',
        },
        {
          id: 'card_init_threat',
          type: 'ACTIVATE_THREAT_MODE',
          title: 'Activate Threat Mode',
          subtitle: 'Discreet interface if someone is following or watching you',
          priority: 3,
          variant: 'warning',
        },
      ],
    },
  },
];

const PRELOADED_PROMPTS = [
  'I feel unsafe',
  'Someone is following me',
  'I need help',
  'How to break a wrist grab?',
  'Online blackmail or photo morphed',
  'Domestic abuse help and Sakhi center',
  'What is a Zero FIR under law?',
  'Pepper spray in eyes first aid',
  'Safe night commute checks'
];

export const AIAssistantModal: React.FC<AIAssistantModalProps> = ({
  visible,
  onClose,
  onOpenThreatMode,
  onNavigateToTab,
}) => {
  const {
    currentLocation,
    contacts,
    triggerSOS,
    activateThreatMode,
    scheduleFakeCall,
    callEmergencyNumber,
  } = useSafety();

  const { theme, scaleFontSize, announceToScreenReader } = useAccessibility();

  const [messages, setMessages] = useState<RakshaChatMessage[]>(INITIAL_MESSAGES);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [safeHavensModalVisible, setSafeHavensModalVisible] = useState(false);

  const scrollViewRef = useRef<any>(null);

  useEffect(() => {
    if (visible) {
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 300);
    }
  }, [visible, messages]);

  const primaryContact = contacts.find((c) => c.isPrimary) || contacts[0];

  const handleSend = (overrideText?: string) => {
    const textToSend = overrideText || inputText;
    if (!textToSend.trim()) return;

    const userMessage: RakshaChatMessage = {
      id: `usr_${Date.now()}`,
      sender: 'user',
      text: textToSend.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMessage]);
    if (!overrideText) setInputText('');
    setIsTyping(true);

    // AI classification & action generation
    setTimeout(() => {
      const response = rakshaAiService.generateResponse(
        textToSend,
        primaryContact?.name
      );

      const aiMessage: RakshaChatMessage = {
        id: `ai_${Date.now()}`,
        sender: 'ai',
        text: response.conciseMessage,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        responsePayload: response,
      };

      setMessages((prev) => [...prev, aiMessage]);
      setIsTyping(false);
    }, 350);
  };

  // ─── ACTION CARD HANDLERS ─────────────────────────────────────────────────

  const handleExecuteAction = async (card: RakshaActionCard) => {
    switch (card.type) {
      case 'START_SOS': {
        Alert.alert(
          '🚨 Confirm Emergency SOS',
          'This will sound the emergency alarm siren, begin background evidence recording, and broadcast your live location.',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Trigger SOS Now',
              style: 'destructive',
              onPress: async () => {
                await triggerSOS('EMERGENCY');
                onClose();
              },
            },
          ]
        );
        break;
      }

      case 'FIND_SAFE_PLACE': {
        setSafeHavensModalVisible(true);
        break;
      }

      case 'SHARE_LOCATION': {
        const lat = currentLocation?.latitude ?? (currentLocation as any)?.lat;
        const lng = currentLocation?.longitude ?? (currentLocation as any)?.lng;
        const mapsLink =
          lat && lng
            ? `https://maps.google.com/?q=${lat},${lng}`
            : 'GPS location pending';

        const shareMessage = `EMERGENCY LOCATION NOTICE:\nI need assistance. My current location is:\n${mapsLink}\n(Shared via RakshaNet Women Safety App)`;

        try {
          await Share.share({
            message: shareMessage,
            title: 'RakshaNet Emergency Location',
          });
        } catch (error) {
          Alert.alert('Sharing Notice', 'Unable to open share sheet on this device.');
        }
        break;
      }

      case 'CONTACT_TRUSTED': {
        if (!primaryContact?.phone) {
          Alert.alert(
            'No Trusted Contacts',
            'You have not added any emergency contacts yet. Please configure contacts in your profile.',
            [
              { text: 'Close', style: 'cancel' },
              {
                text: 'Add Contact',
                onPress: () => {
                  onClose();
                  onNavigateToTab?.('profile');
                },
              },
            ]
          );
          return;
        }

        Alert.alert(
          `Call ${primaryContact.name}?`,
          `This will dial ${primaryContact.phone} directly.`,
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Call Now',
              onPress: () => {
                callEmergencyNumber(primaryContact.phone);
              },
            },
          ]
        );
        break;
      }

      case 'CALL_EMERGENCY': {
        const phone = card.phone || EmergencyNumbers.nationalEmergency;
        Alert.alert(
          `Call Emergency Services (${phone})?`,
          `Notice: RakshaNet connects you via your phone dialer. Real-time external automated police dispatch is not connected.\n\nDo you want to dial ${phone} now?`,
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: `Dial ${phone}`,
              style: 'destructive',
              onPress: () => {
                callEmergencyNumber(phone);
              },
            },
          ]
        );
        break;
      }

      case 'ACTIVATE_THREAT_MODE': {
        await activateThreatMode();
        onClose();
        if (onOpenThreatMode) {
          onOpenThreatMode();
        }
        break;
      }

      case 'TRIGGER_FAKE_CALL': {
        scheduleFakeCall({
          callerName: 'Mom',
          callerInitials: 'M',
          avatarColor: Colors.infoBlue,
          phoneDisplay: '+91 98765 43210',
          delaySeconds: 1, // trigger almost immediately
          audioScenario: null,
          repeatRinging: false,
        });
        onClose();
        break;
      }
    }
  };

  const getActionCardIcon = (type: RakshaActionType, color: string) => {
    switch (type) {
      case 'START_SOS':
        return <AlertTriangle size={18} color={color} />;
      case 'FIND_SAFE_PLACE':
        return <MapPin size={18} color={color} />;
      case 'SHARE_LOCATION':
        return <Share2 size={18} color={color} />;
      case 'CONTACT_TRUSTED':
        return <PhoneCall size={18} color={color} />;
      case 'CALL_EMERGENCY':
        return <Phone size={18} color={color} />;
      case 'ACTIVATE_THREAT_MODE':
        return <ShieldAlert size={18} color={color} />;
      case 'TRIGGER_FAKE_CALL':
        return <PhoneIncoming size={18} color={color} />;
    }
  };

  const getVariantStyles = (variant: RakshaActionCard['variant']) => {
    switch (variant) {
      case 'critical':
        return {
          cardBg: 'rgba(239, 68, 68, 0.12)',
          borderColor: Colors.emergencyRed,
          textColor: Colors.emergencyRed,
          badgeBg: Colors.emergencyRed,
          iconColor: Colors.emergencyRed,
        };
      case 'warning':
        return {
          cardBg: 'rgba(245, 158, 11, 0.12)',
          borderColor: Colors.warningAmber,
          textColor: Colors.warningAmber,
          badgeBg: Colors.warningAmber,
          iconColor: Colors.warningAmber,
        };
      case 'accent':
        return {
          cardBg: 'rgba(139, 92, 246, 0.12)',
          borderColor: Colors.purpleAccent,
          textColor: Colors.purpleAccent,
          badgeBg: Colors.purpleAccent,
          iconColor: Colors.purpleAccent,
        };
      case 'primary':
      default:
        return {
          cardBg: 'rgba(59, 130, 246, 0.12)',
          borderColor: Colors.infoBlue,
          textColor: Colors.infoBlue,
          badgeBg: Colors.infoBlue,
          iconColor: Colors.infoBlue,
        };
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={[styles.sheet, { backgroundColor: theme.cardBackground }]}>
          {/* Header */}
          <View style={[styles.header, { borderBottomColor: theme.cardBorder }]}>
            <View style={styles.headerRow}>
              <View style={styles.aiBadge}>
                <Shield size={18} color={Colors.textLight} />
              </View>
              <View>
                <View style={styles.titleBadgeRow}>
                  <Text style={[styles.title, { color: theme.textPrimary, fontSize: scaleFontSize(16) }]}>RAKSHA AI</Text>
                  <View style={styles.activeTag}>
                    <Text style={styles.activeTagText}>ACTION ENGINE</Text>
                  </View>
                </View>
                <Text style={[styles.subtitle, { color: theme.textSecondary, fontSize: scaleFontSize(12) }]}>
                  {localizationService.t('sos_active_button', 'Action-Oriented Emergency Safety Assistant')}
                </Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={[styles.closeBtn, { minHeight: theme.buttonMinHeight, minWidth: theme.buttonMinHeight }]} hitSlop={{ top: 10, right: 10, bottom: 10, left: 10 }} accessible={true} accessibilityLabel="Close AI assistant">
              <X size={20} color={theme.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* PERMANENT TOP EMERGENCY PRIORITY BAR (Strict Rule: Immediate 112 & SOS Access with zero latency) */}
          <View
            style={[styles.emergencyPriorityBar, { backgroundColor: theme.primaryRed }]}
            accessible={true}
            accessibilityRole="toolbar"
            accessibilityLabel="Emergency Priority Quick Actions"
          >
            <View style={styles.priorityBarTextContainer}>
              <Text style={styles.priorityBarTitle}>🚨 EMERGENCY PRIORITY</Text>
              <Text style={styles.priorityBarSubtitle}>Instant response - no waiting for chat</Text>
            </View>
            <View style={styles.priorityBarActions}>
              <TouchableOpacity
                style={[styles.priorityCallBtn, { minHeight: theme.buttonMinHeight }]}
                onPress={() => callEmergencyNumber('112')}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Direct Call 112 National Emergency"
              >
                <Phone size={14} color="#FFFFFF" />
                <Text style={styles.priorityCallText}>112</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.prioritySOSBtn, { minHeight: theme.buttonMinHeight }]}
                onPress={async () => {
                  announceToScreenReader('SOS Triggered');
                  await triggerSOS('EMERGENCY');
                  onClose();
                }}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Trigger Immediate Emergency SOS"
              >
                <Text style={styles.prioritySOSText}>SOS</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Quick Emergency Prompts Carousel */}
          <View style={styles.promptsContainer}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.promptsRow}>
              {PRELOADED_PROMPTS.map((prompt) => (
                <TouchableOpacity
                  key={prompt}
                  style={[
                    styles.promptPill,
                    (prompt.includes('unsafe') || prompt.includes('following') || prompt.includes('help')) &&
                      styles.promptPillUrgent,
                  ]}
                  onPress={() => handleSend(prompt)}
                  activeOpacity={0.75}
                >
                  <Text
                    style={[
                      styles.promptText,
                      (prompt.includes('unsafe') || prompt.includes('following') || prompt.includes('help')) &&
                        styles.promptTextUrgent,
                    ]}
                  >
                    {prompt}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Chat & Action Cards Area */}
          <ScrollView
            ref={scrollViewRef}
            style={styles.chatArea}
            contentContainerStyle={styles.chatContentContainer}
            keyboardShouldPersistTaps="handled"
          >
            {messages.map((m) => {
              if (m.sender === 'user') {
                return (
                  <View key={m.id} style={styles.userBubbleWrapper}>
                    <View style={styles.userBubble}>
                      <Text style={styles.userMessageText}>{m.text}</Text>
                    </View>
                    <Text style={styles.timestampText}>{m.timestamp}</Text>
                  </View>
                );
              }

              // AI Response with Intent & Action Cards
              const payload = m.responsePayload;
              const isUrgent =
                payload?.intent === 'EMERGENCY' || payload?.intent === 'HIGH_CONCERN';

              return (
                <View key={m.id} style={styles.aiResponseBlock}>
                  {/* Intent Header Tag */}
                  {payload && (
                    <View style={styles.intentHeaderRow}>
                      <View
                        style={[
                          styles.intentPill,
                          payload.intent === 'EMERGENCY'
                            ? styles.intentEmergency
                            : payload.intent === 'HIGH_CONCERN'
                            ? styles.intentConcern
                            : styles.intentAdvice,
                        ]}
                      >
                        {payload.intent === 'EMERGENCY' ? (
                          <AlertTriangle size={12} color={Colors.textLight} />
                        ) : payload.intent === 'HIGH_CONCERN' ? (
                          <ShieldAlert size={12} color={Colors.textLight} />
                        ) : (
                          <CheckCircle size={12} color={Colors.textLight} />
                        )}
                        <Text style={styles.intentLabelText}>{payload.intentLabel}</Text>
                      </View>
                      <Text style={styles.timestampText}>{m.timestamp}</Text>
                    </View>
                  )}

                  {/* Message Bubble */}
                  <View
                    style={[
                      styles.aiBubble,
                      isUrgent && styles.aiBubbleUrgent,
                    ]}
                  >
                    {payload?.headline && (
                      <Text style={[styles.headlineText, isUrgent && styles.headlineUrgent]}>
                        {payload.headline}
                      </Text>
                    )}
                    <Text style={styles.aiMessageText}>{m.text}</Text>

                    {/* Compact Advisory Steps */}
                    {payload?.advisorySteps && payload.advisorySteps.length > 0 && (
                      <View style={styles.advisoryBox}>
                        {payload.advisorySteps.map((step, idx) => (
                          <View key={idx} style={styles.advisoryStepRow}>
                            <Text style={styles.advisoryBullet}>•</Text>
                            <Text style={styles.advisoryText}>{step}</Text>
                          </View>
                        ))}
                      </View>
                    )}

                    {/* Transparent Integration Disclaimer */}
                    {payload?.integrationDisclaimer && (
                      <View style={styles.disclaimerRow}>
                        <Info size={11} color={Colors.textMuted} />
                        <Text style={styles.disclaimerText}>
                          {payload.integrationDisclaimer}
                        </Text>
                      </View>
                    )}
                  </View>

                  {/* Immediate Action Cards Grid */}
                  {payload?.actionCards && payload.actionCards.length > 0 && (
                    <View style={styles.actionCardsContainer}>
                      <Text style={styles.actionCardsHeader}>
                        {isUrgent ? '⚡ IMMEDIATE SAFETY ACTIONS:' : 'RECOMMENDED ACTIONS:'}
                      </Text>
                      {payload.actionCards.map((card) => {
                        const styleConfig = getVariantStyles(card.variant);

                        return (
                          <TouchableOpacity
                            key={card.id}
                            style={[
                              styles.actionCard,
                              {
                                backgroundColor: styleConfig.cardBg,
                                borderColor: styleConfig.borderColor,
                              },
                            ]}
                            onPress={() => handleExecuteAction(card)}
                            activeOpacity={0.8}
                          >
                            <View style={styles.actionCardTop}>
                              <View
                                style={[
                                  styles.actionIconBox,
                                  { backgroundColor: styleConfig.borderColor + '26' },
                                ]}
                              >
                                {getActionCardIcon(card.type, styleConfig.iconColor)}
                              </View>

                              <View style={styles.actionCardTextContainer}>
                                <View style={styles.actionCardTitleRow}>
                                  <Text style={styles.actionCardTitle}>
                                    {card.title}
                                  </Text>
                                  {card.badge && (
                                    <View
                                      style={[
                                        styles.actionBadge,
                                        { backgroundColor: styleConfig.badgeBg },
                                      ]}
                                    >
                                      <Text style={styles.actionBadgeText}>
                                        {card.badge}
                                      </Text>
                                    </View>
                                  )}
                                </View>
                                <Text style={styles.actionCardSubtitle}>
                                  {card.subtitle}
                                </Text>
                              </View>

                              <View style={styles.actionArrow}>
                                <ChevronRight size={18} color={styleConfig.borderColor} />
                              </View>
                            </View>

                            {card.integrationNotice && (
                              <Text style={styles.integrationNoticeText}>
                                {card.integrationNotice}
                              </Text>
                            )}
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  )}
                </View>
              );
            })}

            {isTyping && (
              <View style={styles.typingIndicator}>
                <Sparkles size={14} color={Colors.warningAmber} />
                <Text style={styles.typingText}>RAKSHA AI analyzing safety priorities...</Text>
              </View>
            )}
          </ScrollView>

          {/* Input Bar */}
          <View style={styles.inputContainer}>
            <View style={styles.inputRow}>
              <TextInput
                style={styles.inputField}
                value={inputText}
                onChangeText={setInputText}
                placeholder="Describe situation (e.g. 'I feel unsafe', 'someone following me')..."
                placeholderTextColor={Colors.textMuted}
                returnKeyType="send"
                onSubmitEditing={() => handleSend()}
              />
              <TouchableOpacity
                style={[styles.sendBtn, !inputText.trim() && styles.sendBtnDisabled]}
                onPress={() => handleSend()}
                disabled={!inputText.trim()}
                activeOpacity={0.8}
              >
                <Send size={16} color={Colors.textLight} />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>

      {/* Safe Havens Quick Modal */}
      <Modal visible={safeHavensModalVisible} animationType="fade" transparent>
        <View style={styles.safeModalOverlay}>
          <View style={styles.safeModalContent}>
            <View style={styles.safeModalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <MapPin size={20} color={Colors.safeGreen} />
                <Text style={styles.safeModalTitle}>Verified Safe Havens Nearby</Text>
              </View>
              <TouchableOpacity onPress={() => setSafeHavensModalVisible(false)}>
                <X size={20} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 380 }}>
              {SAFE_LOCATIONS_DATA.map((loc: SafetyLocation) => (
                <View key={loc.id} style={styles.safeLocationCard}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.safeLocationName}>{loc.name}</Text>
                    <Text style={styles.safeLocationAddress}>{loc.address}</Text>
                    <View style={styles.safeLocationDetailsRow}>
                      <Text style={styles.safeLocationDistance}>📍 {loc.distanceKm} km away</Text>
                      {loc.isOpen24Hours && (
                        <Text style={styles.safeLocationOpenBadge}>24/7 OPEN</Text>
                      )}
                    </View>
                  </View>
                  <TouchableOpacity
                    style={styles.callLocationBtn}
                    onPress={() => {
                      callEmergencyNumber(loc.phone);
                    }}
                  >
                    <Phone size={14} color={Colors.textLight} />
                    <Text style={styles.callLocationBtnText}>Call</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>

            <TouchableOpacity
              style={styles.closeSafeModalBtn}
              onPress={() => setSafeHavensModalVisible(false)}
            >
              <Text style={styles.closeSafeModalBtnText}>Close Safe Havens</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.78)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.surfaceDark,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingTop: Spacing.md,
    height: '88%',
    display: 'flex',
  },
  emergencyPriorityBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#B91C1C',
  },
  priorityBarTextContainer: {
    flex: 1,
  },
  priorityBarTitle: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 13,
    letterSpacing: 0.5,
  },
  priorityBarSubtitle: {
    color: '#FEE2E2',
    fontSize: 11,
    marginTop: 1,
  },
  priorityBarActions: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  priorityCallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  priorityCallText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 12,
  },
  prioritySOSBtn: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  prioritySOSText: {
    color: '#EF4444',
    fontWeight: '900',
    fontSize: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  aiBadge: {
    width: 38,
    height: 38,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: '900',
    color: Colors.textLight,
    letterSpacing: 0.5,
  },
  activeTag: {
    backgroundColor: 'rgba(239, 68, 68, 0.25)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.5)',
  },
  activeTagText: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.emergencyRed,
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
  },
  promptsContainer: {
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  promptsRow: {
    paddingHorizontal: Spacing.md,
    gap: 8,
  },
  promptPill: {
    backgroundColor: Colors.surfaceCard,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  promptPillUrgent: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderColor: 'rgba(245, 158, 11, 0.45)',
  },
  promptText: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  promptTextUrgent: {
    color: Colors.warningAmber,
    fontWeight: '700',
  },
  chatArea: {
    flex: 1,
    paddingHorizontal: Spacing.md,
  },
  chatContentContainer: {
    paddingVertical: Spacing.md,
    paddingBottom: 24,
  },
  userBubbleWrapper: {
    alignSelf: 'flex-end',
    maxWidth: '85%',
    marginBottom: 14,
    alignItems: 'flex-end',
  },
  userBubble: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    borderBottomRightRadius: 2,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  userMessageText: {
    color: Colors.textLight,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 19,
  },
  timestampText: {
    fontSize: 10,
    color: Colors.textMuted,
    marginTop: 3,
  },
  aiResponseBlock: {
    marginBottom: 18,
  },
  intentHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  intentPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.sm,
  },
  intentEmergency: {
    backgroundColor: Colors.emergencyRed,
  },
  intentConcern: {
    backgroundColor: Colors.warningAmber,
  },
  intentAdvice: {
    backgroundColor: Colors.infoBlue,
  },
  intentLabelText: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textLight,
    letterSpacing: 0.5,
  },
  aiBubble: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  aiBubbleUrgent: {
    borderColor: 'rgba(239, 68, 68, 0.4)',
    backgroundColor: 'rgba(30, 41, 59, 0.95)',
  },
  headlineText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textLight,
    marginBottom: 6,
    letterSpacing: 0.3,
  },
  headlineUrgent: {
    color: Colors.warningAmber,
  },
  aiMessageText: {
    fontSize: 13,
    lineHeight: 19,
    color: Colors.textLight,
  },
  advisoryBox: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
  },
  advisoryStepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginBottom: 4,
  },
  advisoryBullet: {
    fontSize: 13,
    color: Colors.safeGreen,
    fontWeight: '800',
  },
  advisoryText: {
    flex: 1,
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 17,
  },
  disclaimerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 8,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
  },
  disclaimerText: {
    fontSize: 10,
    color: Colors.textMuted,
    flex: 1,
    lineHeight: 14,
  },
  actionCardsContainer: {
    marginTop: 10,
    gap: 8,
  },
  actionCardsHeader: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textSecondary,
    letterSpacing: 0.5,
    marginBottom: 2,
    marginLeft: 2,
  },
  actionCard: {
    borderRadius: Radius.md,
    borderWidth: 1.5,
    padding: Spacing.sm + 4,
    gap: 4,
  },
  actionCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  actionIconBox: {
    width: 38,
    height: 38,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionCardTextContainer: {
    flex: 1,
  },
  actionCardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  actionCardTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textLight,
  },
  actionBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  actionBadgeText: {
    fontSize: 8,
    fontWeight: '800',
    color: Colors.textLight,
    letterSpacing: 0.4,
  },
  actionCardSubtitle: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  actionArrow: {
    paddingLeft: 4,
  },
  integrationNoticeText: {
    fontSize: 9,
    color: Colors.textMuted,
    fontStyle: 'italic',
    marginTop: 2,
  },
  typingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
  },
  typingText: {
    fontSize: 12,
    color: Colors.warningAmber,
    fontStyle: 'italic',
  },
  inputContainer: {
    padding: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    backgroundColor: Colors.surfaceDark,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  inputField: {
    flex: 1,
    color: Colors.textLight,
    fontSize: 13,
    paddingVertical: 8,
  },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: Radius.sm,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.4,
  },
  // Safe Havens Modal
  safeModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    padding: Spacing.md,
  },
  safeModalContent: {
    backgroundColor: Colors.surfaceDark,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  safeModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
    marginBottom: Spacing.sm,
  },
  safeModalTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textLight,
  },
  safeLocationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.md,
    padding: Spacing.sm + 4,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  safeLocationName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textLight,
  },
  safeLocationAddress: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  safeLocationDetailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
  safeLocationDistance: {
    fontSize: 11,
    color: Colors.infoBlue,
    fontWeight: '600',
  },
  safeLocationOpenBadge: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.safeGreen,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 3,
  },
  callLocationBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.safeGreen,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.sm,
    marginLeft: 8,
  },
  callLocationBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textLight,
  },
  closeSafeModalBtn: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.md,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  closeSafeModalBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
});
