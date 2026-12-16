import React, { useState } from 'react';
import { View, Image, TouchableOpacity, Modal, StyleSheet, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../theme/colors';
import { BorderRadius, Spacing } from '../../theme/spacing';
import { Icon } from '../ui/Icon';

/** The photos a player attached to a review: small thumbnails, tap one to see it large. */
export function ReviewPhotos({ photos }: { photos?: string[] }) {
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState<string | null>(null);
  if (!photos?.length) return null;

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

      <Modal visible={!!open} transparent animationType="fade" onRequestClose={() => setOpen(null)}>
        <View style={styles.backdrop}>
          {open && <Image source={{ uri: open }} style={styles.full} resizeMode="contain" accessibilityLabel="Review photo" />}
          <TouchableOpacity
            style={[styles.close, { top: insets.top + Spacing[3] }]}
            onPress={() => setOpen(null)}
            accessibilityRole="button"
            accessibilityLabel="Close photo"
          >
            <Icon name="close" size={26} color={Colors.white} />
          </TouchableOpacity>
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
});
