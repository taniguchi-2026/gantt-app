-- =========================================================
-- ポートフォリオ用: ログイン不要で閲覧可能にする
-- =========================================================
-- 実行手順: Supabase ダッシュボード > SQL Editor で実行
--
-- このSQLは schema.sql の後に実行してください。
--
-- 変更内容:
--   - 既存の「authenticated だけが SELECT 可」ポリシーを削除
--   - 「誰でも(anon含む) SELECT 可」のポリシーを新規作成
--   - 書き込みポリシーは全削除（誰もAPI経由で書き込めない）
--
-- フロント側はデモモードで「ローカルのみ反映」するため、
-- DB書き込み禁止と組み合わせて二重防御になります。
--
-- 管理者として編集したい場合:
--   - Supabase ダッシュボードの Table Editor から直接編集
--   - またはこのファイルを編集して書き込みポリシーを復活させる
-- =========================================================

-- ---------------------------------------------------------
-- 既存ポリシーをすべて削除
-- ---------------------------------------------------------
drop policy if exists "auth read members"    on public.members;
drop policy if exists "auth write members"   on public.members;
drop policy if exists "auth read projects"   on public.projects;
drop policy if exists "auth write projects"  on public.projects;
drop policy if exists "auth read tasks"      on public.tasks;
drop policy if exists "auth write tasks"     on public.tasks;
drop policy if exists "public read members"  on public.members;
drop policy if exists "public read projects" on public.projects;
drop policy if exists "public read tasks"    on public.tasks;

-- ---------------------------------------------------------
-- 読み取り: anon と authenticated の両方に許可
-- ---------------------------------------------------------
create policy "public read members"
  on public.members for select
  to anon, authenticated using (true);

create policy "public read projects"
  on public.projects for select
  to anon, authenticated using (true);

create policy "public read tasks"
  on public.tasks for select
  to anon, authenticated using (true);

-- ---------------------------------------------------------
-- 書き込みは作成しない（誰もAPI経由で書き込めない状態）
-- ---------------------------------------------------------

-- =========================================================
-- 確認用クエリ（任意で実行）
-- =========================================================
-- 現在のポリシー一覧を表示
-- select schemaname, tablename, policyname, roles, cmd
-- from pg_policies where schemaname = 'public' order by tablename;
