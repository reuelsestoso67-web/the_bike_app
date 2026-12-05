import { StyleSheet, Text, View } from 'react-native';

import { colors, space } from '../constants/theme';
import { type Activity, DIFFICULTY_LABEL, statusOf, STATUS_LABEL, TYPE_LABEL } from '../lib/activities';
import { Barbell, Bicycle, PersonSimpleRun } from './icons';

const TYPE_ICON = { run: PersonSimpleRun, ride: Bicycle, workout: Barbell };

// Intensity always shows its word, never color alone.
export function Badges({ activity }: { activity: Activity }) {
  const Icon = TYPE_ICON[activity.type];
  const live = statusOf(activity) === 'ongoing';

  return (
    <View style={styles.row}>
      <View style={styles.badge}>
        <Icon size={16} color={colors.text} />
        <Text style={styles.text}>{TYPE_LABEL[activity.type]}</Text>
      </View>
      <View style={[styles.badge, { backgroundColor: colors.difficulty[activity.difficulty] }]}>
        <Text style={styles.text}>{DIFFICULTY_LABEL[activity.difficulty]}</Text>
      </View>
      <View style={[styles.badge, live && styles.live]}>
        <Text style={[styles.text, live && styles.liveText]}>{STATUS_LABEL[statusOf(activity)]}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: colors.surface,
  },
  text: { color: colors.text, fontSize: 13, fontWeight: '600' },
  live: { backgroundColor: colors.primary },
  liveText: { color: colors.onPrimary },
});
