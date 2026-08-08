import React, { useEffect } from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Colors } from '../../theme/colors';
import { Typography } from '../../theme/typography';
import { Icon, IconName } from './Icon';

interface TabBarIconProps {
  active:   IconName;
  inactive: IconName;
  focused:  boolean;
  color:    string;
  label:    string;
}

/**
 * Animated background that fades in behind the icon + label together when
 * its tab becomes active, so the current tab reads clearly at a glance.
 */
export function TabBarIcon({ active, inactive, focused, color, label }: TabBarIconProps) {
  const progress = useSharedValue(focused ? 1 : 0);

  useEffect(() => {
    progress.value = withTiming(focused ? 1 : 0, { duration: 200 });
  }, [focused, progress]);

  const bgStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
  }));

  return (
    <Animated.View style={styles.wrapper}>
      <Animated.View style={[styles.bg, bgStyle]} />
      <Icon name={focused ? active : inactive} size={20} color={color} />
      <Text style={[styles.label, { color }]}>{label}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 6,
    gap: 2,
  },
  bg: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.primaryLight,
  },
  label: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: Typography.fontSize.xs,
  },
});
