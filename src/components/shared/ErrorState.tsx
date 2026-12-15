import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { Colors } from '../../theme/colors';
import { Typography } from '../../theme/typography';
import { BorderRadius, Spacing } from '../../theme/spacing';
import { Icon } from '../ui/Icon';

interface Props {
  /** What went wrong, in plain words (use errorMessage(err)). */
  message: string;
  /** Re-runs the failed load. When omitted no button is shown. */
  onRetry?: () => void;
  style?: StyleProp<ViewStyle>;
}

/** Shown in place of content that failed to load, so a failure is never mistaken for "nothing here". */
export function ErrorState({ message, onRetry, style }: Props) {
  return (
    <View style={[styles.box, style]} accessibilityRole="alert">
      <Icon name="alert-circle" size={30} color={Colors.error} />
      <Text style={styles.text}>{message}</Text>
      {onRetry ? (
        <TouchableOpacity style={styles.btn} activeOpacity={0.8} onPress={onRetry} accessibilityRole="button">
          <Text style={styles.btnText}>Try again</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', gap: Spacing[3], padding: Spacing[6] },
  text: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: Typography.fontSize.base,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  btn: {
    paddingHorizontal: Spacing[5],
    paddingVertical: Spacing[2],
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.primary,
  },
  btnText: { fontFamily: Typography.Fonts.bodyBold, color: '#fff' },
});
