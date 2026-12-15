import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, StyleProp, ViewStyle } from 'react-native';
import { Colors } from '../../theme/colors';
import { Typography } from '../../theme/typography';
import { BorderRadius, Spacing } from '../../theme/spacing';

export interface LoadMoreButtonProps {
  onLoadMore: () => void;
  isLoading?: boolean;
  hasMore: boolean;
  style?: StyleProp<ViewStyle>;
}

export function LoadMoreButton({
  onLoadMore,
  isLoading = false,
  hasMore,
  style,
}: LoadMoreButtonProps) {
  if (!hasMore) return null;

  return (
    <View style={[styles.container, style]}>
      <TouchableOpacity
        style={[styles.button, isLoading && styles.buttonDisabled]}
        onPress={onLoadMore}
        disabled={isLoading}
        activeOpacity={0.75}
        accessibilityRole="button"
        accessibilityLabel="Load more"
        accessibilityState={{ disabled: isLoading, busy: isLoading }}
      >
        {isLoading ? (
          <ActivityIndicator size="small" color={Colors.primary} />
        ) : (
          <Text style={styles.buttonText}>Load More</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing[3],
  },
  button: {
    paddingHorizontal: Spacing[6],
    paddingVertical: Spacing[2] + 2,
    borderRadius: BorderRadius.xl,
    backgroundColor: Colors.card,
    borderWidth: 1.5,
    borderColor: Colors.border,
    minWidth: 130,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: Typography.fontSize.sm,
    color: Colors.primary,
    textAlign: 'center',
  },
});
