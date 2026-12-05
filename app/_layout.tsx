import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';
import { KeyboardProvider } from 'react-native-keyboard-controller';

import { APP_NAME } from '../constants/app';
import { colors } from '../constants/theme';
import { SessionProvider, useSession } from '../lib/session';

function RootNavigator() {
  const { session, loading } = useSession();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        contentStyle: { backgroundColor: colors.background },
      }}>
      <Stack.Protected guard={!!session}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Back' }} />
        <Stack.Screen name="activity/new" options={{ title: 'Create activity' }} />
        <Stack.Screen name="activity/[id]" options={{ headerShown: false, title: 'Activity' }} />
        <Stack.Screen name="chat/[id]" options={{ title: 'Group chat' }} />
        <Stack.Screen name="track/[id]" options={{ headerShown: false, title: 'Live map' }} />
        <Stack.Screen name="moderation" options={{ title: 'Reports' }} />
        <Stack.Screen name="blocked" options={{ title: 'Blocked people' }} />
        <Stack.Screen name="my-activity" options={{ title: 'My activity' }} />
        <Stack.Screen name="edit-profile" options={{ title: 'Edit profile' }} />
        <Stack.Screen name="change-password" options={{ title: 'Change password' }} />
      </Stack.Protected>
      <Stack.Protected guard={!session}>
        <Stack.Screen name="welcome" options={{ headerShown: false, title: 'Back' }} />
        <Stack.Screen name="login" options={{ title: APP_NAME }} />
      </Stack.Protected>
      {/* Unguarded: the reset link signs the user in while this screen is open. */}
      <Stack.Screen name="reset-password" options={{ title: 'New password' }} />
      <Stack.Screen name="auth/callback" options={{ headerShown: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <KeyboardProvider>
      <SessionProvider>
        <RootNavigator />
        <StatusBar style="dark" />
      </SessionProvider>
    </KeyboardProvider>
  );
}
