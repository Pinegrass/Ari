import { useLanguage } from '../i18n/LanguageContext';
import React, { useEffect, useMemo, useRef } from 'react';
import { View, Text, TouchableOpacity, Animated, StyleSheet, Dimensions } from 'react-native';
import ScreenShell from '../components/ScreenShell';
import type { StackScreenProps } from '@react-navigation/stack';
import type { AuthStackParamList } from '../navigation/navigationTypes';
import { color, font, onForest } from '../theme/tokens';
import Icon from '../components/ui/Icon';
import {publicToolsCopy} from '../i18n/publicToolsCopy';

type Props = StackScreenProps<AuthStackParamList, 'Splash'>;

const FEATURES = [
  { icon: 'bar-chart' as const, title: 'Smart Tracking', desc: 'Review suggested entry categories' },
  { icon: 'bot' as const, title: 'Tomo AI Coach', desc: 'Review recorded spending with AI' },
  { icon: 'target' as const, title: 'Budget Goals', desc: 'Plan budgets and savings goals' },
];

const { height } = Dimensions.get('window');

export default function SplashScreen({ navigation }: Props) {
  const { phrase, language } = useLanguage();
  const publicCopy = publicToolsCopy(language);
  const logoScale = useRef(new Animated.Value(0.6)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const f0 = useRef(new Animated.Value(0)).current;
  const f1 = useRef(new Animated.Value(0)).current;
  const f2 = useRef(new Animated.Value(0)).current;
  const featureOpacities = useMemo(() => [f0, f1, f2], [f0, f1, f2]);
  const buttonsY = useRef(new Animated.Value(40)).current;
  const buttonsOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.sequence([
      Animated.parallel([
        Animated.spring(logoScale, {
          toValue: 1,
          useNativeDriver: true,
          tension: 60,
          friction: 8,
        }),
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
      ]),
      Animated.stagger(
        120,
        featureOpacities.map((op) =>
          Animated.timing(op, { toValue: 1, duration: 400, useNativeDriver: true })
        )
      ),
      Animated.parallel([
        Animated.spring(buttonsY, { toValue: 0, useNativeDriver: true, tension: 60, friction: 10 }),
        Animated.timing(buttonsOpacity, { toValue: 1, duration: 400, useNativeDriver: true }),
      ]),
    ]);
    animation.start();
    return () => animation.stop();
  }, [buttonsOpacity, buttonsY, featureOpacities, logoOpacity, logoScale]);

  return (
    <View style={styles.root}>
      <ScreenShell edges={['top', 'bottom']} backgroundColor={color.forest} scrollable contentContainerStyle={styles.content}>
        {/* Logo */}
        <Animated.View
          style={[
            styles.logoSection,
            { opacity: logoOpacity, transform: [{ scale: logoScale }] },
          ]}
        >
          <View style={styles.logoRing}>
            <Icon name="sprout" size={44} color={color.cream} />
          </View>
          <Text style={styles.appName}>Ari</Text>
          <Text style={styles.tagline}>{phrase("Your Money, Your Future")}</Text>
        </Animated.View>

        {/* Features */}
        <View style={styles.features}>
          {FEATURES.map((f, i) => (
            <Animated.View
              key={phrase(f.title)}
              style={[styles.featureRow, { opacity: featureOpacities[i] }]}
            >
              <View style={styles.featureIcon}>
                <Icon name={f.icon} size={22} color={color.cream} />
              </View>
              <View style={styles.featureText}>
                <Text style={styles.featureTitle}>{phrase(f.title)}</Text>
                <Text style={styles.featureDesc}>{phrase(f.desc)}</Text>
              </View>
            </Animated.View>
          ))}
        </View>

        {/* Buttons */}
        <Animated.View
          style={[
            styles.buttons,
            {
              opacity: buttonsOpacity,
              transform: [{ translateY: buttonsY }],
            },
          ]}
        >
          <TouchableOpacity style={styles.primaryBtn} onPress={() => navigation.navigate('PublicTools')}
            activeOpacity={0.85} accessibilityRole="button" accessibilityLabel={publicCopy.explore}>
            <Text style={styles.primaryBtnText}>{publicCopy.explore}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.secondaryBtn}
            onPress={() => navigation.navigate('Register')}
            activeOpacity={0.85}
            accessibilityLabel={phrase("Let’s Get Started")}
            accessibilityRole="button"
          >
            <Text style={styles.secondaryBtnText}>{phrase("Let’s Get Started")}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.secondaryBtn}
            onPress={() => navigation.navigate('Login')}
            activeOpacity={0.75}
            accessibilityLabel={phrase("I already have an account")}
            accessibilityRole="button"
          >
            <Text style={styles.secondaryBtnText}>{phrase("I already have an account")}</Text>
          </TouchableOpacity>
        </Animated.View>
      </ScreenShell>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.forest },
  content: { paddingHorizontal:24, flexGrow:1 },
  logoSection: {
    alignItems: 'center',
    marginTop: Math.min(height * 0.06, 40),
    marginBottom: 32,
  },
  logoRing: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: color.forest2,
    borderWidth: 1,
    borderColor: color.moss,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  appName: {
    fontFamily: font.displayBold,
    fontSize: 48,
    color: color.cream,
    letterSpacing: -1,
    marginBottom: 8,
  },
  tagline: {
    fontFamily: font.body,
    fontSize: 16,
    color: onForest.muted,
    letterSpacing: 0.5,
  },
  features: {
    flex: 1,
    justifyContent: 'center',
    gap: 16,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: color.forestDeep,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: color.forest2,
    padding: 16,
    gap: 16,
  },
  featureIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: color.forest2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: { flex: 1 },
  featureTitle: {
    fontFamily: font.bodySemi,
    fontSize: 15,
    color: onForest.textBright,
    marginBottom: 3,
  },
  featureDesc: { fontFamily: font.body, fontSize: 13, color: onForest.muted },
  buttons: {
    marginTop:24,
    paddingBottom: 16,
    gap: 12,
  },
  primaryBtn: {
    backgroundColor: color.clay,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  primaryBtnText: {
    fontFamily: font.bodySemi,
    fontSize: 16,
    color: color.cream,
    letterSpacing: 0.3,
  },
  secondaryBtn: {
    paddingVertical: 14,
    alignItems: 'center',
  },
  secondaryBtnText: {
    fontFamily: font.body,
    fontSize: 15,
    color: onForest.muted,
  },
});
