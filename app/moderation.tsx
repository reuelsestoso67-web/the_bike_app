import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, View } from 'react-native';
import { Text } from '../components/Text';

import { Button } from '../components/Button';
import { Message } from '../components/Message';
import { Screen } from '../components/Screen';
import { colors, radius, space } from '../constants/theme';
import { formatWhen } from '../lib/activities';
import { listReports, type ModAction, type OpenReport, resolveReport } from '../lib/moderation';

export default function Moderation() {
  const [reports, setReports] = useState<OpenReport[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setReports(await listReports());
      setError(null);
    } catch {
      setError('Could not load reports. Check your connection.');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function run(id: string, action: ModAction) {
    setBusy(id);
    try {
      await resolveReport(id, action);
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(null);
  }

  // Actions that affect someone else ask first.
  function confirm(title: string, detail: string, id: string, action: ModAction) {
    Alert.alert(title, detail, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Confirm', style: 'destructive', onPress: () => run(id, action) },
    ]);
  }

  return (
    <Screen top>
      <Message text={error} error />
      {!reports ? (
        error ? (
          <Button variant="link" title="Retry" onPress={load} />
        ) : (
          <ActivityIndicator size="large" />
        )
      ) : reports.length === 0 ? (
        <Message text="No open reports." />
      ) : (
        reports.map((r) => {
          const what = r.message_body !== null ? 'message' : 'activity';
          const who = r.reported_name || 'this member';
          return (
            <View key={r.id} style={styles.card}>
              <Text style={styles.reason}>
                {r.reason} · reported {what}
              </Text>
              <Text style={styles.body}>
                {r.message_body !== null
                  ? `“${r.message_body}”`
                  : r.workout_title || 'Activity no longer exists'}
              </Text>
              <Text style={styles.muted}>
                By {who}
                {'\n'}Reported by {r.reporter_name || 'a member'}, {formatWhen(r.created_at)}
              </Text>
              {busy === r.id ? (
                <ActivityIndicator />
              ) : (
                <>
                  <Button
                    variant="secondary"
                    title={`Hide ${what}`}
                    disabled={!!busy}
                    onPress={() =>
                      confirm(`Hide this ${what}?`, 'Nobody will see it.', r.id, 'hide')
                    }
                  />
                  <Button
                    variant="secondary"
                    title="Suspend account"
                    disabled={!!busy}
                    onPress={() =>
                      confirm(
                        `Suspend ${who}?`,
                        'They can no longer post, join, chat or share location. Their upcoming activities are hidden.',
                        r.id,
                        'suspend',
                      )
                    }
                  />
                  <Button
                    variant="link"
                    title="Dismiss report"
                    disabled={!!busy}
                    onPress={() => run(r.id, 'dismiss')}
                  />
                </>
              )}
            </View>
          );
        })
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: space.md,
    gap: space.sm,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: colors.line,
    borderRadius: radius.card,
    backgroundColor: colors.card,
  },
  reason: { fontSize: 13, fontWeight: '800', color: colors.danger, textTransform: 'uppercase' },
  body: { fontSize: 16, lineHeight: 24, color: colors.text },
  muted: { fontSize: 13, color: colors.muted },
});
