import React, { useState, useEffect, useRef } from 'react';
import { View, Text, Image, FlatList, TouchableOpacity, StyleSheet, useWindowDimensions } from 'react-native';
import type { NativeSyntheticEvent, NativeScrollEvent } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { DataService } from '../../../services/data.service';
import type { Offer } from '../../../services/mockData';

const AUTO_ADVANCE_MS = 4000;
const CARD_GAP = Spacing[3];
const CARD_HEIGHT = 170;

interface Props {
  onPressOffer?: (offer: Offer) => void;
}

export function PromoBannerSlider({ onPressOffer }: Props) {
  const { width } = useWindowDimensions();
  const cardWidth = width - Spacing[5] * 2; // full content width inside the page padding
  const [offers, setOffers] = useState<Offer[]>([]);
  const [page, setPage] = useState(0);
  const listRef = useRef<FlatList<Offer>>(null);
  const pageRef = useRef(0);

  useEffect(() => { DataService.getOffers().then(setOffers).catch(() => {}); }, []);

  // Auto-advance; manual swipes reset the cadence via onMomentumScrollEnd → setPage
  useEffect(() => {
    if (offers.length < 2) return;
    const timer = setInterval(() => {
      const next = (pageRef.current + 1) % offers.length;
      listRef.current?.scrollToOffset({ offset: next * (cardWidth + CARD_GAP), animated: true });
    }, AUTO_ADVANCE_MS);
    return () => clearInterval(timer);
  }, [offers.length, cardWidth, page]);

  const onMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(e.nativeEvent.contentOffset.x / (cardWidth + CARD_GAP));
    const clamped = Math.max(0, Math.min(index, offers.length - 1));
    pageRef.current = clamped;
    setPage(clamped);
  };

  if (offers.length === 0) return null;

  return (
    <View style={styles.wrap}>
      <FlatList
        ref={listRef}
        data={offers}
        horizontal
        keyExtractor={(o) => o.id}
        showsHorizontalScrollIndicator={false}
        snapToInterval={cardWidth + CARD_GAP}
        decelerationRate="fast"
        bounces={false}
        onMomentumScrollEnd={onMomentumEnd}
        getItemLayout={(_, index) => ({ length: cardWidth + CARD_GAP, offset: (cardWidth + CARD_GAP) * index, index })}
        ItemSeparatorComponent={() => <View style={{ width: CARD_GAP }} />}
        renderItem={({ item }) => (
          <View style={[styles.cardShadow, { width: cardWidth }]}>
          <TouchableOpacity
            activeOpacity={0.9}
            style={[styles.card, { backgroundColor: item.color }]}
            onPress={() => onPressOffer?.(item)}
          >
            {item.image ? (
              <>
                <Image source={{ uri: item.image }} style={StyleSheet.absoluteFill} resizeMode="cover" />
                {/* Color wash: opaque on the left where text sits, photo shows through on the right */}
                <LinearGradient
                  colors={[item.color, `${item.color}CC`, `${item.color}33`]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={StyleSheet.absoluteFill}
                />
              </>
            ) : (
              <Icon name="football" size={150} color="rgba(255,255,255,0.14)" style={styles.watermark} />
            )}

            <View style={styles.cardBody}>
              {item.brand ? (
                <View style={styles.brandPill}>
                  <Icon name="ribbon" size={12} color={Colors.white} />
                  <Text style={styles.brandText}>Partner Deal · {item.brand}</Text>
                </View>
              ) : (
                <View style={styles.brandPill}>
                  <Icon name="flash" size={12} color={Colors.white} />
                  <Text style={styles.brandText}>Limited Offer</Text>
                </View>
              )}

              <View>
                <Text style={styles.title} numberOfLines={2}>{item.title}</Text>
                <Text style={styles.subtitle} numberOfLines={1}>{item.subtitle}</Text>
              </View>

              <View style={styles.codeRow}>
                <View style={styles.codePill}>
                  <Icon name="pricetag" size={12} color={Colors.white} />
                  <Text style={styles.codeText}>{item.code}</Text>
                </View>
                <Icon name="arrow-forward-circle" size={28} color="rgba(255,255,255,0.9)" />
              </View>
            </View>
          </TouchableOpacity>
          </View>
        )}
      />
      <View style={styles.dots}>
        {offers.map((o, i) => (
          <View key={o.id} style={[styles.dot, i === page && styles.dotActive]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: Spacing[4] },
  cardShadow: {
    height: CARD_HEIGHT, borderRadius: BorderRadius['2xl'], backgroundColor: Colors.white,
    shadowColor: Colors.black, shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25, shadowRadius: 20, elevation: 8,
  },
  card: {
    flex: 1, borderRadius: BorderRadius['2xl'], overflow: 'hidden',
    borderWidth: 5, borderColor: Colors.white,
  },
  watermark: { position: 'absolute', top: -30, right: -26 },
  cardBody: { flex: 1, padding: Spacing[4], justifyContent: 'space-between' },
  brandPill: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', backgroundColor: 'rgba(0,0,0,0.25)', borderRadius: 999, paddingHorizontal: Spacing[2.5], paddingVertical: 4 },
  brandText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.xs, color: Colors.white, letterSpacing: 0.3 },
  title: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['2xl'], color: Colors.white, letterSpacing: -0.4, lineHeight: 28, maxWidth: '85%' },
  subtitle: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  codeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  codePill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 999, paddingHorizontal: Spacing[3], paddingVertical: 5, borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)', borderStyle: 'dashed' },
  codeText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.xs, color: Colors.white, letterSpacing: 0.5 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: Spacing[3] },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.border },
  dotActive: { width: 18, backgroundColor: Colors.primary },
});
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, Image, FlatList, TouchableOpacity, StyleSheet, useWindowDimensions } from 'react-native';
import type { NativeSyntheticEvent, NativeScrollEvent } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { DataService } from '../../../services/data.service';
import type { Offer } from '../../../services/mockData';

