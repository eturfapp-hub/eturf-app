import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { OwnerScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { DataService } from '../../../services/data.service';
import { ErrorState } from '../../../components/shared/ErrorState';
import { ReviewPhotos } from '../../../components/shared/ReviewPhotos';
import { errorMessage } from '../../../utils/errors';
import type { Review, Venue } from '../../../types/models';

type Props = OwnerScreenProps<'OwnerReviews'>;

type FilterType = 'all' | 'needs_reply' | '5' | '4' | '3' | 'low';

function fmtDate(isoOrDate: Date | string): string {
  const d = new Date(isoOrDate);
  if (isNaN(d.getTime())) return String(isoOrDate);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function OwnerReviewsScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [selectedVenueId, setSelectedVenueId] = useState<string>(route.params?.venueId ?? '');
  const [reviews, setReviews] = useState<Review[]>([]);
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');

  // Reply modal state
  const [replyModalOpen, setReplyModalOpen] = useState(false);
  const [targetReview, setTargetReview] = useState<Review | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replySubmitting, setReplySubmitting] = useState(false);

  useEffect(() => {
    DataService.getOwnerVenues()
      .then((vList) => {
        setVenues(vList);
        const initialVenue = route.params?.venueId || vList[0]?.venueId || '';
        setSelectedVenueId(initialVenue);
      })
      .catch((e) => { setLoadError(errorMessage(e, 'Could not load your grounds.')); setLoading(false); });
  }, [route.params?.venueId]);

  const loadReviews = () => {
    if (!selectedVenueId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError(null);
    DataService.getOwnerReviews(selectedVenueId)
      .then((res) => {
        setReviews(res.reviews ?? []);
      })
      .catch((e) => setLoadError(errorMessage(e, 'Could not load reviews.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadReviews();
  }, [selectedVenueId]);

  // Rating stats calculation
  const stats = useMemo(() => {
    if (reviews.length === 0) return { avg: 0, count: 0, distribution: [0, 0, 0, 0, 0] };
    const counts = [0, 0, 0, 0, 0]; // 1..5
    let totalScore = 0;
    reviews.forEach((r) => {
      const score = Math.max(1, Math.min(5, Math.round(r.overallRating || 0)));
      counts[score - 1]++;
      totalScore += r.overallRating || 0;
    });
    return {
      avg: Number((totalScore / reviews.length).toFixed(1)),
      count: reviews.length,
      distribution: counts,
    };
  }, [reviews]);

  // Filtered reviews
  const filteredReviews = useMemo(() => {
    return reviews.filter((r) => {
      if (activeFilter === 'needs_reply') return !r.ownerReply;
      if (activeFilter === '5') return Math.round(r.overallRating) === 5;
      if (activeFilter === '4') return Math.round(r.overallRating) === 4;
      if (activeFilter === '3') return Math.round(r.overallRating) === 3;
      if (activeFilter === 'low') return Math.round(r.overallRating) <= 2;
      return true;
    });
  }, [reviews, activeFilter]);

  const openReplyModal = (review: Review) => {
    setTargetReview(review);
    setReplyText(review.ownerReply?.message ?? '');
    setReplyModalOpen(true);
  };

  const handleSendReply = async () => {
    if (!targetReview || !replyText.trim() || !selectedVenueId) return;
    setReplySubmitting(true);
    try {
      await DataService.replyToReview(selectedVenueId, targetReview.reviewId, replyText.trim());
      setReviews((prev) =>
        prev.map((r) =>
          r.reviewId === targetReview.reviewId
            ? { ...r, ownerReply: { message: replyText.trim(), repliedAt: new Date() } }
            : r
        )
      );
      setReplyModalOpen(false);
      Alert.alert('Reply Posted', 'Your reply has been shared with the player.');
    } catch {
      Alert.alert('Error', 'Could not post your reply. Please try again.');
    } finally {
      setReplySubmitting(false);
    }
  };

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title="Customer Reviews" onBack={() => navigation.goBack()} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + Spacing[8] }}
      >
        {/* Venue Selector if multiple venues */}
        {venues.length > 1 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.venueStrip}
          >
            {venues.map((v) => {
              const sel = v.venueId === selectedVenueId;
              return (
                <TouchableOpacity
                  key={v.venueId}
                  onPress={() => setSelectedVenueId(v.venueId)}
                  style={[styles.venueChip, sel && styles.venueChipSel]}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.venueChipText, sel && styles.venueChipTextSel]}>
                    {v.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        {/* Rating Overview Card */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryLeft}>
            <Text style={styles.summaryScore}>
              {stats.count === 0 ? '0.0' : stats.avg.toFixed(1)}
            </Text>
            <View style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map((s) => (
                <Icon
                  key={s}
                  name={stats.count > 0 && s <= Math.round(stats.avg) ? 'star' : 'star-outline'}
                  size={16}
                  color={stats.count > 0 && s <= Math.round(stats.avg) ? '#F59E0B' : Colors.borderLight}
                />
              ))}
            </View>
            <Text style={styles.summaryCount}>
              {stats.count === 0 ? '0 Total Reviews' : `${stats.count} Total Reviews`}
            </Text>
          </View>

          <View style={styles.summaryDivider} />

          <View style={styles.summaryRight}>
            {[5, 4, 3, 2, 1].map((rating) => {
              const count = stats.distribution[rating - 1] || 0;
              const pct = stats.count > 0 ? (count / stats.count) * 100 : 0;
              return (
                <View key={rating} style={styles.distRow}>
                  <Text style={styles.distLabel}>{rating}★</Text>
                  <View style={styles.distTrack}>
                    <View style={[styles.distFill, { width: `${pct}%` }]} />
                  </View>
                  <Text style={styles.distCount}>{count}</Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Filter Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterStrip}
        >
          <TouchableOpacity
            style={[styles.filterChip, activeFilter === 'all' && styles.filterChipActive]}
            onPress={() => setActiveFilter('all')}
          >
            <Text style={[styles.filterChipText, activeFilter === 'all' && styles.filterChipTextActive]}>
              All ({reviews.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.filterChip,
              activeFilter === 'needs_reply' && styles.filterChipActive,
            ]}
            onPress={() => setActiveFilter('needs_reply')}
          >
            <Text
              style={[
                styles.filterChipText,
                activeFilter === 'needs_reply' && styles.filterChipTextActive,
              ]}
            >
              Needs Reply ({reviews.filter((r) => !r.ownerReply).length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterChip, activeFilter === '5' && styles.filterChipActive]}
            onPress={() => setActiveFilter('5')}
          >
            <Text style={[styles.filterChipText, activeFilter === '5' && styles.filterChipTextActive]}>
              5 Stars
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterChip, activeFilter === '4' && styles.filterChipActive]}
            onPress={() => setActiveFilter('4')}
          >
            <Text style={[styles.filterChipText, activeFilter === '4' && styles.filterChipTextActive]}>
              4 Stars
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterChip, activeFilter === '3' && styles.filterChipActive]}
            onPress={() => setActiveFilter('3')}
          >
            <Text style={[styles.filterChipText, activeFilter === '3' && styles.filterChipTextActive]}>
              3 Stars
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterChip, activeFilter === 'low' && styles.filterChipActive]}
            onPress={() => setActiveFilter('low')}
          >
            <Text style={[styles.filterChipText, activeFilter === 'low' && styles.filterChipTextActive]}>
              ≤ 2 Stars
            </Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Review list */}
        {loading ? (
          <LoadingSpinner message="Loading customer reviews..." style={{ paddingVertical: Spacing[10] }} />
        ) : loadError ? (
          <ErrorState message={loadError} onRetry={loadReviews} />
        ) : filteredReviews.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Icon name="chatbubble-outline" size={44} color={Colors.textTertiary} />
            <Text style={styles.emptyTitle}>
              {reviews.length === 0 ? 'No Reviews Yet' : 'No reviews match this filter'}
            </Text>
            <Text style={styles.emptySubtitle}>
              {reviews.length === 0
                ? 'Players who complete bookings at this venue will be invited to leave ratings and feedback.'
                : 'Reviews from players who booked your ground will appear here.'}
            </Text>
          </View>
        ) : (
          filteredReviews.map((item, idx) => {
            const hasReply = !!item.ownerReply?.message;
            return (
              <View key={item.reviewId || `rev-${idx}`} style={styles.reviewCard}>
                <View style={styles.reviewCardTop}>
                  <View style={styles.playerInfo}>
                    <View style={styles.playerAvatar}>
                      <Text style={styles.avatarInitial}>
                        {(item.playerName || 'P').charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <View>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={styles.playerName}>{item.playerName || 'Player'}</Text>
                        {item.isVerifiedBooking && (
                          <View style={styles.verifiedBadge}>
                            <Icon name="checkmark-circle" size={12} color={Colors.primary} />
                            <Text style={styles.verifiedText}>Verified</Text>
                          </View>
                        )}
                      </View>
                      <Text style={styles.reviewDate}>{fmtDate(item.createdAt || item.matchDate)}</Text>
                    </View>
                  </View>

                  <View style={styles.ratingBadge}>
                    <Icon name="star" size={13} color="#D97706" />
                    <Text style={styles.ratingBadgeText}>{item.overallRating || 5}</Text>
                  </View>
                </View>

                {item.comment ? (
                  <Text style={styles.reviewComment}>{item.comment}</Text>
                ) : (
                  <Text style={styles.noCommentText}>No written review left.</Text>
                )}
                <ReviewPhotos photos={item.highlightPhotos} reviewId={item.reviewId} reviewAuthorId={item.playerId} />

                {/* Sub-ratings breakdown */}
                {(item.authenticityRating || item.visibilityRating || item.hygieneRating) ? (
                  <View style={styles.subRatingsRow}>
                    {item.authenticityRating ? (
                      <View style={styles.subPill}>
                        <Text style={styles.subPillText}>Pitch: {item.authenticityRating}★</Text>
                      </View>
                    ) : null}
                    {item.visibilityRating ? (
                      <View style={styles.subPill}>
                        <Text style={styles.subPillText}>Lighting: {item.visibilityRating}★</Text>
                      </View>
                    ) : null}
                    {item.hygieneRating ? (
                      <View style={styles.subPill}>
                        <Text style={styles.subPillText}>Cleanliness: {item.hygieneRating}★</Text>
                      </View>
                    ) : null}
                  </View>
                ) : null}

                {/* Existing Owner Reply */}
                {hasReply ? (
                  <View style={styles.replyBox}>
                    <View style={styles.replyHeader}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Icon name="arrow-undo" size={14} color={Colors.primary} />
                        <Text style={styles.replyAuthor}>Your Response</Text>
                      </View>
                      <TouchableOpacity onPress={() => openReplyModal(item)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                        <Text style={styles.editReplyLink}>Edit</Text>
                      </TouchableOpacity>
                    </View>
                    <Text style={styles.replyText}>{item.ownerReply?.message}</Text>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={styles.replyActionBtn}
                    activeOpacity={0.8}
                    onPress={() => openReplyModal(item)}
                  >
                    <Icon name="chatbubble-ellipses-outline" size={15} color={Colors.primary} />
                    <Text style={styles.replyActionText}>Reply to Player</Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Reply Modal */}
      <Modal
        visible={replyModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setReplyModalOpen(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setReplyModalOpen(false)}
          />
          <View style={[styles.modalSheet, { paddingBottom: insets.bottom + Spacing[4] }]}>
            <View style={styles.grabber} />

            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Reply to Review</Text>
              <TouchableOpacity onPress={() => setReplyModalOpen(false)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Icon name="close" size={22} color={Colors.textPrimary} />
              </TouchableOpacity>
            </View>

            {targetReview && (
              <View style={styles.referenceBox}>
                <Text style={styles.referencePlayer}>{targetReview.playerName} ({targetReview.overallRating}★)</Text>
                <Text style={styles.referenceComment} numberOfLines={3}>
                  "{targetReview.comment || 'No comment'}"
                </Text>
              </View>
            )}

            <Text style={styles.inputLabel}>Your Response</Text>
            <View style={styles.inputBox}>
              <TextInput accessibilityLabel="Reply to the review"
                style={styles.replyInput}
                multiline
                numberOfLines={4}
                value={replyText}
                onChangeText={setReplyText}
                placeholder="Thank the player or address their feedback professionally..."
                placeholderTextColor={Colors.textTertiary}
              />
            </View>

            <TouchableOpacity
              style={[styles.postReplyBtn, (!replyText.trim() || replySubmitting) && styles.postReplyBtnDisabled]}
              onPress={handleSendReply}
              disabled={!replyText.trim() || replySubmitting}
              activeOpacity={0.85}
            >
              <Icon name="send" size={16} color="#fff" />
              <Text style={styles.postReplyBtnText}>
                {replySubmitting ? 'Posting...' : 'Post Response'}
              </Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  venueStrip: {
    paddingHorizontal: Spacing[5],
    paddingTop: Spacing[2],
    paddingBottom: Spacing[2],
    gap: Spacing[2],
  },
  venueChip: {
    paddingHorizontal: Spacing[4],
    paddingVertical: Spacing[2],
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  venueChipSel: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  venueChipText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.textSecondary },
  venueChipTextSel: { color: '#fff' },

  summaryCard: {
    flexDirection: 'row',
    marginHorizontal: Spacing[5],
    marginTop: Spacing[3],
    marginBottom: Spacing[4],
    backgroundColor: Colors.card,
    borderRadius: BorderRadius['2xl'],
    padding: Spacing[4],
    borderWidth: 1,
    borderColor: Colors.borderLight,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  summaryLeft: { alignItems: 'center', paddingHorizontal: Spacing[2] },
  summaryScore: { fontFamily: Typography.Fonts.displayBold, fontSize: 34, color: Colors.textPrimary, lineHeight: 40 },
  starsRow: { flexDirection: 'row', gap: 2, marginTop: 4, marginBottom: 4 },
  summaryCount: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.xs, color: Colors.textTertiary },
  summaryDivider: { width: 1, height: '80%', backgroundColor: Colors.borderLight, marginHorizontal: Spacing[3] },
  summaryRight: { flex: 1, gap: 4 },
  distRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2] },
  distLabel: { width: 22, fontFamily: Typography.Fonts.bodyBold, fontSize: 10, color: Colors.textSecondary },
  distTrack: { flex: 1, height: 6, backgroundColor: Colors.pageBg, borderRadius: 3, overflow: 'hidden' },
  distFill: { height: '100%', backgroundColor: '#F59E0B', borderRadius: 3 },
  distCount: { width: 18, fontFamily: Typography.Fonts.bodyRegular, fontSize: 10, color: Colors.textTertiary, textAlign: 'right' },

  filterStrip: {
    paddingHorizontal: Spacing[5],
    marginBottom: Spacing[4],
    gap: Spacing[2],
  },
  filterChip: {
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[1.5],
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  filterChipActive: { backgroundColor: Colors.primaryLight, borderColor: Colors.primary },
  filterChipText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.xs, color: Colors.textSecondary },
  filterChipTextActive: { color: Colors.primary, fontFamily: Typography.Fonts.bodyBold },

  emptyWrap: {
    alignItems: 'center',
    paddingTop: Spacing[12],
    paddingHorizontal: Spacing[8],
    gap: Spacing[2],
  },
  emptyTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  emptySubtitle: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, textAlign: 'center' },

  reviewCard: {
    marginHorizontal: Spacing[5],
    marginBottom: Spacing[3],
    backgroundColor: Colors.card,
    borderRadius: BorderRadius['2xl'],
    padding: Spacing[4],
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  reviewCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing[2],
  },
  playerInfo: { flexDirection: 'row', gap: Spacing[3], alignItems: 'center' },
  playerAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: { fontFamily: Typography.Fonts.displayBold, fontSize: 16, color: Colors.primary },
  playerName: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.textPrimary },
  verifiedBadge: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  verifiedText: { fontFamily: Typography.Fonts.bodyMedium, fontSize: 10, color: Colors.primary },
  reviewDate: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textTertiary, marginTop: 1 },

  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: Spacing[2],
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
  },
  ratingBadgeText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 12, color: '#92400E' },

  reviewComment: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: Typography.fontSize.sm,
    color: Colors.textPrimary,
    lineHeight: 20,
    marginTop: Spacing[1],
  },
  noCommentText: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: Typography.fontSize.xs,
    color: Colors.textTertiary,
    fontStyle: 'italic',
    marginTop: Spacing[1],
  },

  subRatingsRow: {
    flexDirection: 'row',
    gap: Spacing[2],
    marginTop: Spacing[2.5],
    flexWrap: 'wrap',
  },
  subPill: {
    backgroundColor: Colors.pageBg,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing[2],
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  subPillText: { fontFamily: Typography.Fonts.bodyMedium, fontSize: 10, color: Colors.textSecondary },

  replyBox: {
    marginTop: Spacing[3],
    backgroundColor: '#F8FAFC',
    borderRadius: BorderRadius.xl,
    padding: Spacing[3],
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  replyHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  replyAuthor: { fontFamily: Typography.Fonts.bodyBold, fontSize: 11, color: Colors.primary },
  editReplyLink: { fontFamily: Typography.Fonts.bodyBold, fontSize: 11, color: Colors.primary },
  replyText: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textSecondary, lineHeight: 17 },

  replyActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    marginTop: Spacing[3],
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[1.5],
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.primaryLight,
  },
  replyActionText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.xs, color: Colors.primary },

  // Modal
  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  modalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.45)' },
  modalSheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: Spacing[5],
    paddingTop: Spacing[3],
  },
  grabber: { width: 40, height: 4, borderRadius: 2, backgroundColor: Colors.borderLight, alignSelf: 'center', marginBottom: Spacing[4] },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing[3] },
  modalTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.lg, color: Colors.textPrimary },
  referenceBox: {
    backgroundColor: Colors.pageBg,
    borderRadius: BorderRadius.lg,
    padding: Spacing[3],
    marginBottom: Spacing[3],
    borderLeftWidth: 3,
    borderLeftColor: Colors.primary,
  },
  referencePlayer: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.xs, color: Colors.textPrimary, marginBottom: 2 },
  referenceComment: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textSecondary, fontStyle: 'italic' },
  inputLabel: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginBottom: Spacing[1.5] },
  inputBox: {
    backgroundColor: Colors.pageBg,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    padding: Spacing[3],
    minHeight: 100,
    marginBottom: Spacing[4],
  },
  replyInput: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textPrimary, textAlignVertical: 'top' },
  postReplyBtn: {
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius['2xl'],
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing[2],
  },
  postReplyBtnDisabled: { opacity: 0.5 },
  postReplyBtnText: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base, color: '#fff' },
});
