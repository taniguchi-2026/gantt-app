-- =========================================================
-- 工程に「終了日」(end_date) を追加
-- 複数日にまたがる工程に対応するためのスキーマ変更
-- =========================================================
-- 実行手順: Supabase ダッシュボード > SQL Editor で実行
--
-- このSQLは何度実行しても安全（冪等）です
-- =========================================================

-- end_date カラムを追加（nullable）
alter table public.tasks
  add column if not exists end_date date;

-- 既存データの end_date を date と同じ値で埋める（単日工程として扱う）
update public.tasks
  set end_date = date
  where end_date is null;

-- 制約: end_date は date 以上であること
alter table public.tasks
  drop constraint if exists tasks_date_order_check;
alter table public.tasks
  add constraint tasks_date_order_check
    check (end_date is null or end_date >= date);

-- インデックス追加
create index if not exists tasks_end_date_idx on public.tasks (end_date);

-- 確認用クエリ（任意）:
-- select id, title, date, end_date from public.tasks order by date limit 10;
