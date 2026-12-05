import { StyleSheet, Text, View } from 'react-native';

import { colors, space } from '../constants/theme';
import { type Activity, formatWhen, joinedOf } from '../lib/activities';
import { CalendarBlank, FlagCheckered, MapPin, UsersThree } from './icons';
import { PeopleStack } from './PeopleStack';

// When, where and how many: shared by the feed card and the detail screen.
export function ActivityInfo({ activity: a }: { activity: Activity }) {
  const finish = [a.finish_name, a.distance_km ? `${a.distance_km} km` : null];
  const rows = [
    { Icon: CalendarBlank, label: 'Starts', text: formatWhen(a.start_at) },
    { Icon: MapPin, label: 'Start', text: a.meetup_name },
    { Icon: FlagCheckered, label: 'Finish', text: finish.filter(Boolean).join(' · ') },
    { Icon: UsersThree, label: 'Joined', text: `${joinedOf(a).length} of ${a.max_slots} joined` },
  ];

  return (
    <View style={styles.container}>
      {rows
        .filter((r) => r.text)
        .map(({ Icon, label, text }) => (
          <View key={label} style={styles.row} accessible accessibilityLabel={`${label}: ${text}`}>
            <Icon size={18} color={colors.muted} />
            <Text style={styles.text}>{text}</Text>
            {label === 'Joined' && (
              <PeopleStack names={joinedOf(a).map((p) => p.profile?.full_name || '')} />
            )}
          </View>
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  text: { flex: 1, color: colors.text, fontSize: 15 },
});
