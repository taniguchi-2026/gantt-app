import { useState } from 'react';
import { Modal } from './Modal';
import { ConfirmDialog } from './ConfirmDialog';
import { TaskStatusBadge } from './StatusBadge';
import type { Project, Task } from '@/types/database';
import { formatRangeFull, isDueToday, isOverdue, spanDays } from '@/utils/date';
import { useTaskStore } from '@/store/taskStore';
import { useUIStore } from '@/store/uiStore';

interface Props {
  open: boolean;
  task: Task | null;
  project: Project | null;
  onClose: () => void;
  onEdit: () => void;
  onNavigateToProject: () => void;
}

export function TaskDetailModal({
  open,
  task,
  project,
  onClose,
  onEdit,
  onNavigateToProject,
}: Props) {
  const updateTask = useTaskStore((s) => s.update);
  const removeTask = useTaskStore((s) => s.remove);
  const pushToast = useUIStore((s) => s.pushToast);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!task) return null;

  // 期限は終了日基準（単日の場合は date と同じ）
  const deadline = task.end_date ?? task.date;
  const overdue = task.status !== '完了' && isOverdue(deadline);
  const dueToday = task.status !== '完了' && isDueToday(deadline);
  const days = spanDays(task.date, deadline);

  const handleToggle = async () => {
    const next = task.status === '完了' ? '未着手' : '完了';
    await updateTask(task.id, { status: next });
    pushToast({
      type: 'success',
      message: next === '完了' ? '工程を完了にしました' : '工程を未着手に戻しました',
    });
  };

  const handleDelete = async () => {
    await removeTask(task.id);
    pushToast({ type: 'success', message: '工程を削除しました' });
    setConfirmDelete(false);
    onClose();
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title="工程の詳細"
        footer={
          <>
            <button className="btn-danger" onClick={() => setConfirmDelete(true)}>
              削除
            </button>
            <button className="btn-secondary" onClick={onEdit}>
              編集
            </button>
            <button className="btn-primary" onClick={handleToggle}>
              {task.status === '完了' ? '未着手に戻す' : '完了にする'}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {project && (
              <span
                className="h-3 w-3 rounded-full"
                style={{ backgroundColor: project.color }}
              />
            )}
            <span className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {task.title}
            </span>
            <TaskStatusBadge status={task.status} />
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

          <dl className="grid grid-cols-[80px_1fr] gap-x-4 gap-y-2 text-sm">
            <dt className="text-slate-500 dark:text-slate-400">案件</dt>
            <dd>
              {project ? (
                <button
                  onClick={onNavigateToProject}
                  className="text-brand-600 hover:underline dark:text-brand-300"
                >
                  {project.title} →
                </button>
              ) : (
                '—'
              )}
            </dd>

            <dt className="text-slate-500 dark:text-slate-400">掲載号</dt>
            <dd>{project?.issue || '—'}</dd>

            <dt className="text-slate-500 dark:text-slate-400">実施日</dt>
            <dd>
              {formatRangeFull(task.date, task.end_date)}
              {days > 1 && (
                <span className="ml-2 text-xs text-slate-500">（{days}日間）</span>
              )}
            </dd>

            <dt className="text-slate-500 dark:text-slate-400">担当者</dt>
            <dd>{task.assignee || '—'}</dd>

            <dt className="text-slate-500 dark:text-slate-400">メモ</dt>
            <dd className="whitespace-pre-wrap">{task.memo || '—'}</dd>
          </dl>
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmDelete}
        title="工程を削除"
        message={`「${task.title}」（${formatRangeFull(task.date, task.end_date)}）を削除します。よろしいですか？`}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </>
  );
}
