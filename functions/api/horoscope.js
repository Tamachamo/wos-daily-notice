const WORKERS_MODELS = [
  '@cf/google/gemma-4-26b-a4b-it',
  '@cf/meta/llama-4-scout-17b-16e-instruct'
];
const GEMINI_FREE_MODELS = [
  'gemini-4-hydrogen',
  'gemini-3.8-flash',
  'gemma-4-26b-a4b-it'
];

const ZODIAC_MASTER = [
  { name: 'おひつじ座', aliases: ['おひつじ座', '牡羊座', 'おひつじ', '牡羊'] },
  { name: 'おうし座', aliases: ['おうし座', '牡牛座', 'おうし', '牡牛'] },
  { name: 'ふたご座', aliases: ['ふたご座', '双子座', 'ふたご', '双子'] },
  { name: 'かに座', aliases: ['かに座', '蟹座', 'かに', '蟹'] },
  { name: 'しし座', aliases: ['しし座', '獅子座', 'しし', '獅子'] },
  { name: 'おとめ座', aliases: ['おとめ座', '乙女座', 'おとめ', '乙女'] },
  { name: 'てんびん座', aliases: ['てんびん座', '天秤座', 'てんびん', '天秤'] },
  { name: 'さそり座', aliases: ['さそり座', '蠍座', 'さそり', '蠍'] },
  { name: 'いて座', aliases: ['いて座', '射手座', 'いて', '射手'] },
  { name: 'やぎ座', aliases: ['やぎ座', '山羊座', 'やぎ', '山羊'] },
  { name: 'みずがめ座', aliases: ['みずがめ座', '水瓶座', 'みずがめ', '水瓶'] },
  { name: 'うお座', aliases: ['うお座', '魚座', 'うお', '魚'] }
];
const ALL_ZODIACS = ZODIAC_MASTER.map((z) => z.name);

const LUCKY_ITEM_POOL = [
  '白いマグカップ', 'ミントタブレット', 'ハンドクリーム', '青いボールペン', '温かいカフェラテ',
  '白スニーカー', 'ポケットティッシュ', 'レモン炭酸水', 'アナログ腕時計', 'ワイヤレスイヤホン',
  'ビターチョコレート', '方眼メモ帳', 'チェック柄ハンカチ', '透明クリアファイル', 'ステンレスボトル',
  'ほうじ茶ラテ', 'リップクリーム', 'トートバッグ', '折り畳み傘', '柑橘系アロマ',
  'キーホルダー', '付箋セット', 'キャラメルマキアート', 'ネックピロー', 'スマホスタンド',
  'フルーツグミ', '木のコースター', '眼鏡クリーナー', '緑茶ペットボトル', 'エコバッグ',
  '缶バッジ', 'ストール', 'はちみつレモン', 'デスクライト', 'ジェルペン',
  '塩キャラメル', 'ルームソックス', 'ミニタオル', 'アップルティー', 'ブックカバー',
  'クリアポーチ', 'ドライフルーツ', '木製スプーン', '炭酸水ボトル', '目薬',
  'マカロン', 'パスケース', 'クッション', 'アールグレイ紅茶', 'イヤホンケース',
  'ミックスナッツ', 'ガラスコップ', 'マスクケース', 'カフェオレ', 'ノートPCケース',
  'ラムネ菓子', '日焼け止め', '観葉植物', 'ココア', 'マスキングテープ',
  'チーズケーキ', 'ヘアゴム', '湯呑み', 'ジャスミン茶', '充電ケーブル',
  'クッキー缶', 'スリッパ', '領収書ホルダー', 'オレンジジュース', 'ミニ鏡',
  'カヌレ', 'デニムジャケット', '小皿', '抹茶ラテ', 'タイマー',
  'バームクーヘン', 'リュックサック', '温度計', 'スポーツドリンク', 'クリップ',
  'シュークリーム', 'キャップ帽', '加湿器', 'ウーロン茶', '電卓',
  'フィナンシェ', 'リストバンド', '花瓶', '生姜湯', '定規',
  'プリン', 'カーディガン', 'フォトフレーム', 'ゆず茶', 'ホッチキス',
  'ドーナツ', 'スニーカーソックス', 'アロマキャンドル', 'トマトジュース', '印鑑ケース',
  'わらび餅', 'パーカー', '砂時計', '豆乳ラテ', 'ケーブルバンド',
  'たい焼き', 'マフラー', 'マグネット', 'ジンジャーエール', 'ペンケース',
  '大福', 'ニット帽', '卓上カレンダー', '黒豆茶', 'カードケース',
  'エクレア', '腕時計バンド', '風鈴', 'ぶどうジュース', '名刺入れ',
  'ワッフル', 'ショルダーバッグ', '地球儀オブジェ', 'ルイボスティー', 'しおり'
];

const DAILY_THEMES = [
  '爽やかな朝のスタートを応援するポジティブな雰囲気',
  'カフェでほっと一息つくような温かく優しい語り口',
  '仕事や勉強・作業がテキパキ捗るヒントを盛り込んだ調子',
  '人間関係やチームワークが楽しくなる明るい切り口',
  'ちょっとした気分転換や小さな幸せを見つける視点',
  '直感やひらめきを大切にするワクワク感のある雰囲気',
  '心と体を整えてマイペースに過ごせる癒やし系トーン'
];

