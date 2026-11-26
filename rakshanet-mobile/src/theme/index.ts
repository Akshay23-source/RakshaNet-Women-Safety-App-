export const Colors = {
  // Brand Primary & Urgency
  primary: '#E11D48',         // Crimson / Rose SOS Accent
  primaryDark: '#BE123C',
  primaryLight: '#FDA4AF',
  primaryMuted: 'rgba(225, 29, 72, 0.15)',

  // Deep Trust Backgrounds & Navies
  backgroundDark: '#0A0F1D',  // Deep Indigo Night
  surfaceDark: '#131B2E',     // Elevated Dark Surface
  surfaceCard: '#1E293B',     // Slate Card Surface
  surfaceBorder: '#334155',

  // Status & Emergency Colors
  emergencyRed: '#EF4444',
  emergencyRedGlow: 'rgba(239, 68, 68, 0.4)',
  safeGreen: '#10B981',
  safeGreenMuted: 'rgba(16, 185, 129, 0.15)',
  warningAmber: '#F59E0B',
  warningAmberMuted: 'rgba(245, 158, 11, 0.15)',
  infoBlue: '#3B82F6',
  infoBlueMuted: 'rgba(59, 130, 246, 0.15)',

  // Text Colors
  textLight: '#F8FAFC',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  textDark: '#0F172A',

  // Accent Tones
  purpleAccent: '#8B5CF6',
  tealAccent: '#14B8A6',
};

export const Typography = {
  h1: { fontSize: 28, fontWeight: '700' as const, letterSpacing: -0.5 },
  h2: { fontSize: 22, fontWeight: '700' as const, letterSpacing: -0.3 },
  h3: { fontSize: 18, fontWeight: '600' as const },
  bodyLarge: { fontSize: 16, fontWeight: '500' as const },
  bodyMedium: { fontSize: 14, fontWeight: '400' as const },
  caption: { fontSize: 12, fontWeight: '400' as const },
  badge: { fontSize: 11, fontWeight: '700' as const, textTransform: 'uppercase' as const },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const Radius = {
  sm: 8,
  md: 14,
  lg: 20,
  xl: 28,
  full: 9999,
};

