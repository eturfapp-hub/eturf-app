import React from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  SafeAreaView, StatusBar, Image, Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { AuthScreenProps } from '../../../types/navigation';
import { Button } from '../../../components/ui/Button';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { Spacing, BorderRadius, Shadow } from '../../../theme/spacing';

type Props = AuthScreenProps<'Welcome'>;

export default function WelcomeScreen({ navigation }: Props) {
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />

      {/* Subtle top gradient */}
      <LinearGradient
        colors={[Colors.primaryLight, Colors.background]}
        style={styles.topGradient}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
      />

      <View style={styles.container}>

        {/* ── Logo ─────────────────────────────────── */}
        <View style={styles.logoSection}>
          <View style={styles.logoBox}>
            <Text style={styles.logoIcon}>⚽</Text>
            {/* Verified badge */}
            <View style={styles.verifiedDot}>
              <Text style={styles.verifiedTick}>✓</Text>
            </View>
          </View>

          <Text style={styles.appName}>PitchPerfect BD</Text>
          <View style={styles.underline} />
        </View>

        {/* ── Hero copy ────────────────────────────── */}
        <View style={styles.heroSection}>
          <Text style={styles.heroTitle}>
            Play anywhere,{'\n'}
            <Text style={styles.heroAccent}>anytime.</Text>
          </Text>
          <Text style={styles.heroSubtitle}>
            The easiest way to book your favourite{'\n'}football turf in Bangladesh.
          </Text>
        </View>

        {/* ── CTA buttons ──────────────────────────── */}
        <View style={styles.ctaSection}>
          <Button
            label="Create Account"
            onPress={() => navigation.navigate('PhoneLogin')}
            variant="primary"
            size="lg"
            style={styles.primaryBtn}
          />

          <Button
            label="Sign In"
            onPress={() => navigation.navigate('PhoneLogin')}
            variant="outline"
            size="lg"
            style={styles.outlineBtn}
          />

          {/* Or continue with */}
          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>Or continue with</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* Social login */}
          <View style={styles.socialRow}>
            <SocialButton icon="🍎" onPress={() => {}} label="Apple" />
            <SocialButton icon="f"  onPress={() => {}} label="Facebook" isFacebook />
            <SocialButton icon="✉️" onPress={() => {}} label="Email" />
          </View>
        </View>

        {/* ── Terms ────────────────────────────────── */}
        <View style={styles.termsRow}>
          <Text style={styles.termsText}>
            By continuing, you agree to our{' '}
            <Text style={styles.termsLink}>Terms of Service</Text>
            {' '}&amp;{' '}
            <Text style={styles.termsLink}>Privacy Policy</Text>.
          </Text>
        </View>

      </View>
    </SafeAreaView>
  );
}

// ── Social button ─────────────────────────────────────────────────────────────
interface SocialButtonProps {
  icon:       string;
  onPress:    () => void;
  label:      string;
  isFacebook?:boolean;
}

function SocialButton({ icon, onPress, label, isFacebook }: SocialButtonProps) {
  return (
    <TouchableOpacity
      style={styles.socialBtn}
      onPress={onPress}
      activeOpacity={0.75}
      accessibilityLabel={`Continue with ${label}`}
    >
      <Text style={[styles.socialIcon, isFacebook && styles.facebookIcon]}>
        {icon}
      </Text>
    </TouchableOpacity>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  topGradient: {
    position: 'absolute',
    top: 0, left: 0, right: 0,
    height: 280,
  },
  container: {
    flex: 1,
    paddingHorizontal: Spacing[6],
    justifyContent: 'space-between',
    paddingTop: Spacing[10],
    paddingBottom: Spacing[6],
  },

  // Logo
  logoSection: {
    alignItems: 'center',
    marginBottom: Spacing[4],
  },
  logoBox: {
    width: 88,
    height: 88,
    backgroundColor: Colors.primaryLight,
    borderRadius: BorderRadius['2xl'],
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing[4],
    ...Shadow.md,
  },
  logoIcon: {
    fontSize: 44,
  },
  verifiedDot: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    width: 28,
    height: 28,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.white,
  },
  verifiedTick: {
    color: Colors.white,
    fontSize: 13,
    fontWeight: Typography.fontWeight.bold,
  },
  appName: {
    fontSize: Typography.fontSize['2xl'],
    fontWeight: Typography.fontWeight.bold,
    color: Colors.textPrimary,
    marginBottom: Spacing[2],
  },
  underline: {
    width: 40,
    height: 3,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.primary,
  },

  // Hero
  heroSection: {
    alignItems: 'center',
    marginBottom: Spacing[6],
  },
  heroTitle: {
    fontSize: Typography.fontSize['3xl'],
    fontWeight: Typography.fontWeight.bold,
    color: Colors.textPrimary,
    textAlign: 'center',
    lineHeight: Typography.fontSize['3xl'] * 1.25,
    marginBottom: Spacing[4],
  },
  heroAccent: {
    color: Colors.primary,
  },
  heroSubtitle: {
    fontSize: Typography.fontSize.base,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: Typography.fontSize.base * 1.6,
  },

  // CTA
  ctaSection: {
    gap: Spacing[3],
  },
  primaryBtn: {
    ...Shadow.md,
  },
  outlineBtn: {},

  // Divider
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: Spacing[1],
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.border,
  },
  dividerText: {
    marginHorizontal: Spacing[4],
    fontSize: Typography.fontSize.sm,
    color: Colors.textTertiary,
  },

  // Social
  socialRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing[4],
  },
  socialBtn: {
    width: 52,
    height: 52,
    borderRadius: BorderRadius.xl,
    backgroundColor: Colors.backgroundAlt,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.sm,
  },
  socialIcon: {
    fontSize: 22,
  },
  facebookIcon: {
    fontSize: 18,
    fontWeight: Typography.fontWeight.bold,
    color: '#1877F2',
  },

  // Terms
  termsRow: {
    marginTop: Spacing[2],
  },
  termsText: {
    fontSize: Typography.fontSize.xs,
    color: Colors.textTertiary,
    textAlign: 'center',
    lineHeight: Typography.fontSize.xs * 1.6,
  },
  termsLink: {
    color: Colors.primary,
    fontWeight: Typography.fontWeight.medium,
  },
});
