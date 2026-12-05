import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text } from 'react-native';

import { Button } from '../components/Button';
import { Message } from '../components/Message';
import { Screen } from '../components/Screen';
import { LoginMethods } from '../components/LoginMethods';
import { colors } from '../constants/theme';
import { useSession } from '../lib/session';
import { supabase } from '../lib/supabase';

type Profile = { full_name: string; avatar_url: string | null };

export default function ProfileScreen() {
  const { session } = useSession();
  const userId = session?.user.id;
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!userId) return;
    setError(null);
    const { data, error } = await supabase
      .from('profiles')
      .select('full_name, avatar_url')
      .eq('id', userId)
      .single();
    if (error) setError('Could not load your profile. Check your connection.');
    else setProfile(data);
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  // An email account that connects Facebook later has no photo yet.
  const facebookAvatar: string | undefined = session?.user.user_metadata.avatar_url;
  useEffect(() => {
    if (!userId || !profile || profile.avatar_url || !facebookAvatar) return;
    supabase
      .from('profiles')
      .update({ avatar_url: facebookAvatar })
      .eq('id', userId)
      .then(({ error }) => {
        if (!error) setProfile({ ...profile, avatar_url: facebookAvatar });
      });
  }, [userId, profile, facebookAvatar]);

  return (
    <Screen>
      {profile ? (
        <>
          {profile.avatar_url && (
            <Image
              source={{ uri: profile.avatar_url }}
              style={styles.avatar}
              accessibilityLabel="Profile photo"
            />
          )}
          <Text style={styles.name}>{profile.full_name}</Text>
        </>
      ) : error ? (
        <>
          <Message text={error} error />
          <Button variant="link" title="Retry" onPress={load} />
        </>
      ) : (
        <ActivityIndicator size="large" />
      )}
      <LoginMethods />
      <Button variant="link" title="Sign out" onPress={() => supabase.auth.signOut()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  avatar: { width: 96, height: 96, borderRadius: 48, alignSelf: 'center' },
  name: { fontSize: 22, fontWeight: '600', textAlign: 'center', color: colors.text },
});
