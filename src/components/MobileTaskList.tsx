import { useMemo, useState } from 'react';
import { addDays, format } from 'date-fns';
import { ja } from 'date-fns/locale';
import { useProjectStore } from '@/store/projectStore';
import { useTaskStore } from '@/store/taskStore';
import {
  isDueToday,
  isOverdue,
  isToday,
  spanDays,
  toISODate,
} from '@/utils/date';
import { TaskStatusBadge } from './StatusBadge';
import { cn } from '@/utils/cn';
import type { Project, Task } from '@/types/database';

interface Props {
  reference: Date;
  statusFilter: 'すべて' | '進行中' | '完了' | '保留';
  onTaskClick: (task: Task) => void;
  onProjectClick: (projectId: string) => void;
}

export function MobileTaskList({
  reference,
  statusFilter,
  onTaskClick,
  onProjectClick,
}: Props) {
  const projects = useProjectStore((s) => s.projects);
  const tasks = useTaskStore((s) => s.tasks);
  const [daysAhead, setDaysAhead] = useState(14);

  const projectMap = useMemo(
    () => new Map(projects.map((p) => [p.id, p])),
    [projects]
  );

  // statusFilter に応じてプロジェクトをフィルタ
  const visibleProjectIds = useMemo(() => {
    const filtered =
      statusFilter === 'すべて'
        ? projects
        : projects.filter((p) => p.status === statusFilter);
    return new Set(filtered.map((p) => p.id));
  }, [projects, statusFilter]);

  // 表示する日付セクション（基準日の3日前 〜 daysAhead日後）
  const sections = useMemo(() => {
    const list: Array<{ date: Date; iso: string; tasks: Task[] }> = [];
    for (let i = -3; i < daysAhead; i++) {
      const d = addDays(reference, i);
      const iso = toISODate(d);
      const dayTasks = tasks
        .filter((t) => visibleProjectIds.has(t.project_id))
        .filter((t) => {
          const end = t.end_date ?? t.date;
          return t.date <= iso && iso <= end;
        })
        .sort((a, b) => {
          // 開始日が今日のものを先に
          if (a.date === iso && b.date !== iso) return -1;
          if (b.date === iso && a.date !== iso) return 1;
          return a.title.localeCompare(b.title);
        });
      list.push({ date: d, iso, tasks: dayTasks });
    }
    return list;
  }, [tasks, reference, daysAhead, visibleProjectIds]);

  return (
    <div className="space-y-3 p-3">
      <p className="text-center text-xs text-slate-500 dark:text-slate-400">
        日付ごとのタスク一覧（タップで詳細）
      </p>

      {sections.map(({ date, iso, tasks: dayTasks }) => {
        const today = isToday(date);
        return (
          <section
            key={iso}
            className={cn(
              'overflow-hidden rounded-xl border bg-white shadow-sm dark:bg-slate-900',
              today
                ? 'border-amber-300 ring-2 ring-amber-200 dark:border-amber-500 dark:ring-amber-900/50'
                : 'border-slate-200 dark:border-slate-800'
            )}
          >
            <header
              className={cn(
                'flex items-center justify-between px-3 py-1.5 text-[13px]',
                today
                  ? 'bg-amber-100 text-amber-900 dark:bg-amber-900/30 dark:text-amber-100'
                  : 'bg-slate-50 text-slate-700 dark:bg-slate-900/60 dark:text-slate-200'
              )}
            >
              <div className="flex items-center gap-2">
                <span className="font-semibold">
                  {format(date, 'M/d', { locale: ja })}
                  <span className="ml-1 text-[10px] opacity-70">
                    ({format(date, 'E', { locale: ja })})
                  </span>
                </span>
                {today && (
                  <span className="rounded-full bg-amber-500 px-1.5 py-0.5 text-[9px] font-bold text-white">
                    今日
                  </span>
                )}
              </div>
              <span className="text-[10px] opacity-70">{dayTasks.length}件</span>
            </header>

            {dayTasks.length === 0 ? (
              <p className="px-4 py-4 text-center text-xs text-slate-400 dark:text-slate-500">
                予定なし
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {dayTasks.map((t) => (
                  <TaskRow
                    key={t.id}
                    task={t}
                    project={projectMap.get(t.project_id) ?? null}
                    sectionISO={iso}
                    onTaskClick={onTaskClick}
                    onProjectClick={onProjectClick}
                  />
                ))}
              </ul>
            )}
          </section>
        );
      })}

      <div className="pt-2 text-center">
        <button
          onClick={() => setDaysAhead((n) => n + 14)}
          className="btn-secondary text-xs"
        >
          さらに2週間表示
        </button>
      </div>
    </div>
  );
}

interface TaskRowProps {
  task: Task;
  project: Project | null;
  sectionISO: string;
  onTaskClick: (t: Task) => void;
  onProjectClick: (id: string) => void;
}

function TaskRow({
  task,
  project,
  sectionISO,
  onTaskClick,
  onProjectClick,
}: TaskRowProps) {
  const endISO = task.end_date ?? task.date;
  const overdue = task.status !== '完了' && isOverdue(endISO);
  const dueToday = task.status !== '完了' && isDueToday(endISO);
  const days = spanDays(task.date, endISO);
  const isStart = task.date === sectionISO;
  const isEnd = endISO === sectionISO;
  const continuation = !isStart && !isEnd;

  return (
    <li
      onClick={() => onTaskClick(task)}
      className="flex cursor-pointer items-stretch gap-2 px-3 py-2 transition active:bg-slate-100 dark:active:bg-slate-800"
    >
      <span
        className="w-1 shrink-0 rounded"
        style={{ backgroundColor: project?.color ?? '#94a3b8' }}
        aria-hidden
      />
      <div className="min-w-0 flex-1">
        {/* 1行目: 工程名 + 期間 + 状態バッジ */}
        <div className="flex items-center gap-1.5">
          <span
            className={cn(
              'truncate text-[13px] font-semibold text-slate-900 dark:text-slate-100',
              task.status === '完了' && 'text-slate-400 line-through dark:text-slate-500'
            )}
          >
            {task.title}
          </span>
          {days > 1 && (
            <span className="shrink-0 text-[10px] text-slate-500">
              {isStart && '開始'}
              {isEnd && '締切'}
              {continuation && '継続'}
              ・{days}日
            </span>
          )}
          <span className="shrink-0">
            {overdue ? (
              <span className="badge bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-200">
                期限切れ
              </span>
            ) : dueToday && isEnd ? (
              <span className="badge bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
                本日締切
              </span>
            ) : (
              <TaskStatusBadge status={task.status} />
            )}
          </span>
        </div>
        {/* 2行目: 案件名 + 担当者（1行に収めて truncate） */}
        <div className="mt-0.5 flex min-w-0 items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400">
          {project && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onProjectClick(project.id);
              }}
              className="min-w-0 truncate hover:underline"
              title={project.title}
            >
              {project.title}
            </button>
          )}
          {task.assignee && (
            <span className="shrink-0">・{task.assignee}</span>
          )}
        </div>
      </div>
      <span className="shrink-0 self-center text-slate-300 dark:text-slate-600">›</span>
    </li>
  );
}
