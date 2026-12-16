import React, { useState, useEffect, useMemo, useRef } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Switch, TextInput, Modal, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { OwnerScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { LoadMoreButton } from '../../../components/ui/LoadMoreButton';
import { DataService } from '../../../services/data.service';
import { ErrorState } from '../../../components/shared/ErrorState';
import { errorMessage } from '../../../utils/errors';
import { joinVenueRoom, leaveVenueRoom, onSlotUpdate } from '../../../services/socket';
import type { Pitch, Slot as SlotModel, SlotStatus } from '../../../types/models';

type Props = OwnerScreenProps<'SlotManagement'>;

function getAvailableDates() {
  const now = new Date();
  const pastDays = 7;
  const futureDays = 14;
  const list = [];
  for (let i = -pastDays; i <= futureDays; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const isToday = i === 0;
    const isPast = i < 0;
    list.push({
      label: isToday ? 'Today' : d.toLocaleDateString('en-US', { weekday: 'short' }),
      num: d.getDate(),
      iso: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
      isToday,
      isPast,
    });
  }
  return list;
}

function fmtTime(t: string) {
  const h = parseInt(t.split(':')[0], 10);
  return `${String(h > 12 ? h - 12 : h).padStart(2, '0')}:00 ${h >= 12 ? 'PM' : 'AM'}`;
}

function durationMinutes(start: string, end: string) {
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  return (eh * 60 + em) - (sh * 60 + sm);
}

export default function SlotManagementScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const { venueId } = route.params;
  const dates = useMemo(() => getAvailableDates(), []);
  const todayIndex = dates.findIndex((d) => d.isToday);
  const dateScrollRef = useRef<ScrollView>(null);

  const [loading, setLoading] = useState(true);
  const [pitches, setPitches] = useState<Pitch[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedPitchId, setSelectedPitchId] = useState<string | null>(null);
  const [dateIdx, setDateIdx] = useState(todayIndex >= 0 ? todayIndex : 0);
  const [visibleSlotCount, setVisibleSlotCount] = useState(8);
  const SLOTS_INCREMENT = 8;
  const [slots, setSlots] = useState<SlotModel[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newStart, setNewStart] = useState('');
  const [newEnd, setNewEnd] = useState('');
  const [newPrice, setNewPrice] = useState('');

  // Bulk Generator Modal State
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkStartHour, setBulkStartHour] = useState('6');
  const [bulkEndHour, setBulkEndHour] = useState('24');
  const [bulkDayRate, setBulkDayRate] = useState('1200');
  const [bulkNightRate, setBulkNightRate] = useState('1600');
  const [bulkScope, setBulkScope] = useState<'day' | 'all'>('day');
  const [bulkLoading, setBulkLoading] = useState(false);

  useEffect(() => {
    if (todayIndex > 0) {
      const offset = Math.max(0, (todayIndex - 2) * 62);
      setTimeout(() => {
        dateScrollRef.current?.scrollTo({ x: offset, animated: false });
      }, 150);
    }
  }, [todayIndex]);

  const visibleSlots = useMemo(() => {
    return slots.slice(0, visibleSlotCount);
  }, [slots, visibleSlotCount]);

  const hasMoreSlots = visibleSlotCount < slots.length;

  const handleLoadMoreSlots = () => {
    setVisibleSlotCount((prev) => prev + SLOTS_INCREMENT);
  };

  useEffect(() => {
    DataService.getVenue(venueId).then(({ pitches: p }) => {
      setPitches(p);
      setSelectedPitchId(p[0]?.pitchId ?? null);
    }).catch((e) => setLoadError(errorMessage(e, 'Could not load this ground.')));
  }, [venueId]);

  const refreshSlots = () => {
    if (!selectedPitchId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError(null);
    DataService.getOwnerSlots(venueId, dates[dateIdx].iso, selectedPitchId)
      .then(setSlots)
      .catch((e) => { setSlots([]); setLoadError(errorMessage(e, 'Could not load slots.')); })
      .finally(() => setLoading(false));
  };

  useEffect(refreshSlots, [selectedPitchId, dateIdx]);

  useEffect(() => {
    if (!venueId) return;
    joinVenueRoom(venueId);
    const activeDate = dates[dateIdx]?.iso;
    const unsub = onSlotUpdate(({ slotId, status, date }) => {
      if (date && activeDate && date !== activeDate) return;
      setSlots((prev) =>
        prev.map((s) => (s.slotId === slotId ? { ...s, status: status as SlotStatus } : s))
      );
    });
    return () => {
      leaveVenueRoom(venueId);
      unsub();
    };
  }, [venueId, dateIdx]);

  const selectedPitch = pitches.find((p) => p.pitchId === selectedPitchId);

  const toggleSlot = (slot: SlotModel, active: boolean) => {
    DataService.updateSlot(slot.slotId, { status: active ? 'available' : 'inactive' })
      .then(() => setSlots((prev) => prev.map((s) => (s.slotId === slot.slotId ? { ...s, status: active ? 'available' : 'inactive' } : s))))
      .catch((e) => Alert.alert('Could not update slot', errorMessage(e, 'Please try again.')));
  };

  const savePrice = (slot: SlotModel, price: string) => {
    const value = parseInt(price || '0', 10);
    if (!value || value === slot.price) return;
    DataService.updateSlot(slot.slotId, { price: value }).catch((e) => Alert.alert('Could not update price', errorMessage(e, 'Please try again.')));
  };

  const handleAddSlot = () => {
    if (!newStart.trim() || !newEnd.trim() || !selectedPitchId) return;
    const duration = durationMinutes(newStart.trim(), newEnd.trim());
    if (duration <= 0) { Alert.alert('Invalid time range', 'End time must be after start time.'); return; }
    DataService.createSlot({
      venueId, pitchId: selectedPitchId,
      date: dates[dateIdx].iso,
      startTime: newStart.trim(), endTime: newEnd.trim(),
      price: parseInt(newPrice || '0', 10),
      durationMinutes: duration,
    })
      .then(() => {
        setNewStart(''); setNewEnd(''); setNewPrice('');
        setShowAddModal(false);
        refreshSlots();
      })
      .catch((e) => Alert.alert('Could not add slot', errorMessage(e, 'Please check the details and try again.')));
  };

  const handleBulkGenerate = async () => {
    if (!selectedPitchId) return;
    const startH = parseInt(bulkStartHour, 10);
    const endH = parseInt(bulkEndHour, 10);
    const dayP = parseInt(bulkDayRate, 10);
    const nightP = parseInt(bulkNightRate, 10);

    if (isNaN(startH) || isNaN(endH) || startH < 0 || endH > 24 || startH >= endH) {
      Alert.alert('Invalid Hours', 'Please enter a valid start hour (0-23) and end hour (1-24), where end is greater than start.');
      return;
    }

    if (isNaN(dayP) || dayP <= 0 || isNaN(nightP) || nightP <= 0) {
      Alert.alert('Invalid Price', 'Please enter valid positive day and night rates.');
      return;
    }

    setBulkLoading(true);
    try {
      await DataService.createBulkSlots({
        venueId,
        pitchId: selectedPitchId,
        startDate: dates[dateIdx].iso,
        endDate: bulkScope === 'all' ? dates[dates.length - 1].iso : dates[dateIdx].iso,
        openHour: startH,
        closeHour: endH,
        slotDurationMinutes: 60,
        dayRate: dayP,
        nightRate: nightP,
      });

      setShowBulkModal(false);
      refreshSlots();
      Alert.alert('Slots Generated', `Successfully generated hourly slots for ${dates[dateIdx]?.label}!`);
    } catch {
      Alert.alert('Bulk Generation Error', 'Could not generate slots. Please try again.');
    } finally {
      setBulkLoading(false);
    }
  };

  const bookManually = (slot: SlotModel) => {
    if (!selectedPitchId) return;
    navigation.navigate('ManualBooking', {
      venueId, pitchId: selectedPitchId, slotId: slot.slotId,
      pitchName: selectedPitch?.name ?? '',
      date: dates[dateIdx].iso, startTime: slot.startTime, endTime: slot.endTime,
      rate: slot.price,
    });
  };

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title="Manage Slots" onBack={() => navigation.goBack()} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
        {/* Pitch selector */}
        {pitches.length > 1 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pitchRow}>
            {pitches.map((p) => {
              const sel = p.pitchId === selectedPitchId;
              return (
                <TouchableOpacity
                  key={p.pitchId}
                  onPress={() => {
                    setSelectedPitchId(p.pitchId);
                    setVisibleSlotCount(8);
                  }}
                  style={[styles.pitchChip, sel && styles.pitchChipSel]}
                >
                  <Text style={[styles.pitchChipText, sel && styles.pitchChipTextSel]}>{p.name}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        {/* Date strip */}
        <View style={styles.calendarSection}>
          <ScrollView
            ref={dateScrollRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.dateStrip}
          >
            {dates.map((d, i) => {
              const isSelected = i === dateIdx;
              return (
                <TouchableOpacity
                  key={d.iso}
                  style={[
                    styles.datePill,
                    isSelected && styles.datePillSelected,
                    d.isPast && !isSelected && styles.datePillPast,
                  ]}
                  onPress={() => {
                    setDateIdx(i);
                    setVisibleSlotCount(8);
                  }}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.pillDay,
                      isSelected && styles.pillDaySelected,
                      d.isPast && !isSelected && styles.pillDayPast,
                    ]}
                  >
                    {d.label}
                  </Text>
                  <Text
                    style={[
                      styles.pillNum,
                      isSelected && styles.pillNumSelected,
                      d.isPast && !isSelected && styles.pillNumPast,
                    ]}
                  >
                    {d.num}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Slots header */}
        <View style={styles.slotsHeader}>
          <Text style={styles.slotsTitle}>Time Slots</Text>
          <View style={styles.slotsHeaderRight}>
            {/* <TouchableOpacity
              style={styles.generateBtn}
              activeOpacity={0.8}
              onPress={() => {
                setBulkDayRate(String(selectedPitch?.defaultDayRate || 1200));
                setBulkNightRate(String(selectedPitch?.defaultNightRate || 1600));
                setShowBulkModal(true);
              }}
              disabled={!selectedPitchId}
            >
              <Icon name="flash" size={14} color={Colors.primary} />
              <Text style={styles.generateBtnText}>Auto-Gen</Text>
            </TouchableOpacity> */}
            <TouchableOpacity style={styles.addSlotBtn} activeOpacity={0.8} onPress={() => setShowAddModal(true)} disabled={!selectedPitchId}>
              <Icon name="add" size={16} color={Colors.primary} />
              <Text style={styles.addSlotText}>Add Slot</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Slot cards */}
        {loading ? (
          <LoadingSpinner message="Loading slots..." style={{ paddingVertical: Spacing[10] }} />
        ) : loadError ? (
          <ErrorState message={loadError} onRetry={refreshSlots} />
        ) : slots.length === 0 ? (
          <Text style={styles.emptyText}>No slots for this day yet.</Text>
        ) : (
          visibleSlots.map((slot) => {
            const active = slot.status === 'available';
            const locked = slot.status === 'booked' || slot.status === 'reserved';
            const isNight = parseInt(slot.startTime.split(':')[0], 10) >= 18;
            return (
              <View key={slot.slotId} style={[styles.slotCard, !active && styles.slotCardDisabled]}>
                <View style={styles.slotTop}>
                  <View style={styles.slotTimeWrap}>
                    <Icon name="time-outline" size={16} color={active ? Colors.textPrimary : Colors.textTertiary} />
                    <Text style={[styles.slotTime, !active && styles.slotTimeDisabled]}>
                      {fmtTime(slot.startTime)} – {fmtTime(slot.endTime)}
                    </Text>
                    <Icon
                      name={isNight ? 'moon-outline' : 'sunny-outline'}
                      size={15}
                      color={active ? Colors.textPrimary : Colors.textTertiary}
                    />
                  </View>
                  <Switch
                    value={active}
                    onValueChange={(v) => toggleSlot(slot, v)}
                    disabled={locked}
                    trackColor={{ false: Colors.border, true: Colors.primaryLight }}
                    thumbColor={active ? Colors.primary : Colors.textTertiary}
                    ios_backgroundColor={Colors.border}
                  />
                </View>
                <View style={styles.slotBottom}>
                  <View style={styles.priceWrap}>
                    <Text style={styles.priceLabel}>৳</Text>
                    <TextInput accessibilityLabel="Slot price (৳)"
                      style={[styles.priceInput, !active && styles.priceInputDisabled]}
                      defaultValue={String(slot.price)}
                      onEndEditing={(e) => savePrice(slot, e.nativeEvent.text)}
                      keyboardType="numeric"
                      editable={active}
                      placeholderTextColor={Colors.textTertiary}
                    />
                    <Text style={styles.priceUnit}>/hr</Text>
                  </View>
                  {locked ? (
                    <View style={styles.disabledBadge}>
                      <Text style={styles.disabledBadgeText}>{slot.status === 'booked' ? 'Booked' : 'Reserved'}</Text>
                    </View>
                  ) : active ? (
                    <TouchableOpacity style={styles.bookManuallyBtn} activeOpacity={0.8} onPress={() => bookManually(slot)}>
                      <Icon name="person-add" size={14} color="#fff" />
                      <Text style={styles.bookManuallyText}>Book Manually</Text>
                    </TouchableOpacity>
                  ) : (
                    <View style={styles.disabledBadge}>
                      <Text style={styles.disabledBadgeText}>Disabled</Text>
                    </View>
                  )}
                </View>
              </View>
            );
          })
        )}

        {!loading && (
          <LoadMoreButton
            hasMore={hasMoreSlots}
            onLoadMore={handleLoadMoreSlots}
          />
        )}
      </ScrollView>

      {/* Add Slot Modal */}
      <Modal
        visible={showAddModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAddModal(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setShowAddModal(false)} />
          <View style={[styles.modalSheet, { paddingBottom: insets.bottom + Spacing[4] }]}>
            <View style={styles.grabber} />

            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add New Slot</Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Icon name="close" size={22} color={Colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalSubtitle}>Set time range and price for {selectedPitch?.name ?? 'this pitch'} on {dates[dateIdx]?.label}, {dates[dateIdx]?.num}.</Text>

            <View style={styles.timeRow}>
              <View style={[styles.modalField, { flex: 1 }]}>
                <Text style={styles.modalFieldLabel}>Start Time (24h)</Text>
                <View style={styles.modalFieldBox}>
                  <Icon name="time-outline" size={16} color={Colors.textTertiary} />
                  <TextInput accessibilityLabel="Start time"
                    style={[styles.modalFieldInput, { flex: 1 }]}
                    value={newStart}
                    onChangeText={setNewStart}
                    placeholder="e.g. 18:00"
                    placeholderTextColor={Colors.textTertiary}
                  />
                </View>
              </View>
              <View style={styles.timeSeparator}>
                <Text style={styles.timeSepText}>–</Text>
              </View>
              <View style={[styles.modalField, { flex: 1 }]}>
                <Text style={styles.modalFieldLabel}>End Time (24h)</Text>
                <View style={styles.modalFieldBox}>
                  <Icon name="time-outline" size={16} color={Colors.textTertiary} />
                  <TextInput accessibilityLabel="End time"
                    style={[styles.modalFieldInput, { flex: 1 }]}
                    value={newEnd}
                    onChangeText={setNewEnd}
                    placeholder="e.g. 19:00"
                    placeholderTextColor={Colors.textTertiary}
                  />
                </View>
              </View>
            </View>

            <View style={styles.modalField}>
              <Text style={styles.modalFieldLabel}>Price per Hour (৳)</Text>
              <View style={styles.modalFieldBox}>
                <Text style={styles.pricePrefixText}>৳</Text>
                <TextInput accessibilityLabel="Price per hour (৳)"
                  style={[styles.modalFieldInput, { flex: 1 }]}
                  value={newPrice}
                  onChangeText={setNewPrice}
                  placeholder="e.g. 1500"
                  placeholderTextColor={Colors.textTertiary}
                  keyboardType="numeric"
                />
              </View>
            </View>

            <TouchableOpacity
              style={[styles.modalAddBtn, (!newStart.trim() || !newEnd.trim()) && styles.modalAddBtnDisabled]}
              onPress={handleAddSlot}
              activeOpacity={0.85}
              disabled={!newStart.trim() || !newEnd.trim()}
            >
              <Icon name="add-circle" size={20} color="#fff" />
              <Text style={styles.modalAddBtnText}>Add Slot</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Bulk Generator Modal */}
      <Modal
        visible={showBulkModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowBulkModal(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setShowBulkModal(false)} />
          <View style={[styles.modalSheet, { paddingBottom: insets.bottom + Spacing[4] }]}>
            <View style={styles.grabber} />

            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing[2] }}>
                <Icon name="flash" size={20} color={Colors.primary} />
                <Text style={styles.modalTitle}>Auto-Generate Slots</Text>
              </View>
              <TouchableOpacity onPress={() => setShowBulkModal(false)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Icon name="close" size={22} color={Colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalSubtitle}>
              Automatically generate all hourly slots for {selectedPitch?.name ?? 'selected pitch'} with day and night floodlight pricing.
            </Text>

            {/* Scope tabs */}
            <View style={styles.scopeWrap}>
              <TouchableOpacity
                style={[styles.scopeBtn, bulkScope === 'day' && styles.scopeBtnActive]}
                onPress={() => setBulkScope('day')}
                activeOpacity={0.8}
              >
                <Text style={[styles.scopeBtnText, bulkScope === 'day' && styles.scopeBtnTextActive]}>
                  {dates[dateIdx]?.label} Only
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.scopeBtn, bulkScope === 'all' && styles.scopeBtnActive]}
                onPress={() => setBulkScope('all')}
                activeOpacity={0.8}
              >
                <Text style={[styles.scopeBtnText, bulkScope === 'all' && styles.scopeBtnTextActive]}>
                  All 14 Days
                </Text>
              </TouchableOpacity>
            </View>

            {/* Hours Range */}
            <View style={styles.timeRow}>
              <View style={[styles.modalField, { flex: 1 }]}>
                <Text style={styles.modalFieldLabel}>Start Hour (0-23)</Text>
                <View style={styles.modalFieldBox}>
                  <Icon name="time-outline" size={16} color={Colors.textTertiary} />
                  <TextInput accessibilityLabel="Start hour (0 to 23)"
                    style={[styles.modalFieldInput, { flex: 1 }]}
                    value={bulkStartHour}
                    onChangeText={setBulkStartHour}
                    placeholder="6"
                    keyboardType="numeric"
                    placeholderTextColor={Colors.textTertiary}
                  />
                  <Text style={styles.hourSuffix}>:00</Text>
                </View>
              </View>
              <View style={styles.timeSeparator}>
                <Text style={styles.timeSepText}>–</Text>
              </View>
              <View style={[styles.modalField, { flex: 1 }]}>
                <Text style={styles.modalFieldLabel}>End Hour (1-24)</Text>
                <View style={styles.modalFieldBox}>
                  <Icon name="time-outline" size={16} color={Colors.textTertiary} />
                  <TextInput accessibilityLabel="End hour (1 to 24)"
                    style={[styles.modalFieldInput, { flex: 1 }]}
                    value={bulkEndHour}
                    onChangeText={setBulkEndHour}
                    placeholder="24"
                    keyboardType="numeric"
                    placeholderTextColor={Colors.textTertiary}
                  />
                  <Text style={styles.hourSuffix}>:00</Text>
                </View>
              </View>
            </View>

            {/* Rates */}
            <View style={{ flexDirection: 'row', gap: Spacing[3], marginBottom: Spacing[4] }}>
              <View style={[styles.modalField, { flex: 1 }]}>
                <Text style={styles.modalFieldLabel}>☀️ Day Rate (৳/hr)</Text>
                <View style={styles.modalFieldBox}>
                  <Text style={styles.pricePrefixText}>৳</Text>
                  <TextInput accessibilityLabel="Day rate (৳ per hour)"
                    style={[styles.modalFieldInput, { flex: 1 }]}
                    value={bulkDayRate}
                    onChangeText={setBulkDayRate}
                    placeholder="1200"
                    placeholderTextColor={Colors.textTertiary}
                    keyboardType="numeric"
                  />
                </View>
              </View>
              <View style={[styles.modalField, { flex: 1 }]}>
                <Text style={styles.modalFieldLabel}>🌙 Night Rate (৳/hr)</Text>
                <View style={styles.modalFieldBox}>
                  <Text style={styles.pricePrefixText}>৳</Text>
                  <TextInput accessibilityLabel="Night rate (৳ per hour)"
                    style={[styles.modalFieldInput, { flex: 1 }]}
                    value={bulkNightRate}
                    onChangeText={setBulkNightRate}
                    placeholder="1600"
                    placeholderTextColor={Colors.textTertiary}
                    keyboardType="numeric"
                  />
                </View>
              </View>
            </View>

            {/* Summary preview */}
            <View style={styles.bulkSummaryBox}>
              <Icon name="information-circle" size={16} color={Colors.primary} />
              <Text style={styles.bulkSummaryText}>
                Generates 1-hour slots. Day rate applies until 6:00 PM; night rate applies with floodlights after 6:00 PM.
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.modalAddBtn, bulkLoading && styles.modalAddBtnDisabled]}
              onPress={handleBulkGenerate}
              activeOpacity={0.85}
              disabled={bulkLoading}
            >
              <Icon name="flash" size={18} color="#fff" />
              <Text style={styles.modalAddBtnText}>
                {bulkLoading ? 'Generating Slots...' : 'Generate Slots'}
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

  pitchRow: { gap: Spacing[2], paddingHorizontal: Spacing[5], paddingTop: Spacing[3], paddingBottom: Spacing[2] },
  pitchChip: { paddingHorizontal: Spacing[4], paddingVertical: Spacing[2], borderRadius: BorderRadius.full, backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.border },
  pitchChipSel: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  pitchChipText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.textSecondary },
  pitchChipTextSel: { color: '#fff' },

  calendarSection: { backgroundColor: Colors.card, borderBottomWidth: 1, borderBottomColor: Colors.borderLight, paddingBottom: Spacing[4] },
  dateStrip: { paddingHorizontal: Spacing[5], paddingTop: Spacing[3], gap: Spacing[2] },
  datePill: { width: 54, paddingVertical: Spacing[2], borderRadius: BorderRadius.xl, alignItems: 'center', backgroundColor: Colors.pageBg, borderWidth: 1, borderColor: Colors.border },
  datePillSelected: { backgroundColor: Colors.primary, borderColor: Colors.primary, shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.35, shadowRadius: 12, elevation: 6 },
  datePillPast: { backgroundColor: '#F3F4F6', borderColor: '#E5E7EB' },
  pillDay: { fontFamily: Typography.Fonts.bodyBold, fontSize: 9, color: Colors.textSecondary, letterSpacing: 0.6, marginBottom: 2 },
  pillDaySelected: { color: 'rgba(255,255,255,0.75)' },
  pillDayPast: { color: '#9CA3AF' },
  pillNum: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  pillNumSelected: { color: '#fff' },
  pillNumPast: { color: '#6B7280' },

  slotsHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing[5], marginTop: Spacing[4], marginBottom: Spacing[3] },
  slotsTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.lg, color: Colors.textPrimary },
  slotsHeaderRight: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2] },
  totalBadge: { backgroundColor: Colors.primaryLight, borderRadius: BorderRadius.full, paddingHorizontal: Spacing[3], paddingVertical: 3 },
  totalBadgeText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.xs, color: Colors.primary },
  generateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.interactive,
    borderRadius: BorderRadius.lg,
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[2],
    borderWidth: 1,
    borderColor: Colors.border,
  },
  generateBtnText: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: Typography.fontSize.sm,
    color: Colors.primary,
  },
  addSlotBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.card, borderRadius: BorderRadius.lg, paddingHorizontal: Spacing[3], paddingVertical: Spacing[2], borderWidth: 1, borderColor: Colors.border },
  addSlotText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.primary },

  scopeWrap: {
    flexDirection: 'row',
    gap: Spacing[2],
    marginBottom: Spacing[4],
  },
  scopeBtn: {
    flex: 1,
    paddingVertical: Spacing[2.5],
    borderRadius: BorderRadius.xl,
    backgroundColor: Colors.pageBg,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  scopeBtnActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  scopeBtnText: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: Typography.fontSize.sm,
    color: Colors.textSecondary,
  },
  scopeBtnTextActive: {
    color: Colors.primary,
    fontFamily: Typography.Fonts.bodyBold,
  },

  hourSuffix: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: Typography.fontSize.sm,
    color: Colors.textTertiary,
  },

  bulkSummaryBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
    backgroundColor: Colors.primaryLight,
    borderRadius: BorderRadius.lg,
    padding: Spacing[3],
    marginBottom: Spacing[4],
  },
  bulkSummaryText: {
    flex: 1,
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: Typography.fontSize.xs,
    color: Colors.primary,
    lineHeight: 16,
  },

  emptyText: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textTertiary, textAlign: 'center', paddingVertical: Spacing[6] },

  slotCard: { marginHorizontal: Spacing[5], marginBottom: Spacing[3], backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[4], shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 12, elevation: 3 },
  slotCardDisabled: { opacity: 0.55 },
  slotTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing[3] },
  slotTimeWrap: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2] },
  slotTime: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  slotTimeDisabled: { textDecorationLine: 'line-through', color: Colors.textTertiary },
  slotBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  priceWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.pageBg, borderRadius: BorderRadius.lg, paddingHorizontal: Spacing[3], paddingVertical: Spacing[2], gap: 4, borderWidth: 1, borderColor: Colors.border },
  priceLabel: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textSecondary },
  priceInput: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary, minWidth: 60 },
  priceInputDisabled: { color: Colors.textTertiary },
  priceUnit: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.sm, color: Colors.textTertiary },
  bookManuallyBtn: { flexDirection: 'row', alignItems: 'center', gap: Spacing[1], backgroundColor: Colors.primary, borderRadius: BorderRadius.lg, paddingHorizontal: Spacing[3], paddingVertical: Spacing[2] },
  bookManuallyText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: '#fff' },
  disabledBadge: { backgroundColor: '#EDF2F7', borderRadius: BorderRadius.full, paddingHorizontal: Spacing[3], paddingVertical: Spacing[1] },
  disabledBadgeText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.xs, color: Colors.textTertiary },

  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  modalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.45)' },
  modalSheet: { backgroundColor: Colors.card, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: Spacing[5], paddingTop: Spacing[3] },
  grabber: { width: 40, height: 4, borderRadius: 2, backgroundColor: Colors.borderLight, alignSelf: 'center', marginBottom: Spacing[4] },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing[2] },
  modalTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.xl, color: Colors.textPrimary, letterSpacing: -0.3 },
  modalSubtitle: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginBottom: Spacing[5], lineHeight: 20 },
  timeRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 0, marginBottom: Spacing[4] },
  timeSeparator: { paddingHorizontal: Spacing[2], paddingBottom: 14 },
  timeSepText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.lg, color: Colors.textTertiary },
  modalField: { marginBottom: Spacing[4] },
  modalFieldLabel: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginBottom: Spacing[2] },
  modalFieldBox: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2], backgroundColor: Colors.pageBg, borderRadius: BorderRadius.xl, borderWidth: 1, borderColor: Colors.borderLight, paddingHorizontal: Spacing[4], height: 52 },
  modalFieldInput: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  pricePrefixText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textSecondary },
  modalAddBtn: { backgroundColor: Colors.primary, borderRadius: BorderRadius['2xl'], height: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing[2], marginTop: Spacing[2], shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 12, elevation: 4 },
  modalAddBtnDisabled: { opacity: 0.5 },
  modalAddBtnText: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base, color: '#fff' },
});
