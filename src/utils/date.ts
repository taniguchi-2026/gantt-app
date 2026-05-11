import {
  addDays,
  addMonths,
  differenceInCalendarDays,
  endOfMonth,
  format,
  isSameDay,
  isWeekend,
  parseISO,
  startOfMonth,
  startOfWeek,
  endOfWeek,
  isWithinInterval,
  max as maxDate,
  min as minDate,
} from 'date-fns';

export const toISODate = (d: Date): string => format(d, 'yyyy-MM-dd');

export const parseDate = (iso: string): Date => parseISO(iso);

export const formatJP = (d: Date | string, pattern = 'M/d'): string => {
  const date = typeof d === 'string' ? parseISO(d) : d;
  return format(date, pattern);
};

export const formatFullJP = (d: Date | string): string => {
  const date = typeof d === 'string' ? parseISO(d) : d;
  return format(date, 'yyyy年M月d日');
};

export interface GanttRange {
  start: Date;
  end: Date;
  days: Date[];
}

/**
 * 基準月の前月1日 〜 翌月末までの日付配列を返す（3か月分）
 */
export function buildGanttRange(reference: Date): GanttRange {
  const start = startOfMonth(addMonths(reference, -1));
  const end = endOfMonth(addMonths(reference, 1));
  const total = differenceInCalendarDays(end, start) + 1;
  const days: Date[] = [];
  for (let i = 0; i < total; i++) days.push(addDays(start, i));
  return { start, end, days };
}

export const isToday = (d: Date): boolean => isSameDay(d, new Date());

export const isOverdue = (iso: string): boolean => {
  const date = parseISO(iso);
  return differenceInCalendarDays(new Date(), date) > 0;
};

export const isDueToday = (iso: string): boolean => {
  const date = parseISO(iso);
  return isSameDay(date, new Date());
};

/** 開始日〜終了日の日数（両端含む） */
export function spanDays(startISO: string, endISO: string): number {
  return differenceInCalendarDays(parseISO(endISO), parseISO(startISO)) + 1;
}

/** ISO日付に日数を足して新しいISO日付を返す */
export function addDaysISO(iso: string, days: number): string {
  return toISODate(addDays(parseISO(iso), days));
}

/** 期間ラベル: 単日なら1日分、複数日なら "M/d 〜 M/d" */
export function formatRange(startISO: string, endISO?: string | null): string {
  if (!endISO || endISO === startISO) return formatJP(startISO);
  return `${formatJP(startISO)} 〜 ${formatJP(endISO)}`;
}

/** 期間ラベル（フル表示）: "yyyy年M月d日 〜 yyyy年M月d日" */
export function formatRangeFull(startISO: string, endISO?: string | null): string {
  if (!endISO || endISO === startISO) return formatFullJP(startISO);
  return `${formatFullJP(startISO)} 〜 ${formatFullJP(endISO)}`;
}

export {
  isWeekend,
  startOfWeek,
  endOfWeek,
  isWithinInterval,
  addMonths,
  addDays,
  differenceInCalendarDays,
  maxDate,
  minDate,
};
