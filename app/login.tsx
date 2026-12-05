import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../components/Button';
import { ArrowLeft } from '../components/icons';
import { Field, type InputRef } from '../components/Field';
import { Message } from '../components/Message';
import { Ollie } from '../components/Ollie';
import { Scenery } from '../components/Scenery';
import { Screen } from '../components/Screen';
import { Text } from '../components/Text';
import { APP_NAME } from '../constants/app';
import { colors, space, TOUCH } from '../constants/theme';
// Facebook login is off until the Meta app can go live. See CLAUDE.md.
// import { signInWithFacebook } from '../lib/auth';
import { requestPasswordReset, signInWithEmail, signUpWithEmail } from '../lib/auth';

export default function Login() {
  const insets = useSafeAreaInsets();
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

  function switchMode() {
    setSigningUp(!signingUp);
    setError(null);
    setNotice(null);
  }

  const hero = (
    <View style={[styles.hero, { height: insets.top + 330 }]}>
      <Scenery />
      <Pressable
        style={[styles.back, { top: insets.top + space.sm }]}
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/welcome'))}
        accessibilityRole="button"
        accessibilityLabel="Back">
        <ArrowLeft size={22} color={colors.text} weight="bold" />
      </Pressable>
      <View style={[styles.words, { top: insets.top + space.sm + TOUCH + space.sm }]}>
        <Text style={styles.title} accessibilityRole="header">
          {signingUp ? `Join ${APP_NAME}!` : 'Welcome back!'}
        </Text>
        <Text style={styles.subtitle}>
          {signingUp ? 'Find your people. Go further.' : "Let's get you moving together."}
        </Text>
      </View>
      {/* Keyed so Ollie pops in again when the mode changes. */}
      <Animated.View
        key={signingUp ? 'up' : 'in'}
        entering={ZoomIn.springify().damping(13)}
        style={styles.ollie}>
        <Ollie pose={signingUp ? 'running' : 'cycling'} size={150} />
      </Animated.View>
    </View>
  );

  return (
    <Screen hero={hero}>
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
      {!signingUp && (
        <View style={styles.forgot}>
          <Button variant="link" title="Forgot password?" onPress={onForgot} disabled={busy} />
        </View>
      )}
      <Message text={error} error />
      <Message text={notice} />
      <Button title={signingUp ? 'Create account' : 'Log in'} onPress={onSubmit} loading={busy} />
      <View style={styles.or} accessible={false} importantForAccessibility="no-hide-descendants">
        <View style={styles.line} />
        <Text style={styles.orText}>or</Text>
        <View style={styles.line} />
      </View>
      <Button
        variant="secondary"
        title={signingUp ? 'I have an account' : 'Create account'}
        disabled={busy}
        onPress={switchMode}
      />
      <Text style={styles.footnote}>
        {signingUp
          ? 'Use your real name so your group knows who is joining.'
          : 'New here? Create an account in under a minute.'}
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { width: '100%', marginBottom: space.sm, overflow: 'hidden' },
  back: {
    position: 'absolute',
    left: space.md,
    width: TOUCH,
    height: TOUCH,
    borderRadius: TOUCH / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.line,
  },
  words: { position: 'absolute', left: space.lg, right: space.lg, gap: 2 },
  title: { fontSize: 30, fontWeight: '800', color: colors.text },
  subtitle: { fontSize: 16, fontWeight: '600', color: colors.muted },
  ollie: { position: 'absolute', bottom: 22, alignSelf: 'center' },
  forgot: { alignSelf: 'flex-end', marginTop: -8 },
  or: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  line: { flex: 1, height: 2, borderRadius: 1, backgroundColor: colors.line },
  orText: { color: colors.muted, fontSize: 14, fontWeight: '700' },
  footnote: { color: colors.muted, fontSize: 13, textAlign: 'center' },
});
