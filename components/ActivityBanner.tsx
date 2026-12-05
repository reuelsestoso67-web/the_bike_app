import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { colors, radius } from '../constants/theme';
import type { ActivityType } from '../lib/activities';
import { Barbell, Bicycle, PersonSimpleRun } from './icons';

const ICON = { run: PersonSimpleRun, ride: Bicycle, workout: Barbell };

// Drawn art instead of a photo: nothing to download, and no pretend pictures.
type Props = { type: ActivityType; live: boolean; joined: number };

export function ActivityBanner({ type, live, joined }: Props) {
  const Icon = ICON[type];

  return (
    <View style={styles.banner}>
      <Svg width="100%" height="100%" viewBox="0 0 360 180" preserveAspectRatio="xMidYMid slice">
        <Rect width="360" height="180" fill={colors.surface} />
        <Circle cx="280" cy="56" r="28" fill={colors.accent} />
        <Path d="M0 128 L70 68 L120 108 L190 50 L270 122 L320 92 L360 116 V180 H0Z" fill="#8fb5a2" />
        <Path d="M0 150 Q90 112 180 146 T360 140 V180 H0Z" fill={colors.primary} />
      </Svg>
      <View style={styles.icon}>
        <Icon size={64} color={colors.onPrimary} weight="fill" />
      </View>
      <View style={styles.tags}>
        {live && <Text style={[styles.tag, styles.live]}>● LIVE</Text>}
        <Text style={styles.tag} accessibilityLabel={`${joined} joined`}>
          {joined} joined
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { height: 180, borderRadius: radius.card, overflow: 'hidden' },
  icon: { position: 'absolute', right: 24, bottom: 16 },
  tags: { position: 'absolute', left: 12, bottom: 12, flexDirection: 'row', gap: 8 },
  tag: {
    overflow: 'hidden',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: colors.card,
    fontSize: 13,
    fontWeight: '800',
    color: colors.text,
  },
  live: { backgroundColor: colors.accent },
});
