import { useState } from 'react';

import { type Activity, joinActivity, joinedOf, leaveActivity, statusOf } from '../lib/activities';
import { Button } from './Button';
import { Message } from './Message';

type Props = {
  activity: Activity;
  userId: string;
  onChanged: () => Promise<void> | void;
  allowLeave?: boolean;
};

export function JoinButton({ activity: a, userId, onChanged, allowLeave }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const status = statusOf(a);
  const mine = a.workout_participants.find((p) => p.user_id === userId);
  const joined = !!mine && mine.status !== 'cancelled';

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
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
          title={full ? 'Full' : status === 'ongoing' ? 'Join now' : 'Join'}
          disabled={full}
          loading={busy}
          onPress={() => run(() => joinActivity(a, userId))}
        />
      ) : (
        <>
          <Message text="You're in" />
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
