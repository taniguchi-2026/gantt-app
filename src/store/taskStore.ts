import { create } from 'zustand';
import { supabase } from '@/lib/supabase';
import type { Task, TaskInput } from '@/types/database';
import { isDemoMode } from './authStore';

interface TaskState {
  tasks: Task[];
  loading: boolean;
  error: string | null;
  fetch: () => Promise<void>;
  fetchByProject: (projectId: string) => Promise<Task[]>;
  create: (input: TaskInput) => Promise<Task | null>;
  update: (id: string, input: Partial<TaskInput>) => Promise<void>;
  remove: (id: string) => Promise<void>;
}

export const useTaskStore = create<TaskState>((set, get) => ({
  tasks: [],
  loading: false,
  error: null,

  fetch: async () => {
    set({ loading: true, error: null });
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .order('date', { ascending: true });
    if (error) {
      set({ error: error.message, loading: false });
      return;
    }
    set({ tasks: (data as Task[]) ?? [], loading: false });
  },

  fetchByProject: async (projectId) => {
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .eq('project_id', projectId)
      .order('date', { ascending: true });
    if (error) {
      set({ error: error.message });
      return [];
    }
    return (data as Task[]) ?? [];
  },

  create: async (input) => {
    if (isDemoMode()) {
      const fake: Task = {
        ...input,
        id: crypto.randomUUID(),
        created_at: new Date().toISOString(),
      };
      set({ tasks: [...get().tasks, fake] });
      return fake;
    }

    const { data, error } = await supabase
      .from('tasks')
      .insert(input)
      .select()
      .single();
    if (error) {
      set({ error: error.message });
      return null;
    }
    set({ tasks: [...get().tasks, data as Task] });
    return data as Task;
  },

  update: async (id, input) => {
    if (isDemoMode()) {
      set({
        tasks: get().tasks.map((t) => (t.id === id ? { ...t, ...input } : t)),
      });
      return;
    }

    const { data, error } = await supabase
      .from('tasks')
      .update(input)
      .eq('id', id)
      .select()
      .single();
    if (error) {
      set({ error: error.message });
      return;
    }
    set({
      tasks: get().tasks.map((t) => (t.id === id ? (data as Task) : t)),
    });
  },

  remove: async (id) => {
    if (isDemoMode()) {
      set({ tasks: get().tasks.filter((t) => t.id !== id) });
      return;
    }

    const { error } = await supabase.from('tasks').delete().eq('id', id);
    if (error) {
      set({ error: error.message });
      return;
    }
    set({ tasks: get().tasks.filter((t) => t.id !== id) });
  },
}));
