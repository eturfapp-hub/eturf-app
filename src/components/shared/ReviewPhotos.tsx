import React, { useState } from 'react';
import { View, Text, Image, TouchableOpacity, Modal, StyleSheet, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../theme/colors';
import { BorderRadius, Spacing } from '../../theme/spacing';
import { Typography } from '../../theme/typography';
import { Icon } from '../ui/Icon';
import { DataService } from '../../services/data.service';
import { useAuthStore } from '../../store/authStore';
import { REVIEW_REPORT_REASONS, canReportPhoto, reportErrorMessage } from '../../utils/reviewReport';

type Props = {
  photos?: string[];
  /** With the review's id (and its author's) the large view offers "Report photo" to signed-in readers. */
  reviewId?: string;
  reviewAuthorId?: string;
};

/** The photos a player attached to a review: small thumbnails, tap one to see it large (and report it if needed). */
export function ReviewPhotos({ photos, reviewId, reviewAuthorId }: Props) {
  const insets = useSafeAreaInsets();
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn);
  const viewerId = useAuthStore((s) => s.user?._id);
  const [open, setOpen] = useState<string | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  if (!photos?.length) return null;

  const close = () => { setOpen(null); setChoosing(false); setNotice(null); };
  const reportable = !!reviewId && canReportPhoto({ isLoggedIn, viewerId, reviewAuthorId });

  const send = async (reason: string) => {
    if (!reviewId || !open || sending) return;
    setSending(true);
    try {
      await DataService.reportReviewPhoto(reviewId, open, reason);
      setNotice('Thanks, we will take a look.');
    } catch (err) {
      setNotice(reportErrorMessage(err));
    } finally {
      setSending(false);
      setChoosing(false);
    }
  };

  return (
    <>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {photos.map((uri, i) => (
          <TouchableOpacity
            key={uri}
            onPress={() => setOpen(uri)}
            accessibilityRole="imagebutton"
            accessibilityLabel={`Open review photo ${i + 1} of ${photos.length}`}
          >
            <Image source={{ uri }} style={styles.thumb} />
          </TouchableOpacity>
        ))}
      </ScrollView>

      <Modal visible={!!open} transparent animationType="fade" onRequestClose={close}>
        <View style={styles.backdrop}>
          {open && <Image source={{ uri: open }} style={styles.full} resizeMode="contain" accessibilityLabel="Review photo" />}
          <TouchableOpacity
            style={[styles.close, { top: insets.top + Spacing[3] }]}
            onPress={close}
            accessibilityRole="button"
            accessibilityLabel="Close photo"
          >
            <Icon name="close" size={26} color={Colors.white} />
          </TouchableOpacity>

          {notice ? (
            <Text style={[styles.notice, { bottom: insets.bottom + Spacing[6] }]} accessibilityLiveRegion="polite">{notice}</Text>
          ) : reportable && !choosing ? (
            <TouchableOpacity
              style={[styles.reportBtn, { bottom: insets.bottom + Spacing[6] }]}
              onPress={() => setChoosing(true)}
              accessibilityRole="button"
              accessibilityLabel="Report this photo"
            >
              <Text style={styles.reportText}>Report photo</Text>
            </TouchableOpacity>
          ) : null}

          {choosing && (
            <View style={[styles.sheet, { paddingBottom: insets.bottom + Spacing[4] }]}>
              <Text style={styles.sheetTitle}>Why are you reporting this photo?</Text>
              {REVIEW_REPORT_REASONS.map((r) => (
                <TouchableOpacity
                  key={r.value}
                  style={styles.reason}
                  disabled={sending}
                  onPress={() => send(r.value)}
                  accessibilityRole="button"
                  accessibilityLabel={`Report: ${r.label}`}
                >
                  <Text style={styles.reasonText}>{r.label}</Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity style={styles.reason} onPress={() => setChoosing(false)} accessibilityRole="button" accessibilityLabel="Cancel report">
                <Text style={[styles.reasonText, { color: Colors.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  row: { gap: Spacing[2], paddingTop: Spacing[3] },
  thumb: { width: 72, height: 72, borderRadius: BorderRadius.lg, backgroundColor: Colors.borderLight },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', justifyContent: 'center' },
  full: { width: '100%', height: '80%' },
  close: { position: 'absolute', right: Spacing[4], width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.18)' },
  reportBtn: { position: 'absolute', alignSelf: 'center', minHeight: 44, paddingHorizontal: Spacing[5], borderRadius: BorderRadius.lg, justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.18)' },
  reportText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.base, color: Colors.white },
  notice: { position: 'absolute', alignSelf: 'center', paddingHorizontal: Spacing[5], textAlign: 'center', fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.base, color: Colors.white },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: Colors.white, borderTopLeftRadius: BorderRadius.xl, borderTopRightRadius: BorderRadius.xl, paddingTop: Spacing[4], paddingHorizontal: Spacing[4] },
  sheetTitle: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary, marginBottom: Spacing[2] },
  reason: { minHeight: 48, justifyContent: 'center' },
  reasonText: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
});
