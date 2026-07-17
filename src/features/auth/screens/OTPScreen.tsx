import React, { useState, useRef } from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { AuthScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { Button } from '../../../components/ui/Button';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';

type Props = AuthScreenProps<'OTP'>;

const LEN = 6;

export default function OTPScreen({ navigation, route }: Props) {
  const [digits, setDigits] = useState<string[]>(Array(LEN).fill(''));
  const inputs = useRef<(TextInput | null)[]>([]);

  const setDigit = (i: number, val: string) => {
    const clean = val.replace(/[^0-9]/g, '').slice(-1);
    const next = [...digits];
    next[i] = clean;
    setDigits(next);
    if (clean && i < LEN - 1) inputs.current[i + 1]?.focus();
  };

  const complete = digits.every((d) => d !== '');

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader onBack={() => navigation.goBack()} />
      <View style={styles.body}>
        <View style={styles.iconCircle}><Icon name="shield-checkmark" size={28} color={Colors.primary} /></View>
        <Text style={styles.title}>Verify your{'\n'}number</Text>
        <Text style={styles.subtitle}>
          Enter the 6-digit code sent to{' '}
          <Text style={styles.phone}>{route.params.phone}</Text>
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

        <View style={styles.resendRow}>
          <Text style={styles.resendText}>Resend code in </Text>
          <Text style={styles.timer}>0:30</Text>
        </View>
      </View>

      <View style={styles.footer}>
        <Button
          label="Verify"
          size="lg"
          disabled={!complete}
          onPress={() => navigation.navigate('ProfileSetup', { phone: route.params.phone })}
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
  phone: { fontFamily: Typography.Fonts.bodyBold, color: Colors.textPrimary },

  otpRow: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing[2] },
  otpBox: { flex: 1, aspectRatio: 0.85, backgroundColor: Colors.card, borderRadius: BorderRadius.xl, borderWidth: 1.5, borderColor: Colors.borderLight, textAlign: 'center', fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['2xl'], color: Colors.textPrimary },
  otpBoxFilled: { borderColor: Colors.primary, backgroundColor: Colors.surfaceAlt },

  resendRow: { flexDirection: 'row', justifyContent: 'center', marginTop: Spacing[6] },
  resendText: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary },
  timer: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.primary },

  footer: { paddingHorizontal: Spacing[5], paddingBottom: Spacing[4] },
});
