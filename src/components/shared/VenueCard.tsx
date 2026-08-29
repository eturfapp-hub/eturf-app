import React, { useState, useEffect } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet, FlatList, Pressable } from 'react-native';
import { Colors } from '../../theme/colors';
import { Typography } from '../../theme/typography';
import { BorderRadius, Spacing } from '../../theme/spacing';
import { Icon } from '../ui/Icon';
import { Button } from '../ui/Button';
import { DataService } from '../../services/data.service';
import type { Venue } from '../../types/models';

interface VenueCardProps {
  venue:    Venue;
  onPress:  () => void;
}

const badgeText: Record<string, string> = { popular: 'POPULAR', open_now: 'OPEN NOW' };

export function VenueCard({ venue, onPress }: VenueCardProps) {
  const [fav, setFav] = useState(!!venue.isFavorited);
  const [imageWidth, setImageWidth] = useState(0);
  const [activeImage, setActiveImage] = useState(0);

  useEffect(() => setFav(!!venue.isFavorited), [venue.venueId, venue.isFavorited]);

  const toggleFavorite = () => {
    const next = !fav;
    setFav(next);
    (next ? DataService.addFavorite(venue.venueId) : DataService.removeFavorite(venue.venueId)).catch(() =>
      setFav(!next),
    );
  };

  const images = venue.images?.length ? venue.images : [venue.coverImage];

  return (
    <TouchableOpacity activeOpacity={0.9} onPress={onPress} style={styles.card}>
      {/* ── Image header ── */}
      <View style={styles.imageWrap} onLayout={(e) => setImageWidth(e.nativeEvent.layout.width)}>
        {imageWidth > 0 && (
          <FlatList
            data={images}
            keyExtractor={(uri, i) => `${i}-${uri}`}
            horizontal
            pagingEnabled
            bounces={false}
            showsHorizontalScrollIndicator={false}
            getItemLayout={(_, index) => ({ length: imageWidth, offset: imageWidth * index, index })}
            onMomentumScrollEnd={(e) => {
              setActiveImage(Math.round(e.nativeEvent.contentOffset.x / imageWidth));
            }}
            renderItem={({ item }) => (
              <Pressable onPress={onPress}>
                <Image source={{ uri: item }} style={[styles.image, { width: imageWidth }]} />
              </Pressable>
            )}
          />
        )}

        {venue.badge && (
          <View style={styles.badge} pointerEvents="none">
            <Text style={styles.badgeText}>{badgeText[venue.badge]}</Text>
          </View>
        )}

        <View style={styles.ratingPill} pointerEvents="none">
          <Icon name="star" size={12} color="#F5A623" />
          <Text style={styles.ratingText}>{venue.avgRating.toFixed(1)}</Text>
        </View>

        <TouchableOpacity style={styles.heart} onPress={toggleFavorite} hitSlop={hit}>
          <Icon name={fav ? 'heart' : 'heart-outline'} size={18} color={fav ? Colors.error : Colors.white} />
        </TouchableOpacity>

        {images.length > 1 && (
          <View style={styles.dots} pointerEvents="none">
            {images.map((_, i) => (
              <View key={i} style={[styles.dot, i === activeImage && styles.dotActive]} />
            ))}
          </View>
        )}
      </View>

      {/* ── Body ── */}
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>{venue.name}</Text>

        <View style={styles.locationRow}>
          <Icon name="location-outline" size={14} color={Colors.textSecondary} />
          <Text style={styles.location} numberOfLines={1}>{venue.address}</Text>
        </View>

        <View style={styles.availRow}>
          <View style={[styles.availDot, { backgroundColor: venue.badge === 'open_now' ? Colors.success : Colors.textTertiary }]} />
          <Text style={styles.availText} numberOfLines={1}>
            Next available: <Text style={{ color: venue.badge === 'open_now' ? Colors.success : Colors.textPrimary }}>{venue.nextAvailable}</Text>
          </Text>
        </View>

        <View style={styles.footer}>
          <View>
            <Text style={styles.startingLabel}>STARTING FROM</Text>
            <Text style={styles.price}>
              ৳{venue.dayRate.toLocaleString()}<Text style={styles.priceUnit}>/hr</Text>
            </Text>
          </View>
          <Button label="View Details" onPress={onPress} size="sm" fullWidth={false} />
        </View>
      </View>
    </TouchableOpacity>
  );
}

