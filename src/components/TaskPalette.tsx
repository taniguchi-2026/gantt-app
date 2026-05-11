import type { DragEvent } from 'react';
import { TASK_TEMPLATES } from '@/types/database';

export const DRAG_TYPE_TEMPLATE = 'application/x-task-template';
export const DRAG_TYPE_TASK = 'application/x-task-id';

export function TaskPalette() {
  const handleDragStart = (e: DragEvent<HTMLDivElement>, template: string) => {
    e.dataTransfer.setData(DRAG_TYPE_TEMPLATE, template);
    e.dataTransfer.effectAllowed = 'copy';
  };

  return (
    <div className="border-b border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-2 flex items-center gap-2 text-xs">
        <span className="font-medium text-slate-700 dark:text-slate-200">工程テンプレート</span>
        <span className="text-slate-500 dark:text-slate-400">
          ガントチャートにドラッグ＆ドロップで追加 / 既存の工程はバッジをドラッグして日付を移動
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        {TASK_TEMPLATES.map((t) => (
          <div
            key={t}
            draggable
            onDragStart={(e) => handleDragStart(e, t)}
            className="cursor-grab select-none rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-sm transition hover:border-brand-500 hover:bg-brand-50 hover:text-brand-700 active:cursor-grabbing dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-brand-400 dark:hover:bg-brand-900/40 dark:hover:text-brand-100"
            title={`${t}（ドラッグして追加）`}
          >
            ⋮⋮ {t}
          </div>
        ))}
      </div>
    </div>
  );
}