const DEFAULT_DAILY_LIMIT = 20;
let schemaReady = false;

function isNoBreakLuckyRank(rank) {
  return (rank >= 1 && rank <= 3) || (rank >= 10 && rank <= 12);
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' }
  });
}

function generateShareId() {
  return crypto.randomUUID().replace(/-/g, '').slice(0, 12);
}

function getTodayJST() {
  const now = new Date(Date.now() + 9 * 60 * 60 * 1000);
  return now.toISOString().slice(0, 10);
}

function formatMonthDay(date, dateLabel) {
  const m = String(date || '').match(/^(\d{4})-0?(\d{1,2})-0?(\d{1,2})$/);
  if (m) return `${Number(m[2])}月${Number(m[3])}日`;
  return String(dateLabel || '')
    .replace(/\([^)]*\)/g, '')
    .replace(/（[^）]*）/g, '')
    .trim();
}

function getThemeForDate(date) {
  let n = 0;
  for (const ch of String(date || '')) n = (n * 17 + ch.charCodeAt(0)) >>> 0;
  return DAILY_THEMES[n % DAILY_THEMES.length];
}

function secureShuffle(arr) {
  const copy = [...arr];
  const buf = new Uint32Array(copy.length);
  crypto.getRandomValues(buf);
  for (let i = copy.length - 1; i > 0; i--) {
    const j = buf[i] % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

async function ensureSchema(db) {
  if (schemaReady || !db) return;

  await db.prepare(`
    CREATE TABLE IF NOT EXISTS horoscopes (
      cache_key TEXT PRIMARY KEY,
      share_id TEXT,
      target_date TEXT NOT NULL,
      date_label TEXT NOT NULL DEFAULT '',
      style TEXT NOT NULL,
      content TEXT NOT NULL,
      model TEXT NOT NULL DEFAULT '',
      source_label TEXT NOT NULL DEFAULT '',
      created_at TEXT DEFAULT (datetime('now'))
    )
  `).run();

  await db.prepare(`
    CREATE TABLE IF NOT EXISTS horoscope_usage (
      usage_date TEXT PRIMARY KEY,
      gen_count INTEGER NOT NULL DEFAULT 0
    )
  `).run();

  const { results: cols } = await db.prepare('PRAGMA table_info(horoscopes)').all();
  const colNames = new Set(cols.map((c) => c.name));
  if (!colNames.has('share_id')) {
    try { await db.prepare('ALTER TABLE horoscopes ADD COLUMN share_id TEXT').run(); } catch {}
  }
  if (!colNames.has('date_label')) {
    try { await db.prepare("ALTER TABLE horoscopes ADD COLUMN date_label TEXT NOT NULL DEFAULT ''").run(); } catch {}
  }
  if (!colNames.has('source_label')) {
    try { await db.prepare("ALTER TABLE horoscopes ADD COLUMN source_label TEXT NOT NULL DEFAULT ''").run(); } catch {}
  }

  await db.prepare(
    "UPDATE horoscopes SET share_id = lower(hex(randomblob(6))) WHERE share_id IS NULL OR share_id = ''"
  ).run();

  try {
    await db.prepare('CREATE UNIQUE INDEX IF NOT EXISTS idx_horoscopes_share_id ON horoscopes(share_id)').run();
  } catch {}

  schemaReady = true;
}

// ===== HTML / テキストから12星座順位を抽出 =====
function decodeHtml(str) {
  return String(str || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeZodiacToken(token) {
  for (const z of ZODIAC_MASTER) {
    if (z.aliases.includes(token)) return z.name;
  }
  return '';
}

const ALL_ALIAS_PATTERN = ZODIAC_MASTER.flatMap((z) => z.aliases)
  .sort((a, b) => b.length - a.length)
  .map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  .join('|');

function extractRankingFromText(rawText) {
  const text = String(rawText || '');
  const slots = new Array(12).fill('');
  const used = new Set();

  const rankPatterns = [
    { rank: 1, re: new RegExp(`(?:👑|第?1位|１位)[^\\n。]{0,16}?(${ALL_ALIAS_PATTERN})`, 'g') },
    { rank: 2, re: new RegExp(`(?:🥈|第?2位|２位)[^\\n。]{0,16}?(${ALL_ALIAS_PATTERN})`, 'g') },
    { rank: 3, re: new RegExp(`(?:🥉|第?3位|３位)[^\\n。]{0,16}?(${ALL_ALIAS_PATTERN})`, 'g') },
    { rank: 12, re: new RegExp(`(?:💦|最下位|第?12位|１２位)[^\\n。]{0,16}?(${ALL_ALIAS_PATTERN})`, 'g') }
  ];
  for (let r = 4; r <= 11; r++) {
    rankPatterns.push({
      rank: r,
      re: new RegExp(`(?:第?${r}位)[^\\n。]{0,16}?(${ALL_ALIAS_PATTERN})`, 'g')
    });
  }

  for (const { rank, re } of rankPatterns) {
    if (slots[rank - 1]) continue;
    for (const m of text.matchAll(re)) {
      const z = normalizeZodiacToken(m[1]);
      if (z && !used.has(z)) {
        slots[rank - 1] = z;
        used.add(z);
        break;
      }
    }
  }

  const revRe = new RegExp(`(${ALL_ALIAS_PATTERN})[^\\n。]{0,10}?(?:第?(1[0-2]|[1-9])位|最下位)`, 'g');
  for (const m of text.matchAll(revRe)) {
    const z = normalizeZodiacToken(m[1]);
    const r = m[2] ? Number(m[2]) : 12;
    if (z && r >= 1 && r <= 12 && !slots[r - 1] && !used.has(z)) {
      slots[r - 1] = z;
      used.add(z);
    }
  }

  if (used.size < 4) {
    const orderedFound = [];
    const seqRe = new RegExp(`(${ALL_ALIAS_PATTERN})`, 'g');
    for (const m of text.matchAll(seqRe)) {
      const z = normalizeZodiacToken(m[1]);
      if (z && !orderedFound.includes(z)) orderedFound.push(z);
    }
    if (orderedFound.length >= 6) {
      let ptr = 0;
      for (let i = 0; i < 12 && ptr < orderedFound.length; i++) {
        if (!slots[i]) {
          while (ptr < orderedFound.length && used.has(orderedFound[ptr])) ptr++;
          if (ptr < orderedFound.length) {
            slots[i] = orderedFound[ptr];
            used.add(orderedFound[ptr]);
            ptr++;
          }
        }
      }
    }
  }

  return { slots, matchedCount: used.size };
}

// ===== 過去の履歴を読み込み（順位の偏り補正＋重複防止用） =====
async function loadRecentHistory(db, excludeDate) {
  if (!db) {
    return { usedItems: new Set(), recentPhrases: [], rankHistory: {} };
  }

  const { results } = await db.prepare(
    'SELECT target_date, content FROM horoscopes WHERE target_date != ? ORDER BY target_date DESC, created_at DESC LIMIT 14'
  ).bind(excludeDate).all();

  const usedItems = new Set();
  const recentPhrases = [];
  const rankHistory = {};
  for (const z of ALL_ZODIACS) rankHistory[z] = [];

  (results || []).forEach((row, rowIdx) => {
    const text = String(row.content || '');

    for (const m of text.matchAll(/ラッキーアイテム[：:]\s*([^\n\r]+)/g)) {
      const item = m[1].trim();
      if (item) usedItems.add(item);
    }

    if (rowIdx < 7) {
      const { slots } = extractRankingFromText(text);
      slots.forEach((z, idx) => {
        if (z && rankHistory[z]) rankHistory[z].push(idx + 1);
      });
    }

    if (rowIdx < 5) {
      const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      for (const line of lines) {
        if (
          line.includes('朝刊chamo') ||
          line.startsWith('🎁') ||
          /^(👑|🥈|🥉|💦|\d+位)/.test(line) ||
          line.startsWith('━')
        ) {
          continue;
        }
        const commentOnly = line.split(/🎁\s*ラッキーアイテム[：:]/)[0].trim();
        if (commentOnly.length >= 10 && recentPhrases.length < 24) {
          recentPhrases.push(commentOnly.slice(0, 36));
        }
      }
    }
  });

  return { usedItems, recentPhrases, rankHistory };
}

function completeRankingFairly(partialSlots, rankHistory) {
  const slots = Array.isArray(partialSlots) ? [...partialSlots] : new Array(12).fill('');
  while (slots.length < 12) slots.push('');

  const used = new Set(slots.filter(Boolean));
  const remaining = secureShuffle(ALL_ZODIACS.filter((z) => !used.has(z)));

  for (let i = 0; i < 12; i++) {
    if (slots[i]) continue;
    const targetRank = i + 1;

    remaining.sort((a, b) => {
      const histA = rankHistory[a] || [];
      const histB = rankHistory[b] || [];
      const penaltyA =
        (histA[0] === targetRank ? 10 : 0) +
        (histA.includes(targetRank) ? 4 : 0) +
        (targetRank <= 3 && histA[0] <= 3 ? 3 : 0) +
        (targetRank >= 10 && histA[0] >= 10 ? 3 : 0);
      const penaltyB =
        (histB[0] === targetRank ? 10 : 0) +
        (histB.includes(targetRank) ? 4 : 0) +
        (targetRank <= 3 && histB[0] <= 3 ? 3 : 0) +
        (targetRank >= 10 && histB[0] >= 10 ? 3 : 0);
      return penaltyA - penaltyB;
    });

    const picked = remaining.shift();
    if (picked) {
      slots[i] = picked;
      used.add(picked);
    }
  }
  return slots;
}

// ===== Web取得（指定URL または Web検索RSS） =====
async function fetchWithTimeout(url, timeoutMs = 5500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'ja,en-US;q=0.7,en;q=0.3'
      }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchFromCustomUrl(targetUrl) {
  let parsed;
  try {
    parsed = new URL(targetUrl);
  } catch {
    throw new Error('指定されたURLの形式が正しくありません（https://... から入力してください）');
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error('http または https のURLを指定してください');
  }

  const html = await fetchWithTimeout(parsed.toString(), 6500);
  const plain = decodeHtml(html);
  const { slots, matchedCount } = extractRankingFromText(plain);

  if (matchedCount === 0) {
    throw new Error('指定URLのページから12星座の順位を読み取れませんでした（ログイン必須やJS描画専用ページの可能性があります）。「ランキング貼り付け」モードをお試しください。');
  }

  return {
    slots,
    matchedCount,
    hostLabel: parsed.hostname
  };
}

async function searchWebHoroscopes(monthDay) {
  const queries = [
    `https://www.bing.com/news/search?q=${encodeURIComponent(`${monthDay} 12星座占い ランキング`)}&format=rss&mkt=ja-JP`,
    `https://www.bing.com/news/search?q=${encodeURIComponent('今日の運勢 12星座占い 1位 12位')}&format=rss&mkt=ja-JP`,
    `https://news.google.com/rss/search?q=${encodeURIComponent(`${monthDay} 星座占い ランキング`)}&hl=ja&gl=JP&ceid=JP:ja`,
    `https://news.google.com/rss/search?q=${encodeURIComponent('今日の12星座占い ランキング')}&hl=ja&gl=JP&ceid=JP:ja`
  ];

  const results = await Promise.all(
    queries.map(async (u) => {
      try {
        const xml = await fetchWithTimeout(u, 4500);
        const items = [];
        for (const m of xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)) {
          const title = decodeHtml((m[1].match(/<title\b[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '');
          const desc = decodeHtml((m[1].match(/<description\b[^>]*>([\s\S]*?)<\/description>/i) || [])[1] || '');
          if (title) items.push({ title, snippet: desc.slice(0, 220) });
          if (items.length >= 8) break;
        }
        return items;
      } catch {
        return [];
      }
    })
  );

  const seen = new Set();
  const merged = [];
  outer: for (const list of results) {
    for (const it of list) {
      const k = it.title.slice(0, 28);
      if (seen.has(k)) continue;
      seen.add(k);
      merged.push(it);
      if (merged.length >= 12) break outer;
    }
  }

  const combinedText = merged.map((it) => `${it.title} ${it.snippet}`).join('\n');
  const { slots, matchedCount } = extractRankingFromText(combinedText);
  return { items: merged, slots, matchedCount };
}

// ===== 出力の重複防止・順位統一・改行調整 =====
function pickFreshItem(usedItems, seedOffset = 0) {
  const candidates = secureShuffle(LUCKY_ITEM_POOL);
  for (const item of candidates) {
    if (!usedItems.has(item)) {
      usedItems.add(item);
      return item;
    }
  }
  return LUCKY_ITEM_POOL[seedOffset % LUCKY_ITEM_POOL.length];
}

function enforceRankingAndUniqueItems(rawText, fixedRanking, style, usedItems) {
  const lines = String(rawText || '').split(/\r?\n/);
  const result = [];
  let rankIdx = 0;
  let currentRank = 0;
  const maxRank = style === 'compact' ? 4 : 12;

  const replaceOrKeepItem = (prefix, itemText, offset) => {
    const cleaned = String(itemText || '').trim();
    if (!cleaned || usedItems.has(cleaned)) {
      return `${prefix}${pickFreshItem(usedItems, offset)}`;
    }
    usedItems.add(cleaned);
    return `${prefix}${cleaned}`;
  };

  for (const line of lines) {
    const normLine = line.trim().replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
    const rankMatch = normLine.match(/^(?:(?:👑|🥈|🥉|💦)\uFE0F?\s*)?(?:第\s*)?(1[0-2]|[1-9])位(?:[：:\s]+(.+))?$/);
    if (rankMatch && rankIdx < maxRank && !line.includes('ラッキーアイテム')) {
      currentRank = style === 'compact' && rankIdx === 3 ? 12 : rankIdx + 1;
      const targetZodiac = fixedRanking[currentRank - 1];
      const prefix =
        currentRank === 1 ? '👑 1位'
          : currentRank === 2 ? '🥈 2位'
          : currentRank === 3 ? '🥉 3位'
          : currentRank === 12 ? '💦 12位'
          : `${currentRank}位`;
      result.push(`${prefix}：${targetZodiac}`);
      rankIdx++;
      continue;
    }

    // ラッキーアイテムのみの行
    const standaloneItemMatch = line.match(/^\s*((?:🎁\uFE0F?\s*)?ラッキーアイテム[：:]\s*)(.+)$/);
    if (standaloneItemMatch) {
      const itemLine = replaceOrKeepItem(standaloneItemMatch[1], standaloneItemMatch[2], currentRank || rankIdx);
      if (isNoBreakLuckyRank(currentRank)) {
        while (result.length > 0 && result[result.length - 1].trim() === '') {
          result.pop();
        }
        if (result.length > 0) {
          result[result.length - 1] = `${result[result.length - 1].trimEnd()} ${itemLine}`;
        } else {
          result.push(itemLine);
        }
      } else {
        result.push(itemLine);
      }
      continue;
    }

    // コメントと同じ行にラッキーアイテムがある場合（インライン）
    const inlineItemMatch = line.match(/^(.*?\S)\s*((?:🎁\uFE0F?\s*)?ラッキーアイテム[：:]\s*)(.+)$/);
    if (inlineItemMatch) {
      const before = inlineItemMatch[1].trim();
      const itemLine = replaceOrKeepItem(inlineItemMatch[2], inlineItemMatch[3], currentRank || rankIdx);
      if (isNoBreakLuckyRank(currentRank)) {
        result.push(`${before} ${itemLine}`);
      } else {
        result.push(before, itemLine);
      }
      continue;
    }

    result.push(line);
  }

  return result.join('\n').trim();
}

// ===== プロンプト構築 =====
function buildPrompt(date, monthDay, style, fixedRanking, usedItems, recentPhrases) {
  const titleLine = `${monthDay}🐔朝刊chamo🌟星座占い🌟`;
  const theme = getThemeForDate(date);

  const rankingSpec = style === 'compact'
    ? [
        `👑 1位：${fixedRanking[0]}`,
        `🥈 2位：${fixedRanking[1]}`,
        `🥉 3位：${fixedRanking[2]}`,
        `💦 12位：${fixedRanking[11]}`
      ].join('\n')
    : fixedRanking.map((z, idx) => {
        const label =
          idx === 0 ? `👑 1位：${z}` :
          idx === 1 ? `🥈 2位：${z}` :
          idx === 2 ? `🥉 3位：${z}` :
          idx === 11 ? `💦 12位：${z}` :
          `${idx + 1}位：${z}`;
        return label;
      }).join('\n');

  const ngItemsList = Array.from(usedItems).slice(-40).join('、');
  const ngPhrasesList = recentPhrases.slice(0, 12).map((p) => `・「${p}」`).join('\n');

  const systemText = [
    'あなたは日本の朝のテレビ情報番組（「めざましテレビ」や「ZIP!」のような明るくテンポの良い番組）の星座占いコーナー担当です。',
    '必ず自然な日本語のみで回答してください。',
    'Markdown記号（**、*、#、` など）は絶対に使わないでください。',
    '前置き（「承知しました」など）や後書きは一切書かず、そのまま表示・コピーできる占い本文だけを出力してください。',
    '指定された順位と星座の組み合わせは1つも入れ替えず、完全一致で出力してください。',
    'すべての順位に必ず「🎁 ラッキーアイテム：〇〇」を付け、12星座すべて異なる具体的なアイテムにしてください。',
    '1位〜3位と10位〜12位は、運勢コメントと「🎁 ラッキーアイテム：〇〇」の間で改行せず同じ1行にしてください。4位〜9位は「🎁 ラッキーアイテム：〇〇」の前に改行を入れて別行にしてください。'
  ].join('\n');

  const antiRepeatBlock = [
    `【今日の番組トーン・切り口】${theme}`,
    ngItemsList
      ? `【使用禁止ラッキーアイテム（直近で使用済みのため絶対に使わないこと）】\n${ngItemsList}`
      : '',
    ngPhrasesList
      ? `【直近で使用した表現（同じ言い回しを避けて新鮮な文章にすること）】\n${ngPhrasesList}`
      : ''
  ].filter(Boolean).join('\n\n');

  const styleNote = style === 'wos'
    ? 'ゲーム「ホワイトアウト・サバイバル」（雪原、採集、加速、集結、英雄ガチャ、砦戦、同盟チャット等）の小ネタを番組風の明るいノリで軽く織り交ぜてください。'
    : '朝のテレビ番組らしく、仕事・勉強・対人・気分転換など日常に寄り添うテンポの良いコメントにしてください。';

  const formatDetail = style === 'compact'
    ? `【出力フォーマット】
1行目：${titleLine}

3位と12位の間に ━━━━━━━━━━ を入れ、すべての順位を以下の2行形式で出力する（コメントと🎁 ラッキーアイテムの間は改行しない）：
（順位見出し行：上記の確定ランキングそのまま）
（運勢コメント1〜2文） 🎁 ラッキーアイテム：（具体的で重複しないモノ1つ）`
    : `【出力フォーマット】
1行目：${titleLine}

・1位〜3位と10位〜12位は以下の2行形式（コメントと🎁 ラッキーアイテムの間は改行せず同じ行にする）：
（順位見出し行：上記の確定ランキングそのまま）
（運勢コメント1〜2文） 🎁 ラッキーアイテム：（具体的で重複しないモノ1つ）

・4位〜9位は以下の3行形式（🎁 ラッキーアイテムの前に改行を入れる）：
（順位見出し行：上記の確定ランキングそのまま）
（運勢コメント1〜2文）
🎁 ラッキーアイテム：（具体的で重複しないモノ1つ）`;

  const userText = `以下の確定順位とフォーマットに厳密に従って、今日の星座占いを作成してください。
${styleNote}

${antiRepeatBlock}

【確定ランキング（この順位と星座を絶対に変更しないこと）】
${rankingSpec}

${formatDetail}

最後に、朝の番組らしい元気な締めのひとことを1行添えてください。`;

  return { systemText, userText };
}

function cleanOutput(text) {
  return String(text || '')
    .replace(/<(think|thought)>[\s\S]*?<\/\1>/gi, '')
    .replace(/^```[\w]*\n?/g, '')
    .replace(/\n?```$/g, '')
    .replace(/\*\*/g, '')
    .trim();
}

// ===== AI実行 =====
async function runWorkersAI(ai, model, { systemText, userText }) {
  const isReasoning = model.includes('gemma-4') || model.includes('glm-');
  const params = isReasoning
    ? {
        messages: [
          { role: 'system', content: systemText },
          { role: 'user', content: userText }
        ],
        temperature: 0.95,
        max_completion_tokens: 2300,
        chat_template_kwargs: { enable_thinking: false }
      }
    : {
        messages: [
          { role: 'system', content: systemText },
          { role: 'user', content: userText }
        ],
        temperature: 0.95,
        max_tokens: 2300
      };

  const res = await ai.run(model, params);
  const raw =
    typeof res === 'string'
      ? res
      : typeof res?.response === 'string'
        ? res.response
        : Array.isArray(res?.choices?.[0]?.message?.content)
          ? res.choices[0].message.content.map((p) => p?.text || '').join('')
          : res?.choices?.[0]?.message?.content || '';

  const text = cleanOutput(raw);
  if (!text) throw new Error('Workers AIの出力が空でした');
  return text;
}

async function runGeminiAPI(apiKey, model, { systemText, userText }) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const isGemma = model.startsWith('gemma-');
  const payload = isGemma
    ? {
        contents: [{ role: 'user', parts: [{ text: `${systemText}\n\n${userText}` }] }],
        generationConfig: { temperature: 0.95, maxOutputTokens: 2400 }
      }
    : {
        systemInstruction: { parts: [{ text: systemText }] },
        contents: [{ role: 'user', parts: [{ text: userText }] }],
        generationConfig: { temperature: 0.95, maxOutputTokens: 2400 }
      };

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message || `HTTP ${res.status}`);
  const raw = (data?.candidates?.[0]?.content?.parts || []).map((p) => p?.text || '').join('');
  const text = cleanOutput(raw);
  if (!text) throw new Error('Geminiの出力が空でした');
  return text;
}

// ===== AI不可時の自動組み立て保険 =====
function buildFallbackText(monthDay, style, fixedRanking, usedItems) {
  const titleLine = `${monthDay}🐔朝刊chamo🌟星座占い🌟`;
  const commentPool = secureShuffle([
    '直感が冴えわたる絶好調の一日！迷ったらワクワクする方を選んで大正解です。',
    '周囲との連携がバッチリ噛み合う日。明るい挨拶がさらにツキを呼び込みます。',
    '嬉しいニュースや新しい発見がありそう！気になることにはすぐ手を伸ばしてみて。',
    'コツコツ積み上げてきたことが実を結ぶタイミング。丁寧な対応が好印象につながります。',
    'ちょっとした気分転換で運気が急上昇！休憩時間に好きな飲み物でリフレッシュしよう。',
    '対人運が活発な一日。雑談の中に今のあなたにぴったりのヒントが隠れています。',
    '集中力がぐっと高まる日。優先順位を決めて一気に片付けると達成感バツグン！',
    '懐かしい人との連絡や再会にツキあり。自分から一言メッセージを送ってみると◎。',
    '身の回りの整理整頓が開運アクション！デスクやバッグを整えると気持ちもスッキリ。',
    '焦らずマイペースを貫くのが吉。深呼吸して一つずつ進めればしっかり結果が出ます。',
    '急な予定変更も柔軟に楽しめそうな日。肩の力を抜いて笑顔で乗り切りましょう。',
    '無理は禁物な一日。今日は早めに休息をとって明日のためのエネルギーを充電しよう！'
  ]);

  if (style === 'compact') {
    const labels = [
      `👑 1位：${fixedRanking[0]}`,
      `🥈 2位：${fixedRanking[1]}`,
      `🥉 3位：${fixedRanking[2]}`,
      `💦 12位：${fixedRanking[11]}`
    ];
    const out = [titleLine, ''];
    labels.forEach((label, i) => {
      if (i === 3) out.push('━━━━━━━━━━');
      out.push(
        label,
        `${commentPool[i]} 🎁 ラッキーアイテム：${pickFreshItem(usedItems, i)}`,
        ''
      );
    });
    out.push('今日も笑顔で素敵な一日をお過ごしください☀️');
    return out.join('\n');
  }

  const lines = [titleLine, ''];
  fixedRanking.forEach((z, idx) => {
    const rank = idx + 1;
    const label =
      rank === 1 ? `👑 1位：${z}` :
      rank === 2 ? `🥈 2位：${z}` :
      rank === 3 ? `🥉 3位：${z}` :
      rank === 12 ? `💦 12位：${z}` :
      `${rank}位：${z}`;
    const itemLine = `🎁 ラッキーアイテム：${pickFreshItem(usedItems, idx)}`;
    if (isNoBreakLuckyRank(rank)) {
      lines.push(label, `${commentPool[idx % commentPool.length]} ${itemLine}`, '');
    } else {
      lines.push(label, commentPool[idx % commentPool.length], itemLine, '');
    }
  });
  lines.push('今日も元気にいってらっしゃい！素敵な一日になりますように☀️');
  return lines.join('\n');
}

// ===== HTTPハンドラ =====
export async function onRequestGet({ request, env }) {
  try {
    if (!env.DB) return jsonResponse({ content: '', cached: false });
    await ensureSchema(env.DB);

    const url = new URL(request.url);
    const shareId = (url.searchParams.get('id') || '').trim();
    const date = (url.searchParams.get('date') || '').trim();
    const style = (url.searchParams.get('style') || '').trim();

    if (shareId) {
      const row = await env.DB.prepare(
        'SELECT share_id, target_date, date_label, style, content, model, source_label, created_at FROM horoscopes WHERE share_id = ?'
      ).bind(shareId).first();

      if (!row) {
        return jsonResponse({ error: 'この占いURLは見つかりませんでした。' }, 404);
      }
      return jsonResponse({ ...row, cached: true });
    }

    if (date && style) {
      const row = await env.DB.prepare(
        'SELECT share_id, target_date, date_label, style, content, model, source_label, created_at FROM horoscopes WHERE cache_key = ?'
      ).bind(`${date}_${style}`).first();

      return jsonResponse({
        share_id: row?.share_id || '',
        target_date: row?.target_date || date,
        date_label: row?.date_label || '',
        style,
        content: row?.content || '',
        model: row?.model || '',
        source_label: row?.source_label || '',
        cached: Boolean(row?.content)
      });
    }

    const targetDate = date || getTodayJST();
    const row = await env.DB.prepare(
      'SELECT share_id, target_date, date_label, style, content, model, source_label, created_at FROM horoscopes WHERE target_date = ? ORDER BY created_at DESC LIMIT 1'
    ).bind(targetDate).first();

    if (!row) {
      return jsonResponse({ content: '', target_date: targetDate, cached: false });
    }
    return jsonResponse({ ...row, cached: true });
  } catch (err) {
    return jsonResponse({ error: err.message }, 500);
  }
}

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json();
    const date = String(body.date || getTodayJST()).trim();
    const dateLabel = String(body.dateLabel || date).trim();
    const monthDay = formatMonthDay(date, dateLabel);
    const style = ['ranking', 'compact', 'wos'].includes(body.style) ? body.style : 'ranking';
    const sourceMode = ['auto_web', 'custom_url', 'paste_rank', 'fair_shuffle'].includes(body.sourceMode)
      ? body.sourceMode
      : 'auto_web';
    const sourceUrl = String(body.sourceUrl || '').trim();
    const sourceText = String(body.sourceText || '').trim();
    const force = Boolean(body.force);
    const cacheKey = `${date}_${style}`;
    const dailyLimit = Number(env.HOROSCOPE_DAILY_LIMIT) || DEFAULT_DAILY_LIMIT;
    const usageDate = getTodayJST();

    let existingShareId = '';
    let limitReached = false;

    if (env.DB) {
      await ensureSchema(env.DB);
      const cached = await env.DB.prepare(
        'SELECT share_id, target_date, date_label, style, content, model, source_label FROM horoscopes WHERE cache_key = ?'
      ).bind(cacheKey).first();

      if (cached?.share_id) existingShareId = cached.share_id;
      if (cached?.content && !force) {
        return jsonResponse({ ...cached, cached: true });
      }

      const usageRow = await env.DB.prepare(
        'SELECT gen_count FROM horoscope_usage WHERE usage_date = ?'
      ).bind(usageDate).first();
      if ((usageRow?.gen_count || 0) >= dailyLimit) {
        limitReached = true;
      }
    }

    const { usedItems, recentPhrases, rankHistory } = await loadRecentHistory(env.DB, date);

    let partialSlots = new Array(12).fill('');
    let sourceLabel = '';

    if (sourceMode === 'custom_url') {
      if (!sourceUrl) {
        return jsonResponse({ error: '順位を取得する占いサイトのURLを入力してください。' }, 400);
      }
      const fetched = await fetchFromCustomUrl(sourceUrl);
      partialSlots = fetched.slots || [];
      sourceLabel = `指定URL (${fetched.hostLabel} / ${fetched.matchedCount}星座抽出)`;
    } else if (sourceMode === 'paste_rank') {
      if (!sourceText) {
        return jsonResponse({ error: '順位を取り込む占いテキストを貼り付けてください。' }, 400);
      }
      const parsed = extractRankingFromText(sourceText);
      if (parsed.matchedCount === 0) {
        return jsonResponse({ error: '貼り付けたテキストから12星座の名前が見つかりませんでした。' }, 400);
      }
      partialSlots = parsed.slots || [];
      sourceLabel = `貼り付け順位反映 (${parsed.matchedCount}星座抽出)`;
    } else if (sourceMode === 'fair_shuffle') {
      sourceLabel = '均等ローテーション（偏り補正）';
    } else {
      const webRes = await searchWebHoroscopes(monthDay);
      partialSlots = Array.isArray(webRes?.slots) ? webRes.slots : [];
      sourceLabel = (webRes?.matchedCount || 0) > 0
        ? `Webランキング反映 (${webRes.matchedCount}星座抽出)`
        : 'Web検索＋均等ローテーション';
    }

    const fixedRanking = completeRankingFairly(partialSlots, rankHistory);
    const promptData = buildPrompt(date, monthDay, style, fixedRanking, usedItems, recentPhrases);

    let usedModel = '';
    let rawContent = '';

    if (!limitReached && env.AI) {
      const customW = (env.WORKERS_AI_MODEL || '').trim();
      const wCandidates = customW ? [customW, ...WORKERS_MODELS.filter((m) => m !== customW)] : WORKERS_MODELS;
      for (const m of wCandidates) {
        try {
          rawContent = await runWorkersAI(env.AI, m, promptData);
          usedModel = m;
          break;
        } catch {}
      }
    }

    if (!rawContent && !limitReached && env.GEMINI_API_KEY) {
      const customG = (env.GEMINI_MODEL || '').trim();
      const gCandidates = customG ? [customG, ...GEMINI_FREE_MODELS.filter((m) => m !== customG)] : GEMINI_FREE_MODELS;
      for (const m of gCandidates) {
        try {
          rawContent = await runGeminiAPI(env.GEMINI_API_KEY, m, promptData);
          usedModel = m;
          break;
        } catch {}
      }
    }

    const content = rawContent
      ? enforceRankingAndUniqueItems(rawContent, fixedRanking, style, usedItems)
      : buildFallbackText(monthDay, style, fixedRanking, usedItems);

    if (!usedModel) usedModel = 'auto-template';

    const shareId = existingShareId || generateShareId();

    if (env.DB) {
      const stmts = [
        env.DB.prepare(
          `INSERT INTO horoscopes (cache_key, share_id, target_date, date_label, style, content, model, source_label, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
           ON CONFLICT(cache_key) DO UPDATE SET
             share_id = COALESCE(NULLIF(horoscopes.share_id, ''), excluded.share_id),
             date_label = excluded.date_label,
             content = excluded.content,
             model = excluded.model,
             source_label = excluded.source_label,
             created_at = datetime('now')`
        ).bind(cacheKey, shareId, date, dateLabel, style, content, usedModel, sourceLabel)
      ];
      if (usedModel !== 'auto-template') {
        stmts.push(
          env.DB.prepare(
            `INSERT INTO horoscope_usage (usage_date, gen_count) VALUES (?, 1)
             ON CONFLICT(usage_date) DO UPDATE SET gen_count = gen_count + 1`
          ).bind(usageDate)
        );
      }
      await env.DB.batch(stmts);
    }

    return jsonResponse({
      share_id: shareId,
      target_date: date,
      date_label: dateLabel,
      style,
      content,
      model: usedModel,
      source_label: sourceLabel,
      cached: false
    });
  } catch (err) {
    return jsonResponse({ error: err.message }, 500);
  }
}

export async function onRequestPut({ request, env }) {
  if (!env.DB) {
    return jsonResponse({ error: 'D1バインディング(DB)が設定されていません' }, 500);
  }
  try {
    await ensureSchema(env.DB);
    const body = await request.json();
    const date = String(body.date || getTodayJST()).trim();
    const dateLabel = String(body.dateLabel || date).trim();
    const style = ['ranking', 'compact', 'wos'].includes(body.style) ? body.style : 'ranking';
    const content = String(body.content || '').trim();
    if (!content) {
      return jsonResponse({ error: '保存する占いテキストが空です' }, 400);
    }

    const cacheKey = `${date}_${style}`;
    const existing = await env.DB.prepare(
      'SELECT share_id, source_label FROM horoscopes WHERE cache_key = ?'
    ).bind(cacheKey).first();
    const shareId = existing?.share_id || generateShareId();

    await env.DB.prepare(
      `INSERT INTO horoscopes (cache_key, share_id, target_date, date_label, style, content, model, source_label, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'manual', ?, datetime('now'))
       ON CONFLICT(cache_key) DO UPDATE SET
         share_id = COALESCE(NULLIF(horoscopes.share_id, ''), excluded.share_id),
         date_label = excluded.date_label,
         content = excluded.content,
         created_at = datetime('now')`
    ).bind(cacheKey, shareId, date, dateLabel, style, content, existing?.source_label || '手動編集').run();

    return jsonResponse({ ok: true, share_id: shareId, content });
  } catch (err) {
    return jsonResponse({ error: err.message }, 500);
  }
}
