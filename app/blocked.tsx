import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Text } from '../components/Text';

import { Button } from '../components/Button';
import { Message } from '../components/Message';
import { Screen } from '../components/Screen';
import { colors } from '../constants/theme';
import { listBlocked, unblock } from '../lib/safety';
import { useSession } from '../lib/session';

export default function Blocked() {
  const userId = useSession().session?.user.id;
  const [people, setPeople] = useState<Awaited<ReturnType<typeof listBlocked>> | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setPeople(await listBlocked());
      setError(null);
    } catch {
      setError('Could not load. Check your connection.');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function remove(blockedId: string) {
    if (!userId) return;
    try {
      await unblock(userId, blockedId);
      await load();
    } catch {
      setError('Could not unblock. Try again.');
    }
  }

  return (
    <Screen top>
      <Message text={error} error />
      {!people ? (
        error ? (
          <Button variant="link" title="Retry" onPress={load} />
        ) : (
          <ActivityIndicator size="large" />
        )
      ) : people.length === 0 ? (
        <Message text="You have not blocked anyone." />
      ) : (
        people.map((p) => (
          <View key={p.blocked_id} style={styles.row}>
            <Text style={styles.name}>{p.person?.full_name || 'Member'}</Text>
            <Button variant="link" title="Unblock" onPress={() => remove(p.blocked_id)} />
          </View>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  name: { flex: 1, fontSize: 16, color: colors.text },
});
