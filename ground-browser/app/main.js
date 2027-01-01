const { app, BrowserWindow, Menu, ipcMain, protocol, session, net, safeStorage, webContents, powerMonitor, Notification, dialog, shell, clipboard, screen } = require('electron');
const KEYS = require('../ui/js/keys');
const path = require('node:path'), fs = require('node:fs'), { pathToFileURL } = require('node:url'), { randomUUID } = require('node:crypto');
const { getDomain } = require('tldts'), { argon2id } = require('hash-wasm');
const { Request } = require('@ghostery/adblocker'), os = require('node:os');
const watch = require('./watch'), pageMarks = require('../ui/js/page-marks');
const { Privacy, kindsOf, hostOf, MASK } = require('./privacy'), readPage = require('../ui/js/read-page'), trackers = require('./trackers'), { Vault, originOf } = require('../ui/js/vault-core');
const lists = require('./lists'), exts = require('./extensions'), sync = require('./sync'), updater = require('./updater'), ownNet = require('./net');

const UI = path.join(__dirname, '../ui'), HOME = 'ground://ui/index.html';
app.setName('Ground');
// 窓とタスクバーの絵柄。Windows は寸法ごとに描き分けた ico を使う
const ICON = path.join(__dirname, process.platform === 'win32' ? 'icon.ico' : 'icon.png');
if (process.platform === 'win32') app.setAppUserModelId('Ground.Browser'); // Electron と別のアプリとしてタスクバーに並べる
if (process.env.GROUND_DATA) app.setPath('userData', process.env.GROUND_DATA);
protocol.registerSchemesAsPrivileged([{ scheme: 'ground', privileges: { standard: true, secure: true, supportFetchAPI: true } },
  { scheme: 'ground-stub', privileges: { standard: true, secure: true, bypassCSP: true, corsEnabled: true, supportFetchAPI: true } }]);

// 綴り確認の辞書を Google の配信元から取りに行く既定の動きを、セッションが作られた時点で止める
app.on('session-created', s => { s.setSpellCheckerDictionaryDownloadURL('ground://none/'); s.setSpellCheckerEnabled(false); });
app.commandLine.appendSwitch('disable-component-update');

let win, cfg = { block: true, relaxed: [], httpOk: [], doh: 'os', autolock: 5, danger: true, dangerOk: [], update: 'install', syncPw: true };
const send = (type, data) => { if (win && !win.isDestroyed()) win.webContents.send('ground', type, data); };
const siteOf = u => { try { const x = new URL(u); return getDomain(x.hostname, { allowPrivateDomains: true }) || x.hostname; } catch { return ''; } };
const isLocal = h => h === 'localhost' || h.endsWith('.localhost') || h === '[::1]' || /^(127|10|192\.168|169\.254|172\.(1[6-9]|2\d|3[01]))\./.test(h);

/* ---------- 広告の枠と仕掛けへの対処 ---------- */
// 集中する時間のあいだ、自分で決めたサイトを開かない
const distracts = url => { const f = cfg.focus; if (!f || !(f.until > Date.now()) || !Array.isArray(f.sites)) return false; const h = new URL(url).hostname; return f.sites.some(s => typeof s === 'string' && s && (h === s || h.endsWith('.' + s))); };
const unsafe = url => { if (distracts(url)) return { kind: 'focus' }; if (!cfg.danger) return null; const b = lists.check(url); return b && !cfg.dangerOk.includes(new URL(url).hostname) ? b : null; };
const guarded = url => cfg.block && /^https?:/.test(url) && !cfg.relaxed.includes(new URL(url).hostname);
const ask = (d, page) => Request.fromRawDetails({ requestId: String(d.id), tabId: d.webContentsId, url: d.url, type: d.resourceType, sourceUrl: page });
// 止めた広告スクリプトの代わりに返す無害な中身。無いとページが止まるサイトがある。
// data: への差し替えは Chromium が拒むため内部アドレスを使う。推測できない名前にして、ページから探れないようにする。
const stubKey = randomUUID(), stubs = new Map();
const stub = x => { stubs.set(x.filename, x.dataUrl); return `ground-stub://${stubKey}/${encodeURIComponent(x.filename)}`; };
const serveStub = async q => { const u = new URL(q.url), d = u.host === stubKey && stubs.get(decodeURIComponent(u.pathname.slice(1))); if (!d) return new Response('', { status: 404 }); const f = await fetch(d); return new Response(await f.arrayBuffer(), { headers: { 'content-type': f.headers.get('content-type') || 'text/plain', 'access-control-allow-origin': '*' } }); };
const cosmetic = (url, x) => { const u = new URL(url); return lists.engine.getCosmeticsFilters({ url, hostname: u.hostname, domain: getDomain(u.hostname) || '', ...x }); };
const pageOf = e => { const w = e.sender, f = e.senderFrame; return (w.getType() === 'webview' || popupWc.has(w.id)) && f && f === w.mainFrame && lists.engine && guarded(f.url) ? f.url : null; };
ipcMain.on('ground-page', e => {
  let out = null; const url = pageOf(e); // returnValue は代入した時点で返るので、最後に一度だけ入れる
  if (url) try { const r = cosmetic(url, { getBaseRules: true, getInjectionRules: true, getExtendedRules: false, getRulesFromHostname: true, getRulesFromDOM: false }); if (r.active !== false) { if (r.styles) e.sender.insertCSS(r.styles, { cssOrigin: 'user' }).catch(() => {}); out = { scripts: r.scripts }; } } catch (x) { console.error(x); }
  const f = e.senderFrame, w = e.sender; if (f && f === w.mainFrame && /^https?:/.test(f.url) && privacy.decide(w.session === session.fromPartition('private') ? 'private' : '', hostOf(f.url), 'device') === 'deny') (out ||= { scripts: [] }).mask = MASK;
  e.returnValue = out;
});
ipcMain.on('ground-page-dom', (e, x) => {
  const url = pageOf(e), ok = a => Array.isArray(a) ? a.filter(s => typeof s === 'string').slice(0, 20000) : []; if (!url) return;
  const r = cosmetic(url, { classes: ok(x?.classes), ids: ok(x?.ids), hrefs: ok(x?.hrefs), getBaseRules: false, getInjectionRules: false, getExtendedRules: false, getRulesFromHostname: false, getRulesFromDOM: true });
  if (r.styles) e.sender.insertCSS(r.styles, { cssOrigin: 'user' }).catch(() => {});
});

