import { router } from 'expo-router';
import { ImageBackground, Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Text';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { colors, radius, space } from '../constants/theme';
import {
  type Activity,
  DIFFICULTY_LABEL,
  formatWhen,
  joinedOf,
  statusOf,
} from '../lib/activities';
import { DEFAULT_PHOTO } from '../lib/photos';
import { JoinButton } from './JoinButton';
import { PeopleStack } from './PeopleStack';

type Props = {
  activity: Activity;
  userId?: string;
  onChanged: () => Promise<void> | void;
  away?: number | null;
};

// The featured activity: a photo with its facts on top.
export function ActivityCard({ activity: a, userId, onChanged, away }: Props) {
  const live = statusOf(a) === 'ongoing';
  const joined = joinedOf(a);
  const hours = (Date.parse(a.end_at) - Date.parse(a.start_at)) / 3600_000;
  const facts = [
    DIFFICULTY_LABEL[a.difficulty],
    a.distance_km ? `${a.distance_km} km` : null,
    `~${Math.round(hours * 10) / 10}h`,
    away != null ? `${away.toFixed(1)} km away` : null,
  ];

  return (
    // Follows the phone's "remove animations" setting by default.
    <Animated.View style={styles.card} entering={FadeInDown.duration(220)}>
      <Pressable
        onPress={() => router.push({ pathname: '/activity/[id]', params: { id: a.id } })}
        accessibilityRole="link">
        <ImageBackground source={DEFAULT_PHOTO[a.type]} style={styles.photo}>
          {/* Darkens the photo so white text stays readable on any picture. */}
          <View style={styles.shade}>
            <View style={styles.line}>
              <Text style={[styles.tag, live && styles.live]}>
                {live ? '● LIVE' : formatWhen(a.start_at)}
              </Text>
              <PeopleStack names={joined.map((p) => p.profile?.full_name || '')} />
              {joined.length > 3 && <Text style={styles.white}>+{joined.length - 3}</Text>}
            </View>
            <View>
              <Text style={styles.title} numberOfLines={2}>
                {a.title}
              </Text>
              <Text style={styles.white} numberOfLines={1}>
                {facts.filter(Boolean).join(' • ')}
              </Text>
              <Text style={styles.white} numberOfLines={1}>
                {a.meetup_name}
              </Text>
            </View>
          </View>
        </ImageBackground>
      </Pressable>
      {userId && (
        <View style={styles.action}>
          <JoinButton activity={a} userId={userId} onChanged={onChanged} joinLabel="Join along →" />
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.card, overflow: 'hidden', backgroundColor: colors.card },
  photo: { minHeight: 180 },
  shade: {
    flex: 1,
    minHeight: 180,
    justifyContent: 'space-between',
    gap: space.sm,
    padding: space.md,
    backgroundColor: 'rgba(11, 25, 20, 0.5)',
  },
  line: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  tag: {
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: colors.card,
    fontSize: 12,
    fontWeight: '800',
    color: colors.text,
  },
  live: { backgroundColor: colors.accent },
  title: { fontSize: 22, fontWeight: '800', color: colors.onPrimary },
  white: { fontSize: 13, fontWeight: '600', color: colors.onPrimary },
  action: { padding: 12 },
});
