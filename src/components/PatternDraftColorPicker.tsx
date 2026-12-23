import { StyleSheet, TouchableOpacity, View } from 'react-native';

export const patternDraftColors = [
  '#18B7AA',
  '#36A3FF',
  '#FF9F43',
  '#EF476F',
  '#7861FF',
  '#39C27F',
  '#18B7A4',
  '#263238',
  '#78909C',
  '#E3E8EA',
] as const;

type PatternDraftColorPickerProps = {
  value: string;
  onChange: (color: string) => void;
};

export function PatternDraftColorPicker({ value, onChange }: PatternDraftColorPickerProps) {
  return (
    <View style={styles.container}>
      <View style={styles.swatchRow}>
        {patternDraftColors.map((color, index) => {
          const selected = value.toUpperCase() === color;

          return (
            <TouchableOpacity
              key={`${color}-${index}`}
              style={[styles.swatchButton, selected && styles.swatchButtonSelected]}
              onPress={() => onChange(color)}
              activeOpacity={0.8}
              accessibilityLabel={`选择底稿颜色 ${color}`}
            >
              <View style={[styles.swatch, { backgroundColor: color }]} />
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 0,
  },
  swatchRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  swatchButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchButtonSelected: {
    borderColor: '#18B7AA',
  },
  swatch: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(38,50,56,0.08)',
  },
});
