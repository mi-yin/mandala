import { StyleSheet } from 'react-native';
import type { ResponsiveLayout } from './responsive';
import { fs, ms, s, vs } from './responsive';

export function createLoginStyles(layout: ResponsiveLayout) {
  const formMaxWidth = 460;

  // ScreenContainer 已经把内容限制在 contentMaxWidth 内，
  // 留白必须按实际容器宽度计算，否则横屏/平板上双重留白会把表单压扁甚至压成 0 宽。
  const containerWidth = Math.min(
    layout.width,
    layout.contentMaxWidth,
  );
  const sidePadding = Math.max(
    layout.contentPadding,
    Math.round((containerWidth - formMaxWidth) / 2),
  );
  const compactLandscape =
    layout.isLandscape && !layout.isTablet;

  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: '#F4F7F8' },
    bg: { flex: 1 },
    scroll: { flex: 1 },
    content: {
      paddingHorizontal: sidePadding,
      paddingTop: layout.isTablet
        ? vs(64)
        : compactLandscape
          ? vs(24)
          : vs(96),
      paddingBottom: layout.screenBottom,
    },
    welcome: {
      textAlign: 'center',
      color: '#18B7AA',
      fontSize: fs(22),
      lineHeight: fs(28),
      fontWeight: '600',
      marginTop: compactLandscape ? 0 : ms(20),
      marginBottom: ms(6),
    },
    brand: {
      textAlign: 'center',
      color: '#18B7AA',
      fontSize: fs(48),
      lineHeight: fs(58),
      fontWeight: '700',
      letterSpacing: 1,
      marginBottom: ms(8),
    },
    slogan: {
      textAlign: 'center',
      color: '#78909C',
      fontSize: fs(18),
      lineHeight: fs(24),
      marginBottom: compactLandscape
        ? vs(28)
        : layout.isTablet
          ? vs(54)
          : vs(64),
    },
    brandFont: {
      fontFamily: 'NotoSerifSC_700Bold',
    },
    input: {
      height: vs(58),
      borderRadius: ms(29),
      backgroundColor: '#FAFBFB',
      borderWidth: 1,
      borderColor: '#E3E8EA',
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: ms(18),
      marginBottom: ms(12),
    },
    inputText: {
      fontSize: fs(16),
      color: '#78909C',
      marginLeft: ms(10),
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: ms(4),
      marginBottom: ms(16),
      paddingHorizontal: ms(6),
    },
    remember: { flexDirection: 'row', alignItems: 'center', gap: ms(8) },
    checkbox: {
      width: s(26),
      height: s(26),
      borderRadius: ms(7),
      backgroundColor: '#18B7AA',
      alignItems: 'center',
      justifyContent: 'center',
    },
    rememberText: { fontSize: fs(14), color: '#78909C' },
    forgot: { fontSize: fs(14), color: '#78909C' },
    primaryBtn: {
      height: vs(54),
      borderRadius: ms(27),
      backgroundColor: '#18B7AA',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: ms(12),
    },
    primaryText: { fontSize: fs(17), color: '#FAFBFB', fontWeight: '700' },
    ghostBtn: {
      height: vs(54),
      borderRadius: ms(27),
      backgroundColor: '#FAFBFB',
      borderWidth: 1,
      borderColor: '#E3E8EA',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: ms(20),
    },
    ghostText: { fontSize: fs(17), color: '#263238', fontWeight: '600' },
    dividerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: ms(16),
    },
    line: { flex: 1, height: 1, backgroundColor: '#E3E8EA' },
    dividerText: {
      marginHorizontal: ms(12),
      fontSize: fs(13),
      color: '#78909C',
    },
    socialRow: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      marginBottom: ms(18),
      paddingHorizontal: ms(20),
    },
    socialBtn: {
      width: s(60),
      height: s(60),
      borderRadius: s(30),
      borderWidth: 1,
      borderColor: '#E3E8EA',
      backgroundColor: '#FAFBFB',
      alignItems: 'center',
      justifyContent: 'center',
    },
    agreement: {
      textAlign: 'center',
      color: '#78909C',
      fontSize: fs(12),
      lineHeight: fs(18),
    },
    link: { color: '#18B7AA', fontWeight: '600' },
  });
}
