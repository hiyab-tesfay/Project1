export const colors = {
  background: '#F4F5EF',
  surface: '#FFFFFF',
  text: '#172019',
  textMuted: '#687069',
  border: '#DDE1D9',
  primary: '#2D6A4F',
  primarySoft: '#E8F2EC',
  success: '#40916C',
  successSoft: '#EAF6EF',
  danger: '#B42318',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 18,
} as const;

export const typography = {
  display: { fontSize: 34, fontWeight: '700' as const, lineHeight: 40 },
  heading: { fontSize: 22, fontWeight: '700' as const, lineHeight: 28 },
  body: { fontSize: 17, fontWeight: '400' as const, lineHeight: 25 },
  label: { fontSize: 16, fontWeight: '600' as const, lineHeight: 21 },
  caption: { fontSize: 14, fontWeight: '400' as const, lineHeight: 20 },
  eyebrow: { fontSize: 12, fontWeight: '700' as const, letterSpacing: 1.2, lineHeight: 16 },
} as const;

