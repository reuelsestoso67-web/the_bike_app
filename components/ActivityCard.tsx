import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, space } from '../constants/theme';
import type { Activity } from '../lib/activities';
import { ActivityInfo } from './ActivityInfo';
import { Badges } from './Badges';
import { JoinButton } from './JoinButton';

type Props = { activity: Activity; userId?: string; onChanged: () => Promise<void> | void };

export function ActivityCard({ activity, userId, onChanged }: Props) {
  return (
    <View style={styles.card}>
      <Link href={{ pathname: '/activity/[id]', params: { id: activity.id } }} asChild>
        <Pressable style={styles.body} accessibilityRole="link">
          <Badges activity={activity} />
          <Text style={styles.title}>{activity.title}</Text>
          <Text style={styles.host}>Hosted by {activity.host?.full_name || 'a member'}</Text>
          <ActivityInfo activity={activity} />
        </Pressable>
      </Link>
      {userId && <JoinButton activity={activity} userId={userId} onChanged={onChanged} />}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderColor: colors.surface,
    borderRadius: 12,
    padding: space.md,
    gap: space.sm,
  },
  body: { gap: space.sm },
  title: { fontSize: 18, fontWeight: '700', color: colors.text },
  host: { color: colors.muted, fontSize: 14 },
});
