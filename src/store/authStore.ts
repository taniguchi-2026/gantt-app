import { create } from 'zustand';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

export const DEMO_EMAIL = 'demo@example.com';

interface AuthState {
  user: User | null;
  session: Session | null;
  loading: boolean;
  initialized: boolean;
  init: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  session: null,
  loading: false,
  initialized: false,

  init: async () => {
    const { data } = await supabase.auth.getSession();
    set({
      session: data.session,
      user: data.session?.user ?? null,
      initialized: true,
    });

    supabase.auth.onAuthStateChange((_event, session) => {
      set({ session, user: session?.user ?? null });
    });
  },

  signIn: async (email, password) => {
    set({ loading: true });
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
    } finally {
      set({ loading: false });
    }
  },

  signOut: async () => {
    await supabase.auth.signOut();
    set({ user: null, session: null });
  },
}));

/**
 * デモモード判定（非リアクティブ）:
 * 未ログイン または demo@example.com の場合は true
 * → 書き込みはローカルのみ反映し、Supabaseには永続化しない
 */
export function isDemoMode(): boolean {
  const user = useAuthStore.getState().user;
  return !user || user.email === DEMO_EMAIL;
}

/** Reactコンポーネントから使うリアクティブな判定セレクター */
export const useIsDemoUser = () =>
  useAuthStore((s) => !s.user || s.user.email === DEMO_EMAIL);
