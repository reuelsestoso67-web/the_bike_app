import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Linking, StyleSheet, Text, View } from 'react-native';

import { ActivityInfo } from '../../components/ActivityInfo';
import { Badges } from '../../components/Badges';
import { Button } from '../../components/Button';
import { JoinButton } from '../../components/JoinButton';
import { Message } from '../../components/Message';
import { ReportSheet } from '../../components/ReportSheet';
import { RouteMap } from '../../components/RouteMap';
import { Screen } from '../../components/Screen';
import { colors } from '../../constants/theme';
import {
  type Activity,
  DIFFICULTY_HINT,
  DIFFICULTY_LABEL,
  formatWhen,
  getActivity,
  joinedOf,
  statusOf,
} from '../../lib/activities';
import { parseRoute } from '../../lib/geo';
import { liveWindow } from '../../lib/live';
import { confirmBlock, type ReportTarget } from '../../lib/safety';
import { useSession } from '../../lib/session';

function duration(a: Activity) {
  const minutes = Math.round((Date.parse(a.end_at) - Date.parse(a.start_at)) / 60_000);
  const hours = Math.floor(minutes / 60);
  return [hours && `${hours}h`, minutes % 60 && `${minutes % 60}m`].filter(Boolean).join(' ');
}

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

  const route = parseRoute(activity?.route);
  const [report, setReport] = useState<ReportTarget | null>(null);
  const isHost = activity?.host_id === userId;
  const inChat = !!activity && (isHost || joinedOf(activity).some((p) => p.user_id === userId));

  return (
    <Screen
      top
      // Pinned, so joining never needs a scroll. Hosts and ended activities have no action.
      footer={
        activity && userId && !isHost && statusOf(activity) !== 'completed' ? (
          <JoinButton activity={activity} userId={userId} onChanged={load} allowLeave />
        ) : undefined
      }>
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
          <View style={styles.stats}>
            {[
              ['Distance', activity.distance_km ? `${activity.distance_km} km` : 'Open'],
              ['Duration', duration(activity)],
              ['Level', DIFFICULTY_LABEL[activity.difficulty]],
            ].map(([label, value]) => (
              <View
                key={label}
                style={styles.stat}
                accessible
                accessibilityLabel={`${label}: ${value}`}>
                <Text style={styles.statValue}>{value}</Text>
                <Text style={styles.muted}>{label}</Text>
              </View>
            ))}
          </View>
          <ActivityInfo activity={activity} />
          <Text style={styles.muted}>Ends {formatWhen(activity.end_at)}</Text>
          {route.length > 0 ? (
            <>
              <RouteMap style={styles.map} route={route} />
              {route.length > 1 && (
                <Text style={styles.muted}>
                  Route sketched by the organizer. Lines do not follow roads.
                </Text>
              )}
              <Button
                variant="link"
                title="Directions to start"
                onPress={() =>
                  Linking.openURL(
                    `https://www.google.com/maps/dir/?api=1&destination=${route[0][0]},${route[0][1]}`,
                  ).catch(() => setError('Could not open Maps.'))
                }
              />
            </>
          ) : (
            <Text style={styles.muted}>The organizer has not pinned a map route.</Text>
          )}
          <Text style={styles.body}>
            Intensity: {DIFFICULTY_HINT[activity.type][activity.difficulty]}
          </Text>
          {activity.no_drop && <Text style={styles.body}>No-drop ride: nobody is left behind.</Text>}
          {!!activity.description && <Text style={styles.body}>{activity.description}</Text>}
          {isHost && <Message text="You are hosting this" />}
          {inChat && liveWindow(activity) === 'open' && (
            <Button
              title="Live map"
              onPress={() => router.push({ pathname: '/track/[id]', params: { id } })}
            />
          )}
          {inChat && liveWindow(activity) === 'early' && (
            <Text style={styles.muted}>The live map opens 30 minutes before the start.</Text>
          )}
          {inChat && (
            <Button
              title="Group chat"
              onPress={() => router.push({ pathname: '/chat/[id]', params: { id } })}
            />
          )}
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
          {userId && !isHost && (
            <>
              <Button
                variant="link"
                title="Report activity"
                onPress={() => setReport({ workout_id: activity.id })}
              />
              <Button
                variant="link"
                title="Block organizer"
                onPress={() =>
                  confirmBlock(
                    userId,
                    { id: activity.host_id, name: activity.host?.full_name || 'this organizer' },
                    () => router.replace('/'),
                  )
                }
              />
              <ReportSheet userId={userId} target={report} onClose={() => setReport(null)} />
            </>
          )}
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
  stats: { flexDirection: 'row', gap: 8 },
  stat: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  statValue: { fontSize: 17, fontWeight: '800', color: colors.text },
  map: { height: 260 },
});
