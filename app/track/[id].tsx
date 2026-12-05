import { useKeepAwake } from 'expo-keep-awake';
import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Marker } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../components/Button';
import { Message } from '../../components/Message';
import { RouteMap } from '../../components/RouteMap';
import { colors, space } from '../../constants/theme';
import { type Activity, getActivity, joinedOf } from '../../lib/activities';
import { parseRoute, toLatLng } from '../../lib/geo';
import { listPositions, type LivePosition, liveWindow } from '../../lib/live';
import { useSession } from '../../lib/session';
import { type Flag, flagsFor } from '../../lib/track';
import { useSharing } from '../../lib/useSharing';

// Polling is light on data and works the same on weak connections.
const REFRESH_MS = 10_000;

const FLAG_TEXT = { off_route: 'Away from the route', behind: 'Falling behind' };

const ago = (sec: number) => (sec < 60 ? 'just now' : `${Math.floor(sec / 60)} min ago`);

export default function Track() {
  // The screen must stay on: positions are only sent while the app is open.
  useKeepAwake();
  const { id } = useLocalSearchParams<{ id: string }>();
  const userId = useSession().session?.user.id;
  const insets = useSafeAreaInsets();
  const [activity, setActivity] = useState<Activity | null>(null);
  const [positions, setPositions] = useState<LivePosition[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now);
  const { state, error, denied, sentAt, start, stop } = useSharing(id, userId);

  const load = useCallback(async () => {
    try {
      const [a, list] = await Promise.all([getActivity(id), listPositions(id)]);
      setActivity(a);
      setPositions(list);
      setLoadError(null);
    } catch {
      setLoadError('Could not update. Positions shown may be old.');
    }
    setNow(Date.now());
  }, [id]);

  useEffect(() => {
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => clearInterval(timer);
  }, [load]);

  const isHost = activity?.host_id === userId;
  const member =
    !!activity && (isHost || joinedOf(activity).some((p) => p.user_id === userId));
  const open = !!activity && member && liveWindow(activity) === 'open';

  useEffect(() => {
    if (activity && !open && state !== 'off') stop('Sharing stopped: the activity is over.');
  }, [activity, open, state, stop]);

  if (!activity) {
    return (
      <View style={styles.center}>
        {loadError ? (
          <>
            <Message text="Could not load the live map." error />
            <Button variant="link" title="Retry" onPress={load} />
          </>
        ) : (
          <ActivityIndicator size="large" />
        )}
      </View>
    );
  }
  if (!open) {
    return (
      <View style={styles.center}>
        <Message
          text={
            !member
              ? 'Join this activity to see the live map.'
              : liveWindow(activity) === 'ended'
                ? 'This activity has ended. Live positions are gone.'
                : 'The live map opens 30 minutes before the start.'
          }
        />
      </View>
    );
  }

  const route = parseRoute(activity.route);
  const names = new Map<string, string>([
    [activity.host_id, activity.host?.full_name || 'Organizer'],
    ...joinedOf(activity).map(
      (p) => [p.user_id, p.profile?.full_name || 'A member'] as [string, string],
    ),
  ]);
  const people = positions
    .filter((p) => names.has(p.user_id))
    .map((p) => ({
      user_id: p.user_id,
      name: p.user_id === userId ? 'You' : names.get(p.user_id)!,
      point: [p.lat, p.lng] as [number, number],
      accuracy: p.accuracy,
      ageSec: Math.max(0, (now - Date.parse(p.updated_at)) / 1000),
    }));
  const flags: Record<string, Flag> =
    now >= Date.parse(activity.start_at) ? flagsFor(people, route, activity.type) : {};
  // Whoever needs attention comes first.
  people.sort((a, b) => Number(!!flags[b.user_id]) - Number(!!flags[a.user_id]));
  const quiet = [...names]
    .filter(([uid]) => !positions.some((p) => p.user_id === uid))
    .map(([uid, name]) => (uid === userId ? 'You' : name));
  const attention = people.filter((p) => flags[p.user_id]).length;
  const mine = userId ? flags[userId] : null;
  // Remount once when the first position arrives, so the map frames it.
  const mapKey = route.length || people.length ? 'framed' : 'empty';
  const focus = route.length ? route : people.map((p) => p.point);

  return (
    <View style={[styles.screen, { paddingBottom: insets.bottom }]}>
      <View style={styles.map}>
      <RouteMap key={mapKey} style={styles.fill} route={route} focus={focus}>
        {people.map((p) => (
          <Marker
            key={p.user_id}
            coordinate={toLatLng(p.point)}
            title={p.name}
            description={ago(p.ageSec)}
            pinColor={flags[p.user_id] ? 'orange' : 'azure'}
          />
        ))}
      </RouteMap>
        <View style={styles.pill} pointerEvents="none">
          <View style={styles.dot} />
          <Text style={styles.pillText}>Live · {people.length} sharing</Text>
        </View>
      </View>
      <ScrollView style={styles.panel} contentContainerStyle={styles.content}>
        {mine && <Message text={`You: ${FLAG_TEXT[mine]}`} error />}
        {isHost && (
          <Text style={styles.heading} accessibilityRole="header">
            {people.length} of {names.size} sharing
            {attention ? ` · ${attention} need attention` : ''}
          </Text>
        )}
        <Message text={loadError} error />
        {people.length === 0 && <Text style={styles.muted}>No one is sharing yet.</Text>}
        {people.map((p) => (
          <View key={p.user_id} style={styles.person}>
            <Text style={styles.name}>{p.name}</Text>
            <Text style={flags[p.user_id] ? styles.warn : styles.muted}>
              {flags[p.user_id] ? `${FLAG_TEXT[flags[p.user_id]!]} · ` : ''}
              Seen {ago(p.ageSec)}
            </Text>
          </View>
        ))}
        {isHost && quiet.length > 0 && (
          <Text style={styles.muted}>Not sharing: {quiet.join(', ')}</Text>
        )}
      </ScrollView>
      <View style={styles.footer}>
        <Message text={error} error />
        {denied && (
          <Button variant="link" title="Open settings" onPress={() => Linking.openSettings()} />
        )}
        <Text style={styles.muted} accessibilityLiveRegion="polite">
          {state === 'on'
            ? `Sharing with this group. Last sent ${ago((now - (sentAt ?? now)) / 1000)}. Keep this screen open.`
            : state === 'starting'
              ? 'Finding your position…'
              : 'Only people in this activity can see you. Sharing stops when you leave this screen.'}
        </Text>
        {state === 'off' ? (
          <Button title="Share my location" onPress={start} />
        ) : (
          <Button variant="secondary" title="Stop sharing" onPress={() => stop()} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, justifyContent: 'center', padding: space.lg, gap: space.sm },
  map: { flex: 3 },
  fill: { flex: 1 },
  pill: {
    position: 'absolute',
    top: space.sm,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: 999,
    backgroundColor: colors.card,
    elevation: 3,
  },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary },
  pillText: { fontSize: 14, fontWeight: '700', color: colors.text },
  panel: { flex: 2 },
  content: { padding: space.md, gap: space.sm },
  heading: { fontSize: 16, fontWeight: '800', color: colors.text },
  person: {
    padding: 12,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: colors.line,
    backgroundColor: colors.card,
  },
  name: { fontSize: 16, fontWeight: '700', color: colors.text },
  muted: { fontSize: 13, color: colors.muted },
  warn: { fontSize: 13, fontWeight: '700', color: colors.danger },
  footer: {
    padding: space.md,
    gap: space.sm,
    borderTopWidth: 2,
    borderColor: colors.line,
  },
});
