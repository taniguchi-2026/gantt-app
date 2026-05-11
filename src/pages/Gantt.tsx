import { useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  addDaysISO,
  addMonths,
  buildGanttRange,
  formatJP,
  isDueToday,
  isOverdue,
  isToday,
  isWeekend,
  spanDays,
  toISODate,
} from '@/utils/date';
import { format } from 'date-fns';
import { ja } from 'date-fns/locale';
import { useProjectStore } from '@/store/projectStore';
import { useTaskStore } from '@/store/taskStore';
import { useMemberStore } from '@/store/memberStore';
import { useUIStore } from '@/store/uiStore';
import { ProjectFormModal } from '@/components/ProjectFormModal';
import { TaskFormModal } from '@/components/TaskFormModal';
import { TaskDetailModal } from '@/components/TaskDetailModal';
import {
  TaskPalette,
  DRAG_TYPE_TEMPLATE,
  DRAG_TYPE_TASK,
} from '@/components/TaskPalette';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ProjectStatusBadge } from '@/components/StatusBadge';
import type { Project, ProjectInput, Task, TaskInput } from '@/types/database';
import { cn } from '@/utils/cn';

const CELL_W = 56; // 1日あたりの幅(px) - 文字を見やすく拡大
const ROW_H = 72;  // 行の高さ(px)
const SIDEBAR_W = 256; // 左固定列の幅