/* ---------- 閲覧用セッション（スペースごとに分離） ---------- */
// 途中で例外が出ても必ず返事をする。返事をしないと、その通信は止まったままになる
const sure = (fallback, f) => (d, done) => { try { f(d, done); } catch (e) { console.error('request', e.message); done(fallback); } };
const cleaned = new Set(); let dohNow = null;
const ready = new Set(), top = new Map(), asks = new Map(), privacy = new Privacy();
function setupSession(part) {
  if (ready.has(part)) return; ready.add(part);
  const s = session.fromPartition(part);
  s.setUserAgent(s.getUserAgent().replace(/ (Electron|Ground|ground-browser)\/\S+/g, ''));
  s.protocol.handle('ground-stub', serveStub);
  s.registerPreloadScript({ type: 'frame', filePath: path.join(__dirname, 'page-preload.js') });
  exts.attach(part, s).catch(e => console.error(e));
  s.webRequest.onBeforeRequest(sure({}, (d, done) => {
    let u; try { u = new URL(d.url); } catch { return done({}); }
    if (d.resourceType === 'mainFrame') {
      if (u.protocol === 'http:' && !isLocal(u.hostname) && !cfg.httpOk.includes(u.hostname)) { u.protocol = 'https:'; send('upgraded', { wc: d.webContentsId, host: u.hostname }); return done({ redirectURL: u.href }); }
      const bad = unsafe(d.url); if (bad && popupWc.has(d.webContentsId)) { const c = webContents.fromId(d.webContentsId), w = c && BrowserWindow.fromWebContents(c); setImmediate(() => w?.close()); send('stopped', { host: u.hostname, kind: bad.kind }); return done({ cancel: true }); }
      if (bad) { send('danger', { wc: d.webContentsId, url: d.url, host: u.hostname, ...bad }); return done({ cancel: true }); }
      // 外した引数をサイトが付け直してきたら、二度目は外さない。外し続けると行き来が終わらない
      const c = cfg.block && d.method === 'GET' && !cleaned.has(d.id) ? trackers.clean(d.url) : null; if (c) { cleaned.add(d.id); if (cleaned.size > 200) cleaned.delete(cleaned.values().next().value); return done({ redirectURL: c }); }
      if (d.method !== 'GET') send('posted', { wc: d.webContentsId, url: d.url });
      top.set(d.webContentsId, d.url); return done({});
    }
    if (!/^(https?|wss?):$/.test(u.protocol)) return done({});
    if (d.resourceType === 'subFrame' && unsafe(d.url)?.kind === 'list') return done({ cancel: true });
    if (!cfg.block) return done({});
    const page = top.get(d.webContentsId) || d.referrer, host = page ? new URL(page).hostname : '';
    if (!/^https?:/.test(page) || cfg.relaxed.includes(host)) return done({});
    const cat = siteOf(page) === siteOf(d.url) ? null : trackers.match(u), hit = lists.engine?.match(ask(d, page));
    if (hit?.exception || !(cat || hit?.match || hit?.redirect)) return done(hit?.rewrite?.url && d.method === 'GET' ? { redirectURL: hit.rewrite.url } : {});
    send('blocked', { wc: d.webContentsId, host: u.hostname, cat: cat || '広告・追跡', site: host });
    done(hit?.redirect ? { redirectURL: stub(hit.redirect) } : { cancel: true });
  }));
  // 第三者Cookieは送らず、受け取らない
  const third = d => { if (d.resourceType === 'mainFrame') return false; const page = top.get(d.webContentsId); if (!page || siteOf(page) === siteOf(d.url)) return false; const own = privacy.own(hostOf(page), 'cookie3'); return own ? own === 'deny' : cfg.block && !cfg.relaxed.includes(new URL(page).hostname) && privacy.decide(part, hostOf(page), 'cookie3') === 'deny'; };
  const hides = (url, kind) => /^https?:/.test(url || '') && privacy.decide(part, hostOf(url), kind) === 'deny';
  s.webRequest.onBeforeSendHeaders(sure({ cancel: true }, (d, done) => { const h = d.requestHeaders; h.DNT = '1'; h['Sec-GPC'] = '1'; if (third(d)) for (const k in h) if (/^cookie$/i.test(k)) delete h[k];
    for (const k in h) if (/^referer$/i.test(k) && siteOf(h[k]) !== siteOf(d.url) && hides(h[k], 'referrer')) delete h[k]; // 来た元のアドレス
    const page = d.resourceType === 'mainFrame' ? d.url : top.get(d.webContentsId); if (hides(page, 'device')) for (const k in h) if (/^accept-language$/i.test(k)) h[k] = h[k].split(/[,;]/)[0];
    done({ requestHeaders: h }); }));
  s.webRequest.onHeadersReceived(sure({ cancel: true }, (d, done) => { const h = d.responseHeaders; if (third(d)) for (const k in h) if (/^set-cookie$/i.test(k)) delete h[k];
    if (d.resourceType === 'mainFrame' && guarded(d.url)) { const csp = lists.engine?.getCSPDirectives(ask(d, d.url)); if (csp) h['Content-Security-Policy'] = [...(h['Content-Security-Policy'] || h['content-security-policy'] || []), csp]; }
    if (/^(main|sub)Frame$/.test(d.resourceType) && hides(d.url, 'referrer')) { for (const k in h) if (/^referrer-policy$/i.test(k)) delete h[k]; h['Referrer-Policy'] = ['same-origin']; } // ページの中から読める値も空にする
    done({ responseHeaders: h }); }));
  const SAFE = ['fullscreen', 'clipboard-sanitized-write', 'pointerLock'];
  s.setPermissionRequestHandler((wc, perm, done, det) => {
    if (SAFE.includes(perm)) return done(true); const kinds = kindsOf(perm, det.mediaTypes); if (!kinds) return done(false);
    const host = hostOf(det.requestingUrl); if (!/^https?:/.test(det.requestingUrl)) return done(false);
    const say = kinds.map(k => privacy.decide(part, host, k)), end = (ok, how) => { done(ok); send('asked', { host, kinds, ok, how, private: part === 'private' }); };
    if (say.includes('deny')) return end(false, 'auto'); if (say.every(x => x === 'allow')) return end(true, 'auto');
    const id = randomUUID(); asks.set(id, { host, kinds, part, end }); send('permission', { id, wc: wc.id, host, kinds, page: hostOf(wc.getURL()), private: part === 'private' });
  });
  s.setPermissionCheckHandler((_w, perm, origin, det) => { if (SAFE.includes(perm)) return true; const kinds = kindsOf(perm, det?.mediaType === 'audio' || det?.mediaType === 'video' ? [det.mediaType] : null), host = hostOf(origin); return !!kinds && kinds.every(k => privacy.decide(part, host, k) === 'allow'); });
  s.on('will-download', (_e, item) => {
    const id = randomUUID(); let last = 0, over = false; const up = state => tell(id, { item, name: path.basename(item.getSavePath() || item.getFilename()), path: item.getSavePath(), state, got: item.getReceivedBytes(), total: item.getTotalBytes(), paused: state === 'progressing' && item.isPaused(), more: state === 'interrupted' && !over && item.canResume(), up });
    item.on('updated', (_v, state) => { if (item.getSavePath() && (state === 'interrupted' || Date.now() - last > 400)) { last = Date.now(); up(state); } }); item.once('done', (_v, state) => { over = true; up(state); saves.get(id).item = null; });
  });
}

