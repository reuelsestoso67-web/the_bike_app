import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator } from 'react-native';

import { Button } from '../components/Button';
import { Field } from '../components/Field';
import { Message } from '../components/Message';
import { Screen } from '../components/Screen';
import { exchangeCode, setPassword } from '../lib/auth';

const BAD_LINK = 'This reset link is invalid or expired. Request a new one on this phone.';

export default function ResetPassword() {
  const { code } = useLocalSearchParams<{ code?: string }>();
  const [ready, setReady] = useState(false);
  const [password, setPasswordText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Without a code from the email link, nobody gets the form.
    if (!code) {
      setError(BAD_LINK);
      return;
    }
    exchangeCode(code).then(
      () => {
        setError(null);
        setReady(true);
      },
      () => setError(BAD_LINK),
    );
  }, [code]);

  async function onSave() {
    setBusy(true);
    setError(null);
    try {
      await setPassword(password);
      router.replace('/');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save your password.');
      setBusy(false);
    }
  }

  return (
    <Screen>
      {ready ? (
        <>
          <Field
            label="New password"
            password
            value={password}
            onChangeText={setPasswordText}
            autoComplete="new-password"
            returnKeyType="done"
            onSubmitEditing={() => password && !busy && onSave()}
          />
          <Message text={error} error />
          <Button title="Save password" onPress={onSave} loading={busy} disabled={!password} />
        </>
      ) : error ? (
        <>
          <Message text={error} error />
          <Button variant="link" title="Go back" onPress={() => router.replace('/')} />
        </>
      ) : (
        <ActivityIndicator size="large" />
      )}
    </Screen>
  );
}
