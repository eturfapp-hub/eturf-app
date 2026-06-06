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
  onRightPress?: () => void;
  rightElement?: React.ReactNode;
  centerTitle?:  boolean;
  titleColor?:   string;
  transparent?:  boolean;
}

/** Standard top app bar: optional back, title, and a trailing action. */
export function ScreenHeader({
  title, onBack, rightIcon, onRightPress, rightElement,
  centerTitle = true, titleColor = Colors.textPrimary, transparent = false,
}: ScreenHeaderProps) {
  return (
    <View style={[styles.bar, !transparent && styles.solid]}>
      <View style={styles.side}>
        {onBack && (
          <TouchableOpacity onPress={onBack} hitSlop={hit} style={styles.iconBtn}>
            <Icon name="arrow-back" size={24} color={titleColor} />
          </TouchableOpacity>
        )}
      </View>

      {title != null && (
        <Text
          numberOfLines={1}
          style={[styles.title, { color: titleColor }, centerTitle ? styles.center : styles.left]}
        >
          {title}
        </Text>
      )}

      <View style={[styles.side, styles.sideRight]}>
        {rightElement
          ? rightElement
          : rightIcon && (
              <TouchableOpacity onPress={onRightPress} hitSlop={hit} style={styles.iconBtn}>
                <Icon name={rightIcon} size={24} color={titleColor} />
              </TouchableOpacity>
            )}
      </View>
    </View>
  );
}

const hit = { top: 8, bottom: 8, left: 8, right: 8 };

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 56,
    paddingHorizontal: Spacing[4],
  },
  solid:  { backgroundColor: Colors.card },
  side:   { width: 40, alignItems: 'flex-start', justifyContent: 'center' },
  sideRight: { alignItems: 'flex-end' },
  iconBtn:{ padding: 2 },
  title:  { flex: 1, fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.lg, letterSpacing: -0.3 },
  center: { textAlign: 'center' },
  left:   { textAlign: 'left', marginLeft: Spacing[1] },
});
