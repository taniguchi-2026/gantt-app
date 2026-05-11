import { useEffect, useState } from 'react';
import { Modal } from './Modal';
import {
  PROJECT_COLOR_PALETTE,
  PROJECT_STATUSES,
  type Project,
  type ProjectInput,
  type ProjectStatus,
} from '@/types/database';
import { cn } from '@/utils/cn';

interface Props {
  open: boolean;
  onClose: () => void;
  onSubmit: (input: ProjectInput) => Promise<void>;
  initial?: Project | null;
}

const EMPTY: ProjectInput = {
  title: '',
  issue: '',
  status: '進行中',
  color: PROJECT_COLOR_PALETTE[0],
  notes: '',
};

export function ProjectFormModal({ open, onClose, onSubmit, initial }: Props) {
  const [form, setForm] = useState<ProjectInput>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof ProjectInput, string>>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(
        initial
          ? {
              title: initial.title,
              issue: initial.issue ?? '',
              status: initial.status,
              color: initial.color,
              notes: initial.notes ?? '',
            }
          : EMPTY
      );
      setErrors({});
    }
  }, [open, initial]);

  const validate = (): boolean => {
    const e: typeof errors = {};
    if (!form.title.trim()) e.title = '案件名は必須です';
    if (form.title.length > 100) e.title = '案件名は100文字以内で入力してください';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSubmitting(true);
    try {
      await onSubmit({
        ...form,
        issue: form.issue?.trim() || null,
        notes: form.notes?.trim() || null,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? '案件を編集' : '新規案件を追加'}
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
          <label className="label">案件名 *</label>
          <input
            className="input"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="特集：地元商店街の魅力再発見"
          />
          {errors.title && <p className="mt-1 text-xs text-rose-600">{errors.title}</p>}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">掲載号</label>
            <input
              className="input"
              value={form.issue ?? ''}
              onChange={(e) => setForm({ ...form, issue: e.target.value })}
              placeholder="2026年6月号"
            />
          </div>
          <div>
            <label className="label">ステータス</label>
            <select
              className="input"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as ProjectStatus })}
            >
              {PROJECT_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="label">表示色</label>
          <div className="flex flex-wrap gap-2">
            {PROJECT_COLOR_PALETTE.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setForm({ ...form, color: c })}
                className={cn(
                  'h-7 w-7 rounded-md ring-2 ring-offset-2 ring-offset-white transition dark:ring-offset-slate-900',
                  form.color === c ? 'ring-brand-500' : 'ring-transparent'
                )}
                style={{ backgroundColor: c }}
                aria-label={`色 ${c}`}
              />
            ))}
          </div>
        </div>
        <div>
          <label className="label">備考</label>
          <textarea
            className="input min-h-[80px]"
            value={form.notes ?? ''}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            placeholder="関係者、参考リンクなど"
          />
        </div>
      </div>
    </Modal>
  );
}
