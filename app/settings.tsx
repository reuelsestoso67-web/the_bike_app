import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../components/Text';

import { CaretRight, Flag, Lock, Prohibit, SignOut, User } from '../components/icons';
import { Screen } from '../components/Screen';
import { colors, radius, space, TOUCH } from '../constants/theme';
import { isModerator } from '../lib/moderation';
import { supabase } from '../lib/supabase';

// Only settings that do something are listed.
export default function Settings() {
  const [moderator, setModerator] = useState(false);

  useFocusEffect(
    useCallback(() => {
      isModerator().then(setModerator);
    }, []),
  );

  const groups = [
    {
      title: 'Account',
      rows: [
        { Icon: User, label: 'Edit profile', press: () => router.push('/edit-profile') },
        { Icon: Lock, label: 'Change password', press: () => router.push('/change-password') },
      ],
    },
    {
      title: 'Safety',
      rows: [
        { Icon: Prohibit, label: 'Blocked people', press: () => router.push('/blocked') },
        ...(moderator
          ? [{ Icon: Flag, label: 'Review reports', press: () => router.push('/moderation') }]
          : []),
      ],
    },
    {
      title: 'Session',
      rows: [{ Icon: SignOut, label: 'Sign out', press: () => supabase.auth.signOut() }],
    },
  ];

  return (
    <Screen top>
      {groups.map((group) => (
        <View key={group.title} style={styles.group}>
          <Text style={styles.title} accessibilityRole="header">
            {group.title}
          </Text>
          <View style={styles.card}>
            {group.rows.map(({ Icon, label, press }) => (
              <Pressable key={label} style={styles.row} onPress={press} accessibilityRole="button">
                <Icon size={22} color={colors.primary} />
                <Text style={styles.label}>{label}</Text>
                <CaretRight size={18} color={colors.muted} />
              </Pressable>
            ))}
          </View>
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: { gap: 6 },
  title: { fontSize: 14, fontWeight: '800', color: colors.muted },
  card: { borderRadius: radius.card, backgroundColor: colors.card },
  row: {
    minHeight: TOUCH + 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: space.md,
  },
  label: { flex: 1, fontSize: 16, color: colors.text },
});
