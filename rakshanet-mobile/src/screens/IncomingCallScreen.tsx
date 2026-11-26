/**
 * IncomingCallScreen.tsx
 *
 * Full-screen incoming call simulation UI.
 * Rendered as a Modal overlay from App.tsx.
 *
 * CRITICAL DESIGN RULES:
 *   - A small "SIMULATED CALL" label is always visible.
 *   - The decline/end button is always prominent and accessible.
 *   - No real phone call is made at any point.
 *   - The UI is intentionally designed to look like a typical incoming
 *     call screen so it is convincing to bystanders (the safety use case),
 *     while always clearly marking simulation for the user themselves.
 *   - Emergency exit: a discreet "Real Emergency? Call 112" link is present.
 */

import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Vibration,
  Linking,
  Platform,
} from 'react-native';
import { Phone, PhoneOff, AlertTriangle } from 'lucide-react-native';
import { Colors, Spacing, Radius } from '../theme';
import { useSafety } from '../context/SafetyContext';
import type { FakeCallSession } from '../types';

// ─── Animated Ring ────────────────────────────────────────────────────────────

const PulseRing: React.FC<{ color: string; delay: number }> = ({ color, delay }) => {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(anim, { toValue: 1, duration: 1200, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0, duration: 0, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [anim, delay]);

  const scale = anim.interpolate({ inputRange: [0, 1], outputRange: [1, 2.2] });
  const opacity = anim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.5, 0.15, 0] });

  return (
    <Animated.View
      style={[
        styles.pulseRing,
        { borderColor: color, transform: [{ scale }], opacity },
      ]}
    />
  );
};

// ─── Call Timer ───────────────────────────────────────────────────────────────

const CallTimer: React.FC<{ startedAt?: string }> = ({ startedAt }) => {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const start = startedAt ? new Date(startedAt).getTime() : Date.now();
    const id = setInterval(() => setElapsed(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(id);
  }, [startedAt]);

  const mins = Math.floor(elapsed / 60).toString().padStart(2, '0');
  const secs = (elapsed % 60).toString().padStart(2, '0');
  return <Text style={styles.callTimer}>{mins}:{secs}</Text>;
};

// ─── Main Component ───────────────────────────────────────────────────────────

interface IncomingCallScreenProps {
  session: FakeCallSession;
}

