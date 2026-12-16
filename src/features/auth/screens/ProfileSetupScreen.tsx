import React, { useState } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { AuthScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon, IconName } from '../../../components/ui/Icon';
import { Avatar } from '../../../components/ui/Avatar';
import { Button } from '../../../components/ui/Button';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { useAuthStore } from '../../../store/authStore';
import { useProfilePhoto } from '../../../hooks/useProfilePhoto';
import { DataService } from '../../../services/data.service';
import { mapBackendUser } from '../../../services/auth.service';

type Props = AuthScreenProps<'ProfileSetup'>;

function Field({
  label, icon, value, onChangeText, placeholder, optional, keyboardType, autoFocus,
}: {
  label: string;
  icon: IconName;
  value: string;
  onChangeText: (v: string) => void;
  placeholder: string;
  optional?: boolean;
  keyboardType?: 'default' | 'email-address';
  autoFocus?: boolean;
}) {
  return (
    <View style={styles.field}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>{label}</Text>
        {optional && <Text style={styles.optional}>Optional</Text>}
      </View>
      <View style={styles.input}>
        <Icon name={icon} size={18} color={Colors.textTertiary} />
        <TextInput accessibilityLabel={label}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={Colors.textTertiary}
          style={styles.inputText}
          keyboardType={keyboardType}
          autoCapitalize={keyboardType === 'email-address' ? 'none' : 'words'}
          autoFocus={autoFocus}
        />
      </View>
    </View>
  );
}

export default function ProfileSetupScreen({ navigation, route }: Props) {
  const { user, setUser } = useAuthStore();
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState(route.params?.contact ?? '');
  const [street, setStreet] = useState('');
  const [area, setArea] = useState('');
  const [city, setCity] = useState('Dhaka');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { photo, pickPhoto } = useProfilePhoto();

  const finish = async () => {
    if (!name || submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const updated = await DataService.updateProfile({
        name,
        city,
        ...(email.trim() ? { email: email.trim() } : {}),
      });
      // Merge onto the existing store user first so fields the backend doesn't
      // return yet (e.g. this signup's chosen photo) aren't dropped.
      setUser(mapBackendUser({ ...user, ...updated, profilePhoto: photo ?? updated.profilePhoto }));
    } catch (err: any) {
      setError(err?.message ?? 'Failed to save profile. Please try again.');
      setSubmitting(false);
      return;
    }
    setSubmitting(false);
  };

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader onBack={() => navigation.goBack()} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView
          contentContainerStyle={styles.body}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Profile photo */}
          <View style={styles.avatarWrap}>
            <View>
              <Avatar uri={photo ?? undefined} name={name || 'PP'} size={116} ring />
              <TouchableOpacity accessibilityRole="button" accessibilityLabel="Choose profile photo" style={styles.camera} activeOpacity={0.8} onPress={pickPhoto}>
                <Icon name="camera" size={18} color={Colors.white} />
              </TouchableOpacity>
            </View>
            <TouchableOpacity activeOpacity={0.7} onPress={pickPhoto}>
              <Text style={styles.changePhoto}>Change Photo</Text>
            </TouchableOpacity>
          </View>

          {/* Header text */}
          <Text style={styles.title}>Complete your profile</Text>
          <Text style={styles.subtitle}>Add your details so teammates can recognize you on the pitch.</Text>

          {/* Form */}
          <Field label="Full Name" icon="person-outline" value={name} onChangeText={setName} placeholder="e.g. Shakib Al Hasan" autoFocus />
          <Field label="Username" icon="at-outline" value={username} onChangeText={setUsername} placeholder="e.g. shakib_10" />
          <Field label="Email" icon="mail-outline" value={email} onChangeText={setEmail} placeholder="shakib@example.com" optional keyboardType="email-address" />
          <Field label="Building/Street Name" icon="home-outline" value={street} onChangeText={setStreet} placeholder="e.g. 123 Sports Avenue" />
          <Field label="Area/Sub-district" icon="location-outline" value={area} onChangeText={setArea} placeholder="e.g. Gulshan" />
          <Field label="City" icon="business-outline" value={city} onChangeText={setCity} placeholder="e.g. Dhaka" />
          {error != null && (
            <View style={styles.errorRow}>
              <Icon name="alert-circle" size={14} color={Colors.error} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}
        </ScrollView>

        <View style={styles.footer}>
          <Button
            label={submitting ? 'Saving...' : 'Continue'}
            size="lg"
            disabled={!name || submitting}
            onPress={finish}
            rightIcon={<Icon name="arrow-forward" size={20} color={Colors.white} />}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },
  flex: { flex: 1 },
  body: { paddingHorizontal: Spacing[5], paddingTop: Spacing[2], paddingBottom: Spacing[6] },

  avatarWrap: { alignItems: 'center', marginTop: Spacing[2], marginBottom: Spacing[5], gap: Spacing[3] },
  camera: {
    position: 'absolute', bottom: 0, right: -2, width: 38, height: 38, borderRadius: 19,
    backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center',
    borderWidth: 3, borderColor: Colors.pageBg,
  },
  changePhoto: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.primary, letterSpacing: 0.4 },

  title: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['2xl'], color: Colors.textPrimary, letterSpacing: -0.6, textAlign: 'center' },
  subtitle: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, textAlign: 'center', marginTop: Spacing[2], marginBottom: Spacing[5] },

  field: { marginBottom: Spacing[4] },
  labelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing[2], paddingHorizontal: 2 },
  label: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.textPrimary },
  optional: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.xs, color: Colors.textTertiary },
  input: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing[2],
    backgroundColor: Colors.card, borderRadius: BorderRadius.xl,
    borderWidth: 1, borderColor: Colors.borderLight,
    paddingHorizontal: Spacing[4], height: 56,
  },
  inputText: { flex: 1, fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },

  errorRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: Spacing[2] },
  errorText: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.sm, color: Colors.error },

  footer: { paddingHorizontal: Spacing[5], paddingTop: Spacing[3], paddingBottom: Spacing[4], borderTopWidth: 1, borderTopColor: Colors.borderLight, backgroundColor: Colors.pageBg },
});
