import React from 'react';
import { View, StyleSheet } from 'react-native';
import { PlatformPressable } from '@react-navigation/elements';
import type { BottomTabBarButtonProps } from '@react-navigation/bottom-tabs';
import { Colors } from '../../theme/colors';
import { BorderRadius } from '../../theme/spacing';

/**
 * Wraps the default icon+label pair (passed in as `children`) in a single
 * rounded highlight when active — react-navigation's own tabBarIcon slot is
 * locked to a tiny fixed-size box that can't fit icon+label together, so
 * the highlight has to live at the button level instead.
 */
export function TabBarButton({ children, style, ...rest }: BottomTabBarButtonProps) {
  return (
    <PlatformPressable {...rest} style={[style, styles.button]}>
      {children}
    </PlatformPressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
