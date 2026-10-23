import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Linking, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { SectionLabel } from '../../../components/ui/SectionLabel';
import { SUPPORT_TOPICS, FEATURED_ARTICLES, SUPPORT_PHONE, SUPPORT_WHATSAPP, SUPPORT_HOURS } from '../../../constants/supportContent';
import type { PlayerProfileStackParamList } from '../../../types/navigation';

export default function SupportScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<PlayerProfileStackParamList>>();

  const openChat = () =>
    Linking.openURL(SUPPORT_WHATSAPP).catch(() =>
      Alert.alert('Live Chat unavailable', `Please call us at ${SUPPORT_PHONE} instead.`),
    );
  const callSupport = () =>
    Linking.openURL(`tel:${SUPPORT_PHONE}`).catch(() =>
      Alert.alert('Call Support', `Reach us at ${SUPPORT_PHONE} (${SUPPORT_HOURS}).`),
    );

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title="Support & Help" onBack={() => navigation.goBack()} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: Spacing[5], paddingBottom: Spacing[10] }}>
        {/* Contact actions */}
        <View style={styles.contactRow}>
          <TouchableOpacity style={styles.contactCard} onPress={openChat}>
            <View style={styles.contactIcon}><Icon name="chatbubble-ellipses" size={22} color={Colors.primary} /></View>
            <Text style={styles.contactTitle}>Live Chat</Text>
            <Text style={styles.contactSub}>Avg. reply 2 min</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.contactCard} onPress={callSupport}>
            <View style={styles.contactIcon}><Icon name="call" size={22} color={Colors.primary} /></View>
            <Text style={styles.contactTitle}>Call Support</Text>
            <Text style={styles.contactSub}>9am – 11pm</Text>
          </TouchableOpacity>
        </View>

        {/* Topics */}
        <SectionLabel style={styles.section}>Browse Topics</SectionLabel>
        <View style={styles.group}>
          {SUPPORT_TOPICS.map((t, i) => (
            <TouchableOpacity
              key={t.id || `topic-${i}`}
              style={[styles.topic, i < SUPPORT_TOPICS.length - 1 && styles.topicGap]}
              onPress={() => navigation.navigate('SupportTopic', { topicId: t.id })}
            >
              <View style={styles.topicIcon}><Icon name={t.icon} size={19} color={Colors.primary} /></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.topicTitle}>{t.title}</Text>
                <Text style={styles.topicSub}>{t.subtitle}</Text>
              </View>
              <Icon name="chevron-forward" size={18} color={Colors.textTertiary} />
            </TouchableOpacity>
          ))}
        </View>

        {/* FAQ */}
        <SectionLabel style={styles.section}>Frequently Asked</SectionLabel>
        <View style={styles.group}>
          {FEATURED_ARTICLES.map((a, i) => (
            <TouchableOpacity
              key={a.id || `article-${i}`}
              style={[styles.faq, i < FEATURED_ARTICLES.length - 1 && styles.faqGap]}
              onPress={() => navigation.navigate('SupportArticle', { articleId: a.id })}
            >
              <Text style={styles.faqText}>{a.question}</Text>
              <Icon name="chevron-forward" size={16} color={Colors.textTertiary} />
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  contactRow: { flexDirection: 'row', gap: Spacing[3] },
  contactCard: { flex: 1, backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[4], alignItems: 'center' },
  contactIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing[2] },
  contactTitle: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  contactSub: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs, color: Colors.textTertiary, marginTop: 1 },

  section: { marginTop: Spacing[6], marginBottom: Spacing[3] },
  group: { backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[4] },
  topic: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3] },
  topicGap: { marginBottom: Spacing[4] },
  topicIcon: { width: 38, height: 38, borderRadius: BorderRadius.lg, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  topicTitle: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  topicSub: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, marginTop: 1 },

  faq: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  faqGap: { marginBottom: Spacing[4] },
  faqText: { flex: 1, fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.base, color: Colors.textPrimary, marginRight: Spacing[2] },
});
