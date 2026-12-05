import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeInUp, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { Button } from '../components/Button';
import { Logo } from '../components/Logo';
import { Ollie } from '../components/Ollie';
import { Text } from '../components/Text';
import { TAGLINE } from '../constants/app';
import { colors, space } from '../constants/theme';

// First screen when signed out: brand, Ollie, and the two ways in.
export default function Welcome() {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.screen}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width="100%" height="100%" viewBox="0 0 360 760" preserveAspectRatio="xMidYMax slice">
          <Defs>
            <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#dff0d0" />
              <Stop offset="0.55" stopColor={colors.background} />
            </LinearGradient>
          </Defs>
          <Rect width="360" height="760" fill="url(#sky)" />
          {/* Far ridge, near hills, then the dark meadow the buttons sit on. */}
          <Path d="M0 470 L60 420 L110 450 L170 390 L240 445 L300 405 L360 440 V760 H0Z" fill="#cfe5c4" />
          <Path d="M0 510 Q90 460 180 495 T360 480 V760 H0Z" fill="#2f7a5f" />
          <Path d="M0 545 Q120 505 220 535 T360 530 V760 H0Z" fill={colors.primary} />
        </Svg>
      </View>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + space.lg, paddingBottom: insets.bottom + space.md },
        ]}>
        <Animated.View entering={FadeInDown.duration(350)} style={styles.brand}>
          <Logo tagline="Ride. Run. Connect." />
        </Animated.View>
        <Animated.View entering={ZoomIn.delay(150).springify().damping(12)} style={styles.mascot}>
          <Ollie pose="hero" size={220} label="Ollie the otter waving hello" />
        </Animated.View>
        <Animated.View entering={FadeInUp.delay(250).duration(300)} style={styles.actions}>
          <Text style={styles.tagline}>{TAGLINE}</Text>
          <Button
            variant="accent"
            title="Get started →"
            onPress={() => router.push({ pathname: '/login', params: { mode: 'signup' } })}
          />
          <Button variant="ghost" title="Sign in" onPress={() => router.push('/login')} />
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.primary },
  content: {
    flexGrow: 1,
    justifyContent: 'space-between',
    gap: space.md,
    paddingHorizontal: space.lg,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  brand: { paddingTop: space.md },
  mascot: { alignItems: 'center' },
  tagline: { color: colors.onPrimary, fontSize: 16, fontWeight: '700', textAlign: 'center' },
  actions: { gap: space.sm },
});
