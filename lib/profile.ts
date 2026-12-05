import { supabase } from './supabase';

export type Profile = { full_name: string; bio: string; avatar_url: string | null };

export async function getProfile(userId: string): Promise<Profile> {
  const { data, error } = await supabase
    .from('profiles')
    .select('full_name, bio, avatar_url')
    .eq('id', userId)
    .single();
  if (error) throw error;
  return data;
}

export async function updateProfile(userId: string, full_name: string, bio: string) {
  const { error } = await supabase.from('profiles').update({ full_name, bio }).eq('id', userId);
  if (error) throw error;
}
