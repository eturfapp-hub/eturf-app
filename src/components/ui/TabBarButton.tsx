import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { PlatformPressable } from '@react-navigation/elements';
import type { BottomTabBarButtonProps } from '@react-navigation/bottom-tabs';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Colors } from '../../theme/colors';
import { BorderRadius, Spacing } from '../../theme/spacing';

/**
 * Wraps the icon+label pair in an animated rounded pill highlight when active,
 * giving a unified background to both the icon and the text label.
 */
export function TabBarButton({ children, style, accessibilityState, ...rest }: BottomTabBarButtonProps) {
  const focused = Boolean(accessibilityState?.selected);
  const progress = useSharedValue(focused ? 1 : 0);

  useEffect(() => {
    progress.value = withTiming(focused ? 1 : 0, { duration: 180 });
  }, [focused, progress]);

  const capsuleStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scale: 0.92 + progress.value * 0.08 }],
  }));

  return (
    <PlatformPressable {...rest} accessibilityState={accessibilityState} style={[style, styles.button]}>
      <Animated.View style={[styles.capsuleBg, capsuleStyle]} pointerEvents="none" />
      {children}
    </PlatformPressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    paddingVertical: 2,
  },
  capsuleBg: {
    position: 'absolute',
    top: 2,
    bottom: 2,
    left: Spacing[1],
    right: Spacing[1],
    borderRadius: BorderRadius.xl,
    backgroundColor: Colors.primaryLight,
  },
});
