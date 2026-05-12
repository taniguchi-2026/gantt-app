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
} from '@/components/TaskPalette';
import { MobileTaskList } from '@/components/MobileTaskList';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ProjectStatusBadge } from '@/components/StatusBadge';
import { MobileBarActionSheet } from '@/components/MobileBarActionSheet';
import { MobileGanttFAB } from '@/components/MobileGanttFAB';
import type { Project, ProjectInput, Task, TaskInput } from '@/types/database';
import { cn } from '@/utils/cn';
import { useIsMobile } from '@/utils/useIsMobile';

const CELL_W = 56; // 1日あたりの幅(px) - 文字を見やすく拡大
const ROW_H = 72;  // 行の高さ(px)
const SIDEBAR_W_EXPANDED = 240;
const SIDEBAR_W_COLLAPSED = 44;
const SIDEBAR_W_MOBILE = 112;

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

  const isMobile = useIsMobile();
  const [mobileSheet, setMobileSheet] = useState<{ task: Task; project: Project } | null>(
    null
  );

  // バー端のリサイズ用ステート
  const [resize, setResize] = useState<{
    task: Task;
    side: 'start' | 'end';
    previewISO: string;
    initialMouseX: number;
  } | null>(null);

  // バー本体のドラッグ移動用ステート（マウス/タッチ両対応）
  const [barDrag, setBarDrag] = useState<{
    task: Task;
    startX: number;
    startY: number;
    deltaCells: number;
    targetProjectId: string | null;
    active: boolean;
  } | null>(null);
  const recentlyDragged = useRef(false);

  // ダブルタップで期間調整モード
  const [adjustingTaskId, setAdjustingTaskId] = useState<string | null>(null);
  const lastTapRef = useRef<{ id: string; time: number }>({ id: '', time: 0 });
  const pendingTapTimer = useRef<number | null>(null);

  // サイドバー折りたたみ状態（初期表示：画面幅が狭い場合は折りたたみ）
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth < 1024;
  });
  const sidebarWidth = isMobile
    ? SIDEBAR_W_MOBILE
    : sidebarCollapsed
    ? SIDEBAR_W_COLLAPSED
    : SIDEBAR_W_EXPANDED;

  // 表示モード切替（モバイル：デフォルトでリスト、PC：ガント）
  const [viewMode, setViewMode] = useState<'list' | 'gantt'>(() => {
    if (typeof window === 'undefined') return 'gantt';
    return window.innerWidth < 768 ? 'list' : 'gantt';
  });

  const scrollRef = useRef<HTMLDivElement>(null);
  const didScrollToday = useRef(false);

  useEffect(() => {
    fetchProjects();
    fetchTasks();
    fetchMembers();
  }, [fetchProjects, fetchTasks, fetchMembers]);

  // PC幅に戻ったらモバイル用シートを閉じる
  useEffect(() => {
    if (!isMobile) setMobileSheet(null);
  }, [isMobile]);

  // モバイルシート表示中、対象タスクが更新されたら表示を同期
  useEffect(() => {
    if (!mobileSheet) return;
    const fresh = tasks.find((t) => t.id === mobileSheet.task.id);
    if (!fresh) {
      setMobileSheet(null);
      return;
    }
    if (fresh !== mobileSheet.task) {
      const p = projects.find((x) => x.id === fresh.project_id) ?? mobileSheet.project;
      setMobileSheet({ task: fresh, project: p });
    }
  }, [tasks, projects, mobileSheet]);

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
    const target = sidebarWidth + todayIdx * CELL_W - container.clientWidth / 2 + CELL_W / 2;
    container.scrollTo({ left: Math.max(0, target), behavior: 'smooth' });
    didScrollToday.current = true;
  }, [range.days, visibleProjects.length, sidebarWidth]);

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

  // --- バー端ドラッグでのリサイズ（マウス/タッチ両対応） ---
  const startResize = (side: 'start' | 'end', task: Task, e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    setResize({
      task,
      side,
      previewISO: side === 'end' ? task.end_date ?? task.date : task.date,
      initialMouseX: e.clientX,
    });
  };

  useEffect(() => {
    if (!resize) return;

    const onMove = (e: PointerEvent) => {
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

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [resize, dayIndex, range.days, updateTask, pushToast]);

  // --- セルへのドラッグ&ドロップ（パレットからの追加・デスクトップHTML5 DnDのみ） ---
  const handleCellDragOver = (e: DragEvent<HTMLDivElement>) => {
    if (e.dataTransfer.types.includes(DRAG_TYPE_TEMPLATE)) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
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
    if (!template) return;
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
  };

  // --- バー本体ドラッグ（マウス/タッチ両対応） ---
  const DRAG_THRESHOLD = 6; // px

  // ダブルタップ判定（シングルタップは300ms待って確定）
  const handleBarTap = (t: Task) => {
    if (resize) return;
    if (recentlyDragged.current) return;

    const now = Date.now();
    const isDouble =
      lastTapRef.current.id === t.id &&
      now - lastTapRef.current.time < 350;

    if (isDouble) {
      // 既に待機中のシングルタップアクションをキャンセル
      if (pendingTapTimer.current) {
        window.clearTimeout(pendingTapTimer.current);
        pendingTapTimer.current = null;
      }
      lastTapRef.current = { id: '', time: 0 };
      // 期間調整モードをトグル
      setAdjustingTaskId((prev) => {
        if (prev === t.id) {
          pushToast({ type: 'success', message: '期間を確定しました' });
          return null;
        }
        return t.id;
      });
    } else {
      lastTapRef.current = { id: t.id, time: now };
      if (pendingTapTimer.current) {
        window.clearTimeout(pendingTapTimer.current);
      }
      pendingTapTimer.current = window.setTimeout(() => {
        // 350ms 経過してダブルタップが来なければシングルタップ確定
        if (
          lastTapRef.current.id === t.id &&
          lastTapRef.current.time === now
        ) {
          if (adjustingTaskId === t.id) {
            // 調整モード中のシングルタップは何もしない（誤動作防止）
          } else if (adjustingTaskId === null) {
            // 通常時：詳細モーダル
            setTaskDetail(t);
          } else {
            // 別バーの調整モード中：そちらを確定して詳細を開く
            setAdjustingTaskId(null);
            pushToast({ type: 'success', message: '期間を確定しました' });
            setTaskDetail(t);
          }
          lastTapRef.current = { id: '', time: 0 };
        }
        pendingTapTimer.current = null;
      }, 350);
    }
  };

  // +/- 日数の調整
  const adjustEndDate = (t: Task, days: number) => {
    const currentEnd = t.end_date ?? t.date;
    const newEnd = addDaysISO(currentEnd, days);
    if (newEnd < t.date) return; // 開始日より前にはできない
    updateTask(t.id, { end_date: newEnd });
  };

  const handleBarPointerDown = (task: Task, e: React.PointerEvent) => {
    // 左クリック or タッチ or ペン のみ
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    setBarDrag({
      task,
      startX: e.clientX,
      startY: e.clientY,
      deltaCells: 0,
      targetProjectId: task.project_id,
      active: false,
    });
  };

  useEffect(() => {
    if (!barDrag) return;

    const onMove = (e: PointerEvent) => {
      const dx = e.clientX - barDrag.startX;
      const dy = e.clientY - barDrag.startY;

      if (!barDrag.active) {
        if (Math.abs(dx) > DRAG_THRESHOLD || Math.abs(dy) > DRAG_THRESHOLD) {
          setBarDrag((prev) => (prev ? { ...prev, active: true } : null));
        }
        return;
      }

      const deltaCells = Math.round(dx / CELL_W);
      // 行（プロジェクト）の判定：ポインタ位置の要素から data-row-project-id を取得
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const rowEl = el?.closest('[data-row-project-id]') as HTMLElement | null;
      const targetProjectId =
        rowEl?.getAttribute('data-row-project-id') ?? barDrag.targetProjectId;

      setBarDrag((prev) =>
        prev ? { ...prev, deltaCells, targetProjectId } : null
      );
    };

    const onUp = async () => {
      const current = barDrag;
      setBarDrag(null);
      if (!current) return;

      if (current.active) {
        recentlyDragged.current = true;
        setTimeout(() => {
          recentlyDragged.current = false;
        }, 200);
      }

      if (!current.active) return;

      const t = current.task;
      const startIdx = dayIndex.get(t.date);
      if (startIdx === undefined) return;

      const newStartIdx = Math.max(
        0,
        Math.min(range.days.length - 1, startIdx + current.deltaCells)
      );
      const newStartISO = toISODate(range.days[newStartIdx]);
      const duration = spanDays(t.date, t.end_date ?? t.date) - 1;
      const newEndISO = addDaysISO(newStartISO, duration);

      const targetProjectId = current.targetProjectId ?? t.project_id;
      const sameProject = targetProjectId === t.project_id;
      const sameDate = newStartISO === t.date;
      if (sameProject && sameDate) return;

      await updateTask(t.id, {
        project_id: targetProjectId,
        date: newStartISO,
        end_date: newEndISO,
      });
      pushToast({ type: 'success', message: '工程を移動しました' });
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [barDrag, dayIndex, range.days, updateTask, pushToast]);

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
          <button
            className="btn-secondary"
            onClick={() => setViewMode(viewMode === 'list' ? 'gantt' : 'list')}
            title={viewMode === 'list' ? 'ガント表示に切替' : 'リスト表示に切替'}
          >
            {viewMode === 'list' ? '▦ ガント' : '☰ リスト'}
          </button>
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
            className="btn-primary hidden md:inline-flex"
            onClick={() => setProjectModal({ open: true, initial: null })}
          >
            + 案件追加
          </button>
        </div>
      </div>

      {/* 工程テンプレートパレット（ガント表示時のみ、PC優先） */}
      {viewMode === 'gantt' && (
        <div className="hidden md:block">
          <TaskPalette />
        </div>
      )}

      {/* 凡例（ガント表示時のみ） */}
      {viewMode === 'gantt' && (
        <div className="hidden md:flex flex-wrap items-center gap-3 border-b border-slate-200 bg-slate-50 px-4 py-2 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-300">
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
      )}

      {/* リスト表示 */}
      {viewMode === 'list' && (
        <div className="min-h-0 flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950">
          <MobileTaskList
            reference={reference}
            statusFilter={statusFilter}
            onTaskClick={(t) => setTaskDetail(t)}
            onProjectClick={(id) => navigate(`/projects/${id}`)}
          />
        </div>
      )}

      {/* ガント表示（タッチ対応） */}
      {viewMode === 'gantt' && (
      <div ref={scrollRef} className="gantt-scroll min-h-0 flex-1 overflow-auto">
        {visibleProjects.length === 0 ? (
          <div className="flex h-full items-center justify-center p-10 text-sm text-slate-500">
            案件がありません。「+ 案件追加」から作成してください。
          </div>
        ) : (
          <div className="inline-block min-w-full">
            <div className="flex">
              {/* 左固定列：案件名（折りたたみ可能） */}
              <div
                className="sticky left-0 z-10 shrink-0 border-r border-slate-200 bg-white transition-[width] duration-200 dark:border-slate-800 dark:bg-slate-900"
                style={{ width: sidebarWidth }}
              >
                {/* ヘッダ部 + トグル（モバイルではトグル非表示） */}
                <div className="flex h-14 items-center justify-between border-b border-slate-200 bg-slate-50 px-2 dark:border-slate-800 dark:bg-slate-900/60">
                  {(!sidebarCollapsed || isMobile) && (
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      案件
                    </span>
                  )}
                  {!isMobile && (
                    <button
                      onClick={() => setSidebarCollapsed((v) => !v)}
                      className="ml-auto rounded p-1 text-xs text-slate-500 hover:bg-slate-200 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                      title={sidebarCollapsed ? '案件名を表示' : '折りたたむ'}
                      aria-label={sidebarCollapsed ? '案件名を表示' : '折りたたむ'}
                    >
                      {sidebarCollapsed ? '›' : '‹'}
                    </button>
                  )}
                </div>

                {/* 各案件の行 */}
                {visibleProjects.map((p) =>
                  isMobile ? (
                    // モバイル展開：色ドット＋案件名2行
                    <button
                      key={p.id}
                      onClick={() => navigate(`/projects/${p.id}`)}
                      className="flex w-full items-start gap-1.5 border-b border-slate-100 px-2 py-2 text-left transition hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/40"
                      style={{ height: ROW_H }}
                      title={p.title}
                    >
                      <span
                        className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: p.color }}
                      />
                      <span className="line-clamp-3 min-w-0 flex-1 text-xs font-medium leading-tight text-slate-800 dark:text-slate-100">
                        {p.title}
                      </span>
                    </button>
                  ) : sidebarCollapsed ? (
                    // 折りたたみ状態：色ドットのみ
                    <button
                      key={p.id}
                      onClick={() => navigate(`/projects/${p.id}`)}
                      className="flex w-full items-center justify-center border-b border-slate-100 transition hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/40"
                      style={{ height: ROW_H }}
                      title={`${p.title}（クリックで詳細）`}
                    >
                      <span
                        className="h-4 w-4 rounded"
                        style={{ backgroundColor: p.color }}
                      />
                    </button>
                  ) : (
                    // 展開状態：従来通り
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
                  )
                )}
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
                      data-row-project-id={p.id}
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

                      {/* タスクバッジ（絶対配置・複数日対応・リサイズ可・タッチ対応） */}
                      {projectTasks.map((t) => {
                        // リサイズ中はプレビュー値で表示
                        const isResizingThis = resize?.task.id === t.id;
                        // バー本体ドラッグ中はプレビューでオフセット
                        const isMovingThis =
                          barDrag?.task.id === t.id && barDrag.active;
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
                        const dragOffsetX = isMovingThis
                          ? barDrag.deltaCells * CELL_W
                          : 0;
                        const left = startIdx * CELL_W + 3 + dragOffsetX;
                        const width = span * CELL_W - 6;
                        const top = 8;
                        const height = ROW_H - 16;

                        const isAdjustingThis = adjustingTaskId === t.id;
                        return (
                          <div key={t.id}>
                            <button
                              onPointerDown={
                                isMobile
                                  ? undefined
                                  : (e) => handleBarPointerDown(t, e)
                              }
                              onClick={(e) => {
                                e.stopPropagation();
                                if (isMobile) {
                                  setMobileSheet({ task: t, project: p });
                                } else {
                                  handleBarTap(t);
                                }
                              }}
                              className={cn(
                                'absolute flex touch-none select-none items-center justify-center overflow-hidden rounded-md px-2 py-2 text-xs font-semibold shadow-sm transition active:cursor-grabbing',
                                !isResizingThis && !isMovingThis &&
                                  'cursor-grab hover:scale-[1.02] hover:shadow-md',
                                (isResizingThis || isMovingThis || isAdjustingThis) &&
                                  'ring-2 ring-brand-400 ring-offset-1 z-30 opacity-90',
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
                              title={`${t.title}${t.assignee ? ` / ${t.assignee}` : ''} (${days}日間 / タップ=詳細, ダブルタップ=期間調整, ドラッグ=移動)`}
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

                            {/* 左リサイズハンドル（PCのみ） */}
                            {!isMobile && (
                              <div
                                onPointerDown={(e) => startResize('start', t, e)}
                                className="absolute z-20 cursor-ew-resize touch-none bg-white/0 transition hover:bg-white/40"
                                style={{
                                  left: left - 2,
                                  top,
                                  width: 12,
                                  height,
                                  borderRadius: '4px 0 0 4px',
                                }}
                                title="ドラッグで開始日を変更"
                              />
                            )}

                            {/* 右リサイズハンドル（PCのみ） */}
                            {!isMobile && (
                              <div
                                onPointerDown={(e) => startResize('end', t, e)}
                                className="absolute z-20 cursor-ew-resize touch-none bg-white/0 transition hover:bg-white/40"
                                style={{
                                  left: left + width - 10,
                                  top,
                                  width: 12,
                                  height,
                                  borderRadius: '0 4px 4px 0',
                                }}
                                title="ドラッグで終了日を変更"
                              />
                            )}

                            {/* 期間調整パネル（PCのダブルタップ時のみ） */}
                            {!isMobile && isAdjustingThis && (
                              <div
                                className="absolute z-40 flex items-center gap-0.5 rounded-full bg-slate-900 px-1 py-1 text-white shadow-xl ring-2 ring-brand-400"
                                style={{
                                  left: Math.max(
                                    4,
                                    left + width / 2 - 90
                                  ),
                                  top: top - 38,
                                }}
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    adjustEndDate(t, -1);
                                  }}
                                  className="rounded-full px-2.5 py-1 text-sm font-bold hover:bg-slate-700 active:bg-slate-600"
                                  aria-label="1日短縮"
                                >
                                  −1日
                                </button>
                                <span className="px-2 text-xs font-bold text-brand-200">
                                  {days}日間
                                </span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    adjustEndDate(t, 1);
                                  }}
                                  className="rounded-full px-2.5 py-1 text-sm font-bold hover:bg-slate-700 active:bg-slate-600"
                                  aria-label="1日延長"
                                >
                                  ＋1日
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setAdjustingTaskId(null);
                                    pushToast({
                                      type: 'success',
                                      message: '期間を確定しました',
                                    });
                                  }}
                                  className="ml-1 rounded-full bg-brand-500 px-2.5 py-1 text-sm font-bold hover:bg-brand-400 active:bg-brand-600"
                                  aria-label="確定"
                                  title="確定（またはバーをダブルタップ）"
                                >
                                  ✓
                                </button>
                              </div>
                            )}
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
      )}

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

      {/* モバイル用：バーのタップで開く操作シート */}
      <MobileBarActionSheet
        open={!!mobileSheet}
        task={mobileSheet?.task ?? null}
        project={mobileSheet?.project ?? null}
        onClose={() => setMobileSheet(null)}
        onOpenDetail={() => {
          if (!mobileSheet) return;
          setTaskDetail(mobileSheet.task);
          setMobileSheet(null);
        }}
      />

      {/* モバイル用：右下FAB（案件追加／工程追加） */}
      {isMobile && (
        <MobileGanttFAB
          projects={projects}
          onAddProject={() => setProjectModal({ open: true, initial: null })}
          onAddTaskForProject={(pid) =>
            setTaskFormModal({ open: true, projectId: pid, initial: null })
          }
          onEmptyProjects={() =>
            pushToast({
              type: 'info',
              message: '先に案件を追加してください',
            })
          }
        />
      )}
    </div>
  );
}
