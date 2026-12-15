import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Colors } from '../../theme/colors';
import { Typography } from '../../theme/typography';
import { BorderRadius, Spacing } from '../../theme/spacing';
import { captureException } from '../../utils/monitoring';

interface State {
  failed: boolean;
}

/**
 * Last line of defence (ET-028): a screen that throws while rendering would otherwise leave a blank white
 * screen. This shows a plain message and a button that re-renders the tree, and records the error through
 * `captureException`. Errors inside event handlers and promises are not caught by React error boundaries;
 * those go through the global handler installed in `utils/monitoring.ts` and the per-screen error states.
 */
export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: unknown, info: { componentStack?: string | null }): void {
    captureException(error, { source: 'error-boundary', componentStack: (info.componentStack ?? '').slice(0, 300) });
  }

  private retry = (): void => this.setState({ failed: false });

  render(): React.ReactNode {
    if (!this.state.failed) return this.props.children;
    return (
      <View style={styles.box} accessibilityRole="alert">
        <Text style={styles.title}>Something went wrong</Text>
        <Text style={styles.text}>The app hit an unexpected problem. Your data is safe. Please try again.</Text>
        <TouchableOpacity style={styles.btn} activeOpacity={0.8} onPress={this.retry} accessibilityRole="button" accessibilityLabel="Try again">
          <Text style={styles.btnText}>Try again</Text>
        </TouchableOpacity>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  box: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing[3], padding: Spacing[6], backgroundColor: Colors.white },
  title: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.lg, color: Colors.textPrimary },
  text: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base, color: Colors.textSecondary, textAlign: 'center' },
  btn: { paddingHorizontal: Spacing[5], paddingVertical: Spacing[2], borderRadius: BorderRadius.md, backgroundColor: Colors.primary },
  btnText: { fontFamily: Typography.Fonts.bodyBold, color: '#fff' },
});
