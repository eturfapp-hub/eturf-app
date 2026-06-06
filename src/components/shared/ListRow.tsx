import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Colors } from '../../theme/colors';
import { Typography } from '../../theme/typography';
import { BorderRadius, Spacing } from '../../theme/spacing';
import { Icon, IconName } from '../ui/Icon';

interface ListRowProps {
  icon:     IconName;
  label:    string;
  onPress?: () => void;
  danger?:  boolean;
  iconColor?: string;
  iconBg?:    string;
  trailing?: React.ReactNode;
}

/** A settings/menu row — icon chip + label + chevron. No divider lines. */
export function ListRow({ icon, label, onPress, danger, iconColor, iconBg, trailing }: ListRowProps) {
  const color = danger ? Colors.error : Colors.textPrimary;
  return (
    <TouchableOpacity activeOpacity={0.7} onPress={onPress} style={styles.row}>
      <View style={[styles.iconChip, { backgroundColor: iconBg ?? (danger ? Colors.errorLight : Colors.primaryLight) }]}>
        <Icon name={icon} size={19} color={iconColor ?? (danger ? Colors.error : Colors.primary)} />
      </View>
      <Text style={[styles.label, { color }]}>{label}</Text>
      {trailing ?? <Icon name="chevron-forward" size={18} color={Colors.textTertiary} />}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: Spacing[2.5], paddingHorizontal: Spacing[4] },
  iconChip: { width: 38, height: 38, borderRadius: BorderRadius.lg, alignItems: 'center', justifyContent: 'center', marginRight: Spacing[3] },
  label: { flex: 1, fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base },
});
