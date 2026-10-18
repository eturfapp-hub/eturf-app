import React, { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, TextInput, Image, StyleSheet,
  KeyboardAvoidingView, Platform, Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { OwnerGroundsScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { Avatar } from '../../../components/ui/Avatar';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { DataService } from '../../../services/data.service';
import type { Venue, Review } from '../../../types/models';

type Props = OwnerGroundsScreenProps<'OwnerGroundDetails'>;

function Stars({ rating }: { rating: number }) {
  const full = Math.round(rating);
  return (
    <View style={styles.stars}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Icon key={i} name={i <= full ? 'star' : 'star-outline'} size={13} color="#F5A623" />
      ))}
    </View>
  );
}

function formatDate(d: Date | string) {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function ReviewCard({
  review, onReply,
}: {
  review: Review;
  onReply: (reviewId: string, message: string) => Promise<void>;
}) {
  const [composing, setComposing] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  const send = async () => {
    const message = draft.trim();
    if (!message) return;
    setSending(true);
    try {
      await onReply(review.reviewId, message);
      setComposing(false);
      setDraft('');
    } catch {
      Alert.alert('Could not send reply', 'Please check your connection and try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <View style={styles.reviewCard}>
      {/* Reviewer */}
      <View style={styles.reviewHead}>
        <Avatar name={review.playerName} size={40} />
        <View style={{ flex: 1 }}>
          <View style={styles.reviewNameRow}>
            <Text style={styles.reviewName}>{review.playerName}</Text>
            {review.isVerifiedBooking && (
              <View style={styles.verifiedPill}>
                <Icon name="checkmark-circle" size={11} color={Colors.success} />
                <Text style={styles.verifiedText}>VERIFIED</Text>
              </View>
            )}
          </View>
          <Text style={styles.reviewMeta}>{review.matchType} · {formatDate(review.createdAt)}</Text>
        </View>
        <Stars rating={review.overallRating} />
      </View>

      <Text style={styles.reviewComment}>{review.comment}</Text>

      {/* Owner reply — existing, composing, or CTA */}
      {review.ownerReply ? (
        <View style={styles.replyBlock}>
          <View style={styles.replyHead}>
            <Icon name="arrow-undo" size={13} color={Colors.primary} />
            <Text style={styles.replyLabel}>Your response</Text>
            <Text style={styles.replyDate}>{formatDate(review.ownerReply.repliedAt)}</Text>
          </View>
          <Text style={styles.replyText}>{review.ownerReply.message}</Text>
        </View>
      ) : composing ? (
        <View style={styles.composer}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Write a public reply to this player…"
            placeholderTextColor={Colors.textTertiary}
            style={styles.composerInput}
            multiline
            autoFocus
          />
          <View style={styles.composerActions}>
            <TouchableOpacity onPress={() => { setComposing(false); setDraft(''); }} hitSlop={hit}>
              <Text style={styles.composerCancel}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.composerSend, (!draft.trim() || sending) && styles.composerSendDisabled]}
              onPress={send}
              disabled={!draft.trim() || sending}
            >
              <Icon name="send" size={14} color={Colors.white} />
              <Text style={styles.composerSendText}>{sending ? 'Sending…' : 'Send Reply'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <TouchableOpacity style={styles.replyBtn} onPress={() => setComposing(true)} activeOpacity={0.7}>
          <Icon name="arrow-undo-outline" size={15} color={Colors.primary} />
          <Text style={styles.replyBtnText}>Reply to review</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

export default function OwnerGroundDetailsScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const { venueId } = route.params;
  const [venue, setVenue] = useState<Venue | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);

  useEffect(() => {
    DataService.getVenue(venueId).then((d: { venue: Venue }) => setVenue(d.venue)).catch(() => {});
    DataService.getReviews(venueId).then(setReviews).catch(() => {});
  }, [venueId]);

  const handleReply = async (reviewId: string, message: string) => {
    await DataService.replyToReview(venueId, reviewId, message);
    setReviews((prev) =>
      prev.map((r) =>
        r.reviewId === reviewId ? { ...r, ownerReply: { message, repliedAt: new Date() } } : r,
      ),
    );
  };

  if (!venue) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <ScreenHeader title="Ground Details" onBack={() => navigation.goBack()} />
        <LoadingSpinner fullScreen message="Loading ground details..." />
      </View>
    );
  }

  const active = venue.status === 'active';

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader
          title="Ground Details"
          onBack={() => navigation.goBack()}
          rightIcon="create-outline"
          onRightPress={() => navigation.navigate('EditGround', { venueId })}
        />
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: insets.bottom + Spacing[10] }}
          keyboardShouldPersistTaps="handled"
        >
          {/* Cover */}
          <View style={styles.coverWrap}>
            <Image source={{ uri: venue.coverImage }} style={styles.cover} />
            <View style={[styles.statusPill, { backgroundColor: active ? Colors.successLight : Colors.interactive }]}>
              <Text style={[styles.statusText, { color: active ? Colors.success : Colors.textSecondary }]}>
                {active ? 'ACTIVE' : 'INACTIVE'}
              </Text>
            </View>
          </View>

          {/* Identity */}
          <View style={styles.body}>
            <Text style={styles.name}>{venue.name}</Text>
            <View style={styles.addrRow}>
              <Icon name="location-outline" size={14} color={Colors.textSecondary} />
              <Text style={styles.addr}>{venue.address}</Text>
            </View>

            {/* Stats */}
            <View style={styles.statsRow}>
              <View style={styles.statCard}>
                <View style={styles.statTopRow}>
                  <Icon name="star" size={14} color="#F5A623" />
                  <Text style={styles.statValue}>{venue.avgRating.toFixed(1)}</Text>
                </View>
                <Text style={styles.statLabel}>{venue.totalReviews} reviews</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>{venue.pitchCount}</Text>
                <Text style={styles.statLabel}>{venue.pitchCount === 1 ? 'Pitch' : 'Pitches'}</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>{Math.round(venue.occupancyRate * 100)}%</Text>
                <Text style={styles.statLabel}>Occupancy</Text>
              </View>
            </View>

            {/* Rates */}
            <View style={styles.rateCard}>
              <View style={styles.rateCol}>
                <Text style={styles.rateLabel}>DAY RATE</Text>
                <Text style={styles.rateValue}>৳{venue.dayRate.toLocaleString()}<Text style={styles.rateUnit}>/hr</Text></Text>
              </View>
              <View style={styles.rateDivider} />
              <View style={styles.rateCol}>
                <Text style={styles.rateLabel}>NIGHT RATE</Text>
                <Text style={styles.rateValue}>৳{venue.nightRate.toLocaleString()}<Text style={styles.rateUnit}>/hr</Text></Text>
              </View>
            </View>

            {/* Reviews */}
            <View style={styles.reviewsHead}>
              <Text style={styles.reviewsTitle}>Player Reviews</Text>
              <Text style={styles.reviewsCount}>{reviews.length}</Text>
            </View>

            {reviews.length === 0 ? (
              <View style={styles.emptyReviews}>
                <Icon name="chatbubbles-outline" size={28} color={Colors.textTertiary} />
                <Text style={styles.emptyTitle}>No reviews yet</Text>
                <Text style={styles.emptySub}>Reviews appear here after players rate their matches.</Text>
              </View>
            ) : (
              reviews.map((r) => <ReviewCard key={r.reviewId} review={r} onReply={handleReply} />)
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const hit = { top: 8, bottom: 8, left: 8, right: 8 };

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  coverWrap: { height: 180, backgroundColor: Colors.interactive },
  cover: { width: '100%', height: '100%' },
  statusPill: { position: 'absolute', top: Spacing[3], left: Spacing[5], borderRadius: BorderRadius.full, paddingHorizontal: Spacing[2.5], paddingVertical: 3 },
  statusText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 10, letterSpacing: 0.6 },

  body: { padding: Spacing[5] },
  name: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['2xl'], color: Colors.textPrimary, letterSpacing: -0.4, marginBottom: Spacing[1] },
  addrRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: Spacing[4] },
  addr: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, flex: 1 },

  statsRow: { flexDirection: 'row', gap: Spacing[3], marginBottom: Spacing[3] },
  statCard: { flex: 1, backgroundColor: Colors.card, borderRadius: BorderRadius.xl, padding: Spacing[3], alignItems: 'center' },
  statTopRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statValue: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.lg, color: Colors.textPrimary },
  statLabel: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.xs, color: Colors.textTertiary, marginTop: 2 },

  rateCard: { flexDirection: 'row', backgroundColor: Colors.card, borderRadius: BorderRadius.xl, padding: Spacing[4], marginBottom: Spacing[6] },
  rateCol: { flex: 1, alignItems: 'center' },
  rateDivider: { width: 1, backgroundColor: Colors.borderLight },
  rateLabel: { fontFamily: Typography.Fonts.bodyBold, fontSize: 9, color: Colors.textTertiary, letterSpacing: 1, marginBottom: 3 },
  rateValue: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.lg, color: Colors.textPrimary },
  rateUnit: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.xs, color: Colors.textSecondary },

  reviewsHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2], marginBottom: Spacing[3] },
  reviewsTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.lg, color: Colors.textPrimary, letterSpacing: -0.3 },
  reviewsCount: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.xs, color: Colors.primary, backgroundColor: Colors.primaryLight, borderRadius: BorderRadius.full, paddingHorizontal: Spacing[2], paddingVertical: 2, overflow: 'hidden' },

  reviewCard: { backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[4], marginBottom: Spacing[3] },
  reviewHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3], marginBottom: Spacing[3] },
  reviewNameRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2] },
  reviewName: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  verifiedPill: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: Colors.successLight, borderRadius: BorderRadius.full, paddingHorizontal: Spacing[1.5], paddingVertical: 2 },
  verifiedText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 8, color: Colors.success, letterSpacing: 0.5 },
  reviewMeta: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textTertiary, marginTop: 1 },
  stars: { flexDirection: 'row', gap: 1 },
  reviewComment: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, lineHeight: 21 },

  replyBlock: { backgroundColor: Colors.sectionBg, borderRadius: BorderRadius.xl, padding: Spacing[3], marginTop: Spacing[3], borderLeftWidth: 3, borderLeftColor: Colors.primary },
  replyHead: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: Spacing[1] },
  replyLabel: { flex: 1, fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.xs, color: Colors.primary },
  replyDate: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textTertiary },
  replyText: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, lineHeight: 20 },

  replyBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginTop: Spacing[3], backgroundColor: Colors.primaryLight, borderRadius: BorderRadius.full, paddingHorizontal: Spacing[3], paddingVertical: Spacing[1.5] },
  replyBtnText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.primary },

  composer: { marginTop: Spacing[3] },
  composerInput: { backgroundColor: Colors.fieldBg, borderRadius: BorderRadius.xl, padding: Spacing[3], minHeight: 76, textAlignVertical: 'top', fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.sm, color: Colors.textPrimary },
  composerActions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: Spacing[4], marginTop: Spacing[2] },
  composerCancel: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.textSecondary },
  composerSend: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Colors.primary, borderRadius: BorderRadius.full, paddingHorizontal: Spacing[4], paddingVertical: Spacing[2] },
  composerSendDisabled: { opacity: 0.5 },
  composerSendText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.white },

  emptyReviews: { alignItems: 'center', backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[8] },
  emptyTitle: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.base, color: Colors.textSecondary, marginTop: Spacing[2] },
  emptySub: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textTertiary, textAlign: 'center', marginTop: 2 },
});
