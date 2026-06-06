import React from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  SafeAreaView, StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { AuthScreenProps } from '../../../types/navigation';
import { Button } from '../../../components/ui/Button';
import { Icon } from '../../../components/ui/Icon';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { Spacing, BorderRadius, Shadow } from '../../../theme/spacing';

type Props = AuthScreenProps<'Welcome'>;

export default function WelcomeScreen({ navigation }: Props) {
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />

      <LinearGradient
        colors={[Colors.primaryLight, Colors.pageBg]}
        style={styles.topGradient}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
      />

      <View style={styles.container}>
        {/* Logo */}
        <View style={styles.logoSection}>
          <View style={styles.logoBox}>
            <Icon name="football" size={44} color={Colors.primary} />
            <View style={styles.verifiedDot}>
              <Icon name="checkmark" size={14} color={Colors.white} />
            </View>
          </View>
          <Text style={styles.appName}>PitchPerfect BD</Text>
          <View style={styles.underline} />
        </View>

        {/* Hero */}
        <View style={styles.heroSection}>
          <Text style={styles.heroTitle}>
            Play anywhere,{'\n'}
            <Text style={styles.heroAccent}>anytime.</Text>
          </Text>
          <Text style={styles.heroSubtitle}>
            The easiest way to book your favourite{'\n'}football turf in Bangladesh.
          </Text>
        </View>

        {/* CTA */}
        <View style={styles.ctaSection}>
          <Button label="Create Account" onPress={() => navigation.navigate('PhoneLogin')} size="lg" style={Shadow.md} />
          <Button label="Sign In" onPress={() => navigation.navigate('PhoneLogin')} variant="outline" size="lg" />

          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>Or continue with</Text>
            <View style={styles.dividerLine} />
          </View>

          <View style={styles.socialRow}>
            <SocialButton icon="logo-apple" />
            <SocialButton icon="logo-facebook" color="#1877F2" />
            <SocialButton icon="mail-outline" />
          </View>
        </View>

        {/* Terms */}
        <Text style={styles.termsText}>
          By continuing, you agree to our{' '}
          <Text style={styles.termsLink}>Terms of Service</Text>
          {' '}&amp;{' '}
          <Text style={styles.termsLink}>Privacy Policy</Text>.
        </Text>
      </View>
    </SafeAreaView>
  );
}

function SocialButton({ icon, color = Colors.textPrimary }: { icon: any; color?: string }) {
  return (
    <TouchableOpacity style={styles.socialBtn} activeOpacity={0.75}>
      <Icon name={icon} size={22} color={color} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.pageBg },
  topGradient: { position: 'absolute', top: 0, left: 0, right: 0, height: 280 },
  container: { flex: 1, paddingHorizontal: Spacing[6], justifyContent: 'space-between', paddingTop: Spacing[10], paddingBottom: Spacing[6] },

  logoSection: { alignItems: 'center', marginBottom: Spacing[4] },
  logoBox: { width: 88, height: 88, backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], alignItems: 'center', justifyContent: 'center', marginBottom: Spacing[4], ...Shadow.md },
  verifiedDot: { position: 'absolute', bottom: -4, right: -4, width: 28, height: 28, borderRadius: BorderRadius.full, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: Colors.card },
  appName: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['2xl'], color: Colors.textPrimary, letterSpacing: -0.4, marginBottom: Spacing[2] },
  underline: { width: 40, height: 3, borderRadius: BorderRadius.full, backgroundColor: Colors.primary },

  heroSection: { alignItems: 'center', marginBottom: Spacing[6] },
  heroTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['4xl'], color: Colors.textPrimary, textAlign: 'center', letterSpacing: -1, lineHeight: Typography.fontSize['4xl'] * 1.15, marginBottom: Spacing[4] },
  heroAccent: { color: Colors.primary },
  heroSubtitle: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textSecondary, textAlign: 'center', lineHeight: Typography.fontSize.base * 1.6 },

  ctaSection: { gap: Spacing[3] },
  dividerRow: { flexDirection: 'row', alignItems: 'center', marginVertical: Spacing[1] },
  dividerLine: { flex: 1, height: 1, backgroundColor: Colors.border },
  dividerText: { marginHorizontal: Spacing[4], fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textTertiary },

  socialRow: { flexDirection: 'row', justifyContent: 'center', gap: Spacing[4] },
  socialBtn: { width: 52, height: 52, borderRadius: BorderRadius.xl, backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.borderLight, alignItems: 'center', justifyContent: 'center', ...Shadow.sm },

  termsText: { marginTop: Spacing[2], fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textTertiary, textAlign: 'center', lineHeight: Typography.fontSize.xs * 1.6 },
  termsLink: { fontFamily: Typography.Fonts.bodySemiBold, color: Colors.primary },
});
