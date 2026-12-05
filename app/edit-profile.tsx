import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator } from 'react-native';

import { Button } from '../components/Button';
import { Field } from '../components/Field';
import { Message } from '../components/Message';
import { Screen } from '../components/Screen';
import { getProfile, updateProfile } from '../lib/profile';
import { useSession } from '../lib/session';

export default function EditProfile() {
  const userId = useSession().session?.user.id;
  const [loaded, setLoaded] = useState(false);
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The form only appears once loaded, so a failed load cannot overwrite the profile.
  const load = useCallback(async () => {
    if (!userId) return;
    setError(null);
    try {
      const p = await getProfile(userId);
      setName(p.full_name);
      setBio(p.bio);
      setLoaded(true);
    } catch {
      setError('Could not load your profile. Check your connection.');
    }
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  async function onSave() {
    if (!userId) return;
    if (!name.trim()) return setError('Enter your name.');
    setBusy(true);
    setError(null);
    try {
      await updateProfile(userId, name.trim(), bio.trim());
      router.back();
    } catch {
      setError('Could not save. Check your connection and try again.');
      setBusy(false);
    }
  }

  return (
    <Screen top>
      {loaded ? (
        <>
          <Field label="Name" value={name} onChangeText={setName} maxLength={80} />
          <Field label="Bio" value={bio} onChangeText={setBio} maxLength={300} multiline />
          <Message text={error} error />
          <Button title="Save" onPress={onSave} loading={busy} />
        </>
      ) : error ? (
        <>
          <Message text={error} error />
          <Button variant="link" title="Retry" onPress={load} />
        </>
      ) : (
        <ActivityIndicator size="large" />
      )}
    </Screen>
  );
}
