import { StyleSheet, View } from 'react-native';
import { Text } from './Text';

import { colors } from '../constants/theme';

const FILLS = [colors.accent, colors.social, colors.surface];

// Overlapping initials for who is going. Decorative: the count is written beside it.
export function PeopleStack({ names }: { names: string[] }) {
  return (
    <View
      style={styles.row}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      {names.slice(0, 3).map((name, i) => (
        <View key={i} style={[styles.circle, { backgroundColor: FILLS[i] }, i > 0 && styles.over]}>
          <Text style={styles.initial}>{name.trim().charAt(0).toUpperCase() || '?'}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  circle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  over: { marginLeft: -8 },
  initial: { fontSize: 12, fontWeight: '800', color: colors.text },
});
