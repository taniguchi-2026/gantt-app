import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useProjectStore } from '@/store/projectStore';
import { useTaskStore } from '@/store/taskStore';
import { useMemberStore } from '@/store/memberStore';
import { useUIStore } from '@/store/uiStore';
import { ProjectFormModal } from '@/components/ProjectFormModal';
import { TaskFormModal } from '@/components/TaskFormModal';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ProjectStatusBadge, TaskStatusBadge } from '@/components/StatusBadge';
import type { ProjectInput, Task, TaskInput } from '@/types/database';
import { formatRangeFull, isDueToday, isOverdue, spanDays } from '@/utils/date';
import { cn } from '@/utils/cn';

export function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const projects = useProjectStore((s) => s.projects);
  const fetchProjects = useProjectStore((s) => s.fetch);
  const updateProject = useProjectStore((s) => s.update);
  const removeProject = useProjectStore((s) => s.remove);

  const tasks = useTaskStore((s) => s.tasks);
  const fetchTasks = useTaskStore((s) => s.fetch);
  const createTask = useTaskStore((s) => s.create);
  const updateTask = useTaskStore((s) => s.update);
  const removeTask = useTaskStore((s) => s.remove);

  const fetchMembers = useMemberStore((s) => s.fetch);
  const pushToast = useUIStore((s) => s.pushToast);

  const [projectEditOpen, setProjectEditOpen] = useState(false);
  const [taskModal, setTaskModal] = useState<{ open: boolean; initial: Task | null }>({
    open: false,
    initial: null,
  });
  const [confirmDeleteProject, setConfirmDeleteProject] = useState(false);
  const [confirmDeleteTask, setConfirmDeleteTask] = useState<Task | null>(null);

  useEffect(() => {
    if (projects.length === 0) fetchProjects();
    fetchTasks();
    fetchMembers();
  }, [fetchProjects, fetchTasks, fetchMembers, projects.length]);

  const project = useMemo(() => projects.find((p) => p.id === id), [projects, id]);
  const projectTasks = useMemo(
    () => tasks.filter((t) => t.project_id === id).sort((a, b) => a.date.localeCompare(b.date)),
    [tasks, id]
  );

  if (!project) {
    return (
      <div className="p-6">
        <button onClick={() => navigate('/gantt')} className="btn-secondary mb-4">
          ← ガントチャートへ戻る
        </button>
        <p className="text-slate-500">案件が見つかりません。</p>
      </div>
    );
  }

  const handleSaveProject = async (input: ProjectInput) => {
    await updateProject(project.id, input);
    pushToast({ type: 'success', message: '案件を更新しました' });
  };

  const handleSaveTask = async (input: TaskInput) => {
    if (taskModal.initial) {
      await updateTask(taskModal.initial.id, input);
      pushToast({ type: 'success', message: '工程を更新しました' });
    } else {
      await createTask(input);
      pushToast({ type: 'success', message: '工程を追加しました' });
    }
  };

  const handleDeleteProject = async () => {
    await removeProject(project.id);
    pushToast({ type: 'success', message: '案件を削除しました' });
    setConfirmDeleteProject(false);
    navigate('/gantt');
  };

  const handleDeleteTask = async () => {
    if (!confirmDeleteTask) return;
    await removeTask(confirmDeleteTask.id);
    pushToast({ type: 'success', message: '工程を削除しました' });
    setConfirmDeleteTask(null);
  };

  const toggleTaskStatus = async (t: Task) => {
    const next = t.status === '完了' ? '未着手' : '完了';
    await updateTask(t.id, { status: next });
    pushToast({
      type: 'success',
      message: next === '完了' ? '工程を完了にしました' : '工程を未着手に戻しました',
    });
  };

  const completed = projectTasks.filter((t) => t.status === '完了').length;
  const total = projectTasks.length;

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 md:p-6">
      <div>
        <button onClick={() => navigate('/gantt')} className="btn-ghost px-0 text-sm">
          ← ガントチャートへ戻る
        </button>
      </div>

      {/* 案件情報 */}
      <div className="card-pad space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span
              className="mt-1 h-4 w-4 shrink-0 rounded"
              style={{ backgroundColor: project.color }}
              aria-hidden
            />
            <div>
              <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                {project.title}
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-500">
                <ProjectStatusBadge status={project.status} />
                {project.issue && <span>掲載号: {project.issue}</span>}
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <button className="btn-secondary" onClick={() => setProjectEditOpen(true)}>
              編集
            </button>
            <button className="btn-danger" onClick={() => setConfirmDeleteProject(true)}>
              削除
            </button>
          </div>
        </div>
        {project.notes && (
          <p className="whitespace-pre-wrap rounded-md bg-slate-50 p-3 text-sm text-slate-700 dark:bg-slate-800/40 dark:text-slate-300">
            {project.notes}
          </p>
        )}
        <div className="flex items-center gap-4 text-xs text-slate-500">
          <span>進捗: {completed} / {total} 工程完了</span>
          {total > 0 && (
            <div className="h-1.5 w-32 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="h-full bg-brand-500 transition-all"
                style={{ width: `${(completed / total) * 100}%` }}
              />
            </div>
          )}
        </div>
      </div>

      {/* 工程一覧 */}
      <div className="card">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3 dark:border-slate-800">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">工程一覧</h2>
          <button
            className="btn-primary"
            onClick={() => setTaskModal({ open: true, initial: null })}
          >
            + 工程を追加
          </button>
        </div>

        {projectTasks.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">
            工程がまだ登録されていません。
          </p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {projectTasks.map((t) => {
              const deadline = t.end_date ?? t.date;
              const overdue = t.status !== '完了' && isOverdue(deadline);
              const dueToday = t.status !== '完了' && isDueToday(deadline);
              const days = spanDays(t.date, deadline);
              return (
                <li
                  key={t.id}
                  className={cn(
                    'flex flex-wrap items-center gap-3 px-5 py-3',
                    overdue && 'bg-rose-50/50 dark:bg-rose-900/10',
                    dueToday && 'bg-amber-50/50 dark:bg-amber-900/10'
                  )}
                >
                  <input
                    type="checkbox"
                    checked={t.status === '完了'}
                    onChange={() => toggleTaskStatus(t)}
                    className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                    aria-label={`${t.title}の完了状態を切替`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          'font-medium',
                          t.status === '完了' && 'text-slate-400 line-through'
                        )}
                      >
                        {t.title}
                      </span>
                      <TaskStatusBadge status={t.status} />
                      {overdue && (
                        <span className="badge bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-200">
                          期限切れ
                        </span>
                      )}
                      {dueToday && (
                        <span className="badge bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
                          本日
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      {formatRangeFull(t.date, t.end_date)}
                      {days > 1 && <span className="ml-1">（{days}日間）</span>}
                      {t.assignee && <> ・ 担当: {t.assignee}</>}
                    </div>
                    {t.memo && (
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{t.memo}</p>
                    )}
                  </div>
                  <div className="flex gap-1">
                    <button
                      className="btn-ghost px-2"
                      onClick={() => setTaskModal({ open: true, initial: t })}
                      aria-label="編集"
                    >
                      ✎
                    </button>
                    <button
                      className="btn-ghost px-2 text-rose-500"
                      onClick={() => setConfirmDeleteTask(t)}
                      aria-label="削除"
                    >
                      🗑
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <ProjectFormModal
        open={projectEditOpen}
        onClose={() => setProjectEditOpen(false)}
        onSubmit={handleSaveProject}
        initial={project}
      />
      <TaskFormModal
        open={taskModal.open}
        onClose={() => setTaskModal({ open: false, initial: null })}
        onSubmit={handleSaveTask}
        projectId={project.id}
        initial={taskModal.initial}
      />
      <ConfirmDialog
        open={confirmDeleteProject}
        title="案件を削除"
        message={`「${project.title}」を削除します。関連する工程もすべて削除されます。よろしいですか？`}
        onConfirm={handleDeleteProject}
        onCancel={() => setConfirmDeleteProject(false)}
      />
      <ConfirmDialog
        open={!!confirmDeleteTask}
        title="工程を削除"
        message={`「${confirmDeleteTask?.title}」（${
          confirmDeleteTask ? formatRangeFull(confirmDeleteTask.date, confirmDeleteTask.end_date) : ''
        }）を削除します。よろしいですか？`}
        onConfirm={handleDeleteTask}
        onCancel={() => setConfirmDeleteTask(null)}
      />
    </div>
  );
}
