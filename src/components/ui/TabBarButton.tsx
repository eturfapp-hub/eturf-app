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
  const focused = !!(rest as any)['aria-selected'];
  return (
    <PlatformPressable {...rest} style={style}>
      <View style={[styles.pill, focused && styles.pillActive]}>
        {children}
      </View>
    </PlatformPressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 15,
    paddingVertical: 6,
    borderRadius: BorderRadius.lg,
  },
  pillActive: {
    backgroundColor: 'rgba(108, 184, 138, 0.03)',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 6,
  },
});
