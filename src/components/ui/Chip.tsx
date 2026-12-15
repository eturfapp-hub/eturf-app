import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ViewStyle } from 'react-native';
import { Colors } from '../../theme/colors';
import { Typography } from '../../theme/typography';
import { BorderRadius, Spacing } from '../../theme/spacing';
import { Icon, IconName } from './Icon';

interface ChipProps {
  label:    string;
  active?:  boolean;
  onPress?: () => void;
  icon?:    IconName;
  trailingIcon?: IconName;
  style?:   ViewStyle;
}

/**
 * Chip — pill-shaped filter/category selector (roundness-3 max).
 * Active: primary bg / on-primary text. Inactive: interactive surface.
 */
export function Chip({ label, active = false, onPress, icon, trailingIcon, style }: ChipProps) {
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      style={[styles.chip, active ? styles.active : styles.inactive, style]}
    >
      {icon && (
        <Icon name={icon} size={15} color={active ? Colors.white : Colors.textSecondary} style={styles.lead} />
      )}
      <Text style={[styles.label, active ? styles.labelActive : styles.labelInactive]}>{label}</Text>
      {trailingIcon && (
        <Icon name={trailingIcon} size={15} color={active ? Colors.white : Colors.textSecondary} style={styles.trail} />
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing[4],
    paddingVertical: Spacing[2.5],
    borderRadius: BorderRadius.full,
  },
  active:   { backgroundColor: Colors.primary },
  inactive: { backgroundColor: Colors.interactive },
  lead:     { marginRight: Spacing[1.5] },
  trail:    { marginLeft: Spacing[1] },
  label:        { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm },
  labelActive:  { color: Colors.white },
  labelInactive:{ color: Colors.textSecondary },
});
