import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../../components/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ActivityBanner } from '../../components/ActivityBanner';
import { Button } from '../../components/Button';
import {
  ArrowLeft,
  Barbell,
  Bicycle,
  CaretRight,
  ChartBar,
  ChatCircle,
  Clock,
  FlagCheckered,
  MapPin,
  PersonSimpleRun,
} from '../../components/icons';
import { JoinButton } from '../../components/JoinButton';
import { Message } from '../../components/Message';
import { PeopleStack } from '../../components/PeopleStack';
import { ReportSheet } from '../../components/ReportSheet';
import { RouteMap } from '../../components/RouteMap';
import { Screen } from '../../components/Screen';
import { colors, space, TOUCH } from '../../constants/theme';
import {
  type Activity,
  DIFFICULTY_HINT,
  DIFFICULTY_LABEL,
  formatWhen,
  getActivity,
  joinedOf,
  statusOf,
  TYPE_LABEL,
} from '../../lib/activities';
import { parseRoute } from '../../lib/geo';
import { liveWindow } from '../../lib/live';
import { confirmBlock, type ReportTarget } from '../../lib/safety';
import { useSession } from '../../lib/session';

const TYPE_ICON = { run: PersonSimpleRun, ride: Bicycle, workout: Barbell };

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
  const insets = useSafeAreaInsets();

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
    // Padded here so content never scrolls under the phone's status bar.
    <View style={[styles.page, { paddingTop: insets.top }]}>
    <Screen top>
      <View>
        {activity && (
          <ActivityBanner
            type={activity.type}
            live={statusOf(activity) === 'ongoing'}
            joined={joinedOf(activity).length}
          />
        )}
        <Pressable
          style={activity ? styles.backOnBanner : styles.back}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          accessibilityRole="button"
          accessibilityLabel="Back">
          <ArrowLeft size={24} color={colors.text} />
        </Pressable>
      </View>
      {error && (
        <>
          <Message text={error} error />
          <Button variant="link" title="Retry" onPress={load} />
        </>
      )}
      {activity ? (
        <>
          <Text style={styles.title} accessibilityRole="header">
            {activity.title}
          </Text>
          <View style={styles.line}>
            <PeopleStack names={[activity.host?.full_name || '']} />
            <Text style={styles.muted}>By {activity.host?.full_name || 'a member'}</Text>
          </View>
          <Text style={styles.when}>
            {TYPE_LABEL[activity.type]} · {formatWhen(activity.start_at)}
          </Text>
          <View style={styles.stats}>
            {[
              {
                Icon: TYPE_ICON[activity.type],
                label: 'Distance',
                value: activity.distance_km ? `${activity.distance_km} km` : 'Open',
              },
              { Icon: Clock, label: 'Duration', value: duration(activity) },
              { Icon: ChartBar, label: 'Level', value: DIFFICULTY_LABEL[activity.difficulty] },
            ].map(({ Icon, label, value }) => (
              <View
                key={label}
                style={styles.line}
                accessible
                accessibilityLabel={`${label}: ${value}`}>
                <Icon size={20} color={colors.primary} />
                <Text style={styles.stat}>{value}</Text>
              </View>
            ))}
          </View>
          {!!activity.description && <Text style={styles.body}>{activity.description}</Text>}
          <View style={styles.line}>
            <PeopleStack names={joinedOf(activity).map((p) => p.profile?.full_name || '')} />
            {joinedOf(activity).length > 3 && (
              <Text style={styles.more}>+{joinedOf(activity).length - 3}</Text>
            )}
            <Text style={styles.muted}>
              {joinedOf(activity).length} of {activity.max_slots} joined
            </Text>
          </View>
          {userId && !isHost && statusOf(activity) !== 'completed' && (
            <JoinButton
              activity={activity}
              userId={userId}
              onChanged={load}
              allowLeave
              joinLabel="Join activity"
            />
          )}
          {isHost && <Message text="You are hosting this" />}
          <View style={styles.places}>
            {[
              { Icon: MapPin, label: 'Start', value: activity.meetup_name },
              { Icon: FlagCheckered, label: 'Finish', value: activity.finish_name },
            ]
              .filter((place) => place.value)
              .map(({ Icon, label, value }) => (
                <View
                  key={label}
                  style={styles.place}
                  accessible
                  accessibilityLabel={`${label}: ${value}`}>
                  <Icon size={22} color={colors.primary} weight="fill" />
                  <Text style={styles.placeText}>{value}</Text>
                </View>
              ))}
          </View>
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
            <Pressable
              style={styles.chatRow}
              onPress={() => router.push({ pathname: '/chat/[id]', params: { id } })}
              accessibilityRole="button">
              <ChatCircle size={22} color={colors.primary} />
              <Text style={styles.chatText}>Activity chat</Text>
              <CaretRight size={18} color={colors.muted} />
            </Pressable>
          )}
          <Text style={styles.heading} accessibilityRole="header">
            About this activity
          </Text>
          <Text style={styles.muted}>
            {formatWhen(activity.start_at)} to {formatWhen(activity.end_at)}
          </Text>
          {route.length > 0 ? (
            <>
              <RouteMap style={styles.map} route={route} />
              {route.length > 1 && (
                <Text style={styles.muted}>
                  Route sketched by the organizer. Lines do not follow roads.
                </Text>
              )}
              <Button
                variant="secondary"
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
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  back: {
    width: TOUCH,
    height: TOUCH,
    borderRadius: TOUCH / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
  },
  backOnBanner: {
    position: 'absolute',
    top: 12,
    left: 12,
    width: TOUCH,
    height: TOUCH,
    borderRadius: TOUCH / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
  },
  title: { fontSize: 26, fontWeight: '800', color: colors.text },
  heading: { fontSize: 18, fontWeight: '700', color: colors.text },
  body: { fontSize: 16, lineHeight: 24, color: colors.text },
  muted: { fontSize: 14, color: colors.muted },
  when: { fontSize: 15, fontWeight: '600', color: colors.text },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 },
  stat: { fontSize: 15, fontWeight: '700', color: colors.text },
  more: { fontSize: 14, fontWeight: '800', color: colors.text },
  places: { flexDirection: 'row', gap: space.md },
  place: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  placeText: { flex: 1, fontSize: 14, color: colors.text },
  people: { gap: 4 },
  chatRow: {
    minHeight: TOUCH,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: space.md,
    borderRadius: 14,
    backgroundColor: colors.card,
  },
  chatText: { flex: 1, fontSize: 15, fontWeight: '700', color: colors.text },
  map: { height: 260 },
});
