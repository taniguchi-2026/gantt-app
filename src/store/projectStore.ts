import { create } from 'zustand';
import { supabase } from '@/lib/supabase';
import type { Project, ProjectInput } from '@/types/database';
import { isDemoMode } from './authStore';

interface ProjectState {
  projects: Project[];
  loading: boolean;
  error: string | null;
  fetch: () => Promise<void>;
  create: (input: ProjectInput) => Promise<Project | null>;
  update: (id: string, input: Partial<ProjectInput>) => Promise<void>;
  remove: (id: string) => Promise<void>;
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  projects: [],
  loading: false,
  error: null,

  fetch: async () => {
    set({ loading: true, error: null });
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .order('created_at', { ascending: true });
    if (error) {
      set({ error: error.message, loading: false });
      return;
    }
    set({ projects: (data as Project[]) ?? [], loading: false });
  },

  create: async (input) => {
    // デモモード: ローカルのみ反映（Supabaseには書き込まない）
    if (isDemoMode()) {
      const fake: Project = {
        ...input,
        id: crypto.randomUUID(),
        created_at: new Date().toISOString(),
      };
      set({ projects: [...get().projects, fake] });
      return fake;
    }

    const { data, error } = await supabase
      .from('projects')
      .insert(input)
      .select()
      .single();
    if (error) {
      set({ error: error.message });
      return null;
    }
    set({ projects: [...get().projects, data as Project] });
    return data as Project;
  },

  update: async (id, input) => {
    if (isDemoMode()) {
      set({
        projects: get().projects.map((p) =>
          p.id === id ? { ...p, ...input } : p
        ),
      });
      return;
    }

    const { data, error } = await supabase
      .from('projects')
      .update(input)
      .eq('id', id)
      .select()
      .single();
    if (error) {
      set({ error: error.message });
      return;
    }
    set({
      projects: get().projects.map((p) => (p.id === id ? (data as Project) : p)),
    });
  },

  remove: async (id) => {
    if (isDemoMode()) {
      set({ projects: get().projects.filter((p) => p.id !== id) });
      return;
    }

    const { error } = await supabase.from('projects').delete().eq('id', id);
    if (error) {
      set({ error: error.message });
      return;
    }
    set({ projects: get().projects.filter((p) => p.id !== id) });
  },
}));
