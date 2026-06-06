/**
 * Typography — "The Pitch Gallery"
 * Display / headlines:  Space Grotesk (techno-sport voice)
 * Body / utility:       Manrope (functional, humanist voice)
 *
 * Font families are the keys registered via expo-font in App.tsx.
 */

export const Fonts = {
  // Space Grotesk — display & headlines
  displayLight:    'SpaceGrotesk_300Light',
  displayRegular:  'SpaceGrotesk_400Regular',
  displayMedium:   'SpaceGrotesk_500Medium',
  displaySemiBold: 'SpaceGrotesk_600SemiBold',
  displayBold:     'SpaceGrotesk_700Bold',

  // Manrope — body & UI
  bodyRegular:     'Manrope_400Regular',
  bodyMedium:      'Manrope_500Medium',
  bodySemiBold:    'Manrope_600SemiBold',
  bodyBold:        'Manrope_700Bold',
  bodyExtraBold:   'Manrope_800ExtraBold',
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
  '4xl': 34,
  '5xl': 42,
} as const;

const lineHeight = {
  tight:   1.15,
  normal:  1.4,
  relaxed: 1.6,
} as const;

export const Typography = {
  Fonts,
  fontWeight,
  fontSize,
  lineHeight,

  // Pre-built text styles used throughout the app.
  // Display/headlines → Space Grotesk. Everything else → Manrope.
  styles: {
    displayLarge:  { fontFamily: Fonts.displayBold,  fontSize: fontSize['5xl'], lineHeight: fontSize['5xl'] * lineHeight.tight, letterSpacing: -1.2 },
    displayMedium: { fontFamily: Fonts.displayBold,  fontSize: fontSize['4xl'], lineHeight: fontSize['4xl'] * lineHeight.tight, letterSpacing: -1   },
    h1:            { fontFamily: Fonts.displayBold,  fontSize: fontSize['3xl'], lineHeight: fontSize['3xl'] * lineHeight.tight, letterSpacing: -0.6 },
    h2:            { fontFamily: Fonts.displayBold,  fontSize: fontSize['2xl'], lineHeight: fontSize['2xl'] * lineHeight.tight, letterSpacing: -0.4 },
    h3:            { fontFamily: Fonts.bodyBold,     fontSize: fontSize.lg,     lineHeight: fontSize.lg    * lineHeight.normal },
    h4:            { fontFamily: Fonts.bodyBold,     fontSize: fontSize.md,     lineHeight: fontSize.md    * lineHeight.normal },
    bodyLarge:     { fontFamily: Fonts.bodyRegular,  fontSize: fontSize.md,     lineHeight: fontSize.md    * lineHeight.relaxed },
    body:          { fontFamily: Fonts.bodyRegular,  fontSize: fontSize.base,   lineHeight: fontSize.base  * lineHeight.relaxed },
    bodySmall:     { fontFamily: Fonts.bodyRegular,  fontSize: fontSize.sm,     lineHeight: fontSize.sm    * lineHeight.relaxed },
    label:         { fontFamily: Fonts.bodySemiBold, fontSize: fontSize.sm,     lineHeight: fontSize.sm    * lineHeight.normal },
    labelLarge:    { fontFamily: Fonts.bodySemiBold, fontSize: fontSize.base,   lineHeight: fontSize.base  * lineHeight.normal },
    caption:       { fontFamily: Fonts.bodyRegular,  fontSize: fontSize.xs,     lineHeight: fontSize.xs    * lineHeight.relaxed },
    button:        { fontFamily: Fonts.bodyBold,     fontSize: fontSize.md,     lineHeight: fontSize.md    * lineHeight.normal },
    buttonSmall:   { fontFamily: Fonts.bodySemiBold, fontSize: fontSize.sm,     lineHeight: fontSize.sm    * lineHeight.normal },
    link:          { fontFamily: Fonts.bodySemiBold, fontSize: fontSize.base,   lineHeight: fontSize.base  * lineHeight.normal },
    // Uppercase metadata tag — the "premium gallery" look (Manrope, tracked out)
    overline:      { fontFamily: Fonts.bodyBold,     fontSize: fontSize.xs,     lineHeight: fontSize.xs * lineHeight.normal, letterSpacing: 1.4 },
    // Heroic price numbers — Space Grotesk
    price:         { fontFamily: Fonts.displayBold,  fontSize: fontSize['3xl'], lineHeight: fontSize['3xl'] * lineHeight.tight, letterSpacing: -0.5 },
  },
} as const;
