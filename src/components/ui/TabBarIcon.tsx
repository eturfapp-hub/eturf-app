import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Icon, IconName } from './Icon';

interface TabBarIconProps {
  active:   IconName;
  inactive: IconName;
  focused:  boolean;
  color:    string;
}

/**
 * Animated icon that gently scales when its tab becomes active.
 */
export function TabBarIcon({ active, inactive, focused, color }: TabBarIconProps) {
  const progress = useSharedValue(focused ? 1 : 0);

  useEffect(() => {
    progress.value = withTiming(focused ? 1 : 0, { duration: 200 });
  }, [focused, progress]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 0.95 + progress.value * 0.08 }],
  }));

  return (
    <Animated.View style={[styles.wrapper, animatedStyle]}>
      <Icon name={focused ? active : inactive} size={22} color={color} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: 28,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
