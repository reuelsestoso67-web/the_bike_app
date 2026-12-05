import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { ActivityInfo } from '../../components/ActivityInfo';
import { Badges } from '../../components/Badges';
import { Button } from '../../components/Button';
import { JoinButton } from '../../components/JoinButton';
import { Message } from '../../components/Message';
import { Screen } from '../../components/Screen';
import { colors } from '../../constants/theme';
import {
  type Activity,
  DIFFICULTY_HINT,
  formatWhen,
  getActivity,
  joinedOf,
} from '../../lib/activities';
import { useSession } from '../../lib/session';

export default function ActivityDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const userId = useSession().session?.user.id;
  const [activity, setActivity] = useState<Activity | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setActivity(await getActivity(id));
      setError(null);
    } catch {
      setError('Could not load this activity.');
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return (
    <Screen top>
      {error && (
        <>
          <Message text={error} error />
          <Button variant="link" title="Retry" onPress={load} />
        </>
      )}
      {activity ? (
        <>
          <Badges activity={activity} />
          <Text style={styles.title} accessibilityRole="header">
            {activity.title}
          </Text>
          <Text style={styles.muted}>Hosted by {activity.host?.full_name || 'a member'}</Text>
          <ActivityInfo activity={activity} />
          <Text style={styles.muted}>Ends {formatWhen(activity.end_at)}</Text>
          <Text style={styles.body}>
            Intensity: {DIFFICULTY_HINT[activity.type][activity.difficulty]}
          </Text>
          {activity.no_drop && <Text style={styles.body}>No-drop ride: nobody is left behind.</Text>}
          {!!activity.description && <Text style={styles.body}>{activity.description}</Text>}
          {userId && <JoinButton activity={activity} userId={userId} onChanged={load} allowLeave />}
          <View style={styles.people}>
            <Text style={styles.heading} accessibilityRole="header">
              Who&apos;s joining
            </Text>
            {joinedOf(activity).length === 0 && <Text style={styles.muted}>No one yet.</Text>}
            {joinedOf(activity).map((p) => (
              <Text key={p.user_id} style={styles.body}>
                {p.profile?.full_name || 'A member'}
              </Text>
            ))}
          </View>
        </>
      ) : (
        !error && <ActivityIndicator size="large" />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 24, fontWeight: '700', color: colors.text },
  heading: { fontSize: 18, fontWeight: '700', color: colors.text },
  body: { fontSize: 16, lineHeight: 24, color: colors.text },
  muted: { fontSize: 14, color: colors.muted },
  people: { gap: 4 },
});
