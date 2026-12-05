import { router, useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { useCallback } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { Button } from '../components/Button';
import { Bicycle, Mountains, PersonSimpleRun } from '../components/icons';
import { APP_NAME } from '../constants/app';
import { colors, space } from '../constants/theme';

// First screen when signed out. Drawn scenery stands in for a photo and logo.
export default function Welcome() {
  const insets = useSafeAreaInsets();

  // Light clock and battery icons on the dark background, only while here.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle('light');
      return () => setStatusBarStyle('dark');
    }, []),
  );

  return (
    <View style={styles.screen}>
      <View style={styles.scenery} pointerEvents="none">
        <Svg width="100%" height="100%" viewBox="0 0 360 300" preserveAspectRatio="xMidYMax slice">
          <Circle cx="270" cy="80" r="36" fill={colors.accent} opacity={0.35} />
          <Path d="M0 200 L80 110 L140 170 L220 90 L310 190 L360 150 V300 H0Z" fill="#23685a" />
          <Path d="M0 240 Q100 180 200 230 T360 220 V300 H0Z" fill={colors.primaryEdge} />
        </Svg>
      </View>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + space.lg, paddingBottom: insets.bottom + space.md },
        ]}>
        <View style={styles.brand}>
          <Animated.View entering={ZoomIn.springify().damping(12)}>
            <Mountains size={88} color={colors.accent} weight="fill" />
          </Animated.View>
          <Animated.View entering={FadeInDown.delay(150).duration(300)} style={styles.words}>
            <Text style={styles.title} accessibilityRole="header">
              {APP_NAME}
            </Text>
            <Text style={styles.subtitle}>Ride. Run. Connect.</Text>
            <View style={styles.icons}>
              <Bicycle size={28} color={colors.onPrimary} />
              <PersonSimpleRun size={28} color={colors.onPrimary} />
            </View>
          </Animated.View>
        </View>
        <View style={styles.actions}>
          <Button
            variant="accent"
            title="Get started →"
            onPress={() => router.push({ pathname: '/login', params: { mode: 'signup' } })}
          />
          <Button variant="ghost" title="Sign in" onPress={() => router.push('/login')} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.primary },
  scenery: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '55%' },
  content: {
    flexGrow: 1,
    justifyContent: 'space-between',
    gap: space.lg,
    paddingHorizontal: space.lg,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  brand: { alignItems: 'center', gap: space.sm, paddingTop: space.lg },
  words: { alignItems: 'center', gap: space.sm },
  title: { fontSize: 40, fontWeight: '800', textAlign: 'center', color: colors.onPrimary },
  subtitle: { fontSize: 17, color: colors.onPrimary },
  icons: { flexDirection: 'row', gap: space.md },
  actions: { gap: 4 },
});
