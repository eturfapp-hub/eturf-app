import React, { useCallback, useRef } from 'react';
import { View, Animated, StyleSheet, StatusBar } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { AuthScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { BrandAssets } from '../../../theme/brand';

type Props = AuthScreenProps<'Welcome'>;

const HOLD_MS = 1400;

export default function WelcomeScreen({ navigation }: Props) {
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.92)).current;

  useFocusEffect(
    useCallback(() => {
      opacity.setValue(0);
      scale.setValue(0.92);

      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 450, useNativeDriver: true }),
        Animated.spring(scale, { toValue: 1, friction: 6, tension: 60, useNativeDriver: true }),
      ]).start();

      const timer = setTimeout(() => {
        navigation.replace('PhoneLogin');
      }, HOLD_MS);

      return () => clearTimeout(timer);
    }, [navigation, opacity, scale])
  );

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />
      <Animated.Image
        source={BrandAssets.markGlyph}
        style={[styles.logo, { opacity, transform: [{ scale }] }]}
        resizeMode="contain"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: { width: 260, height: 260 },
});
