import { useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../components/Text';

import { Button } from '../components/Button';
import { Field, type InputRef } from '../components/Field';
import { Message } from '../components/Message';
import { Ollie } from '../components/Ollie';
import { Screen } from '../components/Screen';
import { APP_NAME } from '../constants/app';
import { colors } from '../constants/theme';
// Facebook login is off until the Meta app can go live. See CLAUDE.md.
// import { signInWithFacebook } from '../lib/auth';
import { requestPasswordReset, signInWithEmail, signUpWithEmail } from '../lib/auth';

export default function Login() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const [signingUp, setSigningUp] = useState(mode === 'signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const emailRef = useRef<InputRef>(null);
  const passwordRef = useRef<InputRef>(null);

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

  function onForgot() {
    run(async () => {
      if (!email.trim()) throw new Error('Enter your email first.');
      await requestPasswordReset(email.trim());
      // Same message whether or not the account exists.
      setNotice('If that email has an account, we sent a reset link. Open it on this phone.');
    });
  }

  return (
    <Screen>
      <View style={styles.hero}>
        <Ollie pose={signingUp ? 'excited' : 'cycling'} size={128} />
        <Text style={styles.title} accessibilityRole="header">
          {signingUp ? `Join ${APP_NAME}` : 'Welcome back!'}
        </Text>
        <Text style={styles.subtitle}>
          {signingUp ? 'Find your people and keep going further.' : "Let's get you moving together."}
        </Text>
      </View>
      {/* <Button title="Continue with Facebook" onPress={() => run(signInWithFacebook)} /> */}
      {signingUp && (
        <Field
          label="Name"
          value={name}
          onChangeText={setName}
          autoComplete="name"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => emailRef.current?.focus()}
        />
      )}
      <Field
        ref={emailRef}
        label="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => passwordRef.current?.focus()}
      />
      <Field
        ref={passwordRef}
        label="Password"
        password
        value={password}
        onChangeText={setPassword}
        autoComplete={signingUp ? 'new-password' : 'current-password'}
        returnKeyType="go"
        onSubmitEditing={() => !busy && onSubmit()}
      />
      <Message text={error} error />
      <Message text={notice} />
      <Button title={signingUp ? 'Create account' : 'Log in'} onPress={onSubmit} loading={busy} />
      {!signingUp && (
        <Button variant="link" title="Forgot password?" onPress={onForgot} disabled={busy} />
      )}
      <Button
        variant="link"
        title={signingUp ? 'I already have an account' : 'Create an account'}
        disabled={busy}
        onPress={() => {
          setSigningUp(!signingUp);
          setError(null);
          setNotice(null);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: 4 },
  title: { fontSize: 28, fontWeight: '800', textAlign: 'center', color: colors.text },
  subtitle: { fontSize: 16, textAlign: 'center', color: colors.muted },
});
