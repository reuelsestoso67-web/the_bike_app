import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Text';

import { colors, radius, space, TOUCH } from '../constants/theme';
import {
  type Activity,
  DIFFICULTY_LABEL,
  formatWhen,
  joinActivity,
  joinedOf,
  statusOf,
} from '../lib/activities';
import { parseRoute } from '../lib/geo';
import { DEFAULT_PHOTO } from '../lib/photos';
import { RoutePreview } from './RoutePreview';

const DOT = { easy: '#7cb518', moderate: '#e9a23b', hard: '#d94f55' };

type Props = {
  activity: Activity;
  userId?: string;
  onChanged: () => Promise<void> | void;
  away?: number | null;
};

// Compact list item: picture, facts and one action.
export function ActivityRow({ activity: a, userId, onChanged, away }: Props) {
  const [busy, setBusy] = useState(false);
  const route = parseRoute(a.route);
  const joined = joinedOf(a);
  const status = statusOf(a);
  const label =
    a.host_id === userId
      ? 'Hosting'
      : joined.some((p) => p.user_id === userId)
        ? 'Joined'
        : status === 'completed'
          ? 'Ended'
          : joined.length >= a.max_slots
            ? 'Full'
            : null;

  async function join() {
    if (!userId) return;
    setBusy(true);
    try {
      await joinActivity(a, userId);
    } catch (e) {
      Alert.alert((e as Error).message);
    }
    await onChanged();
    setBusy(false);
  }

  return (
    <View style={styles.row}>
      <Pressable
        style={styles.main}
        onPress={() => router.push({ pathname: '/activity/[id]', params: { id: a.id } })}
        accessibilityRole="link">
        {route.length > 1 ? (
          <RoutePreview route={route} />
        ) : (
          <Image source={DEFAULT_PHOTO[a.type]} style={styles.thumb} />
        )}
        <View style={styles.words}>
          <Text style={styles.title} numberOfLines={2}>
            {a.title}
          </Text>
          <Text style={styles.muted} numberOfLines={1}>
            {[
              a.meetup_name,
              a.distance_km ? `${a.distance_km} km` : null,
              away != null ? `${away.toFixed(1)} km away` : null,
            ]
              .filter(Boolean)
              .join(' • ')}
          </Text>
          <Text style={styles.muted} numberOfLines={1}>
            {status === 'ongoing' ? '● Live now' : formatWhen(a.start_at)}
          </Text>
          <View style={styles.line}>
            <View style={[styles.dot, { backgroundColor: DOT[a.difficulty] }]} />
            <Text style={styles.muted}>
              {DIFFICULTY_LABEL[a.difficulty]} • {joined.length} joined
            </Text>
          </View>
        </View>
      </Pressable>
      {label ? (
        <Text style={styles.state}>{label}</Text>
      ) : (
        <Pressable
          style={styles.join}
          onPress={join}
          disabled={busy}
          accessibilityRole="button"
          accessibilityLabel={`Join ${a.title}`}>
          {busy ? (
            <ActivityIndicator color={colors.onPrimary} />
          ) : (
            <Text style={styles.joinText}>Join</Text>
          )}
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: 10,
    borderRadius: radius.card,
    backgroundColor: colors.card,
  },
  main: { flex: 1, flexDirection: 'row', gap: 12 },
  thumb: { width: 96, height: 96, borderRadius: 12, backgroundColor: colors.surface },
  words: { flex: 1, justifyContent: 'center', gap: 2 },
  title: { fontSize: 16, fontWeight: '800', color: colors.text },
  muted: { fontSize: 13, color: colors.muted },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  state: { fontSize: 13, fontWeight: '700', color: colors.primary },
  join: {
    minWidth: 64,
    minHeight: TOUCH,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.primary,
  },
  joinText: { color: colors.onPrimary, fontSize: 14, fontWeight: '800' },
});
