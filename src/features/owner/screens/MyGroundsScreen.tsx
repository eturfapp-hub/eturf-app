import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { DataService } from '../../../services/data.service';
import { ErrorState } from '../../../components/shared/ErrorState';
import { errorMessage } from '../../../utils/errors';
import type { Venue } from '../../../types/models';
import { useAccess } from '../../../store/staffAccessStore';

export default function MyGroundsScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  // Staff cannot create venues, and may edit only venues where they hold manage_profile (ET-052).
  const { isOwner, can } = useAccess();
  const [loading, setLoading] = useState(true);
  const [grounds, setGrounds] = useState<Venue[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const loadGrounds = useCallback(() => {
    setLoadError(null);
    DataService.getOwnerVenues()
      .then(setGrounds)
      .catch((e) => setLoadError(errorMessage(e, 'Could not load your grounds.')))
      .finally(() => setLoading(false));
  }, []);
  useFocusEffect(loadGrounds);

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title="My Grounds" onBack={navigation.canGoBack() ? () => navigation.goBack() : undefined} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: Spacing[5], paddingBottom: insets.bottom + Spacing[10] }}>
        <Text style={styles.sectionChip}>MANAGEMENT</Text>
        <Text style={styles.headline}>My Grounds</Text>

        {/* Add New Ground CTA (owners only) */}
        {isOwner && <TouchableOpacity
          style={styles.addBtn}
          activeOpacity={0.85}
          onPress={() => navigation.navigate('AddGround')}
        >
          <Icon name="add-circle" size={20} color="#fff" />
          <Text style={styles.addBtnText}>Add New Ground</Text>
        </TouchableOpacity>}

        {/* Grounds list */}
        {loading ? (
          <LoadingSpinner message="Loading your grounds..." style={{ paddingVertical: Spacing[10] }} />
        ) : loadError && grounds.length === 0 ? (
          <ErrorState message={loadError} onRetry={() => { setLoading(true); loadGrounds(); }} />
        ) : (
          grounds.map((g, idx) => {
            const active = g.status === 'active';
            const gVenueId = g.venueId ?? (g as any)._id ?? `ground-${idx}`;
            return (
            <TouchableOpacity
              key={gVenueId}
              style={[styles.groundCard, !active && styles.groundCardInactive]}
              activeOpacity={0.8}
              onPress={() => navigation.navigate('OwnerGroundDetails', { venueId: gVenueId })}
            >
              <View style={styles.groundLeft}>
                <View style={styles.groundIconBox}>
                  <Icon name="football" size={20} color={active ? Colors.primary : Colors.textTertiary} />
                </View>
                <View style={styles.groundInfo}>
                  <Text style={[styles.groundName, !active && styles.groundNameInactive]}>{g.name}</Text>
                  <View style={styles.groundLocRow}>
                    <Icon name="location-outline" size={13} color={Colors.textTertiary} />
                    <Text style={styles.groundAddr}>{g.address}</Text>
                  </View>
                </View>
              </View>
              <View style={styles.groundRight}>
                <View style={[styles.statusPill, { backgroundColor: active ? '#E8F5EE' : '#EDF2F7' }]}>
                  <Text style={[styles.statusPillText, { color: active ? '#237A46' : '#4A5568' }]}>
                    {active ? 'ACTIVE' : 'INACTIVE'}
                  </Text>
                </View>
                {can('manage_profile', gVenueId) && <TouchableOpacity
                  style={styles.editBtn}
                  activeOpacity={0.8}
                  onPress={() => navigation.navigate('EditGround', { venueId: gVenueId })}
                >
                  <Icon name="create-outline" size={14} color={Colors.primary} />
                  <Text style={styles.editBtnText}>Edit</Text>
                </TouchableOpacity>}
              </View>
            </TouchableOpacity>
            );
          })
        )}

        {/* Expansion hint */}
        <View style={styles.hintCard}>
          <Icon name="business-outline" size={22} color={Colors.textTertiary} />
          <View style={styles.hintInfo}>
            <Text style={styles.hintTitle}>Looking to scale your business?</Text>
            <Text style={styles.hintSub}>Add more grounds to reach more players across the city.</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  sectionChip: { fontFamily: Typography.Fonts.bodyBold, fontSize: 10, color: Colors.primary, letterSpacing: 1.4, marginBottom: Spacing[2] },
  headline: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['2xl'], color: Colors.textPrimary, letterSpacing: -0.4, marginBottom: Spacing[4] },

  addBtn: { backgroundColor: Colors.primary, borderRadius: BorderRadius['2xl'], height: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing[2], marginBottom: Spacing[4], shadowColor: Colors.primary, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 16, elevation: 6 },
  addBtnText: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base, color: '#fff' },

  groundCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[4], marginBottom: Spacing[3], shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 12, elevation: 3 },
  groundCardInactive: { opacity: 0.7 },
  groundLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: Spacing[3] },
  groundIconBox: { width: 48, height: 48, borderRadius: BorderRadius.xl, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  groundInfo: { flex: 1 },
  groundName: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary, marginBottom: 4 },
  groundNameInactive: { color: Colors.textSecondary },
  groundLocRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  groundAddr: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textTertiary },
  groundRight: { alignItems: 'flex-end', gap: Spacing[2] },
  statusPill: { borderRadius: BorderRadius.full, paddingHorizontal: Spacing[2], paddingVertical: 2 },
  statusPillText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 10, letterSpacing: 0.4 },
  editBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.primaryLight, borderRadius: BorderRadius.lg, paddingHorizontal: Spacing[3], paddingVertical: Spacing[1] },
  editBtnText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.primary },

  hintCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3], borderWidth: 1.5, borderColor: Colors.border, borderStyle: 'dashed', borderRadius: BorderRadius['2xl'], padding: Spacing[4] },
  hintInfo: { flex: 1 },
  hintTitle: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textSecondary, marginBottom: 3 },
  hintSub: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textTertiary, lineHeight: 18 },
});
