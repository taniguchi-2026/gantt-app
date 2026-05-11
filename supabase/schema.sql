-- =========================================================
-- 編集部 進捗管理アプリ Supabase スキーマ
-- 実行手順: Supabase ダッシュボード > SQL Editor で実行
-- =========================================================

-- 拡張機能（UUID生成用）
create extension if not exists "uuid-ossp";

-- ---------------------------------------------------------
-- members（編集部メンバー）
-- ---------------------------------------------------------
create table if not exists public.members (
  id          uuid primary key default uuid_generate_v4(),
  name        text not null,
  email       text unique,
  role        text not null default '編集'
              check (role in ('編集長', '編集', 'カメラマン', 'デザイナー')),
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------
-- projects（案件）
-- ---------------------------------------------------------
create table if not exists public.projects (
  id          uuid primary key default uuid_generate_v4(),
  title       text not null,
  issue       text,
  status      text not null default '進行中'
              check (status in ('進行中', '完了', '保留')),
  color       text not null default '#4378ae',
  notes       text,
  created_at  timestamptz not null default now()
);

create index if not exists projects_status_idx on public.projects (status);
create index if not exists projects_created_at_idx on public.projects (created_at desc);

-- ---------------------------------------------------------
-- tasks（工程）
-- ---------------------------------------------------------
create table if not exists public.tasks (
  id          uuid primary key default uuid_generate_v4(),
  project_id  uuid not null references public.projects(id) on delete cascade,
  title       text not null,
  date        date not null,
  status      text not null default '未着手'
              check (status in ('未着手', '完了')),
  assignee    text,
  memo        text,
  created_at  timestamptz not null default now()
);

create index if not exists tasks_project_id_idx on public.tasks (project_id);
create index if not exists tasks_date_idx on public.tasks (date);
create index if not exists tasks_status_idx on public.tasks (status);

-- ---------------------------------------------------------
-- RLS（Row Level Security）有効化
-- ---------------------------------------------------------
-- 認証済みユーザーは全データを参照・編集できる（編集部内共有モデル）
-- 未認証ユーザーは一切アクセス不可

alter table public.members  enable row level security;
alter table public.projects enable row level security;
alter table public.tasks    enable row level security;

-- 既存ポリシーが残っていれば削除（再実行可能にするため）
drop policy if exists "auth read members"   on public.members;
drop policy if exists "auth write members"  on public.members;
drop policy if exists "auth read projects"  on public.projects;
drop policy if exists "auth write projects" on public.projects;
drop policy if exists "auth read tasks"     on public.tasks;
drop policy if exists "auth write tasks"    on public.tasks;

-- members
create policy "auth read members"
  on public.members for select
  to authenticated using (true);

create policy "auth write members"
  on public.members for all
  to authenticated using (true) with check (true);

-- projects
create policy "auth read projects"
  on public.projects for select
  to authenticated using (true);

create policy "auth write projects"
  on public.projects for all
  to authenticated using (true) with check (true);

-- tasks
create policy "auth read tasks"
  on public.tasks for select
  to authenticated using (true);

create policy "auth write tasks"
  on public.tasks for all
  to authenticated using (true) with check (true);

-- =========================================================
-- デモアカウント作成手順
-- =========================================================
-- 1. Supabase ダッシュボード > Authentication > Users > "Add user"
-- 2. Email: demo@example.com  Password: demo1234
-- 3. "Auto Confirm User" にチェック
-- 4. 以降、フロントエンドからこのアカウントでログイン可能
-- =========================================================
