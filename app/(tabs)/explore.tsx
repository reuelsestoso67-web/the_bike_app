import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { Text } from '../../components/Text';
import { useKeyboardState } from 'react-native-keyboard-controller';
import { Marker } from 'react-native-maps';

import { ActivityRow } from '../../components/ActivityRow';
import { Chips } from '../../components/Chips';
import { Field } from '../../components/Field';
import { EmptyState } from '../../components/EmptyState';
import { Message } from '../../components/Message';
import { PeopleStack } from '../../components/PeopleStack';
import { RouteMap } from '../../components/RouteMap';
import { colors, space } from '../../constants/theme';
import { type Activity, type ActivityType, listActivities, search } from '../../lib/activities';
import { toLatLng } from '../../lib/geo';
import { useSession } from '../../lib/session';

type Results = Awaited<ReturnType<typeof search>>;

export default function Explore() {
  const userId = useSession().session?.user.id;
  const keyboard = useKeyboardState((k) => (k.isVisible ? k.height : 0));
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Results | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Bumped after joining, to fetch the same search again.
  const [version, setVersion] = useState(0);
  const text = query.trim();
  const browsing = text.length < 2;
  const [type, setType] = useState<ActivityType | null>(null);
  const [upcoming, setUpcoming] = useState<Activity[] | null>(null);

  const browse = useCallback(async () => {
    try {
      setUpcoming(await listActivities({ type, difficulty: null, status: null }));
      setError(null);
    } catch {
      setError('Could not load activities. Check your connection.');
    }
  }, [type]);

  useFocusEffect(
    useCallback(() => {
      browse();
    }, [browse]),
  );
  const pinned = (upcoming ?? []).filter((a) => a.meetup_lat != null && a.meetup_lng != null);

  useEffect(() => {
    setResults(null);
  }, [text]);

  useEffect(() => {
    setError(null);
    setBusy(false);
    if (text.length < 2) return;
    let current = true;
    setBusy(true);
    // Wait for a pause in typing before searching.
    const timer = setTimeout(async () => {
      try {
        const found = await search(text);
        if (current) setResults(found);
      } catch {
        if (current) setError('Search failed. Check your connection.');
      }
      if (current) setBusy(false);
    }, 400);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [text, version]);

  const nothing = results && !results.people.length && !results.activities.length;

  return (
    <View style={styles.screen}>
      <View style={styles.top}>
        <Field
          label="Search activities, places and people"
          value={query}
          onChangeText={setQuery}
          autoCorrect={false}
          returnKeyType="search"
          maxLength={60}
        />
      </View>
      <FlatList
        data={browsing ? (upcoming ?? []) : (results?.activities ?? [])}
        keyExtractor={(a) => a.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        // Lets the last result scroll above the keyboard.
        contentContainerStyle={[styles.list, { paddingBottom: space.md + keyboard }]}
        ListHeaderComponent={
          <View style={styles.header}>
            {browsing && (
              <>
                {/* Hidden while typing, to leave room above the keyboard. */}
                {!keyboard && (
                  <RouteMap style={styles.map} route={[]}>
                    {pinned.map((a) => (
                      <Marker
                        key={a.id}
                        coordinate={toLatLng([a.meetup_lat!, a.meetup_lng!])}
                        title={a.title}
                        description="Tap to open"
                        pinColor="green"
                        onCalloutPress={() =>
                          router.push({ pathname: '/activity/[id]', params: { id: a.id } })
                        }
                      />
                    ))}
                  </RouteMap>
                )}
                <Chips
                  value={type}
                  onChange={(next) => {
                    setUpcoming(null);
                    setType(next);
                  }}
                  options={[
                    { value: null, label: 'All' },
                    { value: 'ride', label: 'Ride' },
                    { value: 'run', label: 'Run' },
                    { value: 'workout', label: 'Workout' },
                  ]}
                />
                <Text style={styles.heading} accessibilityRole="header">
                  Activities
                </Text>
                {!upcoming && !error && <ActivityIndicator size="large" />}
                {upcoming?.length === 0 && (
                  <EmptyState pose="sleeping" title="Nothing coming up yet" text="Be the first to post a run or ride." />
                )}
              </>
            )}
            {busy && <ActivityIndicator size="large" />}
            <Message text={error} error />
            {nothing && (
              <EmptyState pose="thinking" title={`Nothing matches "${text}"`} text="Try another word or place." />
            )}
            {!browsing && !!results?.people.length && (
              <>
                <Text style={styles.heading} accessibilityRole="header">
                  People
                </Text>
                {results.people.map((p) => (
                  <View key={p.id} style={styles.person}>
                    <PeopleStack names={[p.full_name]} />
                    <View style={styles.words}>
                      <Text style={styles.name}>{p.full_name || 'A member'}</Text>
                      {!!p.bio && (
                        <Text style={styles.bio} numberOfLines={2}>
                          {p.bio}
                        </Text>
                      )}
                    </View>
                  </View>
                ))}
              </>
            )}
            {!browsing && !!results?.activities.length && (
              <Text style={styles.heading} accessibilityRole="header">
                Activities
              </Text>
            )}
          </View>
        }
        renderItem={({ item }) => (
          <ActivityRow
            activity={item}
            userId={userId}
            onChanged={() => (browsing ? browse() : setVersion((v) => v + 1))}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  top: { paddingHorizontal: space.md, paddingTop: space.sm, width: '100%', maxWidth: 560, alignSelf: 'center' },
  list: { padding: space.md, gap: space.md, width: '100%', maxWidth: 560, alignSelf: 'center' },
  header: { gap: space.sm },
  map: { height: 220, borderRadius: 18 },
  heading: { fontSize: 18, fontWeight: '800', color: colors.text },
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 14,
    backgroundColor: colors.card,
  },
  words: { flex: 1 },
  name: { fontSize: 16, fontWeight: '700', color: colors.text },
  bio: { fontSize: 13, color: colors.muted },
});
