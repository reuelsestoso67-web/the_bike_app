import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ActivityRow } from '../components/ActivityRow';
import { Button } from '../components/Button';
import { Chips } from '../components/Chips';
import { EmptyState } from '../components/EmptyState';
import { Message } from '../components/Message';
import { colors, space } from '../constants/theme';
import { type Activity, listMyActivities } from '../lib/activities';
import { useSession } from '../lib/session';

export default function MyActivity() {
  const userId = useSession().session?.user.id;
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<'hosted' | 'joined'>('hosted');
  const [items, setItems] = useState<Activity[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const request = useRef(0);

  const load = useCallback(async () => {
    if (!userId) return;
    const current = ++request.current;
    try {
      const data = await listMyActivities(userId, tab);
      if (current !== request.current) return;
      setItems(data);
      setError(null);
    } catch {
      if (current === request.current) setError('Could not load. Check your connection.');
    }
  }, [userId, tab]);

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
      contentContainerStyle={[styles.list, { paddingBottom: space.lg + insets.bottom }]}
      ListHeaderComponent={
        <View>
          <Chips
            value={tab}
            onChange={(next) => {
              if (next === tab) return;
              setItems(null);
              setError(null);
              setTab(next);
            }}
            options={[
              { value: 'hosted', label: 'My posts' },
              { value: 'joined', label: 'Joined' },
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
          <EmptyState
            pose={tab === 'hosted' ? 'thinking' : 'takeBreak'}
            title={tab === 'hosted' ? 'You have not posted yet' : 'You have not joined yet'}
          />
        ) : (
          <ActivityIndicator size="large" />
        )
      }
      renderItem={({ item }) => <ActivityRow activity={item} userId={userId} onChanged={load} />}
    />
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.background },
  list: { padding: space.md, gap: space.md, width: '100%', maxWidth: 560, alignSelf: 'center' },
});
