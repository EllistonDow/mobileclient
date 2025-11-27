import { memo } from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import type { SortOption } from '@/src/features/catalog/constants/sortOptions';

type Props = {
  options: SortOption[];
  activeIndex: number;
  onChange: (index: number) => void;
  style?: ViewStyle;
};

export const SortChips = memo(({ options, activeIndex, onChange, style }: Props) => (
  <View style={[styles.row, style]}>
    {options.map((option, index) => {
      const active = index === activeIndex;
      return (
        <Pressable
          key={option.label}
          onPress={() => onChange(index)}
          style={[styles.chip, active && styles.chipActive]}
        >
          <Text style={[styles.label, active && styles.labelActive]}>{option.label}</Text>
        </Pressable>
      );
    })}
  </View>
));

SortChips.displayName = 'SortChips';

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    paddingVertical: 4,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#cbd5f5',
    backgroundColor: '#fff',
  },
  chipActive: {
    backgroundColor: '#0f172a',
    borderColor: '#0f172a',
  },
  label: {
    color: '#0f172a',
    fontWeight: '600',
  },
  labelActive: {
    color: '#f1f5f9',
  },
});
