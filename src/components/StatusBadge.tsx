import { cn } from '@/utils/cn';
import type { ProjectStatus, TaskStatus } from '@/types/database';

const PROJECT_COLOR: Record<ProjectStatus, string> = {
  進行中: 'bg-brand-100 text-brand-800 dark:bg-brand-900/40 dark:text-brand-200',
  完了:   'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200',
  保留:   'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200',
};

const TASK_COLOR: Record<TaskStatus, string> = {
  未着手: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
  完了:   'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-200',
};

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  return <span className={cn('badge', PROJECT_COLOR[status])}>{status}</span>;
}

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  return <span className={cn('badge', TASK_COLOR[status])}>{status}</span>;
}
