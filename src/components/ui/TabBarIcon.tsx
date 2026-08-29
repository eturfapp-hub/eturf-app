import React from 'react';
import { Icon, IconName } from './Icon';

interface TabBarIconProps {
  active:   IconName;
  inactive: IconName;
  focused:  boolean;
  color:    string;
}

export function TabBarIcon({ active, inactive, focused, color }: TabBarIconProps) {
  return <Icon name={focused ? active : inactive} size={22} color={color} />;
}
import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Colors } from '../../theme/colors';
import { Icon, IconName } from './Icon';

interface TabBarIconProps {
  active:   IconName;
  inactive: IconName;
  focused:  boolean;
  color:    string;
}

/**
 * Animated pill background that fades/scales in behind the icon when its tab
 * becomes active, so the current tab reads clearly at a glance.
 */
export function TabBarIcon({ active, inactive, focused, color }: TabBarIconProps) {
  const progress = useSharedValue(focused ? 1 : 0);

  useEffect(() => {
    progress.value = withTiming(focused ? 1 : 0, { duration: 200 });
  }, [focused, progress]);

  const pillStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scale: 0.6 + progress.value * 0.4 }],
  }));

  return (
    <Animated.View style={styles.wrapper}>
      <Animated.View style={[styles.pill, pillStyle]} />
      <Icon name={focused ? active : inactive} size={22} color={color} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: 44,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: {
    position: 'absolute',
    width: 44,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primaryLight,
  },
});
