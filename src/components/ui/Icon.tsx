import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';

export type IconName = keyof typeof Ionicons.glyphMap;

interface IconProps {
  name:   IconName;
  size?:  number;
  color?: string;
  style?: any;
}

/**
 * Thin wrapper over Ionicons so the rest of the app imports icons from one place.
 * Swap the underlying set here if the icon language ever changes.
 */
export function Icon({ name, size = 22, color = Colors.textPrimary, style }: IconProps) {
  return <Ionicons name={name} size={size} color={color} style={style} />;
}
