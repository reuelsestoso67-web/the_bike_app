import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';

import { Button } from '../components/Button';
import { Bicycle, PersonSimpleRun } from '../components/icons';
import { Screen } from '../components/Screen';
import { APP_NAME } from '../constants/app';
import { colors, space } from '../constants/theme';

// First screen when signed out. The icons stand in until there is a logo.
export default function Welcome() {
  return (
    <Screen
      footer={
        <>
          <Button
            title="Get started"
            onPress={() => router.push({ pathname: '/login', params: { mode: 'signup' } })}
          />
          <Button
            variant="secondary"
            title="I already have an account"
            onPress={() => router.push('/login')}
          />
        </>
      }>
      <Animated.View style={styles.badge} entering={ZoomIn.springify().damping(12)}>
        <PersonSimpleRun size={56} color={colors.primary} weight="fill" />
        <Bicycle size={56} color={colors.primary} weight="fill" />
      </Animated.View>
      <Animated.View entering={FadeInDown.delay(150).duration(300)} style={styles.words}>
        <Text style={styles.title} accessibilityRole="header">
          {APP_NAME}
        </Text>
        <Text style={styles.subtitle}>Run and ride together.</Text>
      </Animated.View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignSelf: 'center',
    gap: space.sm,
    padding: space.lg,
    borderRadius: 999,
    backgroundColor: colors.primarySoft,
  },
  words: { gap: space.sm },
  title: { fontSize: 36, fontWeight: '800', textAlign: 'center', color: colors.primary },
  subtitle: { fontSize: 17, textAlign: 'center', color: colors.muted },
});
