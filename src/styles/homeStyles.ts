import { StyleSheet } from 'react-native';

export const homeStyles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#F4F7F8',
  },

  container: {
    flex: 1,
    backgroundColor: '#F4F7F8',
  },

  scroll: {
    flex: 1,
  },

  content: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 50,
    paddingTop: 40,
    paddingBottom: 70,
  },

  header: {
    marginTop: 28,
    marginBottom: 10,
  },

  title: {
    fontSize: 42,
    fontWeight: '700',
    color: '#263238',
    marginBottom: 6,
  },

  subtitle: {
    fontSize: 24,
    color: '#18B7AA',
    lineHeight: 34,
  },

  flowerWrap: {
    alignItems: 'center',
    marginTop: 2,
    marginBottom: 6,
  },

  flowerImage: {
    width: 500,
    height: 500,
  },

  primaryButton: {
    backgroundColor: '#18B7AA',
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    height: 68,
    width: '76%',
    maxWidth: 680,
    alignSelf: 'center',
    marginBottom: 12,
    shadowColor: '#18B7AA',
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.22,
    shadowRadius: 18,
    elevation: 5,
  },

  primaryButtonText: {
    color: '#FAFBFB',
    fontSize: 32,
    fontWeight: '700',
  },

  menuList: {
    gap: 14,
    alignItems: 'center',
  },

  menuCard: {
    backgroundColor: '#FAFBFB',
    borderRadius: 18,
    paddingHorizontal: 20,
    paddingVertical: 10,
    width: '94%',
    shadowColor: '#78909C',
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.1,
    shadowRadius: 18,
    elevation: 3,
  },

  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 78,
  },

  iconCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 1,
    borderColor: '#E3E8EA',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
    backgroundColor: '#FAFBFB',
  },

  menuTextWrap: {
    flex: 1,
  },

  menuTitle: {
    fontSize: 27,
    fontWeight: '700',
    color: '#263238',
    marginBottom: 4,
  },

  menuDesc: {
    fontSize: 18,
    color: '#78909C',
  },

  tabbar: {
    height: 88,
    backgroundColor: '#FAFBFB',
    borderRadius: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 6,
    paddingHorizontal: 42,
    shadowColor: '#78909C',
    shadowOffset: {
      width: 0,
      height: -2,
    },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 6,
  },

  tabEntry: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
    minWidth: 72,
  },

  createTabButton: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#18B7AA',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    shadowColor: '#18B7AA',
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.32,
    shadowRadius: 18,
    elevation: 8,
  },

  tabItem: {
    fontSize: 12,
    color: '#78909C',
    fontWeight: '500',
  },

  tabActive: {
    color: '#18B7AA',
    fontWeight: '600',
  },
});