import type { Point } from './geo';
import { supabase } from './supabase';

export type LivePosition = {
  user_id: string;
  lat: number;
  lng: number;
  accuracy: number | null;
  updated_at: string;
};

// Matches the database rule: from 30 minutes before the start until the end.
export const OPENS_BEFORE_MS = 30 * 60_000;
export const liveWindow = (a: { start_at: string; end_at: string }) => {
  const now = Date.now();
  if (now >= Date.parse(a.end_at)) return 'ended';
  return now >= Date.parse(a.start_at) - OPENS_BEFORE_MS ? 'open' : 'early';
};

// The database only returns positions this person is allowed to see.
export async function listPositions(workoutId: string): Promise<LivePosition[]> {
  const { data, error } = await supabase
    .from('live_locations')
    .select('user_id, lat, lng, accuracy, updated_at')
    .eq('workout_id', workoutId);
  if (error) throw error;
  return data as LivePosition[];
}

export class NotAllowed extends Error {}

// Overwrites the previous position, so no history is kept.
export async function sharePosition(
  workoutId: string,
  userId: string,
  [lat, lng]: Point,
  accuracy: number | null,
) {
  const { error } = await supabase
    .from('live_locations')
    .upsert({ workout_id: workoutId, user_id: userId, lat, lng, accuracy });
  if (error?.code === '42501') throw new NotAllowed();
  if (error) throw error;
}

export async function removePosition(workoutId: string, userId: string) {
  const { error } = await supabase
    .from('live_locations')
    .delete()
    .eq('workout_id', workoutId)
    .eq('user_id', userId);
  if (error) throw error;
}
