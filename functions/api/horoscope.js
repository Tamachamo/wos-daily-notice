const FREE_MODELS = [
  'gemini-4-hydrogen',
  'gemini-3.8-flash',
  'gemma-4-26b-a4b-it'
];
const DEFAULT_DAILY_LIMIT = 15;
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

function buildPromptData(monthDay, style) {
  const titleLine = `${monthDay}🐔朝刊chamo🌟星座占い🌟`;

  const systemText = [
    'あなたは日本の朝のテレビ情報番組（「めざましテレビ」や「ZIP!」のような明るくテンポの良い番組）の星座占いコーナー担当です。',
    '必ず自然な日本語のみで回答してください。',
    'Markdown記号（**、*、#、` など）は絶対に使わないでください。',
    '前置き（「承知しました」など）や後書きは一切書かず、そのまま表示・コピーできる占い本文だけを出力してください。',
    '12星座（おひつじ座、おうし座、ふたご座、かに座、しし座、おとめ座、てんびん座、さそり座、いて座、やぎ座、みずがめ座、うお座）の重複や抜けがないようにし、1位から12位のすべての順位に必ずラッキーアイテムを付けてください。'
  ].join('\n');

  let userText = '';
  if (style === 'compact') {
    userText = `以下の形式で、朝のテレビ番組風のショート版星座占いを作ってください。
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
    userText = `朝のテレビ番組のノリで、ゲーム「ホワイトアウト・サバイバル」（雪原、採集、加速、集結、英雄ガチャ、砦戦、同盟チャット等）の小ネタを軽く混ぜた12星座ランキング占いを作ってください。

【厳守フォーマット】
1行目は必ず以下の題名そのままにすること：
${titleLine}

・1位〜12位まで全12星座を漏れなく並べる（1位は👑、2位は🥈、3位は🥉、4〜11位は数字、12位は💦）
・1位から12位のすべての順位に、番組風の運勢コメントと「🎁 ラッキーアイテム：〇〇」を必ず記載する
・最後に「今日も雪原でよい一日を！」風の明るい締めの1行を入れる`;
  } else {
    userText = `朝のテレビ番組風の12星座ランキング占いを作ってください。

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
  if (!res.ok) {
    const msg = data?.error?.message || `Gemini APIエラー (HTTP ${res.status})`;
    throw new Error(msg);
  }

  const rawText = (data?.candidates?.[0]?.content?.parts || [])
    .map((p) => p?.text || '')
    .join('');

  const text = cleanOutput(rawText);
  if (!text) throw new Error('Geminiの生成結果が空でした');
  return text;
}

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
  if (!env.GEMINI_API_KEY) {
    return jsonResponse(
      { error: 'Cloudflare Pagesの環境変数 GEMINI_API_KEY を設定してください' },
      500
    );
  }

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
      const usedCount = usageRow?.gen_count || 0;
      if (usedCount >= dailyLimit) {
        return jsonResponse(
          { error: `本日のAI占い生成上限（${dailyLimit}回）に達しました。明日またお試しください。` },
          429
        );
      }
    }

    const promptData = buildPromptData(monthDay, style);
    const customModel = (env.GEMINI_MODEL || '').trim();
    const candidates = customModel
      ? [customModel, ...FREE_MODELS.filter((m) => m !== customModel)]
      : FREE_MODELS;

    let usedModel = '';
    let content = '';
    const errors = [];

    for (const model of candidates) {
      try {
        content = await runGeminiAPI(env.GEMINI_API_KEY, model, promptData);
        usedModel = model;
        break;
      } catch (err) {
        errors.push(`${model}: ${err.message}`);
      }
    }

    if (!content) {
      throw new Error(errors.join(' / '));
    }

    const shareId = existingShareId || generateShareId();

    if (env.DB) {
      await env.DB.batch([
        env.DB.prepare(
          `INSERT INTO horoscopes (cache_key, share_id, target_date, date_label, style, content, model, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
           ON CONFLICT(cache_key) DO UPDATE SET
             share_id = COALESCE(NULLIF(horoscopes.share_id, ''), excluded.share_id),
             date_label = excluded.date_label,
             content = excluded.content,
             model = excluded.model,
             created_at = datetime('now')`
        ).bind(cacheKey, shareId, date, dateLabel, style, content, usedModel),
        env.DB.prepare(
          `INSERT INTO horoscope_usage (usage_date, gen_count) VALUES (?, 1)
           ON CONFLICT(usage_date) DO UPDATE SET gen_count = gen_count + 1`
        ).bind(usageDate)
      ]);
    }

    return jsonResponse({
      share_id: shareId,
      target_date: date,
      date_label: dateLabel,
      style,
      content,
      model: usedModel,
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