const hit = { top: 8, bottom: 8, left: 8, right: 8 };

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius['2xl'],
    marginBottom: Spacing[5],
    overflow: 'hidden',
    shadowColor: Colors.textPrimary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 20,
    elevation: 3,
  },
  imageWrap: { height: 180, backgroundColor: Colors.interactive },
  image:     { height: '100%' },

  badge: {
    position: 'absolute', top: Spacing[3], left: Spacing[3],
    backgroundColor: Colors.primary, borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing[2.5], paddingVertical: Spacing[1],
  },
  badgeText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 10, color: Colors.white, letterSpacing: 0.8 },

  ratingPill: {
    position: 'absolute', top: Spacing[3], right: Spacing[3],
    flexDirection: 'row', alignItems: 'center', gap: 3,
    backgroundColor: Colors.white, borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing[2.5], paddingVertical: Spacing[1],
  },
  ratingText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.textPrimary },

  heart: {
    position: 'absolute', bottom: Spacing[3], right: Spacing[3],
    width: 36, height: 36, borderRadius: BorderRadius.full,
    backgroundColor: 'rgba(0,0,0,0.28)', alignItems: 'center', justifyContent: 'center',
  },
  dots: {
    position: 'absolute', bottom: Spacing[3], left: 0, right: 0,
    flexDirection: 'row', justifyContent: 'center', gap: 5,
  },
  dot:       { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.5)' },
  dotActive: { backgroundColor: Colors.white, width: 16 },

  body: { padding: Spacing[4] },
  name: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.lg, color: Colors.textPrimary, marginBottom: Spacing[1] },

  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: Spacing[3] },
  location:    { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, flex: 1 },

  availRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: Spacing[3] },
  availDot:  { width: 6, height: 6, borderRadius: 3 },
  availText: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.sm, color: Colors.textSecondary },

  footer: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  startingLabel: { fontFamily: Typography.Fonts.bodyBold, fontSize: 10, color: Colors.textTertiary, letterSpacing: 1, marginBottom: 2 },
  price:     { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.xl, color: Colors.textPrimary },
  priceUnit: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.sm, color: Colors.textSecondary },
});
import React, { useState, useEffect } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet, FlatList, Pressable } from 'react-native';
import { Colors } from '../../theme/colors';
import { Typography } from '../../theme/typography';
import { BorderRadius, Spacing } from '../../theme/spacing';
import { Icon } from '../ui/Icon';
import { Button } from '../ui/Button';
import { DataService } from '../../services/data.service';
import type { Venue } from '../../types/models';

interface VenueCardProps {
  venue:    Venue;
  onPress:  () => void;
}

const badgeText: Record<string, string> = { popular: 'POPULAR', open_now: 'OPEN NOW' };

