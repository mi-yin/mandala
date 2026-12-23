import { Ionicons } from '@expo/vector-icons';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import {
  brushCatalog,
  getBrushPreset,
  type BrushType,
} from '../data/brushCatalog';
import {
  fs,
  ms,
  s,
  vs,
} from '../styles/responsive';

type BrushPickerProps = {
  value: BrushType;
  onChange: (brush: BrushType) => void;
};

export function BrushPicker({
  value,
  onChange,
}: BrushPickerProps) {
  const activePreset = getBrushPreset(value);

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {brushCatalog.map((preset) => {
          const selected = preset.id === value;

          return (
            <TouchableOpacity
              key={preset.id}
              style={[
                styles.chip,
                selected && styles.chipSelected,
              ]}
              activeOpacity={0.8}
              onPress={() => onChange(preset.id)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={`${preset.name}，${preset.description}`}
            >
              <Ionicons
                name={preset.icon}
                size={s(15)}
                color={
                  selected
                    ? '#18B7AA'
                    : '#607D8B'
                }
              />

              <Text
                style={[
                  styles.chipText,
                  selected &&
                    styles.chipTextSelected,
                ]}
              >
                {preset.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <Text style={styles.hint}>
        {activePreset.description}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },

  row: {
    gap: ms(8),
    paddingRight: ms(4),
  },

  chip: {
    height: vs(34),
    paddingHorizontal: ms(10),
    borderRadius: ms(17),
    borderWidth: 1,
    borderColor: '#DCE5E7',
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: ms(4),
  },

  chipSelected: {
    borderColor: '#18B7AA',
    backgroundColor: '#EAF9F7',
  },

  chipText: {
    fontSize: fs(12),
    fontWeight: '600',
    color: '#54656D',
  },

  chipTextSelected: {
    color: '#168D84',
    fontWeight: '700',
  },

  hint: {
    marginTop: vs(6),
    fontSize: fs(11),
    lineHeight: fs(15),
    color: '#78909C',
  },
});
