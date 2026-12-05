import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';

import { supabase } from './supabase';

// exp://.../--/auth/callback in Expo Go, workoutapp://auth/callback in a build.
export const redirectTo = Linking.createURL('auth/callback');

// On Android the same redirect can reach both the browser session and the
// router, and a code can only be exchanged once.
const exchanges = new Map<string, Promise<void>>();

export function exchangeCode(code: string): Promise<void> {
  let pending = exchanges.get(code);
  if (!pending) {
    pending = supabase.auth.exchangeCodeForSession(code).then(({ error }) => {
      if (error) throw error;
    });
    exchanges.set(code, pending);
  }
  return pending;
}

async function finishInBrowser(url: string): Promise<void> {
  const result = await WebBrowser.openAuthSessionAsync(url, redirectTo);
  if (result.type !== 'success') return; // cancelled, or handled by app/auth/callback

  const { queryParams } = Linking.parse(result.url);
  if (typeof queryParams?.code === 'string') {
    await exchangeCode(queryParams.code);
  } else {
    throw new Error(String(queryParams?.error_description ?? 'Facebook login failed.'));
  }
}

// No extra scopes in either call: only public_profile and email.
const facebook = {
  provider: 'facebook',
  options: { redirectTo, skipBrowserRedirect: true },
} as const;

export async function signInWithFacebook(): Promise<void> {
  const { data, error } = await supabase.auth.signInWithOAuth(facebook);
  if (error) throw error;
  await finishInBrowser(data.url);
}

// Adds Facebook to the signed-in account, even if the two emails differ.
export async function connectFacebook(): Promise<void> {
  const { data, error } = await supabase.auth.linkIdentity(facebook);
  if (error) throw error;
  await finishInBrowser(data.url);
}

export async function signInWithEmail(email: string, password: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

// Returns true when the user still has to confirm their email.
// Confirmation must stay on: it is what makes linking by email safe.
export async function signUpWithEmail(
  name: string,
  email: string,
  password: string,
): Promise<boolean> {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: name }, emailRedirectTo: redirectTo },
  });
  if (error) throw error;
  return !data.session;
}

// The emailed link opens app/reset-password. It only works on the phone that asked.
export async function requestPasswordReset(email: string): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: Linking.createURL('reset-password'),
  });
  if (error) throw error;
}

// Used by password reset and by the profile screen.
export async function setPassword(password: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw error;
}
