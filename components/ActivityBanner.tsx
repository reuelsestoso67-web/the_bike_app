import { Image, StyleSheet, View } from 'react-native';
import { Text } from './Text';

import { colors, radius } from '../constants/theme';
import type { ActivityType } from '../lib/activities';
import { DEFAULT_PHOTO } from '../lib/photos';

type Props = { type: ActivityType; live: boolean; joined: number };

export function ActivityBanner({ type, live, joined }: Props) {
  return (
    <View style={styles.banner}>
      {/* Decorative: the title and type are written below. */}
      <Image source={DEFAULT_PHOTO[type]} style={styles.photo} resizeMode="cover" />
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
  banner: {
    height: 200,
    borderRadius: radius.card,
    overflow: 'hidden',
    backgroundColor: colors.surface,
  },
  photo: { width: '100%', height: '100%' },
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
