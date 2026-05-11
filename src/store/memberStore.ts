import { create } from 'zustand';
import { supabase } from '@/lib/supabase';
import type { Member } from '@/types/database';

interface MemberState {
  members: Member[];
  loading: boolean;
  error: string | null;
  fetch: () => Promise<void>;
}

export const useMemberStore = create<MemberState>((set) => ({
  members: [],
  loading: false,
  error: null,

  fetch: async () => {
    set({ loading: true, error: null });
    const { data, error } = await supabase
      .from('members')
      .select('*')
      .order('created_at', { ascending: true });
    if (error) {
      set({ error: error.message, loading: false });
      return;
    }
    set({ members: (data as Member[]) ?? [], loading: false });
  },
}));
