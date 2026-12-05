import { supabase } from './supabase';

export type ChatMessage = {
  id: string;
  user_id: string;
  body: string;
  created_at: string;
  author: { full_name: string } | null;
};

// Newest first, for an inverted list.
export async function listMessages(workoutId: string): Promise<ChatMessage[]> {
  const { data, error } = await supabase
    .from('workout_messages')
    .select(
      'id, user_id, body, created_at, author:profiles!workout_messages_user_id_fkey(full_name)',
    )
    .eq('workout_id', workoutId)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  return data as unknown as ChatMessage[];
}

export async function sendMessage(workoutId: string, userId: string, body: string) {
  const { error } = await supabase
    .from('workout_messages')
    .insert({ workout_id: workoutId, user_id: userId, body });
  if (error) throw error;
}

export async function deleteMessage(id: string) {
  const { error } = await supabase.from('workout_messages').delete().eq('id', id);
  if (error) throw error;
}

// Calls onChange for new messages, and once connected to catch anything missed.
export function watchMessages(
  workoutId: string,
  onChange: () => void,
  onLive: (live: boolean) => void,
) {
  const channel = supabase
    .channel(`chat:${workoutId}:${Date.now()}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'workout_messages',
        filter: `workout_id=eq.${workoutId}`,
      },
      onChange,
    )
    .subscribe((status) => {
      onLive(status === 'SUBSCRIBED');
      if (status === 'SUBSCRIBED') onChange();
    });
  return () => {
    supabase.removeChannel(channel);
  };
}
