import { useState } from 'react';
import { BottomSheet } from './BottomSheet';
import { ConfirmDialog } from './ConfirmDialog';
import { useTaskStore } from '@/store/taskStore';
import { useUIStore } from '@/store/uiStore';
import { addDaysISO, formatFullJP, spanDays } from '@/utils/date';
import type { Project, Task } from '@/types/database';

interface Props {
  open: boolean;
  task: Task | null;
  project: Project | null;
  onClose: () => void;
  onOpenDetail: () => void;
}

const STEP_BTN =
  'flex h-11 min-w-[44px] items-center justify-center rounded-full bg-slate-100 px-3 text-sm font-bold text-slate-700 hover:bg-slate-200 active:bg-slate-300 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700';

const ROW =
  'flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-3 dark:border-slate-800 dark:bg-slate-900';

export function MobileBarActionSheet({
  open,
  task,
  project,
  onClose,
  onOpenDetail,
}: Props) {
  const updateTask = useTaskStore((s) => s.update);
  const removeTask = useTaskStore((s) => s.remove);
  const pushToast = useUIStore((s) => s.pushToast);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!task) return null;

  const start = task.date;
  const end = task.end_date ?? task.date;
  const days = spanDays(start, end);

  const shiftStart = async (delta: number) => {
    const ns = addDaysISO(start, delta);
    if (ns > end) {
      pushToast({ type: 'info', message: '開始日は終了日以前にしてください' });
      return;
    }
    await updateTask(task.id, { date: ns });
    pushToast({ type: 'success', message: '開始日を変更しました' });
  };

  const shiftEnd = async (delta: number) => {
    const ne = addDaysISO(end, delta);
    if (ne < start) {
      pushToast({ type: 'info', message: '終了日は開始日以降にしてください' });
      return;
    }
    await updateTask(task.id, { end_date: ne });
    pushToast({ type: 'success', message: '終了日を変更しました' });
  };

  const shiftWhole = async (delta: number) => {
    const ns = addDaysISO(start, delta);
    const ne = addDaysISO(end, delta);
    await updateTask(task.id, { date: ns, end_date: ne });
    pushToast({ type: 'success', message: '工程を移動しました' });
  };

  const toggleComplete = async () => {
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
      <BottomSheet open={open} onClose={onClose} title="工程を編集">
        <div className="space-y-4">
          {/* ヘッダ */}
          <div className="flex items-start gap-2">
            {project && (
              <span
                className="mt-1.5 h-3 w-3 shrink-0 rounded-full"
                style={{ backgroundColor: project.color }}
                aria-hidden
              />
            )}
            <div className="min-w-0 flex-1">
              <div className="truncate text-base font-semibold text-slate-900 dark:text-slate-100">
                {task.title}
              </div>
              <div className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                {project?.title ?? ''}
                {project?.issue ? ` ・ ${project.issue}` : ''}
              </div>
              <div className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                {formatFullJP(start)}
                {start !== end && ` 〜 ${formatFullJP(end)}`}
                <span className="ml-2 text-slate-400">（{days}日間）</span>
              </div>
            </div>
          </div>

          {/* 開始日ステッパー */}
          <div className={ROW}>
            <div className="text-sm font-medium text-slate-700 dark:text-slate-200">
              開始日
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                className={STEP_BTN}
                onClick={() => shiftStart(-7)}
                aria-label="開始日を1週間前へ"
              >
                −7
              </button>
              <button
                type="button"
                className={STEP_BTN}
                onClick={() => shiftStart(-1)}
                aria-label="開始日を1日前へ"
              >
                −1
              </button>
              <button
                type="button"
                className={STEP_BTN}
                onClick={() => shiftStart(1)}
                aria-label="開始日を1日後へ"
              >
                +1
              </button>
              <button
                type="button"
                className={STEP_BTN}
                onClick={() => shiftStart(7)}
                aria-label="開始日を1週間後へ"
              >
                +7
              </button>
            </div>
          </div>

          {/* 終了日ステッパー */}
          <div className={ROW}>
            <div className="text-sm font-medium text-slate-700 dark:text-slate-200">
              終了日
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                className={STEP_BTN}
                onClick={() => shiftEnd(-7)}
                aria-label="終了日を1週間前へ"
              >
                −7
              </button>
              <button
                type="button"
                className={STEP_BTN}
                onClick={() => shiftEnd(-1)}
                aria-label="終了日を1日前へ"
              >
                −1
              </button>
              <button
                type="button"
                className={STEP_BTN}
                onClick={() => shiftEnd(1)}
                aria-label="終了日を1日後へ"
              >
                +1
              </button>
              <button
                type="button"
                className={STEP_BTN}
                onClick={() => shiftEnd(7)}
                aria-label="終了日を1週間後へ"
              >
                +7
              </button>
            </div>
          </div>

          {/* 全体を移動 */}
          <div className={ROW}>
            <div className="text-sm font-medium text-slate-700 dark:text-slate-200">
              全体を移動
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                className={STEP_BTN}
                onClick={() => shiftWhole(-7)}
                aria-label="全体を1週間前へ"
              >
                −7
              </button>
              <button
                type="button"
                className={STEP_BTN}
                onClick={() => shiftWhole(-1)}
                aria-label="全体を1日前へ"
              >
                −1
              </button>
              <button
                type="button"
                className={STEP_BTN}
                onClick={() => shiftWhole(1)}
                aria-label="全体を1日後へ"
              >
                +1
              </button>
              <button
                type="button"
                className={STEP_BTN}
                onClick={() => shiftWhole(7)}
                aria-label="全体を1週間後へ"
              >
                +7
              </button>
            </div>
          </div>

          {/* 完了トグル / 詳細 / 削除 */}
          <div className="grid grid-cols-1 gap-2 pt-2">
            <button
              type="button"
              onClick={toggleComplete}
              className="btn-primary min-h-[44px] w-full"
            >
              {task.status === '完了' ? '未着手に戻す' : '完了にする'}
            </button>
            <button
              type="button"
              onClick={onOpenDetail}
              className="btn-secondary min-h-[44px] w-full"
            >
              詳細・編集を開く
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="btn-danger min-h-[44px] w-full"
            >
              削除
            </button>
          </div>
        </div>
      </BottomSheet>

      <ConfirmDialog
        open={confirmDelete}
        title="工程を削除"
        message={`「${task.title}」を削除します。よろしいですか？`}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </>
  );
}
