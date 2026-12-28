import { Text, Pressable, ScrollView, StyleSheet } from 'react-native';

import { Colors, FontSize, FontWeight, Radius, Space } from '@/src/theme';

export interface ChipOption {
  key: string;
  label: string;
}

interface FilterChipsProps {
  options: ChipOption[];
  selected: string;
  onChange: (key: string) => void;
}

/** 横向筛选 chips（All / Full / Corrected / Pending 等），选中=品牌绿底。 */
export function FilterChips({ options, selected, onChange }: FilterChipsProps) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.wrap}>
      {options.map((opt) => {
        const isOn = opt.key === selected;
        return (
          <Pressable
            key={opt.key}
            accessibilityRole="button"
            accessibilityState={{ selected: isOn }}
            style={[styles.chip, isOn ? styles.chipOn : null]}
            onPress={() => onChange(opt.key)}
          >
            <Text style={[styles.chipText, { color: isOn ? Colors.white : Colors.muted }]}>{opt.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: Space.x4,
    paddingVertical: 2,
  },
  chip: {
    borderRadius: Radius.full,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    paddingHorizontal: Space.x6,
    paddingVertical: Space.x3,
  },
  chipOn: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
  },
});
