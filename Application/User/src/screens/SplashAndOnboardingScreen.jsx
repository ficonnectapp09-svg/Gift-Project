import React, { useEffect, useRef, useState } from 'react';
import { Animated, Dimensions, Image, StatusBar, StyleSheet, Text, View } from 'react-native';
import { Calendar, ChevronRight, Gift, HeartHandshake, History, ShieldCheck, Sparkles } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, LinearGradient as SvgLinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { useTheme } from '../context/ThemeContext';
import { TYPOGRAPHY } from '../theme/theme';
import { PrimaryButton, SecondaryButton } from '../components/ui';

const { width: SCREEN_W } = Dimensions.get('window');

const SLIDES = [
  {
    icon: Sparkles,
    title: 'Digital Invitations',
    desc: 'Create and share beautiful 3D invitations for your events.',
  },
  {
    icon: Gift,
    title: 'Easy Gift & Moi Payments',
    desc: 'Send Money Moi or sponsor Product, Gold, Silver, and Travel gifts securely.',
  },
  {
    icon: History,
    title: 'Lifetime Gift History',
    desc: 'Remember every gift given and received with verified digital receipts.',
  },
  {
    icon: HeartHandshake,
    title: 'Family Gift Relationships',
    desc: 'Maintain family-wise and person-wise gift relationships across generations.',
  },
  {
    icon: Calendar,
    title: 'Event Management',
    desc: 'Register your own family events and manage invitations & collections seamlessly.',
  },
  {
    icon: ShieldCheck,
    title: 'Permanent Account History',
    desc: 'Recover your complete gift history anytime even after reinstalling or changing devices.',
  },
];

export function SplashOverlay({ onFinish }) {
  const scaleAnim = useRef(new Animated.Value(0.86)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true }),
      Animated.timing(opacityAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
    ]).start();

    const t = setTimeout(onFinish, 1300);
    return () => clearTimeout(t);
  }, [onFinish, opacityAnim, scaleAnim]);

  return (
    <View style={styles.splashRoot}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <Animated.View style={[styles.splashCenter, { opacity: opacityAnim, transform: [{ scale: scaleAnim }] }]}>
        <Image source={require('../assets/logo.png')} style={styles.splashLogo} resizeMode="contain" />
        <Text style={[styles.splashTitle, { fontFamily: TYPOGRAPHY.serif }]}>Gift Project</Text>
        <Svg width={170} height={10} viewBox="0 0 170 10" style={{ marginTop: 2 }}>
          <Path d="M5 5 Q85 1 165 5 Q85 9 5 5 Z" fill="#E8C981" opacity={0.85} />
        </Svg>
        <View style={{ alignItems: 'center', gap: 3, marginTop: 6 }}>
          <Text style={styles.splashSub}>Digital Invitations  ·  Gift &amp; Moi</Text>
          <Text style={styles.splashSub}>Event Management  ·  Lifetime History</Text>
        </View>
      </Animated.View>

      {/* Sweeping Golden Ribbon & 3 Dots */}
      <View style={styles.ribbonWrap} pointerEvents="none">
        <Svg width={SCREEN_W} height={115} viewBox="0 0 360 115" preserveAspectRatio="none">
          <Defs>
            <SvgLinearGradient id="goldRib" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#D4AF37" />
              <Stop offset="0.5" stopColor="#F4DE9C" />
              <Stop offset="1" stopColor="#B88A23" />
            </SvgLinearGradient>
          </Defs>
          <Path d="M0 55 Q120 12 240 48 T360 22 L360 115 L0 115 Z" fill="#5E0820" />
          <Path d="M0 58 Q125 16 245 50 T360 25 L360 44 Q245 68 120 34 Q45 54 0 74 Z" fill="url(#goldRib)" />
        </Svg>
        <View style={styles.ribbonDots}>
          <View style={[styles.rDot, { backgroundColor: '#F4DE9C' }]} />
          <View style={[styles.rDot, { backgroundColor: 'rgba(244,222,156,0.55)' }]} />
          <View style={[styles.rDot, { backgroundColor: 'rgba(244,222,156,0.55)' }]} />
        </View>
      </View>
    </View>
  );
}

