import { Platform } from 'react-native';

const fontFamily = {
  regular:    Platform.OS === 'ios' ? 'System' : 'Roboto',
  medium:     Platform.OS === 'ios' ? 'System' : 'Roboto',
  semiBold:   Platform.OS === 'ios' ? 'System' : 'Roboto',
  bold:       Platform.OS === 'ios' ? 'System' : 'Roboto',
} as const;

const fontWeight = {
  regular:  '400' as const,
  medium:   '500' as const,
  semiBold: '600' as const,
  bold:     '700' as const,
  extraBold:'800' as const,
} as const;

const fontSize = {
  xs:   11,
  sm:   13,
  base: 15,
  md:   16,
  lg:   18,
  xl:   20,
  '2xl': 24,
  '3xl': 28,
  '4xl': 32,
  '5xl': 40,
} as const;

const lineHeight = {
  tight:   1.2,
  normal:  1.4,
  relaxed: 1.6,
} as const;

export const Typography = {
  fontFamily,
  fontWeight,
  fontSize,
  lineHeight,

  // Pre-built text styles used throughout the app
  styles: {
    displayLarge: { fontSize: fontSize['4xl'], fontWeight: fontWeight.bold,    lineHeight: fontSize['4xl'] * lineHeight.tight   },
    displayMedium:{ fontSize: fontSize['3xl'], fontWeight: fontWeight.bold,    lineHeight: fontSize['3xl'] * lineHeight.tight   },
    h1:           { fontSize: fontSize['2xl'], fontWeight: fontWeight.bold,    lineHeight: fontSize['2xl'] * lineHeight.tight   },
    h2:           { fontSize: fontSize.xl,    fontWeight: fontWeight.bold,    lineHeight: fontSize.xl    * lineHeight.normal   },
    h3:           { fontSize: fontSize.lg,    fontWeight: fontWeight.semiBold, lineHeight: fontSize.lg    * lineHeight.normal   },
    h4:           { fontSize: fontSize.md,    fontWeight: fontWeight.semiBold, lineHeight: fontSize.md    * lineHeight.normal   },
    bodyLarge:    { fontSize: fontSize.md,    fontWeight: fontWeight.regular,  lineHeight: fontSize.md    * lineHeight.relaxed  },
    body:         { fontSize: fontSize.base,  fontWeight: fontWeight.regular,  lineHeight: fontSize.base  * lineHeight.relaxed  },
    bodySmall:    { fontSize: fontSize.sm,    fontWeight: fontWeight.regular,  lineHeight: fontSize.sm    * lineHeight.relaxed  },
    label:        { fontSize: fontSize.sm,    fontWeight: fontWeight.semiBold, lineHeight: fontSize.sm    * lineHeight.normal   },
    caption:      { fontSize: fontSize.xs,    fontWeight: fontWeight.regular,  lineHeight: fontSize.xs    * lineHeight.relaxed  },
    button:       { fontSize: fontSize.base,  fontWeight: fontWeight.bold,    lineHeight: fontSize.base  * lineHeight.normal   },
    buttonSmall:  { fontSize: fontSize.sm,    fontWeight: fontWeight.semiBold, lineHeight: fontSize.sm    * lineHeight.normal   },
    link:         { fontSize: fontSize.base,  fontWeight: fontWeight.medium,   lineHeight: fontSize.base  * lineHeight.normal   },
    overline:     { fontSize: fontSize.xs,    fontWeight: fontWeight.semiBold, lineHeight: fontSize.xs    * lineHeight.normal,  letterSpacing: 1.2 },
  },
} as const;
