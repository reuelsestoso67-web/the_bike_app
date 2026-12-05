import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { colors, radius, space } from '../constants/theme';
import {
  type Activity,
  DIFFICULTY_LABEL,
  formatWhen,
  joinedOf,
  statusOf,
  TYPE_LABEL,
} from '../lib/activities';
import { parseRoute } from '../lib/geo';
import { JoinButton } from './JoinButton';
import { PeopleStack } from './PeopleStack';
import { RoutePreview } from './RoutePreview';

type Props = {
  activity: Activity;
  userId?: string;
  onChanged: () => Promise<void> | void;
  away?: number | null;
};

export function ActivityCard({ activity: a, userId, onChanged, away }: Props) {
  const status = statusOf(a);
  const joined = joinedOf(a);
  const hours = (Date.parse(a.end_at) - Date.parse(a.start_at)) / 3600_000;
  // Intensity always shows its word, never color alone.
  const facts = [
    TYPE_LABEL[a.type],
    DIFFICULTY_LABEL[a.difficulty],
    a.distance_km ? `${a.distance_km} km` : null,
    `~${Math.round(hours * 10) / 10}h`,
  ];

  return (
    // Follows the phone's "remove animations" setting by default.
    <Animated.View style={styles.card} entering={FadeInDown.duration(220)}>
      <Link href={{ pathname: '/activity/[id]', params: { id: a.id } }} asChild>
        <Pressable style={styles.top} accessibilityRole="link">
          <View style={styles.info}>
            <View style={styles.line}>
              {status !== 'upcoming' && (
                <Text style={[styles.badge, status === 'completed' && styles.done]}>
                  {status === 'ongoing' ? '● LIVE' : 'Ended'}
                </Text>
              )}
              <Text style={styles.place} numberOfLines={1}>
                {a.meetup_name}
                {away != null ? ` • ${away.toFixed(1)} km away` : ''}
              </Text>
            </View>
            <Text style={styles.title} numberOfLines={2}>
              {a.title}
            </Text>
            <Text style={styles.facts}>{facts.filter(Boolean).join(' • ')}</Text>
            {status === 'upcoming' && <Text style={styles.when}>{formatWhen(a.start_at)}</Text>}
            <View style={styles.line}>
              <PeopleStack names={joined.map((p) => p.profile?.full_name || '')} />
              <Text style={styles.facts}>
                {joined.length} of {a.max_slots} joining
              </Text>
            </View>
          </View>
          <RoutePreview route={parseRoute(a.route)} />
        </Pressable>
      </Link>
      {userId && <JoinButton activity={a} userId={userId} onChanged={onChanged} joinLabel="Join along" />}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.card,
    backgroundColor: colors.card,
    padding: space.md,
    gap: 12,
  },
  top: { flexDirection: 'row', gap: 12 },
  info: { flex: 1, gap: 6 },
  line: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  badge: {
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: colors.accent,
    fontSize: 12,
    fontWeight: '800',
    color: colors.text,
  },
  done: { backgroundColor: colors.surface },
  place: { flex: 1, fontSize: 13, color: colors.muted },
  title: { fontSize: 19, fontWeight: '800', color: colors.text },
  facts: { fontSize: 13, color: colors.muted },
  when: { fontSize: 14, fontWeight: '600', color: colors.text },
});
