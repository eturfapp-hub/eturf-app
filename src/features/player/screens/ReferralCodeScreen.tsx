import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Share } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import * as Clipboard from 'expo-clipboard';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { Button } from '../../../components/ui/Button';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { DataService } from '../../../services/data.service';
import { errorMessage } from '../../../utils/errors';
import { useAuthStore } from '../../../store/authStore';

export default function ReferralCodeScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const { user } = useAuthStore();
  const [copied, setCopied] = useState(false);
  const [stats, setStats] = useState<{ invited: number; earned: number } | null>(null);
  const [statsError, setStatsError] = useState<string | null>(null);
  useEffect(() => {
    DataService.getReferral()
      .then((d) => setStats({ invited: d.totalReferrals ?? 0, earned: (d.rewardedReferrals ?? 0) * 20 }))
      .catch((e) => setStatsError(errorMessage(e, 'Could not load your referral stats.')));
  }, []);

  const copyCode = async () => {
    await Clipboard.setStringAsync(user?.referralCode ?? '');
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const shareInvite = () =>
    Share.share({
      message: `Join me on Eturf and book football turfs across Dhaka! Use my code ${user?.referralCode ?? ''} and we both get ৳20. ⚽`,
    }).catch(() => {});

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title="Referral Code" onBack={() => navigation.goBack()} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: Spacing[5], paddingBottom: Spacing[10] }}>
        {/* Reward illustration */}
        <View style={styles.illustration}>
          <View style={styles.giftCircle}><Icon name="gift" size={40} color={Colors.primary} /></View>
          <Text style={styles.title}>Give ৳20, Get ৳20</Text>
          <Text style={styles.subtitle}>
            Invite a friend to Eturf. When they complete their first booking, you both earn ৳20 credit.
          </Text>
        </View>

        {/* Code card */}
        <Text style={styles.codeLabel}>YOUR REFERRAL CODE</Text>
        <View style={styles.codeCard}>
          <Text style={styles.code}>{user?.referralCode ?? ''}</Text>
          <TouchableOpacity style={styles.copyBtn} onPress={copyCode} activeOpacity={0.7}>
            <Icon name={copied ? 'checkmark' : 'copy-outline'} size={16} color={Colors.primary} />
            <Text style={styles.copyText}>{copied ? 'Copied' : 'Copy'}</Text>
          </TouchableOpacity>
        </View>

        {/* Stats */}
        <View style={styles.statRow}>
          <View style={styles.statBox}><Text style={styles.statNum}>{stats ? stats.invited : '–'}</Text><Text style={styles.statLabel}>Invited</Text></View>
          <View style={styles.statBox}><Text style={styles.statNum}>{stats ? `৳${stats.earned}` : '–'}</Text><Text style={styles.statLabel}>Earned</Text></View>
        </View>
        {statsError ? <Text style={styles.statLabel}>{statsError}</Text> : null}

        <Button
          label="Share Invite Link"
          size="lg"
          leftIcon={<Icon name="share-social-outline" size={18} color={Colors.white} />}
          onPress={shareInvite}
          style={{ marginTop: Spacing[6] }}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  illustration: { alignItems: 'center', marginTop: Spacing[4], marginBottom: Spacing[7] },
  giftCircle: { width: 88, height: 88, borderRadius: 44, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing[4] },
  title: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['2xl'], color: Colors.textPrimary, letterSpacing: -0.4 },
  subtitle: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textSecondary, textAlign: 'center', lineHeight: 22, marginTop: Spacing[2], paddingHorizontal: Spacing[2] },

  codeLabel: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.xs, color: Colors.textTertiary, letterSpacing: 1.4, marginBottom: Spacing[2] },
  codeCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: Colors.card, borderRadius: BorderRadius.xl, paddingVertical: Spacing[4], paddingHorizontal: Spacing[5], borderWidth: 1.5, borderColor: Colors.primary, borderStyle: 'dashed' },
  code: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.xl, color: Colors.textPrimary, letterSpacing: 1 },
  copyBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: Colors.primaryLight, borderRadius: BorderRadius.lg, paddingHorizontal: Spacing[3], paddingVertical: Spacing[2] },
  copyText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.primary },

  statRow: { flexDirection: 'row', gap: Spacing[3], marginTop: Spacing[5] },
  statBox: { flex: 1, backgroundColor: Colors.card, borderRadius: BorderRadius.xl, padding: Spacing[4], alignItems: 'center' },
  statNum: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['2xl'], color: Colors.primary },
  statLabel: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginTop: 2 },
});