export function VenueCard({ venue, onPress }: VenueCardProps) {
  const [fav, setFav] = useState(!!venue.isFavorited);
  const [imageWidth, setImageWidth] = useState(0);
  const [activeImage, setActiveImage] = useState(0);

  useEffect(() => setFav(!!venue.isFavorited), [venue.venueId, venue.isFavorited]);

  const toggleFavorite = () => {
    const next = !fav;
    setFav(next);
    (next ? DataService.addFavorite(venue.venueId) : DataService.removeFavorite(venue.venueId)).catch(() =>
      setFav(!next),
    );
  };

  const images = venue.images?.length ? venue.images : [venue.coverImage];

  return (
    <TouchableOpacity activeOpacity={0.9} onPress={onPress} style={styles.card}>
      {/* ── Image header ── */}
      <View style={styles.imageWrap} onLayout={(e) => setImageWidth(e.nativeEvent.layout.width)}>
        {imageWidth > 0 && (
          <FlatList
            data={images}
            keyExtractor={(uri, i) => `${i}-${uri}`}
            horizontal
            pagingEnabled
            bounces={false}
            showsHorizontalScrollIndicator={false}
            getItemLayout={(_, index) => ({ length: imageWidth, offset: imageWidth * index, index })}
            onMomentumScrollEnd={(e) => {
              setActiveImage(Math.round(e.nativeEvent.contentOffset.x / imageWidth));
            }}
            renderItem={({ item }) => (
              <Pressable onPress={onPress}>
                <Image source={{ uri: item }} style={[styles.image, { width: imageWidth }]} />
              </Pressable>
            )}
          />
        )}

        {venue.badge && (
          <View style={styles.badge} pointerEvents="none">
            <Text style={styles.badgeText}>{badgeText[venue.badge]}</Text>
          </View>
        )}

        <View style={styles.ratingPill} pointerEvents="none">
          <Icon name="star" size={12} color="#F5A623" />
          <Text style={styles.ratingText}>{venue.avgRating.toFixed(1)}</Text>
        </View>

        <TouchableOpacity style={styles.heart} onPress={toggleFavorite} hitSlop={hit}>
          <Icon name={fav ? 'heart' : 'heart-outline'} size={18} color={fav ? Colors.error : Colors.white} />
        </TouchableOpacity>

        {images.length > 1 && (
          <View style={styles.dots} pointerEvents="none">
            {images.map((_, i) => (
              <View key={i} style={[styles.dot, i === activeImage && styles.dotActive]} />
            ))}
          </View>
        )}
      </View>

      {/* ── Body ── */}
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>{venue.name}</Text>

        <View style={styles.locationRow}>
          <Icon name="location-outline" size={14} color={Colors.textSecondary} />
          <Text style={styles.location} numberOfLines={1}>{venue.address}</Text>
        </View>

        <View style={[styles.availPill, venue.badge === 'open_now' ? styles.availOpen : styles.availSoon]}>
          <View style={[styles.availDot, { backgroundColor: venue.badge === 'open_now' ? Colors.success : Colors.warning }]} />
          <Text style={[styles.availText, { color: venue.badge === 'open_now' ? Colors.success : Colors.warning }]}>
            Next available: {venue.nextAvailable}
          </Text>
        </View>

        <View style={styles.footer}>
          <View>
            <Text style={styles.startingLabel}>STARTING FROM</Text>
            <Text style={styles.price}>
              ৳{venue.dayRate.toLocaleString()}<Text style={styles.priceUnit}>/hr</Text>
            </Text>
          </View>
          <Button label="View Details" onPress={onPress} size="sm" fullWidth={false} />
        </View>
      </View>
    </TouchableOpacity>
  );
}

const hit = { top: 8, bottom: 8, left: 8, right: 8 };

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius['2xl'],
    marginBottom: Spacing[5],
    overflow: 'hidden',
    shadowColor: Colors.textPrimary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 20,
    elevation: 3,
  },
  imageWrap: { height: 180, backgroundColor: Colors.interactive },
  image:     { height: '100%' },

  badge: {
    position: 'absolute', top: Spacing[3], left: Spacing[3],
    backgroundColor: Colors.primary, borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing[2.5], paddingVertical: Spacing[1],
  },
  badgeText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 10, color: Colors.white, letterSpacing: 0.8 },

  ratingPill: {
    position: 'absolute', top: Spacing[3], right: Spacing[3],
    flexDirection: 'row', alignItems: 'center', gap: 3,
    backgroundColor: Colors.white, borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing[2.5], paddingVertical: Spacing[1],
  },
  ratingText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.textPrimary },

  heart: {
    position: 'absolute', bottom: Spacing[3], right: Spacing[3],
    width: 36, height: 36, borderRadius: BorderRadius.full,
    backgroundColor: 'rgba(0,0,0,0.28)', alignItems: 'center', justifyContent: 'center',
  },
  dots: {
    position: 'absolute', bottom: Spacing[3], left: 0, right: 0,
    flexDirection: 'row', justifyContent: 'center', gap: 5,
  },
  dot:       { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.5)' },
  dotActive: { backgroundColor: Colors.white, width: 16 },

  body: { padding: Spacing[4] },
  name: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.lg, color: Colors.textPrimary, marginBottom: Spacing[1] },

  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: Spacing[3] },
  location:    { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, flex: 1 },

  availPill: {
    flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start',
    paddingHorizontal: Spacing[3], paddingVertical: Spacing[1.5],
    borderRadius: BorderRadius.md, marginBottom: Spacing[4],
  },
  availSoon: { backgroundColor: Colors.warningLight },
  availOpen: { backgroundColor: Colors.successLight },
  availDot:  { width: 7, height: 7, borderRadius: 4 },
  availText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm },

  footer: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  startingLabel: { fontFamily: Typography.Fonts.bodyBold, fontSize: 10, color: Colors.textTertiary, letterSpacing: 1, marginBottom: 2 },
  price:     { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.xl, color: Colors.textPrimary },
  priceUnit: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.sm, color: Colors.textSecondary },
});
