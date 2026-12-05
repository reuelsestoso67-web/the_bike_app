import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { APP_NAME } from '../constants/app';
// Facebook login is off until the Meta app can go live. See CLAUDE.md.
// import { signInWithFacebook } from '../lib/auth';
import { signInWithEmail, signUpWithEmail } from '../lib/auth';

export default function Login() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [signingUp, setSigningUp] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Login failed.');
    } finally {
      setBusy(false);
    }
  }

  function onSubmit() {
    run(async () => {
      if (!email.trim() || !password || (signingUp && !name.trim())) {
        throw new Error('Please fill in all fields.');
      }
      if (!signingUp) return signInWithEmail(email.trim(), password);
      if (await signUpWithEmail(name.trim(), email.trim(), password)) {
        // Supabase sends nothing if the email already has an account.
        setNotice(
          'Check your email and open the link on this phone. No email? You may already have an account: try logging in.',
        );
      }
    });
  }

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>{APP_NAME}</Text>
      <Text style={styles.subtitle}>Join group runs and rides.</Text>
      {/* <Pressable
        style={styles.button}
        onPress={() => run(signInWithFacebook)}
        disabled={busy}
        accessibilityRole="button">
        <Text style={styles.buttonText}>Continue with Facebook</Text>
      </Pressable>
      <Text style={styles.or}>or</Text> */}
      {signingUp && (
        <TextInput
          style={styles.input}
          placeholder="Name"
          value={name}
          onChangeText={setName}
          autoComplete="name"
        />
      )}
      <TextInput
        style={styles.input}
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
      />
      <TextInput
        style={styles.input}
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
        autoComplete={signingUp ? 'new-password' : 'current-password'}
      />
      <Pressable style={styles.button} onPress={onSubmit} disabled={busy} accessibilityRole="button">
        <Text style={styles.buttonText}>{signingUp ? 'Create account' : 'Log in'}</Text>
      </Pressable>
      <Pressable onPress={() => setSigningUp(!signingUp)} accessibilityRole="button">
        <Text style={styles.toggle}>
          {signingUp ? 'I already have an account' : 'Create an account'}
        </Text>
      </Pressable>
      {busy && <ActivityIndicator />}
      {notice && <Text style={styles.notice}>{notice}</Text>}
      {error && <Text style={styles.error}>{error}</Text>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 12 },
  title: { fontSize: 32, fontWeight: '700', textAlign: 'center' },
  subtitle: { fontSize: 16, textAlign: 'center', marginBottom: 24 },
  button: { backgroundColor: '#1877F2', borderRadius: 8, padding: 16, alignItems: 'center' },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  or: { textAlign: 'center', color: '#666' },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12, fontSize: 16 },
  toggle: { color: '#1877F2', textAlign: 'center', padding: 8 },
  notice: { textAlign: 'center' },
  error: { color: '#b00020', textAlign: 'center' },
});
