import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  Image,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import type { NativeSyntheticEvent, NativeScrollEvent } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Clipboard from 'expo-clipboard';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { DataService } from '../../../services/data.service';
import { offers as defaultMockOffers, type Offer } from '../../../services/mockData';
import { useAuthStore } from '../../../store/authStore';
import { usePromoStore } from '../../../store/promoStore';

const AUTO_ADVANCE_MS = 4500;
const CARD_GAP = Spacing[3];
const CARD_HEIGHT = 168;

// Curated high-res turf & stadium backdrops (Dribbble/Mobbin sports booking benchmark)
const DEFAULT_TURF_IMAGES = [
  'https://images.unsplash.com/photo-1551958219-acbc608c6377?w=900&q=80',
  'https://images.unsplash.com/photo-1431324155629-1a6deb1dec8d?w=900&q=80',
  'https://images.unsplash.com/photo-1577223625816-7546f13df25d?w=900&q=80',
  'https://images.unsplash.com/photo-1517927033932-b3d18e61fb3a?w=900&q=80',
];

interface Props {
  onPressOffer?: (offer: Offer) => void;
}

/** Extracts the clean numeric discount badge */
function getValueAnchor(item: Offer): string {
  const anyItem = item as any;
  if (anyItem.discount) {
    return anyItem.type === 'percentage'
      ? `${anyItem.discount}% OFF`
      : `৳${anyItem.discount} OFF`;
  }
  const match = item.title.match(/(\d+%\s*OFF|BDT\s*\d+|৳\d+)/i);
  if (match) return match[1].toUpperCase();
  return 'SPECIAL DEAL';
}

