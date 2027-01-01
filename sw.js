// 電波がなくても開けるようにする。手元の写しをすぐ出し、裏で新しい版を取りに行く（次に開いたとき入れ替わる）
const BOX = 'ground-phone', ALL = ['phone.html', 'phone.css', 'style.css', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'js/icons.js', 'js/scenes.js', 'js/art.js', 'js/season.js', 'js/calc.js', 'js/calm.js', 'js/daily.js', 'js/cards.js', 'js/shelf.js', 'js/koyomi.js', 'js/cal.js', 'js/play.js', 'vendor/qrcode.js', 'js/sound.js', 'js/phone.js', 'fonts/NotoSansJP-subset.woff2', 'fonts/NotoSansJP-more.woff2', 'fonts/Syne-Ground.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(BOX).then(c => c.addAll(ALL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), base = new URL('./', self.location).href; if (e.request.method !== 'GET' || !u.href.startsWith(base) || !ALL.includes(u.href.split(/[?#]/)[0].slice(base.length))) return;
  const key = u.href.split(/[?#]/)[0]; e.respondWith(caches.open(BOX).then(async c => {
    const old = await c.match(key), net = fetch(key, { cache: 'no-cache' }).then(r => { if (r.ok) return c.put(key, r.clone()).then(() => r); return r; });
    if (old) { e.waitUntil(net.catch(() => {})); return old; } return net;
  }));
});
