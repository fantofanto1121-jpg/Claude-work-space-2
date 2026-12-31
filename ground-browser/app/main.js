const { app, BrowserWindow, Menu, ipcMain, protocol, session, net, safeStorage, webContents, powerMonitor } = require('electron');
const path = require('node:path'), fs = require('node:fs'), { pathToFileURL } = require('node:url'), { randomUUID } = require('node:crypto');
const { getDomain } = require('tldts'), { argon2id } = require('hash-wasm');
const trackers = require('./trackers'), { Vault, originOf } = require('../ui/js/vault-core');

const UI = path.join(__dirname, '../ui'), HOME = 'ground://ui/index.html';
app.setName('Ground');
if (process.env.GROUND_DATA) app.setPath('userData', process.env.GROUND_DATA);
protocol.registerSchemesAsPrivileged([{ scheme: 'ground', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

// 綴り確認の辞書を Google の配信元から取りに行く既定の動きを、セッションが作られた時点で止める
app.on('session-created', s => { s.setSpellCheckerDictionaryDownloadURL('ground://none/'); s.setSpellCheckerEnabled(false); });
app.commandLine.appendSwitch('disable-component-update');

let win, cfg = { block: true, relaxed: [], httpOk: [], doh: 'os', autolock: 5 };
const send = (type, data) => { if (win && !win.isDestroyed()) win.webContents.send('ground', type, data); };
const siteOf = u => { try { const x = new URL(u); return getDomain(x.hostname, { allowPrivateDomains: true }) || x.hostname; } catch { return ''; } };
const isLocal = h => h === 'localhost' || h.endsWith('.localhost') || h === '[::1]' || /^(127|10|192\.168|169\.254|172\.(1[6-9]|2\d|3[01]))\./.test(h);

/* ---------- 閲覧用セッション（スペースごとに分離） ---------- */
const ready = new Set(), top = new Map(), grants = new Map(), asks = new Map();
function setupSession(part) {
  if (ready.has(part)) return; ready.add(part);
  const s = session.fromPartition(part);
  s.setUserAgent(s.getUserAgent().replace(/ (Electron|Ground|ground-browser)\/\S+/g, ''));
  s.webRequest.onBeforeRequest((d, done) => {
    let u; try { u = new URL(d.url); } catch { return done({}); }
    if (d.resourceType === 'mainFrame') {
      if (u.protocol === 'http:' && !isLocal(u.hostname) && !cfg.httpOk.includes(u.hostname)) { u.protocol = 'https:'; send('upgraded', { wc: d.webContentsId, host: u.hostname }); return done({ redirectURL: u.href }); }
      const c = cfg.block && d.method === 'GET' ? trackers.clean(d.url) : null; if (c) return done({ redirectURL: c });
      top.set(d.webContentsId, d.url); return done({});
    }
    if (!cfg.block || !/^(https?|wss?):$/.test(u.protocol)) return done({});
    const page = top.get(d.webContentsId) || d.referrer, host = page ? new URL(page).hostname : '';
    if (cfg.relaxed.includes(host) || siteOf(page) === siteOf(d.url)) return done({});
    const cat = trackers.match(u); if (!cat) return done({});
    send('blocked', { wc: d.webContentsId, host: u.hostname, cat, site: host }); done({ cancel: true });
  });
  // 第三者Cookieは送らず、受け取らない
  const third = d => { if (!cfg.block || d.resourceType === 'mainFrame') return false; const page = top.get(d.webContentsId); return page && !cfg.relaxed.includes(new URL(page).hostname) && siteOf(page) !== siteOf(d.url); };
  s.webRequest.onBeforeSendHeaders((d, done) => { const h = d.requestHeaders; h.DNT = '1'; h['Sec-GPC'] = '1'; if (third(d)) for (const k in h) if (/^cookie$/i.test(k)) delete h[k]; done({ requestHeaders: h }); });
  s.webRequest.onHeadersReceived((d, done) => { const h = d.responseHeaders; if (third(d)) for (const k in h) if (/^set-cookie$/i.test(k)) delete h[k]; done({ responseHeaders: h }); });
  const SAFE = ['fullscreen', 'clipboard-sanitized-write', 'pointerLock'], ASK = ['media', 'geolocation', 'notifications', 'clipboard-read', 'midi'];
  s.setPermissionRequestHandler((wc, perm, done, det) => {
    if (SAFE.includes(perm)) return done(true); if (!ASK.includes(perm)) return done(false);
    let origin; try { origin = new URL(det.requestingUrl).origin; } catch { return done(false); }
    const k = `${part}|${origin}|${perm}`; if (grants.has(k)) return done(grants.get(k));
    const id = randomUUID(); asks.set(id, ok => { grants.set(k, ok); done(ok); }); send('permission', { id, wc: wc.id, origin, perm });
  });
  s.setPermissionCheckHandler((_w, perm, origin) => { if (SAFE.includes(perm)) return true; let o = origin; try { o = new URL(origin).origin; } catch {} return grants.get(`${part}|${o}|${perm}`) === true; });
  s.on('will-download', (_e, item) => item.once('done', (_v, state) => send('download', { name: item.getFilename(), state })));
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

const DOH = { cloudflare: 'https://cloudflare-dns.com/dns-query', quad9: 'https://dns.quad9.net/dns-query', iij: 'https://public.dns.iij.jp/dns-query' };
const api = {
  config(c) {
    cfg = { ...cfg, ...c };
    app.configureHostResolver(DOH[cfg.doh] ? { secureDnsMode: 'secure', secureDnsServers: [DOH[cfg.doh]] } : { secureDnsMode: 'off' });
    return { trackers: trackers.size, osKey: osKey() };
  },
  answer(id, ok) { asks.get(id)?.(ok === true); asks.delete(id); },
  overlay(color, symbolColor) { if (process.platform !== 'darwin') try { win.setTitleBarOverlay({ color, symbolColor, height: 40 }); } catch {} },
  async clear(part) { if (!/^(persist:space-|private)/.test(part)) return; const s = session.fromPartition(part); await s.clearStorageData(); await s.clearCache(); },
  'vault.status': () => vault.status(),
  'vault.setup': pw => vault.setup(pw),
  'vault.unlock': pw => vault.unlock(pw),
  'vault.recover': (c, pw) => vault.recover(c, pw),
  'vault.lock': () => lockVault(),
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
const guest = id => { const w = webContents.fromId(id); return w && w.getType() === 'webview' && w.hostWebContents === win.webContents ? w : null; };
ipcMain.handle('ground', async (e, name, ...args) => {
  if (e.sender !== win?.webContents || !e.senderFrame?.url.startsWith('ground://ui/') || !Object.hasOwn(api, name)) throw new Error('denied');
  return api[name](...args);
});

/* ---------- 窓 ---------- */
app.on('web-contents-created', (_e, wc) => {
  wc.on('will-attach-webview', (ev, prefs, params) => {
    if (!/^(persist:space-[\w-]+|private)$/.test(params.partition || '')) return ev.preventDefault();
    if (!/^(https?:|about:blank)/.test(params.src || 'about:blank')) return ev.preventDefault();
    setupSession(params.partition); delete prefs.preload;
    Object.assign(prefs, { nodeIntegration: false, contextIsolation: true, sandbox: true, webSecurity: true, spellcheck: false, plugins: true });
  });
  if (wc.getType() === 'webview') {
    wc.setWebRTCIPHandlingPolicy('default_public_interface_only'); // ローカルIPを漏らさない
    wc.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) send('open', { url, wc: wc.id }); return { action: 'deny' }; });
    const guard = (ev, url) => { if (!/^(https?:|about:blank|blob:)/.test(url)) ev.preventDefault(); };
    wc.on('will-navigate', guard); wc.on('will-redirect', guard);
    wc.on('context-menu', (_v, p) => Menu.buildFromTemplate([
      ...(/^https?:/.test(p.linkURL) ? [{ label: 'リンクを新しいタブで開く', click: () => send('open', { url: p.linkURL, wc: wc.id, back: true }) }, { type: 'separator' }] : []),
      { label: '切り取り', role: 'cut', visible: p.isEditable }, { label: 'コピー', role: 'copy', enabled: !!p.selectionText }, { label: '貼り付け', role: 'paste', visible: p.isEditable },
      { type: 'separator' }, { label: '画像を保存', visible: p.mediaType === 'image', click: () => wc.downloadURL(p.srcURL) }, { label: '検証', click: () => wc.inspectElement(p.x, p.y) },
    ]).popup());
    wc.on('destroyed', () => top.delete(wc.id));
  } else { wc.setWindowOpenHandler(() => ({ action: 'deny' })); wc.on('will-navigate', ev => ev.preventDefault()); }
});

function menu() {
  const c = (label, accelerator, cmd, x) => ({ label, accelerator, click: () => send('cmd', cmd), ...x });
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(process.platform === 'darwin' ? [{ role: 'appMenu' }] : []),
    { label: 'タブ', submenu: [c('新しいタブ', 'CmdOrCtrl+T', 'new'), c('タブを閉じる', 'CmdOrCtrl+W', 'close'), c('閉じたタブを開く', 'CmdOrCtrl+Shift+T', 'reopen'), c('次のタブ', 'Ctrl+Tab', 'next'), c('前のタブ', 'Ctrl+Shift+Tab', 'prev')] },
    { label: '編集', submenu: [{ label: '元に戻す', role: 'undo' }, { label: 'やり直す', role: 'redo' }, { label: '切り取り', role: 'cut' }, { label: 'コピー', role: 'copy' }, { label: '貼り付け', role: 'paste' }, { label: 'すべて選択', role: 'selectAll' }, c('ページ内を検索', 'CmdOrCtrl+F', 'find')] },
    { label: '表示', submenu: [c('コマンドバー', 'CmdOrCtrl+K', 'palette'), c('アドレス欄', 'CmdOrCtrl+L', 'address'), c('再読み込み', 'CmdOrCtrl+R', 'reload'), c('戻る', 'Alt+Left', 'back'), c('進む', 'Alt+Right', 'forward'), c('拡大', 'CmdOrCtrl+Plus', 'zoomin'), c('縮小', 'CmdOrCtrl+-', 'zoomout'), c('等倍', 'CmdOrCtrl+0', 'zoom0'), c('開発者ツール', 'F12', 'devtools')] },
    { label: '手元', submenu: [c('ブックマークに追加', 'CmdOrCtrl+D', 'star'), c('履歴', 'CmdOrCtrl+H', 'history'), c('金庫', 'CmdOrCtrl+Shift+L', 'vault'), c('設定', 'CmdOrCtrl+,', 'settings')] },
    ...[1, 2, 3].map(n => ({ ...c('', 'CmdOrCtrl+' + n, 'space' + n), visible: false })),
  ]));
}
function createWindow() {
  win = new BrowserWindow({
    width: 1440, height: 900, minWidth: 640, minHeight: 480, title: 'Ground', backgroundColor: '#F3EADC', autoHideMenuBar: true,
    titleBarStyle: 'hidden', trafficLightPosition: { x: 22, y: 20 }, titleBarOverlay: process.platform === 'darwin' ? undefined : { color: '#F3EADC', symbolColor: '#2B1C16', height: 40 },
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, webviewTag: true, spellcheck: false },
  });
  win.setMenuBarVisibility(false); win.loadURL(HOME); win.on('closed', () => { win = null; vault.lock(); });
}
app.whenReady().then(() => {
  const CSP = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; base-uri 'none'; form-action 'none'";
  protocol.handle('ground', async req => {
    const u = new URL(req.url), p = path.normalize(path.join(UI, decodeURIComponent(u.pathname)));
    if (u.host !== 'ui' || !p.startsWith(UI + path.sep)) return new Response('', { status: 404 });
    const r = await net.fetch(pathToFileURL(p).href), h = new Headers(r.headers); h.set('Content-Security-Policy', CSP); return new Response(r.body, { status: r.status, headers: h });
  });
  // グラウンド自身の通信を記録する。何もなければ一覧は空のまま。
  session.defaultSession.webRequest.onBeforeRequest((d, done) => { if (/^(https?|wss?):/.test(d.url)) send('own', { url: d.url }); done({}); });
  menu(); createWindow();
  powerMonitor.on('lock-screen', lockVault); powerMonitor.on('suspend', lockVault);
  setInterval(() => {
    if (powerMonitor.getSystemIdleTime() >= cfg.autolock * 60) lockVault();
    send('memory', { mb: Math.round(app.getAppMetrics().reduce((a, m) => a + m.memory.workingSetSize, 0) / 1024) });
  }, 5000);
  app.on('activate', () => { if (!win) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
