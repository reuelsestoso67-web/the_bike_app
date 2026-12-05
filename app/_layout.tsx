import { Nunito_400Regular } from '@expo-google-fonts/nunito/400Regular';
import { Nunito_600SemiBold } from '@expo-google-fonts/nunito/600SemiBold';
import { Nunito_700Bold } from '@expo-google-fonts/nunito/700Bold';
import { Nunito_800ExtraBold } from '@expo-google-fonts/nunito/800ExtraBold';
import { Poppins_600SemiBold } from '@expo-google-fonts/poppins/600SemiBold';
import { Poppins_700Bold } from '@expo-google-fonts/poppins/700Bold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';
import { KeyboardProvider } from 'react-native-keyboard-controller';

import { APP_NAME } from '../constants/app';
import { colors, fonts } from '../constants/theme';
import { SessionProvider, useSession } from '../lib/session';

function RootNavigator() {
  const { session, loading } = useSession();
  // A font that fails to load falls back to the system font rather than blocking.
  const [fontsLoaded, fontError] = useFonts({
    Nunito_400Regular,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
    Poppins_600SemiBold,
    Poppins_700Bold,
  });

  if (loading || (!fontsLoaded && !fontError)) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        headerTitleStyle: { fontFamily: fonts.headingSemi },
        contentStyle: { backgroundColor: colors.background },
      }}>
      <Stack.Protected guard={!!session}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Back' }} />
        <Stack.Screen name="activity/new" options={{ title: 'Create activity' }} />
        <Stack.Screen name="activity/[id]" options={{ headerShown: false, title: 'Activity' }} />
        <Stack.Screen name="chat/[id]" options={{ title: 'Group chat' }} />
        <Stack.Screen name="track/[id]" options={{ headerShown: false, title: 'Live map' }} />
        <Stack.Screen name="moderation" options={{ title: 'Reports' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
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
