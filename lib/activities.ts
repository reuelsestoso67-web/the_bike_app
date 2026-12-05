import { supabase } from './supabase';

export type ActivityType = 'run' | 'ride' | 'workout';
export type Difficulty = 'easy' | 'moderate' | 'hard';
export type Status = 'upcoming' | 'ongoing' | 'completed';

export const TYPE_LABEL = { run: 'Run', ride: 'Ride', workout: 'Workout' } as const;
export const DIFFICULTY_LABEL = { easy: 'Easy', moderate: 'Moderate', hard: 'Hard' } as const;
export const STATUS_LABEL = {
  upcoming: 'Upcoming',
  ongoing: 'Ongoing',
  completed: 'Completed',
} as const;
// Pace and speed bands from CLAUDE.md.
export const DIFFICULTY_HINT: Record<ActivityType, Record<Difficulty, string>> = {
  run: { easy: '7:30/km or slower', moderate: '6:00 to 7:30/km', hard: 'Faster than 6:00/km' },
  ride: { easy: 'Under 20 km/h', moderate: '20 to 28 km/h', hard: '28+ km/h or climbs' },
  workout: {
    easy: 'Beginner friendly, relaxed',
    moderate: 'Some experience needed',
    hard: 'Demanding, for experienced',
  },
};

export type Activity = {
  id: string;
  host_id: string;
  type: ActivityType;
  difficulty: Difficulty;
  title: string;
  description: string;
  start_at: string;
  end_at: string;
  meetup_name: string;
  finish_name: string | null;
  distance_km: number | null;
  max_slots: number;
  no_drop: boolean;
  meetup_lat: number | null;
  meetup_lng: number | null;
  route: unknown;
  host: { full_name: string } | null;
  workout_participants: {
    user_id: string;
    status: string;
    joined_at: string;
    profile: { full_name: string } | null;
  }[];
};

export type NewActivity = Omit<Activity, 'id' | 'host' | 'workout_participants'>;

const SELECT = `id, host_id, type, difficulty, title, description, start_at, end_at,
  meetup_name, finish_name, distance_km, max_slots, no_drop,
  meetup_lat, meetup_lng, route,
  host:profiles!workouts_host_id_fkey(full_name),
  workout_participants(user_id, status, joined_at,
    profile:profiles!workout_participants_user_id_fkey(full_name))`;

export function statusOf(a: Activity, now = Date.now()): Status {
  if (now >= Date.parse(a.end_at)) return 'completed';
  return now >= Date.parse(a.start_at) ? 'ongoing' : 'upcoming';
}

export const joinedOf = (a: Activity) =>
  a.workout_participants.filter((p) => p.status !== 'cancelled');

export function formatWhen(iso: string): string {
  return new Date(iso).toLocaleString('en-PH', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export type Filters = {
  type: ActivityType | null;
  difficulty: Difficulty | null;
  status: 'upcoming' | 'ongoing' | null;
};

// Not yet ended, earliest start first, so ongoing activities lead the feed.
export async function listActivities(f: Filters): Promise<Activity[]> {
  const now = new Date().toISOString();
  let q = supabase.from('workouts').select(SELECT).gt('end_at', now);
  if (f.type) q = q.eq('type', f.type);
  if (f.difficulty) q = q.eq('difficulty', f.difficulty);
  if (f.status === 'ongoing') q = q.lte('start_at', now);
  if (f.status === 'upcoming') q = q.gt('start_at', now);
  const { data, error } = await q.order('start_at').limit(50);
  if (error) throw error;
  return data as unknown as Activity[];
}

export async function getActivity(id: string): Promise<Activity> {
  const { data, error } = await supabase.from('workouts').select(SELECT).eq('id', id).single();
  if (error) throw error;
  return data as unknown as Activity;
}

export async function createActivity(input: NewActivity): Promise<string> {
  const { data, error } = await supabase.from('workouts').insert(input).select('id').single();
  if (error) throw error;
  return data.id;
}

const JOIN_ERRORS: Record<string, string> = {
  workout_full: 'Sorry, this activity is full.',
  workout_ended: 'This activity has already ended.',
  workout_unavailable: 'This activity is not available to you.',
};

export async function joinActivity(a: Activity, userId: string): Promise<void> {
  const rejoin = a.workout_participants.some((p) => p.user_id === userId);
  const table = supabase.from('workout_participants');
  const { error } = rejoin
    ? await table.update({ status: 'joined' }).eq('workout_id', a.id).eq('user_id', userId)
    : await table.insert({ workout_id: a.id, user_id: userId });
  if (error) throw new Error(JOIN_ERRORS[error.message] ?? 'Could not join. Please try again.');
}

export async function leaveActivity(id: string, userId: string): Promise<void> {
  const { data, error } = await supabase
    .from('workout_participants')
    .update({ status: 'cancelled' })
    .eq('workout_id', id)
    .eq('user_id', userId)
    .select('user_id');
  // Row-level security filters out a blocked update without raising an error.
  if (error || !data.length) throw new Error('You can no longer leave this activity.');
}

// Everything a person posted or joined, including past ones, newest first.
export async function listMyActivities(
  userId: string,
  which: 'hosted' | 'joined',
): Promise<Activity[]> {
  const q =
    which === 'hosted'
      ? supabase.from('workouts').select(SELECT).eq('host_id', userId)
      : supabase
          .from('workouts')
          // A second, inner join filters by me without trimming the participant list.
          .select(`${SELECT}, mine:workout_participants!inner(user_id)`)
          .eq('mine.user_id', userId)
          .neq('mine.status', 'cancelled');
  const { data, error } = await q.order('start_at', { ascending: false }).limit(50);
  if (error) throw error;
  return data as unknown as Activity[];
}

export type Person = { id: string; full_name: string; bio: string };

// Quoted and escaped, so what someone types is matched literally.
export function likePattern(text: string): string {
  const literal = text.replace(/\*/g, '').replace(/[\\%_]/g, '\\$&');
  return `"%${literal.replace(/[\\"]/g, '\\$&')}%"`;
}

const TYPES = ['run', 'ride', 'workout'];
const LEVELS = ['easy', 'moderate', 'hard'];

// Matches activities (words, places, type, level, organizer) and people.
// Row-level security already leaves out blocked and removed content.
export async function search(text: string): Promise<{ people: Person[]; activities: Activity[] }> {
  const like = likePattern(text);
  const found = await supabase
    .from('profiles')
    .select('id, full_name, bio')
    .or(`full_name.ilike.${like},bio.ilike.${like}`)
    .limit(20);
  if (found.error) throw found.error;
  const people = found.data as Person[];

  const word = text.toLowerCase();
  const any = ['title', 'description', 'meetup_name', 'finish_name'].map(
    (column) => `${column}.ilike.${like}`,
  );
  if (TYPES.includes(word)) any.push(`type.eq.${word}`);
  if (LEVELS.includes(word)) any.push(`difficulty.eq.${word}`);
  if (people.length) any.push(`host_id.in.(${people.map((p) => p.id).join(',')})`);
  const { data, error } = await supabase
    .from('workouts')
    .select(SELECT)
    .or(any.join(','))
    .order('start_at', { ascending: false })
    .limit(50);
  if (error) throw error;
  return { people, activities: data as unknown as Activity[] };
}
