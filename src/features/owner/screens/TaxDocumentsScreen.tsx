import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert, Linking } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import type { OwnerSettingsScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { DataService } from '../../../services/data.service';
import { errorMessage } from '../../../utils/errors';

type Props = OwnerSettingsScreenProps<'TaxDocuments'>;

export default function TaxDocumentsScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [documents, setDocuments] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);

  useFocusEffect(useCallback(() => {
    DataService.getMyApplication().then((r: { application: { taxDocuments?: string[] } | null }) => {
      setDocuments(r.application?.taxDocuments ?? []);
    }).catch((e) => Alert.alert('Could not load your documents', errorMessage(e, 'Please try again.')));
  }, []));

  const openDoc = (url: string) => Linking.openURL(url).catch(() => Alert.alert('Could not open document'));

  const upload = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Allow photo access in Settings to upload documents.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: 5, quality: 0.8 });
    if (result.canceled || !result.assets.length) return;
    setUploading(true);
    DataService.uploadTaxDocuments(result.assets.map((a) => a.uri))
      .then((r: { application: { taxDocuments?: string[] } | null }) => setDocuments(r.application?.taxDocuments ?? []))
      .catch(() => Alert.alert('Could not upload documents', 'Please try again.'))
      .finally(() => setUploading(false));
  };

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title="Tax Documents" onBack={() => navigation.goBack()} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: Spacing[5], paddingBottom: insets.bottom + Spacing[10] }}>
        {documents.length === 0 && (
          <Text style={styles.emptyText}>No tax documents uploaded yet.</Text>
        )}
        {documents.length > 0 && (
          <View style={styles.group}>
            {documents.map((url, i) => (
              <View key={url}>
                {i > 0 && <View style={styles.divider} />}
                <TouchableOpacity style={styles.row} activeOpacity={0.7} onPress={() => openDoc(url)}>
                  <View style={styles.rowIcon}><Icon name="document-text-outline" size={19} color={Colors.primary} /></View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowTitle}>Document {i + 1}</Text>
                    <Text style={styles.rowSub} numberOfLines={1}>{url}</Text>
                  </View>
                  <Icon name="open-outline" size={18} color={Colors.textTertiary} />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        <TouchableOpacity style={[styles.uploadBtn, uploading && { opacity: 0.6 }]} activeOpacity={0.8} onPress={upload} disabled={uploading}>
          <Icon name="cloud-upload-outline" size={20} color={Colors.primary} />
          <Text style={styles.uploadBtnText}>{uploading ? 'Uploading…' : 'Upload Document'}</Text>
        </TouchableOpacity>

        <View style={styles.note}>
          <Icon name="information-circle-outline" size={16} color={Colors.textSecondary} />
          <Text style={styles.noteText}>
            Upload your TIN certificate, trade license, or other tax records. You are responsible for
            filing your own taxes; these are stored for your reference.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  group: { backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3], padding: Spacing[4] },
  rowIcon: {
    width: 40, height: 40, borderRadius: BorderRadius.lg, backgroundColor: Colors.primaryLight,
    alignItems: 'center', justifyContent: 'center',
  },
  rowTitle: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.textPrimary },
  rowSub: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textSecondary, marginTop: 1 },
  divider: { height: 1, backgroundColor: Colors.borderLight, marginLeft: Spacing[4] + 40 + Spacing[3] },

  emptyText: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textTertiary, textAlign: 'center', paddingVertical: Spacing[8] },

  uploadBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing[2], backgroundColor: Colors.card, borderRadius: BorderRadius.xl, borderWidth: 1.5, borderColor: Colors.primary, borderStyle: 'dashed', height: 52, marginTop: Spacing[4] },
  uploadBtnText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.primary },

  note: {
    flexDirection: 'row', alignItems: 'flex-start', gap: Spacing[2],
    backgroundColor: Colors.sectionBg, borderRadius: BorderRadius.xl,
    padding: Spacing[4], marginTop: Spacing[4],
  },
  noteText: { flex: 1, fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textSecondary, lineHeight: 18 },
});
