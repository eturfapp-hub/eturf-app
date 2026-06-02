import React from 'react';
import { Text, TextStyle, StyleSheet } from 'react-native';
import { Typography } from '../../theme/typography';
import { Colors } from '../../theme/colors';

type Variant = keyof typeof Typography.styles;
type Color   = keyof typeof Colors;

interface AppTextProps {
  children: React.ReactNode;
  variant?: Variant;
  color?:   Color;
  align?:   'left' | 'center' | 'right';
  style?:   TextStyle;
  numberOfLines?: number;
}

export function AppText({
  children, variant = 'body', color = 'textPrimary',
  align = 'left', style, numberOfLines,
}: AppTextProps) {
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[
        Typography.styles[variant] as TextStyle,
        { color: Colors[color] as string, textAlign: align },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
