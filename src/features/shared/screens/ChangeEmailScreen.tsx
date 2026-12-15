import React, { useEffect, useRef, useState } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity, StyleSheet, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { Button } from '../../../components/ui/Button';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { useAuthStore } from '../../../store/authStore';
import { DataService } from '../../../services/data.service';
import { mapBackendUser } from '../../../services/auth.service';
import { errorMessage } from '../../../utils/errors';
import { checkEmail, checkOtp } from '../../../utils/inputValidation';


/**
 * Verified email change (ET-040 / ET-095), shared by the player and owner settings stacks.
 * Step 1: the new address. Step 2: the 6-digit code sent to it. The server only switches the address
 * once the code is confirmed, and signs the account's OTHER devices out.
 */
export default function ChangeEmailScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { user, setUser } = useAuthStore();
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);

  const startCooldown = (seconds: number) => {
    if (timer.current) clearInterval(timer.current);
    setCooldown(seconds);
    timer.current = setInterval(() => {
      setCooldown((s) => {
        if (s <= 1) { if (timer.current) clearInterval(timer.current); return 0; }
        return s - 1;
      });
    }, 1000);
  };

  const normalized = email.trim().toLowerCase();

  const sendCode = async () => {
    setError(null);
    const addr = checkEmail(email);
    if (!addr.ok) { setError(addr.error); return; }
    if (normalized === (user?.email ?? '').toLowerCase()) { setError('That is already your email address.'); return; }
    setBusy(true);
    try {
      const res = await DataService.requestEmailChangeCode(normalized);
      startCooldown(Number(res?.resendCooldownSeconds) || 60);
      setCode('');
      setStep('code');
    } catch (e) {
      setError(errorMessage(e, 'Could not send the code. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  const confirm = async () => {
    setError(null);
    const otp = checkOtp(code);
    if (!otp.ok) { setError('Enter the 6-digit code from the email.'); return; }
    setBusy(true);
    try {
      const updated = await DataService.confirmEmailChange(normalized, code);
      setUser(mapBackendUser(updated));
      Alert.alert('Email updated', 'Your email address has been changed. Your other devices have been signed out.');
      navigation.goBack();
    } catch (e) {
      setError(errorMessage(e, 'Could not verify the code. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title="Change Email" onBack={() => navigation.goBack()} />
      </View>

      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <Text style={styles.lead}>
          {step === 'email'
            ? 'Enter the new email address you want to use. We will send a 6-digit code to it to confirm it is yours.'
            : `We sent a 6-digit code to ${normalized}. Enter it below to finish.`}
        </Text>

        <Text style={styles.label}>Current email</Text>
        <View style={[styles.box, styles.boxLocked]}>
          <Text style={styles.lockedText} numberOfLines={1}>{user?.email || 'Not set'}</Text>
          <Icon name="lock-closed" size={16} color={Colors.textTertiary} />
        </View>

        {step === 'email' ? (
          <>
            <Text style={styles.label}>New email address</Text>
            <View style={styles.box}>
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={(t) => { setEmail(t); setError(null); }}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoFocus
                placeholder="name@example.com"
                placeholderTextColor={Colors.textTertiary}
                accessibilityLabel="New email address"
                onSubmitEditing={sendCode}
              />
              <Icon name="mail-outline" size={18} color={Colors.textTertiary} />
            </View>
          </>
        ) : (
          <>
            <Text style={styles.label}>Verification code</Text>
            <View style={styles.box}>
              <TextInput
                style={[styles.input, styles.codeInput]}
                value={code}
                onChangeText={(t) => { setCode(t.replace(/\D/g, '').slice(0, 6)); setError(null); }}
                keyboardType="number-pad"
                maxLength={6}
                autoFocus
                placeholder="000000"
                placeholderTextColor={Colors.textTertiary}
                accessibilityLabel="Verification code"
                onSubmitEditing={confirm}
              />
            </View>
            <View style={styles.linkRow}>
              <TouchableOpacity onPress={() => { setStep('email'); setError(null); }} disabled={busy}>
                <Text style={styles.link}>Use a different email</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={sendCode} disabled={busy || cooldown > 0}>
                <Text style={[styles.link, cooldown > 0 && styles.linkDisabled]}>
                  {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
                </Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        {error ? <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text> : null}
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + Spacing[3] }]}>
        <Button
          label={step === 'email' ? 'Send Code' : 'Verify & Change Email'}
          size="lg"
          onPress={step === 'email' ? sendCode : confirm}
          loading={busy}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },
  content: { padding: Spacing[5], paddingBottom: Spacing[10] },
  lead: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginBottom: Spacing[5], lineHeight: 20 },
  label: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginBottom: Spacing[2], marginTop: Spacing[3] },
  box: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2], backgroundColor: Colors.card, borderRadius: BorderRadius.lg, borderWidth: 1, borderColor: Colors.borderLight, paddingHorizontal: Spacing[4], height: 54 },
  boxLocked: { backgroundColor: Colors.sectionBg },
  lockedText: { flex: 1, fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textTertiary },
  input: { flex: 1, fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  codeInput: { letterSpacing: 8, fontSize: Typography.fontSize.xl, textAlign: 'center' },
  linkRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: Spacing[3] },
  link: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.primary },
  linkDisabled: { color: Colors.textTertiary },
  error: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.error, marginTop: Spacing[4] },
  bottomBar: { backgroundColor: Colors.card, paddingHorizontal: Spacing[5], paddingTop: Spacing[3], shadowColor: Colors.textPrimary, shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.05, shadowRadius: 16, elevation: 8 },
});
