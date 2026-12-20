export const colors = {
  background: '#0E0E0E',
  surface: '#1A1A1A',
  surfaceElevated: '#222222',
  border: '#2A2825',
  borderSubtle: '#1F1E1C',
  frameGold: '#6E5B2E',
  textPrimary: '#F5F1E8',
  textSecondary: '#9A9488',
  textMuted: '#6D685E',
  accentGold: '#C9A84C',
  accentGoldMuted: 'rgba(201, 168, 76, 0.14)',
  overlayDark: 'rgba(14, 14, 14, 0.78)',
  error: '#C75D5D',
} as const;

export type ColorName = keyof typeof colors;