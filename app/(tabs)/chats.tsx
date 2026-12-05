import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text } from 'react-native';

import { Button } from '../../components/Button';
import { Message } from '../../components/Message';
import { colors, space, TOUCH } from '../../constants/theme';
import { type Activity, formatWhen, listMyActivities } from '../../lib/activities';
import { useSession } from '../../lib/session';

// One chat per activity you host or have joined.
export default function Chats() {
  const userId = useSession().session?.user.id;
  const [items, setItems] = useState<Activity[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!userId) return;
    try {
      const [hosted, joined] = await Promise.all([
        listMyActivities(userId, 'hosted'),
        listMyActivities(userId, 'joined'),
      ]);
      const all = new Map([...hosted, ...joined].map((a) => [a.id, a]));
      setItems([...all.values()].sort((a, b) => b.start_at.localeCompare(a.start_at)));
      setError(null);
    } catch {
      setError('Could not load your chats. Check your connection.');
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return (
    <FlatList
      style={styles.screen}
      data={items ?? []}
      keyExtractor={(a) => a.id}
      ListHeaderComponent={
        error ? (
          <>
            <Message text={error} error />
            <Button variant="link" title="Retry" onPress={load} />
          </>
        ) : undefined
      }
      contentContainerStyle={styles.list}
      ListEmptyComponent={
        error ? undefined : items ? (
          <Message text="Join or create an activity to start chatting." />
        ) : (
          <ActivityIndicator size="large" />
        )
      }
      renderItem={({ item }) => (
        <Pressable
          style={styles.row}
          accessibilityRole="button"
          onPress={() => router.push({ pathname: '/chat/[id]', params: { id: item.id } })}>
          <Text style={styles.title} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={styles.when}>{formatWhen(item.start_at)}</Text>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.background },
  list: { padding: space.md, gap: space.sm, width: '100%', maxWidth: 560, alignSelf: 'center' },
  row: {
    minHeight: TOUCH,
    padding: space.md,
    borderRadius: 12,
    backgroundColor: colors.surface,
    gap: 4,
  },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  when: { fontSize: 13, color: colors.muted },
});
