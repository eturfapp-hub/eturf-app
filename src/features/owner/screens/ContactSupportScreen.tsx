import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Linking, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { OwnerSettingsScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon, IconName } from '../../../components/ui/Icon';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { SUPPORT_PHONE, SUPPORT_WHATSAPP, SUPPORT_HOURS, SUPPORT_EMAIL } from '../../../constants/supportContent';

type Props = OwnerSettingsScreenProps<'ContactSupport'>;

function ChannelRow({
  icon, title, subtitle, onPress,
}: {
  icon: IconName; title: string; subtitle: string; onPress: () => void;
}) {
  return (
    <TouchableOpacity style={styles.channel} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.channelIcon}><Icon name={icon} size={20} color={Colors.primary} /></View>
      <View style={{ flex: 1 }}>
        <Text style={styles.channelTitle}>{title}</Text>
        <Text style={styles.channelSub}>{subtitle}</Text>
      </View>
      <Icon name="chevron-forward" size={18} color={Colors.textTertiary} />
    </TouchableOpacity>
  );
}

export default function ContactSupportScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();

  const open = (url: string, fallback: string) =>
    Linking.openURL(url).catch(() => Alert.alert('Unavailable', fallback));

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title="Contact Support" onBack={() => navigation.goBack()} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: Spacing[5], paddingBottom: insets.bottom + Spacing[10] }}>
        {/* Priority banner */}
        <View style={styles.banner}>
          <View style={styles.bannerIcon}><Icon name="flash" size={18} color={Colors.white} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.bannerTitle}>Priority Owner Support</Text>
            <Text style={styles.bannerSub}>Ground owners are routed to a dedicated team.</Text>
          </View>
        </View>

        <View style={styles.group}>
          <ChannelRow
            icon="logo-whatsapp"
            title="Live Chat on WhatsApp"
            subtitle="Avg. reply within 2 minutes"
            onPress={() => open(SUPPORT_WHATSAPP, `WhatsApp is not available. Call us at ${SUPPORT_PHONE}.`)}
          />
          <View style={styles.divider} />
          <ChannelRow
            icon="call-outline"
            title="Call the Hotline"
            subtitle={SUPPORT_PHONE}
            onPress={() => open(`tel:${SUPPORT_PHONE}`, `Reach us at ${SUPPORT_PHONE} (${SUPPORT_HOURS}).`)}
          />
          <View style={styles.divider} />
          <ChannelRow
            icon="mail-outline"
            title="Email Us"
            subtitle={SUPPORT_EMAIL}
            onPress={() => open(`mailto:${SUPPORT_EMAIL}`, `Write to us at ${SUPPORT_EMAIL}.`)}
          />
        </View>

        <View style={styles.hoursCard}>
          <Icon name="time-outline" size={16} color={Colors.textSecondary} />
          <Text style={styles.hoursText}>Support hours: {SUPPORT_HOURS}</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  banner: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing[3],
    backgroundColor: Colors.primary, borderRadius: BorderRadius['2xl'],
    padding: Spacing[4], marginBottom: Spacing[5],
  },
  bannerIcon: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center', justifyContent: 'center',
  },
  bannerTitle: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.base, color: Colors.white },
  bannerSub: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: 'rgba(255,255,255,0.85)', marginTop: 1 },

  group: { backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], overflow: 'hidden' },
  channel: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3], padding: Spacing[4] },
  channelIcon: {
    width: 42, height: 42, borderRadius: BorderRadius.lg, backgroundColor: Colors.primaryLight,
    alignItems: 'center', justifyContent: 'center',
  },
  channelTitle: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  channelSub: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginTop: 1 },
  divider: { height: 1, backgroundColor: Colors.borderLight, marginLeft: Spacing[4] + 42 + Spacing[3] },

  hoursCard: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing[2],
    backgroundColor: Colors.sectionBg, borderRadius: BorderRadius.xl,
    padding: Spacing[4], marginTop: Spacing[4],
  },
  hoursText: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.sm, color: Colors.textSecondary },
});
