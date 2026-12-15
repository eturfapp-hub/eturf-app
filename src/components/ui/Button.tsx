import React from 'react';
import {
  TouchableOpacity, Text, ActivityIndicator,
  StyleSheet, ViewStyle, TextStyle, View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '../../theme/colors';
import { Typography } from '../../theme/typography';
import { BorderRadius, Spacing } from '../../theme/spacing';

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
type Size    = 'sm' | 'md' | 'lg';

interface ButtonProps {
  label:       string;
  onPress:     () => void;
  variant?:    Variant;
  size?:       Size;
  loading?:    boolean;
  disabled?:   boolean;
  fullWidth?:  boolean;
  leftIcon?:   React.ReactNode;
  rightIcon?:  React.ReactNode;
  style?:      ViewStyle;
  textStyle?:  TextStyle;
}

export function Button({
  label, onPress, variant = 'primary', size = 'md',
  loading = false, disabled = false, fullWidth = true,
  leftIcon, rightIcon, style, textStyle,
}: ButtonProps) {
  const isDisabled = disabled || loading;

  const content = (
    <>
      {loading ? (
        <ActivityIndicator color={variant === 'primary' || variant === 'danger' ? Colors.textInverse : Colors.primary} />
      ) : (
        <View style={styles.inner}>
          {leftIcon && <View style={styles.iconLeft}>{leftIcon}</View>}
          <Text style={[styles.label, styles[`label_${variant}`], styles[`labelSize_${size}`], textStyle]}>
            {label}
          </Text>
          {rightIcon && <View style={styles.iconRight}>{rightIcon}</View>}
        </View>
      )}
    </>
  );

  // Primary uses the signature 135° gradient (primary → primary_container)
  if (variant === 'primary') {
    return (
      <TouchableOpacity
        onPress={onPress}
        disabled={isDisabled}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: isDisabled, busy: loading }}
        style={[fullWidth && styles.fullWidth, isDisabled && styles.disabled, style]}
      >
        <LinearGradient
          colors={[Colors.gradientStart, Colors.gradientEnd]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.base, styles[`size_${size}`]]}
        >
          {content}
        </LinearGradient>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.75}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={[
        styles.base,
        styles[variant],
        styles[`size_${size}`],
        fullWidth && styles.fullWidth,
        isDisabled && styles.disabled,
        style,
      ]}
    >
      {content}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: BorderRadius.xl,   // roundedness-2 (moderate)
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  fullWidth: { width: '100%' },
  inner:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  iconLeft:  { marginRight: Spacing[2] },
  iconRight: { marginLeft: Spacing[2] },

  // Variants (primary handled separately via gradient)
  secondary: { backgroundColor: Colors.interactive },
  outline:   { backgroundColor: Colors.transparent, borderWidth: 1.5, borderColor: Colors.border },
  ghost:     { backgroundColor: Colors.transparent },
  danger:    { backgroundColor: Colors.error },

  // Sizes
  size_sm: { paddingVertical: Spacing[2],   paddingHorizontal: Spacing[4],  minHeight: 38 },
  size_md: { paddingVertical: Spacing[3],   paddingHorizontal: Spacing[6],  minHeight: 50 },
  size_lg: { paddingVertical: Spacing[4],   paddingHorizontal: Spacing[8],  minHeight: 56 },

  // Labels
  label:         { fontFamily: Typography.Fonts.bodyBold, textAlign: 'center' },
  label_primary: { color: Colors.textInverse },
  label_secondary:{ color: Colors.textPrimary },
  label_outline: { color: Colors.textPrimary },
  label_ghost:   { color: Colors.primary },
  label_danger:  { color: Colors.textInverse },

  labelSize_sm: { fontSize: Typography.fontSize.sm },
  labelSize_md: { fontSize: Typography.fontSize.base },
  labelSize_lg: { fontSize: Typography.fontSize.md },

  disabled: { opacity: 0.5 },
});
