const WORKERS_MODELS = [
  '@cf/google/gemma-4-26b-a4b-it',
  '@cf/meta/llama-4-scout-17b-16e-instruct'
];
const GEMINI_FREE_MODELS = [
  'gemini-4-hydrogen',
  'gemini-3.8-flash',
  'gemma-4-26b-a4b-it'
];
const ALL_ZODIACS = [
  'おひつじ座', 'おうし座', 'ふたご座', 'かに座',
  'しし座', 'おとめ座', 'てんびん座', 'さそり座',
  'いて座', 'やぎ座', 'みずがめ座', 'うお座'
];
const DEFAULT_DAILY_LIMIT = 20;
let schemaReady = false;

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
  if (m) {
    return `${Number(m[2])}月${Number(m[3])}日`;
  }
  return String(dateLabel || '')
    .replace(/\([^)]*\)/g, '')
    .replace(/（[^）]*）/g, '')
    .trim();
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

  await db.prepare(
    "UPDATE horoscopes SET share_id = lower(hex(randomblob(6))) WHERE share_id IS NULL OR share_id = ''"
  ).run();

  try {
    await db.prepare('CREATE UNIQUE INDEX IF NOT EXISTS idx_horoscopes_share_id ON horoscopes(share_id)').run();
  } catch {}

  schemaReady = true;
}

