import {
  fs,
  ms,
  s,
  vs,
} from './responsive';

export const mobileColors = {
  primary: '#18B7AA',
  text: '#263238',
  muted: '#78909C',
  softMuted: '#9AAEB6',
  background: '#FAFBFB',
  panel: '#FFFFFF',
  border: '#E3E8EA',
} as const;

export const mobileSpacing = {
  xxs: ms(4),
  xs: ms(8),
  sm: ms(12),
  md: ms(16),
  lg: ms(20),
  xl: ms(24),
  xxl: ms(32),
} as const;

export const mobileRadius = {
  sm: ms(12),
  md: ms(16),
  lg: ms(20),
  xl: ms(24),
  pill: ms(999),
} as const;

export const mobileTypography = {
  display: {
    fontSize: fs(30),
    lineHeight: fs(37),
    fontWeight: '800' as const,
  },
  pageTitle: {
    fontSize: fs(28),
    lineHeight: fs(35),
    fontWeight: '800' as const,
  },
  sectionTitle: {
    fontSize: fs(22),
    lineHeight: fs(28),
    fontWeight: '700' as const,
  },
  cardTitle: {
    fontSize: fs(18),
    lineHeight: fs(24),
    fontWeight: '700' as const,
  },
  body: {
    fontSize: fs(15),
    lineHeight: fs(22),
    fontWeight: '400' as const,
  },
  bodyStrong: {
    fontSize: fs(15),
    lineHeight: fs(22),
    fontWeight: '600' as const,
  },
  caption: {
    fontSize: fs(12),
    lineHeight: fs(17),
    fontWeight: '400' as const,
  },
} as const;

export const mobileLayout = {
  screenHorizontal: s(22),
  screenTop: vs(12),
  screenBottom: vs(20),

  topBarHeight: vs(44),

  buttonHeight: vs(50),
  compactButtonHeight: vs(44),

  cardMinHeight: vs(64),

  tabBarHeight: vs(74),

  iconButton: s(42),

  heroImage: s(220),
  largeAvatar: s(88),
  voiceCircle: s(180),

  contentMaxWidth: s(430),
} as const;
