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

export async function signInWithFacebook(): Promise<void> {
  // No extra scopes: only public_profile and email.
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'facebook',
    options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error) throw error;

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type !== 'success') return; // cancelled, or handled by app/auth/callback

  const { queryParams } = Linking.parse(result.url);
  if (typeof queryParams?.code === 'string') {
    await exchangeCode(queryParams.code);
  } else {
    throw new Error(String(queryParams?.error_description ?? 'Facebook login failed.'));
  }
}