function OnboardingIllustration({ Icon, primary, secondary }) {
  return (
    <View style={styles.illusStage}>
      <Svg width={240} height={220} viewBox="0 0 240 220">
        <Circle cx="120" cy="112" r="92" fill="rgba(212,175,55,0.10)" />
        <Rect x="72" y="16" width="114" height="178" rx="18" fill="#2A0712" stroke="#D4AF37" strokeWidth="2.5" />
        <Rect x="82" y="28" width="94" height="154" rx="10" fill="#FAF6ED" />
        <Rect x="88" y="34" width="82" height="142" rx="6" fill="none" stroke="#780B2C" strokeWidth="1.5" />
        <Circle cx="94" cy="40" r="5" fill="#D4AF37" opacity="0.85" />
        <Circle cx="164" cy="40" r="5" fill="#D4AF37" opacity="0.85" />
        <Circle cx="94" cy="170" r="5" fill="#780B2C" opacity="0.7" />
        <Circle cx="164" cy="170" r="5" fill="#780B2C" opacity="0.7" />
        <Rect x="34" y="128" width="76" height="62" rx="8" fill={primary} stroke="#D4AF37" strokeWidth="2" />
        <Rect x="30" y="116" width="84" height="16" rx="5" fill="#5C0820" stroke="#D4AF37" strokeWidth="2" />
        <Rect x="67" y="116" width="10" height="74" fill={secondary} />
      </Svg>
      <View style={[styles.illusBadge, { backgroundColor: '#FFFFFF', borderColor: secondary }]}>
        <Icon size={24} color={primary} />
      </View>
    </View>
  );
}

export default function OnboardingScreen({ onDone }) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const current = SLIDES[step];

  return (
    <View
      style={[
        styles.root,
        {
          backgroundColor: theme.colors.background,
          paddingTop: Math.max(24, insets.top + 16),
          paddingBottom: Math.max(24, insets.bottom + 16),
        },
      ]}
    >
      <OnboardingIllustration Icon={current.icon} primary={theme.colors.primary} secondary={theme.colors.secondary} />

      <View style={{ alignItems: 'center', gap: 10, paddingHorizontal: 10 }}>
        <Text style={[styles.title, { color: theme.colors.primaryDark, fontFamily: TYPOGRAPHY.serif }]}>
          {current.title}
        </Text>
        <Text style={[styles.desc, { color: theme.colors.textSecondary }]}>{current.desc}</Text>
      </View>

      <View style={styles.dots}>
        {SLIDES.map((_, idx) => (
          <View
            key={idx}
            style={[
              styles.dot,
              {
                width: idx === step ? 22 : 8,
                backgroundColor: idx === step ? theme.colors.primary : '#DFCFC0',
              },
            ]}
          />
        ))}
      </View>

      <View style={styles.btnRow}>
        <SecondaryButton title="Skip" onPress={onDone} style={{ flex: 1 }} />
        <PrimaryButton
          title={step === SLIDES.length - 1 ? 'Get Started' : 'Next'}
          icon={step === SLIDES.length - 1 ? undefined : <ChevronRight color="#FFFFFF" size={18} />}
          onPress={() => {
            if (step === SLIDES.length - 1) onDone();
            else setStep((s) => s + 1);
          }}
          style={{ flex: 1 }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  splashRoot: {
    flex: 1,
    backgroundColor: '#490719',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  splashCenter: { alignItems: 'center', gap: 8, marginBottom: 40 },
  splashLogo: { width: 150, height: 150 },
  splashTitle: { fontSize: 36, fontWeight: '800', color: '#E8C981', letterSpacing: 0.6, fontStyle: 'italic' },
  splashSub: { fontSize: 13, color: '#F8F5F6', fontWeight: '500', letterSpacing: 0.3 },
  ribbonWrap: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 115,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  ribbonDots: { position: 'absolute', bottom: 20, flexDirection: 'row', gap: 8 },
  rDot: { width: 8, height: 8, borderRadius: 4 },
  root: { flex: 1, justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24 },
  illusStage: { width: 240, height: 220, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  illusBadge: {
    position: 'absolute',
    top: 66,
    right: 52,
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  title: { fontSize: 24, fontWeight: '800', textAlign: 'center' },
  desc: { fontSize: 14, textAlign: 'center', lineHeight: 21, maxWidth: 310 },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { height: 8, borderRadius: 4 },
  btnRow: { flexDirection: 'row', gap: 12, width: '100%' },
});
