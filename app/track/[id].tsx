import { useKeepAwake } from 'expo-keep-awake';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../../components/Text';
import MapView, { Marker } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../components/Button';
import { ArrowLeft, CaretDown, CaretUp, Crosshair, Stack, UsersThree } from '../../components/icons';
import { Message } from '../../components/Message';
import { PeopleStack } from '../../components/PeopleStack';
import { RouteMap } from '../../components/RouteMap';
import { colors, space, TOUCH } from '../../constants/theme';
import { type Activity, getActivity, joinedOf } from '../../lib/activities';
import { currentPosition, distanceKm, type Point, parseRoute, toLatLng } from '../../lib/geo';
import { listPositions, type LivePosition, liveWindow } from '../../lib/live';
import { useSession } from '../../lib/session';
import { type Flag, flagsFor, progressOf } from '../../lib/track';
import { useSharing } from '../../lib/useSharing';

// Polling is light on data and works the same on weak connections.
const REFRESH_MS = 10_000;

const FLAG_TEXT = { off_route: 'Away from the route', behind: 'Falling behind' };

const TOGETHER = { run: 'Running together', ride: 'Riding together', workout: 'Training together' };

// Street level, about a few blocks across.
const CLOSE = { latitudeDelta: 0.006, longitudeDelta: 0.006 };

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
  const [satellite, setSatellite] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const map = useRef<MapView>(null);
  const here = useRef<Point | null>(null);
  const [located, setLocated] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [locationNote, setLocationNote] = useState<string | null>(null);

  const goTo = useCallback((point: Point) => {
    map.current?.animateToRegion({ ...toLatLng(point), ...CLOSE }, 500);
  }, []);

  // Seeing yourself on the map is separate from sharing: this stays on the phone.
  const locate = useCallback(async () => {
    try {
      here.current = await currentPosition();
      setLocated(true);
      setLocationNote(null);
      goTo(here.current);
    } catch {
      setLocationNote('Turn on location to see where you are.');
    }
  }, [goTo]);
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

  const back = (
    <Pressable
      style={styles.round}
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      accessibilityRole="button"
      accessibilityLabel="Back">
      <ArrowLeft size={22} color={colors.text} />
    </Pressable>
  );

  // Zoom to me once, then leave the map wherever it is dragged.
  useEffect(() => {
    if (open && mapReady) locate();
  }, [open, mapReady, locate]);

  if (!activity) {
    return (
      <View style={styles.center}>
        {back}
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
        {back}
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
  // Straight-line distance from me to the middle of everyone else sharing.
  const me = people.find((p) => p.user_id === userId);
  const others = people.filter((p) => p.user_id !== userId);
  const gap =
    me && others.length
      ? distanceKm(me.point, [
          others.reduce((sum, p) => sum + p.point[0], 0) / others.length,
          others.reduce((sum, p) => sum + p.point[1], 0) / others.length,
        ])
      : null;
  // Along the sketched route, so these are estimates.
  const progress =
    route.length > 1 && now >= Date.parse(activity.start_at) ? progressOf(route, people) : null;
  const along = progress?.people ?? [];
  const percent =
    progress && along.length && progress.total
      ? Math.round(
          (along.reduce((sum, p) => sum + p.alongM, 0) / along.length / progress.total) * 100,
        )
      : null;
  const mineAlong = along.find((p) => p.user_id === userId)?.alongM;
  const nameOf = (uid: string) => (uid === userId ? 'You' : names.get(uid));
  const km = (metres: number) => `${(Math.abs(metres) / 1000).toFixed(1)} km`;
  const ends =
    along.length > 1
      ? [
          { label: 'Group leader', person: along[0] },
          { label: 'Furthest back', person: along[along.length - 1] },
        ]
      : [];
  const subtitle = mine
    ? `You: ${FLAG_TEXT[mine]}`
    : gap != null
      ? `You're ${gap.toFixed(1)} km from the group`
      : state === 'on'
        ? 'Waiting for others to share'
        : 'Share your location to appear on the map';

  return (
    <View style={styles.screen}>
      <RouteMap
        ref={map}
        style={StyleSheet.absoluteFill}
        route={route}
        satellite={satellite}
        showsUser={located}
        onUserMoved={(point) => (here.current = point)}
        onReady={() => setMapReady(true)}>
        {/* I am the blue dot, so only others get markers. */}
        {others.map((p) => (
          <Marker
            key={p.user_id}
            coordinate={toLatLng(p.point)}
            title={p.name}
            description={ago(p.ageSec)}
            anchor={{ x: 0.5, y: 0.5 }}>
            <View style={[styles.avatar, !!flags[p.user_id] && styles.avatarWarn]}>
              <Text style={styles.initial}>{p.name.charAt(0).toUpperCase()}</Text>
            </View>
          </Marker>
        ))}
      </RouteMap>

      <View style={[styles.top, { top: insets.top + space.sm }]} pointerEvents="box-none">
        {back}
        <View style={styles.pill}>
          <View style={styles.dot} />
          <Text style={styles.pillText}>Live • {people.length} sharing</Text>
        </View>
        <Pressable
          style={styles.round}
          onPress={() => setSatellite(!satellite)}
          accessibilityRole="button"
          accessibilityLabel="Satellite view"
          accessibilityState={{ selected: satellite }}>
          <Stack size={22} color={colors.text} weight={satellite ? 'fill' : 'regular'} />
        </Pressable>
      </View>

      <View style={[styles.bottom, { bottom: insets.bottom + space.sm }]} pointerEvents="box-none">
        <View style={styles.controls} pointerEvents="box-none">
          {gap != null && (
            <View style={styles.gap}>
              <Text style={styles.gapValue}>{gap.toFixed(1)} km</Text>
              <Text style={styles.muted}>to group</Text>
            </View>
          )}
          <View style={styles.buttons}>
            {people.length > 0 && (
              <Pressable
                style={styles.round}
                onPress={() =>
                  map.current?.fitToCoordinates(
                    [...others.map((p) => p.point), ...(here.current ? [here.current] : [])].map(
                      toLatLng,
                    ),
                    { edgePadding: { top: 120, right: 60, bottom: 320, left: 60 }, animated: true },
                  )
                }
                accessibilityRole="button"
                accessibilityLabel="Show everyone">
                <UsersThree size={22} color={colors.text} />
              </Pressable>
            )}
            <Pressable
              style={styles.round}
              onPress={() => (here.current ? goTo(here.current) : locate())}
              accessibilityRole="button"
              accessibilityLabel="Go to my location">
              <Crosshair size={24} color={colors.gps} weight="bold" />
            </Pressable>
          </View>
        </View>
        <Message text={locationNote} />
        <View style={styles.card}>
          <Pressable
            style={styles.summary}
            onPress={() => setExpanded(!expanded)}
            accessibilityRole="button"
            accessibilityLabel={`${TOGETHER[activity.type]}. ${subtitle}. Show everyone`}
            accessibilityState={{ expanded }}>
            <PeopleStack names={people.map((p) => p.name)} />
            <View style={styles.words}>
              <Text style={styles.heading}>{TOGETHER[activity.type]}</Text>
              <Text style={mine ? styles.warn : styles.muted}>{subtitle}</Text>
            </View>
            {expanded ? (
              <CaretDown size={20} color={colors.text} />
            ) : (
              <CaretUp size={20} color={colors.text} />
            )}
          </Pressable>
          {percent != null && (
            <View
              accessible
              accessibilityLabel={`Group progress ${percent} percent`}
              style={styles.progress}>
              <Text style={styles.name}>Group progress</Text>
              <View style={styles.track}>
                <View style={[styles.done, { width: `${percent}%` }]} />
              </View>
              <Text style={styles.name}>{percent}%</Text>
            </View>
          )}
          {expanded &&
            ends.map(({ label, person }) => (
              <Text key={label} style={styles.muted}>
                {label}: {nameOf(person.user_id)}
                {mineAlong != null && person.user_id !== userId
                  ? ` · ${km(person.alongM - mineAlong)} ${person.alongM > mineAlong ? 'ahead' : 'behind'}`
                  : ''}
              </Text>
            ))}
          {expanded && (
            <ScrollView style={styles.list} contentContainerStyle={styles.content}>
              {isHost && (
                <Text style={styles.name}>
                  {people.length} of {names.size} sharing
                  {attention ? ` · ${attention} need attention` : ''}
                </Text>
              )}
              {people.length === 0 && <Text style={styles.muted}>No one is sharing yet.</Text>}
              {people.map((p) => (
                <Pressable
                  key={p.user_id}
                  style={styles.row}
                  onPress={() => {
                    setExpanded(false);
                    const point = p.user_id === userId ? (here.current ?? p.point) : p.point;
                    goTo(point);
                  }}
                  accessibilityRole="button">
                  <Text style={styles.name}>{p.name}</Text>
                  <Text style={flags[p.user_id] ? styles.warn : styles.muted}>
                    {flags[p.user_id] ? `${FLAG_TEXT[flags[p.user_id]!]} · ` : ''}
                    Seen {ago(p.ageSec)}
                  </Text>
                </Pressable>
              ))}
              {isHost && quiet.length > 0 && (
                <Text style={styles.muted}>Not sharing: {quiet.join(', ')}</Text>
              )}
            </ScrollView>
          )}
          <Message text={loadError} error />
          <Message text={error} error />
          {denied && (
            <Button variant="link" title="Open settings" onPress={() => Linking.openSettings()} />
          )}
          <Text style={styles.muted} accessibilityLiveRegion="polite">
            {state === 'on'
              ? `Sharing. Last sent ${ago((now - (sentAt ?? now)) / 1000)}. Keep this screen open.`
              : state === 'starting'
                ? 'Finding your position…'
                : 'Only people in this activity can see you.'}
          </Text>
          {state === 'off' ? (
            <Button title="Share my location" onPress={start} />
          ) : (
            <Button variant="secondary" title="Stop sharing" onPress={() => stop()} />
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, justifyContent: 'center', padding: space.lg, gap: space.sm },
  top: {
    position: 'absolute',
    left: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  round: {
    width: TOUCH,
    height: TOUCH,
    borderRadius: TOUCH / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    elevation: 3,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: colors.card,
    elevation: 3,
  },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent },
  pillText: { fontSize: 14, fontWeight: '700', color: colors.text },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 3,
    borderColor: colors.primary,
  },
  avatarWarn: { borderColor: colors.social, backgroundColor: colors.socialSoft },
  initial: { fontSize: 17, fontWeight: '800', color: colors.text },
  bottom: { position: 'absolute', left: 12, right: 12, gap: space.sm },
  controls: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'flex-end', gap: 8 },
  buttons: { gap: 8 },
  row: { minHeight: TOUCH, justifyContent: 'center' },
  progress: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  track: { flex: 1, height: 10, borderRadius: 5, backgroundColor: colors.surface },
  done: { height: 10, borderRadius: 5, backgroundColor: colors.accent },
  gap: {
    alignItems: 'center',
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: 14,
    backgroundColor: colors.card,
    elevation: 3,
  },
  gapValue: { fontSize: 20, fontWeight: '800', color: colors.text },
  card: {
    padding: space.md,
    gap: space.sm,
    borderRadius: 18,
    backgroundColor: colors.card,
    elevation: 4,
  },
  summary: { minHeight: TOUCH, flexDirection: 'row', alignItems: 'center', gap: 12 },
  words: { flex: 1 },
  list: { maxHeight: 200 },
  content: { gap: space.sm },
  heading: { fontSize: 16, fontWeight: '800', color: colors.text },
  name: { fontSize: 15, fontWeight: '700', color: colors.text },
  muted: { fontSize: 13, color: colors.muted },
  warn: { fontSize: 13, fontWeight: '700', color: colors.danger },
});
