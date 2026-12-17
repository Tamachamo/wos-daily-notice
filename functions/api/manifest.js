function jsonManifest(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/manifest+json; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

function buildIcons() {
  return [
    { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }
  ];
}

function makeShortName(allianceName) {
  const base = String(allianceName || '').trim();
  if (!base) return 'ホワサバ通知';
  const withSuffix = `${base}通知`;
  return withSuffix.length <= 12 ? withSuffix : base.slice(0, 12);
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const shareToken = (url.searchParams.get('share') || '').trim();

  // 通常（メイン画面）アクセス時
  if (!shareToken) {
    return jsonManifest({
      id: '/',
      name: 'ホワサバ 同盟通知メーカー',
      short_name: 'ホワサバ通知',
      description: 'ホワイトアウト・サバイバルの同盟通知作成ツール',
      start_url: '/',
      scope: '/',
      display: 'standalone',
      background_color: '#0f172a',
      theme_color: '#0f172a',
      icons: buildIcons()
    });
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
      // DB取得に失敗しても専用start_urlのmanifestは返す
    }
  }

  const sharePath = `/?share=${encodeURIComponent(shareToken)}`;
  const appName = allianceName
    ? `${allianceName}｜ホワサバ通知`
    : 'ホワサバ通知（共有）';
  const shortName = makeShortName(allianceName);

  return jsonManifest({
    id: sharePath,
    name: appName,
    short_name: shortName,
    description: allianceName
      ? `${allianceName}専用の同盟通知作成アプリ`
      : '同盟専用の通知作成アプリ',
    start_url: sharePath,
    scope: '/',
    display: 'standalone',
    background_color: '#0f172a',
    theme_color: '#0f172a',
    icons: buildIcons()
  });
}
