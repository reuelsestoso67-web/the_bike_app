import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, Alert, View } from 'react-native';

import { exchangeCode } from '../../lib/auth';

export default function AuthCallback() {
  const { code, error_description } = useLocalSearchParams<{
    code?: string;
    error_description?: string;
  }>();

  useEffect(() => {
    async function finish() {
      try {
        if (error_description) throw new Error(error_description);
        if (code) await exchangeCode(code);
      } catch (e) {
        Alert.alert('Login failed', e instanceof Error ? e.message : 'Please try again.');
      }
      // The root layout guards decide whether "/" or "/login" is reachable.
      router.replace('/');
    }
    finish();
  }, [code, error_description]);

  return (
    <View style={{ flex: 1, justifyContent: 'center' }}>
      <ActivityIndicator size="large" />
    </View>
  );
}
