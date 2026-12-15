import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import type { PlayerProfileScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { VenueCard } from '../../../components/shared/VenueCard';
import { DataService } from '../../../services/data.service';
import { ErrorState } from '../../../components/shared/ErrorState';
import { errorMessage } from '../../../utils/errors';
import type { Venue } from '../../../types/models';

type Props = PlayerProfileScreenProps<'Favorites'>;

export default function FavoritesScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [favorites, setFavorites] = useState<Venue[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const loadFavorites = useCallback(() => {
    setLoadError(null);
    DataService.getFavorites()
      .then(setFavorites)
      .catch((e) => setLoadError(errorMessage(e, 'Could not load your favorites.')))
      .finally(() => setLoading(false));
  }, []);
  useFocusEffect(loadFavorites);

  // Jump to the Home tab's Ground Details (GroundDetails isn't in the Profile stack).
  const openVenue = (venueId: string) =>
    (navigation.getParent() as any)?.navigate('HomeTab', { screen: 'GroundDetails', params: { venueId } });

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title="Favorites" onBack={() => navigation.goBack()} />
      </View>

      <FlatList
        data={favorites}
        keyExtractor={(v, index) => v.venueId || (v as any)._id || (v as any).id || `fav-${index}`}
        contentContainerStyle={{ padding: Spacing[5], paddingBottom: Spacing[10] }}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => <VenueCard venue={item} onPress={() => openVenue(item.venueId)} />}
        ListEmptyComponent={
          loading ? (
            <LoadingSpinner message="Loading favorites..." style={{ paddingVertical: Spacing[12] }} />
          ) : loadError ? (
            <ErrorState message={loadError} onRetry={() => { setLoading(true); loadFavorites(); }} />
          ) : (
            <View style={styles.empty}>
              <View style={styles.emptyIcon}><Icon name="heart-outline" size={32} color={Colors.textTertiary} /></View>
              <Text style={styles.emptyTitle}>No favorites yet</Text>
              <Text style={styles.emptyText}>Tap the heart on any ground to save it here.</Text>
            </View>
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },
  empty: { alignItems: 'center', paddingTop: Spacing[16], gap: Spacing[2] },
  emptyIcon: { width: 80, height: 80, borderRadius: 40, backgroundColor: Colors.sectionBg, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing[2] },
  emptyTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.lg, color: Colors.textPrimary },
  emptyText: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textSecondary, textAlign: 'center', paddingHorizontal: Spacing[6] },
});
