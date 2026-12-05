import { router } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import { Button } from '../components/Button';
import { Field } from '../components/Field';
import { Message } from '../components/Message';
import { Screen } from '../components/Screen';
import { setPassword } from '../lib/auth';

export default function ChangePassword() {
  const [password, setPasswordText] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSave() {
    if (password !== confirm) return setError('The passwords do not match.');
    setBusy(true);
    setError(null);
    try {
      await setPassword(password);
      Alert.alert('Password changed');
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not change your password.');
      setBusy(false);
    }
  }

  return (
    <Screen top>
      <Field
        label="New password"
        password
        value={password}
        onChangeText={setPasswordText}
        autoComplete="new-password"
      />
      <Field
        label="Confirm new password"
        password
        value={confirm}
        onChangeText={setConfirm}
        autoComplete="new-password"
      />
      <Message text={error} error />
      <Button title="Save password" onPress={onSave} loading={busy} disabled={!password} />
    </Screen>
  );
}