/* ---------- 金庫（鍵はこのプロセスから出さない） ---------- */
const file = n => path.join(app.getPath('userData'), n);
const readFile = n => { try { return fs.readFileSync(file(n)); } catch (e) { if (e.code === 'ENOENT') return null; throw e; } };
const writeFile = (n, d) => { fs.writeFileSync(file(n) + '.tmp', d, { mode: 0o600 }); fs.renameSync(file(n) + '.tmp', file(n)); };
const osKey = () => safeStorage.isEncryptionAvailable() && !(process.platform === 'linux' && safeStorage.getSelectedStorageBackend() === 'basic_text');
const vault = new Vault({
  argon2id,
  store: {
    load: async () => { const b = readFile('vault.json'); return b && JSON.parse(b); },
    save: async d => writeFile('vault.json', JSON.stringify(d)),
    loadKey: async () => { const b = readFile('device.key'); if (!b) return null; const os = b[0] === 1, d = b.subarray(1); return new Uint8Array(os ? Buffer.from(safeStorage.decryptString(d), 'base64') : d); },
    saveKey: async k => { const os = osKey(); writeFile('device.key', Buffer.concat([Buffer.from([os ? 1 : 0]), os ? safeStorage.encryptString(Buffer.from(k).toString('base64')) : Buffer.from(k)])); },
    // 金庫を切り替える途中で落ちても戻せるように控えを取り、終わったら消す
    backup: async () => { for (const n of ['vault.json', 'device.key']) if (fs.existsSync(file(n))) fs.copyFileSync(file(n), file(n + '.before')); },
    done: async () => { for (const n of ['vault.json', 'device.key']) fs.rmSync(file(n + '.before'), { force: true }); },
  },
});
const lockVault = () => { if (vault.key) { vault.lock(); send('locked'); } };

// 入力はページの最上位フレームだけ。見えない欄には入れない。
const fillCode = (origin, user, pass) => `(()=>{if(location.origin!==${JSON.stringify(origin)}||location.protocol!=='https:')return false;
const seen=e=>{const r=e.getBoundingClientRect();return !e.disabled&&!e.readOnly&&r.width>20&&r.height>8&&r.bottom>0&&r.right>0&&e.checkVisibility({opacityProperty:true,visibilityProperty:true})};
const p=[...document.querySelectorAll('input[type=password]')].find(seen);if(!p)return false;
const set=(e,v)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,v);for(const t of['input','change'])e.dispatchEvent(new Event(t,{bubbles:true}))};
const all=[...(p.form||document).querySelectorAll('input')].filter(e=>seen(e)&&/^(text|email|tel|)$/.test(e.type)&&e.compareDocumentPosition(p)&4);
if(all.length)set(all.at(-1),${JSON.stringify(user)});set(p,${JSON.stringify(pass)});return true})()`;

const sealed = { // 同期の設定。同期コードを含むのでOSの鍵保管で包む
  load() { const b = readFile('sync.bin'); if (!b) return null; return JSON.parse(b[0] === 1 ? safeStorage.decryptString(b.subarray(1)) : b.subarray(1).toString()); },
  save(c) { if (!c) return fs.rmSync(file('sync.bin'), { force: true }); const o = osKey(), j = JSON.stringify(c); writeFile('sync.bin', Buffer.concat([Buffer.from([o ? 1 : 0]), o ? safeStorage.encryptString(j) : Buffer.from(j)])); },
};
const sy = sync.create({ load: sealed.load, save: sealed.save, get: ownNet.get, isLocal });
let foreign = null; // ほかの端末にある、手元とは別の金庫
async function syncRun(body) {
  if (body && cfg.syncPw) body = { ...body, vault: await vault.share() };
  const r = await sy.run(body); if (!r) return r; foreign = null;
  // 金庫の包みは画面に渡さず、ここで処理する
  for (const o of r.others.sort((a, b) => b.at - a.at)) { const v = o.vault; delete o.vault; if (!cfg.syncPw || !v || !Vault.valid(v)) continue; const mine = await vault.share(); if (mine?.vid === v.vid) r.vaultChanged = await vault.absorb(v) || r.vaultChanged; else foreign ||= { name: String(o.name).slice(0, 30), vault: v }; }
  r.foreign = !!foreign; return r;
}
const listState = () => ({ ads: lists.state.ads, danger: lists.state.danger });
let started = false;
function startUpdates() { // 画面から設定を受け取ってから始める
  if (started) return; started = true; global.groundBoot.ok();
  const go = async () => { if (cfg.update !== 'off') { await updater.check(cfg.update); send('update', updater.state); } };
  setTimeout(() => { lists.refresh(); go(); }, 3000); setInterval(() => lists.refresh(), 36e5); setInterval(go, 6 * 36e5);
}

