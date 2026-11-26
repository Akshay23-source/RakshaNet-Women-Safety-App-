import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Easing } from 'react-native';
import { AlertTriangle, Radio } from 'lucide-react-native';
import { Colors } from '../theme';

interface SOSBigButtonProps {
  isActive: boolean;
  onPress: () => void;
  onResolve?: () => void;
}

export const SOSBigButton: React.FC<SOSBigButtonProps> = ({ isActive, onPress, onResolve }) => {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const ringScale1 = useRef(new Animated.Value(1)).current;
  const ringScale2 = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (isActive) {
      // Loop pulse animation
      const pulseLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.06,
            duration: 800,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 800,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      );

      const ringLoop = Animated.loop(
        Animated.parallel([
          Animated.sequence([
            Animated.timing(ringScale1, {
              toValue: 1.35,
              duration: 1600,
              easing: Easing.out(Easing.ease),
              useNativeDriver: true,
            }),
            Animated.timing(ringScale1, {
              toValue: 1,
              duration: 0,
              useNativeDriver: true,
            }),
          ]),
          Animated.sequence([
            Animated.delay(500),
            Animated.timing(ringScale2, {
              toValue: 1.5,
              duration: 1600,
              easing: Easing.out(Easing.ease),
              useNativeDriver: true,
            }),
            Animated.timing(ringScale2, {
              toValue: 1,
              duration: 0,
              useNativeDriver: true,
            }),
          ]),
        ])
      );

      pulseLoop.start();
      ringLoop.start();

      return () => {
        pulseLoop.stop();
        ringLoop.stop();
        pulseAnim.setValue(1);
        ringScale1.setValue(1);
        ringScale2.setValue(1);
      };
    } else {
      pulseAnim.setValue(1);
      ringScale1.setValue(1);
      ringScale2.setValue(1);
    }
  }, [isActive]);

  return (
    <View style={styles.wrapper}>
      {/* Outer Ping Rings when Active */}
      {isActive && (
        <>
          <Animated.View
            style={[
              styles.pingRing,
              {
                transform: [{ scale: ringScale2 }],
                opacity: 0.25,
              },
            ]}
          />
          <Animated.View
            style={[
              styles.pingRing,
              {
                transform: [{ scale: ringScale1 }],
                opacity: 0.4,
              },
            ]}
          />
        </>
      )}

      {/* Main Core SOS Button */}
      <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
        <TouchableOpacity
          style={[styles.button, isActive ? styles.buttonActive : styles.buttonInactive]}
          onPress={isActive ? onResolve : onPress}
          activeOpacity={0.88}
        >
          <View style={styles.innerGlow}>
            {isActive ? (
              <>
                <Radio size={42} color={Colors.textLight} />
                <Text style={styles.activeTitle}>SOS ACTIVE</Text>
                <Text style={styles.activeSub}>Tap to Mark Safe</Text>
              </>
            ) : (
              <>
                <AlertTriangle size={48} color={Colors.textLight} />
                <Text style={styles.sosText}>SOS</Text>
                <Text style={styles.sosSub}>Tap for Emergency</Text>
              </>
            )}
          </View>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    position: 'relative',
  },
  pingRing: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: Colors.emergencyRed,
  },
  button: {
    width: 190,
    height: 190,
    borderRadius: 95,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 12,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 18,
  },
  buttonInactive: {
    backgroundColor: Colors.primary,
    shadowColor: Colors.primary,
    borderWidth: 4,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  buttonActive: {
    backgroundColor: Colors.emergencyRed,
    shadowColor: Colors.emergencyRed,
    borderWidth: 5,
    borderColor: '#FFFFFF',
  },
  innerGlow: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  sosText: {
    fontSize: 34,
    fontWeight: '900',
    color: Colors.textLight,
    letterSpacing: 2,
    marginTop: 2,
  },
  sosSub: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.85)',
    marginTop: 2,
  },
  activeTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: Colors.textLight,
    letterSpacing: 1,
    marginTop: 6,
  },
  activeSub: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFE4E6',
    marginTop: 4,
  },
});