// ===== Web検索（Bing News RSS + Google News RSS） =====
function decodeHtml(str) {
  return String(str || '')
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

async function fetchRss(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; HoroscopeBot/1.0)',
        'Accept': 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8'
      }
    });
    if (!res.ok) return [];
    const xml = await res.text();
    const items = [];
    const itemMatches = xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi);
    for (const m of itemMatches) {
      const block = m[1];
      const title = decodeHtml((block.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '');
      const desc = decodeHtml((block.match(/<description\b[^>]*>([\s\S]*?)<\/description>/i) || [])[1] || '');
      if (title) {
        items.push({ title, snippet: desc.slice(0, 220) });
      }
      if (items.length >= 8) break;
    }
    return items;
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

async function searchWebHoroscopes(monthDay) {
  const queries = [
    `https://www.bing.com/news/search?q=${encodeURIComponent(`${monthDay} 12星座占い ランキング`)}&format=rss&mkt=ja-JP`,
    `https://www.bing.com/news/search?q=${encodeURIComponent('今日の運勢 12星座占い 1位 ラッキーアイテム')}&format=rss&mkt=ja-JP`,
    `https://news.google.com/rss/search?q=${encodeURIComponent(`${monthDay} 星座占い ランキング`)}&hl=ja&gl=JP&ceid=JP:ja`,
    `https://news.google.com/rss/search?q=${encodeURIComponent('今日の星座占い 1位 12位')}&hl=ja&gl=JP&ceid=JP:ja`
  ];

  const results = await Promise.all(queries.map(fetchRss));
  const seen = new Set();
  const merged = [];

  for (const list of results) {
    for (const item of list) {
      const key = item.title.slice(0, 28);
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(item);
      if (merged.length >= 12) return merged;
    }
  }
  return merged;
}

// ===== プロンプト構築 =====
function buildPrompt(monthDay, style, webItems) {
  const titleLine = `${monthDay}🐔朝刊chamo🌟星座占い🌟`;

  const webContext = webItems.length > 0
    ? [
        '【Web検索で取得した本日の実際の星座占い記事・ランキング情報】',
        ...webItems.map((it, i) => `${i + 1}. ${it.title}${it.snippet ? ` / ${it.snippet}` : ''}`),
        '',
        '上記のWeb検索結果に記載されている実際の1位・下位の星座や運勢の傾向・ラッキーアイテムを優先的に取り入れつつ、検索結果に載っていない星座も朝番組らしい自然なコメントとラッキーアイテムで補完してください。'
      ].join('\n')
    : '最新の日本の朝の星座占いトレンドを参考に、リアリティのある順位とラッキーアイテムを作成してください。';

  const systemText = [
    'あなたは日本の朝のテレビ情報番組（「めざましテレビ」や「ZIP!」のような明るくテンポの良い番組）の星座占いコーナー担当です。',
    '必ず自然な日本語のみで回答してください。',
    'Markdown記号（**、*、#、` など）は絶対に使わないでください。',
    '前置き（「承知しました」など）や後書き・URLの羅列は一切書かず、そのまま表示・コピーできる占い本文だけを出力してください。',
    '12星座（おひつじ座、おうし座、ふたご座、かに座、しし座、おとめ座、てんびん座、さそり座、いて座、やぎ座、みずがめ座、うお座）の重複や抜けがないようにし、1位から12位のすべての順位に必ずラッキーアイテムを付けてください。'
  ].join('\n');

  let formatText = '';
  if (style === 'compact') {
    formatText = `以下の形式で、朝のテレビ番組風のショート版星座占いを作ってください。
1位〜3位と12位のすべての順位に必ず「🎁 ラッキーアイテム：〇〇」を入れてください。

${titleLine}

👑 1位：〇〇座
（明るい運勢コメント）
🎁 ラッキーアイテム：〇〇

🥈 2位：〇〇座
（前向きなひとこと）
🎁 ラッキーアイテム：〇〇

🥉 3位：〇〇座
（前向きなひとこと）
🎁 ラッキーアイテム：〇〇

━━━━━━━━━━
💦 12位：〇〇座
（やさしいフォロー＋運気アップのコツ）
🎁 ラッキーアイテム：〇〇

最後に元気が出る朝のひとことを1行添えてください。`;
  } else if (style === 'wos') {
    formatText = `朝のテレビ番組のノリで、ゲーム「ホワイトアウト・サバイバル」（雪原、採集、加速、集結、英雄ガチャ、砦戦、同盟チャット等）の小ネタを軽く混ぜた12星座ランキング占いを作ってください。

【厳守フォーマット】
1行目は必ず以下の題名そのままにすること：
${titleLine}

・1位〜12位まで全12星座を漏れなく並べる（1位は👑、2位は🥈、3位は🥉、4〜11位は数字、12位は💦）
・1位から12位のすべての順位に、番組風の運勢コメントと「🎁 ラッキーアイテム：〇〇」を必ず記載する
・最後に「今日も雪原でよい一日を！」風の明るい締めの1行を入れる`;
  } else {
    formatText = `朝のテレビ番組風の12星座ランキング占いを作ってください。

【厳守フォーマット】
1行目は必ず以下の題名そのままにすること：
${titleLine}

2行目以降は1位〜12位まで全12星座を漏れなく並べ、すべての順位（1位〜12位）に運勢コメントと「🎁 ラッキーアイテム：〇〇」を必ず入れてください。

出力例：
${titleLine}

👑 1位：〇〇座
番組ナレーション風の明るい運勢コメント（1〜2文）
🎁 ラッキーアイテム：〇〇

🥈 2位：〇〇座
前向きなひとこと
🎁 ラッキーアイテム：〇〇

🥉 3位：〇〇座
前向きなひとこと
🎁 ラッキーアイテム：〇〇

4位：〇〇座
短いひとこと
🎁 ラッキーアイテム：〇〇

（5位〜11位も同じ形式で1星座ずつすべて出力し、必ず🎁 ラッキーアイテムを付ける）

💦 12位：〇〇座
やさしく励ますひとこと＋運気アップのコツ
🎁 ラッキーアイテム：〇〇

最後に朝の番組らしい元気な締めのひとことを1行添えてください。`;
  }

  return {
    systemText,
    userText: `${webContext}\n\n${formatText}`
  };
}

function cleanOutput(text) {
  return String(text || '')
    .replace(/<(think|thought)>[\s\S]*?<\/\1>/gi, '')
    .replace(/^```[\w]*\n?/g, '')
    .replace(/\n?```$/g, '')
    .replace(/\*\*/g, '')
    .trim();
}

// ===== AI実行（Workers AI → Gemini無料枠） =====
async function runWorkersAI(ai, model, { systemText, userText }) {
  const isReasoning = model.includes('gemma-4') || model.includes('glm-');
  const params = isReasoning
    ? {
        messages: [
          { role: 'system', content: systemText },
          { role: 'user', content: userText }
        ],
        temperature: 0.85,
        max_completion_tokens: 2200,
        chat_template_kwargs: { enable_thinking: false }
      }
    : {
        messages: [
          { role: 'system', content: systemText },
          { role: 'user', content: userText }
        ],
        temperature: 0.85,
        max_tokens: 2200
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
        generationConfig: { temperature: 0.85, maxOutputTokens: 2400 }
      }
    : {
        systemInstruction: { parts: [{ text: systemText }] },
        contents: [{ role: 'user', parts: [{ text: userText }] }],
        generationConfig: { temperature: 0.85, maxOutputTokens: 2400 }
      };

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.message || `HTTP ${res.status}`);
  }
  const raw = (data?.candidates?.[0]?.content?.parts || []).map((p) => p?.text || '').join('');
  const text = cleanOutput(raw);
  if (!text) throw new Error('Geminiの出力が空でした');
  return text;
}

