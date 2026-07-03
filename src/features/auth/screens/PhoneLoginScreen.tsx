import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { AuthScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { Button } from '../../../components/ui/Button';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';

type Props = AuthScreenProps<'PhoneLogin'>;

export default function PhoneLoginScreen({ navigation }: Props) {
  const [phone, setPhone] = useState('');

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader onBack={() => navigation.goBack()} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <View style={styles.body}>
          <View style={styles.iconCircle}><Icon name="call" size={28} color={Colors.primary} /></View>
          <Text style={styles.title}>Enter your{'\n'}phone number</Text>
          <Text style={styles.subtitle}>We'll send you a 6-digit code to verify your number.</Text>

          <View style={styles.inputRow}>
            <View style={styles.country}>
              <Text style={styles.flag}>🇧🇩</Text>
              <Text style={styles.code}>+880</Text>
              <Icon name="chevron-down" size={14} color={Colors.textSecondary} />
            </View>
            <TextInput
              value={phone}
              onChangeText={setPhone}
              placeholder="1XXX XXXXXX"
              placeholderTextColor={Colors.textTertiary}
              keyboardType="phone-pad"
              style={styles.input}
              autoFocus
            />
          </View>
        </View>

        <View style={styles.footer}>
          <Button
            label="Send OTP"
            size="lg"
            disabled={phone.length < 6}
            onPress={() => navigation.navigate('OTP', { phone: `+880${phone}` })}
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
  body: { flex: 1, paddingHorizontal: Spacing[5], paddingTop: Spacing[4] },
  iconCircle: { width: 64, height: 64, borderRadius: 32, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing[5] },
  title: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['3xl'], color: Colors.textPrimary, letterSpacing: -0.8, lineHeight: 34 },
  subtitle: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textSecondary, marginTop: Spacing[2], marginBottom: Spacing[7], lineHeight: 22 },

  inputRow: { flexDirection: 'row', gap: Spacing[3] },
  country: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Colors.card, borderRadius: BorderRadius.xl, paddingHorizontal: Spacing[4], height: 58 },
  flag: { fontSize: 20 },
  code: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.md, color: Colors.textPrimary },
  input: { flex: 1, backgroundColor: Colors.card, borderRadius: BorderRadius.xl, paddingHorizontal: Spacing[4], height: 58, fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.md, color: Colors.textPrimary },

  footer: { paddingHorizontal: Spacing[5], paddingBottom: Spacing[4] },
});
