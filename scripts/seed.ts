/**
 * デモ用サンプルデータ投入スクリプト（リッチ版）
 *
 * 実行: npm run seed
 * 必要な環境変数 (.env):
 *   VITE_SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY  ← Service Role キー（公開禁止）
 *
 * 注意: Service Role キーはRLSをバイパスするため、ローカル環境のみで使用すること。
 */
import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

const url = process.env.VITE_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error('❌ VITE_SUPABASE_URL と SUPABASE_SERVICE_ROLE_KEY を .env に設定してください');
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

function daysFromNow(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

const members = [
  { name: '山田 太郎', email: 'yamada@example.com', role: '編集長' },
  { name: '佐藤 花子', email: 'sato@example.com',   role: '編集' },
  { name: '鈴木 一郎', email: 'suzuki@example.com', role: '編集' },
  { name: '田中 美咲', email: 'tanaka@example.com', role: 'カメラマン' },
  { name: '伊藤 健',   email: 'ito@example.com',    role: 'デザイナー' },
];

interface ProjectSeed {
  title: string;
  issue: string;
  status: '進行中' | '完了' | '保留';
  color: string;
  notes: string;
  tasks: Array<{
    title: string;
    offset: number;
    /** 期間（日数）。省略時は1日。 */
    duration?: number;
    status: '未着手' | '完了';
    assignee: string;
    memo?: string;
  }>;
}

const projects: ProjectSeed[] = [
  {
    title: '特集：地元商店街の魅力再発見',
    issue: '2026年6月号',
    status: '進行中',
    color: '#4378ae',
    notes: '商店街組合との連携。写真は田中さん担当。',
    tasks: [
      { title: '企画会議',     offset: -15, status: '完了',   assignee: '山田 太郎', memo: '方向性確定' },
      { title: '取材',         offset: 1,  duration: 4, status: '未着手', assignee: '佐藤 花子', memo: '商店街4店舗を回る' },
      { title: 'インタビュー', offset: 5,   status: '未着手', assignee: '佐藤 花子', memo: '商店街組合長へ' },
      { title: '物撮り',       offset: 6,  duration: 2, status: '未着手', assignee: '田中 美咲', memo: '看板・商品中心' },
      { title: '原稿執筆',     offset: 8,  duration: 6, status: '未着手', assignee: '佐藤 花子', memo: '6P構成' },
      { title: '修正確認',     offset: 14,  status: '未着手', assignee: '山田 太郎' },
      { title: '入稿',         offset: 17,  status: '未着手', assignee: '伊藤 健' },
    ],
  },
  {
    title: 'インタビュー:地域ベンチャー経営者',
    issue: '2026年6月号',
    status: '進行中',
    color: '#c2410c',
    notes: '取材先:株式会社ローカルワークス 代表 高橋氏',
    tasks: [
      { title: '打ち合わせ',   offset: -7,  status: '完了',   assignee: '山田 太郎', memo: '質問項目確定' },
      { title: 'インタビュー', offset: 2,  duration: 2, status: '未着手', assignee: '鈴木 一郎', memo: '本社訪問' },
      { title: '物撮り',       offset: 3,   status: '未着手', assignee: '田中 美咲', memo: 'インタビュー同行' },
      { title: '原稿執筆',     offset: 4,  duration: 5, status: '未着手', assignee: '鈴木 一郎', memo: '見開き4P' },
      { title: '修正確認',     offset: 10,  status: '未着手', assignee: '山田 太郎' },
      { title: '入稿',         offset: 14,  status: '未着手', assignee: '伊藤 健' },
    ],
  },
  {
    title: 'グルメ特集：新店オープン情報',
    issue: '2026年7月号',
    status: '進行中',
    color: '#15803d',
    notes: '6軒の新店を巡る。物撮りはスタジオで一括撮影。',
    tasks: [
      { title: '企画会議', offset: 0,  status: '未着手', assignee: '山田 太郎', memo: '本日開催・新店リスト共有' },
      { title: '取材',     offset: 5,  duration: 4, status: '未着手', assignee: '鈴木 一郎', memo: '全6店を試食' },
      { title: '物撮り',   offset: 10, duration: 2, status: '未着手', assignee: '田中 美咲', memo: 'スタジオ撮影' },
      { title: '原稿執筆', offset: 13, duration: 6, status: '未着手', assignee: '鈴木 一郎', memo: '8P予定' },
      { title: '修正確認', offset: 22, status: '未着手', assignee: '山田 太郎' },
      { title: '入稿',     offset: 25, status: '未着手', assignee: '伊藤 健' },
    ],
  },
  {
    title: '連載：地域の伝統工芸 第4回',
    issue: '2026年6月号',
    status: '進行中',
    color: '#7c3aed',
    notes: '焼き物特集。窯元への訪問取材。',
    tasks: [
      { title: '取材',         offset: -3, duration: 3, status: '完了',   assignee: '佐藤 花子', memo: '窯元3軒訪問完了' },
      { title: '物撮り',       offset: 4,  status: '未着手', assignee: '田中 美咲', memo: '作品撮影' },
      { title: 'インタビュー', offset: 7,  status: '未着手', assignee: '佐藤 花子', memo: '職人さんへ' },
      { title: '原稿執筆',     offset: 8,  duration: 4, status: '未着手', assignee: '佐藤 花子', memo: '4P構成' },
      { title: '修正確認',     offset: 13, status: '未着手', assignee: '山田 太郎' },
    ],
  },
  {
    title: 'イベントレポート：春の音楽祭',
    issue: '2026年5月号',
    status: '完了',
    color: '#a16207',
    notes: '入稿済み。次年度の予告ページ要検討。',
    tasks: [
      { title: '取材',     offset: -22, duration: 3, status: '完了', assignee: '鈴木 一郎', memo: '当日取材' },
      { title: '物撮り',   offset: -21, status: '完了', assignee: '田中 美咲', memo: 'ステージ写真' },
      { title: '原稿執筆', offset: -19, duration: 5, status: '完了', assignee: '鈴木 一郎' },
      { title: '修正確認', offset: -12, status: '完了', assignee: '山田 太郎' },
      { title: '入稿',     offset: -8,  status: '完了', assignee: '伊藤 健', memo: '入稿済み' },
    ],
  },
  {
    title: '新企画：移住者インタビュー特集',
    issue: '2026年7月号',
    status: '進行中',
    color: '#be185d',
    notes: '都市部から移住した3名にインタビュー。',
    tasks: [
      { title: '企画会議',     offset: -5,  status: '完了',   assignee: '山田 太郎', memo: '取材対象3名決定' },
      { title: 'リサーチ',     offset: -2, duration: 4, status: '未着手', assignee: '佐藤 花子', memo: '対象者の背景調査' },
      { title: '取材依頼',     offset: 2,   status: '未着手', assignee: '佐藤 花子', memo: 'メールで打診' },
      { title: 'インタビュー', offset: 8,  duration: 3, status: '未着手', assignee: '佐藤 花子', memo: '3名連続取材' },
      { title: '物撮り',       offset: 10,  status: '未着手', assignee: '田中 美咲', memo: 'ポートレート' },
      { title: '原稿執筆',     offset: 12, duration: 6, status: '未着手', assignee: '佐藤 花子', memo: '6P構成' },
      { title: '修正確認',     offset: 20,  status: '未着手', assignee: '山田 太郎' },
      { title: '入稿',         offset: 24,  status: '未着手', assignee: '伊藤 健' },
    ],
  },
  {
    title: '観光特集：おすすめ温泉地ガイド',
    issue: '2026年8月号',
    status: '進行中',
    color: '#0f766e',
    notes: '夏休み号の目玉企画。温泉宿5軒取材。',
    tasks: [
      { title: '企画会議', offset: 3,  status: '未着手', assignee: '山田 太郎', memo: '取材計画立案' },
      { title: '取材',     offset: 8,  duration: 6, status: '未着手', assignee: '鈴木 一郎', memo: '5軒の宿を巡る' },
      { title: '物撮り',   offset: 14, duration: 2, status: '未着手', assignee: '田中 美咲', memo: '客室・露天風呂' },
      { title: '原稿執筆', offset: 17, duration: 8, status: '未着手', assignee: '鈴木 一郎', memo: '12P大特集' },
      { title: '修正確認', offset: 28, status: '未着手', assignee: '山田 太郎' },
    ],
  },
  {
    title: '食レポ連載：地元のラーメン店 第3回',
    issue: '2026年6月号',
    status: '進行中',
    color: '#b91c1c',
    notes: '老舗3店を巡る。鈴木が執筆中。',
    tasks: [
      { title: '取材',     offset: -3, status: '完了', assignee: '鈴木 一郎', memo: '老舗3店訪問' },
      { title: '物撮り',   offset: -3, status: '完了', assignee: '田中 美咲', memo: '取材同行' },
      { title: '原稿執筆', offset: -2, duration: 4, status: '未着手', assignee: '鈴木 一郎', memo: '進行中' },
      { title: '修正確認', offset: 5,  status: '未着手', assignee: '山田 太郎' },
      { title: '入稿',     offset: 9,  status: '未着手', assignee: '伊藤 健' },
    ],
  },
  {
    title: '特別企画：地元映画祭レビュー',
    issue: '2026年5月号',
    status: '進行中',
    color: '#ca8a04',
    notes: '入稿が遅延気味。校了直前。',
    tasks: [
      { title: '取材',     offset: -25, status: '完了', assignee: '佐藤 花子', memo: '初日鑑賞' },
      { title: '物撮り',   offset: -24, status: '完了', assignee: '田中 美咲', memo: '会場撮影' },
      { title: '原稿執筆', offset: -22, duration: 5, status: '完了', assignee: '佐藤 花子' },
      { title: '修正確認', offset: -10, status: '完了', assignee: '山田 太郎' },
      { title: '入稿',     offset: -5,  status: '未着手', assignee: '伊藤 健', memo: '⚠️期限超過・要対応' },
    ],
  },
  {
    title: '連載：地域のスポーツ少年団',
    issue: '2026年7月号',
    status: '保留',
    color: '#475569',
    notes: '取材先候補の選定中。',
    tasks: [
      { title: '企画会議', offset: 10, status: '未着手', assignee: '山田 太郎', memo: '再開時に開催' },
      { title: '取材',     offset: 15, duration: 2, status: '未着手', assignee: '鈴木 一郎' },
      { title: '修正確認', offset: 25, status: '未着手', assignee: '山田 太郎' },
    ],
  },
];

async function main() {
  console.log('🌱 シードを開始します...');

  // 既存データ削除
  console.log('  既存データを削除中...');
  await supabase.from('tasks').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  await supabase.from('projects').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  await supabase.from('members').delete().neq('id', '00000000-0000-0000-0000-000000000000');

  // members
  console.log('  メンバーを投入...');
  const { error: memberErr } = await supabase.from('members').insert(members);
  if (memberErr) throw memberErr;

  // projects + tasks
  for (const p of projects) {
    const { tasks, ...projectRow } = p;
    const { data: created, error: pErr } = await supabase
      .from('projects')
      .insert(projectRow)
      .select()
      .single();
    if (pErr) throw pErr;

    const taskRows = tasks.map((t) => {
      const dur = t.duration ?? 1;
      return {
        project_id: created.id,
        title: t.title,
        date: daysFromNow(t.offset),
        end_date: daysFromNow(t.offset + dur - 1),
        status: t.status,
        assignee: t.assignee,
        memo: t.memo ?? null,
      };
    });
    const { error: tErr } = await supabase.from('tasks').insert(taskRows);
    if (tErr) throw tErr;
    console.log(`  ✓ ${p.title} (${tasks.length}工程)`);
  }

  console.log('✅ シード完了');
}

main().catch((err) => {
  console.error('❌ シード失敗:', err);
  process.exit(1);
});
