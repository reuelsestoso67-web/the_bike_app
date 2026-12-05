import * as Location from 'expo-location';
import { useCallback, useEffect, useRef, useState } from 'react';

import { NotAllowed, removePosition, sharePosition } from './live';

type State = 'off' | 'starting' | 'on';

// Shares this phone's position while the screen is open. Off until asked.
export function useSharing(workoutId: string, userId: string | undefined) {
  const [state, setState] = useState<State>('off');
  const [error, setError] = useState<string | null>(null);
  const [denied, setDenied] = useState(false);
  const [sentAt, setSentAt] = useState<number | null>(null);
  // Each start or stop gets a new number, so late callbacks know to do nothing.
  const run = useRef(0);
  const watcher = useRef<Location.LocationSubscription | null>(null);
  // Writes go one at a time, so an upload can never land after the removal.
  const queue = useRef(Promise.resolve());

  const stop = useCallback(
    (reason?: string) => {
      run.current += 1;
      watcher.current?.remove();
      watcher.current = null;
      setState('off');
      setSentAt(null);
      setError(reason ?? null);
      if (!userId) return;
      queue.current = queue.current.then(() =>
        removePosition(workoutId, userId).catch(() =>
          setError('Could not remove your position. Others stop seeing it within 15 minutes.'),
        ),
      );
    },
    [workoutId, userId],
  );

  const start = useCallback(async () => {
    if (!userId) return;
    const mine = ++run.current;
    setState('starting');
    setError(null);
    setDenied(false);
    try {
      const { granted } = await Location.requestForegroundPermissionsAsync();
      if (mine !== run.current) return;
      if (!granted) {
        setDenied(true);
        setState('off');
        return setError('Location is not allowed, so nothing is being shared.');
      }
      if (!(await Location.hasServicesEnabledAsync())) throw new Error('gps off');
      const sub = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, timeInterval: 10_000, distanceInterval: 0 },
        ({ coords }) => {
          queue.current = queue.current.then(async () => {
            if (mine !== run.current) return;
            try {
              await sharePosition(
                workoutId,
                userId,
                [coords.latitude, coords.longitude],
                coords.accuracy,
              );
              if (mine !== run.current) return;
              setSentAt(Date.now());
              setState('on');
              setError(null);
            } catch (e) {
              if (mine !== run.current) return;
              if (e instanceof NotAllowed) stop('Sharing is not available for this activity now.');
              else setError('No connection. Your position was not sent. Retrying.');
            }
          });
        },
      );
      if (mine !== run.current) return sub.remove();
      watcher.current = sub;
    } catch {
      if (mine !== run.current) return;
      setState('off');
      setError('Could not read your location. Turn on GPS and try again.');
    }
  }, [workoutId, userId, stop]);

  // Leaving the screen always stops sharing.
  const sharing = useRef(false);
  sharing.current = state !== 'off';
  useEffect(
    () => () => {
      if (sharing.current) stop();
    },
    [stop],
  );

  return { state, error, denied, sentAt, start, stop };
}
