const COOKIE_NAME = 'wos_admin_auth';
const COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30日間ログイン状態を保持

async function makeToken(passcode) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(passcode),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode('wos-daily-notice-v1'));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function getCookie(request, name) {
  const header = request.headers.get('Cookie') || '';
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return v.join('=');
  }
  return '';
}

function isPublicRoute(url, request) {
  const path = url.pathname;

  // 1. CSS / JS / PWAアイコン等の静的ファイルは通過
  if (/\.(css|js|json|svg|png|jpg|jpeg|gif|webp|ico|webmanifest)$/i.test(path)) {
    return true;
  }

  // 2. 同盟専用PWAマニフェストはパスコード不要
  if (path === '/api/manifest' && (request.method === 'GET' || request.method === 'HEAD')) {
    return true;
  }

  // 3. 星座占いページ・API（閲覧・生成・編集保存）はパスコード不要
  if (path === '/horoscope' || path === '/horoscope/' || path === '/horoscope.html') {
    return true;
  }
  if (path === '/api/horoscope' && ['GET', 'HEAD', 'POST', 'PUT'].includes(request.method)) {
    return true;
  }

  // 3-2. おみくじ本体のみパスコード不要（/omikuji-all はここに入れないことで管理者パスコード保護）
  if (path === '/omikuji' || path === '/omikuji/' || path === '/omikuji.html') {
    return true;
  }

  // 4. 同盟ごとの外部共有URL（/?share=xxx）はパスコード不要
  if ((path === '/' || path === '/index.html') && (url.searchParams.get('share') || '').trim() !== '') {
    return true;
  }

  // 5. 外部共有URL内から利用するAPIは通過
  if (path === '/api/alliances' && request.method === 'GET' && (url.searchParams.get('share_token') || '').trim() !== '') {
    return true;
  }
  if (path === '/api/events' || path.startsWith('/api/events/') || path === '/api/settings') {
    return true;
  }

  return false;
}

async function rewriteShareHtml(response, env, shareToken) {
  const contentType = response.headers.get('Content-Type') || '';
  if (!contentType.includes('text/html')) {
    return response;
  }

  let allianceName = '';
  if (env.DB) {
    try {
      const row = await env.DB.prepare(
        'SELECT name FROM alliances WHERE share_token = ?'
      ).bind(shareToken).first();
      if (row?.name) {
        allianceName = String(row.name).trim();
      }
    } catch {
      // DB取得に失敗しても専用manifestの差し替えは継続
    }
  }

  const manifestHref = `/api/manifest?share=${encodeURIComponent(shareToken)}`;
  const appTitle = allianceName
    ? (`${allianceName}通知`.length <= 12 ? `${allianceName}通知` : allianceName.slice(0, 12))
    : 'ホワサバ通知';
  const pageTitle = allianceName
    ? `${allianceName}｜ホワサバ 同盟通知メーカー`
    : 'ホワサバ 同盟通知メーカー';

  const headers = new Headers(response.headers);
  headers.set('Cache-Control', 'no-store');
  const wrapped = new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });

  return new HTMLRewriter()
    .on('link[rel="manifest"]', {
      element(el) {
        el.setAttribute('href', manifestHref);
      }
    })
    .on('meta[name="apple-mobile-web-app-title"]', {
      element(el) {
        el.setAttribute('content', appTitle);
      }
    })
    .on('title', {
      element(el) {
        el.setInnerContent(pageTitle);
      }
    })
    .transform(wrapped);
}

