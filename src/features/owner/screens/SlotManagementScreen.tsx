import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Switch, TextInput, Modal, KeyboardAvoidingView, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { OwnerScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';

type Props = OwnerScreenProps<'SlotManagement'>;

// October 2023: starts on Sunday (0), 31 days
const MONTH_NAME   = 'October 2023';
const DAYS_IN_MONTH = 31;
const START_DAY     = 0; // Sunday = 0
const WEEK_LABELS   = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const TODAY         = 25;

// Compact strip: 6 visible dates
const STRIP_DAYS = [
  { label: 'MON', num: 23, past: true },
  { label: 'TUE', num: 24, past: true },
  { label: 'WED', num: 25 },
  { label: 'THU', num: 26 },
  { label: 'FRI', num: 27 },
  { label: 'SAT', num: 28 },
];

type Slot = { id: string; time: string; price: string; active: boolean };

export default function SlotManagementScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [selectedDate, setSelectedDate] = useState(TODAY);
  const [showFullCalendar, setShowFullCalendar] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newStart, setNewStart] = useState('');
  const [newEnd, setNewEnd] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [slots, setSlots] = useState<Slot[]>([
    { id: '1', time: '06:00 PM – 07:00 PM', price: '1200', active: true },
    { id: '2', time: '07:00 PM – 08:00 PM', price: '1500', active: true },
    { id: '3', time: '08:00 PM – 09:00 PM', price: '1500', active: false },
    { id: '4', time: '09:00 PM – 10:00 PM', price: '2000', active: true },
  ]);

  const updateSlot = (id: string, field: keyof Slot, value: string | boolean) => {
    setSlots(prev => prev.map(s => s.id === id ? { ...s, [field]: value } : s));
  };

  const handleAddSlot = () => {
    if (!newStart.trim() || !newEnd.trim()) return;
    const time = `${newStart.trim()} – ${newEnd.trim()}`;
    const id = String(Date.now());
    setSlots(prev => [...prev, { id, time, price: newPrice || '0', active: true }]);
    setNewStart('');
    setNewEnd('');
    setNewPrice('');
    setShowAddModal(false);
  };

  const stripDay = STRIP_DAYS.find(d => d.num === selectedDate);
  const selectedDateStr = stripDay
    ? `${stripDay.label}, Oct ${selectedDate}`
    : `Oct ${selectedDate}`;

  // Build full month grid cells: leading empties + 1–31
  const gridCells: (number | null)[] = [
    ...Array(START_DAY).fill(null),
    ...Array.from({ length: DAYS_IN_MONTH }, (_, i) => i + 1),
  ];

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader
          title="Manage Slots"
          onBack={() => navigation.goBack()}
          rightIcon="time-outline"
        />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}>
        {/* Calendar section */}
        <View style={styles.calendarSection}>
          {/* Month header */}
          <View style={styles.monthRow}>
            <Text style={styles.monthLabel}>{MONTH_NAME}</Text>
            <TouchableOpacity
              style={styles.fullViewBtn}
              onPress={() => setShowFullCalendar(!showFullCalendar)}
              activeOpacity={0.7}
            >
              <Icon name="calendar-outline" size={14} color={Colors.primary} />
              <Text style={styles.fullViewText}>
                {showFullCalendar ? 'Compact View' : 'Full View'}
              </Text>
            </TouchableOpacity>
          </View>

          {showFullCalendar ? (
            /* ── Full Month Calendar Grid ── */
            <View style={styles.fullCalendar}>
              {/* Month nav arrows */}
              <View style={styles.calNavRow}>
                <TouchableOpacity style={styles.calNavBtn} activeOpacity={0.7}>
                  <Icon name="chevron-back" size={18} color={Colors.textSecondary} />
                </TouchableOpacity>
                <Text style={styles.calNavMonth}>{MONTH_NAME}</Text>
                <TouchableOpacity style={styles.calNavBtn} activeOpacity={0.7}>
                  <Icon name="chevron-forward" size={18} color={Colors.textSecondary} />
                </TouchableOpacity>
              </View>

              {/* Weekday headers */}
              <View style={styles.weekRow}>
                {WEEK_LABELS.map((w, i) => (
                  <View key={i} style={styles.weekCell}>
                    <Text style={styles.weekLabel}>{w}</Text>
                  </View>
                ))}
              </View>

              {/* Date grid */}
              <View style={styles.dateGrid}>
                {gridCells.map((day, i) => {
                  if (!day) return <View key={`empty-${i}`} style={styles.dayCell} />;
                  const isSelected = day === selectedDate;
                  const isPast     = day < TODAY;
                  const isToday    = day === TODAY;
                  return (
                    <TouchableOpacity
                      key={day}
                      style={styles.dayCell}
                      onPress={() => {
                        setSelectedDate(day);
                        setShowFullCalendar(false);
                      }}
                      activeOpacity={0.7}
                    >
                      <View style={[
                        styles.dayInner,
                        isSelected && styles.dayInnerSelected,
                        isToday && !isSelected && styles.dayInnerToday,
                      ]}>
                        <Text style={[
                          styles.dayNum,
                          isPast && !isSelected && styles.dayNumPast,
                          isSelected && styles.dayNumSelected,
                          isToday && !isSelected && styles.dayNumToday,
                        ]}>
                          {day}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          ) : (
            /* ── Horizontal Compact Strip ── */
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dateStrip}>
              {STRIP_DAYS.map((d) => {
                const isSelected = d.num === selectedDate;
                const isPast     = !!d.past;
                return (
                  <TouchableOpacity
                    key={d.num}
                    style={[
                      styles.datePill,
                      isSelected && styles.datePillSelected,
                      isPast && !isSelected && styles.datePillPast,
                    ]}
                    onPress={() => setSelectedDate(d.num)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.pillDay, isSelected && styles.pillDaySelected, isPast && !isSelected && styles.pillDayPast]}>
                      {d.label}
                    </Text>
                    <Text style={[styles.pillNum, isSelected && styles.pillNumSelected, isPast && !isSelected && styles.pillNumPast]}>
                      {d.num}
                    </Text>
                    {isSelected && <View style={styles.dateDot} />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}
        </View>

        {/* Slots header */}
        <View style={styles.slotsHeader}>
          <Text style={styles.slotsTitle}>Time Slots</Text>
          <View style={styles.slotsHeaderRight}>
            <View style={styles.totalBadge}>
              <Text style={styles.totalBadgeText}>12 Total</Text>
            </View>
            <TouchableOpacity style={styles.addSlotBtn} activeOpacity={0.8} onPress={() => setShowAddModal(true)}>
              <Icon name="add" size={16} color={Colors.primary} />
              <Text style={styles.addSlotText}>Add Slot</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Slot cards */}
        {slots.map((slot) => (
          <View key={slot.id} style={[styles.slotCard, !slot.active && styles.slotCardDisabled]}>
            <View style={styles.slotTop}>
              <View style={styles.slotTimeWrap}>
                <Icon name="time-outline" size={16} color={slot.active ? Colors.primary : Colors.textTertiary} />
                <Text style={[styles.slotTime, !slot.active && styles.slotTimeDisabled]}>
                  {slot.time}
                </Text>
              </View>
              <Switch
                value={slot.active}
                onValueChange={(v) => updateSlot(slot.id, 'active', v)}
                trackColor={{ false: Colors.border, true: Colors.primaryLight }}
                thumbColor={slot.active ? Colors.primary : Colors.textTertiary}
                ios_backgroundColor={Colors.border}
              />
            </View>
            <View style={styles.slotBottom}>
              <View style={styles.priceWrap}>
                <Text style={styles.priceLabel}>৳</Text>
                <TextInput
                  style={[styles.priceInput, !slot.active && styles.priceInputDisabled]}
                  value={slot.price}
                  onChangeText={(v) => updateSlot(slot.id, 'price', v)}
                  keyboardType="numeric"
                  editable={slot.active}
                  placeholderTextColor={Colors.textTertiary}
                />
                <Text style={styles.priceUnit}>/hr</Text>
              </View>
              {slot.active ? (
                <TouchableOpacity
                  style={styles.bookManuallyBtn}
                  activeOpacity={0.8}
                  onPress={() => navigation.navigate('ManualBooking', {
                    slotTime: slot.time,
                    date: selectedDateStr,
                    pitchName: 'Court A',
                  })}
                >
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
        ))}
      </ScrollView>

      {/* Sticky Save footer */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing[4] }]}>
        <TouchableOpacity style={styles.saveBtn} activeOpacity={0.85}>
          <Icon name="checkmark-circle" size={20} color="#fff" />
          <Text style={styles.saveBtnText}>Save Changes</Text>
        </TouchableOpacity>
      </View>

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
            {/* Grabber */}
            <View style={styles.grabber} />

            {/* Header */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add New Slot</Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Icon name="close" size={22} color={Colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalSubtitle}>Set time range and price for the new slot on {selectedDateStr}.</Text>

            {/* Time row */}
            <View style={styles.timeRow}>
              <View style={[styles.modalField, { flex: 1 }]}>
                <Text style={styles.modalFieldLabel}>Start Time</Text>
                <View style={styles.modalFieldBox}>
                  <Icon name="time-outline" size={16} color={Colors.textTertiary} />
                  <TextInput
                    style={[styles.modalFieldInput, { flex: 1 }]}
                    value={newStart}
                    onChangeText={setNewStart}
                    placeholder="e.g. 10:00 AM"
                    placeholderTextColor={Colors.textTertiary}
                  />
                </View>
              </View>
              <View style={styles.timeSeparator}>
                <Text style={styles.timeSepText}>–</Text>
              </View>
              <View style={[styles.modalField, { flex: 1 }]}>
                <Text style={styles.modalFieldLabel}>End Time</Text>
                <View style={styles.modalFieldBox}>
                  <Icon name="time-outline" size={16} color={Colors.textTertiary} />
                  <TextInput
                    style={[styles.modalFieldInput, { flex: 1 }]}
                    value={newEnd}
                    onChangeText={setNewEnd}
                    placeholder="e.g. 11:00 AM"
                    placeholderTextColor={Colors.textTertiary}
                  />
                </View>
              </View>
            </View>

            {/* Price */}
            <View style={styles.modalField}>
              <Text style={styles.modalFieldLabel}>Price per Hour (৳)</Text>
              <View style={styles.modalFieldBox}>
                <Text style={styles.pricePrefixText}>৳</Text>
                <TextInput
                  style={[styles.modalFieldInput, { flex: 1 }]}
                  value={newPrice}
                  onChangeText={setNewPrice}
                  placeholder="e.g. 1500"
                  placeholderTextColor={Colors.textTertiary}
                  keyboardType="numeric"
                />
              </View>
            </View>

            {/* CTA */}
            <TouchableOpacity
              style={[styles.modalAddBtn, (!newStart.trim() || !newEnd.trim()) && styles.modalAddBtnDisabled]}
              onPress={handleAddSlot}
              activeOpacity={0.85}
            >
              <Icon name="add-circle" size={20} color="#fff" />
              <Text style={styles.modalAddBtnText}>Add Slot</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  calendarSection: { backgroundColor: Colors.card, borderBottomWidth: 1, borderBottomColor: Colors.borderLight, paddingBottom: Spacing[4] },

  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing[5], paddingTop: Spacing[4], paddingBottom: Spacing[3] },
  monthLabel: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  fullViewBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  fullViewText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.primary },

  // Compact strip
  dateStrip: { paddingHorizontal: Spacing[5], gap: Spacing[2] },
  datePill: { width: 54, paddingVertical: Spacing[2], borderRadius: BorderRadius.xl, alignItems: 'center', backgroundColor: Colors.pageBg, borderWidth: 1, borderColor: Colors.border },
  datePillSelected: { backgroundColor: Colors.primary, borderColor: Colors.primary, shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.35, shadowRadius: 12, elevation: 6 },
  datePillPast: { backgroundColor: 'transparent', borderColor: 'transparent' },
  pillDay: { fontFamily: Typography.Fonts.bodyBold, fontSize: 9, color: Colors.textSecondary, letterSpacing: 0.6, marginBottom: 2 },
  pillDaySelected: { color: 'rgba(255,255,255,0.75)' },
  pillDayPast: { color: Colors.textTertiary },
  pillNum: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  pillNumSelected: { color: '#fff' },
  pillNumPast: { color: Colors.textTertiary },
  dateDot: { width: 5, height: 5, borderRadius: 2.5, backgroundColor: '#fff', marginTop: 4, opacity: 0.85 },

  // Full calendar
  fullCalendar: { paddingHorizontal: Spacing[5] },
  calNavRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing[3] },
  calNavBtn: { width: 32, height: 32, borderRadius: BorderRadius.lg, backgroundColor: Colors.pageBg, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.borderLight },
  calNavMonth: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  weekRow: { flexDirection: 'row', marginBottom: Spacing[1] },
  weekCell: { flex: 1, alignItems: 'center', height: 32, justifyContent: 'center' },
  weekLabel: { fontFamily: Typography.Fonts.bodyBold, fontSize: 11, color: Colors.textTertiary, letterSpacing: 0.5 },
  dateGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: { width: `${100 / 7}%`, aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  dayInner: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  dayInnerSelected: { backgroundColor: Colors.primary, shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.35, shadowRadius: 8, elevation: 5 },
  dayInnerToday: { backgroundColor: Colors.primaryLight },
  dayNum: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.sm, color: Colors.textPrimary },
  dayNumPast: { color: Colors.textTertiary },
  dayNumSelected: { fontFamily: Typography.Fonts.bodyBold, color: '#fff' },
  dayNumToday: { fontFamily: Typography.Fonts.bodyBold, color: Colors.primary },

  // Slots section
  slotsHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing[5], marginTop: Spacing[4], marginBottom: Spacing[3] },
  slotsTitle: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.lg, color: Colors.textPrimary },
  slotsHeaderRight: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2] },
  totalBadge: { backgroundColor: Colors.primaryLight, borderRadius: BorderRadius.full, paddingHorizontal: Spacing[3], paddingVertical: 3 },
  totalBadgeText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.xs, color: Colors.primary },
  addSlotBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.card, borderRadius: BorderRadius.lg, paddingHorizontal: Spacing[3], paddingVertical: Spacing[2], borderWidth: 1, borderColor: Colors.border },
  addSlotText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.primary },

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

  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: Colors.card, borderTopWidth: 1, borderTopColor: Colors.borderLight, paddingHorizontal: Spacing[5], paddingTop: Spacing[4] },
  saveBtn: { backgroundColor: Colors.primary, borderRadius: BorderRadius['2xl'], height: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing[2], shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 12, elevation: 4 },
  saveBtnText: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base, color: '#fff' },

  // Modal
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
