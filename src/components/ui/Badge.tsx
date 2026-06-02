import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { Colors } from '../../theme/colors';
import { Typography } from '../../theme/typography';
import { BorderRadius, Spacing } from '../../theme/spacing';

type BadgeVariant = 'confirmed' | 'pending' | 'cancelled' | 'completed' | 'available' | 'booked' | 'primary' | 'neutral';

interface BadgeProps {
  label:    string;
  variant?: BadgeVariant;
  style?:   ViewStyle;
}

const variantMap: Record<BadgeVariant, { bg: string; text: string }> = {
  confirmed:  { bg: Colors.statusConfirmedBg,  text: Colors.statusConfirmed  },
  pending:    { bg: Colors.statusPendingBg,    text: Colors.statusPending    },
  cancelled:  { bg: Colors.statusCancelledBg,  text: Colors.statusCancelled  },
  completed:  { bg: Colors.statusCompletedBg,  text: Colors.statusCompleted  },
  available:  { bg: Colors.primaryLight,       text: Colors.primary          },
  booked:     { bg: Colors.backgroundAlt,      text: Colors.textSecondary    },
  primary:    { bg: Colors.primary,            text: Colors.textInverse      },
  neutral:    { bg: Colors.backgroundAlt,      text: Colors.textSecondary    },
};

export function Badge({ label, variant = 'neutral', style }: BadgeProps) {
  const { bg, text } = variantMap[variant];
  return (
    <View style={[styles.badge, { backgroundColor: bg }, style]}>
      <Text style={[styles.label, { color: text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: Spacing[3],
    paddingVertical:   Spacing[1],
    borderRadius:      BorderRadius.full,
    alignSelf:         'flex-start',
  },
  label: {
    fontSize:   Typography.fontSize.xs,
    fontWeight: Typography.fontWeight.semiBold,
  },
});
