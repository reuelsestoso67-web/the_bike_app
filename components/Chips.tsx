import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Text';

import { colors, radius, space, TOUCH } from '../constants/theme';

type Props<T> = {
  label?: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

// Single choice row that wraps on narrow phones.
export function Chips<T extends string | number | null>({ label, options, value, onChange }: Props<T>) {
  return (
    <View style={styles.container}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View style={styles.row} accessibilityRole="radiogroup">
        {options.map((o) => {
          const selected = o.value === value;
          return (
            <Pressable
              key={String(o.value)}
              onPress={() => onChange(o.value)}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              style={[styles.chip, selected && styles.selected]}>
              <Text style={[styles.text, selected && styles.selectedText]}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 4 },
  label: { color: colors.text, fontSize: 14, fontWeight: '600' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: {
    minHeight: TOUCH,
    minWidth: TOUCH,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: space.md,
    borderRadius: radius.control,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: colors.line,
  },
  selected: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  text: { color: colors.text, fontSize: 14, fontWeight: '600' },
  selectedText: { color: colors.primaryEdge, fontWeight: '800' },
});
