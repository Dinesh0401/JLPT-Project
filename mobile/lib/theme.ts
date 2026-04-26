/**
 * Mobile design tokens. Single source of truth for colours, spacing, radii,
 * typography, and motion. Imported via `import { theme } from '@/lib/theme'`
 * from any screen or component.
 */

export const colors = {
  bg: '#0A0A12',
  surface: '#15151F',
  surfaceAlt: '#1F1F2C',
  border: '#2A2A3A',

  text: '#F0EEE8',
  textMuted: '#8C8CA8',
  textDim: '#5A5A75',

  primary: '#FF4B4B',
  primarySoft: 'rgba(255,75,75,0.18)',
  yellow: '#FFC800',
  green: '#58CC02',
  blue: '#1CB0F6',
  purple: '#CE82FF',
  pink: '#FF86C8',

  success: '#58CC02',
  warning: '#FFC800',
  danger: '#FF4B4B',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 20,
  xl: 28,
  pill: 999,
} as const;

export const fontSize = {
  caption: 11,
  small: 13,
  body: 15,
  subtitle: 17,
  title: 22,
  h2: 28,
  h1: 34,
  jp: 40,
} as const;

export const fontWeight = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
  heavy: '800',
} as const;

export const motion = {
  // Spring presets for Reanimated
  bouncy: { damping: 9, stiffness: 180, mass: 0.6 },
  gentle: { damping: 15, stiffness: 140, mass: 0.8 },
  snappy: { damping: 18, stiffness: 260, mass: 0.5 },
} as const;

export const shadow = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 6,
  },
  glow: {
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.55,
    shadowRadius: 18,
    elevation: 10,
  },
} as const;

export const theme = {
  colors,
  spacing,
  radius,
  fontSize,
  fontWeight,
  motion,
  shadow,
};

export type Theme = typeof theme;