export const IncomingCallScreen: React.FC<IncomingCallScreenProps> = ({ session }) => {
  const { answerFakeCall, endFakeCall } = useSafety();
  const { config, phase } = session;

  const slideUp = useRef(new Animated.Value(60)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const isRinging = phase === 'RINGING';
  const isActive = phase === 'ACTIVE';

  // Entrance animation
  useEffect(() => {
    Animated.parallel([
      Animated.timing(slideUp, { toValue: 0, duration: 350, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 1, duration: 350, useNativeDriver: true }),
    ]).start();
  }, [slideUp, opacity]);

  // Vibration pattern while ringing
  useEffect(() => {
    if (!isRinging) return;
    // Vibrate: on 400ms, off 200ms, repeat
    const PATTERN = [0, 400, 200, 400, 200, 400];
    if (Platform.OS === 'android') {
      Vibration.vibrate(PATTERN, true);
    }
    return () => Vibration.cancel();
  }, [isRinging]);

  const handleDecline = useCallback(() => {
    Vibration.cancel();
    endFakeCall();
  }, [endFakeCall]);

  const handleAnswer = useCallback(() => {
    Vibration.cancel();
    answerFakeCall();
  }, [answerFakeCall]);

  const handleRealEmergency = useCallback(() => {
    Vibration.cancel();
    endFakeCall();
    Linking.openURL('tel:112');
  }, [endFakeCall]);

  return (
    <Animated.View style={[styles.root, { opacity, transform: [{ translateY: slideUp }] }]}>
      {/* ── Background gradient simulation ── */}
      <View style={styles.bgTop} />
      <View style={styles.bgBottom} />

      {/* ── SIMULATED label — always visible to user ── */}
      <View style={styles.simBadge}>
        <Text style={styles.simBadgeText}>SIMULATED CALL</Text>
      </View>

      {/* ── Caller info ── */}
      <View style={styles.callerSection}>
        <Text style={styles.callStatus}>
          {isRinging ? 'RakshaNet — Incoming Call' : isActive ? 'RakshaNet — Call Connected' : 'Ending…'}
        </Text>

        {/* Avatar with pulse rings while ringing */}
        <View style={styles.avatarWrapper}>
          {isRinging && (
            <>
              <PulseRing color={config.avatarColor} delay={0} />
              <PulseRing color={config.avatarColor} delay={400} />
              <PulseRing color={config.avatarColor} delay={800} />
            </>
          )}
          <View style={[styles.avatar, { backgroundColor: `${config.avatarColor}30`, borderColor: config.avatarColor }]}>
            <Text style={[styles.avatarText, { color: config.avatarColor }]}>
              {config.callerInitials}
            </Text>
          </View>
        </View>

        <Text style={styles.callerName}>{config.callerName}</Text>
        <Text style={styles.callerPhone}>{config.phoneDisplay}</Text>

        {isActive && <CallTimer startedAt={session.answeredAt} />}
        {isRinging && (
          <Text style={styles.ringingLabel}>Ringing…</Text>
        )}
      </View>

      {/* ── Action buttons ── */}
      <View style={styles.actionsSection}>
        {isRinging ? (
          <View style={styles.ringtoneActions}>
            {/* Decline */}
            <View style={styles.callActionWrapper}>
              <TouchableOpacity
                style={[styles.callActionBtn, styles.declineBtn]}
                onPress={handleDecline}
                activeOpacity={0.85}
              >
                <PhoneOff size={30} color={Colors.textLight} />
              </TouchableOpacity>
              <Text style={styles.callActionLabel}>Decline</Text>
            </View>

            {/* Answer */}
            <View style={styles.callActionWrapper}>
              <TouchableOpacity
                style={[styles.callActionBtn, styles.answerBtn]}
                onPress={handleAnswer}
                activeOpacity={0.85}
              >
                <Phone size={30} color={Colors.textLight} />
              </TouchableOpacity>
              <Text style={styles.callActionLabel}>Answer</Text>
            </View>
          </View>
        ) : isActive ? (
          <View style={styles.activeActions}>
            {/* End call */}
            <View style={styles.callActionWrapper}>
              <TouchableOpacity
                style={[styles.callActionBtn, styles.declineBtn, styles.endCallBtn]}
                onPress={handleDecline}
                activeOpacity={0.85}
              >
                <PhoneOff size={30} color={Colors.textLight} />
              </TouchableOpacity>
              <Text style={styles.callActionLabel}>End Call</Text>
            </View>
          </View>
        ) : null}

        {/* Real Emergency exit — always accessible */}
        <TouchableOpacity style={styles.realEmergencyBtn} onPress={handleRealEmergency} activeOpacity={0.8}>
          <AlertTriangle size={13} color={Colors.emergencyRed} />
          <Text style={styles.realEmergencyText}>Real emergency? Call 112 now</Text>
        </TouchableOpacity>

        {/* Exit simulation */}
        <TouchableOpacity style={styles.exitSimBtn} onPress={handleDecline} activeOpacity={0.8}>
          <Text style={styles.exitSimText}>Exit Simulation</Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
};

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0C111D',
    position: 'relative',
  },
  bgTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '55%',
    backgroundColor: '#0F1A2E',
  },
  bgBottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '45%',
    backgroundColor: '#080D18',
  },

  // Simulation badge — always visible
  simBadge: {
    position: 'absolute',
    top: 54,
    alignSelf: 'center',
    backgroundColor: 'rgba(99,102,241,0.2)',
    borderRadius: Radius.full,
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: 'rgba(99,102,241,0.4)',
    zIndex: 10,
  },
  simBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#818CF8',
    letterSpacing: 1.5,
  },

  // Caller section
  callerSection: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 100,
    gap: 10,
  },
  callStatus: {
    fontSize: 11,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.45)',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  avatarWrapper: {
    width: 120,
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 10,
  },
  pulseRing: {
    position: 'absolute',
    width: 110,
    height: 110,
    borderRadius: 55,
    borderWidth: 2,
  },
  avatar: {
    width: 110,
    height: 110,
    borderRadius: 55,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
  },
  avatarText: {
    fontSize: 46,
    fontWeight: '900',
  },
  callerName: {
    fontSize: 30,
    fontWeight: '800',
    color: Colors.textLight,
    marginTop: 4,
  },
  callerPhone: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.5)',
    marginTop: 2,
  },
  ringingLabel: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.4)',
    marginTop: 4,
  },
  callTimer: {
    fontSize: 20,
    fontWeight: '300',
    color: Colors.safeGreen,
    marginTop: 4,
    letterSpacing: 2,
  },

  // Action buttons
  actionsSection: {
    paddingBottom: 60,
    paddingHorizontal: Spacing.xl ?? 28,
    alignItems: 'center',
    gap: 16,
  },
  ringtoneActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginBottom: 8,
  },
  activeActions: {
    alignItems: 'center',
    marginBottom: 8,
  },
  callActionWrapper: {
    alignItems: 'center',
    gap: 10,
  },
  callActionBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 8,
  },
  declineBtn: {
    backgroundColor: Colors.emergencyRed,
    shadowColor: Colors.emergencyRed,
  },
  answerBtn: {
    backgroundColor: Colors.safeGreen,
    shadowColor: Colors.safeGreen,
  },
  endCallBtn: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  callActionLabel: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.6)',
    fontWeight: '600',
  },

  // Safety exits
  realEmergencyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(239,68,68,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.3)',
  },
  realEmergencyText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.emergencyRed,
  },
  exitSimBtn: {
    paddingVertical: 6,
  },
  exitSimText: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.3)',
    textDecorationLine: 'underline',
  },
});

