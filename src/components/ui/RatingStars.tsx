import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Icon } from './Icon';

interface RatingStarsProps {
  value:    number;          // 0–5, supports halves
  size?:    number;
  color?:   string;
  gap?:     number;
}

/** Read-only 5-star rating display. */
export function RatingStars({ value, size = 16, color = '#F5A623', gap = 2 }: RatingStarsProps) {
  return (
    <View
      style={styles.row}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Rated ${Math.round(value * 10) / 10} out of 5`}
    >
      {[0, 1, 2, 3, 4].map((i) => {
        const filled = value >= i + 1;
        const half = !filled && value >= i + 0.5;
        return (
          <Icon
            key={i}
            name={filled ? 'star' : half ? 'star-half' : 'star-outline'}
            size={size}
            color={color}
            style={{ marginRight: i < 4 ? gap : 0 }}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
});
