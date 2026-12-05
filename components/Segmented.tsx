import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, TOUCH } from '../constants/theme';

type Props<T> = {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

// Equal-width choices that always stay on one line, even beside icon buttons.
export function Segmented<T extends string | null>({ options, value, onChange }: Props<T>) {
  return (
    <View style={styles.bar} accessibilityRole="radiogroup">
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            onPress={() => onChange(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            style={[styles.segment, selected && styles.selected]}>
            <Text
              style={[styles.text, selected && styles.selectedText]}
              numberOfLines={1}
              adjustsFontSizeToFit>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flex: 1,
    flexDirection: 'row',
    padding: 3,
    borderRadius: TOUCH / 2 + 3,
    backgroundColor: colors.surface,
  },
  segment: {
    flex: 1,
    minHeight: TOUCH - 6,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderRadius: TOUCH / 2,
  },
  selected: { backgroundColor: colors.primary, borderBottomWidth: 3, borderColor: colors.primaryEdge },
  text: { color: colors.text, fontSize: 13, fontWeight: '600' },
  selectedText: { color: colors.onPrimary, fontWeight: '800' },
});
