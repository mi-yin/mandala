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
    paddingHorizontal: 22,
    paddingTop: 4,
    paddingBottom: 104,
  },

  header: {
    marginTop: 8,
    marginBottom: 0,
  },

  title: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700',
    color: '#263238',
    marginBottom: 2,
  },

  subtitle: {
    fontSize: 16,
    lineHeight: 23,
    color: '#18B7AA',
    maxWidth: 286,
  },

  flowerWrap: {
    width: '58%',
    maxWidth: 225,
    aspectRatio: 1,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    marginBottom: 4,
  },

  flowerImage: {
    width: '100%',
    height: '100%',
  },

  primaryButton: {
    backgroundColor: '#18B7AA',
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    height: 48,
    width: '72%',
    maxWidth: 290,
    alignSelf: 'center',
    marginTop: 2,
    marginBottom: 10,
    shadowColor: '#18B7AA',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 9,
    elevation: 3,
  },

  primaryButtonText: {
    color: '#FAFBFB',
    fontSize: 19,
    lineHeight: 24,
    fontWeight: '700',
  },

  menuList: {
    gap: 8,
    alignItems: 'center',
  },

  menuCard: {
    backgroundColor: '#FAFBFB',
    borderRadius: 15,
    paddingHorizontal: 13,
    paddingVertical: 4,
    width: '100%',
    shadowColor: '#78909C',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 1,
  },

  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 54,
  },

  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E3E8EA',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    backgroundColor: '#FAFBFB',
  },

  menuTextWrap: {
    flex: 1,
  },

  menuTitle: {
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '700',
    color: '#263238',
    marginBottom: 1,
  },

  menuDesc: {
    fontSize: 12,
    lineHeight: 16,
    color: '#78909C',
  },

  tabbar: {
    height: 74,
    backgroundColor: '#FAFBFB',
    borderRadius: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 7,
    paddingHorizontal: 10,
    shadowColor: '#78909C',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.10,
    shadowRadius: 7,
    elevation: 6,
  },

  tabEntry: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
    minWidth: 52,
  },

  createTabButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#18B7AA',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    shadowColor: '#18B7AA',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.24,
    shadowRadius: 9,
    elevation: 5,
  },

  tabItem: {
    fontSize: 11,
    color: '#78909C',
    fontWeight: '500',
  },

  tabActive: {
    color: '#18B7AA',
    fontWeight: '600',
  },
});
