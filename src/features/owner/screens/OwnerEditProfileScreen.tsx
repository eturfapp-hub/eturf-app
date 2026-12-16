import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, TextInput, Image, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { OwnerSettingsScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { useProfilePhoto } from '../../../hooks/useProfilePhoto';
import { useAuthStore } from '../../../store/authStore';
import { DataService } from '../../../services/data.service';
import { errorMessage } from '../../../utils/errors';
import { mapBackendUser } from '../../../services/auth.service';

type Props = OwnerSettingsScreenProps<'OwnerEditProfile'>;

export default function OwnerEditProfileScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { user, setUser } = useAuthStore();
  const [loadFailed, setLoadFailed] = useState(false);
  const [name, setName]   = useState(user?.name ?? '');
  const [city, setCity]   = useState(user?.city ?? '');
  const [saving, setSaving] = useState(false);
  const { photo, pickPhoto } = useProfilePhoto(user?.profilePhoto);

  useEffect(() => {
    DataService.getCurrentUser().then((u) => {
      const mapped = mapBackendUser(u);
      setUser(mapped);
      setName(mapped.name ?? '');
      setCity(mapped.city ?? '');
    }).catch((e) => { setLoadFailed(true); Alert.alert('Could not load your profile', errorMessage(e, 'Please try again.')); });
  }, []);

  const save = async () => {
    if (loadFailed) { Alert.alert('Details not loaded', 'We could not load your saved details, so saving now could overwrite them. Go back and open this screen again.'); return; }
    if (!user) { navigation.goBack(); return; }
    setSaving(true);
    try {
      if (photo && photo !== user.profilePhoto) {
        await DataService.uploadAvatar(photo);
      }
      const updated = await DataService.updateProfile({
        name: name.trim() || user.name,
        city: city.trim(),
      });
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
        <ScreenHeader title="Edit Profile" onBack={() => navigation.goBack()} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + Spacing[10] }}>
        {/* Avatar section */}
        <View style={styles.avatarSection}>
          <View style={styles.avatarWrap}>
            {photo ? (
              <Image source={{ uri: photo }} style={styles.avatar} />
            ) : (
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{name.trim()[0]?.toUpperCase() ?? user?.name?.trim()[0]?.toUpperCase() ?? '?'}</Text>
              </View>
            )}
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Change profile photo" style={styles.editAvatarBtn} activeOpacity={0.8} onPress={pickPhoto}>
              <Icon name="camera" size={14} color="#fff" />
            </TouchableOpacity>
          </View>
          <Text style={styles.ownerLabel}>OWNER PROFILE</Text>
        </View>

        {/* Form */}
        <View style={styles.formWrap}>
          {/* Full Name */}
          <View style={styles.fieldWrap}>
            <Text style={styles.fieldLabel}>Full Name</Text>
            <View style={styles.fieldBox}>
              <TextInput accessibilityLabel="Full name" style={[styles.fieldInput, { flex: 1 }]} value={name} onChangeText={setName} />
              <Icon name="person-outline" size={18} color={Colors.textTertiary} />
            </View>
          </View>

          {/* Email */}
          <View style={styles.fieldWrap}>
            <Text style={styles.fieldLabel}>Email Address</Text>
            <View style={[styles.fieldBox, styles.fieldBoxLocked]}>
              <Text style={[styles.fieldInput, styles.fieldInputLocked, { flex: 1 }]}>{user?.email ?? ''}</Text>
              <Icon name="lock-closed" size={16} color={Colors.textTertiary} />
            </View>
            <TouchableOpacity onPress={() => navigation.navigate('ChangeEmail')} activeOpacity={0.7} accessibilityRole="button" accessibilityLabel="Change email address">
              <Text style={styles.changeLinkText}>Change email</Text>
            </TouchableOpacity>
          </View>

          {/* Phone */}
          <View style={styles.fieldWrap}>
            <Text style={styles.fieldLabel}>Phone Number</Text>
            <View style={[styles.fieldBox, styles.fieldBoxLocked]}>
              <Text style={[styles.fieldInput, styles.fieldInputLocked, { flex: 1 }]}>{user?.phone ?? ''}</Text>
              <Icon name="lock-closed" size={16} color={Colors.textTertiary} />
            </View>
            <Text style={styles.helper}>Phone number changes require verification — not available here yet</Text>
          </View>

          {/* City / Location */}
          <View style={styles.fieldWrap}>
            <Text style={styles.fieldLabel}>City (Location)</Text>
            <View style={styles.fieldBox}>
              <TextInput accessibilityLabel="City"
                style={[styles.fieldInput, { flex: 1 }]}
                value={city}
                onChangeText={setCity}
                placeholder="e.g. Dhaka, Sylhet, Chittagong"
                placeholderTextColor={Colors.textTertiary}
              />
              <Icon name="location-outline" size={18} color={Colors.textTertiary} />
            </View>
          </View>
        </View>

        {/* Profile meta bento */}
        <View style={styles.bentoRow}>
          <View style={[styles.bentoCard, styles.bentoAccent]}>
            <Text style={styles.bentoLabel}>ACCOUNT STATUS</Text>
            <Text style={user?.isVerified ? styles.bentoValueGreen : styles.bentoValue}>{user?.isVerified ? 'Verified' : 'Unverified'}</Text>
          </View>
        </View>

        {/* Save */}
        <TouchableOpacity style={[styles.saveBtn, saving && { opacity: 0.6 }]} activeOpacity={0.85} onPress={save} disabled={saving}>
          <Icon name="checkmark-circle" size={20} color="#fff" />
          <Text style={styles.saveBtnText}>{saving ? 'Saving…' : 'Save Changes'}</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  avatarSection: { alignItems: 'center', paddingVertical: Spacing[6] },
  avatarWrap: { position: 'relative', marginBottom: Spacing[3] },
  avatar: { width: 100, height: 100, borderRadius: 50, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center', shadowColor: Colors.primary, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.25, shadowRadius: 16, elevation: 8 },
  avatarText: { fontFamily: Typography.Fonts.displayBold, fontSize: 36, color: '#fff' },
  editAvatarBtn: { position: 'absolute', bottom: 4, right: 0, width: 30, height: 30, borderRadius: 15, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: Colors.pageBg },
  ownerLabel: { fontFamily: Typography.Fonts.bodyBold, fontSize: 11, color: Colors.primary, letterSpacing: 1.4 },

  formWrap: { paddingHorizontal: Spacing[5] },
  fieldWrap: { marginBottom: Spacing[4] },
  fieldLabel: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginBottom: Spacing[2] },
  fieldBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.card, borderRadius: BorderRadius.xl, borderWidth: 1, borderColor: Colors.borderLight, paddingHorizontal: Spacing[4], height: 54 },
  fieldBoxLocked: { backgroundColor: Colors.pageBg },
  fieldInput: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  fieldInputLocked: { color: Colors.textTertiary },
  changeLinkText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.primary, marginTop: Spacing[2] },
  helper: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textTertiary, fontStyle: 'italic', marginTop: Spacing[1] },

  bentoRow: { flexDirection: 'row', gap: Spacing[3], paddingHorizontal: Spacing[5], marginBottom: Spacing[5] },
  bentoCard: { flex: 1, backgroundColor: Colors.card, borderRadius: BorderRadius.xl, padding: Spacing[4], borderWidth: 1, borderColor: Colors.borderLight },
  bentoAccent: { borderLeftWidth: 4, borderLeftColor: Colors.primary },
  bentoLabel: { fontFamily: Typography.Fonts.bodyBold, fontSize: 9, color: Colors.textTertiary, letterSpacing: 0.8, marginBottom: 4 },
  bentoValue: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  bentoValueGreen: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.primary },

  saveBtn: { marginHorizontal: Spacing[5], backgroundColor: Colors.primary, borderRadius: BorderRadius['2xl'], height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing[2], marginBottom: Spacing[3], shadowColor: Colors.primary, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 16, elevation: 6 },
  saveBtnText: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base, color: '#fff' },
});
