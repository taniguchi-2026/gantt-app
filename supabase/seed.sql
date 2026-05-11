-- =========================================================
-- デモ用サンプルデータ
-- 実行手順: Supabase ダッシュボード > SQL Editor で実行
-- （schema.sql の後に実行すること）
--
-- SQLでなくTypeScriptから投入したい場合は `npm run seed` を使う
-- =========================================================

-- 既存のサンプルを掃除（必要な場合のみ）
-- delete from public.tasks;
-- delete from public.projects;
-- delete from public.members;

-- ---------------------------------------------------------
-- members
-- ---------------------------------------------------------
insert into public.members (name, email, role) values
  ('山田 太郎', 'yamada@example.com', '編集長'),
  ('佐藤 花子', 'sato@example.com',   '編集'),
  ('鈴木 一郎', 'suzuki@example.com', '編集'),
  ('田中 美咲', 'tanaka@example.com', 'カメラマン'),
  ('伊藤 健',   'ito@example.com',    'デザイナー')
on conflict (email) do nothing;

-- ---------------------------------------------------------
-- projects + tasks
-- 工程の日付は基準日からの相対指定で生成（CURRENT_DATE基準）
-- ---------------------------------------------------------
with p1 as (
  insert into public.projects (title, issue, status, color, notes)
  values ('特集：地元商店街の魅力再発見', '2026年6月号', '進行中', '#4378ae',
          '商店街組合との連携。写真は田中さん担当。')
  returning id
),
p2 as (
  insert into public.projects (title, issue, status, color, notes)
  values ('インタビュー：地域ベンチャー経営者', '2026年6月号', '進行中', '#c2410c',
          '取材先：株式会社ローカルワークス 代表 高橋氏')
  returning id
),
p3 as (
  insert into public.projects (title, issue, status, color, notes)
  values ('グルメ特集：新店オープン情報', '2026年7月号', '進行中', '#15803d',
          '6軒の新店を巡る。物撮りはスタジオで一括撮影。')
  returning id
),
p4 as (
  insert into public.projects (title, issue, status, color, notes)
  values ('連載：地域の伝統工芸 第4回', '2026年6月号', '進行中', '#7c3aed',
          '焼き物特集。窯元への訪問取材。')
  returning id
),
p5 as (
  insert into public.projects (title, issue, status, color, notes)
  values ('イベントレポート：春の音楽祭', '2026年5月号', '完了', '#a16207',
          '入稿済み。次年度の予告ページ要検討。')
  returning id
)
insert into public.tasks (project_id, title, date, status, assignee, memo)
select id, '企画会議',     current_date - 5,  '完了',   '山田 太郎', '方向性確定' from p1 union all
select id, '取材',         current_date + 1,  '未着手', '佐藤 花子', '商店街3店舗を回る' from p1 union all
select id, 'インタビュー', current_date + 3,  '未着手', '佐藤 花子', '組合長へ' from p1 union all
select id, '物撮り',       current_date + 6,  '未着手', '田中 美咲', '看板・商品中心' from p1 union all
select id, '修正確認',     current_date + 12, '未着手', '山田 太郎', '' from p1 union all
select id, '入稿',         current_date + 15, '未着手', '伊藤 健',   '' from p1 union all

select id, '打ち合わせ',   current_date - 2,  '完了',   '山田 太郎', '質問項目確定' from p2 union all
select id, 'インタビュー', current_date + 2,  '未着手', '鈴木 一郎', '本社訪問' from p2 union all
select id, '物撮り',       current_date + 2,  '未着手', '田中 美咲', 'インタビュー同行' from p2 union all
select id, '修正確認',     current_date + 10, '未着手', '山田 太郎', '' from p2 union all
select id, '入稿',         current_date + 14, '未着手', '伊藤 健',   '' from p2 union all

select id, '企画会議',     current_date + 0,  '未着手', '山田 太郎', '新店リスト共有' from p3 union all
select id, '取材',         current_date + 5,  '未着手', '鈴木 一郎', '全店を試食' from p3 union all
select id, '物撮り',       current_date + 8,  '未着手', '田中 美咲', 'スタジオ撮影' from p3 union all
select id, '修正確認',     current_date + 20, '未着手', '山田 太郎', '' from p3 union all
select id, '入稿',         current_date + 25, '未着手', '伊藤 健',   '' from p3 union all

select id, '取材',         current_date - 1,  '完了',   '佐藤 花子', '窯元訪問完了' from p4 union all
select id, '物撮り',       current_date + 4,  '未着手', '田中 美咲', '作品撮影' from p4 union all
select id, 'インタビュー', current_date + 7,  '未着手', '佐藤 花子', '職人さんへ' from p4 union all
select id, '修正確認',     current_date + 13, '未着手', '山田 太郎', '' from p4 union all

select id, '取材',         current_date - 20, '完了',   '鈴木 一郎', '当日取材' from p5 union all
select id, '物撮り',       current_date - 20, '完了',   '田中 美咲', 'ステージ写真' from p5 union all
select id, '修正確認',     current_date - 10, '完了',   '山田 太郎', '' from p5 union all
select id, '入稿',         current_date - 5,  '完了',   '伊藤 健',   '入稿済み' from p5;
