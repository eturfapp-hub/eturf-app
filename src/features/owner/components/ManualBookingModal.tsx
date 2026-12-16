import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Modal,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { DataService } from '../../../services/data.service';
import { errorMessage } from '../../../utils/errors';
import type { Venue, Pitch, Booking } from '../../../types/models';
import { checkBDPhone } from '../../../utils/inputValidation';

interface ManualBookingSuccessSummary {
  bookingId: string;
  bookingRef?: string;
  teamName: string;
  timeSlot: string;
  date: string;
  pitchName: string;
  paid: boolean;
}

interface ManualBookingModalProps {
  visible: boolean;
  onClose: () => void;
  venueId?: string;
  onSuccess?: (booking: Booking, summary: ManualBookingSuccessSummary) => void;
}

function fmtHour12(time24: string): string {
  const [h] = time24.split(':').map(Number);
  if (isNaN(h)) return time24;
  const hour = h === 0 ? 12 : h > 12 ? h - 12 : h;
  const period = h < 12 ? 'AM' : 'PM';
  return `${hour}:00 ${period}`;
}

const HOURS_LIST = Array.from({ length: 24 }, (_, i) => {
  const hour = String(i).padStart(2, '0');
  return `${hour}:00`;
});

export function ManualBookingModal({
  visible,
  onClose,
  venueId: initialVenueId,
  onSuccess,
}: ManualBookingModalProps) {
  const insets = useSafeAreaInsets();

  const [loadingInitial, setLoadingInitial] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Venues & Pitches
  const [venues, setVenues] = useState<Venue[]>([]);
  const [selectedVenueId, setSelectedVenueId] = useState<string>(initialVenueId ?? '');
  const [pitches, setPitches] = useState<Pitch[]>([]);
  const [selectedPitchId, setSelectedPitchId] = useState<string>('');

  // Form Fields
  const [category, setCategory] = useState<'walk-in' | 'maintenance'>('walk-in');
  const [teamName, setTeamName] = useState('');
  const [phone, setPhone] = useState('');
  const [paymentStatus, setPaymentStatus] = useState<'paid' | 'unpaid'>('unpaid');
  const [rate, setRate] = useState('');

  // Date setup (Next 7 days)
  const dateOptions = useMemo(() => {
    const list = [];
    const now = new Date();
    for (let i = 0; i < 7; i++) {
      const d = new Date(now);
      d.setDate(now.getDate() + i);
      const iso = d.toISOString().split('T')[0];
      const dayName = i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : d.toLocaleDateString('en-US', { weekday: 'short' });
      const dayNum = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      list.push({ iso, dayName, dayNum });
    }
    return list;
  }, []);

  const [selectedDate, setSelectedDate] = useState<string>(dateOptions[0].iso);
  const [startTime, setStartTime] = useState<string>('18:00');
  const [endTime, setEndTime] = useState<string>('19:00');

  // Sub-pickers
  const [timePickerMode, setTimePickerMode] = useState<'start' | 'end' | null>(null);

  // Load Venues & Pitches
  useEffect(() => {
    if (!visible) return;

    setLoadingInitial(true);
    DataService.getOwnerVenues()
      .then(async (vList) => {
        setVenues(vList);
        const effectiveVenueId = initialVenueId || vList[0]?.venueId || '';
        setSelectedVenueId(effectiveVenueId);

        if (effectiveVenueId) {
          const detail = await DataService.getVenue(effectiveVenueId);
          const pList = detail.pitches || [];
          setPitches(pList);
          if (pList.length > 0) {
            setSelectedPitchId(pList[0].pitchId);
            setRate(String(pList[0].defaultNightRate || pList[0].defaultDayRate || detail.venue.nightRate || detail.venue.dayRate || 1500));
          } else {
            setSelectedPitchId('all');
            setRate(String(detail.venue.nightRate || detail.venue.dayRate || 1500));
          }
        }
      })
      .catch((e) => Alert.alert('Could not load this ground', errorMessage(e, 'Close and reopen to try again.')))
      .finally(() => setLoadingInitial(false));
  }, [visible, initialVenueId]);

  // When venue changes, load its pitches
  const handleVenueChange = async (vId: string) => {
    setSelectedVenueId(vId);
    try {
      const detail = await DataService.getVenue(vId);
      const pList = detail.pitches || [];
      setPitches(pList);
      if (pList.length > 0) {
        setSelectedPitchId(pList[0].pitchId);
        setRate(String(pList[0].defaultNightRate || pList[0].defaultDayRate || detail.venue.nightRate || detail.venue.dayRate || 1500));
      } else {
        setSelectedPitchId('all');
        setRate(String(detail.venue.nightRate || detail.venue.dayRate || 1500));
      }
    } catch {
      // Ignore background pitch loading failure
    }
  };

  // When pitch changes, update default rate
  const handlePitchChange = (pId: string) => {
    setSelectedPitchId(pId);
    const found = pitches.find((p) => p.pitchId === pId);
    if (found) {
      const isNight = parseInt(startTime.split(':')[0], 10) >= 18;
      const base = isNight ? found.defaultNightRate : found.defaultDayRate;
      const dur = getDurationHours();
      setRate(String(base * dur));
    }
  };

  const getDurationHours = () => {
    const s = parseInt(startTime.split(':')[0], 10);
    let e = parseInt(endTime.split(':')[0], 10);
    if (e === 0 && endTime === '00:00') e = 24;
    return Math.max(1, e - s);
  };

  // Recalculate rate when start/end time changes
  const updateTimes = (newStart: string, newEnd: string) => {
    setStartTime(newStart);
    setEndTime(newEnd);
    const s = parseInt(newStart.split(':')[0], 10);
    let e = parseInt(newEnd.split(':')[0], 10);
    if (e === 0 && newEnd === '00:00') e = 24;
    const dur = Math.max(1, e - s);

    const found = pitches.find((p) => p.pitchId === selectedPitchId);
    const isNight = s >= 18;
    const base = found
      ? (isNight ? found.defaultNightRate : found.defaultDayRate)
      : 1500;
    setRate(String(base * dur));
  };

  const handleSelectStartTime = (time: string) => {
    const startH = parseInt(time.split(':')[0], 10);
    const nextH = (startH + 1) % 24;
    const nextTime = `${String(nextH).padStart(2, '0')}:00`;
    updateTimes(time, nextTime);
    setTimePickerMode(null);
  };

  const handleSelectEndTime = (time: string) => {
    updateTimes(startTime, time);
    setTimePickerMode(null);
  };

  const handleSubmit = async () => {
    if (category === 'walk-in' && teamName.trim().length < 2) {
      Alert.alert('Required', 'Please enter a customer or team name (at least 2 characters).');
      return;
    }

    const startH = parseInt(startTime.split(':')[0], 10);
    let endH = parseInt(endTime.split(':')[0], 10);
    if (endH === 0 && endTime === '00:00') endH = 24;
    if (endH <= startH) {
      Alert.alert('Invalid Time', 'End time must be after start time.');
      return;
    }

    if (!selectedVenueId) {
      Alert.alert('Required', 'Please select a ground.');
      return;
    }

    const isMaintenance = category === 'maintenance';
    const finalTeamName = isMaintenance ? 'Maintenance / Private Block' : (teamName.trim() || 'Walk-in');
    const finalRate = isMaintenance ? 0 : parseInt(rate || '0', 10);

    const activePitch = pitches.find((p) => p.pitchId === selectedPitchId);
    const pitchDisplayName = activePitch ? activePitch.name : (selectedPitchId === 'all' ? 'All Pitches' : 'Main Court');

    const guestPhone = !isMaintenance && phone.trim() ? checkBDPhone(phone) : null;
    if (guestPhone && !guestPhone.ok) { Alert.alert('Check the phone number', guestPhone.error); return; }

    setSubmitting(true);
    try {
      const booking = await DataService.createManualBooking({
        venueId: selectedVenueId,
        pitchId: selectedPitchId || 'all',
        category,
        teamName: finalTeamName,
        phone: guestPhone && guestPhone.ok ? `+880${guestPhone.value}` : undefined,
        paymentStatus: isMaintenance ? 'unpaid' : paymentStatus,
        rate: finalRate,
        date: selectedDate,
        startTime,
        endTime,
      });

      const summary: ManualBookingSuccessSummary = {
        bookingId: booking.bookingId ?? (booking as any)._id,
        bookingRef: booking.bookingRef ?? booking.code,
        teamName: finalTeamName,
        timeSlot: `${fmtHour12(startTime)} - ${fmtHour12(endTime)}`,
        date: selectedDate,
        pitchName: pitchDisplayName,
        paid: isMaintenance ? false : paymentStatus === 'paid',
      };

      onClose();
      onSuccess?.(booking, summary);
    } catch (err: any) {
      const errMsg = err?.message || 'Could not create booking. Please check for scheduling conflicts.';
      Alert.alert('Booking Error', errMsg);
    } finally {
      setSubmitting(false);
    }
  };

  const selectedVenue = venues.find((v) => v.venueId === selectedVenueId);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <TouchableOpacity style={styles.scrim} activeOpacity={1} onPress={onClose} />

        <View style={[styles.sheet, { paddingBottom: insets.bottom + Spacing[4] }]}>
          {/* Header */}
          <View style={styles.sheetHeader}>
            <View>
              <Text style={styles.sheetTitle}>New Manual Booking</Text>
              <Text style={styles.sheetSub}>Walk-in or offline reservation</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Icon name="close" size={20} color={Colors.textPrimary} />
            </TouchableOpacity>
          </View>

          {loadingInitial ? (
            <View style={styles.loadingWrap}>
              <ActivityIndicator size="large" color={Colors.primary} />
              <Text style={styles.loadingText}>Loading facility information…</Text>
            </View>
          ) : (
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
              {/* Category Segment */}
              <View style={styles.categorySegment}>
                <TouchableOpacity
                  style={[styles.segmentBtn, category === 'walk-in' && styles.segmentBtnActive]}
                  onPress={() => setCategory('walk-in')}
                  activeOpacity={0.8}
                >
                  <Icon
                    name="person"
                    size={16}
                    color={category === 'walk-in' ? '#fff' : Colors.textSecondary}
                  />
                  <Text style={[styles.segmentText, category === 'walk-in' && styles.segmentTextActive]}>
                    Walk-in Customer
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.segmentBtn, category === 'maintenance' && styles.segmentBtnMaint]}
                  onPress={() => setCategory('maintenance')}
                  activeOpacity={0.8}
                >
                  <Icon
                    name="build-outline"
                    size={16}
                    color={category === 'maintenance' ? '#fff' : Colors.textSecondary}
                  />
                  <Text style={[styles.segmentText, category === 'maintenance' && styles.segmentTextActive]}>
                    Maintenance Block
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Venue Info / Selector */}
              {venues.length > 1 ? (
                <View style={styles.fieldWrap}>
                  <Text style={styles.fieldLabel}>Select Ground</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                    {venues.map((v) => (
                      <TouchableOpacity
                        key={v.venueId}
                        style={[styles.chip, selectedVenueId === v.venueId && styles.chipActive]}
                        onPress={() => handleVenueChange(v.venueId)}
                      >
                        <Text style={[styles.chipText, selectedVenueId === v.venueId && styles.chipTextActive]}>
                          {v.name}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              ) : selectedVenue ? (
                <View style={styles.venueBadge}>
                  <Icon name="football-outline" size={16} color={Colors.primary} />
                  <Text style={styles.venueBadgeText}>{selectedVenue.name}</Text>
                </View>
              ) : null}

              {/* Pitch Selector */}
              <View style={styles.fieldWrap}>
                <Text style={styles.fieldLabel}>Court / Pitch</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                  {pitches.map((p) => (
                    <TouchableOpacity
                      key={p.pitchId}
                      style={[styles.chip, selectedPitchId === p.pitchId && styles.chipActive]}
                      onPress={() => handlePitchChange(p.pitchId)}
                    >
                      <Text style={[styles.chipText, selectedPitchId === p.pitchId && styles.chipTextActive]}>
                        {p.name} ({p.type || '5-a-side'})
                      </Text>
                    </TouchableOpacity>
                  ))}
                  {pitches.length > 1 && (
                    <TouchableOpacity
                      style={[styles.chip, selectedPitchId === 'all' && styles.chipActive]}
                      onPress={() => handlePitchChange('all')}
                    >
                      <Text style={[styles.chipText, selectedPitchId === 'all' && styles.chipTextActive]}>
                        All Pitches (Full Facility)
                      </Text>
                    </TouchableOpacity>
                  )}
                </ScrollView>
              </View>

              {/* Date Selection Strip */}
              <View style={styles.fieldWrap}>
                <Text style={styles.fieldLabel}>Booking Date</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dateRow}>
                  {dateOptions.map((item) => {
                    const isSelected = selectedDate === item.iso;
                    return (
                      <TouchableOpacity
                        key={item.iso}
                        style={[styles.dateCard, isSelected && styles.dateCardActive]}
                        onPress={() => setSelectedDate(item.iso)}
                      >
                        <Text style={[styles.dateDayName, isSelected && styles.dateTextActive]}>
                          {item.dayName}
                        </Text>
                        <Text style={[styles.dateDayNum, isSelected && styles.dateTextActive]}>
                          {item.dayNum}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>

              {/* Time Range Pickers */}
              <View style={styles.fieldWrap}>
                <View style={styles.timeHeaderRow}>
                  <Text style={styles.fieldLabel}>Time Slot</Text>
                  <Text style={styles.durationBadge}>{getDurationHours()} hr session</Text>
                </View>
                <View style={styles.timeBoxRow}>
                  <TouchableOpacity
                    style={styles.timeBtn}
                    onPress={() => setTimePickerMode('start')}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.timeSub}>START TIME</Text>
                    <Text style={styles.timeVal}>{fmtHour12(startTime)}</Text>
                  </TouchableOpacity>

                  <View style={styles.timeArrow}>
                    <Icon name="arrow-forward" size={16} color={Colors.textTertiary} />
                  </View>

                  <TouchableOpacity
                    style={styles.timeBtn}
                    onPress={() => setTimePickerMode('end')}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.timeSub}>END TIME</Text>
                    <Text style={styles.timeVal}>{fmtHour12(endTime)}</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Customer / Team Name (Walk-in only) */}
              {category === 'walk-in' && (
                <>
                  <View style={styles.fieldWrap}>
                    <Text style={styles.fieldLabel}>Customer / Team Name *</Text>
                    <View style={styles.inputBox}>
                      <TextInput accessibilityLabel="Player or team name"
                        style={styles.input}
                        value={teamName}
                        onChangeText={setTeamName}
                        placeholder="e.g. Tigers FC, Karim Rahman"
                        placeholderTextColor={Colors.textTertiary}
                      />
                      <Icon name="person-outline" size={18} color={Colors.textTertiary} />
                    </View>
                  </View>

                  <View style={styles.fieldWrap}>
                    <Text style={styles.fieldLabel}>Contact Phone (Optional)</Text>
                    <View style={styles.inputBox}>
                      <TextInput accessibilityLabel="Phone number"
                        style={styles.input}
                        value={phone}
                        onChangeText={setPhone}
                        keyboardType="phone-pad"
                        placeholder="e.g. 01700000000"
                        placeholderTextColor={Colors.textTertiary}
                      />
                      <Icon name="call-outline" size={18} color={Colors.textTertiary} />
                    </View>
                  </View>

                  {/* Payment & Rate Grid */}
                  <View style={styles.rateGrid}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.fieldLabel}>Total Amount (৳)</Text>
                      <View style={styles.inputBox}>
                        <Text style={styles.currencyPrefix}>৳</Text>
                        <TextInput accessibilityLabel="Total amount (৳)"
                          style={styles.input}
                          value={rate}
                          onChangeText={setRate}
                          keyboardType="numeric"
                          placeholder="1500"
                          placeholderTextColor={Colors.textTertiary}
                        />
                      </View>
                    </View>

                    <View style={{ flex: 1 }}>
                      <Text style={styles.fieldLabel}>Payment Status</Text>
                      <View style={styles.paymentToggle}>
                        <TouchableOpacity
                          style={[styles.payBtn, paymentStatus === 'unpaid' && styles.payBtnUnpaid]}
                          onPress={() => setPaymentStatus('unpaid')}
                        >
                          <Text style={[styles.payText, paymentStatus === 'unpaid' && styles.payTextUnpaid]}>
                            Unpaid
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.payBtn, paymentStatus === 'paid' && styles.payBtnPaid]}
                          onPress={() => setPaymentStatus('paid')}
                        >
                          <Text style={[styles.payText, paymentStatus === 'paid' && styles.payTextPaid]}>
                            Paid
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                </>
              )}

              {/* Maintenance Notice */}
              {category === 'maintenance' && (
                <View style={styles.maintenanceNotice}>
                  <Icon name="alert-circle-outline" size={20} color="#D97706" />
                  <Text style={styles.maintenanceText}>
                    This court will be marked as blocked for maintenance between {fmtHour12(startTime)} and {fmtHour12(endTime)} on {selectedDate}. Players won't be able to book this slot.
                  </Text>
                </View>
              )}

              {/* Submit Button */}
              <TouchableOpacity
                style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
                activeOpacity={0.85}
                onPress={handleSubmit}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <Icon name="checkmark-circle" size={20} color="#fff" />
                    <Text style={styles.submitBtnText}>
                      {category === 'maintenance' ? 'Block Slot for Maintenance' : 'Confirm & Create Booking'}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </ScrollView>
          )}
        </View>

        {/* Time Selector Dropdown Sub-Modal */}
        <Modal visible={Boolean(timePickerMode)} transparent animationType="fade">
          <View style={styles.pickerBackdrop}>
            <View style={styles.pickerCard}>
              <View style={styles.pickerHead}>
                <Text style={styles.pickerTitle}>
                  Select {timePickerMode === 'start' ? 'Opening / Start' : 'Ending'} Hour
                </Text>
                <TouchableOpacity accessibilityRole="button" accessibilityLabel="Close time picker" onPress={() => setTimePickerMode(null)}>
                  <Icon name="close" size={20} color={Colors.textPrimary} />
                </TouchableOpacity>
              </View>
              <ScrollView style={{ maxHeight: 320 }}>
                {HOURS_LIST.map((t) => {
                  const isCurrent = timePickerMode === 'start' ? startTime === t : endTime === t;
                  return (
                    <TouchableOpacity
                      key={t}
                      style={[styles.pickerOption, isCurrent && styles.pickerOptionActive]}
                      onPress={() => {
                        if (timePickerMode === 'start') {
                          handleSelectStartTime(t);
                        } else {
                          handleSelectEndTime(t);
                        }
                      }}
                    >
                      <Text style={[styles.pickerOptionText, isCurrent && styles.pickerOptionTextActive]}>
                        {t} ({fmtHour12(t)})
                      </Text>
                      {isCurrent && <Icon name="checkmark" size={18} color={Colors.primary} />}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          </View>
        </Modal>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  scrim: {
    flex: 1,
  },
  sheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: Spacing[4],
    maxHeight: '90%',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing[5],
    paddingBottom: Spacing[3],
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  sheetTitle: {
    fontFamily: Typography.Fonts.displayBold,
    fontSize: Typography.fontSize.lg,
    color: Colors.textPrimary,
  },
  sheetSub: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: Typography.fontSize.xs,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.pageBg,
    alignItems: 'center',
    justifyContent: 'center',
  },

  loadingWrap: {
    padding: Spacing[10],
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing[3],
  },
  loadingText: {
    fontFamily: Typography.Fonts.bodyMedium,
    fontSize: Typography.fontSize.sm,
    color: Colors.textSecondary,
  },

  scrollContent: {
    paddingHorizontal: Spacing[5],
    paddingTop: Spacing[4],
    gap: Spacing[4],
  },

  categorySegment: {
    flexDirection: 'row',
    backgroundColor: Colors.pageBg,
    borderRadius: BorderRadius.xl,
    padding: 4,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing[1.5],
    paddingVertical: Spacing[2.5],
    borderRadius: BorderRadius.lg,
  },
  segmentBtnActive: {
    backgroundColor: Colors.primary,
  },
  segmentBtnMaint: {
    backgroundColor: '#D97706',
  },
  segmentText: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: Typography.fontSize.xs,
    color: Colors.textSecondary,
  },
  segmentTextActive: {
    color: '#fff',
  },

  venueBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
    backgroundColor: '#F0FDF4',
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[2],
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  venueBadgeText: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: Typography.fontSize.sm,
    color: Colors.primary,
  },

  fieldWrap: {
    gap: Spacing[1.5],
  },
  fieldLabel: {
    fontFamily: Typography.Fonts.bodyMedium,
    fontSize: Typography.fontSize.xs,
    color: Colors.textSecondary,
    letterSpacing: 0.2,
  },
  chipRow: {
    flexDirection: 'row',
    gap: Spacing[2],
    paddingVertical: 2,
  },
  chip: {
    backgroundColor: Colors.pageBg,
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing[4],
    paddingVertical: Spacing[2],
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  chipActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  chipText: {
    fontFamily: Typography.Fonts.bodyMedium,
    fontSize: Typography.fontSize.xs,
    color: Colors.textSecondary,
  },
  chipTextActive: {
    fontFamily: Typography.Fonts.bodySemiBold,
    color: Colors.primary,
  },

  dateRow: {
    flexDirection: 'row',
    gap: Spacing[2],
    paddingVertical: 2,
  },
  dateCard: {
    width: 74,
    paddingVertical: Spacing[2.5],
    backgroundColor: Colors.pageBg,
    borderRadius: BorderRadius.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.borderLight,
    gap: 2,
  },
  dateCardActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  dateDayName: {
    fontFamily: Typography.Fonts.bodyMedium,
    fontSize: Typography.fontSize.xs,
    color: Colors.textSecondary,
  },
  dateDayNum: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: Typography.fontSize.sm,
    color: Colors.textPrimary,
  },
  dateTextActive: {
    color: '#fff',
  },

  timeHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  durationBadge: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: Typography.fontSize.xs,
    color: Colors.primary,
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: Spacing[2],
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
  },
  timeBoxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
  },
  timeBtn: {
    flex: 1,
    backgroundColor: Colors.pageBg,
    borderRadius: BorderRadius.xl,
    padding: Spacing[3],
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  timeSub: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: 10,
    color: Colors.textTertiary,
    marginBottom: 2,
  },
  timeVal: {
    fontFamily: Typography.Fonts.displayBold,
    fontSize: Typography.fontSize.base,
    color: Colors.textPrimary,
  },
  timeArrow: {
    width: 28,
    alignItems: 'center',
  },

  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.pageBg,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    paddingHorizontal: Spacing[4],
    minHeight: 48,
  },
  input: {
    flex: 1,
    fontFamily: Typography.Fonts.bodyMedium,
    fontSize: Typography.fontSize.sm,
    color: Colors.textPrimary,
    paddingVertical: 0,
  },
  currencyPrefix: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: Typography.fontSize.base,
    color: Colors.textSecondary,
    marginRight: Spacing[2],
  },

  rateGrid: {
    flexDirection: 'row',
    gap: Spacing[3],
  },
  paymentToggle: {
    flexDirection: 'row',
    backgroundColor: Colors.pageBg,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    minHeight: 48,
    padding: 3,
  },
  payBtn: {
    flex: 1,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  payBtnUnpaid: {
    backgroundColor: '#FEF3C7',
  },
  payBtnPaid: {
    backgroundColor: '#D1FAE5',
  },
  payText: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: Typography.fontSize.xs,
    color: Colors.textSecondary,
  },
  payTextUnpaid: {
    color: '#D97706',
  },
  payTextPaid: {
    color: '#059669',
  },

  maintenanceNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing[2],
    backgroundColor: '#FFFBEB',
    padding: Spacing[3],
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  maintenanceText: {
    flex: 1,
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: Typography.fontSize.xs,
    color: '#92400E',
    lineHeight: 18,
  },

  submitBtn: {
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius['2xl'],
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing[2],
    marginTop: Spacing[2],
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  submitBtnText: {
    fontFamily: Typography.Fonts.displayBold,
    fontSize: Typography.fontSize.base,
    color: '#fff',
  },

  pickerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: Spacing[5],
  },
  pickerCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius['2xl'],
    padding: Spacing[4],
  },
  pickerHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: Spacing[3],
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
    marginBottom: Spacing[2],
  },
  pickerTitle: {
    fontFamily: Typography.Fonts.displayBold,
    fontSize: Typography.fontSize.base,
    color: Colors.textPrimary,
  },
  pickerOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing[3],
    paddingHorizontal: Spacing[2],
    borderRadius: BorderRadius.lg,
  },
  pickerOptionActive: {
    backgroundColor: Colors.primaryLight,
  },
  pickerOptionText: {
    fontFamily: Typography.Fonts.bodyMedium,
    fontSize: Typography.fontSize.sm,
    color: Colors.textPrimary,
  },
  pickerOptionTextActive: {
    fontFamily: Typography.Fonts.bodySemiBold,
    color: Colors.primary,
  },
});
