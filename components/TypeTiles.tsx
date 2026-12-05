import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Text';

import { colors, radius } from '../constants/theme';
import { type ActivityType, TYPE_LABEL } from '../lib/activities';
import { Barbell, Bicycle, PersonSimpleRun } from './icons';

const TYPES = [
  { value: 'ride', Icon: Bicycle },
  { value: 'run', Icon: PersonSimpleRun },
  { value: 'workout', Icon: Barbell },
] as const;

export function TypeTiles({
  value,
  onChange,
}: {
  value: ActivityType;
  onChange: (type: ActivityType) => void;
}) {
  return (
    <View style={styles.row} accessibilityRole="radiogroup">
      {TYPES.map(({ value: type, Icon }) => {
        const on = type === value;
        return (
          <Pressable
            key={type}
            style={[styles.tile, on && styles.on]}
            onPress={() => onChange(type)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}>
            <View style={[styles.circle, on && styles.circleOn]}>
              <Icon size={28} color={on ? colors.onPrimary : colors.text} />
            </View>
            <Text style={styles.label}>{TYPE_LABEL[type]}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  tile: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: radius.card,
    backgroundColor: colors.surface,
  },
  on: { backgroundColor: colors.accent },
  circle: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  circleOn: { backgroundColor: colors.primary },
  label: { fontSize: 14, fontWeight: '700', color: colors.text },
});
