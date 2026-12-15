import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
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
import type { Offer } from '../../../types/models';

// NOTE: this screen is not registered in any navigator yet (unreachable); it only needs goBack().
type Props = { navigation: { goBack: () => void } };

export default function OffersScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const loadOffers = () => {
    setLoadError(null);
    DataService.getOffers()
      .then(setOffers)
      .catch((e) => setLoadError(errorMessage(e, 'Could not load offers.')))
      .finally(() => setLoading(false));
  };
  useEffect(loadOffers, []);

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title="Offers" onBack={() => navigation.goBack()} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: Spacing[5], paddingBottom: Spacing[10] }}>
        {loading ? (
          <LoadingSpinner message="Loading offers..." style={{ paddingVertical: Spacing[10] }} />
        ) : loadError ? (
          <ErrorState message={loadError} onRetry={() => { setLoading(true); loadOffers(); }} />
        ) : (
          offers.map((o, idx) => (
          <View key={o.id || (o as any)._id || `offer-${idx}`} style={styles.card}>
            <View style={[styles.iconWrap, { backgroundColor: o.color }]}>
              <Icon name="pricetag" size={22} color={Colors.white} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{o.title}</Text>
              <Text style={styles.subtitle}>{o.subtitle}</Text>
              <View style={styles.codeRow}>
                <View style={styles.codePill}><Text style={styles.codeText}>{o.code}</Text></View>
                <TouchableOpacity><Text style={styles.apply}>Apply</Text></TouchableOpacity>
              </View>
            </View>
          </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },
  card: { flexDirection: 'row', gap: Spacing[4], backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[4], marginBottom: Spacing[4], shadowColor: Colors.textPrimary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.04, shadowRadius: 14, elevation: 1 },
  iconWrap: { width: 48, height: 48, borderRadius: BorderRadius.lg, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.md, color: Colors.textPrimary },
  subtitle: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginTop: 2 },
  codeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: Spacing[3] },
  codePill: { backgroundColor: Colors.sectionBg, borderRadius: BorderRadius.md, paddingHorizontal: Spacing[3], paddingVertical: Spacing[1.5], borderWidth: 1, borderColor: Colors.borderLight, borderStyle: 'dashed' },
  codeText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.textPrimary, letterSpacing: 0.5 },
  apply: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.primary },
});
