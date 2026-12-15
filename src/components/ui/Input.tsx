import React, { useState } from 'react';
import {
  View, TextInput, Text,
  StyleSheet, TextInputProps, ViewStyle,
} from 'react-native';
import { Colors } from '../../theme/colors';
import { Typography } from '../../theme/typography';
import { BorderRadius, Spacing } from '../../theme/spacing';

interface InputProps extends TextInputProps {
  label?:       string;
  error?:       string;
  leftElement?: React.ReactNode;
  rightElement?:React.ReactNode;
  containerStyle?: ViewStyle;
}

export function Input({
  label, error, leftElement, rightElement,
  containerStyle, style, ...rest
}: InputProps) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={[styles.wrapper, containerStyle]}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View style={[
        styles.container,
        focused && styles.focused,
        !!error && styles.errored,
      ]}>
        {leftElement && <View style={styles.leftEl}>{leftElement}</View>}
        <TextInput
          style={[styles.input, style]}
          accessibilityLabel={rest.accessibilityLabel ?? label ?? rest.placeholder}
          accessibilityHint={error ?? rest.accessibilityHint}
          placeholderTextColor={Colors.textTertiary}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          {...rest}
        />
        {rightElement && <View style={styles.rightEl}>{rightElement}</View>}
      </View>
      {error && <Text style={styles.error} accessibilityRole="alert" accessibilityLiveRegion="polite">{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper:    { marginBottom: Spacing[4] },
  label:      { fontSize: Typography.fontSize.sm, fontWeight: Typography.fontWeight.semiBold, color: Colors.textPrimary, marginBottom: Spacing[1] },
  container:  { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.white, borderRadius: BorderRadius.xl, borderWidth: 1.5, borderColor: Colors.borderInput, paddingHorizontal: Spacing[4], minHeight: 52 },
  focused:    { borderColor: Colors.primary },
  errored:    { borderColor: Colors.error },
  input:      { flex: 1, fontSize: Typography.fontSize.base, color: Colors.textPrimary, paddingVertical: Spacing[3] },
  leftEl:     { marginRight: Spacing[2] },
  rightEl:    { marginLeft: Spacing[2] },
  error:      { fontSize: Typography.fontSize.xs, color: Colors.error, marginTop: Spacing[1] },
});
