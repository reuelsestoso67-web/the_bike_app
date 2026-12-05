import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { ActivityCard } from '../../components/ActivityCard';
import { Button } from '../../components/Button';
import { Chips } from '../../components/Chips';
import { Funnel, NavigationArrow } from '../../components/icons';
import { Message } from '../../components/Message';
import { Segmented } from '../../components/Segmented';
import { colors, space, TOUCH } from '../../constants/theme';
import { type Activity, type Filters, listActivities, statusOf } from '../../lib/activities';
import { currentPosition, distanceKm, LocationDenied, type Point } from '../../lib/geo';
import { useSession } from '../../lib/session';

export default function Feed() {
  const userId = useSession().session?.user.id;
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<Filters>({ type: null, difficulty: null, status: null });
  const [items, setItems] = useState<Activity[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const request = useRef(0);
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
    }, [load]),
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

  // Type and level hide behind one button; show how many are active.
  const active = [filters.type, filters.difficulty].filter(Boolean).length;

  return (
    <View style={styles.screen}>
      <FlatList
        data={shown}
        keyExtractor={(a) => a.id}
        refreshing={refreshing}
        onRefresh={refresh}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.filters}>
            <View style={styles.bar}>
              <Segmented
                value={filters.status}
                onChange={(status) => change({ status })}
                options={[
                  { value: null, label: 'All' },
                  { value: 'ongoing', label: 'Ongoing' },
                  { value: 'upcoming', label: 'Upcoming' },
                ]}
              />
              <Pressable
                style={styles.filterButton}
                onPress={toggleNearby}
                disabled={locating}
                accessibilityRole="button"
                accessibilityLabel="Sort by nearest"
                accessibilityState={{ selected: !!here, busy: locating }}>
                {locating ? (
                  <ActivityIndicator color={colors.primary} />
                ) : (
                  <NavigationArrow
                    size={22}
                    color={here ? colors.primary : colors.text}
                    weight={here ? 'fill' : 'regular'}
                  />
                )}
              </Pressable>
              <Pressable
                style={styles.filterButton}
                onPress={() => setShowFilters(!showFilters)}
                accessibilityRole="button"
                accessibilityLabel={`Filters, ${active} active`}
                accessibilityState={{ expanded: showFilters }}>
                <Funnel
                  size={22}
                  color={active ? colors.primary : colors.text}
                  weight={active ? 'fill' : 'regular'}
                />
                {active > 0 && <Text style={styles.count}>{active}</Text>}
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
                  label="Type"
                  value={filters.type}
                  onChange={(type) => change({ type })}
                  options={[
                    { value: null, label: 'Any' },
                    { value: 'run', label: 'Run' },
                    { value: 'ride', label: 'Ride' },
                    { value: 'workout', label: 'Workout' },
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
        }
        ListEmptyComponent={
          error ? undefined : items ? (
            <Message text="No activities match yet. Create one and invite people to join." />
          ) : (
            <ActivityIndicator size="large" />
          )
        }
        renderItem={({ item }) => (
          <ActivityCard
            activity={item}
            userId={userId}
            onChanged={load}
            away={away(item)}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  list: { padding: space.md, gap: space.md, width: '100%', maxWidth: 560, alignSelf: 'center' },
  filters: { gap: space.sm },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: TOUCH,
    minHeight: TOUCH,
    gap: 2,
  },
  near: { color: colors.muted, fontSize: 13 },
  count: { color: colors.primary, fontWeight: '700' },
});