const DOH = { cloudflare: 'https://cloudflare-dns.com/dns-query', quad9: 'https://dns.quad9.net/dns-query', iij: 'https://public.dns.iij.jp/dns-query' };
const api = {
  // 開けるのは、断られたときに控えたページだけ
  'refused.open': async id => { const r = refused.get(id); if (!r) return false; await shell.openExternal(r.url); if (popupWc.has(r.wc)) BrowserWindow.fromWebContents(webContents.fromId(r.wc))?.close(); return true; },
  config(c) {
    cfg = { ...cfg, ...c };
    if (dohNow !== cfg.doh) { dohNow = cfg.doh; app.configureHostResolver(DOH[cfg.doh] ? { secureDnsMode: 'secure', secureDnsServers: [DOH[cfg.doh]] } : { secureDnsMode: 'off' }); } // 変わったときだけ。設定のたびに名前解決をやり直させない
    if (c.privacy) { privacy.set(c.privacy); for (const w of webContents.getAllWebContents()) if (w.getType() === 'webview' || popupWc.has(w.id)) placeAt(w); }
    startUpdates(); return { trackers: trackers.size, osKey: osKey(), lists: listState(), update: updater.state, device: os.hostname().replace(/\.local$/, '') };
  },
  // how: once はGroundを閉じるまで。いつも許す、断るの記憶は画面側の設定が持つ
  answer(id, ok, how) { const a = asks.get(id); if (!a) return; asks.delete(id); if (ok === true) privacy.allowOnce(a.part, a.host, a.kinds); a.end(ok === true, how === 'once' ? 'once' : 'always'); },
  'perm.forget': (host, kind) => privacy.forget(String(host), kind && String(kind)),
  // タブを閉じたら忘れるサイトのデータを消す。ほかのタブで開いている間は残す
  async 'site.sweep'(part, url, open) {
    if (!/^persist:space-[\w-]+$/.test(part) || !/^https?:/.test(url) || privacy.decide(part, hostOf(url), 'keep') !== 'deny') return false;
    const site = siteOf(url); if ((Array.isArray(open) ? open : []).some(u => siteOf(u) === site)) return false; await forgetSite(session.fromPartition(part), new URL(url)); return true;
  },
  overlay(color, symbolColor) { if (process.platform !== 'darwin') try { win.setTitleBarOverlay({ color, symbolColor, height: 40 }); } catch {} },
  'lists.refresh': async () => { await lists.refresh(true); return listState(); },
  'update.check': () => updater.check(cfg.update === 'install' ? 'install' : 'look'),
  'update.install': () => updater.check('install'),
  'update.restart': () => { app.relaunch(); app.quit(); },
  'sync.status': () => sy.status(), 'sync.start': o => sy.start(o), 'sync.run': syncRun, 'sync.stop': () => { foreign = null; return sy.stop(); }, 'sync.code': () => sy.code(),
  'sync.folder': async () => (await dialog.showOpenDialog(win, { title: '同期に使うフォルダーを選ぶ', properties: ['openDirectory', 'createDirectory'] })).filePaths[0],
  ...Object.fromEntries(Object.entries(exts.api).map(([k, f]) => [k, (...a) => f(win, ...(k === 'ext.pick' ? [] : a))])),
  async clear(part) { if (!/^(persist:space-|private)/.test(part)) return; const s = session.fromPartition(part); await s.clearStorageData(); await s.clearCache(); },
  'vault.status': async () => ({ ...await vault.status(), foreign: foreign && { name: foreign.name, count: foreign.vault.items.length } }),
  'vault.join': async pw => { if (!foreign) throw new Error('missing'); const n = await vault.join(foreign.vault, pw); foreign = null; return n; },
  'vault.setup': pw => vault.setup(pw),
  'vault.unlock': pw => vault.unlock(pw),
  'vault.recover': (c, pw) => vault.recover(c, pw),
  'vault.lock': () => lockVault(),
  'vault.audit': () => vault.audit(),
  'vault.add': l => vault.add(l),
  'vault.remove': id => vault.remove(id),
  'vault.list': () => vault.list(),
  'vault.reveal': id => vault.reveal(id),
  'vault.candidates': wc => { const w = guest(wc); return w ? vault.candidates(w.getURL()) : []; },
  async 'vault.fill'(wc, id) {
    const w = guest(wc), it = w && (await vault.candidates(w.getURL())).find(i => i.id === id); if (!it) return false;
    const code = fillCode(originOf(it.url), it.user, await vault.reveal(id));
    return w.mainFrame ? w.executeJavaScriptInIsolatedWorld(991, [{ code }]) : false;
  },
};
/* ---------- 教える情報 ---------- */
async function forgetSite(s, u) {
  const site = getDomain(u.hostname) || u.hostname, own = (await s.cookies.get({})).filter(c => { const d = c.domain.replace(/^\./, ''); return d === site || d.endsWith('.' + site); });
  for (const c of own) await s.cookies.remove(`http${c.secure ? 's' : ''}://${c.domain.replace(/^\./, '')}${c.path}`, c.name);
  await s.clearStorageData({ origin: u.origin }); await s.cookies.flushStore(); return own.length;
}
// 自分で決めた場所を、端末の位置の代わりに渡す。許可したサイトにだけ届く
const placed = new Set();
function placeAt(w) {
  if (w.isDestroyed()) return; const p = privacy.place, d = w.debugger;
  try {
    if (p) { if (!d.isAttached()) d.attach('1.3'); if (!placed.has(w.id)) { placed.add(w.id); w.once('destroyed', () => placed.delete(w.id)); d.once('detach', () => { placed.delete(w.id); }); } d.sendCommand('Emulation.setGeolocationOverride', { latitude: p.lat, longitude: p.lon, accuracy: 100 }).catch(e => console.error('place', e.message)); }
    else if (placed.delete(w.id) && d.isAttached()) d.sendCommand('Emulation.clearGeolocationOverride').catch(() => {}).finally(() => { try { d.detach(); } catch {} });
  } catch (e) { console.error('place', e.message); }
}