function renderPasscodePage(errorMessage = '') {
  const errorHtml = errorMessage
    ? `<p class="err">${errorMessage}</p>`
    : '';

  const html = `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>パスコード認証｜ホワサバ 同盟通知メーカー</title>
  <meta name="theme-color" content="#0f172a" />
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif;
      background: #0f172a;
      color: #f1f5f9;
    }
    .box {
      width: 100%;
      max-width: 380px;
      background: #1e293b;
      border: 1px solid #334155;
      border-radius: 14px;
      padding: 26px 22px;
      box-shadow: 0 20px 48px rgba(0, 0, 0, 0.45);
      text-align: center;
    }
    .icon { font-size: 2rem; margin-bottom: 6px; }
    h1 { margin: 0 0 8px; font-size: 1.15rem; color: #38bdf8; }
    p.desc { margin: 0 0 18px; font-size: 0.85rem; color: #94a3b8; line-height: 1.5; }
    input[type="password"] {
      width: 100%;
      padding: 12px 14px;
      border-radius: 8px;
      border: 1px solid #334155;
      background: #0f172a;
      color: #f1f5f9;
      font-size: 1.05rem;
      text-align: center;
      letter-spacing: 0.12em;
      margin-bottom: 12px;
    }
    input[type="password"]:focus {
      outline: none;
      border-color: #38bdf8;
      box-shadow: 0 0 0 2px rgba(56, 189, 248, 0.25);
    }
    button {
      width: 100%;
      padding: 12px;
      border: none;
      border-radius: 8px;
      background: #38bdf8;
      color: #082f49;
      font-size: 0.98rem;
      font-weight: 700;
      cursor: pointer;
    }
    button:hover { background: #0ea5e9; }
    .err {
      margin: 0 0 12px;
      padding: 8px 10px;
      border-radius: 8px;
      background: rgba(248, 113, 113, 0.15);
      border: 1px solid #f87171;
      color: #fecaca;
      font-size: 0.84rem;
      font-weight: 600;
    }
  </style>
</head>
<body>
  <form class="box" method="POST">
    <div class="icon">🔐</div>
    <h1>パスコードを入力</h1>
    <p class="desc">管理ページを開くにはパスコードが必要です。</p>
    ${errorHtml}
    <input type="password" name="passcode" placeholder="パスコード" autocomplete="current-password" required autofocus />
    <button type="submit">ロック解除</button>
  </form>
</body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

export async function onRequest(context) {
  const { request, env, next } = context;
  const url = new URL(request.url);
  const passcode = String(env.ADMIN_PASSCODE || '').trim();
  const shareToken = (url.searchParams.get('share') || '').trim();
  const isSharePage =
    (url.pathname === '/' || url.pathname === '/index.html') &&
    shareToken !== '';

  // ログアウト（/?logout=1 で再ロック確認可能）
  if (url.searchParams.get('logout') === '1') {
    url.searchParams.delete('logout');
    return new Response(null, {
      status: 303,
      headers: {
        Location: url.pathname + (url.search || ''),
        'Set-Cookie': `${COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`
      }
    });
  }

  // 環境変数 ADMIN_PASSCODE が未設定でも、共有URLのmanifest差し替えは実行する
  if (!passcode) {
    const response = await next();
    if (isSharePage && request.method === 'GET') {
      return rewriteShareHtml(response, env, shareToken);
    }
    return response;
  }

  // 共有URL・専用manifest・占いページ＆API・静的アセットはパスコード不要
  if (isPublicRoute(url, request)) {
    const response = await next();
    if (isSharePage && request.method === 'GET') {
      return rewriteShareHtml(response, env, shareToken);
    }
    return response;
  }

  const expectedToken = await makeToken(passcode);
  const currentCookie = getCookie(request, COOKIE_NAME);

  // 認証済みならそのまま通す
  if (currentCookie && currentCookie === expectedToken) {
    return next();
  }

  // パスコード送信（POST）の検証
  if (request.method === 'POST' && !url.pathname.startsWith('/api/')) {
    try {
      const form = await request.formData();
      const inputCode = String(form.get('passcode') || '').trim();

      if (inputCode === passcode) {
        return new Response(null, {
          status: 303,
          headers: {
            Location: url.pathname + (url.search || ''),
            'Set-Cookie': `${COOKIE_NAME}=${expectedToken}; Path=/; Max-Age=${COOKIE_MAX_AGE}; HttpOnly; Secure; SameSite=Lax`
          }
        });
      }
      return renderPasscodePage('パスコードが違います。もう一度入力してください。');
    } catch {
      return renderPasscodePage('入力の読み取りに失敗しました。');
    }
  }

  // 未認証のAPIリクエストはJSONで401を返す
  if (url.pathname.startsWith('/api/')) {
    return new Response(JSON.stringify({ error: 'パスコード認証が必要です' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json; charset=utf-8' }
    });
  }

  // 未認証のページアクセスはパスコード入力画面を表示
  return renderPasscodePage();
}
