import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Colors } from '../../theme/colors';
import { Typography } from '../../theme/typography';
import { Spacing } from '../../theme/spacing';
import { Icon, IconName } from './Icon';

interface ScreenHeaderProps {
  title?:        string;
  onBack?:       () => void;
  rightIcon?:    IconName;
  /** Spoken name of the trailing icon button. Defaults to the icon's own name, spaced out. */
  rightLabel?:   string;
  onRightPress?: () => void;
  rightElement?: React.ReactNode;
  centerTitle?:  boolean;
  titleColor?:   string;
  transparent?:  boolean;
}

/** Standard top app bar: optional back, title, and a trailing action. */
export function ScreenHeader({
  title, onBack, rightIcon, rightLabel, onRightPress, rightElement,
  centerTitle = true, titleColor = Colors.textPrimary, transparent = false,
}: ScreenHeaderProps) {
  const right = rightElement
    ? rightElement
    : rightIcon && (
        <TouchableOpacity
          onPress={onRightPress}
          hitSlop={hit}
          style={styles.iconBtn}
          accessibilityRole="button"
          accessibilityLabel={rightLabel ?? String(rightIcon).replace(/-outline$/, '').replace(/-/g, ' ')}
        >
          <Icon name={rightIcon} size={24} color={titleColor} />
        </TouchableOpacity>
      );

  return (
    <View style={[styles.bar, !transparent && styles.solid]}>
      {/* Left cluster */}
      <View style={styles.left}>
        {onBack && (
          <TouchableOpacity onPress={onBack} hitSlop={hit} style={styles.iconBtn} accessibilityRole="button" accessibilityLabel="Go back">
            <Icon name="arrow-back" size={24} color={titleColor} />
          </TouchableOpacity>
        )}
        {!centerTitle && title != null && (
          <Text numberOfLines={1} accessibilityRole="header" style={[styles.titleLeft, { color: titleColor }]}>{title}</Text>
        )}
      </View>

      {/* Centered title */}
      {centerTitle && title != null && (
        <Text numberOfLines={1} accessibilityRole="header" style={[styles.titleCenter, { color: titleColor }]}>{title}</Text>
      )}

      {/* Right cluster */}
      <View style={styles.right}>{right}</View>
    </View>
  );
}

const hit = { top: 8, bottom: 8, left: 8, right: 8 };

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    paddingHorizontal: Spacing[4],
  },
  solid: { backgroundColor: Colors.card },
  left:  { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start' },
  right: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end' },
  iconBtn: { padding: 2 },
  titleCenter: { flexShrink: 1, fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.lg, letterSpacing: -0.3, textAlign: 'center' },
  titleLeft:   { flexShrink: 1, fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.lg, letterSpacing: -0.3, marginLeft: Spacing[1] },
});
