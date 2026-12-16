import React, { useState } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { PlayerProfileScreenProps } from '../../../types/navigation';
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

type Props = PlayerProfileScreenProps<'EditProfile'>;

function Field({
  label, icon, value, onChange, locked, helper, keyboardType, placeholder, autoCapitalize,
}: {
  label: string; icon: IconName; value: string; onChange?: (t: string) => void;
  locked?: boolean; helper?: string; keyboardType?: 'phone-pad' | 'default';
  placeholder?: string; autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={[styles.input, locked && styles.inputLocked]}>
        <Icon name={icon} size={18} color={Colors.textTertiary} />
        <TextInput accessibilityLabel={label}
          value={value}
          onChangeText={onChange}
          editable={!locked}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          placeholder={placeholder}
          style={[styles.inputText, locked && styles.inputTextLocked]}
          placeholderTextColor={Colors.textTertiary}
        />
        {locked && <Icon name="lock-closed" size={16} color={Colors.textTertiary} />}
      </View>
      {helper && <Text style={styles.helper}>{helper}</Text>}
    </View>
  );
}

export default function EditProfileScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { user, setUser } = useAuthStore();
  const [name, setName] = useState(user?.name ?? '');
  const [city, setCity] = useState(user?.city ?? '');
  const [saving, setSaving] = useState(false);
  const { photo, pickPhoto } = useProfilePhoto(user?.profilePhoto);

  const save = async () => {
    if (!user) { navigation.goBack(); return; }
    setSaving(true);
    try {
      if (photo && photo !== user.profilePhoto) {
        await DataService.uploadAvatar(photo);
      }
      const updated = await DataService.updateProfile({ name: name.trim() || user.name, city });
      setUser(mapBackendUser(updated));
      navigation.goBack();
    } catch {
      Alert.alert('Could not save changes', 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title="Edit Profile" centerTitle={false} onBack={() => navigation.goBack()} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
      >
        <View style={styles.profileCard}>
          <View style={styles.avatarWrap}>
            <Avatar uri={photo ?? undefined} name={user?.name ?? ''} size={88} ring />
            <TouchableOpacity
              style={styles.camera}
              activeOpacity={0.8}
              onPress={pickPhoto}
              accessibilityRole="button"
              accessibilityLabel="Change profile photo"
            >
              <Icon name="camera" size={16} color={Colors.white} />
            </TouchableOpacity>
          </View>
          <View style={styles.profileCopy}>
            <Text style={styles.profileName} numberOfLines={1}>{user?.name || 'Your profile'}</Text>
            <Text style={styles.profileHint}>Make your profile easy to recognize.</Text>
            <TouchableOpacity onPress={pickPhoto} activeOpacity={0.7}>
              <Text style={styles.changePhoto}>Update photo</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>Personal details</Text>
          <Text style={styles.sectionCaption}>Update the details shown on your account.</Text>
        </View>
        <View style={styles.formCard}>
          <Field
            label="Full name"
            icon="person-outline"
            value={name}
            onChange={setName}
            placeholder="Enter your full name"
            autoCapitalize="words"
          />
          <Field
            label="City"
            icon="location-outline"
            value={city}
            onChange={setCity}
            placeholder="Enter your city"
            autoCapitalize="words"
          />
        </View>

        <View style={[styles.sectionHeading, styles.accountHeading]}>
          <Text style={styles.sectionTitle}>Account details</Text>
          <Text style={styles.sectionCaption}>These details are protected for your security.</Text>
        </View>
        <View style={[styles.formCard, styles.lockedCard]}>
          <Field
            label="Email address"
            icon="mail-outline"
            value={(user as any)?.email ?? ''}
            locked
            helper="Changing your email requires a verification code sent to the new address."
          />
          <TouchableOpacity
            onPress={() => navigation.navigate('ChangeEmail')}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Change email address"
            style={styles.changeLink}
          >
            <Text style={styles.changeLinkText}>Change email</Text>
          </TouchableOpacity>
          <Field
            label="Phone number"
            icon="call-outline"
            value={user?.phone ?? ''}
            locked
            keyboardType="phone-pad"
            helper="Changing your phone number requires verification."
          />
        </View>
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + Spacing[3] }]}>
        <Button
          label="Save Changes"
          size="lg"
          leftIcon={<Icon name="checkmark-circle" size={20} color={Colors.white} />}
          onPress={save}
          loading={saving}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  content: { padding: Spacing[5], paddingTop: Spacing[3], paddingBottom: Spacing[10] },
  profileCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing[4], backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[4], marginBottom: Spacing[6], shadowColor: Colors.textPrimary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.04, shadowRadius: 14, elevation: 2 },
  avatarWrap: { position: 'relative' },
  camera: { position: 'absolute', bottom: 0, right: -2, width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: Colors.card },
  profileCopy: { flex: 1 },
  profileName: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.lg, color: Colors.textPrimary },
  profileHint: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textSecondary, marginTop: 3, marginBottom: Spacing[2] },
  changePhoto: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.primary },

  sectionHeading: { marginBottom: Spacing[3], marginLeft: Spacing[1] },
  sectionTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.lg, color: Colors.textPrimary },
  sectionCaption: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textSecondary, marginTop: 2 },
  accountHeading: { marginTop: Spacing[5] },
  formCard: { backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[4], shadowColor: Colors.textPrimary, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.03, shadowRadius: 12, elevation: 1 },
  lockedCard: { backgroundColor: Colors.sectionBg },
  field: { marginBottom: Spacing[4] },
  fieldLabel: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginBottom: Spacing[2] },
  input: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2], backgroundColor: Colors.pageBg, borderRadius: BorderRadius.lg, borderWidth: 1, borderColor: Colors.borderLight, paddingHorizontal: Spacing[4], height: 54 },
  inputLocked: { backgroundColor: Colors.card, borderColor: Colors.borderLight },
  inputText: { flex: 1, fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  inputTextLocked: { color: Colors.textTertiary },
  changeLink: { alignSelf: 'flex-start', marginTop: -Spacing[2], marginBottom: Spacing[4] },
  changeLinkText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.primary },
  helper: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textTertiary, marginTop: Spacing[2] },

  bottomBar: { backgroundColor: Colors.card, paddingHorizontal: Spacing[5], paddingTop: Spacing[3], shadowColor: Colors.textPrimary, shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.05, shadowRadius: 16, elevation: 8 },
});
