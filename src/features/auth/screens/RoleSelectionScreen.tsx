import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { AuthScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon, IconName } from '../../../components/ui/Icon';
import { Button } from '../../../components/ui/Button';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';

type Props = AuthScreenProps<'RoleSelect'>;
type Role = 'player' | 'owner';

const ROLES: { role: Role; icon: IconName; title: string; desc: string }[] = [
  { role: 'player', icon: 'football', title: "I'm a Player", desc: 'Discover and book turfs, invite friends and rate your matches.' },
  { role: 'owner',  icon: 'business', title: "I'm an Owner", desc: 'List your grounds, manage slots and track bookings & revenue.' },
];

export default function RoleSelectionScreen({ navigation }: Props) {
  const [selected, setSelected] = useState<Role>('player');

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader onBack={() => navigation.goBack()} />
      <View style={styles.body}>
        <Text style={styles.step}>STEP 1 OF 2</Text>
        <Text style={styles.title}>How will you{'\n'}use Eturf?</Text>
        <Text style={styles.subtitle}>You can switch between modes anytime later.</Text>

        <View style={{ gap: Spacing[4], marginTop: Spacing[6] }}>
          {ROLES.map((r) => {
            const sel = selected === r.role;
            return (
              <TouchableOpacity key={r.role} activeOpacity={0.9} onPress={() => setSelected(r.role)} style={[styles.card, sel && styles.cardSel]}>
                <View style={[styles.cardIcon, sel && styles.cardIconSel]}>
                  <Icon name={r.icon} size={26} color={sel ? Colors.white : Colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{r.title}</Text>
                  <Text style={styles.cardDesc}>{r.desc}</Text>
                </View>
                <View style={[styles.radio, sel && styles.radioSel]}>
                  {sel && <Icon name="checkmark" size={14} color={Colors.white} />}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={styles.footer}>
        <Button label="Continue" size="lg" onPress={() => navigation.navigate('ProfileSetup', { role: selected })} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },
  body: { flex: 1, paddingHorizontal: Spacing[5], paddingTop: Spacing[4] },
  step: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.xs, color: Colors.primary, letterSpacing: 1.4, marginBottom: Spacing[3] },
  title: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['3xl'], color: Colors.textPrimary, letterSpacing: -0.8, lineHeight: 34 },
  subtitle: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textSecondary, marginTop: Spacing[2] },

  card: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3], backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[4], borderWidth: 1.5, borderColor: Colors.card },
  cardSel: { borderColor: Colors.primary, backgroundColor: Colors.surfaceAlt },
  cardIcon: { width: 52, height: 52, borderRadius: BorderRadius.xl, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  cardIconSel: { backgroundColor: Colors.primary },
  cardTitle: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.lg, color: Colors.textPrimary },
  cardDesc: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginTop: 2, lineHeight: 18 },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center' },
  radioSel: { backgroundColor: Colors.primary, borderColor: Colors.primary },

  footer: { paddingHorizontal: Spacing[5], paddingBottom: Spacing[4] },
});
