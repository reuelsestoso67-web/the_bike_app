import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from './Text';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { colors, radius, space } from '../constants/theme';
import { type Activity, joinActivity, joinedOf, leaveActivity, statusOf } from '../lib/activities';
import { Button } from './Button';
import { Message } from './Message';
import { Ollie } from './Ollie';

type Props = {
  activity: Activity;
  userId: string;
  onChanged: () => Promise<void> | void;
  allowLeave?: boolean;
  joinLabel?: string;
};

export function JoinButton({ activity: a, userId, onChanged, allowLeave, joinLabel = 'Join' }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Celebrate only a join that just succeeded here.
  const [celebrate, setCelebrate] = useState(false);
  const status = statusOf(a);
  const mine = a.workout_participants.find((p) => p.user_id === userId);
  const joined = !!mine && mine.status !== 'cancelled';

  async function run(action: () => Promise<void>, joining = false) {
    setBusy(true);
    setError(null);
    try {
      await action();
      setCelebrate(joining);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.');
    }
    await onChanged();
    setBusy(false);
  }

  if (a.host_id === userId) return <Message text="You are hosting this" />;
  if (status === 'completed') return null;

  // Mirrors the database rule: early joiners cannot leave once it starts.
  const canLeave =
    joined && (status === 'upcoming' || Date.parse(mine.joined_at) >= Date.parse(a.start_at));
  const full = joinedOf(a).length >= a.max_slots;

  return (
    <>
      <Message text={error} error />
      {!joined ? (
        <Button
          title={full ? 'Full' : status === 'ongoing' ? 'Join now' : joinLabel}
          disabled={full}
          loading={busy}
          onPress={() => run(() => joinActivity(a, userId), true)}
        />
      ) : (
        <>
          {celebrate ? (
            <Animated.View
              style={styles.cheer}
              entering={ZoomIn.springify().damping(12)}
              accessibilityLiveRegion="polite">
              <Ollie pose="celebrating" size={72} />
              <View style={styles.cheerWords}>
                <Text style={styles.cheerTitle}>Awesome! You&apos;re in</Text>
                <Text style={styles.cheerText}>See you at the start.</Text>
              </View>
            </Animated.View>
          ) : (
            <Message text="You're in" />
          )}
          {allowLeave && canLeave && (
            <Button
              variant="link"
              title="Leave activity"
              loading={busy}
              onPress={() => run(() => leaveActivity(a.id, userId))}
            />
          )}
        </>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  cheer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    borderRadius: radius.card,
    backgroundColor: colors.socialSoft,
  },
  cheerWords: { flex: 1 },
  cheerTitle: { color: colors.text, fontSize: 18, fontWeight: '800' },
  cheerText: { color: colors.text, fontSize: 14 },
});
