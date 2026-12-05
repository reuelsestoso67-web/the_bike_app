import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../../components/Text';

import { Button } from '../../components/Button';
import { Barbell, Bicycle, PersonSimpleRun } from '../../components/icons';
import { EmptyState } from '../../components/EmptyState';
import { Message } from '../../components/Message';
import { colors, space } from '../../constants/theme';
import { type Activity, formatWhen, listMyActivities } from '../../lib/activities';
import { latestMessages, type Preview } from '../../lib/chat';
import { useSession } from '../../lib/session';

const ICON = { run: PersonSimpleRun, ride: Bicycle, workout: Barbell };

function ago(iso: string) {
  const minutes = Math.floor((Date.now() - Date.parse(iso)) / 60_000);
  if (minutes < 1) return 'now';
  if (minutes < 60) return `${minutes}m`;
  return minutes < 1440 ? `${Math.floor(minutes / 60)}h` : `${Math.floor(minutes / 1440)}d`;
}

// One chat per activity you host or have joined, latest conversation first.
export default function Chats() {
  const userId = useSession().session?.user.id;
  const [items, setItems] = useState<Activity[] | null>(null);
  const [latest, setLatest] = useState<Record<string, Preview>>({});
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!userId) return;
    try {
      const [hosted, joined] = await Promise.all([
        listMyActivities(userId, 'hosted'),
        listMyActivities(userId, 'joined'),
      ]);
      const all = [...new Map([...hosted, ...joined].map((a) => [a.id, a])).values()];
      const previews = await latestMessages(all.map((a) => a.id));
      const when = (a: Activity) => previews[a.id]?.created_at ?? '';
      all.sort((a, b) => when(b).localeCompare(when(a)) || b.start_at.localeCompare(a.start_at));
      setLatest(previews);
      setItems(all);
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
          <EmptyState
            pose="hi"
            title="No chats yet"
            text="Join or create an activity to chat with the group."
          />
        ) : (
          <ActivityIndicator size="large" />
        )
      }
      renderItem={({ item }) => {
        const Icon = ICON[item.type];
        const last = latest[item.id];
        return (
          <Pressable
            style={styles.row}
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/chat/[id]', params: { id: item.id } })}>
            <View style={styles.circle}>
              <Icon size={26} color={colors.primary} weight="fill" />
            </View>
            <View style={styles.words}>
              <Text style={styles.title} numberOfLines={1}>
                {item.title}
              </Text>
              <Text style={styles.preview} numberOfLines={1}>
                {last
                  ? `${last.author?.full_name?.split(' ')[0] || 'Member'}: ${last.body}`
                  : formatWhen(item.start_at)}
              </Text>
            </View>
            {last && <Text style={styles.preview}>{ago(last.created_at)}</Text>}
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.background },
  list: { padding: space.md, width: '100%', maxWidth: 560, alignSelf: 'center' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderColor: colors.line,
  },
  circle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  words: { flex: 1, gap: 2 },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  preview: { fontSize: 13, color: colors.muted },
});
