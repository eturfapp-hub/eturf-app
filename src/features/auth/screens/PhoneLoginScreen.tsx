import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { AuthScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { Button } from '../../../components/ui/Button';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { normalizeBDPhone, isValidBDPhone, getBDPhoneError } from '../../../utils/phoneValidation';
import { AUTH_USE_EMAIL } from '../../../config';
import { AuthService } from '../../../services/auth.service';

type Props = AuthScreenProps<'PhoneLogin'>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function PhoneLoginScreen({ navigation }: Props) {
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const phoneError = getBDPhoneError(phone);

  const isValid = AUTH_USE_EMAIL ? EMAIL_RE.test(email.trim()) : isValidBDPhone(phone);
  const contact = AUTH_USE_EMAIL ? email.trim() : `+880${phone}`;

  const handleSendOtp = async () => {
    if (!isValid || submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      await AuthService.sendEmailOTP(contact);
      navigation.navigate('OTP', { contact });
    } catch (err: any) {
      setError(err?.message ?? 'Failed to send OTP. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader onBack={() => navigation.goBack()} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.iconCircle}>
            <Icon name={AUTH_USE_EMAIL ? 'mail' : 'call'} size={28} color={Colors.primary} />
          </View>

          <Text style={styles.title}>
            {AUTH_USE_EMAIL ? 'Enter your\nemail address' : 'Enter your\nphone number'}
          </Text>
          <Text style={styles.subtitle}>
            {AUTH_USE_EMAIL
              ? "We'll send you a 6-digit code to verify your email."
              : "We'll send you a 6-digit code to verify your number."}
          </Text>

          {/* ─── Standard Email / Phone Input ─────────────────────────────── */}
          {AUTH_USE_EMAIL ? (
            <TextInput accessibilityLabel="Email address"
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              placeholderTextColor={Colors.textTertiary}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.emailInput}
            />
          ) : (
            <>
              <View style={styles.inputRow}>
                <View style={styles.country}>
                  <Text style={styles.flag}>🇧🇩</Text>
                  <Text style={styles.code}>+880</Text>
                  <Icon name="chevron-down" size={14} color={Colors.textSecondary} />
                </View>
                <TextInput accessibilityLabel="Phone number"
                  value={phone}
                  onChangeText={(text) => setPhone(normalizeBDPhone(text))}
                  placeholder="1XXX XXXXXX"
                  placeholderTextColor={Colors.textTertiary}
                  keyboardType="phone-pad"
                  maxLength={10}
                  style={[styles.input, phoneError != null && styles.inputError]}
                />
              </View>
              {phoneError != null && (
                <View style={styles.errorRow}>
                  <Icon name="alert-circle" size={14} color={Colors.error} />
                  <Text style={styles.errorText}>{phoneError}</Text>
                </View>
              )}
            </>
          )}

          {error != null && (
            <View style={styles.errorRow}>
              <Icon name="alert-circle" size={14} color={Colors.error} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}
        </ScrollView>

        <View style={styles.footer}>
          <Button
            label={submitting ? 'Sending...' : 'Send OTP'}
            size="lg"
            disabled={!isValid || submitting}
            onPress={handleSendOtp}
            rightIcon={<Icon name="arrow-forward" size={18} color={Colors.white} />}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },
  flex: { flex: 1 },
  scrollContent: { paddingHorizontal: Spacing[5], paddingTop: Spacing[4], paddingBottom: Spacing[4] },
  iconCircle: { width: 64, height: 64, borderRadius: 32, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing[4] },
  title: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['3xl'], color: Colors.textPrimary, letterSpacing: -0.8, lineHeight: 34 },
  subtitle: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textSecondary, marginTop: Spacing[2], marginBottom: Spacing[5], lineHeight: 22 },

  inputRow: { flexDirection: 'row', gap: Spacing[3] },
  country: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Colors.card, borderRadius: BorderRadius.xl, paddingHorizontal: Spacing[4], height: 58 },
  flag: { fontSize: 20 },
  code: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.md, color: Colors.textPrimary },
  input: { flex: 1, backgroundColor: Colors.card, borderRadius: BorderRadius.xl, paddingHorizontal: Spacing[4], height: 58, fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.md, color: Colors.textPrimary },
  inputError: { borderWidth: 1.5, borderColor: Colors.error },
  emailInput: { backgroundColor: Colors.card, borderRadius: BorderRadius.xl, paddingHorizontal: Spacing[4], height: 58, fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.md, color: Colors.textPrimary },
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: Spacing[2] },
  errorText: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.sm, color: Colors.error },

  footer: { paddingHorizontal: Spacing[5], paddingBottom: Spacing[4] },
});
