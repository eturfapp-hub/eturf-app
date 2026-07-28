import React, { useState, useRef, useEffect } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { AuthScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { Button } from '../../../components/ui/Button';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { AuthService } from '../../../services/auth.service';
import { useAuthStore } from '../../../store/authStore';

type Props = AuthScreenProps<'OTP'>;

const LEN = 6;
const RESEND_COOLDOWN_SECONDS = 30;

export default function OTPScreen({ navigation, route }: Props) {
  const [digits, setDigits] = useState<string[]>(Array(LEN).fill(''));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN_SECONDS);
  const inputs = useRef<(TextInput | null)[]>([]);
  const setUser = useAuthStore((s) => s.setUser);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const setDigit = (i: number, val: string) => {
    const clean = val.replace(/[^0-9]/g, '').slice(-1);
    const next = [...digits];
    next[i] = clean;
    setDigits(next);
    if (clean && i < LEN - 1) inputs.current[i + 1]?.focus();
  };

  const complete = digits.every((d) => d !== '');

  const handleVerify = async () => {
    if (!complete || submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const { user, isNewUser } = await AuthService.verifyEmailOTP(route.params.contact, digits.join(''));
      if (isNewUser) {
        // Don't log in yet — the JWT is already stored (set inside verifyEmailOTP), so
        // ProfileSetupScreen can call the backend, but isLoggedIn must stay false until
        // they finish setup, otherwise RootNavigator unmounts this Auth stack immediately
        // and the navigate() below never lands.
        // replace (not navigate) removes this screen from the stack — the OTP code is
        // already consumed server-side, so going back must not land here again.
        navigation.replace('ProfileSetup', { contact: route.params.contact });
      } else {
        setUser(user);
        // RootNavigator switches away from Auth automatically once isLoggedIn flips true.
      }
    } catch (err: any) {
      setError(err?.message ?? 'Invalid or expired code. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0) return;
    setError(null);
    try {
      await AuthService.sendEmailOTP(route.params.contact);
      setDigits(Array(LEN).fill(''));
      inputs.current[0]?.focus();
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (err: any) {
      setError(err?.message ?? 'Failed to resend code. Please try again.');
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader onBack={() => navigation.goBack()} />
      <View style={styles.body}>
        <View style={styles.iconCircle}><Icon name="shield-checkmark" size={28} color={Colors.primary} /></View>
        <Text style={styles.title}>Verify your{'\n'}account</Text>
        <Text style={styles.subtitle}>
          Enter the 6-digit code sent to{' '}
          <Text style={styles.contactHighlight}>{route.params.contact}</Text>
        </Text>

        <View style={styles.otpRow}>
          {digits.map((d, i) => (
            <TextInput
              key={i}
              ref={(r) => { inputs.current[i] = r; }}
              value={d}
              onChangeText={(v) => setDigit(i, v)}
              onKeyPress={({ nativeEvent }) => {
                if (nativeEvent.key === 'Backspace' && !digits[i] && i > 0) inputs.current[i - 1]?.focus();
              }}
              keyboardType="number-pad"
              maxLength={1}
              style={[styles.otpBox, d ? styles.otpBoxFilled : null]}
              autoFocus={i === 0}
            />
          ))}
        </View>

        {error != null && (
          <View style={styles.errorRow}>
            <Icon name="alert-circle" size={14} color={Colors.error} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <View style={styles.resendRow}>
          {cooldown > 0 ? (
            <>
              <Text style={styles.resendText}>Resend code in </Text>
              <Text style={styles.timer}>0:{cooldown.toString().padStart(2, '0')}</Text>
            </>
          ) : (
            <TouchableOpacity onPress={handleResend}>
              <Text style={styles.resendLink}>Resend code</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View style={styles.footer}>
        <Button
          label={submitting ? 'Verifying...' : 'Verify'}
          size="lg"
          disabled={!complete || submitting}
          onPress={handleVerify}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },
  body: { flex: 1, paddingHorizontal: Spacing[5], paddingTop: Spacing[4] },
  iconCircle: { width: 64, height: 64, borderRadius: 32, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing[5] },
  title: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['3xl'], color: Colors.textPrimary, letterSpacing: -0.8, lineHeight: 34 },
  subtitle: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textSecondary, marginTop: Spacing[2], marginBottom: Spacing[7], lineHeight: 22 },
  contactHighlight: { fontFamily: Typography.Fonts.bodyBold, color: Colors.textPrimary },

  otpRow: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing[2] },
  otpBox: { flex: 1, aspectRatio: 0.85, backgroundColor: Colors.card, borderRadius: BorderRadius.xl, borderWidth: 1.5, borderColor: Colors.borderLight, textAlign: 'center', fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['2xl'], color: Colors.textPrimary },
  otpBoxFilled: { borderColor: Colors.primary, backgroundColor: Colors.surfaceAlt },

  errorRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: Spacing[4] },
  errorText: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.sm, color: Colors.error },

  resendRow: { flexDirection: 'row', justifyContent: 'center', marginTop: Spacing[6] },
  resendText: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary },
  timer: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.primary },
  resendLink: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.primary },

  footer: { paddingHorizontal: Spacing[5], paddingBottom: Spacing[4] },
});
