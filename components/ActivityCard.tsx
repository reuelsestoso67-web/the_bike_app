import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { colors, radius, space } from '../constants/theme';
import type { Activity } from '../lib/activities';
import { ActivityInfo } from './ActivityInfo';
import { Badges } from './Badges';
import { JoinButton } from './JoinButton';

type Props = {
  activity: Activity;
  userId?: string;
  onChanged: () => Promise<void> | void;
  away?: number | null;
};

export function ActivityCard({ activity, userId, onChanged, away }: Props) {
  return (
    // Follows the phone's "remove animations" setting by default.
    <Animated.View style={styles.card} entering={FadeInDown.duration(220)}>
      <Link href={{ pathname: '/activity/[id]', params: { id: activity.id } }} asChild>
        <Pressable style={styles.body} accessibilityRole="link">
          <Badges activity={activity} />
          <Text style={styles.title}>{activity.title}</Text>
          <Text style={styles.host}>Hosted by {activity.host?.full_name || 'a member'}</Text>
          <ActivityInfo activity={activity} />
          {away != null && <Text style={styles.host}>{away.toFixed(1)} km away (straight line)</Text>}
        </Pressable>
      </Link>
      {userId && <JoinButton activity={activity} userId={userId} onChanged={onChanged} />}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: colors.line,
    borderRadius: radius.card,
    backgroundColor: colors.card,
    padding: space.md,
    gap: space.sm,
  },
  body: { gap: space.sm },
  title: { fontSize: 18, fontWeight: '800', color: colors.text },
  host: { color: colors.muted, fontSize: 14 },
});