// ===== AI不可時のWeb検索ベース自動組み立て保険 =====
function buildFallbackFromWeb(date, monthDay, style, webItems) {
  const titleLine = `${monthDay}🐔朝刊chamo🌟星座占い🌟`;
  const combinedWeb = webItems.map((w) => `${w.title} ${w.snippet}`).join(' ');

  // Web検索結果から1位・下位で言及されている星座を検出
  let detectedFirst = '';
  let detectedLast = '';
  for (const z of ALL_ZODIACS) {
    const short = z.replace('座', '');
    if (!detectedFirst && new RegExp(`1位[^。\\n]{0,12}(${z}|${short})|(${z}|${short})[^。\\n]{0,12}1位`).test(combinedWeb)) {
      detectedFirst = z;
    }
    if (!detectedLast && new RegExp(`(12位|最下位)[^。\\n]{0,12}(${z}|${short})|(${z}|${short})[^。\\n]{0,12}(12位|最下位)`).test(combinedWeb)) {
      detectedLast = z;
    }
  }

  // 日付ベースの決定論シャッフル
  let seed = 0;
  for (const ch of `${date}_${style}`) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const list = [...ALL_ZODIACS];
  for (let i = list.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [list[i], list[j]] = [list[j], list[i]];
  }

  if (detectedFirst) {
    const idx = list.indexOf(detectedFirst);
    if (idx > 0) [list[0], list[idx]] = [list[idx], list[0]];
  }
  if (detectedLast && detectedLast !== list[0]) {
    const idx = list.indexOf(detectedLast);
    if (idx >= 0 && idx < 11) [list[11], list[idx]] = [list[idx], list[11]];
  }

  const items = [
    '白いマグカップ', 'ミントタブレット', 'お気に入りのハンドクリーム', '青いペン',
    '温かいカフェラテ', 'スニーカー', 'ポケットティッシュ', '柑橘系の飲み物',
    '腕時計', 'イヤホン', 'チョコレート', '小さなメモ帳', 'ハンカチ', 'クリアファイル'
  ];
  const comments = [
    '直感が冴えわたる絶好調の一日！思い切った行動が大きなチャンスを引き寄せます。',
    '周りからのサポートに恵まれそう。笑顔の挨拶がさらに運気を後押しします。',
    '嬉しい知らせが舞い込む予感！新しいことにも前向きにチャレンジしてみて。',
    '地道な積み重ねがしっかり評価される日。丁寧なやり取りを心がけると吉。',
    '気分転換がカギになる一日。休憩時間に好きな飲み物でリフレッシュしよう。',
    '対人運が好調！身近な人との何気ない会話に良いヒントが隠れています。',
    '集中力が高まり作業がサクサク進みそう。優先順位を決めて動くと◎。',
    '懐かしい友人や仲間との連絡にツキあり。自分から一言メッセージを送ってみて。',
    '身の回りを整えると運気アップ！デスクやバッグの中を軽く片付けると吉。',
    '焦らずマイペースが一番の日。深呼吸して一つずつ片付ければ大丈夫。',
    '予定変更があっても柔軟に対応できれば結果オーライ。余裕を持った行動を。',
    '無理は禁物な一日。今日は早めに休息をとってエネルギーをチャージしよう！'
  ];

  if (style === 'compact') {
    return [
      titleLine,
      '',
      `👑 1位：${list[0]}`,
      comments[0],
      `🎁 ラッキーアイテム：${items[seed % items.length]}`,
      '',
      `🥈 2位：${list[1]}`,
      comments[1],
      `🎁 ラッキーアイテム：${items[(seed + 3) % items.length]}`,
      '',
      `🥉 3位：${list[2]}`,
      comments[2],
      `🎁 ラッキーアイテム：${items[(seed + 6) % items.length]}`,
      '',
      '━━━━━━━━━━',
      `💦 12位：${list[11]}`,
      comments[11],
      `🎁 ラッキーアイテム：${items[(seed + 9) % items.length]}`,
      '',
      '今日も笑顔で素敵な一日をお過ごしください☀️'
    ].join('\n');
  }

  const lines = [titleLine, ''];
  list.forEach((z, idx) => {
    const rankLabel =
      idx === 0 ? `👑 1位：${z}` :
      idx === 1 ? `🥈 2位：${z}` :
      idx === 2 ? `🥉 3位：${z}` :
      idx === 11 ? `💦 12位：${z}` :
      `${idx + 1}位：${z}`;
    const item = items[(seed + idx * 5) % items.length];
    lines.push(rankLabel, comments[idx], `🎁 ラッキーアイテム：${item}`, '');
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
        'SELECT share_id, target_date, date_label, style, content, model, created_at FROM horoscopes WHERE share_id = ?'
      ).bind(shareId).first();

      if (!row) {
        return jsonResponse({ error: 'この占いURLは見つかりませんでした。' }, 404);
      }
      return jsonResponse({ ...row, cached: true });
    }

    if (date && style) {
      const row = await env.DB.prepare(
        'SELECT share_id, target_date, date_label, style, content, model, created_at FROM horoscopes WHERE cache_key = ?'
      ).bind(`${date}_${style}`).first();

      return jsonResponse({
        share_id: row?.share_id || '',
        target_date: row?.target_date || date,
        date_label: row?.date_label || '',
        style,
        content: row?.content || '',
        model: row?.model || '',
        cached: Boolean(row?.content)
      });
    }

    const targetDate = date || getTodayJST();
    const row = await env.DB.prepare(
      'SELECT share_id, target_date, date_label, style, content, model, created_at FROM horoscopes WHERE target_date = ? ORDER BY created_at DESC LIMIT 1'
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
    const force = Boolean(body.force);
    const cacheKey = `${date}_${style}`;
    const dailyLimit = Number(env.HOROSCOPE_DAILY_LIMIT) || DEFAULT_DAILY_LIMIT;
    const usageDate = getTodayJST();

    let existingShareId = '';
    let limitReached = false;

    if (env.DB) {
      await ensureSchema(env.DB);
      const cached = await env.DB.prepare(
        'SELECT share_id, target_date, date_label, style, content, model FROM horoscopes WHERE cache_key = ?'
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

    // 1. Web検索で本日の占いニュース・ランキング情報を取得
    const webItems = await searchWebHoroscopes(monthDay);
    const promptData = buildPrompt(monthDay, style, webItems);

    let usedModel = '';
    let content = '';

    // 2. Workers AI（完全無料枠）でWeb検索結果を朝番組風に整形
    if (!limitReached && env.AI) {
      const customW = (env.WORKERS_AI_MODEL || '').trim();
      const wCandidates = customW ? [customW, ...WORKERS_MODELS.filter((m) => m !== customW)] : WORKERS_MODELS;
      for (const m of wCandidates) {
        try {
          content = await runWorkersAI(env.AI, m, promptData);
          usedModel = `web+${m}`;
          break;
        } catch {}
      }
    }

    // 3. 予備としてGemini無料枠キーがあれば試行
    if (!content && !limitReached && env.GEMINI_API_KEY) {
      const customG = (env.GEMINI_MODEL || '').trim();
      const gCandidates = customG ? [customG, ...GEMINI_FREE_MODELS.filter((m) => m !== customG)] : GEMINI_FREE_MODELS;
      for (const m of gCandidates) {
        try {
          content = await runGeminiAPI(env.GEMINI_API_KEY, m, promptData);
          usedModel = `web+${m}`;
          break;
        } catch {}
      }
    }

    // 4. AIが使えない・上限到達時はWeb検索結果ベースの自動組み立てへフォールバック
    if (!content) {
      content = buildFallbackFromWeb(date, monthDay, style, webItems);
      usedModel = webItems.length > 0 ? 'web-search-auto' : 'auto';
    }

    const shareId = existingShareId || generateShareId();

    if (env.DB) {
      const stmts = [
        env.DB.prepare(
          `INSERT INTO horoscopes (cache_key, share_id, target_date, date_label, style, content, model, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
           ON CONFLICT(cache_key) DO UPDATE SET
             share_id = COALESCE(NULLIF(horoscopes.share_id, ''), excluded.share_id),
             date_label = excluded.date_label,
             content = excluded.content,
             model = excluded.model,
             created_at = datetime('now')`
        ).bind(cacheKey, shareId, date, dateLabel, style, content, usedModel)
      ];
      if (usedModel.startsWith('web+')) {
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
      search_count: webItems.length,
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
      'SELECT share_id FROM horoscopes WHERE cache_key = ?'
    ).bind(cacheKey).first();
    const shareId = existing?.share_id || generateShareId();

    await env.DB.prepare(
      `INSERT INTO horoscopes (cache_key, share_id, target_date, date_label, style, content, model, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'manual', datetime('now'))
       ON CONFLICT(cache_key) DO UPDATE SET
         share_id = COALESCE(NULLIF(horoscopes.share_id, ''), excluded.share_id),
         date_label = excluded.date_label,
         content = excluded.content,
         created_at = datetime('now')`
    ).bind(cacheKey, shareId, date, dateLabel, style, content).run();

    return jsonResponse({ ok: true, share_id: shareId, content });
  } catch (err) {
    return jsonResponse({ error: err.message }, 500);
  }
}
