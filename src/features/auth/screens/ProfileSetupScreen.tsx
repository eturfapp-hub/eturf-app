import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, SafeAreaView, KeyboardAvoidingView, Platform } from 'react-native';
import type { AuthScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { Avatar } from '../../../components/ui/Avatar';
import { Button } from '../../../components/ui/Button';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { useAuthStore } from '../../../store/authStore';
import { currentUser } from '../../../services/mockData';

type Props = AuthScreenProps<'ProfileSetup'>;

export default function ProfileSetupScreen({ navigation, route }: Props) {
  const { role } = route.params;
  const setUser = useAuthStore((s) => s.setUser);
  const [name, setName] = useState('');
  const [city, setCity] = useState('Dhaka');

  const finish = () => setUser({ ...currentUser, name: name || currentUser.name, city, role });

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader onBack={() => navigation.goBack()} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <View style={styles.body}>
          <Text style={styles.step}>STEP 2 OF 2</Text>
          <Text style={styles.title}>Set up your{'\n'}profile</Text>
          <Text style={styles.subtitle}>Add a photo and name so friends can find you.</Text>

          <View style={styles.avatarWrap}>
            <Avatar name={name || 'PP'} size={104} ring />
            <View style={styles.camera}><Icon name="camera" size={16} color={Colors.white} /></View>
          </View>

          <Text style={styles.label}>Full Name</Text>
          <View style={styles.input}>
            <Icon name="person-outline" size={18} color={Colors.textTertiary} />
            <TextInput value={name} onChangeText={setName} placeholder="e.g. Akifur Rahman" placeholderTextColor={Colors.textTertiary} style={styles.inputText} autoFocus />
          </View>

          <Text style={styles.label}>City</Text>
          <View style={styles.input}>
            <Icon name="location-outline" size={18} color={Colors.textTertiary} />
            <TextInput value={city} onChangeText={setCity} placeholder="City" placeholderTextColor={Colors.textTertiary} style={styles.inputText} />
          </View>
        </View>

        <View style={styles.footer}>
          <Button label="Finish Setup" size="lg" disabled={!name} onPress={finish} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },
  flex: { flex: 1 },
  body: { flex: 1, paddingHorizontal: Spacing[5], paddingTop: Spacing[4] },
  step: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.xs, color: Colors.primary, letterSpacing: 1.4, marginBottom: Spacing[3] },
  title: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['3xl'], color: Colors.textPrimary, letterSpacing: -0.8, lineHeight: 34 },
  subtitle: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textSecondary, marginTop: Spacing[2] },

  avatarWrap: { alignSelf: 'center', marginVertical: Spacing[6] },
  camera: { position: 'absolute', bottom: 0, right: -2, width: 34, height: 34, borderRadius: 17, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: Colors.pageBg },

  label: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginBottom: Spacing[2], marginTop: Spacing[3] },
  input: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2], backgroundColor: Colors.card, borderRadius: BorderRadius.xl, paddingHorizontal: Spacing[4], height: 56 },
  inputText: { flex: 1, fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },

  footer: { paddingHorizontal: Spacing[5], paddingBottom: Spacing[4] },
});
