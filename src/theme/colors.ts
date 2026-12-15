/**
 * PitchPerfect BD — Color Palette
 * Single source of truth for all colors in the app.
 */
const palette = {
  // Brand greens
  green900: '#0D3B20',
  green800: '#1A6B3A',  // Primary brand green
  green700: '#237A46',   // darkened from #2D9B5A (3.5:1): success text and white-on-green need 4.5:1
  green600: '#3AB068',
  green500: '#48C57A',
  green400: '#72D494',
  green300: '#9DE3B3',
  green200: '#C6EFD4',
  green100: '#E8F5EE',  // Light green background
  green50:  '#F4FBF7',

  // Neutrals
  gray900: '#1A202C',   // Primary text
  gray800: '#2D3748',
  gray700: '#4A5568',   // Secondary text (7.5:1 on white)
  gray600: '#718096',   // Decorative only: 4.0:1 on white, below the 4.5:1 text minimum
  gray550: '#657185',   // Tertiary text, hints and placeholders (4.5:1 or better on every surface)
  gray500: '#A0AEC0',   // Decorative only: 2.3:1 on white
  gray400: '#CBD5E0',
  gray300: '#E2E8F0',   // Borders
  gray200: '#EDF2F7',
  gray100: '#F7FAFC',   // Light backgrounds
  gray50:  '#FAFAFA',
  gray25:  '#F5F6F7',   // Gallery page surface

  // Accent
  orange600: '#B5581A',   // darkened from #DD6B20: text and white-on-fill both need 4.5:1
  orange500: '#ED8936',
  orange100: '#FFF7ED',

  // Status
  red500:    '#C53030',   // darkened from #E53E3E (4.1:1): error text and white-on-red need 4.5:1
  red100:    '#FFF5F5',
  yellow500: '#976F1E',   // darkened from #D69E2E (2.4:1): warning text and icons need 4.5:1
  yellow100: '#FFFFF0',
  blue500:   '#2C74B8',   // darkened from #3182CE (4.0:1)
  blue100:   '#EBF8FF',

  // Base
  white: '#FFFFFF',
  black: '#000000',
  transparent: 'transparent',
} as const;

export const Colors = {
  // ── Primary ──────────────────────────────
  primary:         palette.green800,
  primaryLight:    palette.green100,
  primaryDark:     palette.green900,
  primaryMid:      palette.green700,

  // ── Text ─────────────────────────────────
  textPrimary:     palette.gray900,
  textSecondary:   palette.gray700,
  textTertiary:    palette.gray550,
  textInverse:     palette.white,
  textLink:        palette.green800,
  textDanger:      palette.red500,

  // ── Background ───────────────────────────
  background:      palette.white,
  backgroundAlt:   palette.gray100,
  backgroundDark:  palette.gray900,
  surface:         palette.white,
  surfaceAlt:      palette.green50,

  // ── Gallery surface hierarchy ("Fine Paper" layers) ──
  pageBg:          palette.gray25,    // Base page background
  card:            palette.white,     // Primary cards — pop against pageBg
  sectionBg:       palette.gray100,   // Grouped section blocks
  fieldBg:         palette.gray100,   // Input field fill
  interactive:     palette.gray200,   // Inactive chips / interactive surfaces

  // ── CTA gradient stops (primary → primary_container, 135°) ──
  gradientStart:   palette.green800,
  gradientEnd:     palette.green900,

  // ── Border ───────────────────────────────
  border:          palette.gray300,   // decorative dividers and card edges only
  borderInput:     '#7A93AF',         // form-field outline: 3:1 against the field, as required for UI components
  borderLight:     palette.gray200,
  borderFocus:     palette.green800,

  // ── Status ───────────────────────────────
  success:         palette.green700,
  successLight:    palette.green100,
  warning:         palette.yellow500,
  warningLight:    palette.yellow100,
  error:           palette.red500,
  errorLight:      palette.red100,
  info:            palette.blue500,
  infoLight:       palette.blue100,

  // ── Base ─────────────────────────────────
  white:           palette.white,
  black:           palette.black,
  transparent:     palette.transparent,

  // ── Social login ─────────────────────────
  apple:           palette.black,
  facebook:        '#1877F2',

  // ── Booking status ───────────────────────
  statusConfirmed:       palette.green700,
  statusConfirmedBg:     palette.green100,
  statusPending:         palette.orange600,
  statusPendingBg:       palette.orange100,
  statusCancelled:       palette.red500,
  statusCancelledBg:     palette.red100,
  statusCompleted:       palette.gray700,
  statusCompletedBg:     palette.gray200,

  // ── Slot status ──────────────────────────
  slotAvailable:   palette.green800,
  slotBooked:      palette.gray400,
  slotSelected:    palette.green800,
  slotReserved:    palette.orange500,

  // Palette passthrough for edge cases
  palette,
} as const;

export type ColorKey = keyof typeof Colors;
