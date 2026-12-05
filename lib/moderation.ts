import { supabase } from './supabase';

export type OpenReport = {
  id: string;
  reason: string;
  created_at: string;
  reporter_name: string | null;
  reported_name: string | null;
  workout_title: string | null;
  message_body: string | null;
};

export type ModAction = 'dismiss' | 'hide' | 'suspend';

// The database checks who is a moderator; this only decides what to show.
export async function isModerator(): Promise<boolean> {
  const { data, error } = await supabase.rpc('is_moderator');
  return !error && data === true;
}

export async function listReports(): Promise<OpenReport[]> {
  const { data, error } = await supabase.rpc('mod_reports');
  if (error) throw error;
  return data as OpenReport[];
}

export async function resolveReport(report: string, action: ModAction) {
  const { error } = await supabase.rpc('mod_resolve', { report, action });
  if (error?.message.includes('cannot_suspend')) {
    throw new Error('This account cannot be suspended.');
  }
  if (error) throw new Error('Could not complete that. Check your connection and try again.');
}
