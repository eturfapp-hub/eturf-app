import React, { useEffect, useState } from 'react';
import { View, Text, Image, TextInput, ScrollView, TouchableOpacity, StyleSheet, Modal } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon, IconName } from '../../../components/ui/Icon';
import { Button } from '../../../components/ui/Button';
import { Avatar } from '../../../components/ui/Avatar';
import { SectionLabel } from '../../../components/ui/SectionLabel';
import { useAuthStore } from '../../../store/authStore';
import { BrandAssets } from '../../../theme/brand';

const SIZES = ['5v5', '7v7', '11v11'] as const;

function SelectorRow({ label, value, icon }: { label: string; value: string; icon: IconName }) {
  return (
    <TouchableOpacity activeOpacity={0.7} style={styles.selector}>
      <View style={{ flex: 1 }}>
        <SectionLabel>{label}</SectionLabel>
        <Text style={styles.selectorValue}>{value}</Text>
      </View>
      <Icon name={icon} size={20} color={Colors.textSecondary} />
    </TouchableOpacity>
  );
}

type Props = {
  visible: boolean;
  initialQuery: string;
  onClose: () => void;
  onSearch: (query: string) => void;
};

export function ExploreSearchSheet({ visible, initialQuery, onClose, onSearch }: Props) {
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();
  const [type, setType] = useState<string>('All Types');
  const [typeOpen, setTypeOpen] = useState(false);
  const [query, setQuery] = useState(initialQuery);

  const selectType = (t: string) => {
    setType(t);
    setTypeOpen(false);
  };

  useEffect(() => { if (visible) setQuery(initialQuery); }, [visible, initialQuery]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.screen}>
        <ScrollView
          contentContainerStyle={{ paddingTop: insets.top + Spacing[2], paddingHorizontal: Spacing[5], paddingBottom: Spacing[10] }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Brand bar */}
          <View style={styles.brandRow}>
            <View style={styles.brand}>
              <Image source={BrandAssets.mark} style={styles.brandMark} />
              <Text style={styles.brandText}>Eturf</Text>
            </View>
            <View style={styles.brandRight}>
              {!!user?.name && <Avatar name={user.name} size={40} />}
              <TouchableOpacity style={styles.closeBtn} activeOpacity={0.7} onPress={onClose}>
                <Icon name="close" size={22} color={Colors.textPrimary} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Hero */}
          <Text style={styles.title}>Find your pitch.</Text>
          <Text style={styles.subtitle}>Search premium grounds in your area.</Text>

          {/* Search panel */}
          <View style={styles.panel}>
            <View style={styles.searchField}>
              <Icon name="search" size={20} color={Colors.textTertiary} />
              <TextInput
                style={styles.searchInput}
                value={query}
                onChangeText={setQuery}
                placeholder="Search by ground name or location"
                placeholderTextColor={Colors.textTertiary}
                returnKeyType="search"
                autoCorrect={false}
                autoFocus
                onSubmitEditing={() => onSearch(query)}
              />
              {query.length > 0 && (
                <TouchableOpacity onPress={() => setQuery('')} hitSlop={hit}>
                  <Icon name="close-circle" size={18} color={Colors.textTertiary} />
                </TouchableOpacity>
              )}
            </View>
            <SelectorRow label="Location" value="Select Area" icon="location-outline" />
            <SelectorRow label="Date"     value="Today"       icon="calendar-outline" />
            <SelectorRow label="Time"     value="Any time"    icon="time-outline" />

            {/* Pitch type dropdown */}
            <View style={styles.typeBox}>
              <TouchableOpacity activeOpacity={0.7} style={styles.typeField} onPress={() => setTypeOpen((o) => !o)}>
                <View style={{ flex: 1 }}>
                  <SectionLabel>Pitch Type</SectionLabel>
                  <Text style={styles.selectorValue}>{type}</Text>
                </View>
                <Icon name={typeOpen ? 'chevron-up' : 'chevron-down'} size={20} color={Colors.textSecondary} />
              </TouchableOpacity>

              {typeOpen && (
                <View style={styles.dropdown}>
                  {(['All Types', ...SIZES] as string[]).map((t) => {
                    const selected = type === t;
                    return (
                      <TouchableOpacity key={t} style={styles.dropdownRow} activeOpacity={0.7} onPress={() => selectType(t)}>
                        <Text style={[styles.dropdownText, selected && styles.dropdownTextActive]}>{t}</Text>
                        {selected && <Icon name="checkmark" size={18} color={Colors.primary} />}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </View>

            <Button
              label="Search Grounds"
              onPress={() => onSearch(query)}
              size="lg"
              rightIcon={<Icon name="arrow-forward" size={20} color={Colors.white} />}
              style={{ marginTop: Spacing[2] }}
            />
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const hit = { top: 8, bottom: 8, left: 8, right: 8 };

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  brandRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing[6] },
  brand:    { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandMark:{ width: 32, height: 32, borderRadius: BorderRadius.md },
  brandText:{ fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.xl, color: Colors.primary, letterSpacing: -0.5 },
  brandRight: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3] },
  closeBtn: {
    width: 40, height: 40, borderRadius: BorderRadius.lg, backgroundColor: Colors.card,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: Colors.borderLight,
  },

  title:    { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['4xl'], color: Colors.textPrimary, letterSpacing: -1, marginBottom: Spacing[1] },
  subtitle: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.md, color: Colors.textSecondary, marginBottom: Spacing[6] },

  panel: { backgroundColor: Colors.sectionBg, borderRadius: BorderRadius['2xl'], padding: Spacing[4], gap: Spacing[3] },
  searchField: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing[2],
    backgroundColor: Colors.card, borderRadius: BorderRadius.lg, paddingHorizontal: Spacing[4], height: 56,
  },
  searchInput: { flex: 1, fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textPrimary, paddingVertical: 0 },
  selector: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.card, borderRadius: BorderRadius.lg,
    paddingHorizontal: Spacing[4], paddingVertical: Spacing[3], minHeight: 60,
  },
  selectorValue: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.md, color: Colors.textPrimary, marginTop: 2 },

  typeBox: { backgroundColor: Colors.card, borderRadius: BorderRadius.lg, overflow: 'hidden' },
  typeField: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: Spacing[4], paddingVertical: Spacing[3], minHeight: 60,
  },
  dropdown: { borderTopWidth: 1, borderTopColor: Colors.borderLight, paddingVertical: Spacing[1] },
  dropdownRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing[4], paddingVertical: Spacing[3],
  },
  dropdownText: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.base, color: Colors.textSecondary },
  dropdownTextActive: { fontFamily: Typography.Fonts.bodySemiBold, color: Colors.textPrimary },
});
