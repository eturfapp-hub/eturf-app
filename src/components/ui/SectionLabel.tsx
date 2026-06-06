import React from 'react';
import { Text, StyleSheet, TextStyle } from 'react-native';
import { Colors } from '../../theme/colors';
import { Typography } from '../../theme/typography';

interface SectionLabelProps {
  children: React.ReactNode;
  color?:   string;
  style?:   TextStyle;
}

/** Uppercase "premium gallery" metadata tag (Manrope, tracked out). */
export function SectionLabel({ children, color = Colors.textTertiary, style }: SectionLabelProps) {
  return (
    <Text style={[styles.label, { color }, style]}>
      {typeof children === 'string' ? children.toUpperCase() : children}
    </Text>
  );
}

const styles = StyleSheet.create({
  label: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: Typography.fontSize.xs,
    letterSpacing: 1.4,
  },
});
