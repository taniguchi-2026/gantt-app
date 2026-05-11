import { useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProjectStore } from '@/store/projectStore';
import { useTaskStore } from '@/store/taskStore';
import { TaskStatusBadge, ProjectStatusBadge } from '@/components/StatusBadge';
import {
  endOfWeek,
  formatFullJP,
  formatRange,
  isDueToday,
  isOverdue,
  isWithinInterval,
  parseDate,
  startOfWeek,
} from '@/utils/date';
import { differenceInCalendarDays } from 'date-fns';
import { cn } from '@/utils/cn';

export function DashboardPage() {
  const navigate = useNavigate();
  const projects = useProjectStore((s) => s.projects);
  const fetchProjects = useProjectStore((s) => s.fetch);
  const tasks = useTaskStore((s) => s.tasks);
  const fetchTasks = useTaskStore((s) => s.fetch);

  useEffect(() => {
    fetchProjects();
    fetchTasks();
  }, [fetchProjects, fetchTasks]);

  const projectMap = useMemo(() => {
    const m = new Map(projects.map((p) => [p.id, p]));
    return m;
  }, [projects]);

  const today = new Date();
  const weekStart = startOfWeek(today, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(today, { weekStartsOn: 1 });

  // 今週の工程: 開始日 or 終了日が今週内、または期間が今週をまたぐ
  const thisWeekTasks = useMemo(() => {
    return tasks
      .filter((t) => {
        const start = parseDate(t.date);
        const end = parseDate(t.end_date ?? t.date);
        return (
          isWithinInterval(start, { start: weekStart, end: weekEnd }) ||
          isWithinInterval(end, { start: weekStart, end: weekEnd }) ||
          (start <= weekStart && end >= weekEnd)
        );
      })
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [tasks, weekStart, weekEnd]);

  const incompleteTasks = useMemo(() => tasks.filter((t) => t.status !== '完了'), [tasks]);
  // 期限切れ・本日判定は終了日（締め切り）基準
  const overdueTasks = useMemo(
    () => incompleteTasks.filter((t) => isOverdue(t.end_date ?? t.date)),
    [incompleteTasks]
  );
  const todayTasks = useMemo(
    () => incompleteTasks.filter((t) => isDueToday(t.end_date ?? t.date)),
    [incompleteTasks]
  );

  // 直近の締め切り（未完了 & 終了日が今日〜先14日）
  const upcomingTasks = useMemo(() => {
    return incompleteTasks
      .filter((t) => {
        const deadline = t.end_date ?? t.date;
        const diff = differenceInCalendarDays(parseDate(deadline), today);
        return diff >= 0 && diff <= 14;
      })
      .sort((a, b) => (a.end_date ?? a.date).localeCompare(b.end_date ?? b.date))
      .slice(0, 10);
  }, [incompleteTasks, today]);

  const activeProjects = projects.filter((p) => p.status === '進行中').length;

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 md:p-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
          ダッシュボード
        </h1>
        <p className="text-sm text-slate-500">{formatFullJP(today)}</p>
      </div>

      {/* サマリーカード */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <SummaryCard label="進行中の案件" value={activeProjects} tone="brand" />
        <SummaryCard label="未完了の工程" value={incompleteTasks.length} tone="slate" />
        <SummaryCard label="本日の工程" value={todayTasks.length} tone="amber" />
        <SummaryCard label="期限切れ" value={overdueTasks.length} tone="rose" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* 今週の工程 */}
        <div className="card">
          <div className="border-b border-slate-200 px-5 py-3 dark:border-slate-800">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              今週の工程
            </h2>
            <p className="text-xs text-slate-500">
              {formatFullJP(weekStart)} 〜 {formatFullJP(weekEnd)}
            </p>
          </div>
          {thisWeekTasks.length === 0 ? (
            <p className="p-6 text-center text-sm text-slate-500">今週の工程はありません。</p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {thisWeekTasks.map((t) => {
                const p = projectMap.get(t.project_id);
                return (
                  <li
                    key={t.id}
                    className="cursor-pointer px-5 py-3 transition hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    onClick={() => navigate(`/projects/${t.project_id}`)}
                  >
                    <div className="flex items-center gap-2">
                      {p && (
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: p.color }}
                        />
                      )}
                      <span className="text-sm font-medium">{t.title}</span>
                      <TaskStatusBadge status={t.status} />
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      {formatRange(t.date, t.end_date)}
                      {p && <> ・ {p.title}</>}
                      {t.assignee && <> ・ {t.assignee}</>}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* 直近の締め切り */}
        <div className="card">
          <div className="border-b border-slate-200 px-5 py-3 dark:border-slate-800">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              直近の締め切り
            </h2>
            <p className="text-xs text-slate-500">未完了の工程（14日以内）</p>
          </div>
          {upcomingTasks.length === 0 ? (
            <p className="p-6 text-center text-sm text-slate-500">
              直近の締め切りはありません。
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {upcomingTasks.map((t) => {
                const p = projectMap.get(t.project_id);
                const deadline = t.end_date ?? t.date;
                const days = differenceInCalendarDays(parseDate(deadline), today);
                return (
                  <li
                    key={t.id}
                    className="cursor-pointer px-5 py-3 transition hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    onClick={() => navigate(`/projects/${t.project_id}`)}
                  >
                    <div className="flex items-center gap-2">
                      {p && (
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: p.color }}
                        />
                      )}
                      <span className="text-sm font-medium">{t.title}</span>
                      <span
                        className={cn(
                          'badge',
                          days === 0
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200'
                            : days <= 3
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-200'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                        )}
                      >
                        {days === 0 ? '本日' : `あと${days}日`}
                      </span>
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      締切: {formatFullJP(deadline)}
                      {t.date !== deadline && <span className="ml-1">（{formatRange(t.date, deadline)}）</span>}
                      {p && <> ・ {p.title}</>}
                      {t.assignee && <> ・ {t.assignee}</>}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* 案件一覧（補足） */}
      {projects.length > 0 && (
        <div className="card">
          <div className="border-b border-slate-200 px-5 py-3 dark:border-slate-800">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              案件一覧
            </h2>
          </div>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {projects.map((p) => {
              const pTasks = tasks.filter((t) => t.project_id === p.id);
              const done = pTasks.filter((t) => t.status === '完了').length;
              return (
                <li
                  key={p.id}
                  className="flex cursor-pointer items-center gap-3 px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  onClick={() => navigate(`/projects/${p.id}`)}
                >
                  <span
                    className="h-3 w-3 shrink-0 rounded"
                    style={{ backgroundColor: p.color }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-medium">{p.title}</span>
                      <ProjectStatusBadge status={p.status} />
                      {p.issue && (
                        <span className="text-xs text-slate-500">{p.issue}</span>
                      )}
                    </div>
                  </div>
                  <span className="text-xs text-slate-500">
                    {done} / {pTasks.length} 工程
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

interface SummaryCardProps {
  label: string;
  value: number;
  tone: 'brand' | 'slate' | 'amber' | 'rose';
}

function SummaryCard({ label, value, tone }: SummaryCardProps) {
  const colors: Record<SummaryCardProps['tone'], string> = {
    brand: 'text-brand-600 dark:text-brand-300',
    slate: 'text-slate-700 dark:text-slate-200',
    amber: 'text-amber-600 dark:text-amber-300',
    rose:  'text-rose-600 dark:text-rose-300',
  };
  return (
    <div className="card-pad">
      <div className="text-xs text-slate-500">{label}</div>
      <div className={cn('mt-1 text-2xl font-bold', colors[tone])}>{value}</div>
    </div>
  );
}
