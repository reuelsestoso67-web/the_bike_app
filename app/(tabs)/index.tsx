import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { Text } from '../../components/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { ActivityCard } from '../../components/ActivityCard';
import { ActivityRow } from '../../components/ActivityRow';
import { Button } from '../../components/Button';
import { Chips } from '../../components/Chips';
import { EmptyState } from '../../components/EmptyState';
import { Funnel, MagnifyingGlass, MapPin } from '../../components/icons';
import { Message } from '../../components/Message';
import { colors, space, TOUCH } from '../../constants/theme';
import { type Activity, type Filters, listActivities, statusOf } from '../../lib/activities';
import { getProfile } from '../../lib/profile';
import { currentPosition, distanceKm, LocationDenied, type Point } from '../../lib/geo';
import { useSession } from '../../lib/session';

function greeting() {
  const hour = new Date().getHours();
  return `Good ${hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'}!`;
}

export default function Feed() {
  const insets = useSafeAreaInsets();
  const userId = useSession().session?.user.id;
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<Filters>({ type: null, difficulty: null, status: null });
  const [items, setItems] = useState<Activity[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const request = useRef(0);
  const [firstName, setFirstName] = useState('');
  const [here, setHere] = useState<Point | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<Error | null>(null);

  async function toggleNearby() {
    setLocationError(null);
    if (here) return setHere(null);
    setLocating(true);
    try {
      setHere(await currentPosition());
    } catch (e) {
      setLocationError(e instanceof Error ? e : new Error('Could not get your location.'));
    }
    setLocating(false);
  }

  const away = (a: Activity) =>
    here && a.meetup_lat != null && a.meetup_lng != null
      ? distanceKm(here, [a.meetup_lat, a.meetup_lng])
      : null;
  // Near me: ongoing still leads, then closest first; unpinned activities go last.
  const rank = (a: Activity) => (statusOf(a) === 'ongoing' ? 0 : 1);
  const shown = here
    ? [...(items ?? [])].sort(
        (a, b) => rank(a) - rank(b) || (away(a) ?? 1e9) - (away(b) ?? 1e9),
      )
    : (items ?? []);

  const load = useCallback(async () => {
    const current = ++request.current;
    try {
      const data = await listActivities(filters);
      // Ignore a slow response for filters that have since changed.
      if (current !== request.current) return;
      setItems(data);
      setError(null);
    } catch {
      if (current === request.current) {
        setError('Could not load activities. Check your connection.');
      }
    }
  }, [filters]);

  useFocusEffect(
    useCallback(() => {
      load();
      // Only for the greeting, so a failure just leaves the name off.
      if (userId) {
        getProfile(userId)
          .then((p) => setFirstName(p.full_name.trim().split(' ')[0]))
          .catch(() => {});
      }
    }, [load, userId]),
  );

  async function refresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  function change(next: Partial<Filters>) {
    setItems(null);
    setError(null);
    setFilters({ ...filters, ...next });
  }

  // Time and level hide behind one button; show how many are active.
  const active = [filters.status, filters.difficulty].filter(Boolean).length;

  return (
    <View style={styles.screen}>
      {/* Outside the list, so it stays put while activities scroll. */}
      <View style={[styles.sticky, { paddingTop: insets.top + space.sm }]}>
      <View style={styles.filters}>
        <View style={styles.city}>
          <MapPin size={16} color={colors.primary} weight="fill" />
          <Text style={styles.cityText}>Bacolod City</Text>
        </View>
        <Text style={styles.hello} accessibilityRole="header" numberOfLines={1}>
          {firstName ? `${greeting().slice(0, -1)}, ${firstName}!` : greeting()} 👋
        </Text>
        <Pressable
          style={styles.search}
          onPress={() => router.push('/explore')}
          accessibilityRole="button"
          accessibilityLabel="Search activities and people">
          <MagnifyingGlass size={18} color={colors.muted} />
          <Text style={styles.near}>Search activities or people…</Text>
        </Pressable>
        <View style={styles.bar}>
          <View style={styles.pillsWrap}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.pills}>
            {[
              { label: 'Nearby', on: !!here, press: toggleNearby },
              ...(
                [
                  ['run', 'Running'],
                  ['ride', 'Cycling'],
                  ['workout', 'Workouts'],
                ] as const
              ).map(([type, label]) => ({
                label,
                on: filters.type === type,
                press: () => change({ type: filters.type === type ? null : type }),
              })),
            ].map(({ label, on, press }) => (
              <Pressable
                key={label}
                style={[styles.pill, on && styles.pillOn]}
                onPress={press}
                disabled={label === 'Nearby' && locating}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}>
                {label === 'Nearby' && locating ? (
                  <ActivityIndicator color={colors.primary} />
                ) : (
                  <Text style={[styles.pillText, on && styles.pillTextOn]}>{label}</Text>
                )}
              </Pressable>
            ))}
          </ScrollView>
            {/* Soft edge so pills fade out instead of being cut against the button. */}
            <Svg style={styles.fade} width={24} height="100%" pointerEvents="none">
              <Defs>
                <LinearGradient id="fade" x1="0" y1="0" x2="1" y2="0">
                  <Stop offset="0" stopColor={colors.background} stopOpacity={0} />
                  <Stop offset="1" stopColor={colors.background} stopOpacity={1} />
                </LinearGradient>
              </Defs>
              <Rect width="24" height="100%" fill="url(#fade)" />
            </Svg>
          </View>
          <Pressable
            style={({ pressed }) => [
              styles.filterButton,
              (showFilters || active > 0) && styles.filterOn,
              pressed && styles.filterPressed,
            ]}
            onPress={() => setShowFilters(!showFilters)}
            accessibilityRole="button"
            accessibilityLabel={`More filters, ${active} active`}
            accessibilityState={{ expanded: showFilters }}>
            <Funnel
              size={22}
              color={showFilters || active > 0 ? colors.onPrimary : colors.text}
              weight={active ? 'fill' : 'bold'}
            />
            {active > 0 && (
              <View style={styles.badge}>
                <Text style={styles.count}>{active}</Text>
              </View>
            )}
          </Pressable>
        </View>
        {here && <Text style={styles.near}>Sorted by distance from you</Text>}
        {locationError && (
          <>
            <Message text={locationError.message} error />
            {locationError instanceof LocationDenied && (
              <Button variant="link" title="Open settings" onPress={() => Linking.openSettings()} />
            )}
          </>
        )}
        {showFilters && (
          <>
            <Chips
              label="When"
              value={filters.status}
              onChange={(status) => change({ status })}
              options={[
                { value: null, label: 'All' },
                { value: 'ongoing', label: 'Ongoing' },
                { value: 'upcoming', label: 'Upcoming' },
              ]}
            />
            <Chips
              label="Level"
              value={filters.difficulty}
              onChange={(difficulty) => change({ difficulty })}
              options={[
                { value: null, label: 'Any' },
                { value: 'easy', label: 'Easy' },
                { value: 'moderate', label: 'Moderate' },
                { value: 'hard', label: 'Hard' },
              ]}
            />
          </>
        )}
        {error && (
          <>
            <Message text={error} error />
            <Button variant="link" title="Retry" onPress={load} />
          </>
        )}
      </View>
      </View>
      <FlatList
        data={shown}
        keyExtractor={(a) => a.id}
        refreshing={refreshing}
        onRefresh={refresh}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          error ? undefined : items ? (
            <EmptyState
              pose="map"
              title="Nothing here yet"
              text="Start one and invite people to join."
              action={{ title: 'Create activity', onPress: () => router.push('/activity/new') }}
            />
          ) : (
            <ActivityIndicator size="large" />
          )
        }
        // The first one is featured; the rest are compact rows.
        renderItem={({ item, index }) =>
          index === 0 ? (
            <View style={styles.featured}>
              <ActivityCard activity={item} userId={userId} onChanged={load} away={away(item)} />
              {shown.length > 1 && (
                <Text style={styles.section} accessibilityRole="header">
                  {here ? 'Nearby activities' : 'More activities'}
                </Text>
              )}
            </View>
          ) : (
            <ActivityRow activity={item} userId={userId} onChanged={load} away={away(item)} />
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  list: { padding: space.md, gap: space.md, width: '100%', maxWidth: 560, alignSelf: 'center' },
  sticky: {
    paddingHorizontal: space.md,
    paddingBottom: space.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  featured: { gap: space.md },
  section: { fontSize: 18, fontWeight: '800', color: colors.text },
  city: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  cityText: { fontSize: 13, fontWeight: '700', color: colors.text },
  search: {
    minHeight: TOUCH,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.md,
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  hello: { fontSize: 24, fontWeight: '800', color: colors.text },
  // Right padding lets the last pill scroll clear of the fade.
  pills: { gap: space.sm, paddingRight: space.lg },
  pillsWrap: { flex: 1 },
  fade: { position: 'absolute', top: 0, right: 0, bottom: 0 },
  pill: {
    minHeight: TOUCH,
    minWidth: 84,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.md,
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  pillOn: { backgroundColor: colors.primary },
  pillText: { fontSize: 14, fontWeight: '600', color: colors.text },
  pillTextOn: { color: colors.onPrimary },
  filters: { gap: space.sm, width: '100%', maxWidth: 528, alignSelf: 'center' },
  bar: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  filterButton: {
    width: TOUCH,
    height: TOUCH,
    borderRadius: TOUCH / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.line,
  },
  filterOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterPressed: { transform: [{ scale: 0.94 }] },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 4,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
    borderWidth: 2,
    borderColor: colors.background,
  },
  near: { color: colors.muted, fontSize: 13 },
  count: { color: colors.text, fontSize: 11, fontWeight: '800' },
});
