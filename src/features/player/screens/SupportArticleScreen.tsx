import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Linking, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { getArticle, getTopic, SUPPORT_PHONE, SUPPORT_WHATSAPP } from '../../../constants/supportContent';
import type { PlayerProfileScreenProps } from '../../../types/navigation';

export default function SupportArticleScreen({ route, navigation }: PlayerProfileScreenProps<'SupportArticle'>) {
  const insets = useSafeAreaInsets();
  const [helpful, setHelpful] = useState<'yes' | 'no' | null>(null);
  const article = getArticle(route.params.articleId);
  const topic = article && getTopic(article.topicId);

  const openChat = () =>
    Linking.openURL(SUPPORT_WHATSAPP).catch(() =>
      Alert.alert('Live Chat unavailable', `Please call us at ${SUPPORT_PHONE} instead.`),
    );
  const callSupport = () =>
    Linking.openURL(`tel:${SUPPORT_PHONE}`).catch(() =>
      Alert.alert('Call Support', `Reach us at ${SUPPORT_PHONE}`),
    );

  if (!article) {
    return (
      <View style={styles.screen}>
        <View style={{ paddingTop: insets.top }}>
          <ScreenHeader title="Help Article" onBack={() => navigation.goBack()} />
        </View>
        <Text style={styles.empty}>This article is no longer available.</Text>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title={topic?.title ?? 'Help Article'} onBack={() => navigation.goBack()} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: Spacing[5], paddingBottom: Spacing[10] }}>
        {/* Answer */}
        <View style={styles.card}>
          <Text style={styles.question}>{article.question}</Text>
          {article.answer.map((para, i) =>
            para.startsWith('• ') ? (
              <View key={i} style={styles.bulletRow}>
                <View style={styles.bulletDot} />
                <Text style={styles.bulletText}>{para.slice(2)}</Text>
              </View>
            ) : (
              <Text key={i} style={styles.paragraph}>{para}</Text>
            ),
          )}
        </View>

        {/* Feedback */}
        <View style={styles.feedbackCard}>
          {helpful ? (
            <Text style={styles.feedbackThanks}>
              {helpful === 'yes' ? 'Great — thanks for the feedback!' : 'Sorry about that. Reach out below and we’ll help directly.'}
            </Text>
          ) : (
            <>
              <Text style={styles.feedbackLabel}>Was this helpful?</Text>
              <View style={styles.feedbackBtns}>
                <TouchableOpacity style={styles.feedbackBtn} onPress={() => setHelpful('yes')}>
                  <Icon name="thumbs-up-outline" size={18} color={Colors.primary} />
                  <Text style={styles.feedbackBtnText}>Yes</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.feedbackBtn} onPress={() => setHelpful('no')}>
                  <Icon name="thumbs-down-outline" size={18} color={Colors.primary} />
                  <Text style={styles.feedbackBtnText}>No</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>

        {/* Still need help */}
        <Text style={styles.contactHeading}>Still need help?</Text>
        <View style={styles.contactRow}>
          <TouchableOpacity style={styles.contactCard} onPress={openChat}>
            <Icon name="chatbubble-ellipses" size={20} color={Colors.primary} />
            <Text style={styles.contactText}>Live Chat</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.contactCard} onPress={callSupport}>
            <Icon name="call" size={20} color={Colors.primary} />
            <Text style={styles.contactText}>Call Support</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },
  empty: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.base, color: Colors.textSecondary, textAlign: 'center', marginTop: Spacing[10] },

  card: { backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[5] },
  question: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.xl, color: Colors.textPrimary, marginBottom: Spacing[2] },
  paragraph: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textSecondary, lineHeight: 23, marginTop: Spacing[3] },
  bulletRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing[2], marginTop: Spacing[3], paddingLeft: Spacing[1] },
  bulletDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.primary, marginTop: 8 },
  bulletText: { flex: 1, fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textSecondary, lineHeight: 23 },

  feedbackCard: { backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[4], marginTop: Spacing[4], alignItems: 'center' },
  feedbackLabel: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  feedbackThanks: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, textAlign: 'center' },
  feedbackBtns: { flexDirection: 'row', gap: Spacing[3], marginTop: Spacing[3] },
  feedbackBtn: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2], backgroundColor: Colors.primaryLight, borderRadius: BorderRadius.full, paddingVertical: Spacing[2], paddingHorizontal: Spacing[5] },
  feedbackBtnText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.primary },

  contactHeading: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary, marginTop: Spacing[6], marginBottom: Spacing[3] },
  contactRow: { flexDirection: 'row', gap: Spacing[3] },
  contactCard: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing[2], backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], paddingVertical: Spacing[4] },
  contactText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
});
