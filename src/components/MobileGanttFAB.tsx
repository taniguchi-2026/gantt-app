import { useState } from 'react';
import { BottomSheet } from './BottomSheet';
import type { Project } from '@/types/database';

interface Props {
  projects: Project[];
  onAddProject: () => void;
  onAddTaskForProject: (projectId: string) => void;
  onEmptyProjects: () => void;
}

type Phase = 'menu' | 'pick-project' | null;

export function MobileGanttFAB({
  projects,
  onAddProject,
  onAddTaskForProject,
  onEmptyProjects,
}: Props) {
  const [phase, setPhase] = useState<Phase>(null);

  const handleAddTaskClick = () => {
    if (projects.length === 0) {
      setPhase(null);
      onEmptyProjects();
      return;
    }
    if (projects.length === 1) {
      setPhase(null);
      onAddTaskForProject(projects[0].id);
      return;
    }
    setPhase('pick-project');
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setPhase('menu')}
        aria-label="追加メニューを開く"
        className="md:hidden fixed bottom-6 right-6 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-brand-600 text-3xl font-bold text-white shadow-xl ring-1 ring-brand-700 hover:bg-brand-500 active:bg-brand-700"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        +
      </button>

      <BottomSheet
        open={phase === 'menu'}
        onClose={() => setPhase(null)}
        title="追加"
      >
        <div className="grid grid-cols-1 gap-2">
          <button
            type="button"
            className="btn-primary min-h-[48px] w-full"
            onClick={() => {
              setPhase(null);
              onAddProject();
            }}
          >
            案件を追加
          </button>
          <button
            type="button"
            className="btn-secondary min-h-[48px] w-full"
            onClick={handleAddTaskClick}
          >
            工程を追加
          </button>
        </div>
      </BottomSheet>

      <BottomSheet
        open={phase === 'pick-project'}
        onClose={() => setPhase(null)}
        title="どの案件に追加しますか？"
      >
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {projects.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                className="flex w-full min-h-[48px] items-center gap-3 px-1 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40"
                onClick={() => {
                  setPhase(null);
                  onAddTaskForProject(p.id);
                }}
              >
                <span
                  className="h-3 w-3 shrink-0 rounded-full"
                  style={{ backgroundColor: p.color }}
                  aria-hidden
                />
                <span className="min-w-0 flex-1 truncate text-sm text-slate-800 dark:text-slate-100">
                  {p.title}
                </span>
                {p.issue && (
                  <span className="shrink-0 text-xs text-slate-500">{p.issue}</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      </BottomSheet>
    </>
  );
}
