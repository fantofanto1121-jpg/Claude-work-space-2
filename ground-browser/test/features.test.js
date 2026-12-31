const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { spawn, execFileSync } = require('node:child_process');
const danger = require('../app/danger'), sync = require('../app/sync'), U = require('../app/update-core'), { merge } = require('../ui/js/sync-merge');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'ground-'));

test('危険サイト: 一覧との照合', () => {
  const l = danger.hashes('# 注釈\nbad.example.com\nwww.evil.test\nsites.google.com\n'), k = u => danger.check(u, l)?.kind;
  assert.equal(k('https://bad.example.com/login'), 'list'); assert.equal(k('https://x.bad.example.com/'), 'list'); assert.equal(k('http://evil.test/'), 'list');
  for (const u of ['https://example.com/', 'https://good.example.com/', 'https://sites.google.com/', 'about:blank']) assert.equal(k(u), undefined, u);
});
test('危険サイト: 似たアドレス', () => {
  const of = h => danger.lookalike(new URL('https://' + h).hostname);
  for (const [h, b] of [['amazom.co.jp', 'amazon.com'], ['rаkuten.co.jp', 'rakuten.co.jp'], ['amazon.co.jp.pay-check.top', 'amazon.co.jp'], ['paypa1.com', 'paypal.com'], ['rakuten-login.com', 'rakuten.co.jp']]) assert.equal(of(h), b, h);
  for (const h of ['www.amazon.co.jp', 'amazon.de', 'item.rakuten.co.jp', 'yahoo.co.jp', 'news.yahoo.co.jp', 'google.co.jp', 'github.io', 'nhk.or.jp', 'example.com', 'apples.com', 'line.me', 'docomo.ne.jp', 'mercari.jp', '192.168.0.1']) assert.equal(of(h), null, h);
});
test('同期: 新しい操作が勝ち、削除も伝わる', () => {
  const r = merge({ marks: [{ url: 'https://a.test', title: 'A', t: 10 }, { url: 'https://b.test', title: 'B', t: 10 }], dead: {}, prefs: { t: 5, look: 'x' } }, [{ marks: [{ url: 'https://c.test', title: 'C', t: 30 }, { url: 'javascript:alert(1)', t: 99 }], dead: { 'https://a.test': 20 }, prefs: { t: 9, look: 'y' } }], 100);
  assert.deepEqual(r.marks.map(m => m.title), ['C', 'B']); assert.equal(r.dead['https://a.test'], 20); assert.equal(r.prefs.look, 'y');
});
test('同期: フォルダーも運び、無い端末には足さない', () => {
  const r = merge({ marks: [{ url: 'https://a.test', title: 'A', t: 10, f: '旅' }], dead: {} }, [{ marks: [{ url: 'https://a.test', title: 'A', t: 20, f: '仕事' }, { url: 'https://b.test', title: 'B', t: 5, f: 7 }] }], 100);
  assert.deepEqual(r.marks, [{ url: 'https://a.test', title: 'A', t: 20, f: '仕事' }, { url: 'https://b.test', title: 'B', t: 5 }]);
});
test('近道キー: 重なりがなく、すべて操作につながる', () => {
  const l = require('../ui/js/keys').flatMap(x => x[1]), src = fs.readFileSync(path.join(__dirname, '../ui/js/app.js'), 'utf8'); assert.equal(new Set(l.map(x => x[1])).size, l.length);
  for (const [n, , c] of l) assert(src.includes(`case '${c}'`), n);
});
async function pair(mode, target, get) {
  const make = () => { let c = null; return sync.create({ load: () => c, save: x => { c = x; }, get, isLocal: h => h === '127.0.0.1' }); }, a = make(), b = make(), z = make();
  const code = await a.start({ mode, target, name: 'A' }); await a.run({ marks: [{ url: 'https://himitsu.test' }] });
  await assert.rejects(z.start({ mode, target, name: 'Z', code: sync.newCode() }), /見つかりません/);
  await b.start({ mode, target, name: 'B', code: code.toLowerCase() }); const r = await b.run({ marks: [] }); assert.equal(r.others[0].name, 'A'); assert.equal(r.others[0].marks[0].url, 'https://himitsu.test');
  assert.equal((await a.run()).others[0].name, 'B'); return [a, b];
}
test('同期: 共有フォルダー、暗号化、改ざん検出', async () => {
  const d = tmp(), [a, b] = await pair('folder', d), fsn = fs.readdirSync(d); assert.equal(fsn.length, 2);
  for (const f of fsn) { const p = path.join(d, f), x = fs.readFileSync(p); assert(!x.includes('himitsu')); x[40] ^= 1; fs.writeFileSync(p, x); }
  assert.equal((await b.run()).broken, 1); await a.stop(); assert.equal(fs.readdirSync(d).length, 1);
});
test('同期: サーバー', async () => {
  const p = spawn(process.execPath, [path.join(__dirname, '../tools/sync-server.js')], { env: { ...process.env, PORT: 8799, DATA: tmp() } });
  try {
    await new Promise(r => p.stdout.once('data', r)); const seen = [], get = async (u, _l, o) => { seen.push([u, o]); const r = await fetch(u, o); if (!r.ok) throw new Error('http ' + r.status); return r; };
    await pair('server', 'http://127.0.0.1:8799', get); await assert.rejects(pair('server', 'http://example.com', get), /https/);
    const u = seen.find(x => x[1].method === 'PUT')[0]; assert.equal((await fetch(u)).status, 401); assert.equal((await fetch(u, { headers: { authorization: 'Bearer ' + '0'.repeat(64) } })).status, 403);
  } finally { p.kill(); }
});
test('更新: 署名、改ざん、版の比較、配布の道具', () => {
  const root = tmp(), key = path.join(tmp(), 'k.pem'), src = path.join(__dirname, '..'); for (const d of ['app', 'ui', 'package.json']) fs.cpSync(path.join(src, d), path.join(root, d), { recursive: true });
  const conf = JSON.parse(fs.readFileSync(path.join(root, 'app/update.json'))); conf.publicKey = null; fs.writeFileSync(path.join(root, 'app/update.json'), JSON.stringify(conf));
  execFileSync(process.execPath, [path.join(src, 'tools/release.js'), '9.0.0', '試験'], { env: { ...process.env, GROUND_ROOT: root, GROUND_KEY: key } });
  const pub = JSON.parse(fs.readFileSync(path.join(root, 'app/update.json'))).publicKey, box = JSON.parse(fs.readFileSync(path.join(root, 'release/latest.json'))), m = U.readManifest(box, pub), b = fs.readFileSync(path.join(root, 'release', m.file));
  assert.equal(m.version, '9.0.0'); assert(U.checkBundle(m, b)['app/main.js']);
  assert.throws(() => U.readManifest({ ...box, manifest: box.manifest.replace('9.0.0', '9.0.1') }, pub), /署名/); b[100] ^= 1; assert.throws(() => U.checkBundle(m, b), /合いません/);
  assert.throws(() => U.extract({ 'app/../../x': '' }, tmp()), /想定外/); assert(U.newer('0.10.0', '0.9.9')); assert(!U.newer('1.0.0', '1.0.0'));
  assert.throws(() => execFileSync(process.execPath, [path.join(src, 'tools/release.js'), '8.0.0'], { env: { ...process.env, GROUND_ROOT: root, GROUND_KEY: key }, stdio: 'pipe' }));
});
