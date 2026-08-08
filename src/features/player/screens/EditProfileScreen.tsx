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
  label, icon, value, onChange, locked, helper, keyboardType,
}: {
  label: string; icon: IconName; value: string; onChange?: (t: string) => void;
  locked?: boolean; helper?: string; keyboardType?: 'phone-pad' | 'default';
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={[styles.input, locked && styles.inputLocked]}>
        <Icon name={icon} size={18} color={Colors.textTertiary} />
        <TextInput
          value={value}
          onChangeText={onChange}
          editable={!locked}
          keyboardType={keyboardType}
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

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: Spacing[5], paddingBottom: Spacing[10] }}>
        <View style={styles.avatarWrap}>
          <View>
            <Avatar uri={photo ?? undefined} name={user?.name ?? ''} size={104} ring />
            <TouchableOpacity style={styles.camera} activeOpacity={0.8} onPress={pickPhoto}>
              <Icon name="camera" size={16} color={Colors.white} />
            </TouchableOpacity>
          </View>
          <TouchableOpacity onPress={pickPhoto}><Text style={styles.changePhoto}>Change Profile Photo</Text></TouchableOpacity>
        </View>

        <Field label="Full Name" icon="person-outline" value={name} onChange={setName} />
        <Field label="Email Address" icon="mail-outline" value={(user as any)?.email ?? ''} locked helper="Email cannot be changed after registration" />
        <Field label="Phone Number" icon="call-outline" value={user?.phone ?? ''} locked helper="Phone number changes require verification — not available here yet" />
        <Field label="City" icon="location-outline" value={city} onChange={setCity} />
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

  avatarWrap: { alignItems: 'center', marginBottom: Spacing[6] },
  camera: { position: 'absolute', bottom: 0, right: -2, width: 34, height: 34, borderRadius: 17, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: Colors.pageBg },
  changePhoto: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.base, color: Colors.primary, marginTop: Spacing[3] },

  field: { marginBottom: Spacing[4] },
  fieldLabel: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginBottom: Spacing[2] },
  input: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2], backgroundColor: Colors.card, borderRadius: BorderRadius.xl, paddingHorizontal: Spacing[4], height: 56 },
  inputLocked: { backgroundColor: Colors.sectionBg },
  inputText: { flex: 1, fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  inputTextLocked: { color: Colors.textTertiary },
  helper: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textTertiary, fontStyle: 'italic', marginTop: Spacing[1] },

  bottomBar: { backgroundColor: Colors.card, paddingHorizontal: Spacing[5], paddingTop: Spacing[3], shadowColor: Colors.textPrimary, shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.05, shadowRadius: 16, elevation: 8 },
});