export function PromoBannerSlider({ onPressOffer }: Props) {
  const { width } = useWindowDimensions();
  const cardWidth = width - Spacing[5] * 2;
  const [offers, setOffers] = useState<Offer[]>(defaultMockOffers);
  const [page, setPage] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const listRef = useRef<FlatList<Offer>>(null);
  const pageRef = useRef(0);
  const token = useAuthStore((s) => s.token);

  useEffect(() => {
    let isMounted = true;
    DataService.getOffers()
      .then((data) => {
        if (!isMounted) return;
        if (data && data.length > 0) {
          setOffers(data);
        } else {
          setOffers(defaultMockOffers);
        }
      })
      .catch(() => {
        if (!isMounted) return;
        setOffers(defaultMockOffers);
      });

    return () => {
      isMounted = false;
    };
  }, [token]);

  // Auto-advance cadence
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

  const handleCopyCode = async (code: string, id: string, title?: string) => {
    try {
      await Clipboard.setStringAsync(code);
      setCopiedId(id);
      usePromoStore.getState().setActivePromo(code, title);
      setTimeout(() => setCopiedId(null), 2400);
    } catch {
      // Fallback
    }
  };

  if (offers.length === 0) return null;

  return (
    <View style={styles.wrap}>
      <FlatList
        ref={listRef}
        data={offers}
        horizontal
        keyExtractor={(o, i) => o.id || (o as any)._id || `promo-${i}`}
        showsHorizontalScrollIndicator={false}
        snapToInterval={cardWidth + CARD_GAP}
        decelerationRate="fast"
        bounces={false}
        onMomentumScrollEnd={onMomentumEnd}
        getItemLayout={(_, index) => ({
          length: cardWidth + CARD_GAP,
          offset: (cardWidth + CARD_GAP) * index,
          index,
        })}
        ItemSeparatorComponent={() => <View style={{ width: CARD_GAP }} />}
        renderItem={({ item, index }) => {
          const itemId = item.id || (item as any)._id;
          const isCopied = copiedId === itemId;
          const valueAnchor = getValueAnchor(item);
          const bgPhoto = item.image || DEFAULT_TURF_IMAGES[index % DEFAULT_TURF_IMAGES.length];

          return (
            <View style={[styles.cardShadow, { width: cardWidth }]}>
              <TouchableOpacity
                activeOpacity={0.92}
                style={styles.card}
                onPress={() => {
                  handleCopyCode(item.code, itemId, item.title);
                  onPressOffer?.(item);
                }}
              >
                {/* ── Cinematic Turf Photographic Background ── */}
                <Image
                  source={{ uri: bgPhoto }}
                  style={StyleSheet.absoluteFill}
                  resizeMode="cover"
                />

                {/* High-Contrast Diagonal Gradient Wash */}
                <LinearGradient
                  colors={[
                    'rgba(5, 18, 10, 0.94)',
                    'rgba(5, 18, 10, 0.78)',
                    'rgba(5, 18, 10, 0.38)',
                  ]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 0.9, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />

                {/* Subtle Brand Color Wash Accent */}
                {item.color && (
                  <LinearGradient
                    colors={[`${item.color}55`, 'transparent']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 0.8, y: 0.8 }}
                    style={StyleSheet.absoluteFill}
                    pointerEvents="none"
                  />
                )}

                {/* ── Card Content ── */}
                <View style={styles.cardBody}>
                  {/* Top Row: Category + Value Anchor */}
                  <View style={styles.topRow}>
                    <View style={styles.brandTag}>
                      <Icon
                        name={item.brand ? 'ribbon' : 'flash'}
                        size={11}
                        color={item.brand ? '#FFD166' : '#48C57A'}
                      />
                      <Text style={styles.brandTagText}>
                        {item.brand ? `PARTNER · ${item.brand.toUpperCase()}` : 'LIMITED OFFER'}
                      </Text>
                    </View>

                    <View style={styles.valueBadge}>
                      <Text style={styles.valueBadgeText}>{valueAnchor}</Text>
                    </View>
                  </View>

                  {/* Middle: Headline & Subtitle */}
                  <View style={styles.heroTextContainer}>
                    <Text style={styles.title} numberOfLines={2}>
                      {item.title}
                    </Text>
                    <Text style={styles.subtitle} numberOfLines={1}>
                      {item.subtitle}
                    </Text>
                  </View>

                  {/* Bottom: Single Unified VIP Ticket Pill */}
                  <View style={styles.bottomRow}>
                    <TouchableOpacity
                      activeOpacity={0.82}
                      onPress={(e) => {
                        e.stopPropagation();
                        handleCopyCode(item.code, itemId, item.title);
                      }}
                      style={[styles.ticketPill, isCopied && styles.ticketPillActive]}
                    >
                      <Icon
                        name={isCopied ? 'checkmark-circle' : 'ticket-outline'}
                        size={14}
                        color={isCopied ? Colors.white : '#48C57A'}
                      />
                      <Text style={[styles.codeText, isCopied && styles.codeTextActive]}>
                        {item.code}
                      </Text>
                      <View style={[styles.dotDivider, isCopied && styles.dotDividerActive]} />
                      <Text style={[styles.actionLabel, isCopied && styles.actionLabelActive]}>
                        {isCopied ? 'Applied to Checkout ✓' : 'Tap to Apply'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableOpacity>
            </View>
          );
        }}
      />
<<<<<<< HEAD

      {/* ── Dynamic Pagination Dots ── */}
      {offers.length > 1 && (
        <View style={styles.dots}>
          {offers.map((o, i) => (
            <View
              key={o.id || (o as any)._id || `dot-${i}`}
              style={[styles.dot, i === page && styles.dotActive]}
            />
          ))}
        </View>
      )}
=======
      <View style={styles.dots}>
        {offers.map((o, i) => (
          <View key={o.id || (o as any)._id || `dot-${i}`} style={[styles.dot, i === page && styles.dotActive]} />
        ))}
      </View>
>>>>>>> 18867fc457f63ab134f4d723e9587b2337f93271
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: Spacing[4],
  },
  cardShadow: {
    height: CARD_HEIGHT,
    borderRadius: BorderRadius['2xl'],
    backgroundColor: Colors.white,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 4,
  },
  card: {
    flex: 1,
    borderRadius: BorderRadius['2xl'],
    overflow: 'hidden',
  },

  cardBody: {
    flex: 1,
    padding: Spacing[4],
    justifyContent: 'space-between',
  },

  // ── Top Row: Category & Value Badge ──
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing[2.5],
    paddingVertical: 3.5,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  brandTagText: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: 9.5,
    color: Colors.white,
    letterSpacing: 0.7,
  },
  valueBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing[2],
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  valueBadgeText: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: 9.5,
    color: Colors.white,
    letterSpacing: 0.8,
  },

  // ── Middle: Clear Value Proposition ──
  heroTextContainer: {
    marginVertical: Spacing[0.5],
  },
  title: {
    fontFamily: Typography.Fonts.displayBold,
    fontSize: Typography.fontSize.xl,
    color: Colors.white,
    letterSpacing: -0.4,
    lineHeight: 25,
    maxWidth: '92%',
  },
  subtitle: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: Typography.fontSize.sm,
    color: 'rgba(255, 255, 255, 0.85)',
    marginTop: 2,
    maxWidth: '94%',
  },

  // ── Bottom: Single Unified VIP Ticket Pill ──
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ticketPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing[3],
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
    borderStyle: 'dashed',
  },
  ticketPillActive: {
    backgroundColor: Colors.primaryMid,
    borderColor: Colors.primaryLight,
    borderStyle: 'solid',
  },
  codeText: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: Typography.fontSize.xs,
    color: Colors.white,
    letterSpacing: 0.8,
  },
  codeTextActive: {
    color: Colors.white,
  },
  dotDivider: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
  },
  dotDividerActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
  },
  actionLabel: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: 10,
    color: 'rgba(255, 255, 255, 0.88)',
    letterSpacing: 0.4,
  },
  actionLabelActive: {
    color: Colors.white,
    fontFamily: Typography.Fonts.bodyBold,
  },

  // ── Dots Pagination ──
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 5,
    marginTop: Spacing[2.5],
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: Colors.interactive,
  },
  dotActive: {
    width: 18,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: Colors.primary,
  },
});
