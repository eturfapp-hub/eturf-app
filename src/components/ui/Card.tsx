import React from 'react';
import { View, TouchableOpacity, StyleSheet, ViewStyle } from 'react-native';
import { Colors } from '../../theme/colors';
import { BorderRadius, Spacing } from '../../theme/spacing';

interface CardProps {
  children:   React.ReactNode;
  onPress?:   () => void;
  style?:     ViewStyle;
  padded?:    boolean;     // apply default internal padding
  elevated?:  boolean;     // ambient shadow lift
}

/**
 * Card — a "Fine Paper" object layer. White surface that pops against the page.
 * No 1px borders; depth comes from tonal layering + an optional ambient shadow.
 */
export function Card({ children, onPress, style, padded = true, elevated = true }: CardProps) {
  const content = (
    <View style={[styles.card, padded && styles.padded, elevated && styles.ambient, style]}>
      {children}
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity activeOpacity={0.85} onPress={onPress}>
        {content}
      </TouchableOpacity>
    );
  }
  return content;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius['2xl'],
  },
  padded: {
    padding: Spacing[5],
  },
  ambient: {
    // Extra-diffused ambient shadow — never pure black (4–6% opacity)
    shadowColor: Colors.textPrimary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.05,
    shadowRadius: 24,
    elevation: 3,
  },
});
