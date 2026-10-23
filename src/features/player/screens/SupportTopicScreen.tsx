import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { SectionLabel } from '../../../components/ui/SectionLabel';
import { getTopic, getArticlesByTopic } from '../../../constants/supportContent';
import type { PlayerProfileScreenProps } from '../../../types/navigation';

export default function SupportTopicScreen({ route, navigation }: PlayerProfileScreenProps<'SupportTopic'>) {
  const insets = useSafeAreaInsets();
  const topic = getTopic(route.params.topicId);
  const articles = getArticlesByTopic(route.params.topicId);

  if (!topic) {
    return (
      <View style={styles.screen}>
        <View style={{ paddingTop: insets.top }}>
          <ScreenHeader title="Support" onBack={() => navigation.goBack()} />
        </View>
        <Text style={styles.empty}>This topic is no longer available.</Text>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title={topic.title} onBack={() => navigation.goBack()} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: Spacing[5], paddingBottom: Spacing[10] }}>
        {/* Topic intro */}
        <View style={styles.introCard}>
          <View style={styles.introIcon}><Icon name={topic.icon} size={26} color={Colors.primary} /></View>
          <Text style={styles.introText}>{topic.description}</Text>
        </View>

        {/* Articles */}
        <SectionLabel style={styles.section}>Common Questions</SectionLabel>
        <View style={styles.group}>
          {articles.map((a, i) => (
            <TouchableOpacity
              key={a.id || `topic-article-${i}`}
              style={[styles.row, i < articles.length - 1 && styles.rowGap]}
              onPress={() => navigation.navigate('SupportArticle', { articleId: a.id })}
            >
              <Text style={styles.rowText}>{a.question}</Text>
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
  empty: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.base, color: Colors.textSecondary, textAlign: 'center', marginTop: Spacing[10] },

  introCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3], backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[4] },
  introIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  introText: { flex: 1, fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, lineHeight: 20 },

  section: { marginTop: Spacing[6], marginBottom: Spacing[3] },
  group: { backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[4] },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowGap: { marginBottom: Spacing[4] },
  rowText: { flex: 1, fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.base, color: Colors.textPrimary, marginRight: Spacing[2] },
});
