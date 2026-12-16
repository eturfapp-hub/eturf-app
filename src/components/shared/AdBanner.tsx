import React, { useEffect, useState } from 'react';
import { Image, TouchableOpacity, StyleSheet, FlatList, Linking, useWindowDimensions } from 'react-native';
import { Colors } from '../../theme/colors';
import { BorderRadius, Spacing } from '../../theme/spacing';
import { DataService } from '../../services/data.service';
import { adAction, usableAds, type Ad } from '../../utils/ads';

type Props = {
  /** Called with a venue id when the player taps a venue ad. */
  onOpenVenue: (venueId: string) => void;
  position?: string;
};

const HEIGHT = 120;

/**
 * Live ads from the API (ET-085). Shows nothing while loading, when there are none, or if the request fails: an ad
 * slot must never get in the way of the screen. A link ad opens only an https address.
 */
export function AdBanner({ onOpenVenue, position = 'home_hero' }: Props) {
  const { width } = useWindowDimensions();
  const [ads, setAds] = useState<Ad[]>([]);

  useEffect(() => {
    let live = true;
    DataService.getAds(position)
      .then((list: unknown) => { if (live) setAds(usableAds(list)); })
      .catch(() => { /* an ad slot that fails stays empty */ });
    return () => { live = false; };
  }, [position]);

  if (!ads.length) return null;
  const cardWidth = width - Spacing[4] * 2;

  const open = (ad: Ad) => {
    const action = adAction(ad);
    if (!action) return;
    if (action.kind === 'venue') onOpenVenue(action.venueId);
    else Linking.openURL(action.url).catch(() => {});
  };

  return (
    <FlatList
      horizontal
      data={ads}
      keyExtractor={(a) => a.adId}
      showsHorizontalScrollIndicator={false}
      snapToInterval={cardWidth + Spacing[3]}
      decelerationRate="fast"
      contentContainerStyle={styles.list}
      renderItem={({ item }) => (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => open(item)}
          accessibilityRole="imagebutton"
          accessibilityLabel={`Ad: ${item.title}`}
          style={{ width: cardWidth }}
        >
          <Image source={{ uri: item.imageUrl }} style={styles.image} resizeMode="cover" accessibilityLabel={item.title} />
        </TouchableOpacity>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: { gap: Spacing[3], paddingVertical: Spacing[2] },
  image: { width: '100%', height: HEIGHT, borderRadius: BorderRadius.xl, backgroundColor: Colors.borderLight },
});
