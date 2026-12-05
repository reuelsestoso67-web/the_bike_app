import { Link, router, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ActivityInfo } from '../components/ActivityInfo';
import { Badges } from '../components/Badges';
import { Button } from '../components/Button';
import { Chips } from '../components/Chips';
import { Plus, UserCircle } from '../components/icons';
import { JoinButton } from '../components/JoinButton';
import { Message } from '../components/Message';
import { colors, space, TOUCH } from '../constants/theme';
import { type Activity, type Filters, listActivities } from '../lib/activities';
import { useSession } from '../lib/session';

export default function Feed() {
  const userId = useSession().session?.user.id;
  const insets = useSafeAreaInsets();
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

  return (
    <View style={styles.screen}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable
              onPress={() => router.push('/profile')}
              style={styles.headerButton}
              accessibilityRole="button"
              accessibilityLabel="Your profile">
              <UserCircle size={28} color={colors.text} />
            </Pressable>
          ),
        }}
      />
      <FlatList
        data={items ?? []}
        keyExtractor={(a) => a.id}
        refreshing={refreshing}
        onRefresh={refresh}
        contentContainerStyle={[styles.list, { paddingBottom: 96 + insets.bottom }]}
        ListHeaderComponent={
          <View style={styles.filters}>
            <Chips
              value={filters.status}
              onChange={(status) => change({ status })}
              options={[
                { value: null, label: 'All' },
                { value: 'ongoing', label: 'Ongoing' },
                { value: 'upcoming', label: 'Upcoming' },
              ]}
            />
            <Chips
              value={filters.type}
              onChange={(type) => change({ type })}
              options={[
                { value: null, label: 'Any type' },
                { value: 'run', label: 'Run' },
                { value: 'ride', label: 'Ride' },
                { value: 'workout', label: 'Workout' },
              ]}
            />
            <Chips
              value={filters.difficulty}
              onChange={(difficulty) => change({ difficulty })}
              options={[
                { value: null, label: 'Any level' },
                { value: 'easy', label: 'Easy' },
                { value: 'moderate', label: 'Moderate' },
                { value: 'hard', label: 'Hard' },
              ]}
            />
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
          <View style={styles.card}>
            <Link href={{ pathname: '/activity/[id]', params: { id: item.id } }} asChild>
              <Pressable style={styles.cardBody} accessibilityRole="link">
                <Badges activity={item} />
                <Text style={styles.title}>{item.title}</Text>
                <Text style={styles.host}>Hosted by {item.host?.full_name || 'a member'}</Text>
                <ActivityInfo activity={item} />
              </Pressable>
            </Link>
            {userId && <JoinButton activity={item} userId={userId} onChanged={load} />}
          </View>
        )}
      />
      <Pressable
        style={[styles.fab, { bottom: space.lg + insets.bottom }]}
        onPress={() => router.push('/activity/new')}
        accessibilityRole="button"
        accessibilityLabel="Create activity">
        <Plus size={20} color={colors.onPrimary} weight="bold" />
        <Text style={styles.fabText}>Create</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  headerButton: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' },
  list: { padding: space.md, gap: space.md, width: '100%', maxWidth: 560, alignSelf: 'center' },
  filters: { gap: space.sm },
  card: {
    borderWidth: 1,
    borderColor: colors.surface,
    borderRadius: 12,
    padding: space.md,
    gap: space.sm,
  },
  cardBody: { gap: space.sm },
  title: { fontSize: 18, fontWeight: '700', color: colors.text },
  host: { color: colors.muted, fontSize: 14 },
  fab: {
    position: 'absolute',
    right: space.md,
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.lg,
    borderRadius: 28,
    backgroundColor: colors.primary,
    elevation: 4,
  },
  fabText: { color: colors.onPrimary, fontSize: 16, fontWeight: '600' },
});
