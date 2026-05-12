-- =========================================================
-- デモ用サンプルデータ（リッチ版・ポートフォリオ用）
-- =========================================================
-- 実行手順: Supabase ダッシュボード > SQL Editor で実行
-- （schema.sql + add-end-date.sql の後に実行すること）
--
-- 既存データを全削除して投入し直すので、何度でも実行可能です。
-- =========================================================

-- 既存データを削除（リセット）
delete from public.tasks;
delete from public.projects;
delete from public.members;

-- ---------------------------------------------------------
-- members（編集部メンバー）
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
-- 工程の日付は CURRENT_DATE 基準で相対指定
-- ---------------------------------------------------------
with
p1 as (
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
),
p6 as (
  insert into public.projects (title, issue, status, color, notes)
  values ('新企画：移住者インタビュー特集', '2026年7月号', '進行中', '#be185d',
          '都市部から移住した3名にインタビュー。')
  returning id
),
p7 as (
  insert into public.projects (title, issue, status, color, notes)
  values ('観光特集：おすすめ温泉地ガイド', '2026年8月号', '進行中', '#0f766e',
          '夏休み号の目玉企画。温泉宿5軒取材。')
  returning id
),
p8 as (
  insert into public.projects (title, issue, status, color, notes)
  values ('食レポ連載：地元のラーメン店 第3回', '2026年6月号', '進行中', '#b91c1c',
          '老舗3店を巡る。鈴木が執筆中。')
  returning id
),
p9 as (
  insert into public.projects (title, issue, status, color, notes)
  values ('特別企画：地元映画祭レビュー', '2026年5月号', '進行中', '#ca8a04',
          '入稿が遅延気味。校了直前。')
  returning id
),
p10 as (
  insert into public.projects (title, issue, status, color, notes)
  values ('連載：地域のスポーツ少年団', '2026年7月号', '保留', '#475569',
          '取材先候補の選定中。')
  returning id
)
insert into public.tasks (project_id, title, date, end_date, status, assignee, memo)
-- ===== P1: 特集：地元商店街 =====
select id, '企画会議',     current_date - 15, current_date - 15, '完了',   '山田 太郎', '方向性確定' from p1 union all
select id, '取材',         current_date + 1,  current_date + 4,  '未着手', '佐藤 花子', '商店街4店舗を回る' from p1 union all
select id, 'インタビュー', current_date + 5,  current_date + 5,  '未着手', '佐藤 花子', '商店街組合長へ' from p1 union all
select id, '物撮り',       current_date + 6,  current_date + 7,  '未着手', '田中 美咲', '看板・商品中心' from p1 union all
select id, '原稿執筆',     current_date + 8,  current_date + 13, '未着手', '佐藤 花子', '6P構成' from p1 union all
select id, '修正確認',     current_date + 14, current_date + 14, '未着手', '山田 太郎', '' from p1 union all
select id, '入稿',         current_date + 17, current_date + 17, '未着手', '伊藤 健',   '' from p1 union all

-- ===== P2: インタビュー：ベンチャー経営者 =====
select id, '打ち合わせ',   current_date - 7,  current_date - 7,  '完了',   '山田 太郎', '質問項目確定' from p2 union all
select id, 'インタビュー', current_date + 2,  current_date + 3,  '未着手', '鈴木 一郎', '本社訪問' from p2 union all
select id, '物撮り',       current_date + 3,  current_date + 3,  '未着手', '田中 美咲', 'インタビュー同行' from p2 union all
select id, '原稿執筆',     current_date + 4,  current_date + 8,  '未着手', '鈴木 一郎', '見開き4P' from p2 union all
select id, '修正確認',     current_date + 10, current_date + 10, '未着手', '山田 太郎', '' from p2 union all
select id, '入稿',         current_date + 14, current_date + 14, '未着手', '伊藤 健',   '' from p2 union all

-- ===== P3: グルメ特集 =====
select id, '企画会議',     current_date,      current_date,      '未着手', '山田 太郎', '本日開催・新店リスト共有' from p3 union all
select id, '取材',         current_date + 5,  current_date + 8,  '未着手', '鈴木 一郎', '全6店を試食' from p3 union all
select id, '物撮り',       current_date + 10, current_date + 11, '未着手', '田中 美咲', 'スタジオ撮影' from p3 union all
select id, '原稿執筆',     current_date + 13, current_date + 18, '未着手', '鈴木 一郎', '8P予定' from p3 union all
select id, '修正確認',     current_date + 22, current_date + 22, '未着手', '山田 太郎', '' from p3 union all
select id, '入稿',         current_date + 25, current_date + 25, '未着手', '伊藤 健',   '' from p3 union all

