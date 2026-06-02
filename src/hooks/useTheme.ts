import { Colors, Typography, Spacing, BorderRadius, Shadow } from '../theme/colors';
import { Typography as Typo } from '../theme/typography';
import { Spacing as Sp, BorderRadius as BR, Shadow as Sh } from '../theme/spacing';

/**
 * useTheme — single hook to access the entire design system.
 * Usage: const { Colors, Typography, Spacing } = useTheme();
 */
export function useTheme() {
  return {
    Colors,
    Typography: Typo,
    Spacing: Sp,
    BorderRadius: BR,
    Shadow: Sh,
  };
}
