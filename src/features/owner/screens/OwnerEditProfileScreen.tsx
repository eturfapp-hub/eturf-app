import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, TextInput, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { OwnerSettingsScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { useProfilePhoto } from '../../../hooks/useProfilePhoto';

type Props = OwnerSettingsScreenProps<'OwnerEditProfile'>;

export default function OwnerEditProfileScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [name, setName]         = useState('Rakib Ahmed');
  const [email, setEmail]       = useState('rakib@eturf.app');
  const [phone, setPhone]       = useState('+880 171 000 0000');
  const [business, setBusiness] = useState('Dhaka Arena Complex');
  const { photo, pickPhoto } = useProfilePhoto();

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
                <Text style={styles.avatarText}>{name.trim()[0]?.toUpperCase() ?? '?'}</Text>
              </View>
            )}
            <TouchableOpacity style={styles.editAvatarBtn} activeOpacity={0.8} onPress={pickPhoto}>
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
              <TextInput style={[styles.fieldInput, { flex: 1 }]} value={name} onChangeText={setName} />
              <Icon name="person-outline" size={18} color={Colors.textTertiary} />
            </View>
          </View>

          {/* Email */}
          <View style={styles.fieldWrap}>
            <Text style={styles.fieldLabel}>Email Address</Text>
            <View style={styles.fieldBox}>
              <TextInput style={[styles.fieldInput, { flex: 1 }]} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
              <Icon name="mail-outline" size={18} color={Colors.textTertiary} />
            </View>
          </View>

          {/* Phone */}
          <View style={styles.fieldWrap}>
            <Text style={styles.fieldLabel}>Phone Number</Text>
            <View style={styles.fieldBox}>
              <TextInput style={[styles.fieldInput, { flex: 1 }]} value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
              <Icon name="call-outline" size={18} color={Colors.textTertiary} />
            </View>
          </View>

          {/* Business */}
          <View style={styles.fieldWrap}>
            <Text style={styles.fieldLabel}>Business Name</Text>
            <View style={styles.fieldBox}>
              <TextInput style={[styles.fieldInput, { flex: 1 }]} value={business} onChangeText={setBusiness} />
              <Icon name="briefcase-outline" size={18} color={Colors.textTertiary} />
            </View>
          </View>
        </View>

        {/* Profile meta bento */}
        <View style={styles.bentoRow}>
          <View style={[styles.bentoCard, styles.bentoAccent]}>
            <Text style={styles.bentoLabel}>ACCOUNT STATUS</Text>
            <Text style={styles.bentoValueGreen}>Verified</Text>
          </View>
          <View style={styles.bentoCard}>
            <Text style={styles.bentoLabel}>TIER</Text>
            <Text style={styles.bentoValue}>Elite Owner</Text>
          </View>
        </View>

        {/* Save */}
        <TouchableOpacity style={styles.saveBtn} activeOpacity={0.85} onPress={() => navigation.goBack()}>
          <Icon name="checkmark-circle" size={20} color="#fff" />
          <Text style={styles.saveBtnText}>Save Changes</Text>
        </TouchableOpacity>
        <Text style={styles.lastUpdated}>Last updated: Jun 14, 2026</Text>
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
  fieldInput: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.base, color: Colors.textPrimary },

  bentoRow: { flexDirection: 'row', gap: Spacing[3], paddingHorizontal: Spacing[5], marginBottom: Spacing[5] },
  bentoCard: { flex: 1, backgroundColor: Colors.card, borderRadius: BorderRadius.xl, padding: Spacing[4], borderWidth: 1, borderColor: Colors.borderLight },
  bentoAccent: { borderLeftWidth: 4, borderLeftColor: Colors.primary },
  bentoLabel: { fontFamily: Typography.Fonts.bodyBold, fontSize: 9, color: Colors.textTertiary, letterSpacing: 0.8, marginBottom: 4 },
  bentoValue: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  bentoValueGreen: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.primary },

  saveBtn: { marginHorizontal: Spacing[5], backgroundColor: Colors.primary, borderRadius: BorderRadius['2xl'], height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing[2], marginBottom: Spacing[3], shadowColor: Colors.primary, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 16, elevation: 6 },
  saveBtnText: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base, color: '#fff' },
  lastUpdated: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textTertiary, textAlign: 'center' },
});