-- ===== P4: 連載：伝統工芸 =====
select id, '取材',         current_date - 3,  current_date - 1,  '完了',   '佐藤 花子', '窯元3軒訪問完了' from p4 union all
select id, '物撮り',       current_date + 4,  current_date + 4,  '未着手', '田中 美咲', '作品撮影' from p4 union all
select id, 'インタビュー', current_date + 7,  current_date + 7,  '未着手', '佐藤 花子', '職人さんへ' from p4 union all
select id, '原稿執筆',     current_date + 8,  current_date + 11, '未着手', '佐藤 花子', '4P構成' from p4 union all
select id, '修正確認',     current_date + 13, current_date + 13, '未着手', '山田 太郎', '' from p4 union all

-- ===== P5: 春の音楽祭（完了案件） =====
select id, '取材',         current_date - 22, current_date - 20, '完了',   '鈴木 一郎', '当日取材' from p5 union all
select id, '物撮り',       current_date - 21, current_date - 21, '完了',   '田中 美咲', 'ステージ写真' from p5 union all
select id, '原稿執筆',     current_date - 19, current_date - 15, '完了',   '鈴木 一郎', '' from p5 union all
select id, '修正確認',     current_date - 12, current_date - 12, '完了',   '山田 太郎', '' from p5 union all
select id, '入稿',         current_date - 8,  current_date - 8,  '完了',   '伊藤 健',   '入稿済み' from p5 union all

-- ===== P6: 移住者インタビュー特集 =====
select id, '企画会議',     current_date - 5,  current_date - 5,  '完了',   '山田 太郎', '取材対象3名決定' from p6 union all
select id, 'リサーチ',     current_date - 2,  current_date + 1,  '未着手', '佐藤 花子', '対象者の背景調査' from p6 union all
select id, '取材依頼',     current_date + 2,  current_date + 2,  '未着手', '佐藤 花子', 'メールで打診' from p6 union all
select id, 'インタビュー', current_date + 8,  current_date + 10, '未着手', '佐藤 花子', '3名連続取材' from p6 union all
select id, '物撮り',       current_date + 10, current_date + 10, '未着手', '田中 美咲', 'ポートレート' from p6 union all
select id, '原稿執筆',     current_date + 12, current_date + 17, '未着手', '佐藤 花子', '6P構成' from p6 union all
select id, '修正確認',     current_date + 20, current_date + 20, '未着手', '山田 太郎', '' from p6 union all
select id, '入稿',         current_date + 24, current_date + 24, '未着手', '伊藤 健',   '' from p6 union all

-- ===== P7: 観光特集：温泉地ガイド =====
select id, '企画会議',     current_date + 3,  current_date + 3,  '未着手', '山田 太郎', '取材計画立案' from p7 union all
select id, '取材',         current_date + 8,  current_date + 13, '未着手', '鈴木 一郎', '5軒の宿を巡る' from p7 union all
select id, '物撮り',       current_date + 14, current_date + 15, '未着手', '田中 美咲', '客室・露天風呂' from p7 union all
select id, '原稿執筆',     current_date + 17, current_date + 24, '未着手', '鈴木 一郎', '12P大特集' from p7 union all
select id, '修正確認',     current_date + 28, current_date + 28, '未着手', '山田 太郎', '' from p7 union all

-- ===== P8: 食レポ連載 =====
select id, '取材',         current_date - 3,  current_date - 3,  '完了',   '鈴木 一郎', '老舗3店訪問' from p8 union all
select id, '物撮り',       current_date - 3,  current_date - 3,  '完了',   '田中 美咲', '取材同行' from p8 union all
select id, '原稿執筆',     current_date - 2,  current_date + 1,  '未着手', '鈴木 一郎', '進行中' from p8 union all
select id, '修正確認',     current_date + 5,  current_date + 5,  '未着手', '山田 太郎', '' from p8 union all
select id, '入稿',         current_date + 9,  current_date + 9,  '未着手', '伊藤 健',   '' from p8 union all

-- ===== P9: 映画祭レビュー（期限切れあり） =====
select id, '取材',         current_date - 25, current_date - 25, '完了',   '佐藤 花子', '初日鑑賞' from p9 union all
select id, '物撮り',       current_date - 24, current_date - 24, '完了',   '田中 美咲', '会場撮影' from p9 union all
select id, '原稿執筆',     current_date - 22, current_date - 18, '完了',   '佐藤 花子', '' from p9 union all
select id, '修正確認',     current_date - 10, current_date - 10, '完了',   '山田 太郎', '' from p9 union all
select id, '入稿',         current_date - 5,  current_date - 5,  '未着手', '伊藤 健',   '⚠️期限超過・要対応' from p9 union all

-- ===== P10: スポーツ少年団（保留中） =====
select id, '企画会議',     current_date + 10, current_date + 10, '未着手', '山田 太郎', '再開時に開催' from p10 union all
select id, '取材',         current_date + 15, current_date + 16, '未着手', '鈴木 一郎', '' from p10 union all
select id, '修正確認',     current_date + 25, current_date + 25, '未着手', '山田 太郎', '' from p10;
