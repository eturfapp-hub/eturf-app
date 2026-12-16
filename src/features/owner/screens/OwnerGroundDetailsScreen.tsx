import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Modal,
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
import { useAccess } from '../../../store/staffAccessStore';
import type { Venue, Review, Pitch } from '../../../types/models';

type Props = OwnerGroundsScreenProps<'OwnerGroundDetails'>;

const REASON_PRESETS = [
  'Facility & floodlight upgrades',
  'Increased operational & turf maintenance costs',
  'Peak seasonal demand adjustment',
  'Market price alignment',
];

const PITCH_TYPES = ['5-a-side', '6-a-side', '7-a-side', '8-a-side', '11-a-side'];
const SURFACES = ['Artificial Turf', 'Natural Grass', 'Indoor Wood'];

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
  review,
  onReply,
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
          <TextInput accessibilityLabel="Public reply to the review"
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
  const { can } = useAccess();
  const [venue, setVenue] = useState<Venue | null>(null);
  const [pitches, setPitches] = useState<Pitch[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [pricingRequests, setPricingRequests] = useState<any[]>([]);

  // Pitch Modal State
  const [pitchModalOpen, setPitchModalOpen] = useState(false);
  const [editingPitch, setEditingPitch] = useState<Pitch | null>(null);
  const [pitchName, setPitchName] = useState('');
  const [pitchType, setPitchType] = useState('5-a-side');
  const [pitchSurface, setPitchSurface] = useState('Artificial Turf');
  const [pitchDayRate, setPitchDayRate] = useState('');
  const [pitchNightRate, setPitchNightRate] = useState('');
  const [pitchSubmitting, setPitchSubmitting] = useState(false);

  // Price Request Modal State
  const [priceModalOpen, setPriceModalOpen] = useState(false);
  const [reqDayRate, setReqDayRate] = useState('');
  const [reqNightRate, setReqNightRate] = useState('');
  const [reqReason, setReqReason] = useState(REASON_PRESETS[0]);
  const [priceSubmitting, setPriceSubmitting] = useState(false);

  const loadData = () => {
    DataService.getVenue(venueId)
      .then((d: any) => {
        setVenue(d.venue);
        setPitches(d.pitches ?? []);
      })
      .catch(() => {});
    DataService.getReviews(venueId).then(setReviews).catch(() => {});
    DataService.getPricingRequests(venueId).then(setPricingRequests).catch(() => {});
  };

  useEffect(() => {
    loadData();
  }, [venueId]);

  const handleReply = async (reviewId: string, message: string) => {
    await DataService.replyToReview(venueId, reviewId, message);
    setReviews((prev) =>
      prev.map((r) =>
        r.reviewId === reviewId ? { ...r, ownerReply: { message, repliedAt: new Date() } } : r,
      ),
    );
  };

  const openAddPitch = () => {
    setEditingPitch(null);
    setPitchName('');
    setPitchType('5-a-side');
    setPitchSurface('Artificial Turf');
    setPitchDayRate(String(venue?.dayRate ?? 1200));
    setPitchNightRate(String(venue?.nightRate ?? 1600));
    setPitchModalOpen(true);
  };

  const openEditPitch = (p: Pitch) => {
    setEditingPitch(p);
    setPitchName(p.name);
    setPitchType(p.type || '5-a-side');
    setPitchSurface(p.surface || 'Artificial Turf');
    setPitchDayRate(String(p.defaultDayRate ?? venue?.dayRate ?? 1200));
    setPitchNightRate(String(p.defaultNightRate ?? venue?.nightRate ?? 1600));
    setPitchModalOpen(true);
  };

  const handleSavePitch = async () => {
    if (!pitchName.trim()) {
      Alert.alert('Required', 'Please enter a pitch name (e.g. Court A).');
      return;
    }
    const dayR = parseInt(pitchDayRate, 10) || venue?.dayRate || 1200;
    const nightR = parseInt(pitchNightRate, 10) || venue?.nightRate || 1600;
    setPitchSubmitting(true);
    try {
      if (editingPitch) {
        await DataService.updatePitch(venueId, editingPitch.pitchId, {
          name: pitchName.trim(),
          type: pitchType,
          surface: pitchSurface,
          defaultDayRate: dayR,
          defaultNightRate: nightR,
        });
        Alert.alert('Success', 'Pitch updated.');
      } else {
        await DataService.createPitch(venueId, {
          name: pitchName.trim(),
          type: pitchType,
          surface: pitchSurface,
          defaultDayRate: dayR,
          defaultNightRate: nightR,
        });
        Alert.alert('Success', 'New pitch added.');
      }
      setPitchModalOpen(false);
      loadData();
    } catch {
      Alert.alert('Error', 'Could not save pitch. Please try again.');
    } finally {
      setPitchSubmitting(false);
    }
  };

  const handleDeletePitch = () => {
    if (!editingPitch) return;
    Alert.alert('Delete Pitch', `Are you sure you want to delete ${editingPitch.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setPitchSubmitting(true);
          try {
            await DataService.deletePitch(venueId, editingPitch.pitchId);
            setPitchModalOpen(false);
            loadData();
            Alert.alert('Deleted', 'Pitch has been removed.');
          } catch {
            Alert.alert('Error', 'Could not delete pitch.');
          } finally {
            setPitchSubmitting(false);
          }
        },
      },
    ]);
  };

  const handlePricingRequest = async () => {
    const dayR = parseInt(reqDayRate, 10);
    const nightR = parseInt(reqNightRate, 10);
    if (!dayR || !nightR || dayR <= 0 || nightR <= 0) {
      Alert.alert('Invalid Rates', 'Please enter valid positive day and night rates.');
      return;
    }
    setPriceSubmitting(true);
    try {
      await DataService.submitPricingRequest(venueId, {
        requestedDayRate: dayR,
        requestedNightRate: nightR,
        reason: reqReason,
      });
      setPriceModalOpen(false);
      Alert.alert('Request Submitted', 'Your price adjustment request has been sent for admin review.');
      loadData();
    } catch {
      Alert.alert('Error', 'Could not submit request. Please try again.');
    } finally {
      setPriceSubmitting(false);
    }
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
  const pendingPricingRequest = pricingRequests.find((pr) => pr.status === 'pending');

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader
          title="Ground Details"
          onBack={() => navigation.goBack()}
          rightIcon={can('manage_profile', venueId) ? 'create-outline' : undefined}
          onRightPress={can('manage_profile', venueId) ? () => navigation.navigate('EditGround', { venueId }) : undefined}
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
                <Text style={styles.statValue}>{pitches.length || venue.pitchCount}</Text>
                <Text style={styles.statLabel}>{(pitches.length || venue.pitchCount) === 1 ? 'Pitch' : 'Pitches'}</Text>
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

            {/* Pricing Adjustment CTA or Pending Banner */}
            {pendingPricingRequest ? (
              <View style={styles.pendingPriceBanner}>
                <Icon name="time" size={16} color="#B5581A" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.pendingPriceTitle}>Price Adjustment Pending</Text>
                  <Text style={styles.pendingPriceSub}>
                    Requested: ☀️ ৳{pendingPricingRequest.requestedDayRate} · 🌙 ৳{pendingPricingRequest.requestedNightRate} (Awaiting admin approval)
                  </Text>
                </View>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.requestPriceBtn}
                activeOpacity={0.8}
                onPress={() => {
                  setReqDayRate(String(venue.dayRate));
                  setReqNightRate(String(venue.nightRate));
                  setPriceModalOpen(true);
                }}
              >
                <Icon name="trending-up" size={16} color={Colors.primary} />
                <Text style={styles.requestPriceText}>Request Official Price Change</Text>
              </TouchableOpacity>
            )}

            {/* Pitches & Courts Section */}
            <View style={styles.sectionHeaderRow}>
              <View>
                <Text style={styles.sectionTitle}>Pitches & Courts</Text>
                <Text style={styles.sectionSub}>{pitches.length} {pitches.length === 1 ? 'pitch' : 'pitches'} configured</Text>
              </View>
              <TouchableOpacity style={styles.addPitchBtn} activeOpacity={0.8} onPress={openAddPitch}>
                <Icon name="add" size={15} color="#fff" />
                <Text style={styles.addPitchText}>Add Pitch</Text>
              </TouchableOpacity>
            </View>

            {pitches.length === 0 ? (
              <View style={styles.emptyPitchCard}>
                <Icon name="football-outline" size={24} color={Colors.textTertiary} />
                <Text style={styles.emptyPitchText}>No pitches configured yet.</Text>
              </View>
            ) : (
              pitches.map((p) => (
                <View key={p.pitchId} style={styles.pitchItemCard}>
                  <View style={styles.pitchItemTop}>
                    <View style={styles.pitchIconBox}>
                      <Icon name="football" size={18} color={Colors.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.pitchItemName}>{p.name}</Text>
                      <Text style={styles.pitchItemMeta}>
                        {p.type || '5-a-side'} · {p.surface || 'Artificial Turf'}
                      </Text>
                    </View>
                    <TouchableOpacity style={styles.editPitchBtn} onPress={() => openEditPitch(p)}>
                      <Icon name="create-outline" size={14} color={Colors.primary} />
                      <Text style={styles.editPitchText}>Edit</Text>
                    </TouchableOpacity>
                  </View>
                  <View style={styles.pitchRatesRow}>
                    <Text style={styles.pitchRateDay}>☀️ ৳{p.defaultDayRate ?? venue.dayRate}/hr</Text>
                    <Text style={styles.pitchRateSep}>•</Text>
                    <Text style={styles.pitchRateNight}>🌙 ৳{p.defaultNightRate ?? venue.nightRate}/hr</Text>
                  </View>
                </View>
              ))
            )}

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

      {/* Add / Edit Pitch Modal */}
      <Modal
        visible={pitchModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setPitchModalOpen(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setPitchModalOpen(false)} />
          <View style={[styles.modalSheet, { paddingBottom: insets.bottom + Spacing[4] }]}>
            <View style={styles.grabber} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{editingPitch ? 'Edit Pitch' : 'Add New Pitch'}</Text>
              <TouchableOpacity onPress={() => setPitchModalOpen(false)} hitSlop={hit}>
                <Icon name="close" size={22} color={Colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <View style={styles.fieldWrap}>
              <Text style={styles.fieldLabel}>Pitch Name</Text>
              <View style={styles.inputBox}>
                <TextInput accessibilityLabel="Pitch name"
                  style={styles.input}
                  value={pitchName}
                  onChangeText={setPitchName}
                  placeholder="e.g. Court A, Pitch 1"
                  placeholderTextColor={Colors.textTertiary}
                />
              </View>
            </View>

            {/* Pitch Type Selector */}
            <View style={styles.fieldWrap}>
              <Text style={styles.fieldLabel}>Format</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Spacing[2] }}>
                {PITCH_TYPES.map((t) => (
                  <TouchableOpacity
                    key={t}
                    style={[styles.chipChoice, pitchType === t && styles.chipChoiceActive]}
                    onPress={() => setPitchType(t)}
                  >
                    <Text style={[styles.chipChoiceText, pitchType === t && styles.chipChoiceTextActive]}>{t}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Surface Selector */}
            <View style={styles.fieldWrap}>
              <Text style={styles.fieldLabel}>Surface</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Spacing[2] }}>
                {SURFACES.map((s) => (
                  <TouchableOpacity
                    key={s}
                    style={[styles.chipChoice, pitchSurface === s && styles.chipChoiceActive]}
                    onPress={() => setPitchSurface(s)}
                  >
                    <Text style={[styles.chipChoiceText, pitchSurface === s && styles.chipChoiceTextActive]}>{s}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Rates */}
            <View style={{ flexDirection: 'row', gap: Spacing[3], marginBottom: Spacing[4] }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>☀️ Day Rate (৳/hr)</Text>
                <View style={styles.inputBox}>
                  <Text style={styles.prefixText}>৳</Text>
                  <TextInput accessibilityLabel="Day rate (৳ per hour)"
                    style={styles.input}
                    value={pitchDayRate}
                    onChangeText={setPitchDayRate}
                    keyboardType="numeric"
                    placeholder="1200"
                    placeholderTextColor={Colors.textTertiary}
                  />
                </View>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>🌙 Night Rate (৳/hr)</Text>
                <View style={styles.inputBox}>
                  <Text style={styles.prefixText}>৳</Text>
                  <TextInput accessibilityLabel="Night rate (৳ per hour)"
                    style={styles.input}
                    value={pitchNightRate}
                    onChangeText={setPitchNightRate}
                    keyboardType="numeric"
                    placeholder="1600"
                    placeholderTextColor={Colors.textTertiary}
                  />
                </View>
              </View>
            </View>

            <TouchableOpacity
              style={[styles.primaryBtn, pitchSubmitting && styles.btnDisabled]}
              onPress={handleSavePitch}
              disabled={pitchSubmitting}
            >
              <Text style={styles.primaryBtnText}>
                {pitchSubmitting ? 'Saving...' : editingPitch ? 'Update Pitch' : 'Add Pitch'}
              </Text>
            </TouchableOpacity>

            {editingPitch && (
              <TouchableOpacity
                style={styles.deletePitchBtn}
                onPress={handleDeletePitch}
                disabled={pitchSubmitting}
              >
                <Icon name="trash-outline" size={16} color="#C53030" />
                <Text style={styles.deletePitchText}>Delete Pitch</Text>
              </TouchableOpacity>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Pricing Request Modal */}
      <Modal
        visible={priceModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setPriceModalOpen(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setPriceModalOpen(false)} />
          <View style={[styles.modalSheet, { paddingBottom: insets.bottom + Spacing[4] }]}>
            <View style={styles.grabber} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Request Price Adjustment</Text>
              <TouchableOpacity onPress={() => setPriceModalOpen(false)} hitSlop={hit}>
                <Icon name="close" size={22} color={Colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalSub}>
              Submit proposed hourly rates for admin review. Current rates: ☀️ ৳{venue.dayRate}/hr · 🌙 ৳{venue.nightRate}/hr.
            </Text>

            <View style={{ flexDirection: 'row', gap: Spacing[3], marginBottom: Spacing[3] }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>Requested Day Rate</Text>
                <View style={styles.inputBox}>
                  <Text style={styles.prefixText}>৳</Text>
                  <TextInput accessibilityLabel="Requested day rate (৳ per hour)"
                    style={styles.input}
                    value={reqDayRate}
                    onChangeText={setReqDayRate}
                    keyboardType="numeric"
                    placeholder="e.g. 1500"
                    placeholderTextColor={Colors.textTertiary}
                  />
                </View>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>Requested Night Rate</Text>
                <View style={styles.inputBox}>
                  <Text style={styles.prefixText}>৳</Text>
                  <TextInput accessibilityLabel="Requested night rate (৳ per hour)"
                    style={styles.input}
                    value={reqNightRate}
                    onChangeText={setReqNightRate}
                    keyboardType="numeric"
                    placeholder="e.g. 2000"
                    placeholderTextColor={Colors.textTertiary}
                  />
                </View>
              </View>
            </View>

            <Text style={styles.fieldLabel}>Justification / Reason</Text>
            <View style={{ gap: Spacing[2], marginBottom: Spacing[4] }}>
              {REASON_PRESETS.map((preset) => (
                <TouchableOpacity
                  key={preset}
                  style={[styles.reasonChip, reqReason === preset && styles.reasonChipActive]}
                  onPress={() => setReqReason(preset)}
                >
                  <Icon
                    name={reqReason === preset ? 'radio-button-on' : 'radio-button-off'}
                    size={15}
                    color={reqReason === preset ? Colors.primary : Colors.textTertiary}
                  />
                  <Text style={[styles.reasonChipText, reqReason === preset && styles.reasonChipTextActive]}>
                    {preset}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              style={[styles.primaryBtn, priceSubmitting && styles.btnDisabled]}
              onPress={handlePricingRequest}
              disabled={priceSubmitting}
            >
              <Text style={styles.primaryBtnText}>
                {priceSubmitting ? 'Submitting...' : 'Submit Pricing Request'}
              </Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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

  statsRow: { flexDirection: 'row', gap: Spacing[2.5], marginBottom: Spacing[4] },
  statCard: { flex: 1, backgroundColor: Colors.card, borderRadius: BorderRadius.xl, padding: Spacing[3], alignItems: 'center', borderWidth: 1, borderColor: Colors.borderLight },
  statTopRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statValue: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.lg, color: Colors.textPrimary },
  statLabel: { fontFamily: Typography.Fonts.bodyRegular, fontSize: 11, color: Colors.textTertiary, marginTop: 2 },

  rateCard: { flexDirection: 'row', backgroundColor: Colors.card, borderRadius: BorderRadius.xl, padding: Spacing[4], borderWidth: 1, borderColor: Colors.borderLight, marginBottom: Spacing[3] },
  rateCol: { flex: 1, alignItems: 'center' },
  rateLabel: { fontFamily: Typography.Fonts.bodyBold, fontSize: 10, color: Colors.textTertiary, letterSpacing: 1, marginBottom: 2 },
  rateValue: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.xl, color: Colors.textPrimary },
  rateUnit: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textTertiary },
  rateDivider: { width: 1, backgroundColor: Colors.borderLight, marginHorizontal: Spacing[2] },

  requestPriceBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing[2], backgroundColor: Colors.primaryLight, borderRadius: BorderRadius.xl, height: 44, marginBottom: Spacing[5], borderWidth: 1, borderColor: Colors.primary },
  requestPriceText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.xs, color: Colors.primary },

  pendingPriceBanner: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2.5], backgroundColor: '#FFF7ED', borderRadius: BorderRadius.xl, padding: Spacing[3], marginBottom: Spacing[5], borderWidth: 1, borderColor: '#FEEBC8' },
  pendingPriceTitle: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.xs, color: '#C05621' },
  pendingPriceSub: { fontFamily: Typography.Fonts.bodyRegular, fontSize: 11, color: '#9C4221', marginTop: 1 },

  sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing[3] },
  sectionTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.lg, color: Colors.textPrimary },
  sectionSub: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textTertiary },
  addPitchBtn: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: Colors.primary, paddingHorizontal: Spacing[3], paddingVertical: Spacing[1.5], borderRadius: BorderRadius.lg },
  addPitchText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.xs, color: '#fff' },

  emptyPitchCard: { alignItems: 'center', paddingVertical: Spacing[6], backgroundColor: Colors.card, borderRadius: BorderRadius.xl, gap: Spacing[1], borderWidth: 1, borderColor: Colors.borderLight, marginBottom: Spacing[5] },
  emptyPitchText: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textTertiary },

  pitchItemCard: { backgroundColor: Colors.card, borderRadius: BorderRadius.xl, padding: Spacing[4], borderWidth: 1, borderColor: Colors.borderLight, marginBottom: Spacing[2.5] },
  pitchItemTop: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2.5] },
  pitchIconBox: { width: 36, height: 36, borderRadius: BorderRadius.lg, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  pitchItemName: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.textPrimary },
  pitchItemMeta: { fontFamily: Typography.Fonts.bodyRegular, fontSize: 11, color: Colors.textTertiary, marginTop: 1 },
  editPitchBtn: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingHorizontal: Spacing[2.5], paddingVertical: 4, borderRadius: BorderRadius.md, backgroundColor: Colors.pageBg, borderWidth: 1, borderColor: Colors.borderLight },
  editPitchText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 11, color: Colors.primary },
  pitchRatesRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2], marginTop: Spacing[2.5], paddingTop: Spacing[2], borderTopWidth: 1, borderTopColor: Colors.borderLight },
  pitchRateDay: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: 11, color: '#D97706' },
  pitchRateSep: { color: Colors.textTertiary, fontSize: 10 },
  pitchRateNight: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: 11, color: '#4F46E5' },

  reviewsHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: Spacing[4], marginBottom: Spacing[3] },
  reviewsTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.lg, color: Colors.textPrimary },
  reviewsCount: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.xs, color: Colors.primary, backgroundColor: Colors.primaryLight, paddingHorizontal: Spacing[2.5], paddingVertical: 2, borderRadius: BorderRadius.full },

  emptyReviews: { alignItems: 'center', paddingVertical: Spacing[6], gap: 4 },
  emptyTitle: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.textPrimary },
  emptySub: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textTertiary, textAlign: 'center' },

  reviewCard: { backgroundColor: Colors.card, borderRadius: BorderRadius.xl, padding: Spacing[4], borderWidth: 1, borderColor: Colors.borderLight, marginBottom: Spacing[3] },
  reviewHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2.5], marginBottom: Spacing[2] },
  reviewNameRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing[1.5] },
  reviewName: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.textPrimary },
  verifiedPill: { flexDirection: 'row', alignItems: 'center', gap: 2, backgroundColor: Colors.primaryLight, borderRadius: BorderRadius.full, paddingHorizontal: 6, paddingVertical: 1 },
  verifiedText: { fontFamily: Typography.Fonts.bodyBold, fontSize: 9, color: Colors.primary, letterSpacing: 0.5 },
  reviewMeta: { fontFamily: Typography.Fonts.bodyRegular, fontSize: 11, color: Colors.textTertiary, marginTop: 1 },
  reviewComment: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textPrimary, lineHeight: 19 },
  stars: { flexDirection: 'row', gap: 2 },

  replyBlock: { marginTop: Spacing[2.5], backgroundColor: Colors.pageBg, borderRadius: BorderRadius.lg, padding: Spacing[2.5], borderLeftWidth: 3, borderLeftColor: Colors.primary },
  replyHead: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 2 },
  replyLabel: { fontFamily: Typography.Fonts.bodyBold, fontSize: 11, color: Colors.primary, flex: 1 },
  replyDate: { fontFamily: Typography.Fonts.bodyRegular, fontSize: 10, color: Colors.textTertiary },
  replyText: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textSecondary, lineHeight: 16 },

  replyBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: Spacing[2], alignSelf: 'flex-start' },
  replyBtnText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.xs, color: Colors.primary },

  composer: { marginTop: Spacing[2.5], backgroundColor: Colors.pageBg, borderRadius: BorderRadius.lg, padding: Spacing[2.5] },
  composerInput: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textPrimary, minHeight: 60, textAlignVertical: 'top' },
  composerActions: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: Spacing[3], marginTop: Spacing[2] },
  composerCancel: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.xs, color: Colors.textTertiary },
  composerSend: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.primary, borderRadius: BorderRadius.md, paddingHorizontal: Spacing[3], paddingVertical: 6 },
  composerSendDisabled: { opacity: 0.5 },
  composerSendText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.xs, color: '#fff' },

  // Modals
  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  modalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.45)' },
  modalSheet: { backgroundColor: Colors.card, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: Spacing[5], paddingTop: Spacing[3] },
  grabber: { width: 40, height: 4, borderRadius: 2, backgroundColor: Colors.borderLight, alignSelf: 'center', marginBottom: Spacing[4] },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing[3] },
  modalTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.xl, color: Colors.textPrimary },
  modalSub: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textSecondary, lineHeight: 18, marginBottom: Spacing[4] },

  fieldWrap: { marginBottom: Spacing[3] },
  fieldLabel: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.xs, color: Colors.textSecondary, marginBottom: Spacing[1.5] },
  inputBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.pageBg, borderRadius: BorderRadius.xl, borderWidth: 1, borderColor: Colors.borderLight, paddingHorizontal: Spacing[3], height: 48 },
  input: { flex: 1, fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textPrimary },
  prefixText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginRight: 4 },

  chipChoice: { paddingHorizontal: Spacing[3], paddingVertical: Spacing[1.5], borderRadius: BorderRadius.full, backgroundColor: Colors.pageBg, borderWidth: 1, borderColor: Colors.borderLight },
  chipChoiceActive: { backgroundColor: Colors.primaryLight, borderColor: Colors.primary },
  chipChoiceText: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.xs, color: Colors.textSecondary },
  chipChoiceTextActive: { fontFamily: Typography.Fonts.bodyBold, color: Colors.primary },

  reasonChip: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2], backgroundColor: Colors.pageBg, borderRadius: BorderRadius.lg, padding: Spacing[3], borderWidth: 1, borderColor: Colors.borderLight },
  reasonChipActive: { backgroundColor: Colors.primaryLight, borderColor: Colors.primary },
  reasonChipText: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textPrimary, flex: 1 },
  reasonChipTextActive: { fontFamily: Typography.Fonts.bodyBold, color: Colors.primary },

  primaryBtn: { backgroundColor: Colors.primary, height: 50, borderRadius: BorderRadius.xl, alignItems: 'center', justifyContent: 'center', marginTop: Spacing[2] },
  primaryBtnText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.sm, color: '#fff' },
  deletePitchBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing[1.5], height: 42, marginTop: Spacing[2] },
  deletePitchText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.xs, color: '#C53030' },
  btnDisabled: { opacity: 0.5 },
});
