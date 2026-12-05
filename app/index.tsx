import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { LoginMethods } from '../components/LoginMethods';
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
    <View style={styles.container}>
      {profile ? (
        <>
          {profile.avatar_url && (
            <Image source={{ uri: profile.avatar_url }} style={styles.avatar} />
          )}
          <Text style={styles.name}>{profile.full_name}</Text>
        </>
      ) : error ? (
        <>
          <Text style={styles.error}>{error}</Text>
          <Pressable onPress={load} accessibilityRole="button">
            <Text style={styles.link}>Retry</Text>
          </Pressable>
        </>
      ) : (
        <ActivityIndicator size="large" />
      )}
      <LoginMethods />
      <Pressable onPress={() => supabase.auth.signOut()} accessibilityRole="button">
        <Text style={styles.link}>Sign out</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 },
  avatar: { width: 96, height: 96, borderRadius: 48 },
  name: { fontSize: 22, fontWeight: '600' },
  error: { color: '#b00020', textAlign: 'center' },
  link: { color: '#1877F2', fontSize: 16, padding: 8 },
});
