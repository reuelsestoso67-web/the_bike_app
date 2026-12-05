import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

// Facebook is off for now: restore the commented lines to bring it back.
// import { connectFacebook } from '../lib/auth';
// import { useSession } from '../lib/session';
import { setPassword } from '../lib/auth';

export function LoginMethods() {
  // const { session } = useSession();
  // const hasFacebook = session?.user.identities?.some((i) => i.provider === 'facebook');
  const [password, setPasswordText] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setMessage(null);
    try {
      await action();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.container}>
      {/* {hasFacebook ? (
        <Text>Facebook connected</Text>
      ) : (
        <Pressable onPress={() => run(connectFacebook)} disabled={busy} accessibilityRole="button">
          <Text style={styles.link}>Connect Facebook</Text>
        </Pressable>
      )} */}
      <TextInput
        style={styles.input}
        placeholder="New password"
        value={password}
        onChangeText={setPasswordText}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
      />
      <Pressable
        disabled={busy || !password}
        accessibilityRole="button"
        onPress={() =>
          run(async () => {
            await setPassword(password);
            setPasswordText('');
            setMessage('Password saved.');
          })
        }>
        <Text style={styles.link}>Change password</Text>
      </Pressable>
      {message && <Text style={styles.message}>{message}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignSelf: 'stretch', alignItems: 'center', gap: 8 },
  input: {
    alignSelf: 'stretch',
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  link: { color: '#1877F2', fontSize: 16, padding: 8 },
  message: { textAlign: 'center' },
});