const AUTO_ADVANCE_MS = 4000;
const CARD_GAP = Spacing[3];
const CARD_HEIGHT = 170;

interface Props {
  onPressOffer?: (offer: Offer) => void;
}

export function PromoBannerSlider({ onPressOffer }: Props) {
  const { width } = useWindowDimensions();
  const cardWidth = width - Spacing[5] * 2; // full content width inside the page padding
  const [offers, setOffers] = useState<Offer[]>([]);
  const [page, setPage] = useState(0);
  const listRef = useRef<FlatList<Offer>>(null);
  const pageRef = useRef(0);

  useEffect(() => { DataService.getOffers().then(setOffers).catch(() => {}); }, []);

  // Auto-advance; manual swipes reset the cadence via onMomentumScrollEnd → setPage
  useEffect(() => {
    if (offers.length < 2) return;
    const timer = setInterval(() => {
      const next = (pageRef.current + 1) % offers.length;
      listRef.current?.scrollToOffset({ offset: next * (cardWidth + CARD_GAP), animated: true });
    }, AUTO_ADVANCE_MS);
    return () => clearInterval(timer);
  }, [offers.length, cardWidth, page]);

  const onMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(e.nativeEvent.contentOffset.x / (cardWidth + CARD_GAP));
    const clamped = Math.max(0, Math.min(index, offers.length - 1));
    pageRef.current = clamped;
    setPage(clamped);
  };

  if (offers.length === 0) return null;

  return (
    <View style={styles.wrap}>
      <FlatList
        ref={listRef}
        data={offers}
        horizontal
        keyExtractor={(o) => o.id}
        showsHorizontalScrollIndicator={false}
        snapToInterval={cardWidth + CARD_GAP}
        decelerationRate="fast"
        bounces={false}
        onMomentumScrollEnd={onMomentumEnd}
        getItemLayout={(_, index) => ({ length: cardWidth + CARD_GAP, offset: (cardWidth + CARD_GAP) * index, index })}
        ItemSeparatorComponent={() => <View style={{ width: CARD_GAP }} />}
        renderItem={({ item }) => (
          <TouchableOpacity
            activeOpacity={0.9}
            style={[styles.card, { width: cardWidth, backgroundColor: item.color }]}
            onPress={() => onPressOffer?.(item)}
          >
            {item.image ? (
              <>
                <Image source={{ uri: item.image }} style={StyleSheet.absoluteFill} resizeMode="cover" />
                {/* Color wash: opaque on the left where text sits, photo shows through on the right */}
                <LinearGradient
                  colors={[item.color, `${item.color}CC`, `${item.color}33`]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={StyleSheet.absoluteFill}
                />
              </>
            ) : (
              <Icon name="football" size={150} color="rgba(255,255,255,0.14)" style={styles.watermark} />
            )}

            <View style={styles.cardBody}>
              {item.brand ? (
                <View style={styles.brandPill}>
                  <Icon name="ribbon" size={12} color={Colors.white} />
                  <Text style={styles.brandText}>Partner Deal · {item.brand}</Text>
                </View>
              ) : (
                <View style={styles.brandPill}>
                  <Icon name="flash" size={12} color={Colors.white} />
                  <Text style={styles.brandText}>Limited Offer</Text>
                </View>
              )}

              <View>
                <Text style={styles.title} numberOfLines={2}>{item.title}</Text>
                <Text style={styles.subtitle} numberOfLines={1}>{item.subtitle}</Text>
              </View>

              <View style={styles.codeRow}>
                <View style={styles.codePill}>
                  <Icon name="pricetag" size={12} color={Colors.white} />
                  <Text style={styles.codeText}>{item.code}</Text>
                </View>
                <Icon name="arrow-forward-circle" size={28} color="rgba(255,255,255,0.9)" />
              </View>
            </View>
          </TouchableOpacity>
        )}
      />
      <View style={styles.dots}>
        {offers.map((o, i) => (
          <View key={o.id} style={[styles.dot, i === page && styles.dotActive]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: Spacing[4] },
  card: { height: CARD_HEIGHT, borderRadius: BorderRadius['2xl'], overflow: 'hidden' },
  watermark: { position: 'absolute', top: -30, right: -26 },
  cardBody: { flex: 1, padding: Spacing[4], justifyContent: 'space-between' },
  brandPill: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', backgroundColor: 'rgba(0,0,0,0.25)', borderRadius: 999, paddingHorizontal: Spacing[2.5], paddingVertical: 4 },
  brandText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.xs, color: Colors.white, letterSpacing: 0.3 },
  title: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['2xl'], color: Colors.white, letterSpacing: -0.4, lineHeight: 28, maxWidth: '85%' },
  subtitle: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  codeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  codePill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 999, paddingHorizontal: Spacing[3], paddingVertical: 5, borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)', borderStyle: 'dashed' },
  codeText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.xs, color: Colors.white, letterSpacing: 0.5 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: Spacing[3] },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.border },
  dotActive: { width: 18, backgroundColor: Colors.primary },
});
