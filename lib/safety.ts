import { Alert } from 'react-native';

import { supabase } from './supabase';

export const REPORT_REASONS = [
  { value: 'spam', label: 'Spam' },
  { value: 'harassment', label: 'Harassment' },
  { value: 'unsafe', label: 'Unsafe' },
  { value: 'other', label: 'Other' },
] as const;
export type Reason = (typeof REPORT_REASONS)[number]['value'];
export type ReportTarget = { message_id: string } | { workout_id: string };

export async function sendReport(reporterId: string, target: ReportTarget, reason: Reason) {
  const { error } = await supabase
    .from('reports')
    .insert({ reporter_id: reporterId, reason, ...target });
  if (error) throw error;
}

export function confirmBlock(
  userId: string,
  other: { id: string; name: string },
  onBlocked: () => void,
) {
  Alert.alert(
    `Block ${other.name}?`,
    'You will no longer see each other’s messages or activities. You can undo this in your profile.',
    [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Block',
        style: 'destructive',
        onPress: async () => {
          const { error } = await supabase
            .from('blocks')
            .insert({ blocker_id: userId, blocked_id: other.id });
          // 23505: already blocked.
          if (error && error.code !== '23505') Alert.alert('Could not block. Try again.');
          else onBlocked();
        },
      },
    ],
  );
}

export async function listBlocked() {
  const { data, error } = await supabase
    .from('blocks')
    .select('blocked_id, person:profiles!blocks_blocked_id_fkey(full_name)')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data as unknown as { blocked_id: string; person: { full_name: string } | null }[];
}

export async function unblock(userId: string, blockedId: string) {
  const { error } = await supabase
    .from('blocks')
    .delete()
    .eq('blocker_id', userId)
    .eq('blocked_id', blockedId);
  if (error) throw error;
}
