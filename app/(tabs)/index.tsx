import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { ActivityCard } from '../../components/ActivityCard';
import { Button } from '../../components/Button';
import { Chips } from '../../components/Chips';
import { Funnel } from '../../components/icons';
import { Message } from '../../components/Message';
import { colors, space, TOUCH } from '../../constants/theme';
import { type Activity, type Filters, listActivities } from '../../lib/activities';
import { useSession } from '../../lib/session';

export default function Feed() {
  const userId = useSession().session?.user.id;
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<Filters>({ type: null, difficulty: null, status: null });
  const [items, setItems] = useState<Activity[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const request = useRef(0);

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
        data={items ?? []}
        keyExtractor={(a) => a.id}
        refreshing={refreshing}
        onRefresh={refresh}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.filters}>
            <View style={styles.bar}>
              <View style={styles.status}>
                <Chips
                  value={filters.status}
                  onChange={(status) => change({ status })}
                  options={[
                    { value: null, label: 'All' },
                    { value: 'ongoing', label: 'Ongoing' },
                    { value: 'upcoming', label: 'Upcoming' },
                  ]}
                />
              </View>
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
          <ActivityCard activity={item} userId={userId} onChanged={load} />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  list: { padding: space.md, gap: space.md, width: '100%', maxWidth: 560, alignSelf: 'center' },
  filters: { gap: space.sm },
  bar: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  status: { flex: 1 },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: TOUCH,
    minHeight: TOUCH,
    gap: 2,
  },
  count: { color: colors.primary, fontWeight: '700' },
});
