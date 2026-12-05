import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '../../components/Button';
import { UserCircle } from '../../components/icons';
import { Message } from '../../components/Message';
import { Screen } from '../../components/Screen';
import { colors } from '../../constants/theme';
import { listMyActivities, statusOf } from '../../lib/activities';
import { isModerator } from '../../lib/moderation';
import { getProfile, type Profile } from '../../lib/profile';
import { useSession } from '../../lib/session';
import { supabase } from '../../lib/supabase';

export default function ProfileScreen() {
  const userId = useSession().session?.user.id;
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [moderator, setModerator] = useState(false);
  const [stats, setStats] = useState<[string, number][] | null>(null);

  const load = useCallback(async () => {
    if (!userId) return;
    try {
      setProfile(await getProfile(userId));
      setError(null);
    } catch {
      setError('Could not load your profile. Check your connection.');
    }
  }, [userId]);

  // Reload after coming back from editing.
  useFocusEffect(
    useCallback(() => {
      load();
      isModerator().then(setModerator);
      if (!userId) return;
      // Real counts only; they are simply left off if loading fails.
      Promise.all([listMyActivities(userId, 'joined'), listMyActivities(userId, 'hosted')])
        .then(([joined, hosted]) => {
          const all = [...new Map([...joined, ...hosted].map((a) => [a.id, a])).values()];
          setStats([
            ['Joined', joined.length],
            ['Hosted', hosted.length],
            ['Upcoming', all.filter((a) => statusOf(a) === 'upcoming').length],
          ]);
        })
        .catch(() => setStats(null));
    }, [load, userId]),
  );

  const openActivity = () => router.push('/my-activity');

  return (
    <Screen top>
      {error && (
        <>
          <Message text={error} error />
          <Button variant="link" title="Retry" onPress={load} />
        </>
      )}
      {profile ? (
        <>
          <Pressable
            style={styles.photo}
            onPress={openActivity}
            accessibilityRole="button"
            accessibilityLabel="Your photo. Opens your activity">
            {profile.avatar_url ? (
              <Image source={{ uri: profile.avatar_url }} style={styles.avatar} />
            ) : (
              <UserCircle size={96} color={colors.muted} weight="fill" />
            )}
          </Pressable>
          <Text style={styles.name} accessibilityRole="header">
            {profile.full_name || 'Add your name'}
          </Text>
          {!!profile.bio && <Text style={styles.bio}>{profile.bio}</Text>}
          {stats && (
            <View style={styles.stats}>
              {stats.map(([label, count]) => (
                <View key={label} style={styles.stat} accessible>
                  <Text style={styles.count}>{count}</Text>
                  <Text style={styles.label}>{label}</Text>
                </View>
              ))}
            </View>
          )}
          <Button title="My activity" onPress={openActivity} />
          {moderator && (
            <Button
              variant="secondary"
              title="Review reports"
              onPress={() => router.push('/moderation')}
            />
          )}
          <Button variant="link" title="Edit profile" onPress={() => router.push('/edit-profile')} />
          <Button variant="link" title="Blocked people" onPress={() => router.push('/blocked')} />
          <Button
            variant="link"
            title="Change password"
            onPress={() => router.push('/change-password')}
          />
        </>
      ) : (
        !error && <ActivityIndicator size="large" />
      )}
      <Button variant="link" title="Sign out" onPress={() => supabase.auth.signOut()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  photo: { alignSelf: 'center' },
  avatar: { width: 96, height: 96, borderRadius: 48 },
  name: { fontSize: 22, fontWeight: '700', textAlign: 'center', color: colors.text },
  stats: { flexDirection: 'row' },
  stat: { flex: 1, alignItems: 'center' },
  count: { fontSize: 20, fontWeight: '800', color: colors.text },
  label: { fontSize: 13, color: colors.muted },
  bio: { fontSize: 16, lineHeight: 24, textAlign: 'center', color: colors.muted },
});