/* ---------- ページの道具 ---------- */
// 保存したものと、この起動中のダウンロード。場所は画面に渡さず、ここで持つ
const saves = new Map(), RUNS = /\.(exe|msi|msix|appx|bat|cmd|com|scr|pif|ps1|vbs|vbe|js|jse|wsf|hta|lnk|url|reg|jar|cpl|app|command|pkg|dmg|sh|run|desktop|appimage|deb|rpm)$/i;
const tell = (id, x) => { const s = { ...saves.get(id), ...x }; saves.set(id, s); send('download', { id, name: s.name, state: s.state, got: s.got, total: s.total, paused: !!s.paused, more: !!s.more, runs: RUNS.test(s.name) }); };
async function saveAs(w, ext, data) {
  const d = new Date(), z = n => String(n).padStart(2, '0'), stamp = `${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}`;
  const base = (w.getTitle() || 'Ground').replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60).replace(/[. ]+$/, '') || 'Ground', dir = app.getPath('downloads');
  let name = `${base} ${stamp}.${ext}`, n = 1; while (fs.existsSync(path.join(dir, name))) name = `${base} ${stamp}-${n++}.${ext}`;
  await fs.promises.mkdir(dir, { recursive: true }); await fs.promises.writeFile(path.join(dir, name), data, { flag: 'wx' }); tell(randomUUID(), { name, path: path.join(dir, name), state: 'completed', got: data.length, total: data.length }); return name;
}
// 隠す部品を選んでもらう。押したことはページに伝えない
function pickPart() {
  globalThis.__groundPick?.(null);
  return new Promise(done => {
    const root = document.createElement('div'), sh = root.attachShadow({ mode: 'closed' }); root.style.cssText = 'all:initial;position:fixed;inset:0;z-index:2147483647;pointer-events:none';
    sh.innerHTML = '<style>i{position:fixed;border:2px solid #A9502F;background:#A9502F2e;border-radius:4px;box-sizing:border-box}p{position:fixed;left:50%;top:14px;transform:translateX(-50%);margin:0;padding:11px 20px;border-radius:12px;background:#2B1C16;color:#FFF8EC;font:600 14px/1.5 system-ui,sans-serif;box-shadow:0 8px 26px #0005;white-space:nowrap}</style><i hidden></i><p>隠したい部品を押してください　　上矢印: 広げる　　Esc: やめる</p>';
    const box = sh.querySelector('i'), O = { capture: true, passive: false }; let cur = null;
    const show = e => { if (!e || e === document.body || e === document.documentElement || e === root) return; cur = e; const r = e.getBoundingClientRect(); box.hidden = false; box.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`; };
    const path = e => { const p = []; for (; e && e !== document.body && e !== document.documentElement; e = e.parentElement) { if (/^[A-Za-z][\w-]*$/.test(e.id) && !/\d{4,}/.test(e.id) && document.querySelectorAll('#' + CSS.escape(e.id)).length === 1) { p.unshift('#' + CSS.escape(e.id)); return p.join('>'); } const s = [...(e.parentNode?.children || [])].filter(x => x.localName === e.localName); p.unshift(CSS.escape(e.localName) + (s.length > 1 ? `:nth-of-type(${s.indexOf(e) + 1})` : '')); } return 'body>' + p.join('>'); };
    const eat = e => { e.preventDefault(); e.stopImmediatePropagation(); }, move = e => show(e.target), key = e => { eat(e); if (e.key === 'Escape') end(null); if (e.key === 'ArrowUp') show(cur?.parentElement); if (e.key === 'Enter' && cur) take(); };
    const take = () => end({ q: path(cur), t: (cur.innerText || cur.getAttribute('aria-label') || cur.localName).replace(/\s+/g, ' ').trim().slice(0, 60) || cur.localName });
    const click = e => { eat(e); if (e.button === 0) { if (!cur) show(e.target); if (cur) take(); } }, EAT = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'dblclick', 'auxclick', 'touchstart', 'touchend'];
    const end = r => { clearTimeout(t); globalThis.__groundPick = null; root.remove(); removeEventListener('mousemove', move, O); removeEventListener('keydown', key, O); removeEventListener('click', click, O); EAT.forEach(k => removeEventListener(k, eat, O)); done(r); }, t = setTimeout(() => end(null), 60000);
    globalThis.__groundPick = end; addEventListener('mousemove', move, O); addEventListener('keydown', key, O); addEventListener('click', click, O); EAT.forEach(k => addEventListener(k, eat, O)); document.documentElement.append(root);
  });
}
const inPage = (w, code, gesture) => w.executeJavaScriptInIsolatedWorld(991, [{ code }], gesture);
const printOpts = o => ({ land: o?.land === true, bg: o?.bg !== false, head: o?.head === true, scale: [70, 85, 100, 120].includes(o?.scale) ? o.scale : 100 });
const need = wc => { const w = guest(wc); if (!w) throw new Error('nopage'); return w; };
Object.assign(api, {
  async 'page.read'(wc) {
    const r = await inPage(need(wc), `${readPage};readPage(document)`), s = (x, n) => String(x ?? '').slice(0, n);
    return { title: s(r?.title, 300), blocks: (Array.isArray(r?.blocks) ? r.blocks : []).slice(0, 1600).map(b => ({ k: ['h2', 'h3', 'p', 'li', 'q', 'pre'].includes(b?.k) ? b.k : 'p', s: s(b?.s, 20000) })) };
  },
  async 'page.shot'(wc) { const w = need(wc), i = await w.capturePage(); if (i.isEmpty()) throw new Error('empty'); return saveAs(w, 'png', i.toPNG()); },
  // 下まで一度送って絵を読み込ませてから、ページ全体を1枚に撮る
  async 'page.full'(wc) {
    const w = need(wc), d = w.debugger, had = d.isAttached();
    await inPage(w, `(async () => { const y = scrollY, x = scrollX, H = innerHeight, wait = () => new Promise(r => setTimeout(r, 70)); for (let i = 0; i * H < Math.min(document.documentElement.scrollHeight, 16000); i++) { scrollTo({ left: x, top: i * H, behavior: 'instant' }); await wait(); } scrollTo({ left: x, top: y, behavior: 'instant' }); await wait(); })()`);
    if (!had) d.attach('1.3');
    try {
      const m = await d.sendCommand('Page.getLayoutMetrics'), z = m.cssContentSize, height = Math.min(z.height, 16000);
      const r = await d.sendCommand('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: Math.min(z.width, 8000), height, scale: 1 } });
      return { name: await saveAs(w, 'png', Buffer.from(r.data, 'base64')), cut: z.height > height };
    } finally { if (!had) try { d.detach(); } catch {} }
  },
  async 'page.pdf'(wc, o) { const w = need(wc), p = printOpts(o); return saveAs(w, 'pdf', await w.printToPDF({ printBackground: p.bg, landscape: p.land, scale: p.scale / 100, displayHeaderFooter: p.head, pageSize: 'A4' })); },
  // OSの印刷の画面を開く。やめたときは何も言わない
  async 'page.print'(wc, o) {
    const w = need(wc), p = printOpts(o); if (!(await w.getPrintersAsync()).length) return 'none';
    return new Promise(ok => w.print({ silent: false, printBackground: p.bg, landscape: p.land, scaleFactor: p.scale, ...(p.head ? { header: w.getTitle().slice(0, 200), footer: w.getURL().slice(0, 300) } : {}) }, (done, why) => ok(done ? 'ok' : /cancel/i.test(why) ? 'cancel' : 'fail')));
  },
  'win.full'() { const on = !win.isFullScreen(); win.setFullScreen(on); return on; },
  'desk.link'() {
    const root = app.getAppPath(), bat = path.join(root, 'Ground-Windows.bat'), to = path.join(app.getPath('desktop'), 'Ground.lnk'); if (process.platform !== 'win32' || !fs.existsSync(bat)) return false;
    return shell.writeShortcutLink(to, fs.existsSync(to) ? 'replace' : 'create', { target: bat, cwd: root, icon: path.join(root, 'app', 'icon.ico'), iconIndex: 0, description: 'Ground' });
  },
  'page.pip': wc => inPage(need(wc), `(async () => { if (document.pictureInPictureElement) { await document.exitPictureInPicture(); return 'off'; } const v = [...document.querySelectorAll('video')].filter(v => v.videoWidth).sort((a, b) => b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight)[0]; if (!v) return 'none'; v.disablePictureInPicture = false; await v.requestPictureInPicture(); return 'on'; })()`, true),
  // 線を引く。選んだ文字と前後40字だけを受け取り、次に開いたとき同じ場所を探して塗る
  async 'page.mark'(wc) { const r = await inPage(need(wc), `${pageMarks};pageMarks('pick',document)`), s = (x, n) => String(x ?? '').slice(0, n); return !r ? null : r.long ? { long: true } : { s: s(r.s, 3000), pre: s(r.pre, 40), post: s(r.post, 40) }; },
  async 'page.marks'(wc, list, go) { const r = await inPage(need(wc), `${pageMarks};pageMarks('paint',document,${JSON.stringify({ list: (Array.isArray(list) ? list : []).slice(0, 500), go })})`); return Array.isArray(r) ? r.length : 0; },
  async 'page.hide'(wc) { const w = need(wc); w.focus(); const r = await inPage(w, `(${pickPart})()`); return r && typeof r.q === 'string' && r.q.length < 2000 && /^[\w#>:().\-\\ ]+$/.test(r.q) ? { q: r.q, t: String(r.t || '').slice(0, 60) } : null; },
  // 見ている時間を数えてよいか。窓が後ろにあるか、5分以上触っていなければ数えない
  here: () => !!win && !win.isDestroyed() && win.isFocused() && !win.isMinimized() && powerMonitor.getSystemIdleTime() < 300,
  async 'watch.get'(part, url, prev) {
    if (!/^persist:space-[\w-]+$/.test(part) || !/^https?:/.test(url) || unsafe(url)) throw new Error('nopage'); send('own', { url, why: 'ページの見張り' });
    const r = await session.fromPartition(part).fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(30000) }); if (!r.ok) throw new Error('http ' + r.status); if (!/html|text/.test(r.headers.get('content-type') || '')) throw new Error('type'); return watch.compare((await r.text()).slice(0, 3e6), prev);
  },
  'watch.tell'(id, title) { if (!Notification.isSupported()) return; const n = new Notification({ title: 'ページが変わりました', body: String(title).slice(0, 100), icon: ICON, silent: true }); n.on('click', () => { win?.show(); send('cmd', 'watchopen:' + String(id)); }); n.show(); },
  'page.speed': (wc, r) => inPage(need(wc), `(() => { const v = [...document.querySelectorAll('video,audio')]; for (const x of v) { x.defaultPlaybackRate = x.playbackRate = ${[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].includes(r) ? r : 1}; x.preservesPitch = true; } return v.length; })()`),
  // 手書きの絵を保存する。PNGだけを受け取る
  async 'sketch.save'(b64) {
    const b = typeof b64 === 'string' && b64.length < 4e7 ? Buffer.from(b64, 'base64') : Buffer.alloc(0); if (b.length < 100 || b.readUInt32BE(0) !== 0x89504e47) throw new Error('bad image');
    const r = await dialog.showSaveDialog(win, { title: '手書きの保存先', defaultPath: path.join(app.getPath('pictures'), `Ground-${new Date().toISOString().slice(0, 10)}.png`), filters: [{ name: '画像', extensions: ['png'] }] });
    if (r.canceled || !r.filePath) return false; await fs.promises.writeFile(r.filePath, b); return true;
  },
  async 'backup.save'(text) {
    const r = await dialog.showSaveDialog(win, { title: '控えの保存先', defaultPath: path.join(app.getPath('documents'), `Ground-${new Date().toISOString().slice(0, 10)}.json`), filters: [{ name: 'Groundの控え', extensions: ['json'] }] });
    if (r.canceled || !r.filePath) return false; await fs.promises.writeFile(r.filePath, String(text)); return true;
  },
  // 開いているサイトのCookieと保存データだけを消す
  async 'page.forget'(wc) {
    const w = need(wc), u = new URL(w.getURL()); if (!/^https?:$/.test(u.protocol)) throw new Error('nopage');
    const n = await forgetSite(w.session, u); w.reload(); return n;
  },
  async 'dl.act'(id, what) {
    const s = saves.get(id); if (!s) return false;
    if (what === 'cancel') { s.item?.cancel(); return true; }
    if (what === 'pause' || what === 'resume') { if (!s.item) return false; s.item[what](); s.up('progressing'); return true; }
    if (what === 'forget') { if (s.state === 'progressing') return false; return saves.delete(id); }
    if (s.state !== 'completed' || !fs.existsSync(s.path)) return false;
    if (what === 'show') { shell.showItemInFolder(s.path); return true; }
    if (what === 'open' && !RUNS.test(s.name)) return !await shell.openPath(s.path); // 実行できるファイルはここからは開かない
    return false;
  },
});
const guest = id => { const w = webContents.fromId(id); return w && w.getType() === 'webview' && w.hostWebContents === win.webContents ? w : null; };
ipcMain.handle('ground', async (e, name, ...args) => {
  if (e.sender !== win?.webContents || !e.senderFrame?.url.startsWith('ground://ui/') || !Object.hasOwn(api, name)) throw new Error('denied');
  return api[name](...args);
});

/* ---------- 窓 ---------- */
// ページが開く窓。大きさを指定した窓（「〜でログイン」や決済）は元のページと話せるように本物の窓で開き、ほかは新しいタブにする
const outside = url => { if (/^(mailto|tel):/i.test(url)) shell.openExternal(url).catch(() => {}); };
let moved = 0; // 全画面で、ページへ戻ったことを画面側へ知らせる（ページの上の動きは画面側に届かない）
function openers(wc, start) {
  refusal(wc, start);
  wc.setWindowOpenHandler(({ url, disposition }) => {
    const from = wc.getURL(), web = /^https?:/.test(url);
    if (web && guarded(from) && siteOf(from) !== siteOf(url) && (trackers.match(new URL(url)) || lists.engine?.match(ask({ id: 0, webContentsId: wc.id, url, resourceType: 'subFrame' }, from)).match)) { send('blocked', { wc: wc.id, host: new URL(url).hostname, cat: '広告', site: new URL(from).hostname }); return { action: 'deny' }; }
    if (disposition === 'new-window' && (web || /^about:blank/.test(url) || !url)) return { action: 'allow', overrideBrowserWindowOptions: { icon: ICON, parent: win, autoHideMenuBar: true, frame: true, titleBarStyle: 'default', fullscreen: false, webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true, webSecurity: true, spellcheck: false, webviewTag: false } } };
    if (web) send('open', { url, wc: wc.id }); else outside(url);
    return { action: 'deny' };
  });
  const guard = (ev, url) => { if (!/^(https?:|about:blank|blob:)/.test(url)) { ev.preventDefault(); outside(url); } };
  wc.on('will-navigate', guard); wc.on('will-redirect', guard);
  wc.on('did-create-window', w => {
    const c = w.webContents, name = () => { let h = ''; try { h = new URL(c.getURL()).host; } catch {} w.setTitle(h ? `${h} - ${c.getTitle()}` : 'Ground'); }; // どのサイトの窓かを必ず見せる
    popupWc.add(c.id); w.removeMenu(); w.on('page-title-updated', e => { e.preventDefault(); name(); }); c.on('did-navigate', name); openers(c, /^https?:/.test(wc.getURL()) ? wc.getURL() : ''); c.setWebRTCIPHandlingPolicy('default_public_interface_only');
    w.on('closed', () => popupWc.delete(c.id));
  });
}
const popupWc = new Set();
// Google は組み込み型のブラウザからのログインを断る。断られたら、元のページを普段のブラウザで開けるように知らせる
const refused = new Map();
function refusal(wc, from = '') {
  let id = null; const end = () => { if (id) { refused.delete(id); send('refusedend', { id }); id = null; } };
  const see = url => {
    let u; try { u = new URL(url); } catch { return; } if (u.protocol !== 'https:' && u.protocol !== 'http:') return;
    if (u.hostname !== 'accounts.google.com') { from = url; return end(); }
    if (!/\/signin\/rejected$/.test(u.pathname)) return end(); if (id) return;
    id = randomUUID(); const to = from || 'https://accounts.google.com/'; refused.set(id, { url: to, wc: wc.id }); send('refused', { id, host: new URL(to).hostname });
  };
  wc.on('did-navigate', (_e, url) => see(url)); wc.on('did-navigate-in-page', (_e, url, main) => { if (main) see(url); }); wc.on('destroyed', end);
}
app.on('web-contents-created', (_e, wc) => {
  wc.on('will-attach-webview', (ev, prefs, params) => {
    if (!/^(persist:space-[\w-]+|private)$/.test(params.partition || '')) return ev.preventDefault();
    if (!/^(https?:|about:blank)/.test(params.src || 'about:blank')) return ev.preventDefault();
    setupSession(params.partition); delete prefs.preload;
    Object.assign(prefs, { nodeIntegration: false, contextIsolation: true, sandbox: true, webSecurity: true, spellcheck: false, plugins: true });
  });
  if (wc.getType() === 'webview') {
    wc.setWebRTCIPHandlingPolicy('default_public_interface_only'); // ローカルIPを漏らさない
    openers(wc); wc.on('did-start-navigation', e => { if (e.isMainFrame && !e.isSameDocument && privacy.place && !placed.has(wc.id)) placeAt(wc); }); if (privacy.place) placeAt(wc);
    wc.on('input-event', (_v, i) => { if (i.type === 'mouseDown') send('touch', { wc: wc.id }); if (i.type === 'mouseMove' && win?.isFullScreen() && Date.now() - moved > 150) { moved = Date.now(); send('inpage'); } }); // 2画面で、触ったほうを操作先にする
    wc.on('context-menu', (_v, p) => Menu.buildFromTemplate([
      ...(/^https?:/.test(p.linkURL) ? [{ label: 'リンクを新しいタブで開く', click: () => send('open', { url: p.linkURL, wc: wc.id, back: true }) }, { label: 'リンクを横に並べて開く', click: () => send('open', { url: p.linkURL, wc: wc.id, side: true }) }, { label: 'リンクのアドレスをコピー', click: () => clipboard.writeText(p.linkURL) }, { type: 'separator' }] : []),
      ...(p.selectionText.trim() ? [{ label: '選んだ文字を検索', click: () => send('picked', { wc: wc.id, to: 'search', text: p.selectionText.trim().slice(0, 500) }) }, { label: '線を引く', click: () => send('cmd', 'mark') }, { label: '選んだ文字をメモに入れる', click: () => send('picked', { wc: wc.id, to: 'note', text: p.selectionText.trim().slice(0, 20000) }) }, { type: 'separator' }] : []),
      { label: '切り取り', role: 'cut', visible: p.isEditable }, { label: 'コピー', role: 'copy', enabled: !!p.selectionText }, { label: '貼り付け', role: 'paste', visible: p.isEditable },
      { type: 'separator' }, { label: '画像を保存', visible: p.mediaType === 'image', click: () => wc.downloadURL(p.srcURL) }, { label: '印刷', click: () => send('cmd', 'print') }, { label: '部品を選んで隠す', click: () => send('cmd', 'hide') }, { label: '検証', click: () => wc.inspectElement(p.x, p.y) },
    ]).popup());
    wc.on('destroyed', () => top.delete(wc.id));
  } else { wc.setWindowOpenHandler(() => ({ action: 'deny' })); wc.on('will-navigate', (ev, url) => { if (!popupWc.has(wc.id)) ev.preventDefault(); }); }
});

function menu() {
  const c = ([label, accelerator, cmd]) => ({ label, accelerator, click: () => send('cmd', cmd) });
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(process.platform === 'darwin' ? [{ role: 'appMenu' }] : []),
    { label: '編集', submenu: [{ label: '元に戻す', role: 'undo' }, { label: 'やり直す', role: 'redo' }, { label: '切り取り', role: 'cut' }, { label: 'コピー', role: 'copy' }, { label: '貼り付け', role: 'paste' }, { label: 'すべて選択', role: 'selectAll' }] },
    ...KEYS.map(([label, l]) => ({ label, submenu: l.map(c) })),
  ]));
}
// 前に閉じたときの窓の場所と大きさ。画面の外に出てしまう場所なら使わない
function lastBounds() {
  try {
    const b = JSON.parse(readFile('window.json')); if (![b.x, b.y, b.width, b.height].every(Number.isInteger)) return {};
    const seen = screen.getAllDisplays().some(({ workArea: a }) => Math.min(b.x + b.width, a.x + a.width) - Math.max(b.x, a.x) >= 200 && b.y >= a.y - 20 && b.y <= a.y + a.height - 100);
    return { max: b.max === true, width: Math.max(640, b.width), height: Math.max(480, b.height), ...(seen ? { x: b.x, y: b.y } : {}) };
  } catch { return {}; }
}
function keepBounds() { if (!win || win.isDestroyed() || win.isMinimized() || win.isFullScreen()) return; try { writeFile('window.json', JSON.stringify({ ...win.getNormalBounds(), max: win.isMaximized() })); } catch {} }
function createWindow() {
  const { max, ...at } = lastBounds(); let keepT;
  win = new BrowserWindow({
    width: 1440, height: 900, ...at, minWidth: 640, minHeight: 480, title: 'Ground', icon: ICON, backgroundColor: '#F3EADC', autoHideMenuBar: true,
    titleBarStyle: 'hidden', trafficLightPosition: { x: 22, y: 20 }, titleBarOverlay: process.platform === 'darwin' ? undefined : { color: '#F3EADC', symbolColor: '#2B1C16', height: 40 },
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, webviewTag: true, spellcheck: false },
  });
  win.setMenuBarVisibility(false); win.loadURL(HOME); if (max) win.maximize();
  for (const n of ['resize', 'move']) win.on(n, () => { clearTimeout(keepT); keepT = setTimeout(keepBounds, 600); }); win.on('close', () => { clearTimeout(keepT); keepBounds(); }); win.on('leave-full-screen', () => send('full', false));
  win.on('closed', () => { win = null; vault.lock(); });
}
app.whenReady().then(() => {
  app.dock?.setIcon(path.join(__dirname, 'icon-mac.png'));
  const CSP = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; base-uri 'none'; form-action 'none'";
  protocol.handle('ground', async req => {
    const u = new URL(req.url), p = path.normalize(path.join(UI, decodeURIComponent(u.pathname)));
    if (u.host !== 'ui' || !p.startsWith(UI + path.sep)) return new Response('', { status: 404 });
    const r = await net.fetch(pathToFileURL(p).href), h = new Headers(r.headers); h.set('Content-Security-Policy', CSP); return new Response(r.body, { status: r.status, headers: h });
  });
  lists.init(path.join(app.getPath('userData'), 'lists'), () => send('lists', listState()));
  exts.init(path.join(app.getPath('userData'), 'extensions'));
  // グラウンド自身の通信を記録する。何もなければ一覧は空のまま。
  session.defaultSession.webRequest.onBeforeRequest((d, done) => { if (/^(https?|wss?):/.test(d.url)) send('own', { url: d.url, why: ownNet.why.get(new URL(d.url).hostname) }); done({}); });
  menu(); createWindow();
  powerMonitor.on('lock-screen', lockVault); powerMonitor.on('suspend', lockVault);
  setInterval(() => {
    if (powerMonitor.getSystemIdleTime() >= cfg.autolock * 60) lockVault();
    send('memory', { mb: Math.round(app.getAppMetrics().reduce((a, m) => a + m.memory.workingSetSize, 0) / 1024) });
  }, 5000);
  app.on('activate', () => { if (!win) createWindow(); });
});
app.on('second-instance', () => { if (!win) return createWindow(); if (win.isMinimized()) win.restore(); win.show(); win.focus(); });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