export function GanttPage() {
  const navigate = useNavigate();
  const projects = useProjectStore((s) => s.projects);
  const fetchProjects = useProjectStore((s) => s.fetch);
  const createProject = useProjectStore((s) => s.create);
  const updateProject = useProjectStore((s) => s.update);
  const removeProject = useProjectStore((s) => s.remove);

  const tasks = useTaskStore((s) => s.tasks);
  const fetchTasks = useTaskStore((s) => s.fetch);
  const createTask = useTaskStore((s) => s.create);
  const updateTask = useTaskStore((s) => s.update);

  const fetchMembers = useMemberStore((s) => s.fetch);
  const pushToast = useUIStore((s) => s.pushToast);

  const [reference, setReference] = useState(new Date());
  const [statusFilter, setStatusFilter] = useState<'すべて' | '進行中' | '完了' | '保留'>('すべて');

  const [projectModal, setProjectModal] = useState<{ open: boolean; initial: Project | null }>({
    open: false,
    initial: null,
  });
  const [taskFormModal, setTaskFormModal] = useState<{
    open: boolean;
    projectId: string;
    defaultDate?: string;
    initial?: Task | null;
  }>({ open: false, projectId: '' });
  const [taskDetail, setTaskDetail] = useState<Task | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Project | null>(null);
  const [dragOver, setDragOver] = useState<{ projectId: string; date: string } | null>(null);

  // バー端のリサイズ用ステート
  const [resize, setResize] = useState<{
    task: Task;
    side: 'start' | 'end';
    previewISO: string;
    initialMouseX: number;
  } | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const didScrollToday = useRef(false);

  useEffect(() => {
    fetchProjects();
    fetchTasks();
    fetchMembers();
  }, [fetchProjects, fetchTasks, fetchMembers]);

  const range = useMemo(() => buildGanttRange(reference), [reference]);

  // 基準日が変わったら自動スクロールフラグをリセット
  useEffect(() => {
    didScrollToday.current = false;
  }, [reference]);

  const visibleProjects = useMemo(() => {
    if (statusFilter === 'すべて') return projects;
    return projects.filter((p) => p.status === statusFilter);
  }, [projects, statusFilter]);

  const tasksByProject = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const t of tasks) {
      if (!map.has(t.project_id)) map.set(t.project_id, []);
      map.get(t.project_id)!.push(t);
    }
    return map;
  }, [tasks]);

  const dayIndex = useMemo(() => {
    const map = new Map<string, number>();
    range.days.forEach((d, i) => map.set(toISODate(d), i));
    return map;
  }, [range.days]);

  // 今日の列に自動スクロール（データ読み込み後 / 初回のみ）
  useEffect(() => {
    if (didScrollToday.current) return;
    if (!scrollRef.current) return;
    if (visibleProjects.length === 0) return;
    const todayIdx = range.days.findIndex((d) => isToday(d));
    if (todayIdx < 0) return;

    const container = scrollRef.current;
    // 今日の列を画面中央に来るように
    const target = SIDEBAR_W + todayIdx * CELL_W - container.clientWidth / 2 + CELL_W / 2;
    container.scrollTo({ left: Math.max(0, target), behavior: 'smooth' });
    didScrollToday.current = true;
  }, [range.days, visibleProjects.length]);

  const handleSaveProject = async (input: ProjectInput) => {
    if (projectModal.initial) {
      await updateProject(projectModal.initial.id, input);
      pushToast({ type: 'success', message: '案件を更新しました' });
    } else {
      await createProject(input);
      pushToast({ type: 'success', message: '案件を追加しました' });
    }
  };

  const handleSaveTask = async (input: TaskInput) => {
    if (taskFormModal.initial) {
      await updateTask(taskFormModal.initial.id, input);
      pushToast({ type: 'success', message: '工程を更新しました' });
    } else {
      await createTask(input);
      pushToast({ type: 'success', message: '工程を追加しました' });
    }
  };

  const handleDeleteProject = async () => {
    if (!confirmDelete) return;
    await removeProject(confirmDelete.id);
    pushToast({ type: 'success', message: '案件を削除しました' });
    setConfirmDelete(null);
  };

  const handleTodayClick = () => {
    setReference(new Date());
    didScrollToday.current = false;
  };

  // --- バー端ドラッグでのリサイズ ---
  const startResize = (side: 'start' | 'end', task: Task, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setResize({
      task,
      side,
      previewISO: side === 'end' ? task.end_date ?? task.date : task.date,
      initialMouseX: e.clientX,
    });
  };

  useEffect(() => {
    if (!resize) return;

    const onMove = (e: MouseEvent) => {
      const dx = e.clientX - resize.initialMouseX;
      const deltaCells = Math.round(dx / CELL_W);

      if (resize.side === 'end') {
        const initialEndIdx = dayIndex.get(resize.task.end_date ?? resize.task.date);
        const startIdx = dayIndex.get(resize.task.date);
        if (initialEndIdx === undefined || startIdx === undefined) return;
        const newEndIdx = Math.max(
          startIdx,
          Math.min(range.days.length - 1, initialEndIdx + deltaCells)
        );
        const newEndISO = toISODate(range.days[newEndIdx]);
        setResize((prev) => (prev ? { ...prev, previewISO: newEndISO } : null));
      } else {
        const initialStartIdx = dayIndex.get(resize.task.date);
        const endIdx = dayIndex.get(resize.task.end_date ?? resize.task.date);
        if (initialStartIdx === undefined || endIdx === undefined) return;
        const newStartIdx = Math.max(
          0,
          Math.min(endIdx, initialStartIdx + deltaCells)
        );
        const newStartISO = toISODate(range.days[newStartIdx]);
        setResize((prev) => (prev ? { ...prev, previewISO: newStartISO } : null));
      }
    };

    const onUp = async () => {
      const r = resize;
      setResize(null);
      if (!r) return;

      if (r.side === 'end') {
        const originalEnd = r.task.end_date ?? r.task.date;
        if (r.previewISO !== originalEnd) {
          await updateTask(r.task.id, { end_date: r.previewISO });
          pushToast({ type: 'success', message: '期間を変更しました' });
        }
      } else {
        if (r.previewISO !== r.task.date) {
          const endISO = r.task.end_date ?? r.task.date;
          // 終了日より後ろに来た場合は終了日も追従
          const newEnd = r.previewISO > endISO ? r.previewISO : endISO;
          await updateTask(r.task.id, { date: r.previewISO, end_date: newEnd });
          pushToast({ type: 'success', message: '期間を変更しました' });
        }
      }
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [resize, dayIndex, range.days, updateTask, pushToast]);

  // --- ドラッグ&ドロップ ---
  const handleCellDragOver = (e: DragEvent<HTMLDivElement>) => {
    if (
      e.dataTransfer.types.includes(DRAG_TYPE_TEMPLATE) ||
      e.dataTransfer.types.includes(DRAG_TYPE_TASK)
    ) {
      e.preventDefault();
      e.dataTransfer.dropEffect = e.dataTransfer.types.includes(DRAG_TYPE_TASK)
        ? 'move'
        : 'copy';
    }
  };

  const handleCellDragEnter = (projectId: string, date: string) => {
    setDragOver({ projectId, date });
  };

  const handleCellDragLeave = () => {
    setDragOver(null);
  };

  const handleCellDrop = async (
    projectId: string,
    date: string,
    e: DragEvent<HTMLDivElement>
  ) => {
    e.preventDefault();
    setDragOver(null);

    const template = e.dataTransfer.getData(DRAG_TYPE_TEMPLATE);
    const taskId = e.dataTransfer.getData(DRAG_TYPE_TASK);

    if (template) {
      await createTask({
        project_id: projectId,
        title: template,
        date,
        end_date: date,
        status: '未着手',
        assignee: null,
        memo: null,
      });
      pushToast({ type: 'success', message: `「${template}」を追加しました` });
    } else if (taskId) {
      const target = tasks.find((t) => t.id === taskId);
      if (!target) return;
      if (target.project_id === projectId && target.date === date) return;

      // 期間を維持したまま移動
      const duration = spanDays(target.date, target.end_date ?? target.date) - 1;
      const newEnd = addDaysISO(date, duration);
      await updateTask(taskId, { project_id: projectId, date, end_date: newEnd });
      pushToast({ type: 'success', message: '工程を移動しました' });
    }
  };

  const handleTaskDragStart = (taskId: string, e: DragEvent<HTMLButtonElement>) => {
    e.dataTransfer.setData(DRAG_TYPE_TASK, taskId);
    e.dataTransfer.effectAllowed = 'move';
  };

  // 月見出しグルーピング
  const monthGroups = useMemo(() => {
    const groups: { label: string; span: number }[] = [];
    for (const d of range.days) {
      const label = format(d, 'yyyy年M月', { locale: ja });
      const last = groups[groups.length - 1];
      if (last && last.label === label) last.span += 1;
      else groups.push({ label, span: 1 });
    }
    return groups;
  }, [range.days]);

  const detailProject = taskDetail
    ? projects.find((p) => p.id === taskDetail.project_id) ?? null
    : null;

  return (
    <div className="flex h-full flex-col">
      {/* ツールバー */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2">
          <button
            className="btn-secondary"
            onClick={() => setReference(addMonths(reference, -1))}
            aria-label="前月"
          >
            ‹
          </button>
          <button className="btn-secondary" onClick={handleTodayClick}>
            今月
          </button>
          <button
            className="btn-secondary"
            onClick={() => setReference(addMonths(reference, 1))}
            aria-label="翌月"
          >
            ›
          </button>
          <span className="ml-2 text-sm font-medium text-slate-700 dark:text-slate-200">
            {format(reference, 'yyyy年M月', { locale: ja })} 基準
          </span>
        </div>
        <div className="flex items-center gap-2">
          <select
            className="input w-auto"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          >
            <option value="すべて">すべて</option>
            <option value="進行中">進行中</option>
            <option value="完了">完了</option>
            <option value="保留">保留</option>
          </select>
          <button
            className="btn-primary"
            onClick={() => setProjectModal({ open: true, initial: null })}
          >
            + 案件追加
          </button>
        </div>
      </div>

      {/* 工程テンプレートパレット */}
      <TaskPalette />

      {/* 凡例 */}
      <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-slate-50 px-4 py-2 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-300">
        <span>凡例:</span>
        <span className="flex items-center gap-1">
          <span className="h-3 w-3 rounded bg-amber-300" />当日
        </span>
        <span className="flex items-center gap-1">
          <span className="h-3 w-3 rounded bg-rose-400" />期限切れ（未完了）
        </span>
        <span className="flex items-center gap-1">
          <span className="h-3 w-3 rounded bg-emerald-400" />完了
        </span>
        <span className="text-slate-500">
          ・バッジクリック=詳細 / 本体ドラッグ=移動 / 端ドラッグ=期間変更
        </span>
      </div>

      {/* チャート本体 */}
      <div ref={scrollRef} className="gantt-scroll min-h-0 flex-1 overflow-auto">
        {visibleProjects.length === 0 ? (
          <div className="flex h-full items-center justify-center p-10 text-sm text-slate-500">
            案件がありません。「+ 案件追加」から作成してください。
          </div>
        ) : (
          <div className="inline-block min-w-full">
            <div className="flex">
              {/* 左固定列：案件名 */}
              <div
                className="sticky left-0 z-10 shrink-0 border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                style={{ width: SIDEBAR_W }}
              >
                <div className="h-14 border-b border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
                  案件
                </div>
                {visibleProjects.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center gap-2 border-b border-slate-100 px-3 dark:border-slate-800"
                    style={{ height: ROW_H }}
                  >
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: p.color }}
                    />
                    <div className="min-w-0 flex-1">
                      <button
                        onClick={() => navigate(`/projects/${p.id}`)}
                        className="block truncate text-left text-sm font-medium text-slate-800 hover:text-brand-700 dark:text-slate-100"
                        title={p.title}
                      >
                        {p.title}
                      </button>
                      <div className="flex items-center gap-1.5">
                        <ProjectStatusBadge status={p.status} />
                        {p.issue && (
                          <span className="text-[10px] text-slate-500">{p.issue}</span>
                        )}
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col gap-1">
                      <button
                        onClick={() => setProjectModal({ open: true, initial: p })}
                        className="text-xs text-slate-400 hover:text-brand-600"
                        title="編集"
                      >
                        ✎
                      </button>
                      <button
                        onClick={() => setConfirmDelete(p)}
                        className="text-xs text-slate-400 hover:text-rose-600"
                        title="削除"
                      >
                        🗑
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* 右側：日付グリッド */}
              <div>
                {/* 月見出し */}
                <div className="flex h-7 border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60">
                  {monthGroups.map((g, i) => (
                    <div
                      key={i}
                      className="shrink-0 border-r border-slate-200 px-2 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:text-slate-300"
                      style={{ width: g.span * CELL_W, lineHeight: '28px' }}
                    >
                      {g.label}
                    </div>
                  ))}
                </div>

                {/* 日付ヘッダ */}
                <div className="flex h-7 border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60">
                  {range.days.map((d) => (
                    <div
                      key={toISODate(d)}
                      className={cn(
                        'shrink-0 border-r border-slate-100 text-center text-[10px] leading-7 dark:border-slate-800',
                        isWeekend(d) && 'bg-slate-100 dark:bg-slate-900',
                        isToday(d) &&
                          'bg-amber-100 font-bold text-amber-800 dark:bg-amber-900/30 dark:text-amber-200'
                      )}
                      style={{ width: CELL_W }}
                    >
                      <div className="leading-3">{format(d, 'd')}</div>
                      <div className="leading-3 text-[9px] text-slate-400">
                        {format(d, 'E', { locale: ja })}
                      </div>
                    </div>
                  ))}
                </div>

                {/* 案件行 */}
                {visibleProjects.map((p) => {
                  const projectTasks = tasksByProject.get(p.id) ?? [];
                  return (
                    <div
                      key={p.id}
                      className="relative flex border-b border-slate-100 dark:border-slate-800"
                      style={{ height: ROW_H }}
                    >
                      {range.days.map((d) => {
                        const dateISO = toISODate(d);
                        const isDragTarget =
                          dragOver?.projectId === p.id && dragOver?.date === dateISO;
                        return (
                          <div
                            key={dateISO}
                            onClick={() =>
                              setTaskFormModal({
                                open: true,
                                projectId: p.id,
                                defaultDate: dateISO,
                                initial: null,
                              })
                            }
                            onDragOver={handleCellDragOver}
                            onDragEnter={() => handleCellDragEnter(p.id, dateISO)}
                            onDragLeave={handleCellDragLeave}
                            onDrop={(e) => handleCellDrop(p.id, dateISO, e)}
                            className={cn(
                              'shrink-0 cursor-pointer border-r border-slate-100 transition dark:border-slate-800',
                              isWeekend(d) && 'bg-slate-50 dark:bg-slate-900/40',
                              isToday(d) && 'bg-amber-50 dark:bg-amber-900/10',
                              isDragTarget &&
                                'bg-brand-100 ring-2 ring-inset ring-brand-500 dark:bg-brand-900/40',
                              !isDragTarget && 'hover:bg-brand-50 dark:hover:bg-brand-900/20'
                            )}
                            style={{ width: CELL_W, height: ROW_H }}
                            title={`${formatJP(d, 'M月d日')}にクリックで工程追加`}
                          />
                        );
                      })}

                      {/* タスクバッジ（絶対配置・複数日対応・リサイズ可） */}
                      {projectTasks.map((t) => {
                        // リサイズ中はプレビュー値で表示
                        const isResizingThis = resize?.task.id === t.id;
                        const displayStart =
                          isResizingThis && resize.side === 'start'
                            ? resize.previewISO
                            : t.date;
                        const displayEnd =
                          isResizingThis && resize.side === 'end'
                            ? resize.previewISO
                            : t.end_date ?? t.date;

                        const startIdxRaw = dayIndex.get(displayStart);
                        const endIdxRaw = dayIndex.get(displayEnd);
                        if (startIdxRaw === undefined && endIdxRaw === undefined) {
                          return null;
                        }
                        const startIdx = startIdxRaw ?? 0;
                        const endIdx = endIdxRaw ?? range.days.length - 1;
                        const span = endIdx - startIdx + 1;
                        if (span < 1) return null;

                        const overdue = t.status !== '完了' && isOverdue(displayEnd);
                        const dueToday = t.status !== '完了' && isDueToday(displayEnd);
                        const isMulti = span > 1;
                        const days = spanDays(displayStart, displayEnd);
                        const left = startIdx * CELL_W + 3;
                        const width = span * CELL_W - 6;
                        const top = 8;
                        const height = ROW_H - 16;

                        return (
                          <div key={t.id}>
                            <button
                              draggable={!isResizingThis}
                              onDragStart={(e) => handleTaskDragStart(t.id, e)}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (resize) return; // リサイズ直後の誤クリック防止
                                setTaskDetail(t);
                              }}
                              className={cn(
                                'absolute flex cursor-grab items-center justify-center overflow-hidden rounded-md px-2 py-2 text-xs font-semibold shadow-sm transition active:cursor-grabbing',
                                !isResizingThis &&
                                  'hover:scale-[1.02] hover:shadow-md',
                                isResizingThis && 'ring-2 ring-brand-400 ring-offset-1',
                                t.status === '完了'
                                  ? 'bg-emerald-500 text-white'
                                  : dueToday
                                  ? 'bg-amber-400 text-amber-950'
                                  : overdue
                                  ? 'bg-rose-500 text-white'
                                  : 'text-white'
                              )}
                              style={{
                                left,
                                top,
                                width,
                                height,
                                backgroundColor:
                                  t.status === '完了' || overdue || dueToday
                                    ? undefined
                                    : p.color,
                              }}
                              title={`${t.title}${t.assignee ? ` / ${t.assignee}` : ''} (${days}日間 / クリックで詳細、本体ドラッグで移動、端ドラッグで期間変更)`}
                            >
                              <span className="line-clamp-2 leading-tight text-center pointer-events-none">
                                {t.title}
                                {isMulti && (
                                  <span className="ml-1 text-[10px] opacity-80">
                                    ({days}日)
                                  </span>
                                )}
                              </span>
                            </button>

                            {/* 左リサイズハンドル */}
                            <div
                              onMouseDown={(e) => startResize('start', t, e)}
                              className="absolute z-20 cursor-ew-resize bg-white/0 transition hover:bg-white/40"
                              style={{
                                left: left - 2,
                                top,
                                width: 8,
                                height,
                                borderRadius: '4px 0 0 4px',
                              }}
                              title="ドラッグで開始日を変更"
                            />

                            {/* 右リサイズハンドル */}
                            <div
                              onMouseDown={(e) => startResize('end', t, e)}
                              className="absolute z-20 cursor-ew-resize bg-white/0 transition hover:bg-white/40"
                              style={{
                                left: left + width - 6,
                                top,
                                width: 8,
                                height,
                                borderRadius: '0 4px 4px 0',
                              }}
                              title="ドラッグで終了日を変更"
                            />
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      <ProjectFormModal
        open={projectModal.open}
        onClose={() => setProjectModal({ open: false, initial: null })}
        onSubmit={handleSaveProject}
        initial={projectModal.initial}
      />
      <TaskFormModal
        open={taskFormModal.open}
        onClose={() =>
          setTaskFormModal({ open: false, projectId: '', initial: null })
        }
        onSubmit={handleSaveTask}
        projectId={taskFormModal.projectId}
        defaultDate={taskFormModal.defaultDate}
        initial={taskFormModal.initial ?? null}
      />
      <TaskDetailModal
        open={!!taskDetail}
        task={taskDetail}
        project={detailProject}
        onClose={() => setTaskDetail(null)}
        onEdit={() => {
          if (!taskDetail) return;
          setTaskFormModal({
            open: true,
            projectId: taskDetail.project_id,
            initial: taskDetail,
          });
          setTaskDetail(null);
        }}
        onNavigateToProject={() => {
          if (!taskDetail) return;
          navigate(`/projects/${taskDetail.project_id}`);
          setTaskDetail(null);
        }}
      />
      <ConfirmDialog
        open={!!confirmDelete}
        title="案件を削除"
        message={`「${confirmDelete?.title}」を削除します。関連する工程もすべて削除されます。よろしいですか？`}
        onConfirm={handleDeleteProject}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
