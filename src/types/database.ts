export type ProjectStatus = '進行中' | '完了' | '保留';
export type TaskStatus = '未着手' | '完了';
export type MemberRole = '編集長' | '編集' | 'カメラマン' | 'デザイナー';

export const PROJECT_STATUSES: ProjectStatus[] = ['進行中', '完了', '保留'];
export const TASK_STATUSES: TaskStatus[] = ['未着手', '完了'];
export const MEMBER_ROLES: MemberRole[] = ['編集長', '編集', 'カメラマン', 'デザイナー'];

export const TASK_TEMPLATES = [
  '打ち合わせ',
  '企画会議',
  '取材',
  'インタビュー',
  '物撮り',
  '原稿執筆',
  '校正',
  '修正確認',
  '入稿',
] as const;

export const PROJECT_COLOR_PALETTE = [
  '#4378ae', // brand blue
  '#c2410c', // orange
  '#15803d', // green
  '#7c3aed', // purple
  '#a16207', // amber
  '#be185d', // pink
  '#0f766e', // teal
  '#475569', // slate
] as const;

export interface Project {
  id: string;
  title: string;
  issue: string | null;
  status: ProjectStatus;
  color: string;
  notes: string | null;
  created_at: string;
}

export interface Task {
  id: string;
  project_id: string;
  title: string;
  date: string; // YYYY-MM-DD (開始日)
  end_date: string | null; // YYYY-MM-DD (終了日。null または date と同じ場合は単日工程)
  status: TaskStatus;
  assignee: string | null;
  memo: string | null;
  created_at: string;
}

export interface Member {
  id: string;
  name: string;
  email: string | null;
  role: MemberRole;
  created_at: string;
}

export type ProjectInput = Omit<Project, 'id' | 'created_at'>;
export type TaskInput = Omit<Task, 'id' | 'created_at'>;
export type MemberInput = Omit<Member, 'id' | 'created_at'>;
