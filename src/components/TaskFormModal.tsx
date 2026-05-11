import { useEffect, useState } from 'react';
import { Modal } from './Modal';
import {
  TASK_STATUSES,
  TASK_TEMPLATES,
  type Task,
  type TaskInput,
  type TaskStatus,
} from '@/types/database';
import { useMemberStore } from '@/store/memberStore';
import { toISODate } from '@/utils/date';

interface Props {
  open: boolean;
  onClose: () => void;
  onSubmit: (input: TaskInput) => Promise<void>;
  projectId: string;
  initial?: Task | null;
  defaultDate?: string;
}

const buildEmpty = (projectId: string, defaultDate?: string): TaskInput => {
  const date = defaultDate ?? toISODate(new Date());
  return {
    project_id: projectId,
    title: TASK_TEMPLATES[0],
    date,
    end_date: date,
    status: '未着手',
    assignee: '',
    memo: '',
  };
};

export function TaskFormModal({
  open,
  onClose,
  onSubmit,
  projectId,
  initial,
  defaultDate,
}: Props) {
  const members = useMemberStore((s) => s.members);
  const [form, setForm] = useState<TaskInput>(buildEmpty(projectId, defaultDate));
  const [errors, setErrors] = useState<Partial<Record<keyof TaskInput, string>>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(
        initial
          ? {
              project_id: initial.project_id,
              title: initial.title,
              date: initial.date,
              end_date: initial.end_date ?? initial.date,
              status: initial.status,
              assignee: initial.assignee ?? '',
              memo: initial.memo ?? '',
            }
          : buildEmpty(projectId, defaultDate)
      );
      setErrors({});
    }
  }, [open, initial, projectId, defaultDate]);

  const validate = (): boolean => {
    const e: typeof errors = {};
    if (!form.title.trim()) e.title = '工程名は必須です';
    if (!form.date) e.date = '開始日は必須です';
    if (form.end_date && form.end_date < form.date) {
      e.end_date = '終了日は開始日以降にしてください';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSubmitting(true);
    try {
      const endDate = form.end_date && form.end_date >= form.date ? form.end_date : form.date;
      await onSubmit({
        ...form,
        end_date: endDate,
        assignee: form.assignee?.trim() || null,
        memo: form.memo?.trim() || null,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const isMultiDay = form.end_date && form.end_date !== form.date;

  const handleStartChange = (newStart: string) => {
    // 開始日を変更したとき、終了日が開始より前にならないように追従
    setForm((prev) => ({
      ...prev,
      date: newStart,
      end_date: prev.end_date && prev.end_date < newStart ? newStart : prev.end_date,
    }));
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? '工程を編集' : '工程を追加'}
      footer={
        <>
          <button className="btn-secondary" onClick={onClose} disabled={submitting}>
            キャンセル
          </button>
          <button className="btn-primary" onClick={handleSubmit} disabled={submitting}>
            {submitting ? '保存中...' : '保存'}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <label className="label">工程名 *</label>
          <input
            className="input"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            list="task-templates"
            placeholder="取材"
          />
          <datalist id="task-templates">
            {TASK_TEMPLATES.map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
          {errors.title && <p className="mt-1 text-xs text-rose-600">{errors.title}</p>}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">開始日 *</label>
            <input
              type="date"
              className="input"
              value={form.date}
              onChange={(e) => handleStartChange(e.target.value)}
            />
            {errors.date && <p className="mt-1 text-xs text-rose-600">{errors.date}</p>}
          </div>
          <div>
            <label className="label">
              終了日{' '}
              <span className="text-slate-400">（単日なら開始日と同じ）</span>
            </label>
            <input
              type="date"
              className="input"
              value={form.end_date ?? form.date}
              min={form.date}
              onChange={(e) => setForm({ ...form, end_date: e.target.value })}
            />
            {errors.end_date && <p className="mt-1 text-xs text-rose-600">{errors.end_date}</p>}
          </div>
        </div>
        {isMultiDay && (
          <p className="text-xs text-brand-600 dark:text-brand-300">
            複数日にまたがる工程として登録されます
          </p>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">ステータス</label>
            <select
              className="input"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as TaskStatus })}
            >
              {TASK_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">担当者</label>
            <input
              className="input"
              value={form.assignee ?? ''}
              onChange={(e) => setForm({ ...form, assignee: e.target.value })}
              list="member-names"
              placeholder="担当者名"
            />
            <datalist id="member-names">
              {members.map((m) => (
                <option key={m.id} value={m.name} />
              ))}
            </datalist>
          </div>
        </div>

        <div>
          <label className="label">メモ</label>
          <textarea
            className="input min-h-[80px]"
            value={form.memo ?? ''}
            onChange={(e) => setForm({ ...form, memo: e.target.value })}
            placeholder="補足事項"
          />
        </div>
      </div>
    </Modal>
  );
}
