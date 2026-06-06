import React, { useState } from 'react';
import { View, Text, ScrollView, Switch, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { OwnerScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { Chip } from '../../../components/ui/Chip';
import { Badge } from '../../../components/ui/Badge';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { SectionLabel } from '../../../components/ui/SectionLabel';
import { pitches, slotsForDate } from '../../../services/mockData';

type Props = OwnerScreenProps<'SlotManagement'>;

const DATES = [
  { day: 'Wed', date: 11 }, { day: 'Thu', date: 12 }, { day: 'Fri', date: 13 },
  { day: 'Sat', date: 14 }, { day: 'Sun', date: 15 }, { day: 'Mon', date: 16 },
];

export default function SlotManagementScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const venuePitches = pitches.filter((p) => p.venueId === route.params.venueId);
  const [pitchId, setPitchId] = useState(venuePitches[0]?.pitchId ?? '');
  const [dateIdx, setDateIdx] = useState(0);
  const slots = slotsForDate(route.params.venueId, pitchId, '2026-06-13');
  const [enabled, setEnabled] = useState<Record<string, boolean>>({});

  const fmt = (t: string) => {
    const h = parseInt(t.split(':')[0], 10);
    return `${h > 12 ? h - 12 : h}:00 ${h >= 12 ? 'PM' : 'AM'}`;
  };

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title="Slot Management" onBack={() => navigation.goBack()} rightIcon="calendar-outline" />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: Spacing[10] }}>
        {/* Date picker */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dateRow}>
          {DATES.map((d, i) => {
            const sel = i === dateIdx;
            return (
              <View key={i} style={[styles.dateCard, sel && styles.dateCardSel]} onTouchEnd={() => setDateIdx(i)}>
                <Text style={[styles.dateDay, sel && styles.dateTextSel]}>{d.day}</Text>
                <Text style={[styles.dateNum, sel && styles.dateTextSel]}>{d.date}</Text>
              </View>
            );
          })}
        </ScrollView>

        {/* Pitch filter */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pitchRow}>
          {venuePitches.map((p) => (
            <Chip key={p.pitchId} label={p.name} active={p.pitchId === pitchId} onPress={() => setPitchId(p.pitchId)} style={{ marginRight: Spacing[2] }} />
          ))}
        </ScrollView>

        {/* Slots */}
        <SectionLabel style={styles.section}>Slots — Fri, 13 Jun</SectionLabel>
        <View style={styles.list}>
          {slots.map((s, i) => {
            const on = enabled[s.slotId] ?? s.status !== 'inactive';
            return (
              <View key={s.slotId} style={[styles.slotRow, i < slots.length - 1 && styles.slotGap]}>
                <View style={styles.slotTimeWrap}>
                  <Icon name="time-outline" size={18} color={on ? Colors.primary : Colors.textTertiary} />
                  <View>
                    <Text style={[styles.slotTime, !on && styles.slotMuted]}>{fmt(s.startTime)}</Text>
                    <Text style={styles.slotPrice}>৳{s.price.toLocaleString()} {s.isNightRate ? '· Night' : '· Day'}</Text>
                  </View>
                </View>
                {s.status === 'booked'
                  ? <Badge label="Booked" variant="booked" />
                  : <Switch
                      value={on}
                      onValueChange={(v) => setEnabled((e) => ({ ...e, [s.slotId]: v }))}
                      trackColor={{ false: Colors.interactive, true: Colors.primary }}
                      thumbColor={Colors.white}
                    />}
              </View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  dateRow: { gap: Spacing[2], paddingHorizontal: Spacing[5], paddingTop: Spacing[2] },
  dateCard: { width: 56, paddingVertical: Spacing[3], borderRadius: BorderRadius.lg, backgroundColor: Colors.card, alignItems: 'center', borderWidth: 1, borderColor: Colors.borderLight },
  dateCardSel: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  dateDay: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: 11, color: Colors.textTertiary },
  dateNum: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.lg, color: Colors.textPrimary, marginTop: 2 },
  dateTextSel: { color: Colors.white },

  pitchRow: { paddingHorizontal: Spacing[5], paddingTop: Spacing[4] },
  section: { marginTop: Spacing[5], marginBottom: Spacing[3], marginHorizontal: Spacing[5] },
  list: { backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[4], marginHorizontal: Spacing[5] },
  slotRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  slotGap: { marginBottom: Spacing[4] },
  slotTimeWrap: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3] },
  slotTime: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  slotMuted: { color: Colors.textTertiary },
  slotPrice: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginTop: 1 },
});
