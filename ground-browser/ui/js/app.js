'use strict';
{
const $ = s => document.querySelector(s), body = document.body, host = window.groundHost, DEMO = !host;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const uid = () => crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2);
const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const hostOf = u => { try { return new URL(u).hostname; } catch { return ''; } };
const fmt = n => n.toLocaleString('ja-JP');

/* ===== 状態 ===== */
const LOOKS = { strata: ['地層', 'top'], dusk: ['夕暮れ', 'left'], contour: ['等高線', 'bottom'], sea: ['海辺', 'top'], snow: ['雪の夜', 'left'], mori: ['森', 'top'] };
const COLORS = ['#A9502F', '#6F7F5C', '#C49045', '#5B4038', '#5C7F8A', '#9A6B7C'];
const ENGINES = { duckduckgo: ['DuckDuckGo', 'https://duckduckgo.com/?q='], google: ['Google', 'https://www.google.com/search?q='], bing: ['Bing', 'https://www.bing.com/search?q='], yahoo: ['Yahoo! JAPAN', 'https://search.yahoo.co.jp/search?p='] };
const JUMPS = { w: ['Wikipedia', 'https://ja.wikipedia.org/w/index.php?search='], yt: ['YouTube', 'https://www.youtube.com/results?search_query='], map: ['OpenStreetMap', 'https://www.openstreetmap.org/search?query='], tr: ['Google翻訳', 'https://translate.google.com/?sl=auto&tl=ja&op=translate&text='], d: ['コトバンク', 'https://kotobank.jp/search?q='] };
const TILES = [['mail', 'メール', 'https://mail.google.com/', 'https://mail.example/'], ['calendar', '予定表', 'https://calendar.google.com/', 'https://calendar.example/'], ['pin', '地図', 'https://www.openstreetmap.org/', 'https://route.example/'], ['doc', '資料', 'https://drive.google.com/', 'https://memo.example/'], ['cap', '学習', 'https://ja.wikipedia.org/', 'https://memo.example/'], ['book', '読みもの', 'https://www.aozora.gr.jp/', 'https://library.example/']];
const SPACES = [['work', '仕事'], ['school', '学校'], ['hobby', '趣味'], ['private', '記録しない']];
const newTab = (space, url = '', title = '') => ({ id: uid(), space, url, title, c: COLORS[Math.floor(Math.random() * COLORS.length)], used: Date.now(), sleep: false, hist: url ? [url] : [], at: 0 });
function fresh() {
  const s = { v: 1, look: 'strata', pos: 'auto', wide: false, space: 'work', tabs: [], active: {}, marks: [], history: [], counts: {}, relaxed: [], httpOk: [], notes: [], dark: [], readSize: 19, permAll: {}, perm: {}, place: null, asked: [], sets: [], lines: {}, hide: {}, watch: [], time: {}, timeOn: false, warm: 0, warmNight: true, vol: 50, focus: { sites: [], min: 25, from: 0, until: 0 }, lookAuto: false, lookKept: 'strata', season: 'off', todos: [], todoHome: true, daily: Daily.fresh(), days: [], breath: { m: 'calm', min: 3 }, jumps: [], zoom: {}, markBar: false, print: { land: false, bg: true, head: false, scale: 100 }, tiles: TILES.map(t => [t[0], t[1], DEMO ? t[3] : t[2]]), set: { engine: 'duckduckgo', block: true, sleepMin: 30, memMB: 2048, doh: 'os', autolock: 5, danger: true, update: 'install', syncPw: true }, dead: {}, prefsT: 0, dangerOk: [] };
  const t = newTab('work'); t.c = COLORS[0]; s.tabs.push(t); s.active.work = t.id;
  if (DEMO) {
    [['https://library.example/', '海辺の町の図書館', 1], ['https://memo.example/', '研究メモ', 2], ['https://route.example/', '駅から会場まで', 3]].forEach(([u, n, c]) => { const x = newTab('work', u, n); x.c = COLORS[c]; s.tabs.push(x); });
    [142, 231, 176, 98, 254, 209, 174].forEach((n, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); s.counts[day(d)] = n; });
    s.marks = [['library', '海辺の町の図書館', '調べもの'], ['memo', '研究メモ', '調べもの'], ['route', '駅から会場まで', '旅'], ['news', '朝の知らせ', ''], ['shop', '道具の店', '']].map(([h, title, f]) => ({ url: `https://${h}.example/`, title, ...(f && { f }), t: Date.now() }));
    s.lines = { 'https://library.example/': { title: '海辺の町の図書館', l: [{ id: 'l1', s: '潮風で本が傷まないよう、書庫の窓は年に二度しか開けません', pre: '', post: '', c: 'a', t: Date.now() - 36e5 }] } };
    s.watch = [{ id: 'w1', url: 'https://library.example/', title: '海辺の町の図書館', space: 'work', every: 60, at: Date.now() - 12 * 6e4, marks: [], news: { t: Date.now() - 12 * 6e4, added: ['1月の休館日は4日と18日です'], gone: 1 } }];
    s.timeOn = true; [[38, 22, 9, 14, 6], [52, 18, 21, 0, 11], [25, 40, 12, 8, 4], [61, 15, 0, 19, 9], [44, 31, 17, 12, 0], [12, 8, 48, 0, 15], [20, 26, 10, 5, 3]].forEach((m, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); s.time[day(d)] = Object.fromEntries(['library.example', 'memo.example', 'route.example', 'news.example', 'shop.example'].map((h, k) => [h, m[k] * 60]).filter(x => x[1])); });
    s.perm = { 'route.example': { geolocation: 'allow' }, 'library.example': { notifications: 'deny', referrer: 'deny' } }; s.asked = [['route.example', ['geolocation'], true, 'always', 26], ['library.example', ['notifications'], false, 'always', 95]].map(([host, kinds, ok, how, m]) => ({ host, kinds, ok, how, t: Date.now() - m * 6e4 }));
    s.history = [['https://route.example/', '駅から会場まで', 26], ['https://memo.example/', '研究メモ', 58], ['https://library.example/', '海辺の町の図書館', 95]].map(([url, title, m]) => ({ url, title, t: Date.now() - m * 6e4 }));
  }
  return s;
}
const KEY = 'ground-state-1'; let S;
try { S = JSON.parse(localStorage.getItem(KEY)); } catch {}
if (!S || S.v !== 1 || !S.tabs?.length) S = fresh();
// 前の版の保存データに無い項目を補う
S = { ...fresh(), ...S }; S.set = { ...fresh().set, ...S.set }; S.dead ||= {}; S.prefsT ||= 0; S.dangerOk ||= [];
let saving; const save = () => { clearTimeout(saving); saving = setTimeout(saveNow, 150); };
const saveNow = () => { const o = { ...S, tabs: S.tabs.filter(t => t.space !== 'private').map(({ id, space, url, title, c, used, hist, at, pin, mute }) => ({ id, space, url, title, c, used, pin, mute, hist: DEMO ? hist : [], at })), space: S.space === 'private' ? 'work' : S.space }; try { localStorage.setItem(KEY, JSON.stringify(o)); } catch {} };
addEventListener('pagehide', saveNow);

const live = { log: DEMO ? SAMPLE.blocked.map(([h, cat], i) => ({ host: h, cat, site: 'library.example', n: [41, 33, 27, 12, 9, 6][i] })) : [], own: new Map(), mem: 0, trackers: 0, osKey: true, lists: null, update: null, sync: null, peers: [], exts: [], device: '', ok: [], closed: [], per: new Map(), dl: [], pair: null, asks: [] };
const cur = () => S.tabs.find(t => t.id === S.active[S.space]);
const inSpace = () => S.tabs.filter(t => t.space === S.space);
const view = t => t && document.getElementById('v-' + t.id);
const week = () => { let n = 0; for (let i = 0; i < 7; i++) { const d = new Date(); d.setDate(d.getDate() - i); n += S.counts[day(d)] || 0; } return n; };
const toast = m => { const e = $('#toast'); e.textContent = m; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 2600); };
const syncHost = () => host?.call('config', { block: S.set.block, relaxed: S.relaxed, httpOk: S.httpOk, doh: S.set.doh, autolock: +S.set.autolock, danger: S.set.danger, dangerOk: [...S.dangerOk, ...live.ok], update: S.set.update, syncPw: S.set.syncPw, privacy: { all: S.permAll, site: S.perm, place: S.place }, focus: { sites: S.focus.sites, until: S.focus.until } });

/* ===== 金庫への窓口 ===== */
const vault = host ? new Proxy({}, { get: (_, k) => (...a) => host.call('vault.' + k, ...a) }) : (() => {
  let d = null, k = null; // 体験版は保存しない
  const v = new GroundVault.Vault({ argon2id: hashwasm.argon2id, store: { load: async () => d && structuredClone(d), save: async x => { d = structuredClone(x); }, loadKey: async () => k, saveKey: async x => { k = x; } } });
  return {
    status: () => v.status(), setup: p => v.setup(p), unlock: p => v.unlock(p), recover: (c, p) => v.recover(c, p), lock: async () => v.lock(), add: l => v.add(l), remove: i => v.remove(i), list: () => v.list(), reveal: i => v.reveal(i), audit: () => v.audit(),
    candidates: async () => v.candidates(cur()?.url || ''),
    fill: async (_, id) => { const it = (await v.candidates(cur().url)).find(i => i.id === id), p = view(cur())?.querySelector('input[type=password]'); if (!it || !p) return false; view(cur()).querySelector('#s-user').value = it.user; p.value = await v.reveal(id); return true; },
  };
})();
const vErr = e => /nopage/.test(e.message) ? 'ページを開いてから使ってください。' : /wrong/.test(e.message) ? '合っていません。もう一度確かめてください。' : /short/.test(e.message) ? '10文字以上にしてください。' : /no-device-key/.test(e.message) ? 'この端末の鍵が見つかりません。復旧コードで開いてください。' : /locked/.test(e.message) ? '金庫が施錠されています。' : 'うまくいきませんでした。' + (/denied|exists/.test(e.message) ? '' : ` (${e.message.replace(/^.*Error: /, '')})`);

/* ===== ページを開く ===== */
function toUrl(q) {
  q = q.trim(); if (/^https?:\/\//i.test(q)) return q;
  if (/^(localhost|\d{1,3}(\.\d{1,3}){3})(:\d+)?(\/|$)/.test(q)) return 'http://' + q;
  if (!/\s/.test(q) && /^[^/?#]+\.[a-z\u3040-\u9fff]{2,}(:\d+)?([/?#]|$)/i.test(q)) return 'https://' + q;
  return ENGINES[S.set.engine][1] + encodeURIComponent(q);
}
function go(url, { tab = cur(), fresh: f = false, back = false, push = true } = {}) {
  if (f || !tab) { const t = newTab(tab?.space || S.space); const i = S.tabs.indexOf(tab); S.tabs.splice(i < 0 ? S.tabs.length : i + 1, 0, t); if (!back) S.active[t.space] = t.id; tab = t; }
  closeReader(tab); again1.delete(tab.id); posted.delete(tab.id); document.getElementById('e-' + tab.id)?.remove(); tab.url = url; tab.sleep = false; tab.error = null; tab.title = hostOf(url); tab.used = Date.now();
  if (push) { tab.hist = tab.hist.slice(0, tab.at + 1); tab.hist.push(url); tab.at = tab.hist.length - 1; }
  if (DEMO) { const p = SAMPLE.get(url); if (p) tab.title = p[0]; record(tab); }
  if (DEMO && S.set.danger && url.startsWith('https://amazom.example') && !live.ok.includes('amazom.example')) { tab.title = '警告'; tab.danger = { host: 'amazom.example', kind: 'like', of: 'amazon.co.jp', url }; tab.error = { code: '', url }; view(tab)?.remove(); fail(tab); render(); return; }
  mount(tab, true); render();
}
function record(t) { if (t.space === 'private' || !t.url || S.history[0]?.url === t.url) return; S.history.unshift({ url: t.url, title: t.title, t: Date.now() }); S.history.length = Math.min(S.history.length, 2000); save(); }
function mount(t, load) {
  let v = view(t);
  if (!t.url) { v?.remove(); return; }
  if (DEMO) {
    if (!v) { v = document.createElement('div'); v.id = 'v-' + t.id; v.className = 'doc'; $('#views').append(v); }
    const h = SAMPLE.html(t.url, !S.set.block || S.relaxed.includes(hostOf(t.url)));
    v.classList.toggle('dark', isDark(t)); v.onpointerdown = () => { if (cur() !== t) select(t.id); };
    v.innerHTML = h || `<div class="err-page" style="min-height:100%"><h1>${esc(hostOf(t.url))} は別の窓で開きます</h1><p>体験版はほかのブラウザの中で動いているため、外のサイトをこの枠の中には表示できません。デスクトップ版では、この場所にそのまま開きます。</p><div class="acts"><a class="btn" style="color:var(--accink);text-decoration:none" href="${esc(t.url)}" target="_blank" rel="noopener noreferrer">${esc(hostOf(t.url))} を開く</a></div></div>`;
    v.scrollTop = 0; return;
  }
  if (v && load) { v.src = t.url; return; }
  if (v) return;
  v = document.createElement('webview'); v.id = 'v-' + t.id; v.setAttribute('partition', t.space === 'private' ? 'private' : 'persist:space-' + t.space); v.setAttribute('allowpopups', ''); v.setAttribute('plugins', ''); v.src = t.url;
  const on = (n, f) => v.addEventListener(n, f);
  for (const n of ['did-attach', 'dom-ready']) on(n, () => { try { t.wc = v.getWebContentsId(); } catch {} });
  on('dom-ready', () => { t.darkKey = null; paintDark(t); t.hideKey = null; paintHide(t); paintLines(t, true); if (t.space !== 'private') try { v.setZoomLevel(S.zoom[hostOf(t.url)] || 0); } catch {} try { v.setAudioMuted(!!t.mute); } catch {} });
  on('did-start-loading', () => { t.loading = true; try { t.wc = v.getWebContentsId(); } catch {} renderTabs(); });
  on('did-stop-loading', () => { t.loading = false; renderTabs(); renderBar(); });
  on('page-title-updated', e => { t.title = e.title; if (S.history[0]?.url === t.url) S.history[0].title = e.title; renderTabs(); save(); });
  on('did-start-navigation', e => { if (e.isMainFrame && !e.isInPlace) { live.per.set(t.id, 0); closeReader(t); if (t.danger && t.danger.url !== e.url) t.danger = null; if (!again1.get(t.id)?.busy) { t.error = null; document.getElementById('e-' + t.id)?.remove(); } } });
  on('did-navigate', e => { if (!/^https?:/.test(e.url)) return; again1.delete(t.id); posted.delete(t.id); t.error = null; if (live.find?.id === t.id) findClose(); document.getElementById('e-' + t.id)?.remove(); if (e.url.startsWith('https:') && t.upgraded === hostOf(e.url)) t.upgraded = null; const was = t.seen; t.seen = t.url = e.url; if (was && hostOf(was) !== hostOf(e.url)) sweep(t.space, was); t.title = v.getTitle() || hostOf(e.url); record(t); render(); });
  on('did-navigate-in-page', e => { if (e.isMainFrame && /^https?:/.test(e.url)) { if (e.url.split('#')[0] !== t.url.split('#')[0]) closeReader(t); t.url = e.url; renderBar(); save(); paintLines(t); } });
  on('did-fail-load', e => { if (!e.isMainFrame || e.errorCode === -3) return; t.error = { code: e.errorDescription, url: e.validatedURL || t.url }; retry(t); fail(t); render(); });
  on('render-process-gone', e => { if (e.details?.reason === 'clean-exit') return; t.error = { code: 'CRASHED', url: t.url }; retry(t); fail(t); render(); });
  on('found-in-page', e => found(t, e.result)); on('enter-html-full-screen', () => body.classList.add('full')); on('leave-html-full-screen', () => body.classList.remove('full'));
  on('focus', () => { closePop(); if (cur() !== t && pair()?.includes(t)) select(t.id); });
  $('#views').append(v);
}
// 一時的な失敗は、少し待って自分でやり直す。送信したページは二重送信になるので、やり直さない
const again1 = new Map(), posted = new Map(), WAITS = [1000, 3000, 8000];
const OFFLINE = /INTERNET_DISCONNECTED|NETWORK_CHANGED|NETWORK_IO_SUSPENDED|ADDRESS_UNREACHABLE|NAME_NOT_RESOLVED|NAME_RESOLUTION|DNS_|PROXY|TUNNEL/, BRIEF = /CONNECTION_(REFUSED|RESET|CLOSED|ABORTED|FAILED|TIMED_OUT)|EMPTY_RESPONSE|TIMED_OUT|QUIC|HTTP2|CRASHED/;
const noTls = t => t.upgraded === hostOf(t.error.url) && !OFFLINE.test(t.error.code) && t.error.code !== 'CRASHED';
function retry(t) {
  const x = t.error, r = again1.get(t.id)?.url === x.url ? again1.get(t.id) : { url: x.url, n: 0 }; r.busy = false; again1.set(t.id, r);
  if (t.danger || noTls(t) || posted.get(t.id) === x.url || !(OFFLINE.test(x.code) || BRIEF.test(x.code)) || r.n >= (x.code === 'CRASHED' ? 1 : WAITS.length)) return;
  if (!navigator.onLine) { x.wait = 'net'; return; }
  x.wait = 'soon'; setTimeout(() => { if (t.error === x) rerun(t); }, WAITS[r.n]);
}
function rerun(t) { const r = again1.get(t.id), v = view(t); if (!r || !v || !S.tabs.includes(t)) return; r.n++; r.busy = true; v.src = t.error.url; }
addEventListener('online', () => setTimeout(() => { for (const t of S.tabs) if (t.error && !t.danger && posted.get(t.id) !== t.error.url && (OFFLINE.test(t.error.code) || BRIEF.test(t.error.code)) && again1.has(t.id)) { again1.get(t.id).n = 0; rerun(t); } }, 800));
// 何が起きたかと、次にできること
function whyFail(t, h) {
  const c = t.error.code, doh = S.set.doh !== 'os';
  if (!navigator.onLine || /INTERNET_DISCONNECTED|NETWORK_IO_SUSPENDED/.test(c)) return ['インターネットにつながっていません', '端末のWi-Fiや有線の接続を確かめてください。'];
  if (/NAME_NOT_RESOLVED|NAME_RESOLUTION|DNS_/.test(c)) return ['サイトの場所が見つかりません', doh ? `${h} の場所を、設定で選んだ問い合わせ先から得られませんでした。続くときは、設定の「名前解決」を「OSの設定に従う」に戻してください。` : `${h} というアドレスが見つかりません。つづりを確かめてください。ほかのサイトも開けないときは、ネットワークの問題です。`];
  if (/PROXY|TUNNEL/.test(c)) return ['プロキシにつながりません', '端末のプロキシかVPNの設定を確かめてください。'];
  if (/TOO_MANY_REDIRECTS/.test(c)) return ['行き先が定まりません', `${h} が転送を繰り返しています。工具のボタンの「このサイトのデータを消す」で直ることがあります。`];
  if (/CERT|SSL/.test(c)) return ['安全な接続を確かめられません', `${h} の証明書か暗号化に問題があります。端末の日付と時刻がずれているときにも起きます。`];
  if (/BLOCKED_BY/.test(c)) return ['このページは止められました', `${h} への接続が、保護機能か拡張機能、またはサイト側の設定で止められました。`];
  if (/TIMED_OUT/.test(c)) return ['返事がありません', `${h} から時間内に返事がありませんでした。混み合っているか、接続が不安定です。`];
  if (/REFUSED|RESET|CLOSED|EMPTY_RESPONSE|CONNECTION|QUIC|HTTP2|NETWORK_CHANGED|UNREACHABLE/.test(c)) return ['接続が途中で切れました', `${h} との接続が続きませんでした。サイト側が止まっているか、接続が不安定です。`];
  if (c === 'CRASHED') return ['ページの表示が止まりました', '通信ではなく、ページを表示する処理の問題です。ほかのタブには影響しません。'];
  return ['ページを開けませんでした', `${h} を開けませんでした。`];
}
function fail(t) {
  document.getElementById('e-' + t.id)?.remove();
  const d = document.createElement('div'), h = hostOf(t.error.url), up = noTls(t), [head, text] = whyFail(t, h); d.id = 'e-' + t.id; d.className = 'err-page';
  if (t.danger && t.danger.host === h) {
    const g = t.danger; d.className += ' stop';
    if (g.kind === 'focus') { d.innerHTML = `${icon('focus')}<h1>いまは集中する時間です</h1><p>${esc(h)} は、自分で「開かない」と決めたサイトです。${clockAt(S.focus.until)}に終わります。</p><div class="acts"><button class="btn" data-do="leave">戻る</button><button class="btn q" data-do="focus">集中の画面を開く</button></div>`; $('#views').append(d); return; } d.innerHTML = `${icon('shield')}<h1>${g.kind === 'list' ? '危険なサイトとして報告されています' : 'よく似た別のサイトです'}</h1><p>${g.kind === 'list' ? `${esc(h)} は、偽サイトの公開一覧に載っています。パスワードやカード番号を盗む目的で作られた恐れがあります。` : `開こうとしているのは <b>${esc(h)}</b> です。${esc(g.of)} とは別のサイトです。リンクから来た場合は、だまされていないか確かめてください。`}</p><p>判定は端末の中で行いました。このアドレスはどこにも送っていません。</p><div class="acts"><button class="btn" data-do="leave">開かずに戻る</button>${g.kind === 'like' ? `<button class="btn q" data-do="goreal:${esc(g.of)}">${esc(g.of)} を開く</button>` : ''}<button class="btn q" data-do="risk">それでも開く</button></div>`;
    $('#views').append(d); return;
  }
  d.innerHTML = `<h1>${up ? 'このサイトは暗号化されていません' : head}</h1><p>${up ? `${esc(h)} に HTTPS で接続できませんでした。HTTP で続けると、途中の経路で内容を見られたり書き換えられたりする恐れがあります。` : `${esc(text)}`}</p>${up ? '' : t.error.wait ? `<p class="wait" role="status">${t.error.wait === 'net' ? 'つながり次第、自動で開き直します' : '自動でもう一度試しています'}</p>` : posted.get(t.id) === t.error.url ? '<p>入力した内容を送る途中で切れました。二重に送らないよう、自動ではやり直しません。届いたかどうかを先に確かめてください。</p>' : ''}<p><small>${esc(t.error.code)}</small></p><div class="acts"><button class="btn" data-do="reload">もう一度試す</button>${up ? `<button class="btn q" data-do="http" data-v="${esc(h)}">HTTPで続ける</button>` : ''}</div>`;
  $('#views').append(d);
}
function select(id) { const t = S.tabs.find(x => x.id === id); if (!t) return; S.space = t.space; S.active[t.space] = id; t.used = Date.now(); t.sleep = false; if (innerWidth <= 560) S.wide = false; mount(t); render(); }
function closeTab(id = cur()?.id) {
  const t = S.tabs.find(x => x.id === id); if (!t) return; if (t.pin) { toast('固定したタブです。右クリックから固定を外すと閉じられます'); return; } closeReader(t); if (live.pair?.includes(id)) live.pair = null; const l = S.tabs.filter(x => x.space === t.space), i = l.indexOf(t);
  if (t.url && t.space !== 'private') { live.closed.push({ id: uid(), url: t.url, title: t.title, space: t.space, t: Date.now() }); if (live.closed.length > 50) live.closed.shift(); }
  S.tabs.splice(S.tabs.indexOf(t), 1); sweep(t.space, t.url); view(t)?.remove(); document.getElementById('e-' + id)?.remove();
  if (S.active[t.space] === id) { const n = l[i + 1] || l[i - 1]; if (n) { S.active[t.space] = n.id; n.used = Date.now(); n.sleep = false; mount(n); } else { const b = newTab(t.space); S.tabs.push(b); S.active[t.space] = b.id; } }
  if (t.space === 'private' && !S.tabs.some(x => x.space === 'private' && x.url)) host?.call('clear', 'private');
  render();
}
function setSpace(id) { S.space = id; if (!cur()) { const t = newTab(id); S.tabs.push(t); S.active[id] = t.id; } const t = cur(); t.sleep = false; t.used = Date.now(); mount(t); render(); }
function suspend(t) { if (!t || t.sleep || !t.url || t.every || t === cur() || pair()?.includes(t)) return false; t.sleep = true; view(t)?.remove(); return true; }
function history1(d) {
  const t = cur(); if (!t?.url) return;
  if (DEMO) { const n = t.at + d; if (n < 0 || (d < 0 && n < 0)) return; if (n >= t.hist.length) return; t.at = n; go(t.hist[n], { push: false }); return; }
  const v = view(t); try { d < 0 ? v.goBack() : v.goForward(); } catch {}
}
const can = d => { const t = cur(); if (!t?.url) return false; if (DEMO) return d < 0 ? t.at > 0 : t.at < t.hist.length - 1; try { return d < 0 ? view(t).canGoBack() : view(t).canGoForward(); } catch { return false; } };

/* ===== 検索、アドレス、コマンドの共通部品 ===== */
const CMDS = [['leaf', '毎日（日記、続ける、時計と月、単語帳）', 'daily'], ['calendar', 'こよみ（祝日、予定、日記）', 'dopen:cal:'], ['pen', '手書き', 'dopen:draw:'], ['book', '本棚', 'dopen:books:'], ['calc', 'お金の記録', 'dopen:money:'], ['rest', '息を整える', 'breath'], ['puzzle', '並べかえパズル', 'puzzle'], ['calendar', '日付を数える', 'days'], ['plus', '新しいタブ', 'new', 'T'], ['close', 'このタブを閉じる', 'close', 'W'], ['reload', '再読み込み', 'reload', 'R'], ['moon', '使っていないタブを休止', 'sleepall'], ['shield', 'このサイトを修復、または保護を戻す', 'repair'], ['shield', '保護の記録', 'guard'], ['key', '金庫', 'vault'], ['lock', '金庫を施錠', 'vlock'], ['bookmark', 'ブックマーク', 'marks'], ['bookmark', 'このページをブックマーク', 'star', 'D'], ['clock', '履歴', 'history', 'H'], ['doc', '読みやすい表示', 'reader'], ['split', '横に並べる、または並べるのをやめる', 'split'], ['contrast', 'このサイトを暗く表示、または戻す', 'dark'], ['note', 'メモ', 'notes'], ['note', 'このページにメモを付ける', 'notenew:page'], ['down', 'ダウンロード', 'downloads'], ['camera', 'いま見えている画面を撮る', 'shot'], ['tall', 'ページ全体を1枚に撮る', 'fullshot'], ['timer', 'このページを自動で読み直す', 'every'], ['check', 'やること', 'todo'], ['clock', '閉じたタブの一覧', 'closed'], ['key', 'パスワードを点検する', 'vaudit'], ['leaf', '季節の景色を出す、またはしまう', 'season'], ['doc', 'ページをPDFに保存', 'pdf'], ['print', '印刷', 'print', 'P'], ['full', '全画面、または元に戻す', 'full'], ['bookmark', 'ブックマークの列を出す、またはしまう', 'markbar'], ['back', 'このタブを前へ動かす', 'tableft'], ['forward', 'このタブを後ろへ動かす', 'tabright'], ['keys', 'キーの一覧', 'keys'], ['pip', '動画を小窓で見る', 'pip'], ['person', '教える情報（位置、カメラ、個人情報）', 'privacy'], ['pen', '選んだ文字に線を引く', 'mark'], ['pen', '線を引いたところ', 'lines'], ['erase', '部品を選んで隠す', 'hide'], ['eye', 'このページの変化を見張る', 'watchadd'], ['eye', '見張っているページ', 'watch'], ['bars', '1週間の振り返り', 'week'], ['rest', '休む（背景の音、暖かい色）', 'rest'], ['later', 'このページをあとで読む', 'keep'], ['later', 'あとで読む一覧', 'reads'], ['focus', '集中する', 'focus'], ['stack', 'タブの束', 'sets'], ['stack', 'いまのタブを束にする', 'setnew'], ['qr', 'QRで電話へ渡す', 'qr'], ['speed', '動画の速さ', 'speed'], ['clock', '景色を時刻に合わせる、またはやめる', 'lookauto'], ['copy', 'データの控えを保存', 'backup'], ['tack', 'このタブを固定、または外す', 'pin'], ['mute', 'このタブを消音、または戻す', 'mute'], ['puzzle', '拡張機能', 'exts'], ['sync', '端末間の同期', 'syncs'], ['sync', 'いますぐ同期', 'syncnow'], ['gear', '設定', 'settings', ','],
  ...Object.entries(LOOKS).map(([k, [n]]) => ['layers', `景色: ${n}`, 'look:' + k]), ...SPACES.map(([k, n]) => ['window', `スペース: ${n}`, 'space:' + k]), ['window', 'タブを上に置く', 'pos:top'], ['window', 'タブを左に置く（縦タブ）', 'pos:left'], ['window', 'タブを下に置く', 'pos:bottom'], ['window', 'タブの位置を景色に合わせる', 'pos:auto']];
const jumpOf = k => { const j = S.jumps.find(x => x.k === k); return j ? [j.name, w => j.url.split('%s').join(encodeURIComponent(w))] : Object.hasOwn(JUMPS, k) ? [JUMPS[k][0], w => JUMPS[k][1] + encodeURIComponent(w)] : null; };
function lookup(q, all) {
  const k = q.trim().toLowerCase(), hit = (...s) => s.some(x => String(x).toLowerCase().includes(k)), out = [];
  if (!k) return all ? CMDS.map(c => ({ i: c[0], b: c[1], s: '操作', do: c[2] })) : [];
  const jump = /^(\S+)\s+(.+)$/.exec(q.trim()), to = jump && jumpOf(jump[1].toLowerCase()), num = calc(q), con = convert(q);
  const url = toUrl(q), direct = !url.startsWith(ENGINES[S.set.engine][1]);
  const first = { i: direct ? 'open' : 'search', b: q.trim(), s: direct ? '開く' : ENGINES[S.set.engine][0] + 'で検索', url };
  S.tabs.filter(t => t !== cur() && t.url && hit(t.title, t.url)).slice(0, 4).forEach(t => out.push({ i: 'window', b: t.title || t.url, s: 'タブ / ' + SPACES.find(s => s[0] === t.space)[1], tab: t.id }));
  const seen = new Set();
  S.marks.filter(m => hit(m.title, m.url)).slice(0, 3).forEach(m => { seen.add(m.url); out.push({ i: 'bookmark', b: m.title, s: hostOf(m.url), url: m.url }); });
  CMDS.filter(c => hit(c[1])).slice(0, all ? 8 : 4).forEach(c => out.push({ i: c[0], b: c[1], s: '操作', do: c[2] }));
  for (const h of S.history) { if (seen.size > 5) break; if (!seen.has(h.url) && hit(h.title, h.url)) { seen.add(h.url); out.push({ i: 'clock', b: h.title || h.url, s: hostOf(h.url), url: h.url }); } }
  S.notes.filter(n => hit(n.text)).slice(0, 2).forEach(n => out.push({ i: 'note', b: n.text.trim().split('\n').find(l => l.toLowerCase().includes(k)) || n.text, s: 'メモ', do: 'note:' + n.id }));
  S.todos.filter(x => !x.done && hit(x.s)).slice(0, 2).forEach(x => out.push({ i: 'check', b: x.s, s: 'やること' + (x.d ? '　' + Due.label(x.d) : ''), do: 'todo' }));
  Daily.find(q).slice(0, 4).forEach(x => out.push({ i: x.i, b: x.b, s: x.s, do: 'dopen:' + x.to }));
  return [...(num === null ? [] : [{ i: 'calc', b: '= ' + num.toLocaleString('ja-JP', { maximumFractionDigits: 10 }), s: '計算。選ぶと写します', copy: String(num) }]), ...(to ? [{ i: 'search', b: jump[2], s: to[0] + 'で探す', url: to[1](jump[2]) }] : []), first, ...(con ? [{ i: 'calc', b: `= ${con.v.toLocaleString('ja-JP', { maximumFractionDigits: 6 })} ${con.u}`, s: '換算。選ぶと写します', copy: String(con.v) }] : []), ...out].slice(0, 12);
}
function omni(box, { all = false, done = () => {} } = {}) {
  const inp = box.querySelector('input'), list = box.querySelector('.sug'); let items = [], sel = 0;
  const paint = () => { list.innerHTML = items.map((x, n) => `<button type="button" tabindex="-1" class="${n === sel ? 'sel' : ''}" data-n="${n}">${icon(x.i)}<b>${esc(x.b)}</b><small>${esc(x.s)}</small></button>`).join(''); list.querySelector('.sel')?.scrollIntoView({ block: 'nearest' }); };
  const upd = () => { items = lookup(inp.value, all); sel = 0; paint(); };
  const run = x => { if (!x) return; items = []; list.innerHTML = ''; inp.blur(); done(); if (x.copy) copy(x.copy); else if (x.tab) select(x.tab); else if (x.do) act(x.do); else go(x.url); };
  inp.addEventListener('input', upd); if (all) upd();
  inp.addEventListener('keydown', e => {
    if (e.isComposing) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (items.length) { sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; paint(); } }
    else if (e.key === 'Enter') { e.preventDefault(); if (inp.value.trim() || all) run(items[sel] || lookup(inp.value, all)[0]); }
    else if (e.key === 'Escape') { e.stopPropagation(); if (items.length && !all) { items = []; paint(); } else { inp.blur(); done(); if (!all) renderBar(); } }
  });
  inp.addEventListener('blur', () => setTimeout(() => { if (!all && document.activeElement !== inp) { items = []; list.innerHTML = ''; } }, 120));
  list.addEventListener('pointerdown', e => e.preventDefault());
  list.addEventListener('click', e => run(items[e.target.closest('button')?.dataset.n]));
}
const field = (id, ph, val = '', lead = 'search', tail = '') => `<div class="field">${icon(lead)}<input id="${id}" value="${esc(val)}" placeholder="${ph}" aria-label="${ph}" autocomplete="off" spellcheck="false">${tail}</div><div class="sug"></div>`;

/* ===== 描画 ===== */
const ib = (i, l, d, x = '') => `<button class="ib" data-do="${d}" title="${l}" aria-label="${l}" ${x}>${icon(i)}</button>`;
const spaceSeg = () => `<div class="seg" role="group" aria-label="スペース">${SPACES.slice(0, 3).map(([k, n]) => `<button data-do="space:${k}" aria-pressed="${k === S.space}">${n}</button>`).join('')}</div>`;
const spaceName = () => SPACES.find(s => s[0] === S.space)[1];
function renderTabs() {
  if (drag?.on) { drag.late = true; return; }
  const pos = body.dataset.tabs, a = cur(), focus = document.activeElement?.closest?.('.tab')?.dataset.id;
  const list = inSpace().map(t => `<div class="tab ${t === a ? 'on' : ''} ${t.sleep ? 'sleep' : ''} ${t.loading ? 'load' : ''} ${t.pin ? 'pin' : ''}" style="--c:${t.c}" data-id="${t.id}">${t.pin ? icon('tack') : '<i class="dot"></i>'}<button class="t" ${t === a ? 'aria-current="true"' : ''} title="${esc(t.title || '新しいタブ')}${t.sleep ? '（休止中）' : ''}">${esc(t.url ? t.title || hostOf(t.url) : '新しいタブ')}</button>${t.mute ? `<button class="x on" data-do="mute:${t.id}" aria-label="音を戻す" title="音を戻す">${icon('mute')}</button>` : ''}${t.every ? `<button class="x on" data-do="everyoff:${t.id}" aria-label="自動の読み直しをやめる" title="${t.every}分ごとに読み直しています。押すとやめます">${icon('timer')}</button>` : ''}<button class="x" data-close="${t.id}" aria-label="タブを閉じる">${icon('close')}</button></div>`).join('');
  const rb = (i, l, d, x = '') => `<button class="rb" data-do="${d}" title="${l}" aria-label="${l}" ${x}>${icon(i)}<span>${l}</span></button>`;
  $('#tabs').innerHTML = pos === 'left'
    ? `<div class="rb brand">${logo}<span class="wm">Ground</span></div>${rb('plus', '新しいタブ', 'new')}${rb('window', 'タブの一覧', 'wide', `aria-expanded="${S.wide}"`)}${rb('bookmark', 'ブックマーク', 'marks')}${rb('clock', '履歴', 'history')}<div class="side">${spaceSeg()}${list}</div>${rb('menu', 'メニュー', 'menu')}${rb('key', '金庫', 'vault')}`
    : pos === 'top' ? `<div class="lights" aria-hidden="true"><i></i><i></i><i></i></div><div class="list">${list}</div><div class="end">${ib('plus', '新しいタブ', 'new')}<button class="pill" data-do="menu" aria-label="スペース: ${spaceName()}">${spaceName()}</button>${ib('menu', 'メニュー', 'menu')}</div>`
    : `<div class="list">${list}</div>${ib('plus', '新しいタブ', 'new')}`;
  if (focus) $(`.tab[data-id="${focus}"] .t`)?.focus();
  if (pos !== 'left' || S.wide) $('.tab.on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
function renderBar() {
  const t = cur(); if (!t?.url || document.activeElement?.id === 'addr') return;
  const h = hostOf(t.url), rel = S.relaxed.includes(h) || !S.set.block, n = live.per.get(t.id) || (DEMO && h === 'library.example' && !rel ? 6 : 0), star = S.marks.some(m => m.url === t.url);
  $('#bar').innerHTML = `${ib('back', '戻る', 'back', can(-1) ? '' : 'disabled')}${ib('forward', '進む', 'forward', can(1) ? '' : 'disabled')}${ib('reload', '再読み込み', 'reload')}
    <div class="addr">${field('addr', '検索するか、アドレスを入力', t.url.replace(/^https:\/\//, '').replace(/^([^/]+)\/$/, '$1'), t.url.startsWith('https:') ? 'lock' : 'open', `${zoomOf(t) ? `<button class="zpill" data-do="zoom0" title="等倍に戻す" aria-label="拡大率 ${pct(zoomOf(t))}%。等倍に戻す">${pct(zoomOf(t))}%</button>` : ''}<button class="guard ${rel ? 'off' : ''}" data-do="site" aria-label="保護の状態">${icon('shield')}${rel ? '弱めています' : n}</button>`)}</div>
    ${ib('bookmark', star ? 'ブックマークから外す' : 'ブックマークに追加', 'star', star ? 'style="color:var(--mark)" aria-pressed="true"' : '')}${ib('key', '金庫から入力', 'fill')}${ib('tools', 'このページの道具', 'tools')}${body.dataset.tabs === 'top' ? '' : ib('menu', 'メニュー', 'menu')}${S.markBar ? markBar() : ''}`;
  $('#bar').classList.toggle('mb', S.markBar); fitMarks(); omni($('#bar .addr'));
  const a = $('#addr'); a.addEventListener('focus', () => { a.value = t.url; a.select(); }); a.addEventListener('blur', () => setTimeout(renderBar, 150));
}
function renderHome() {
  const L = S.look, pos = body.dataset.tabs, tiles = `<div class="tiles">${S.tiles.map((t, i) => `<button class="tile" data-do="tile:${i}"><span class="k">${art(t[0])}</span>${esc(t[1])}</button>`).join('')}</div>`, w = fmt(week());
  const head = pos === 'bottom' ? `<div class="head">${L === 'contour' ? `<span class="brand">${logo}<span class="wm">Ground</span></span>` : '<span class="brand"></span>'}${SPACES.slice(0, 3).map(([k, n]) => `<button class="sp" data-do="space:${k}" aria-pressed="${k === S.space}">${n}</button>`).join('')}${ib('menu', 'メニュー', 'menu')}</div>` : '';
  const f = ph => `<div class="find">${field('q', ph)}</div>`, hr = new Date().getHours();
  $('#home').innerHTML = head + (['strata', 'sea', 'mori'].includes(L)
    ? `${logo}<h1 class="wm">Ground</h1>${f('検索するか、アドレスを入力')}${tiles}<div class="foot"><button data-do="guard">今週、${w}件の追跡を止めました</button><button data-do="settings">利用状況の送信はオフ</button></div>`
    : L === 'dusk' || L === 'snow' ? `<h1 class="wm">Ground</h1><div class="date">${new Date().toLocaleDateString('ja-JP', { month: 'long', day: 'numeric' })} ${new Date().toLocaleDateString('ja-JP', { weekday: 'long' })}</div>${f('検索、タブ、履歴、操作を入力')}${tiles}<button class="note" data-do="guard"><span><b>${w}件</b><small>今週止めた追跡</small></span><em>詳しく見る</em></button>`
    : `<div class="in"><h1>${hr >= 18 || hr < 4 ? '今夜は、' : '今日は、'}<br>どこから始めますか。</h1>${f('検索するか、アドレスを入力')}${tiles}</div>`);
  $('#home .tiles').insertAdjacentHTML('afterend', todoHome()); omni($('#home .find'));
}
let drawn, homeKey;
function render() {
  const t = cur(), pos = S.pos === 'auto' ? (S.lookAuto ? 'top' : LOOKS[S.look][1]) : S.pos; // 時刻で変えるときは、タブの場所まで動かさない
  body.dataset.look = S.look; body.dataset.tabs = pos; body.dataset.mode = t?.url ? 'page' : 'home'; body.classList.toggle('wide', S.wide);
  if (drawn !== S.look) { drawn = S.look; Scenes.draw(S.look); $('#scene').classList.remove('enter'); void $('#scene').offsetWidth; $('#scene').classList.add('enter'); host?.call('overlay', { strata: '#F3EADC', dusk: '#26354D', contour: '#18211D', sea: '#D9E6E4', snow: '#1C2740', mori: '#E4EADB' }[S.look], S.look === 'mori' ? '#20301F' : S.look === 'sea' ? '#17343B' : S.look === 'strata' ? '#2B1C16' : '#F1ECE0'); }
  const k = [S.look, pos, S.space, week(), JSON.stringify(S.tiles), S.todoHome && JSON.stringify([S.todos, S.days, day()]), t?.url ? 1 : t?.id].join(); if (k !== homeKey) { homeKey = k; renderHome(); }
  Season.set(S.season, S.look); renderTabs(); renderBar();
  if (live.find && live.find.id !== t?.id) findClose();
  const two = pair(); $('#views').classList.toggle('split', !!two);
  for (const e of $('#views').children) { const x = (two || [t]).find(y => y?.id === e.id.slice(2)); e.classList.toggle('show', !!x && (e.id[0] === 'e' || !x.error)); e.classList.toggle('rt', !!two && x === two[1]); e.classList.toggle('now', !!two && x === t); }
  save();
}

/* ===== 教える情報 ===== */
const KINDS = {
  geolocation: ['pin', '位置情報', 'いまいる場所'], camera: ['camera', 'カメラ', '映像'], mic: ['sound', 'マイク', '音声'], notifications: ['mail', '通知', 'サイトからのお知らせ'], clipboard: ['copy', 'クリップボード', '写した文字や画像の読み取り'], midi: ['tools', 'MIDI機器', 'つないだ楽器'],
  referrer: ['back', '来た元のアドレス', '別のサイトへ移るとき、どのサイトから来たかを伝える'], device: ['window', '端末の特徴', 'CPU、メモリ、電池、画像処理装置、使う言語の一覧'], cookie3: ['layers', '第三者のCookie', 'ページに埋め込まれた別の会社が、あなたを見分ける印'], keep: ['clock', 'サイトが残すデータ', 'ログイン状態や設定。教えない場合は、そのサイトのタブを閉じると消す'],
};
const ASKS = ['geolocation', 'camera', 'mic', 'notifications', 'clipboard', 'midi'], DEFS = { geolocation: 'ask', camera: 'ask', mic: 'ask', notifications: 'ask', clipboard: 'ask', midi: 'ask', referrer: 'allow', device: 'allow', cookie3: 'deny', keep: 'allow' };
const STRICT = { geolocation: 'deny', camera: 'deny', mic: 'deny', notifications: 'deny', clipboard: 'deny', midi: 'deny', referrer: 'deny', device: 'deny' };
const PLACES = [['東京駅', 35.6812, 139.7671], ['札幌駅', 43.0687, 141.3508], ['仙台駅', 38.2601, 140.8824], ['名古屋駅', 35.1709, 136.8815], ['大阪駅', 34.7025, 135.4959], ['広島駅', 34.3976, 132.4757], ['博多駅', 33.5897, 130.4207], ['沖縄県庁', 26.2124, 127.6809]].map(([name, lat, lon]) => ({ name, lat, lon }));
let placeOwn = false;
const kindNames = l => l.map(k => KINDS[k][1]).join('と'), wordOf = (k, v) => k === 'keep' ? { allow: '残す', deny: '閉じたら消す' }[v] : ASKS.includes(k) && k !== 'geolocation' ? { ask: 'たずねる', allow: '許可する', deny: '断る' }[v] : { ask: 'たずねる', allow: '教える', deny: '教えない' }[v];
const setPerm = (h, k, v) => { const o = Object.hasOwn(S.perm, h) ? S.perm[h] : {}; if (v === 'follow') delete o[k]; else o[k] = v; if (Object.keys(o).length) S.perm[h] = o; else delete S.perm[h]; };
const allOf = k => S.permAll[k] || DEFS[k];
const permSel = (h, k) => { const now = h ? (Object.hasOwn(S.perm, h) && S.perm[h][k]) || 'follow' : allOf(k), o = h ? [['follow', `全体: ${wordOf(k, allOf(k))}`], ['allow', wordOf(k, 'allow')], ['deny', wordOf(k, 'deny')]] : (ASKS.includes(k) ? ['ask', 'deny'] : ['allow', 'deny']).map(v => [v, wordOf(k, v)]); return `<select data-perm="${esc(h)}|${k}" aria-label="${KINDS[k][1]}" class="${now === 'deny' ? 'no' : now === 'allow' && h ? 'yes' : ''}">${o.map(([v, l]) => `<option value="${v}" ${v === now ? 'selected' : ''}>${l}</option>`).join('')}</select>`; };
const sitePerm = h => `<h2 style="margin-top:16px">このサイトに教える情報</h2><div class="perms">${Object.keys(KINDS).map(k => `<div>${icon(KINDS[k][0])}<span>${KINDS[k][1]}</span>${permSel(h, k)}</div>`).join('')}</div><button class="mi" data-do="privacy">${icon('person')}全体の設定と記録を見る</button>${S.hide[hostOf('http://' + h)]?.length ? `<button class="mi" data-do="unhide">${icon('erase')}隠した部品を1つ戻す</button><button class="mi" data-do="unhide:all">${icon('reload')}隠した${S.hide[hostOf('http://' + h)].length}件をすべて戻す</button>` : ''}`;
/* ===== あとで読む、束、集中、QR、控え ===== */
// 本文は大きくなるので、設定とは別の入れ物（IndexedDB）に置く
const reads = (op, v) => new Promise((ok, ng) => { const o = indexedDB.open('ground-reads', 1); o.onupgradeneeded = () => o.result.createObjectStore('r', { keyPath: 'id' }); o.onerror = () => ng(o.error); o.onsuccess = () => { const db = o.result, x = db.transaction('r', /put|delete/.test(op) ? 'readwrite' : 'readonly'), q = x.objectStore('r')[op](...(v === undefined ? [] : [v])); x.oncomplete = () => { db.close(); ok(q.result); }; x.onerror = x.onabort = () => { db.close(); ng(x.error); }; }; });
async function readsHtml() {
  const l = (await reads('getAll')).sort((a, b) => b.t - a.t), len = r => r.blocks.reduce((a, b) => a + b.s.length, 0);
  return `<h2>あとで読む</h2><p>${l.length ? `${l.length}件。本文をこの端末に残しているので、電波がなくても読めます。写真は入りません。` : 'まだありません。記事を開いて、工具のボタンから「あとで読む」を選ぶと入ります。'}</p>${cur()?.url && S.space !== 'private' ? `<div class="acts"><button class="btn" data-do="keep">${icon('plus')}いまのページを入れる</button></div>` : ''}<div class="cards big2">${l.map(r => `<div class="card"><button data-do="readopen:${esc(r.id)}"><b>${esc(r.title)}</b><span>${esc(r.blocks.find(b => b.k === 'p')?.s.slice(0, 120) || '')}</span><small>${esc(hostOf(r.url))}　約${Math.max(1, Math.round(len(r) / 550))}分</small></button>${ib('trash', '削除', 'readdel:' + esc(r.id))}</div>`).join('')}</div>`;
}
const setsHtml = () => `<h2>タブの束</h2><p>開いているタブをまとめて残し、あとでまとめて開きます。</p><div class="acts"><button class="btn" data-do="setnew">${icon('stack')}いまのタブを束にする</button></div>${S.sets.map(s => `<div class="row"><div><b>${esc(s.name)}</b><small>${s.tabs.length}件　${when(s.t)}　${esc([...new Set(s.tabs.map(t => hostOf(t.url)))].slice(0, 4).join('、'))}</small></div><button class="btn q" data-do="setopen:${s.id}">開く</button>${ib('trash', '削除', 'setdel:' + s.id)}</div>`).join('')}`;
const focusSites = t => [...new Set(t.split(/[\s,、]+/).map(x => x.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/[/?#:].*$/, '').replace(/^www\./, '')).filter(x => /^[^.\s]+(\.[^.\s]+)+$/.test(x)))].slice(0, 100);
const focusOn = () => S.focus.until > Date.now(), focusHit = u => { const h = hostOf(u); return focusOn() && S.focus.sites.some(s => h === s || h.endsWith('.' + s)); };
const clockAt = t => new Date(t).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' }), leftText = () => { const s = Math.max(0, Math.ceil((S.focus.until - Date.now()) / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
function focusHtml() {
  if (focusOn()) return `<h2>集中しています</h2><div class="fbox">${pile((Date.now() - S.focus.from) / (S.focus.until - S.focus.from))}<div class="fleft"><b id="fleft">${leftText()}</b><small>${clockAt(S.focus.until)}まで</small></div></div><p>開かないサイト: ${S.focus.sites.map(esc).join('、')}</p><div class="acts"><button class="btn q" data-do="focusend">いま終える</button></div>`;
  return `<h2>集中する</h2><p>決めた時間のあいだ、気が散るサイトを開かないようにします。時間が過ぎると地層が積もります。</p>${DEMO ? '<p>体験版では、時計と絵だけを試せます。</p>' : ''}<div class="seg" role="group" aria-label="時間" style="max-width:420px">${[15, 25, 45, 60, 90].map(m => `<button data-do="focusmin:${m}" aria-pressed="${S.focus.min === m}">${m}分</button>`).join('')}</div><label class="flabel" for="fs">開かないサイト（1行に1つ）</label><textarea id="fs" class="in1 farea" spellcheck="false" placeholder="youtube.com">${esc(S.focus.sites.join('\n'))}</textarea><div class="acts"><button class="btn" data-do="focusgo">${icon('focus')}始める</button></div>`;
}
let focusT;
function endFocus(done) { clearInterval(focusT); $('#focus').hidden = true; if (sheetNow === 'focus') again(); for (const t of S.tabs) if (t.danger?.kind === 'focus') { const u = t.danger.url; t.danger = t.error = null; document.getElementById('e-' + t.id)?.remove(); if (t === cur()) { t.url = u; mount(t, true); } else t.sleep = true; } save(); render(); if (done) toast('集中する時間が終わりました。おつかれさまでした'); }
function tickFocus() { clearInterval(focusT); const f = () => { if (!focusOn()) return endFocus(true); const b = $('#focus'); b.hidden = false; b.innerHTML = `${icon('focus')}集中　あと${leftText()}`; const l = $('#fleft'); if (l) { l.textContent = leftText(); $('.pile').outerHTML = pile((Date.now() - S.focus.from) / (S.focus.until - S.focus.from)); } }; f(); if (focusOn()) focusT = setInterval(f, 1000); }
function qrPop() {
  const u = cur().url, q = qrcode(0, 'M'); try { q.addData(encodeURI(decodeURI(u))); q.make(); } catch { try { const z = qrcode(0, 'L'); z.addData(u); z.make(); return showQr(z, u); } catch { return toast('アドレスが長すぎて、QRにできませんでした'); } } showQr(q, u);
}
function showQr(q, u) { const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + 4} ${y + 4}h1v1h-1z`; pop($('[data-do=tools]'), `<h2>電話へ渡す</h2><p>電話のカメラで読むと、同じページが開きます。</p><svg class="qr" viewBox="0 0 ${n + 8} ${n + 8}" role="img" aria-label="このページのQRコード" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n + 8}v${n + 8}H0z"/><path fill="#2B1C16" d="${d}"/></svg><p class="cut" style="margin-top:10px">${esc(u)}</p>`); }
// 控えの中身は、形を確かめたものだけを足す。許可や保護の設定は受け取らない
function restore(txt) {
  let b; try { b = JSON.parse(txt); } catch { return null; } if (b?.kind !== 'ground-backup' || b.v !== 1) return null;
  const arr = x => Array.isArray(x) ? x.slice(0, 20000) : [], web = u => typeof u === 'string' && /^https?:\/\//i.test(u), str = (x, n) => typeof x === 'string' ? x.slice(0, n) : '', num = x => Number.isFinite(x) ? x : Date.now();
  const have = new Set(S.marks.map(m => m.url)), m = arr(b.marks).filter(x => web(x?.url) && !have.has(x.url) && have.add(x.url)).map(x => ({ url: x.url, title: str(x.title, 300), t: Date.now(), ...(str(x.f, 30).trim() && { f: str(x.f, 30).trim() }) })); S.marks.push(...m); m.forEach(x => { delete S.dead[x.url]; });
  const same = new Set(S.notes.map(n => n.text + '\n' + n.url)), n = arr(b.notes).filter(x => typeof x?.text === 'string' && !same.has(x.text + '\n' + (web(x.url) ? x.url : ''))).map(x => ({ id: uid(), text: x.text.slice(0, 1e5), url: web(x.url) ? x.url : '', title: str(x.title, 300), t: num(x.t) })); S.notes.push(...n);
  const key = s => JSON.stringify(s.tabs.map(t => t.url)), had = new Set(S.sets.map(key)), s = arr(b.sets).map(x => ({ id: uid(), name: str(x?.name, 80) || '名前のない束', tabs: arr(x?.tabs).filter(t => web(t?.url)).slice(0, 200).map(t => ({ url: t.url, title: str(t.title, 300) })), t: num(x?.t) })).filter(x => x.tabs.length && !had.has(key(x))); S.sets.push(...s);
  Days.merge(S.days, b.days, uid); Daily.merge(S.daily, b.daily, uid);
  const td = new Set(S.todos.map(x => x.s)); S.todos.push(...arr(b.todos).filter(x => typeof x?.s === 'string' && x.s.trim() && !td.has(x.s) && td.add(x.s)).slice(0, 2000).map(x => ({ id: uid(), s: x.s.slice(0, 200), done: x.done === true, t: num(x.t), ...Due.keep(x) })));
  for (const j of arr(b.jumps).slice(0, 200)) if (typeof j?.k === 'string' && /^\S{1,12}$/.test(j.k) && web(j.url) && j.url.includes('%s') && !jumpOf(j.k)) S.jumps.push({ k: j.k, name: str(j.name, 30) || hostOf(j.url), url: j.url });
  if (arr(b.tiles).length === 6 && b.tiles.every(t => Array.isArray(t) && t.length === 3 && t.every(x => typeof x === 'string') && web(t[2]) && Object.hasOwn(ICONS, t[0]))) S.tiles = b.tiles.map(t => [t[0], t[1].slice(0, 12), t[2]]);
  if (typeof b.look === 'string' && Object.hasOwn(LOOKS, b.look)) S[S.lookAuto ? 'lookKept' : 'look'] = b.look; if (['auto', 'top', 'left', 'bottom'].includes(b.pos)) S.pos = b.pos;
  if (!focusOn() && !S.focus.sites.length) S.focus.sites = focusSites(arr(b.focusSites).filter(x => typeof x === 'string').join('\n')); save(); return [m.length, n.length, s.length];
}
function byTime() { if (!S.lookAuto) return; const h = new Date().getHours(), l = h >= 5 && h < 16 ? 'strata' : h >= 16 && h < 19 ? 'dusk' : 'contour'; if (l !== S.look) { S.look = l; render(); } }
setInterval(() => { byTime(); paintWarm(); }, 60000);

/* ===== 線、隠した部品、見張り、休む、振り返り ===== */
const lineKey = u => (u || '').split('#')[0]; let lineGo = null;
const LINE_CSS = '::highlight(ground-a){background-color:#F6D27A;color:#2B1C16}::highlight(ground-b){background-color:#F0B49A;color:#2B1C16}::highlight(ground-c){background-color:#A9D3CC;color:#2B1C16}';
async function paintLines(t, fresh) {
  const v = view(t), k = lineKey(t.url), p = t.space !== 'private' && Object.hasOwn(S.lines, k) ? S.lines[k] : null; if (!v || (!p && !t.lined)) return; t.lined = !!p; const list = p ? p.l : [], jump = list.some(x => x.id === lineGo) ? lineGo : null;
  if (DEMO) { pageMarks('paint', v.querySelector('.pg') || v, { list, go: jump }); if (jump) lineGo = null; return; }
  try { if (fresh) await v.insertCSS(LINE_CSS); else if (p && !t.lineCss) await v.insertCSS(LINE_CSS); t.lineCss = true; } catch {}
  // 本文があとから現れるページのため、見つからなければ少し待ってもう一度探す
  for (const wait of [0, 900, 2500]) { if (wait) await new Promise(r => setTimeout(r, wait)); if (lineKey(t.url) !== k || !view(t)) return; const n = await host.call('page.marks', t.wc, list, jump).catch(() => 0); if (n >= list.length) break; } if (jump) lineGo = null;
}
async function paintHide(t) { const v = view(t); if (!v || DEMO) return; const l = t.space !== 'private' && S.hide[hostOf(t.url)] || []; try { if (t.hideKey) { const k = t.hideKey; t.hideKey = null; await v.removeInsertedCSS(k); } if (l.length) t.hideKey = await v.insertCSS(l.map(x => x.q + '{display:none!important}').join('\n')); } catch {} }
const linesHtml = () => { const ks = Object.keys(S.lines).sort((a, b) => S.lines[b].l.at(-1).t - S.lines[a].l.at(-1).t); return `<h2>線を引いたところ</h2><p>${ks.length ? '文を押すと、ページのその場所が開きます。左の色を押すと色が変わります。' : 'まだありません。ページの文字を選んで、右クリックから「線を引く」を選ぶと、ここに集まります。'}この端末にだけ残ります。</p>${ks.map(k => `<section class="lset"><header><div><b>${esc(S.lines[k].title || hostOf(k))}</b><small>${esc(hostOf(k))}</small></div>${ib('copy', 'まとめて写す', 'linecopy:' + esc(k))}</header>${S.lines[k].l.map(x => `<div class="lq ${x.c}"><button class="lc" data-do="markc:${x.id}" data-u="${esc(k)}" aria-label="色を変える"></button><button class="lt" data-do="linego:${x.id}" data-u="${esc(k)}">${esc(x.s.replace(/\s+/g, ' ').slice(0, 300))}</button><button class="ib" data-do="linedel:${x.id}" data-u="${esc(k)}" aria-label="消す">${icon('trash')}</button></div>`).join('')}</section>`).join('')}`; };
// 見張り。Groundを開いている間だけ、自分で選んだページを見に行く
async function look(w) {
  w.at = Date.now(); try { const r = await host.call('watch.get', 'persist:space-' + w.space, w.url, w.marks); if (r.chars < 60) throw 0; w.err = false; if (r.added.length || r.gone) { w.news = { t: Date.now(), added: r.added, gone: r.gone }; w.marks = r.marks; save(); return true; } } catch { w.err = true; } save(); return false;
}
let looking = false; if (host) setInterval(async () => { if (looking || !navigator.onLine) return; looking = true; for (const w of [...S.watch]) if (Date.now() - w.at >= w.every * 6e4 && S.watch.includes(w) && await look(w)) { host.call('watch.tell', w.id, w.title); toast(`変わりました: ${w.title}`); if (sheetNow === 'watch') again(); } looking = false; }, 60000);
const watchHtml = () => `<h2>見張り</h2><p>選んだページの文字が変わったら知らせます。Groundを開いている間だけ確かめます。</p>${DEMO ? '<p>体験版では見本を表示しています。</p>' : cur()?.url && S.space !== 'private' ? `<div class="acts"><button class="btn" data-do="watchadd">${icon('plus')}いまのページを見張る</button></div>` : ''}${S.watch.map(w => `<div class="wrow ${w.news ? 'new' : ''}"><div class="row"><div><b>${esc(w.title)}</b><small>${esc(hostOf(w.url))}　${w.err ? '確かめられませんでした' : '確かめた時刻'} ${when(w.at)}</small></div><select data-every="${w.id}" aria-label="確かめる間隔">${[[30, '30分ごと'], [60, '1時間ごと'], [360, '6時間ごと'], [1440, '1日ごと']].map(([v, l]) => `<option value="${v}" ${v === w.every ? 'selected' : ''}>${l}</option>`).join('')}</select><button class="btn q" data-do="watchopen:${w.id}">開く</button><button class="btn q" data-do="watchnow:${w.id}">いま確かめる</button>${ib('trash', 'やめる', 'watchdel:' + w.id)}</div>${w.news ? `<div class="wnew"><small>${when(w.news.t)} に変わりました</small>${w.news.added.map(x => `<p>${esc(x)}</p>`).join('') || `<p>${w.news.gone}か所の文字が消えました</p>`}</div>` : ''}</div>`).join('')}`;
/* 休む */
const isNight = () => { const h = new Date().getHours(); return h >= 19 || h < 5; };
function paintWarm() { const e = $('#warm'); e.hidden = !S.warm || (S.warmNight && !isNight()); e.style.background = ['', '#FFE3BE', '#FFCB93'][S.warm] || ''; }
function toneChip() { const e = $('#tone'); e.hidden = !Sound.kind; if (Sound.kind) { e.innerHTML = `${icon('rest')}${Sound.names}の音　止める`; } }
let stm = 0; document.addEventListener('sound-end', () => { stm = 0; toneChip(); if (sheetNow === 'rest') again(); });
const restHtml = () => `<h2>休む</h2><h3 style="margin-top:14px">背景の音</h3><div class="tones">${Object.entries(TONES).map(([k, [n, , svg]]) => `<button data-do="tone:${k}" aria-pressed="${Sound.has(k)}"><svg viewBox="0 0 200 110" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${svg}</svg><span><b>${n}</b><small>${Sound.has(k) ? '流れています' : ''}</small></span></button>`).join('')}</div><div class="row mixr"><div><b>音を重ねる</b><small style="white-space:normal">雨と焚き火など、3つまで一緒に流せます</small></div><button class="sw" role="switch" aria-checked="${Sound.mix}" aria-label="音を重ねる" data-do="tonemix"></button></div><label class="vol" for="vol">${icon('sound')}音の大きさ<input type="range" id="vol" min="5" max="100" value="${S.vol}"></label>${Sound.kind ? `<div class="stm"><span>${icon('timer')}${Sound.until ? `${clockAt(Sound.until)}に止まります` : '自動で止める'}</span><div class="seg" role="group" aria-label="自動で止めるまでの時間">${[[0, 'なし'], [15, '15分'], [30, '30分'], [60, '60分']].map(([v, n]) => `<button data-do="stimer:${v}" aria-pressed="${stm === v}">${n}</button>`).join('')}</div></div>` : ''}${Breath.card(S.breath)}${Puzzle.html()}
  <h3>暖かい色</h3><p>画面全体を、夜の明かりに近い色にします。</p><div class="seg" role="group" aria-label="暖かい色" style="max-width:320px">${['切', '弱め', '強め'].map((l, i) => `<button data-do="warm:${i}" aria-pressed="${S.warm === i}">${l}</button>`).join('')}</div><div class="row" style="margin-top:8px"><div><b>夜だけにする</b><small>19時から翌朝5時まで</small></div><button class="sw" role="switch" aria-checked="${S.warmNight}" aria-label="夜だけにする" data-do="warmnight"></button></div>`;
/* 振り返り */
if (host) setInterval(async () => { const t = cur(); if (!S.timeOn || !t?.url || t.space === 'private' || t.error || !await host.call('here')) return; const d = S.time[day()] ||= {}, h = hostOf(t.url); d[h] = (d[h] || 0) + 15; const ks = Object.keys(S.time).sort(); while (ks.length > 28) delete S.time[ks.shift()]; save(); }, 15000);
const dur = s => s < 60 ? '1分未満' : s < 3600 ? `${Math.round(s / 60)}分` : `${Math.floor(s / 3600)}時間${Math.round(s % 3600 / 60) ? Math.round(s % 3600 / 60) + '分' : ''}`;
function weekHtml() {
  const ds = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return [d, S.time[day(d)] || {}]; }), sum = {}; for (const [, o] of ds) for (const h in o) sum[h] = (sum[h] || 0) + o[h];
  const all = Object.entries(sum).sort((a, b) => b[1] - a[1]), top = all.slice(0, 4).map(x => x[0]), total = all.reduce((a, x) => a + x[1], 0), rest = total - top.reduce((a, h) => a + sum[h], 0), tot = o => Object.values(o).reduce((a, b) => a + b, 0), mx = Math.max(...ds.map(x => tot(x[1])), 1), step = [600, 1800, 3600, 7200, 14400, 21600].find(s => mx / s <= 3.2) || 28800, H = Math.ceil(mx / step) * step;
  const head = `<h2>振り返り</h2><p>この端末の中だけで数えます。どこにも送りません。「記録しない」スペースは数えません。</p>${DEMO ? '<p>下の時間は見本です。</p>' : ''}<div class="row"><div><b>見ていた時間を数える</b><small style="white-space:normal">Groundを前に出して使っている間だけ数えます。28日で消えます</small></div><button class="sw" role="switch" aria-checked="${S.timeOn}" aria-label="見ていた時間を数える" data-do="timeon"></button></div>`;
  if (!total) return head + `<p>${S.timeOn ? '数え始めました。しばらく使うと、ここに地層が積もります。' : '上のスイッチを入れると、1週間のうちどこで時間を使ったかが見えます。'}</p>`;
  const seg = (o, d) => { const l = [...top.map((h, i) => [h, o[h] || 0, i + 1]), ['そのほか', tot(o) - top.reduce((a, h) => a + (o[h] || 0), 0), 0]].filter(x => x[1] > 0); return l.map(([n, s, i]) => `<i class="s${i}" style="flex:${s} 0 0" title="${d.getMonth() + 1}月${d.getDate()}日　${esc(n)}　${dur(s)}"></i>`).reverse().join(''); };
  return head + `<div class="big">${dur(total)}<small>　この7日間</small></div><div class="wk" role="img" aria-label="${ds.map(([d, o]) => `${d.getMonth() + 1}月${d.getDate()}日 ${dur(tot(o))}`).join('、')}"><div class="wg">${Array.from({ length: H / step + 1 }, (_, i) => `<span style="bottom:${i * step / H * 100}%">${i ? dur(i * step) : ''}</span>`).join('')}</div>${ds.map(([d, o]) => `<div class="wd"><div class="wb" style="height:calc((100% - 28px) * ${(tot(o) / H).toFixed(4)})">${seg(o, d)}</div><em>${day(d) === day() ? '今日' : '日月火水木金土'[d.getDay()]}</em></div>`).join('')}</div>
  <div class="wl">${[...top.map((h, i) => [h, sum[h], i + 1]), ...(rest > 0 ? [[`そのほか ${all.length - 4}件`, rest, 0]] : [])].map(([n, s, i]) => `<div class="row"><i class="s${i}"></i><div><b>${esc(n)}</b></div><small>${dur(s)}</small></div>`).join('')}</div><div class="acts"><button class="btn q" data-do="timeclear">記録を消す</button></div>`;
}

const placeText = () => S.place ? S.place.name : '端末の位置';
function privacyHtml() {
  const row = k => `<div class="row">${icon(KINDS[k][0])}<div><b>${KINDS[k][1]}</b><small style="white-space:normal">${KINDS[k][2]}</small></div>${permSel('', k)}</div>`, sites = Object.keys(S.perm).sort(), strict = Object.entries(STRICT).every(([k, v]) => S.permAll[k] === v), plain = !Object.keys(S.permAll).length, i = PLACES.findIndex(p => p.name === S.place?.name);
  return `<div class="set"><h2>教える情報</h2><p>サイトがあなたの情報に触れてよいかを決めます。ここは全体の決まりです。サイトごとの設定があれば、そちらを優先します。</p>${DEMO ? '<p>体験版では設定の画面だけを試せます。デスクトップ版で実際に働きます。</p>' : ''}
  <div class="seg" role="group" aria-label="まとめて選ぶ" style="max-width:340px"><button data-do="pmode:plain" aria-pressed="${plain}">ふつう</button><button data-do="pmode:strict" aria-pressed="${strict}">きびしい</button></div>
  <h3>サイトが求めてきたとき</h3>${ASKS.map(row).join('')}
  <h3>教える位置</h3><div class="row">${icon('pin')}<div><b>${placeOwn ? '自分で入れる' : esc(placeText())}</b><small style="white-space:normal">${S.place && !placeOwn ? '許可したサイトにも本当の場所は伝わらず、この場所を教えます' : placeOwn ? '緯度と経度を入れてください' : '端末から位置を得られないことがあります。その場合は場所を選んでください'}</small></div><select data-place aria-label="教える位置"><option value="os" ${!S.place && !placeOwn ? 'selected' : ''}>端末の位置</option>${PLACES.map((p, n) => `<option value="${n}" ${n === i && !placeOwn ? 'selected' : ''}>${p.name}</option>`).join('')}<option value="own" ${placeOwn || (S.place && i < 0) ? 'selected' : ''}>自分で入れる</option></select></div>
  ${placeOwn || (S.place && i < 0) ? `<form class="form" data-form="place" style="margin-top:12px"><div class="duo"><label for="pl-a">緯度<input class="in1" id="pl-a" inputmode="decimal" autocomplete="off" value="${i < 0 && S.place ? S.place.lat : ''}" placeholder="35.68"></label><label for="pl-o">経度<input class="in1" id="pl-o" inputmode="decimal" autocomplete="off" value="${i < 0 && S.place ? S.place.lon : ''}" placeholder="139.76"></label></div><div class="err" role="alert"></div><button class="btn">この場所にする</button></form>` : ''}
  <h3>開くだけで伝わるもの</h3>${['referrer', 'device', 'cookie3', 'keep'].map(row).join('')}
  <h3>サイトごとの設定</h3>${sites.length ? sites.map(h => `<div class="row"><div><b>${esc(h)}</b><small style="white-space:normal">${Object.entries(S.perm[h]).filter(([k]) => KINDS[k]).map(([k, v]) => `${KINDS[k][1]}: ${wordOf(k, v)}`).join('、')}</small></div><button class="btn q" data-do="pdel:${esc(h)}">全体に戻す</button></div>`).join('') : '<p>まだありません。ページを開いて、アドレス欄の盾のボタンから決められます。</p>'}
  <h3>サイトが求めた記録</h3>${S.asked.length ? S.asked.slice(0, 40).map(x => `<div class="row"><div><b>${esc(x.host)}</b><small>${kindNames(x.kinds.filter(k => KINDS[k]))}　${when(x.t)}</small></div><small class="res ${x.ok ? '' : 'no'}">${x.ok ? '許可した' : '断った'}${x.how === 'auto' ? '（設定）' : x.how === 'once' ? '（今回だけ）' : ''}</small></div>`).join('') + '<div class="acts"><button class="btn q" data-do="pclear">記録を消す</button></div>' : '<p>まだありません。「記録しない」スペースの分は残しません。</p>'}</div>`;
}
function showAsk() {
  const q = live.asks[0], el = $('#ask'); delete el.dataset.ref; if (!q) { el.hidden = true; return; }
  el.innerHTML = `<div><b>${esc(q.host)}</b>${q.page && q.page !== q.host ? `<small>${esc(q.page)} に埋め込まれています</small>` : ''}<br>${kindNames(q.kinds)}の利用を求めています${q.kinds.includes('geolocation') && S.place ? `<small>教える位置: ${esc(placeText())}</small>` : ''}</div><button class="btn q" data-do="deny:${q.id}">断る</button><button class="btn q" data-do="once:${q.id}">今回だけ</button>${q.private ? '' : `<button class="btn" data-do="allow:${q.id}">いつも許可</button>`}`; el.hidden = false;
}
const sweep = (space, url) => { if (host && /^https?:/.test(url || '') && space !== 'private') host.call('site.sweep', 'persist:space-' + space, url, S.tabs.filter(t => t.space === space).map(t => t.url)).catch(() => {}); };

/* ===== ページの道具 ===== */
const pair = () => { const t = cur(); if (!live.pair?.includes(t?.id) || innerWidth <= 760) return null; const l = live.pair.map(i => S.tabs.find(x => x.id === i)); return l.every(x => x?.url && x.space === S.space) ? l : null; };
function beside(b) { const a = cur(); if (!a?.url || !b?.url || a === b) return; if (innerWidth <= 760) { toast('窓の幅を広げると並べられます'); return; } live.pair = [a.id, b.id]; b.sleep = false; b.used = Date.now(); mount(b); render(); }
const isDark = t => S.dark.includes(hostOf(t?.url));
const DARK = 'html{background:#fff!important;filter:invert(.91) hue-rotate(180deg)!important}img,video,canvas,iframe,embed,object,svg image,[style*="background-image"]{filter:invert(1) hue-rotate(180deg)!important}';
async function paintDark(t) { const v = view(t); if (!v) return; if (DEMO) return v.classList.toggle('dark', isDark(t)); try { if (isDark(t) && !t.darkKey) t.darkKey = await v.insertCSS(DARK); else if (!isDark(t) && t.darkKey) { const k = t.darkKey; t.darkKey = null; await v.removeInsertedCSS(k); } } catch {} }

let talk = null; // 読み上げ中の印
function hush() { if (!talk) return; talk = null; speechSynthesis.cancel(); document.querySelectorAll('.reader .say').forEach(e => e.classList.remove('say')); document.querySelectorAll('.reader [data-do=speak]').forEach(b => { b.innerHTML = icon('sound') + '読み上げる'; }); }
function closeReader(t) { const e = t && document.getElementById('r-' + t.id); if (!e) return; if (talk?.el === e) hush(); e.remove(); }
async function article(t) {
  let r; if (DEMO) { const p = view(t)?.querySelector('.pg'); r = p && readPage(p); } else r = await host.call('page.read', t.wc);
  if ((r?.blocks.reduce((a, b) => a + b.s.length, 0) || 0) < 80) { toast('このページからは本文を見つけられませんでした'); return null; } return r;
}
async function openReader(t) {
  const r = await article(t); if (!r) return;
  closeReader(t); const e = document.createElement('div'); e.id = 'r-' + t.id; e.className = 'reader'; e.style.setProperty('--rs', S.readSize + 'px');
  e.innerHTML = readerHtml(r, t.url, 'reader', '元の表示'); $('#views').append(e); render();
}
function readerHtml(r, url, back, label) {
  const n = r.blocks.reduce((a, b) => a + b.s.length, 0); let li = false; const html = r.blocks.map(b => { const x = esc(b.s).replace(/\n/g, '<br>'), open = b.k === 'li' && !li ? '<ul>' : b.k !== 'li' && li ? '</ul>' : ''; li = b.k === 'li'; return open + (b.k === 'q' ? `<blockquote data-s>${x}</blockquote>` : b.k === 'pre' ? `<pre>${esc(b.s)}</pre>` : `<${b.k} data-s>${x}</${b.k}>`); }).join('') + (li ? '</ul>' : '');
  return `<div class="rtools"><button class="btn q" data-do="${back}">${icon('back')}${label}</button><span></span><button class="ib" data-do="rsize:-1" aria-label="文字を小さく" title="文字を小さく" style="font-size:13px">あ</button><button class="ib" data-do="rsize:1" aria-label="文字を大きく" title="文字を大きく" style="font-size:21px">あ</button><button class="btn q" data-do="speak">${icon('sound')}読み上げる</button></div><article><small>${esc(hostOf(url))}　約${Math.max(1, Math.round(n / 550))}分</small><h1>${esc(r.title)}</h1>${html}</article>`;
}
async function speak() {
  const el = $('#saved').hidden ? document.getElementById('r-' + cur()?.id) : $('#saved'); if (!el) return; if (talk) return hush();
  if (!speechSynthesis.getVoices().length) await new Promise(r => { speechSynthesis.addEventListener('voiceschanged', r, { once: true }); setTimeout(r, 900); });
  // 声の提供元へ文章を送らないよう、端末の中の声だけを使う
  const all = speechSynthesis.getVoices().filter(v => v.localService), parts = [...el.querySelectorAll('[data-s]')], ja = /[\u3040-\u30ff]/.test(el.textContent), voice = all.find(v => v.lang.replace('_', '-').startsWith(ja ? 'ja' : (navigator.language || 'en').slice(0, 2))) || (ja ? null : all[0]);
  if (!voice) { toast('この端末に、使える読み上げの声がありません'); return; }
  const me = talk = { el }; el.querySelector('[data-do=speak]').innerHTML = icon('stop') + '止める';
  const next = i => { if (talk !== me) return; parts[i - 1]?.classList.remove('say'); if (i >= parts.length) return hush(); const p = parts[i], bits = p.innerText.match(/[^。！？.!?\n]{1,180}[。！？.!?\n]*/g) || []; p.classList.add('say'); p.scrollIntoView({ block: 'center', behavior: 'smooth' }); const say = k => { if (talk !== me) return; if (k >= bits.length) return next(i + 1); const u = new SpeechSynthesisUtterance(bits[k]); u.voice = voice; u.lang = voice.lang; u.onend = () => say(k + 1); u.onerror = () => { if (talk === me) hush(); }; speechSynthesis.speak(u); }; say(0); };
  const top = el.getBoundingClientRect().top; next(Math.max(0, parts.findIndex(p => p.getBoundingClientRect().bottom > top + 70)));
}
function toolsPop(el) {
  const t = cur(), b = (i, l, d, on) => `<button data-do="${d}" ${on === undefined ? '' : `aria-pressed="${on}"`}>${icon(i)}<span>${l}</span></button>`;
  pop(el, `<h2>このページの道具</h2><div class="tools">${b('doc', '読みやすい表示', 'reader', !!document.getElementById('r-' + t.id))}${b('split', pair() ? '並べるのをやめる' : '横に並べる', 'split', !!pair())}${b('contrast', '暗い表示', 'dark', isDark(t))}${b('note', 'メモを付ける', 'notenew:page')}${b('camera', '画面を撮る', 'shot')}${b('tall', '全体を撮る', 'fullshot')}${b('down', 'PDFに保存', 'pdf')}${b('pip', '動画を小窓に', 'pip')}${b(t.mute ? 'mute' : 'sound', t.mute ? '音を戻す' : '消音', 'mute', !!t.mute)}${b('tack', t.pin ? '固定を外す' : 'タブを固定', 'pin', !!t.pin)}${b('later', 'あとで読む', 'keep')}${b('qr', '電話へ渡す', 'qr')}${b('speed', '動画の速さ', 'speed')}${b('pen', '線を引く', 'mark')}${b('erase', '部品を隠す', 'hide')}${b('eye', '見張る', 'watchadd')}${b('timer', '読み直し', 'every', !!t.every)}${b('print', '印刷', 'print')}</div><button class="mi" data-do="find">${icon('search')}ページ内を検索</button><button class="mi" data-do="forget">${icon('trash')}このサイトのデータを消す</button>`);
}
function splitPop() { const l = inSpace().filter(t => t !== cur() && t.url); if (!l.length) { toast('並べる相手のページを、もう1つのタブで開いてください'); return; } pop($('[data-do=tools]'), `<h2>どのページを並べますか</h2><p>右側に並びます。</p>${l.slice(0, 12).map(t => `<button class="mi" data-do="splitwith:${t.id}"><i class="dot" style="--c:${t.c}"></i><span class="cut">${esc(t.title || t.url)}</span></button>`).join('')}`); }
function tabPop(el, t) { const m = (i, l, d) => `<button class="mi" data-do="${d}:${t.id}">${icon(i)}${l}</button>`; pop(el, `<h2 class="cut">${esc(t.url ? t.title || hostOf(t.url) : '新しいタブ')}</h2>${m('tack', t.pin ? '固定を外す' : 'タブを固定', 'pin')}${t.url ? m(t.mute ? 'sound' : 'mute', t.mute ? '音を戻す' : 'タブを消音', 'mute') + m('copy', 'タブを複製', 'dup') : ''}${t !== cur() && t.url && cur()?.url ? m('split', '横に並べる', 'splitwith') : ''}${m('back', '前へ動かす', 'tableft')}${m('forward', '後ろへ動かす', 'tabright')}${m('close', 'ほかのタブを閉じる', 'others')}`); }

/* メモとダウンロード */
let noteId = null, noteT;
const notesHtml = () => {
  const n = S.notes.find(x => x.id === noteId);
  if (n) return `<div class="acts" style="margin:0 40px 12px 0"><button class="btn q" data-do="noteback">${icon('back')}一覧へ</button><button class="btn q" data-do="notecopy:${n.id}">${icon('copy')}写す</button><button class="btn q" data-do="notedel:${n.id}">${icon('trash')}削除</button></div><textarea id="note" class="paper" aria-label="メモ" placeholder="ここに書くと、そのまま保存されます">${esc(n.text)}</textarea>${n.url ? `<div class="row"><div><b>${esc(n.title || n.url)}</b><small>${esc(n.url)}</small></div><button class="btn q" data-open="${esc(n.url)}">開く</button></div>` : ''}`;
  return `<h2>メモ</h2><p>${S.notes.length ? `${S.notes.length}件。この端末にだけ残ります。` : 'まだありません。ページの文字を選んで右クリックしても入れられます。'}</p><div class="acts"><button class="btn" data-do="notenew">${icon('plus')}新しいメモ</button>${cur()?.url && S.space !== 'private' ? '<button class="btn q" data-do="notenew:page">いまのページに付ける</button>' : ''}</div><div class="cards">${S.notes.map(x => `<button data-do="note:${x.id}"><b>${esc(x.text.trim().split('\n')[0].slice(0, 60) || '何も書いていないメモ')}</b><span>${esc(x.text.trim().split('\n').slice(1).join(' ').slice(0, 110))}</span><small>${when(x.t)}${x.url ? '　' + esc(hostOf(x.url)) : ''}</small></button>`).join('')}</div>`;
};
function newNote(text, t) { const n = { id: uid(), text, url: t && t.space !== 'private' ? t.url : '', title: t && t.space !== 'private' ? t.title : '', t: Date.now() }; S.notes.unshift(n); save(); return n; }
const size = n => n >= 1e9 ? (n / 1e9).toFixed(1) + 'GB' : n >= 1e6 ? (n / 1e6).toFixed(1) + 'MB' : Math.max(1, Math.round(n / 1e3)) + 'KB';
const downloadsHtml = () => `<h2>ダウンロード</h2><p>${DEMO ? 'デスクトップ版で、保存したファイルの進み具合と場所をここに表示します。' : live.dl.length ? 'この起動中に保存したものです。Groundを閉じると一覧は消え、ファイルは残ります。' : 'この起動中に保存したものはまだありません。'}</p>${live.dl.map(d => { const go = d.state === 'progressing', p = d.total ? Math.min(100, d.got / d.total * 100) : 0; return `<div class="row dl"><div><b>${esc(d.name)}</b><small>${go ? `${size(d.got)}${d.total ? ' / ' + size(d.total) : ''}${d.paused ? '　止めています' : ''}` : d.more ? '途中で切れました。続きから受け取れます' : d.state === 'completed' ? `${size(d.got)}${d.runs ? '　実行できるファイルです。入手元を確かめてから、フォルダーで開いてください' : ''}` : d.state === 'cancelled' ? '取りやめました' : '保存できませんでした'}</small>${go ? `<i class="prog"><i style="width:${p}%"></i></i>` : ''}</div>${go || d.more ? `<button class="btn q" data-do="${d.paused || d.more ? 'dlresume' : 'dlpause'}:${d.id}">${d.paused || d.more ? '続ける' : '一時停止'}</button><button class="btn q" data-do="dlcancel:${d.id}">やめる</button>` : (d.state === 'completed' ? `${d.runs ? '' : `<button class="btn q" data-do="dlopen:${d.id}">開く</button>`}<button class="btn q" data-do="dlshow:${d.id}">フォルダー</button>` : '') + ib('close', '一覧から外す', 'dlforget:' + d.id)}</div>`; }).join('')}`;

/* ===== 小窓 ===== */
let popFrom;
function pop(el, html) { closePop(); const p = $('#pop'); popFrom = el; p.classList.remove('pr'); p.innerHTML = html; p.hidden = false; const r = el?.isConnected ? el.getBoundingClientRect() : { left: innerWidth - 60, right: innerWidth - 20, top: 50, bottom: 60 }, w = p.offsetWidth, h = p.offsetHeight; const left = r.left < 100; p.style.left = Math.max(10, Math.min(innerWidth - w - 10, left ? r.right + 12 : r.right - w)) + 'px'; p.style.top = Math.max(10, Math.min(innerHeight - h - 10, left ? r.top : r.bottom + 8)) + 'px'; p.querySelector('button,input')?.focus({ preventScroll: true }); }
function closePop() { if (!$('#pop').hidden) { $('#pop').hidden = true; $('#pop').innerHTML = ''; popFrom = null; } }
const looks = () => `<div class="looks">${Object.entries(LOOKS).map(([k, [n]]) => `<button data-do="look:${k}" aria-pressed="${S.look === k}"><i>${thumb[k]}</i>${n}</button>`).join('')}</div>`;
const mk = /Mac/.test(navigator.platform) ? '⌘' : 'Ctrl+';
function menuPop(el) {
  const m = (i, l, d, k = '') => `<button class="mi" data-do="${d}">${icon(i)}${l}${k ? `<kbd>${k}</kbd>` : ''}</button>`;
  pop(el, `<h2>景色</h2>${looks()}<h2>スペース</h2><div class="seg" style="margin-top:8px">${SPACES.map(([k, n]) => `<button data-do="space:${k}" aria-pressed="${k === S.space}">${n}</button>`).join('')}</div>${m('search', 'コマンドバー', 'palette', mk + 'K')}${m('shield', '保護の記録', 'guard')}${m('person', '教える情報', 'privacy')}${m('key', '金庫', 'vault')}${m('bookmark', 'ブックマーク', 'marks')}${m('clock', '履歴', 'history')}${m('later', 'あとで読む', 'reads')}${m('pen', '線を引いたところ', 'lines')}${m('eye', '見張り', 'watch')}${m('stack', 'タブの束', 'sets')}${m('focus', '集中する', 'focus')}${m('rest', '休む', 'rest')}${m('bars', '振り返り', 'week')}${m('note', 'メモ', 'notes')}${m('check', 'やること', 'todo')}${m('down', 'ダウンロード', 'downloads')}${m('puzzle', '拡張機能', 'exts')}${m('sync', '同期', 'syncs')}${m('print', '印刷', 'print', mk + 'P')}${m('full', '全画面', 'full', 'F11')}${m('keys', 'キーの一覧', 'keys', 'F1')}${m('gear', '設定', 'settings')}${live.exts.some(x => x.on && x.popup) && S.space !== 'private' ? `<h2 style="margin-top:10px">使える拡張機能</h2>${live.exts.filter(x => x.on && x.popup).map(x => m('open', esc(x.name), 'extopen:' + x.uid)).join('')}` : ''}`);
}
function sitePop(el) {
  const h = hostOf(cur().url), rel = S.relaxed.includes(h), n = live.log.filter(x => x.site === h);
  pop(el, `<h2>${esc(h)}</h2>${!S.set.block ? '<p>保護は設定ですべて切られています。</p>' : rel ? '<p>このサイトだけ保護を弱めています。ほかのサイトには影響しません。</p>' : `<p>${n.length ? '止めた接続先' : 'このページで止めた接続はありません。'}</p>${n.slice(0, 5).map(x => `<div class="row" style="min-height:38px"><div><b>${esc(x.host)}</b></div><small>${x.cat}</small></div>`).join('')}`}
  ${S.set.block ? `<button class="btn wideb ${rel ? '' : 'q'}" style="margin-top:14px" data-do="repair">${rel ? '保護を元に戻す' : 'このサイトを修復'}</button>${rel ? '' : '<p style="margin:10px 0 0">表示が崩れたときに押します。いつでも元に戻せます。</p>'}` : ''}<button class="mi" style="margin-top:8px" data-do="guard">${icon('shield')}保護の記録を見る</button>${sitePerm(new URL(cur().url).host)}`);
}
async function fillPop(el) {
  const st = await vault.status(); if (!st.exists || !st.unlocked) return sheet('vault');
  const c = await vault.candidates(cur().wc);
  pop(el, c.length ? `<h2>どれを入力しますか</h2><p>${esc(hostOf(cur().url))}</p>${c.map(i => `<button class="mi" data-fill="${i.id}">${icon('key')}${esc(i.user || i.title)}</button>`).join('')}` : `<h2>候補がありません</h2><p>保存したときと、サイトの正式なアドレスが完全に一致し、HTTPSで接続している場合だけ表示します。</p><button class="btn wideb q" data-do="vault">金庫を開く</button>`);
}

/* ===== 手元 ===== */
const SHEETS = { vault: ['key', '金庫'], marks: ['bookmark', 'ブックマーク'], history: ['clock', '履歴'], reads: ['later', 'あとで読む'], lines: ['pen', '線を引いたところ'], watch: ['eye', '見張り'], sets: ['stack', 'タブの束'], notes: ['note', 'メモ'], todo: ['check', 'やること'], daily: ['leaf', '毎日'], downloads: ['down', 'ダウンロード'], guard: ['shield', '保護の記録'], privacy: ['person', '教える情報'], exts: ['puzzle', '拡張機能'], syncs: ['sync', '同期'], focus: ['focus', '集中する'], rest: ['rest', '休む'], week: ['bars', '振り返り'], settings: ['gear', '設定'] };
let sheetNow, sheetBack, vMode = '', vCode = '';
async function sheet(k) {
  closePop(); if (!sheetNow) sheetBack = document.activeElement; sheetNow = k; $('#veil').hidden = false; const el = $('#sheet');
  const html = await ({ vault: vaultHtml, marks: marksHtml, history: historyHtml, reads: readsHtml, lines: linesHtml, watch: watchHtml, rest: restHtml, week: weekHtml, sets: setsHtml, focus: focusHtml, notes: notesHtml, todo: todoHtml, daily: () => `<h2>毎日</h2>${Daily.html()}`, downloads: downloadsHtml, guard: guardHtml, privacy: privacyHtml, exts: extsHtml, syncs: syncHtml, settings: settingsHtml, keys: keysHtml })[k](); if (sheetNow !== k) return;
  const keep = el.dataset.k === k && !el.hidden ? el.querySelector('.body')?.scrollTop : 0; el.dataset.k = k;
  el.innerHTML = `<button class="ib cx" data-do="closesheet" aria-label="閉じる">${icon('close')}</button><nav aria-label="手元">${Object.entries(SHEETS).map(([n, [i, l]]) => `<button data-do="${n}" aria-current="${n === k}">${icon(i)}${l}</button>`).join('')}</nav><div class="body">${html}</div>`; el.hidden = false; el.querySelector('.body').scrollTop = keep;
  (el.querySelector('.body form:not(.fren,.jform) input') || el.querySelector('nav [aria-current=true]') || el.querySelector('.cx')).focus({ preventScroll: true });
}
function closeSheet() { if (!sheetNow) return; sheetNow = null; vMode = ''; vCode = ''; $('#sheet').hidden = true; $('#sheet').innerHTML = ''; $('#veil').hidden = !$('#palette').hidden ? false : true; if (sheetBack?.isConnected) sheetBack.focus(); }
const pw = (id, l, ac = 'off') => `<label for="${id}">${l}<input class="in1" id="${id}" type="password" autocomplete="${ac}" required></label>`;
async function vaultHtml() {
  const st = await vault.status(), demo = DEMO ? '<p>体験版の金庫は、このページを閉じると消えます。本物のパスワードは入れないでください。</p>' : '';
  if (vCode) return `<h2>復旧コードを控えてください</h2><p>この画面でしか表示しません。マスターパスワードを忘れたとき、金庫を開ける唯一の手段です。運営にも復旧できません。</p><div class="code">${vCode.split('-').reduce((a, x, i) => a + (i && i % 4 === 0 ? '<br>' : i ? ' - ' : '') + x, '')}</div><div class="acts"><button class="btn q" data-do="copycode">${icon('copy')}写す</button><button class="btn" data-do="codeok">紙に控えました</button></div>`;
  const join = st.foreign ? `<h2>${esc(st.foreign.name)} の金庫を使う</h2><p>同期で届いた金庫（${st.foreign.count}件）です。その端末で決めたマスターパスワードを入れてください。${st.exists && st.count ? `この端末の${st.count}件は、同じ金庫へ移します。これからはその端末のマスターパスワードで開きます。` : ''}</p><form class="form" data-form="join">${pw('j1', 'その端末のマスターパスワード')}<div class="err" role="alert"></div><button class="btn">この端末でも使う</button></form>` : '';
  if (join && !st.exists && vMode !== 'own') return `${join}<div class="acts"><button class="btn q" data-do="vown">別の金庫をつくる</button></div>`;
  if (!st.exists) return `<h2>金庫をつくる</h2><p>パスワードは、この端末の中で暗号化して保存します。マスターパスワードはどこにも送らず、保存もしません。</p>${demo}<form class="form" data-form="setup">${pw('m1', 'マスターパスワード（10文字以上）', 'new-password')}${pw('m2', 'もう一度', 'new-password')}<div class="err" role="alert"></div><button class="btn">金庫をつくる</button></form>${live.osKey ? '' : '<p style="margin-top:16px">この端末ではOSの鍵保管が使えないため、端末の鍵は本人だけが読めるファイルに置きます。守りはマスターパスワードに頼ります。</p>'}`;
  if (!st.unlocked) return vMode === 'recover' ? `<h2>復旧コードで開く</h2><p>控えたコードを入力し、新しいマスターパスワードを決めてください。</p><form class="form" data-form="recover"><label for="rc">復旧コード<input class="in1" id="rc" autocomplete="off" required></label>${pw('m1', '新しいマスターパスワード（10文字以上）', 'new-password')}<div class="err" role="alert"></div><button class="btn">開く</button></form>` : `<h2>施錠しています</h2><p>${st.count}件を保管しています。</p>${demo}<form class="form" data-form="unlock">${pw('m1', 'マスターパスワード')}<div class="err" role="alert"></div><button class="btn">開ける</button></form><div class="acts"><button class="btn q" data-do="recmode">復旧コードを使う</button></div>`;
  if (vMode === 'audit') return auditHtml(await vault.audit());
  const l = await vault.list();
  return `<h2>金庫</h2><p>${l.length ? `${l.length}件。${S.set.autolock}分使わないと自動で施錠します。` : 'まだ何も入っていません。'}</p>${demo}<div class="acts"><button class="btn" data-do="vadd">追加</button>${l.length ? `<button class="btn q" data-do="vaudit">${icon('shield')}点検</button>` : ''}${DEMO && !l.length ? '<button class="btn q" data-do="vdemo">見本を入れる</button>' : ''}<label class="btn q" style="cursor:pointer">CSVを取り込む<input type="file" accept=".csv,text/csv" data-file="csv"></label><button class="btn q" data-do="vlock">${icon('lock')}施錠</button></div>
  ${vMode === 'add' ? `<form class="form" data-form="add"><label for="a1">サイトのアドレス<input class="in1" id="a1" value="${esc(/^https:/.test(cur()?.url) ? new URL(cur().url).origin : '')}" placeholder="https://" autocomplete="off" required></label><label for="a2">利用者名<input class="in1" id="a2" autocomplete="off"></label><label for="a3">パスワード<input class="in1" id="a3" type="text" autocomplete="off" required></label><div class="err" role="alert"></div><div class="acts" style="margin:0"><button class="btn">保存</button><button class="btn q" type="button" data-do="gen">強いパスワードを作る</button></div></form>` : ''}
  ${l.map(i => `<div class="row"><div><b>${esc(i.title || hostOf(i.url))}</b><small>${esc(i.user)}${i.user ? ' / ' : ''}${esc(i.url)}</small></div><span class="n" id="p-${i.id}" style="font-size:13px;user-select:text"></span>${ib('eye', 'パスワードを表示', 'vshow:' + i.id)}${ib('copy', 'パスワードを写す', 'vcopy:' + i.id)}${ib('trash', '削除', 'vdel:' + i.id)}</div>`).join('')}${join ? `<div style="margin-top:34px">${join}</div>` : ''}`;
}
const linkRow = (x, d) => `<div class="row"><div><b>${esc(x.title || x.url)}</b><small>${esc(x.url)}</small></div>${x.when ? `<small>${x.when}</small>` : ''}<button class="btn q" data-open="${esc(x.url)}">開く</button>${ib('trash', '削除', d)}</div>`;
/* ブックマークの整理と、履歴の検索 */
let markQ = '', markF = null, markE = null, histQ = ''; // markF: null はすべて、'' はフォルダーなし
const folders = () => [...new Set(S.marks.map(m => m.f).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ja'));
const mdot = m => `<i class="dot" style="--c:${COLORS[[...hostOf(m.url)].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length]}"></i>`;
const words = q => q.trim().toLowerCase().split(/\s+/).filter(Boolean), hits = (x, w) => { const s = `${x.title} ${x.url} ${x.f || ''}`.toLowerCase(); return w.every(y => s.includes(y)); };
// 取り込むファイルの、すぐ外側のフォルダー名。ブラウザの「ブックマークバー」自体はフォルダーに数えない
const folderOf = a => { const h = a.closest('dl')?.previousElementSibling; return h?.tagName === 'H3' && !h.hasAttribute('personal_toolbar_folder') && !h.hasAttribute('unfiled_bookmarks_folder') ? h.textContent.trim().slice(0, 30) : ''; };
function markRows() {
  const w = words(markQ), l = S.marks.filter(m => (markF === null || (m.f || '') === markF) && hits(m, w));
  return l.slice(0, 400).map(m => `<div class="row">${mdot(m)}<div><b>${esc(m.title || m.url)}</b><small>${m.f && markF === null ? `${esc(m.f)}　` : ''}${esc(m.url)}</small></div><button class="btn q" data-open="${esc(m.url)}">開く</button>${ib('pen', '名前やフォルダーを変える', 'markedit:' + esc(m.url), `aria-expanded="${markE === m.url}"`)}${ib('trash', '削除', 'delmark:' + esc(m.url))}</div>${markE === m.url ? `<form class="form mkf" data-form="mark"><label for="mk-t">名前<input class="in1" id="mk-t" value="${esc(m.title)}" maxlength="300" autocomplete="off"></label><label for="mk-u">アドレス<input class="in1" id="mk-u" value="${esc(m.url)}" autocomplete="off" spellcheck="false"></label><label for="mk-f">フォルダー（新しい名前を書くと、できます）<input class="in1" id="mk-f" list="mk-fl" value="${esc(m.f || '')}" maxlength="30" autocomplete="off" placeholder="なし"></label><datalist id="mk-fl">${folders().map(f => `<option value="${esc(f)}"></option>`).join('')}</datalist><div class="err" role="alert"></div><div class="acts" style="margin:0"><button class="btn">変える</button><button class="btn q" type="button" data-do="markedit:${esc(m.url)}">やめる</button></div></form>` : ''}`).join('') + (l.length > 400 ? `<p class="more">ほかに${fmt(l.length - 400)}件あります。言葉を足すと絞れます。</p>` : !l.length && S.marks.length ? '<p class="more">見つかりません。</p>' : '');
}
function marksHtml() {
  const fs = folders(); if (markF && !fs.includes(markF)) markF = null; const chip = (v, l, n) => `<button data-do="markf:${v}" aria-pressed="${markF === (v === 'all' ? null : v.slice(1))}">${l}<small>${n}</small></button>`, inF = f => S.marks.filter(m => (m.f || '') === f).length;
  return `<h2>ブックマーク</h2>${S.marks.length ? `<div class="sbox">${icon('search')}<input id="mk-q" value="${esc(markQ)}" placeholder="名前、アドレス、フォルダーから探す" aria-label="ブックマークから探す" autocomplete="off" spellcheck="false"></div><div class="chips" role="group" aria-label="フォルダー">${chip('all', 'すべて', S.marks.length)}${fs.map(f => chip('=' + esc(f), icon('folder') + esc(f), inF(f))).join('')}${fs.length && inF('') ? chip('=', 'フォルダーなし', inF('')) : ''}</div>` : '<p>まだありません。ページを開いて、しおりのボタンを押すと入ります。</p>'}
  ${markF ? `<form class="fren" data-form="folder"><input class="in1" id="fo-n" aria-label="フォルダーの名前" value="${esc(markF)}" maxlength="30" autocomplete="off"><button class="btn q">名前を変える</button><button class="btn q" type="button" data-do="foldrop:${esc(markF)}">フォルダーをなくす</button><div class="err" role="alert"></div></form>` : ''}<div id="mk-l">${markRows()}</div>
  <h3>列と取り込み</h3><div class="row"><div><b>アドレス欄の下に並べる</b><small style="white-space:normal">${mk}Shift+B でも切り替えられます</small></div><button class="sw" role="switch" aria-checked="${S.markBar}" aria-label="ブックマークの列" data-do="markbar"></button></div><div class="row"><div><b>ほかのブラウザから取り込む</b><small style="white-space:normal">Chrome、Edge、Firefox、Brave、Safariで書き出したHTMLファイルを選べます。フォルダーも引き継ぎます</small></div><label class="btn q" style="cursor:pointer">選ぶ<input type="file" accept=".html,text/html" data-file="marks"></label></div>`;
}
// 列。入りきらない分は隠し、右端のボタンから一覧へ
const markBar = () => { const l = S.marks.filter(m => !m.f).slice(0, 40); return `<div class="mbar" aria-label="ブックマークの列" role="group">${folders().map(f => `<button data-do="mfolder:${esc(f)}">${icon('folder')}<span>${esc(f)}</span></button>`).join('')}${l.map(m => `<button data-do="markgo:${esc(m.url)}" title="${esc(m.title || '')}&#10;${esc(m.url)}">${mdot(m)}<span>${esc(m.title || hostOf(m.url))}</span></button>`).join('') || (S.marks.length ? '' : '<em>ブックマークを入れると、ここに並びます</em>')}<button class="all" data-do="marks" aria-label="ブックマークの一覧" title="ブックマークの一覧">${icon('forward')}</button></div>`; };
function fitMarks() { const b = $('#bar .mbar'); if (!b) return; const l = [...b.children]; l.forEach(x => { x.hidden = false; }); const lim = b.clientWidth - 40, x0 = b.getBoundingClientRect().left, r = l.map(x => x.getBoundingClientRect().right - x0); l.forEach((x, i) => { if (!x.classList.contains('all')) x.hidden = r[i] > lim; }); }
const dayName = t => { const d = new Date(t), y = new Date(); y.setDate(y.getDate() - 1); return day(d) === day() ? '今日' : day(d) === day(y) ? '昨日' : `${d.getFullYear() === new Date().getFullYear() ? '' : d.getFullYear() + '年'}${d.getMonth() + 1}月${d.getDate()}日（${'日月火水木金土'[d.getDay()]}）`; };
function histRows() {
  const w = words(histQ), l = S.history.filter(h => hits(h, w)); let was = '';
  return l.slice(0, 300).map(h => { const k = day(new Date(h.t)), head = k === was ? '' : `<header class="hday"><b>${dayName(h.t)}</b>${w.length ? '' : `<button data-do="delday:${k}">この日を消す</button>`}</header>`; was = k; return head + linkRow({ ...h, when: clockAt(h.t) }, 'delhist:' + h.t); }).join('') + (l.length > 300 ? `<p class="more">ほかに${fmt(l.length - 300)}件あります。言葉を足すと絞れます。</p>` : !l.length && w.length ? '<p class="more">見つかりません。</p>' : '');
}
let histC = false;
const closedHtml = () => `<p>Groundを閉じるまで覚えています。「記録しない」スペースのタブは入りません。</p>${[...live.closed].reverse().map(x => `<div class="row">${mdot(x)}<div><b>${esc(x.title || x.url)}</b><small>${SPACES.find(s => s[0] === x.space)[1]}　${esc(hostOf(x.url))}</small></div><small>${clockAt(x.t)}</small><button class="btn q" data-do="reopen:${x.id}">開き直す</button></div>`).join('') || '<p>閉じたタブはまだありません。</p>'}`;
/* やること */
const todoRow = x => `<button class="tick" role="checkbox" aria-checked="${x.done}" data-do="todotick:${x.id}"><i>${x.done ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6.500 12.500 3.500 3.500 7.500-8.500"/></svg>' : ''}</i><span>${esc(x.s)}</span>${Due.tag(x)}</button>`;
const todoHome = () => { const l = Due.sort(S.todos.filter(x => !x.done)); const d = Days.chip(S.days); return S.todoHome && (l.length || d) ? `<div class="todos">${d}${l.slice(0, 3).map(todoRow).join('')}${l.length > 3 ? `<button class="tmore" data-do="todo">ほか${l.length - 3}件</button>` : ''}</div>` : ''; };
const todoHtml = () => { const a = Due.sort(S.todos.filter(x => !x.done)), b = S.todos.filter(x => x.done), row = x => `<div class="row td">${todoRow(x)}${Due.btn(x)}${ib('trash', '削除', 'tododel:' + x.id)}</div>${Due.edit(x)}`; return `<h2>やること</h2><p>この端末にだけ残ります。</p><form class="fren" data-form="todo"><input class="in1" id="td-n" aria-label="やること" placeholder="やることを書く" maxlength="200" autocomplete="off">${Due.field()}<button class="btn">足す</button><div class="err" role="alert"></div></form>${a.map(row).join('')}${b.length ? `<h3>済んだこと</h3>${b.map(row).join('')}<div class="acts"><button class="btn q" data-do="todoclear">済んだことを消す</button></div>` : ''}<h3>日付を数える</h3><p>旅行や誕生日まで、あと何日かを数えます。過ぎた日は、たった日数になります。</p>${Days.form()}${Days.rows(S.days)}<h3>表示</h3><div class="row"><div><b>始めの画面に出す</b><small style="white-space:normal">いちばん近い日と、やること3件まで（期限の近い順）</small></div><button class="sw" role="switch" aria-checked="${S.todoHome}" aria-label="始めの画面に出す" data-do="todohome"></button></div>`; };
/* パスワードの点検 */
function auditHtml(r) {
  const same = r.list.filter(x => x.same).length, weak = r.list.filter(x => x.weak).length, ok = r.all - r.list.length, W = { short: '短い（10文字未満）', guess: '当てやすい並びや、名前が入っている', plain: '文字の種類が1つだけ' };
  return `<h2>パスワードの点検</h2><p>${r.all}件をこの端末の中だけで調べました。漏れた一覧との照合はしていません。</p><div class="acts"><button class="btn q" data-do="vaudit">${icon('back')}金庫へ戻る</button></div><div class="aud"><div><b>${ok}</b><small>問題なし</small></div><div class="${same ? 'no' : ''}"><b>${same}</b><small>使い回し</small></div><div class="${weak ? 'no' : ''}"><b>${weak}</b><small>弱い</small></div></div>
  ${r.list.map(x => `<div class="row"><div><b>${esc(x.title || hostOf(x.url))}</b><small>${esc(x.user)}</small><small class="why">${[x.same ? `ほか${x.same}件と同じ` : '', W[x.weak]].filter(Boolean).join('、')}</small></div><button class="btn q" data-open="${esc(x.url)}">変えに行く</button></div>`).join('') || (r.all ? '<p>使い回しも、弱いパスワードもありませんでした。</p>' : '')}`;
}
const historyHtml = () => `<h2>履歴</h2><div class="seg" role="group" aria-label="種類" style="max-width:320px;margin:12px 0 14px"><button data-do="closed:no" aria-pressed="${!histC}">開いたページ</button><button data-do="closed" aria-pressed="${histC}">閉じたタブ</button></div>${histC ? closedHtml() : histList()}`;
const histList = () => `<p>この端末にだけ残ります。「記録しない」スペースのページは入りません。</p>${S.history.length ? `<div class="sbox">${icon('search')}<input id="hs-q" value="${esc(histQ)}" placeholder="題名とアドレスから探す" aria-label="履歴から探す" autocomplete="off" spellcheck="false"></div><div id="hs-l">${histRows()}</div><div class="acts" style="margin-top:20px"><button class="btn q" data-do="clearhist">履歴をすべて消す</button></div>` : '<p>まだありません。</p>'}`;
/* キーの一覧 */
const keyCaps = k => { const mac = mk !== 'Ctrl+', n = { CmdOrCtrl: mac ? '⌘' : 'Ctrl', Left: '←', Right: '→', Plus: '+', PageUp: 'Page Up', PageDown: 'Page Down', Tab: 'Tab' }; return k.split('+').map(x => `<kbd>${n[x] || x}</kbd>`).join(''); };
const keysHtml = () => `<h2>キーの一覧</h2><p>${DEMO ? '体験版で働くのは一部だけです。デスクトップ版ではすべて使えます。' : '手を離さずに使える操作です。ほかの操作は、コマンドバーに言葉を入れて探せます。'}</p><div class="kgrid">${GroundKeys.map(([g, l]) => `<section><h3>${g}</h3>${l.map(([n, k]) => `<div><span>${n}</span><i>${keyCaps(k)}</i></div>`).join('')}</section>`).join('')}</div>`;
function guardHtml() {
  const ds = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return [d, S.counts[day(d)] || 0]; }), mx = Math.max(1, ...ds.map(d => d[1]));
  return `<h2>保護の記録</h2><div class="big">${fmt(week())}<small>件　今週止めた追跡</small></div><div class="week" role="img" aria-label="${ds.map(([d, n]) => `${d.getMonth() + 1}月${d.getDate()}日 ${n}件`).join('、')}">${ds.map(([d, n]) => `<div>${n}<i style="height:${n / mx * 72}%"></i>${'日月火水木金土'[d.getDay()]}</div>`).join('')}</div>${DEMO ? '<p>件数と下の一覧は見本です。</p>' : ''}
  <h3>止めた接続先</h3>${live.log.length ? live.log.slice(0, 60).map(x => `<div class="row" style="--c:${{ 広告: '#C49045', 計測: '#6F9490', 追跡: '#B5603F' }[x.cat] || '#9C7F54'}"><i class="dot"></i><div><b>${esc(x.host)}</b><small>${esc(x.site)}</small></div><small>${x.cat}</small><span class="n">${x.n}</span></div>`).join('') : '<p>起動してから、まだ何も止めていません。</p>'}
  <h3>Ground自身の通信</h3>${DEMO ? '<p>デスクトップ版では、ブラウザ自身がどこへ接続したかをここに表示します。</p>' : (S.set.doh !== 'os' ? '<div class="row"><div><b>名前解決（DNS over HTTPS）</b><small>設定で選んだ提供元に、サイト名を暗号化して問い合わせています</small></div></div>' : '') + ([...live.own].map(([h, n]) => `<div class="row"><div><b>${esc(h)}</b><small>${esc(n.why || '用途の記録なし')}</small></div><span class="n">${n.n}</span></div>`).join('') || '<p>この起動中、まだどこにも接続していません。</p>') + '<p style="margin-top:14px">開いたアドレス、検索語、入力した内容は送りません。</p>'}`;
}
function settingsHtml() {
  const r = (b, s, c) => `<div class="row"><div><b>${b}</b><small style="white-space:normal">${s}</small></div>${c}</div>`, sel = (k, o) => `<select data-set="${k}" aria-label="${k}">${o.map(([v, l]) => `<option value="${v}" ${String(S.set[k]) === String(v) ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  return `<div class="set"><h2>設定</h2><h3>見た目</h3>${looks()}${r('タブの位置', '左を選ぶと縦タブになります', `<div class="seg">${[['auto', '景色に合わせる'], ['top', '上'], ['left', '左'], ['bottom', '下']].map(([k, n]) => `<button data-do="pos:${k}" aria-pressed="${S.pos === k}">${n}</button>`).join('')}</div>`)}
  ${r('景色を時刻に合わせる', '朝から地層、16時から夕暮れ、19時から等高線になります', `<button class="sw" role="switch" aria-checked="${S.lookAuto}" aria-label="景色を時刻に合わせる" data-do="lookauto"></button>`)}
  <h3>守り</h3>${r('広告と追跡を止める', DEMO ? '第三者のCookieも遮断し、アドレスの追跡用引数を外します' : `${live.lists?.ads.count ? `${fmt(live.lists.ads.count)}件の規則` : `代表的な${live.trackers}件の接続先`}で遮断し、空いた広告枠も隠します。第三者のCookieとアドレスの追跡用引数も外します`, `<button class="sw" role="switch" aria-checked="${S.set.block}" aria-label="広告と追跡を止める" data-do="block"></button>`)}${r('危険なサイトの警告', DEMO ? 'デスクトップ版で働きます。体験版では amazom.example を開くと見本を確かめられます' : `${live.lists?.danger.count ? `${fmt(live.lists.danger.count)}件の一覧` : '一覧を取得するまでは、似たアドレスの判定だけ'}と端末内で照合します。アドレスは送りません`, `<button class="sw" role="switch" aria-checked="${S.set.danger}" aria-label="危険なサイトの警告" data-do="danger"></button>`)}${DEMO ? '' : r('一覧の更新', listText(), '<button class="btn q" data-do="listsnow">いま更新</button>')}${r('名前解決', DEMO ? 'デスクトップ版で働きます' : '暗号化して問い合わせる場合は提供元を選びます', sel('doh', [['os', 'OSの設定に従う'], ['iij', 'IIJ'], ['cloudflare', 'Cloudflare'], ['quad9', 'Quad9']]))}${r('金庫の自動施錠', DEMO ? '使わないまま時間が過ぎると施錠します' : '画面ロックとスリープでも施錠します', sel('autolock', [[1, '1分'], [5, '5分'], [15, '15分'], [60, '1時間']]))}
  ${r('季節の景色', '始めの画面に、花びら、蛍、落ち葉、雪が静かに流れます。「合わせる」は月に合わせて替わります', `<div class="seg">${[['off', 'なし'], ['auto', '合わせる'], ...Object.entries(Season.NAMES)].map(([k, n]) => `<button data-do="season:${k}" aria-pressed="${S.season === k}">${n}</button>`).join('')}</div>`)}
  <h3>ブックマークの列</h3>${r('アドレス欄の下に並べる', 'ページを開いているときに出ます。フォルダーは押すと中が開きます', `<button class="sw" role="switch" aria-checked="${S.markBar}" aria-label="ブックマークの列" data-do="markbar"></button>`)}${host?.platform === 'win32' ? r('デスクトップに近道を置く', 'Ground-Windows.bat を開く近道を、Groundの絵で置きます', '<button class="btn q" data-do="desklink">置く</button>') : ''}
  <h3>軽さ</h3>${r('使わないタブを休止', '選んだ時間が過ぎたタブを止め、開くと読み直します', sel('sleepMin', [[5, '5分後'], [30, '30分後'], [120, '2時間後'], [0, '休止しない']]))}${r('メモリの上限', DEMO ? '計測はデスクトップ版で働きます' : `超えると古いタブから休止します。いまは約${fmt(live.mem)}MB`, sel('memMB', [[1024, '1GB'], [2048, '2GB'], [4096, '4GB'], [8192, '8GB'], [0, '決めない']]))}
  <h3>検索</h3>${r('検索サービス', 'アドレス以外を入力したときに使います', sel('engine', Object.entries(ENGINES).map(([k, v]) => [k, v[0]])))}${r('近道', Object.entries(JUMPS).map(([k, v]) => `「${k} 言葉」で${v[0]}`).join('、') + '。「1200*1.1」のような計算もできます', '')}
  <h3>自分の検索の近道</h3><p>そのサイトで何かを検索し、出てきたアドレスの、言葉の部分を %s に変えて入れます。</p>${S.jumps.map(j => `<div class="row"><kbd class="jk">${esc(j.k)}</kbd><div><b>${esc(j.name)}</b><small>${esc(j.url)}</small></div>${ib('trash', '削除', 'jumpdel:' + esc(j.k))}</div>`).join('')}<form class="jform" data-form="jump"><input class="in1" id="jp-k" aria-label="合図" placeholder="合図（例 本）" maxlength="12" autocomplete="off"><input class="in1" id="jp-n" aria-label="名前" placeholder="名前" maxlength="30" autocomplete="off"><input class="in1" id="jp-u" aria-label="アドレス" placeholder="https://example.com/search?q=%s" autocomplete="off" spellcheck="false"><button class="btn q">足す</button><div class="err" role="alert"></div></form>
  <h3>よく使うサイト</h3>${S.tiles.map((t, i) => `<div class="row">${icon(t[0])}<div style="flex:0 1 150px"><input class="in1" id="tn${i}" aria-label="名前" data-tile="${i},1" value="${esc(t[1])}" maxlength="12"></div><div style="flex:1"><input class="in1" id="tu${i}" aria-label="アドレス" data-tile="${i},2" value="${esc(t[2])}"></div></div>`).join('')}
  <h3>データの控え</h3>${r('控えを保存、読み込む', 'ブックマーク、メモ、やること、タブの束、検索の近道、見た目の設定が入ります。パスワード、履歴、許可したサイトは入りません。控えは暗号化しません', `<div class="acts" style="margin:0"><button class="btn q" data-do="backup">保存</button><label class="btn q" style="cursor:pointer">読み込む<input type="file" accept=".json,application/json" data-file="backup"></label></div>`)}
  <h3>Groundの更新</h3>${updateHtml(r, sel)}
  <h3>送信とAI</h3>${r('利用状況の送信', '送信する仕組み自体を入れていません', '<small>オフ</small>')}${r('AI機能', 'この試作には入っていません', '<small>オフ</small>')}
  ${S.relaxed.length ? `<h3>保護を弱めているサイト</h3>${S.relaxed.map(h => r(esc(h), '', `<button class="btn q" data-do="unrelax:${esc(h)}">元に戻す</button>`)).join('')}` : ''}</div>`;
}
const when = t => t ? new Date(t).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'まだ';
const listText = () => { const l = live.lists; if (!l) return ''; const f = (n, x) => `${n}: ${x.state === 'load' ? '更新しています' : x.state === 'fail' ? `更新できませんでした（${esc(x.err)}）。${x.at ? '前回の一覧を使っています' : ''}` : when(x.at)}`; return f('広告と追跡', l.ads) + '<br>' + f('危険なサイト', l.danger); };
function updateHtml(r, sel) {
  if (DEMO) return r('自動更新', 'デスクトップ版で働きます', '<small>見本</small>');
  const u = live.update || {}, say = { idle: 'まだ確認していません', nokey: '配布の準備がまだです。最初の版を署名して置くと働き始めます', latest: '最新です', found: `新しい版 ${esc(u.next)} があります`, ready: `新しい版 ${esc(u.next)} の準備ができました。次に起動したときに入れ替わります`, manual: `新しい版 ${esc(u.next)} は、部品の入れ替えが必要です。手動で入れ直してください`, bad: `版 ${esc(u.next)} は起動に失敗したため、元の版に戻しました`, fail: `確認できませんでした（${esc(u.err)}）` }[u.state] || '';
  return r(`いまの版 ${esc(u.version)}`, say, u.state === 'ready' ? '<button class="btn" data-do="restart">再起動する</button>' : u.state === 'found' ? '<button class="btn" data-do="upinstall">入れる</button>' : u.state === 'nokey' ? '' : '<button class="btn q" data-do="upcheck">確認する</button>')
    + (u.notes ? `<p style="white-space:pre-line;margin-top:10px">${esc(u.notes)}</p>` : '') + r('更新の入れ方', '更新で設定が書き換わることはありません', sel('update', [['install', '自動で用意する'], ['look', '知らせるだけ'], ['off', '確認しない']]));
}
let extAsk = null;
async function extsHtml() {
  const intro = '<h2>拡張機能</h2>'; if (DEMO) return intro + '<p>デスクトップ版で使えます。Chrome用の拡張機能のフォルダーを選び、求める権限を確かめてから入れます。</p>';
  live.exts = await host.call('ext.list'); const a = extAsk;
  if (a) return `<h2>${a.update ? '更新しますか' : '入れますか'}</h2><div class="row"><div><b>${esc(a.name)}</b><small>版 ${esc(a.version)}${a.about ? ' / ' + esc(a.about) : ''}</small></div></div>${a.update && a.added.length ? `<p style="margin-top:16px"><b style="color:var(--mark)">前の版より権限が増えています: ${esc(a.added.join('、'))}</b></p>` : ''}<h3>この拡張機能ができること</h3>${a.says.length ? `<ul class="says">${a.says.map(s => `<li>${esc(s)}</li>`).join('')}</ul>` : '<p>特別な権限は求めていません。</p>'}${a.limited.length ? `<p>次の機能は、この試作では動かないか、一部だけ動きます: ${esc(a.limited.join('、'))}</p>` : ''}<p>作った人を信頼できる場合だけ入れてください。</p><div class="acts"><button class="btn" data-do="extadd">${a.update ? '更新する' : '入れる'}</button><button class="btn q" data-do="extcancel">やめる</button></div>`;
  return `${intro}<p>Chrome用の拡張機能を、展開したフォルダーから入れられます。土台の制限で、動かない拡張機能もあります。「記録しない」スペースでは働きません。</p><div class="acts"><button class="btn" data-do="extpick">フォルダーから入れる</button></div>${live.exts.map(x => `<div class="row"><div><b>${esc(x.name)}</b><small>${x.err ? `<span style="color:var(--mark)">読み込めませんでした: ${esc(x.err)}</span>` : `版 ${esc(x.version)}${x.about ? ' / ' + esc(x.about) : ''}`}</small></div>${x.on && x.popup ? `<button class="btn q" data-do="extopen:${x.uid}">開く</button>` : ''}${x.on && x.options ? ib('gear', '拡張機能の設定', 'extopt:' + x.uid) : ''}<button class="sw" role="switch" aria-checked="${x.on}" aria-label="${esc(x.name)}を使う" data-do="exttoggle:${x.uid}"></button>${ib('trash', '削除', 'extdel:' + x.uid)}</div>`).join('') || '<p>まだ入っていません。</p>'}`;
}
let syMode = 'folder', syJoin = false, syFolder = '', syShow = '';
const pwRow = () => `<div class="row" style="margin-top:14px"><div><b>パスワードも同期する</b><small style="white-space:normal">金庫を暗号化したまま運びます。別の端末で開くには、同期コードとマスターパスワードの両方が必要です</small></div><button class="sw" role="switch" aria-checked="${S.set.syncPw}" aria-label="パスワードも同期する" data-do="sypw"></button></div>`;
async function syncHtml() {
  const intro = '<h2>同期</h2><p>ブックマーク、パスワード、景色、よく使うサイト、開いているタブを端末どうしでそろえます。端末の中で暗号化してから外に出すので、置き場所からは中身が読めません。</p>';
  if (DEMO) return intro + '<p>デスクトップ版で使えます。DropboxやiCloudなどの共有フォルダー、または自分で置く同期サーバーを選べます。</p>';
  const st = live.sync = await host.call('sync.status');
  if (syShow) return `<h2>同期コード</h2><p>もう1台の端末で「コードを持っている」を選び、同じ置き場所とこのコードを入力してください。知っている人は中身を読めるので、人に見せないでください。</p><div class="code">${syShow.split('-').reduce((a, x, i) => a + (i && i % 4 === 0 ? '<br>' : i ? ' - ' : '') + esc(x), '')}</div><div class="acts"><button class="btn q" data-do="sycopy">${icon('copy')}写す</button><button class="btn" data-do="syhide">閉じる</button></div>`;
  if (!st.on) return `${intro}<form class="form" data-form="sync"><div class="seg">${[[false, 'この端末から始める'], [true, 'コードを持っている']].map(([v, n]) => `<button type="button" data-do="syjoin:${v ? 1 : ''}" aria-pressed="${syJoin === v}">${n}</button>`).join('')}</div><div class="seg">${[['folder', '共有フォルダー'], ['server', '自分のサーバー']].map(([v, n]) => `<button type="button" data-do="symode:${v}" aria-pressed="${syMode === v}">${n}</button>`).join('')}</div>
    ${syMode === 'folder' ? `<div class="acts" style="margin:0;align-items:center"><button class="btn q" type="button" data-do="syfolder">フォルダーを選ぶ</button><small style="overflow-wrap:anywhere">${esc(syFolder || 'Dropbox、iCloud Driveなど、両方の端末から見えるフォルダー')}</small></div>` : '<label for="sy-t">サーバーのアドレス<input class="in1" id="sy-t" placeholder="https://" autocomplete="off" required></label>'}
    <label for="sy-n">この端末の名前<input class="in1" id="sy-n" value="${esc(live.device)}" maxlength="30" required></label>${syJoin ? '<label for="sy-c">同期コード<input class="in1" id="sy-c" autocomplete="off" required></label>' : ''}<div class="err" role="alert"></div><button class="btn">同期を始める</button></form>${pwRow()}`;
  return `${intro}<div class="row"><div><b>${esc(st.name)}（この端末）</b><small>${esc(st.target)}</small></div><small>${live.syErr ? esc(live.syErr) : '同期 ' + when(live.syAt)}</small></div><div class="acts"><button class="btn" data-do="syncnow">いますぐ同期</button><button class="btn q" data-do="sycode">コードを表示</button><button class="btn q" data-do="systop">この端末の同期をやめる</button></div>${pwRow()}${live.foreign ? '<div class="row"><div><b>別の端末の金庫が届いています</b><small>マスターパスワードを入れると、この端末でも使えます</small></div><button class="btn" data-do="vault">金庫を開く</button></div>' : ''}
    <h3>ほかの端末のタブ</h3>${live.peers.length ? live.peers.map(p => `<div class="row"><div><b>${esc(p.name)}</b><small>${when(p.at)}</small></div></div>${(Array.isArray(p.tabs) ? p.tabs : []).filter(t => /^https?:/i.test(t.url)).slice(0, 30).map(t => `<div class="row" style="padding-left:18px"><div><b>${esc(t.title || t.url)}</b><small>${esc(t.url)}</small></div><button class="btn q" data-open="${esc(t.url)}">開く</button></div>`).join('')}`).join('') : '<p>まだほかの端末がありません。「コードを表示」から、もう1台をつないでください。</p>'}`;
}
/* 同期の実行 */
const prefsNow = () => ({ look: S.lookAuto ? S.lookKept : S.look, pos: S.pos, tiles: S.tiles, engine: S.set.engine });
let prefsWas = JSON.stringify(prefsNow()), syBusy, syTimer;
const syBody = () => { const p = JSON.stringify(prefsNow()); if (p !== prefsWas) { prefsWas = p; S.prefsT = Date.now(); } return { marks: S.marks, dead: S.dead, prefs: { t: S.prefsT, ...prefsNow() }, tabs: S.tabs.filter(t => t.space !== 'private' && /^https?:/.test(t.url)).map(t => ({ title: t.title, url: t.url })) }; };
async function syncNow() {
  if (DEMO || syBusy) return; syBusy = true;
  try {
    const got = await host.call('sync.run', null); if (!got) return; const mine = syBody(), m = GroundSync.merge(mine, got.others);
    S.marks = m.marks; S.dead = m.dead;
    if (m.prefs.t > S.prefsT && LOOKS[m.prefs.look] && ['auto', 'top', 'left', 'bottom'].includes(m.prefs.pos) && ENGINES[m.prefs.engine] && Array.isArray(m.prefs.tiles) && m.prefs.tiles.length === 6 && m.prefs.tiles.every(t => Array.isArray(t) && t.length === 3 && t.every(x => typeof x === 'string'))) { S[S.lookAuto ? 'lookKept' : 'look'] = m.prefs.look; S.pos = m.prefs.pos; S.tiles = m.prefs.tiles; S.set.engine = m.prefs.engine; S.prefsT = m.prefs.t; prefsWas = JSON.stringify(prefsNow()); }
    live.peers = got.others.sort((a, b) => b.at - a.at); live.syAt = Date.now(); live.syErr = got.broken ? `${got.broken}台分を読めませんでした` : ''; live.foreign = got.foreign; render(); const put = await host.call('sync.run', syBody()); if ((got.vaultChanged || put?.vaultChanged) && sheetNow === 'vault' && !$('#sheet form')) again();
  } catch (e) { live.syErr = '同期できませんでした'; console.warn(e); } finally { syBusy = false; if (sheetNow === 'syncs') again(); }
}
const syncSoon = () => { if (!DEMO && live.sync?.on) { clearTimeout(syTimer); syTimer = setTimeout(syncNow, 5000); } };
const again = () => sheetNow && sheet(sheetNow);
Due.init({ list: () => S.todos, save, redraw: () => { render(); if (sheetNow === 'todo') again(); } }); Puzzle.init({ S: () => S, save, looks: LOOKS, redraw: () => { if (sheetNow === 'rest') again(); } });
Daily.init({ desk: !DEMO, give: async f => { const d = await new Promise(r => { const x = new FileReader(); x.onload = () => r(x.result); x.readAsDataURL(f); }); try { if (await host.call('sketch.save', d.split(',')[1])) toast('絵を保存しました'); } catch { toast('保存できませんでした'); } }, home: () => render(), S: () => S, save, toast, uid, show: () => sheet('daily'), redraw: () => { if (sheetNow === 'daily') again(); } });
function openPalette() { closePop(); const p = $('#palette'); p.innerHTML = field('pq', 'タブ、履歴、設定、操作を探す'); p.hidden = false; $('#veil').hidden = false; omni(p, { all: true, done: closePalette }); $('#pq').focus(); }
function closePalette() { $('#palette').hidden = true; if (!sheetNow) $('#veil').hidden = true; }

/* ===== タブの並べ替え ===== */
// 固定したタブは固定どうし、ほかはほかどうしで入れ替わる
let drag = null, dropped = 0;
function setOrder(space, l) { let i = 0; S.tabs = S.tabs.map(t => t.space === space ? l[i++] : t); }
function putTab(t, at) { const l = S.tabs.filter(x => x.space === t.space), g = l.filter(x => !!x.pin === !!t.pin && x !== t), o = l.filter(x => !!x.pin !== !!t.pin); g.splice(at, 0, t); setOrder(t.space, t.pin ? [...g, ...o] : [...o, ...g]); }
function moveTab(t, d) { if (!t) return; const g = S.tabs.filter(x => x.space === t.space && !!x.pin === !!t.pin), i = g.indexOf(t) + d; if (i < 0 || i >= g.length) return; putTab(t, i); renderTabs(); save(); }
document.addEventListener('pointerdown', e => { const el = e.button === 0 && e.pointerType !== 'touch' && !e.target.closest('.x') && e.target.closest('.tab'); if (el) drag = { el, id: el.dataset.id, x: e.clientX, y: e.clientY }; });
document.addEventListener('pointermove', e => {
  const g = drag; if (!g) return; if (!(e.buttons & 1)) return dropTab(false); const v = body.dataset.tabs === 'left';
  if (!g.on) {
    if (Math.hypot(e.clientX - g.x, e.clientY - g.y) < 6) return; const el = g.el = $(`.tab[data-id="${g.id}"]`); if (!el) { drag = null; return; } g.box = el.parentElement; const s0 = g.s0 = v ? g.box.scrollTop : g.box.scrollLeft;
    g.l = [...g.box.querySelectorAll('.tab')].filter(x => x.classList.contains('pin') === el.classList.contains('pin')).map(x => { const r = x.getBoundingClientRect(); return { x, a: (v ? r.top : r.left) + s0, b: (v ? r.bottom : r.right) + s0 }; }); g.from = g.to = g.l.findIndex(o => o.x === el); g.on = true; closePop();
    try { $('#tabs').setPointerCapture(e.pointerId); } catch {} body.classList.add('dragging'); el.classList.add('lift');
  }
  const b = g.box.getBoundingClientRect(), p = v ? e.clientY : e.clientX, lo = v ? b.top : b.left, hi = v ? b.bottom : b.right; if (p < lo + 28) g.box[v ? 'scrollTop' : 'scrollLeft'] -= 14; else if (p > hi - 28) g.box[v ? 'scrollTop' : 'scrollLeft'] += 14;
  const me = g.l[g.from], end = g.l.at(-1), len = me.b - me.a, gap = g.l.length > 1 ? g.l[1].a - g.l[0].b : 0, d = Math.max(g.l[0].a - me.a, Math.min(end.b - me.b, p - (v ? g.y : g.x) + (v ? g.box.scrollTop : g.box.scrollLeft) - g.s0)), ax = v ? 'Y' : 'X'; g.to = g.from;
  g.l.forEach((o, i) => { if (i === g.from) { o.x.style.transform = `translate${ax}(${d}px)`; return; } const m = (o.a + o.b) / 2, s = i > g.from && me.b + d > m ? -1 : i < g.from && me.a + d < m ? 1 : 0; g.to -= s; o.x.style.transform = s ? `translate${ax}(${s * (len + gap)}px)` : ''; });
});
function dropTab(ok) { const g = drag; drag = null; if (!g?.on) return; dropped = Date.now(); body.classList.remove('dragging'); const t = S.tabs.find(x => x.id === g.id); if (ok && t && g.to !== g.from) { putTab(t, g.to); save(); } renderTabs(); }
document.addEventListener('pointerup', () => dropTab(true)); document.addEventListener('pointercancel', () => dropTab(false)); addEventListener('blur', () => dropTab(false));

/* ===== ページ内検索 ===== */
document.querySelectorAll('#find button').forEach(b => { b.innerHTML = icon({ findprev: 'up', findnext: 'below', findclose: 'close' }[b.dataset.do]); });
function findRun(d) {
  const t = cur(), v = view(t), q = $('#find-q').value; if (DEMO || !v || $('#find').hidden) return; if (!q) { live.find = null; $('#find-n').textContent = ''; v.stopFindInPage('clearSelection'); return; }
  const first = !d || live.find?.id !== t.id || live.find.q !== q; live.find = { id: t.id, q }; v.findInPage(q, { forward: d >= 0, findNext: first });
}
function found(t, r) { if (live.find?.id !== t.id || !r || (!r.finalUpdate && !r.matches)) return; const n = $('#find-n'); n.textContent = r.matches ? `${r.activeMatchOrdinal} / ${fmt(r.matches)}` : 'ありません'; n.classList.toggle('no', !r.matches); }
function findClose() { const t = S.tabs.find(x => x.id === (live.find?.id || cur()?.id)); live.find = null; clearTimeout(findT); $('#find').hidden = true; $('#find-n').textContent = ''; try { view(t)?.stopFindInPage?.('clearSelection'); } catch {} }

/* ===== 印刷と全画面 ===== */
function printPop(keep) {
  const o = S.print, [w, h] = o.land ? [148, 105] : [105, 148], x = (180 - w) / 2, y = (164 - h) / 2, k = o.scale / 100, m = 10, line = (i, l) => { const ly = y + (o.head ? 20 : 13) + 27 * k + i * 7 * k; return ly < y + h - (o.head ? 14 : 8) ? `<path d="M${x + m} ${ly.toFixed(1)}h${((w - 2 * m) * l).toFixed(1)}" stroke="#2B1C16" stroke-opacity=".5" stroke-width="${(2 * k).toFixed(1)}"/>` : ''; }, ty = y + (o.head ? 17 : 10);
  const art = `<svg class="paper1" viewBox="0 0 180 164" aria-hidden="true"><rect x="${x + 3}" y="${y + 4}" width="${w}" height="${h}" fill="#000" opacity=".12"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff"/>${o.head ? `<path d="M${x + m} ${y + 8}h26M${x + m} ${y + h - 7}h40M${x + w - m - 8} ${y + h - 7}h8" stroke="#2B1C16" stroke-opacity=".4" stroke-width="1.400"/>` : ''}${o.bg ? `<rect x="${x + m}" y="${ty}" width="${w - 2 * m}" height="${20 * k}" fill="#E9D6B8"/><path d="M${x + m} ${ty + 15 * k}q${(w - 2 * m) / 4} ${-7 * k} ${(w - 2 * m) / 2} ${-1 * k}t${(w - 2 * m) / 2} ${-1 * k}V${ty + 20 * k}H${x + m}Z" fill="#A9502F"/>` : `<rect x="${x + m + .5}" y="${ty}" width="${w - 2 * m - 1}" height="${20 * k}" fill="none" stroke="#2B1C16" stroke-opacity=".28"/>`}${Array.from({ length: 22 }, (_, i) => line(i, i % 5 === 4 ? .55 : i % 5 === 2 ? .92 : 1)).join('')}</svg>`;
  const seg = (key, now, l) => `<div class="seg" role="group">${l.map(([v, n]) => `<button data-do="prset:${key}=${v}" aria-pressed="${v === now}">${n}</button>`).join('')}</div>`, sw = (key, l) => `<div class="prow"><span>${l}</span><button class="sw" role="switch" aria-checked="${o[key]}" aria-label="${l}" data-do="prset:${key}="></button></div>`;
  pop($('[data-do=tools]'), `<h2>印刷</h2>${art}<div class="prow"><span>向き</span>${seg('land', +o.land, [[0, 'たて'], [1, 'よこ']])}</div><div class="prow"><span>大きさ</span>${seg('scale', o.scale, [70, 85, 100, 120].map(n => [n, n + '%']))}</div>${sw('bg', '背景の色と絵')}${sw('head', '端に題名とアドレス')}<div class="acts"><button class="btn" data-do="print:go">${icon('print')}印刷する</button><button class="btn q" data-do="pdf">PDFに保存</button></div>`); $('#pop').classList.add('pr'); $(keep ? `#pop [data-do="prset:${keep}"]` : '#pop [data-do="print:go"]')?.focus();
}
function setFull(on) { const was = body.classList.contains('wfull'); body.classList.toggle('wfull', on); body.classList.remove('peek'); if (on && !was) toast('F11で元に戻ります。上の端に寄せるとタブが出ます'); }
const unpeek = () => { if (document.activeElement?.id !== 'addr' && !drag?.on) body.classList.remove('peek'); };
$('#edge').addEventListener('pointerenter', () => body.classList.add('peek')); $('#stage').addEventListener('pointerenter', unpeek);
if (DEMO) document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) setFull(false); });

/* ===== 操作 ===== */
function relax(h) { S.relaxed = S.relaxed.includes(h) ? S.relaxed.filter(x => x !== h) : [...S.relaxed, h]; }
async function reload() { const t = cur(); if (!t?.url) return; again1.delete(t.id); if (DEMO || !view(t)) return mount(t, true); t.error ? (t.error = null, document.getElementById('e-' + t.id)?.remove(), view(t).src = t.url, render()) : view(t).reload(); }
const zoomOf = t => { try { return DEMO ? 0 : t.space === 'private' ? view(t).getZoomLevel() : S.zoom[hostOf(t.url)] || 0; } catch { return 0; } }, pct = z => Math.round(1.2 ** z * 100);
const zoom = d => { const t = cur(), v = view(t); if (DEMO || !v) return; const z = d === 0 ? 0 : Math.max(-4, Math.min(6, v.getZoomLevel() + d * .5)); v.setZoomLevel(z); if (t.space !== 'private') { const h = hostOf(t.url); if (z) S.zoom[h] = z; else delete S.zoom[h]; save(); } renderBar(); toast(`${pct(z)}%${z && t.space !== 'private' ? '。このサイトで覚えます' : ''}`); };
// 自動の読み直し
if (host) setInterval(() => { for (const t of S.tabs) { if (!t.every) continue; if (hostOf(t.url) !== t.everyHost || posted.get(t.id) === t.url) { t.every = 0; renderTabs(); continue; } if (Date.now() - t.everyAt < t.every * 6e4 || t.loading || t.error || !view(t)) continue; t.everyAt = Date.now(); try { view(t).reload(); } catch {} } }, 5000);
const cycle = d => { const l = inSpace(); select(l[(l.indexOf(cur()) + d + l.length) % l.length].id); };
async function act(cmd, el) {
  const [c, a] = cmd.split(/:(.*)/s); if (!['menu', 'site', 'fill', 'tools', 'forget', 'print', 'prset', 'mfolder'].includes(c)) closePop();
  const on = a ? S.tabs.find(t => t.id === a) : cur(), page = () => { if (cur()?.url) return true; toast('ページを開いてから使ってください'); return false; }, desk = () => { if (!DEMO) return page(); toast('デスクトップ版で使えます'); return false; };
  switch (c) {
    case 'new': { const t = newTab(S.space); S.tabs.push(t); S.active[S.space] = t.id; render(); $('#q')?.focus(); break; }
    case 'close': closeTab(); break;
    case 'reopen': { const i = a ? live.closed.findIndex(x => x.id === a) : live.closed.length - 1, x = live.closed.splice(i, i < 0 ? 0 : 1)[0]; if (a) closeSheet(); if (x) { S.space = x.space; go(x.url, { fresh: true }); } break; }
    case 'next': cycle(1); break; case 'prev': cycle(-1); break;
    case 'back': history1(-1); break; case 'forward': history1(1); break; case 'reload': reload(); break;
    case 'wide': S.wide = !S.wide; render(); break;
    case 'menu': popFrom === el && el ? closePop() : menuPop(el || $('[data-do=menu]')); break;
    case 'site': popFrom === el && el ? closePop() : sitePop(el); break;
    case 'fill': popFrom === el && el ? closePop() : fillPop(el); break;
    case 'space': case 'look': case 'pos': case 'tile':
      if (c === 'space') setSpace(a); else if (c === 'tile') go(toUrl(S.tiles[a][2])); else { S[c] = a; if (c === 'look') S.lookAuto = false; render(); again(); syncSoon(); } break;
    case 'space1': case 'space2': case 'space3': setSpace(SPACES[c[5] - 1][0]); break;
    case 'notes': case 'downloads': noteId = null; sheet(c); break;
    case 'vault': case 'marks': case 'history': case 'guard': case 'privacy': case 'todo': case 'daily': case 'reads': case 'lines': case 'watch': case 'rest': case 'week': case 'sets': case 'focus': case 'exts': case 'syncs': case 'settings': vMode = ''; extAsk = null; syShow = ''; histC = false; markQ = histQ = ''; markF = markE = null; sheet(c); break; case 'keys': sheet(c); break;
    case 'closesheet': closeSheet(); break;
    case 'palette': openPalette(); break;
    case 'address': body.classList.add('peek'); (cur()?.url ? $('#addr') : $('#q'))?.focus(); break;
    case 'sleepall': { const n = S.tabs.filter(suspend).length; render(); toast(n ? `${n}個のタブを休止しました` : '休止できるタブはありません'); break; }
    case 'repair': { const h = hostOf(cur()?.url); if (!h) { toast('ページを開いてから使ってください'); break; } relax(h); await syncHost(); reload(); render(); toast(S.relaxed.includes(h) ? 'このサイトだけ保護を弱めました' : '保護を元に戻しました'); break; }
    case 'unrelax': relax(a); await syncHost(); again(); render(); break;
    case 'block': S.set.block = !S.set.block; await syncHost(); if (DEMO && cur()?.url) mount(cur(), true); again(); render(); break;
    case 'danger': S.set.danger = !S.set.danger; await syncHost(); again(); save(); break;
    case 'leave': { const t = cur(); t.danger = t.error = null; document.getElementById('e-' + t.id)?.remove(); if (can(-1)) history1(-1); else { view(t)?.remove(); t.url = ''; t.title = ''; t.hist = []; t.at = 0; } render(); break; }
    case 'goreal': { cur().danger = null; go('https://' + a + '/'); break; }
    case 'risk': { const t = cur(), g = t.danger; (g.kind === 'like' && !DEMO ? S.dangerOk : live.ok).push(g.host); t.danger = null; await syncHost(); go(g.url); break; }
    case 'listsnow': toast('一覧を更新しています'); live.lists = await host.call('lists.refresh'); again(); break;
    case 'upcheck': live.update = await host.call('update.check'); again(); break;
    case 'upinstall': live.update = await host.call('update.install'); again(); break;
    case 'restart': saveNow(); host.call('update.restart'); break;
    case 'extpick': extAsk = await host.call('ext.pick'); again(); break;
    case 'extcancel': extAsk = null; again(); break;
    case 'extadd': { const x = await host.call('ext.add', extAsk.token); extAsk = null; again(); toast(x.err ? '入れましたが、読み込めませんでした' : `${x.name} を入れました。開いているページは再読み込みで反映されます`); break; }
    case 'exttoggle': await host.call('ext.toggle', a); again(); break;
    case 'extdel': if (el.dataset.sure) { await host.call('ext.remove', a); again(); } else { el.dataset.sure = 1; el.style.color = 'var(--mark)'; toast('もう一度押すと削除します'); } break;
    case 'extopen': case 'extopt': if (S.space === 'private') toast('「記録しない」スペースでは働きません'); else if (!await host.call('ext.open', a, 'persist:space-' + S.space, c === 'extopen' ? 'popup' : 'options')) toast('先にこのスペースでページを開いてください'); break;
    case 'sypw': S.set.syncPw = !S.set.syncPw; await syncHost(); again(); save(); syncSoon(); break;
    case 'vown': vMode = 'own'; again(); break;
    case 'syjoin': syJoin = !!a; again(); break; case 'symode': syMode = a; again(); break;
    case 'syfolder': syFolder = await host.call('sync.folder') || syFolder; again(); break;
    case 'syncnow': await syncNow(); toast(live.syErr || (live.syAt ? '同期しました' : '同期はまだ始まっていません')); break;
    case 'sycode': syShow = await host.call('sync.code'); again(); break; case 'sycopy': copy(syShow); break; case 'syhide': syShow = ''; again(); break;
    case 'systop': await host.call('sync.stop'); live.peers = []; live.syAt = 0; live.syErr = ''; again(); toast('同期をやめました。この端末のデータは残ります'); break;
    case 'http': S.httpOk.push(a); await syncHost(); go(cur().error.url.replace(/^https:/, 'http:')); break;
    case 'star': { const t = cur(); if (!t?.url) break; const i = S.marks.findIndex(m => m.url === t.url); if (i < 0) { S.marks.unshift({ url: t.url, title: t.title, t: Date.now() }); delete S.dead[t.url]; } else { S.marks.splice(i, 1); S.dead[t.url] = Date.now(); } syncSoon(); toast(i < 0 ? 'ブックマークに入れました' : 'ブックマークから外しました'); render(); break; }
    case 'delmark': S.dead[a] = Date.now(); S.marks = S.marks.filter(m => m.url !== a); syncSoon(); save(); again(); renderBar(); break;
    case 'markbar': S.markBar = !S.markBar; renderBar(); save(); if (sheetNow === 'settings' || sheetNow === 'marks') again(); else if (S.markBar && !cur()?.url) toast('ページを開くと、アドレス欄の下に並びます'); break;
    case 'markgo': go(a); break;
    case 'closed': histC = a !== 'no'; if (sheetNow === 'history') again(); else sheet('history'); break;
    case 'season': S.season = a || (S.season === 'off' ? 'auto' : 'off'); save(); render(); again(); if (!a) toast(S.season === 'off' ? '季節の景色をしまいました' : `季節の景色を出しました: ${Season.NAMES[Season.auto()]}`); break;
    case 'todotick': { const x = S.todos.find(y => y.id === a); if (!x) break; const nx = Due.tick(x); if (nx) toast(nx); else if (!sheetNow && x.done) toast(`済みにしました: ${x.s.slice(0, 24)}`); save(); render(); if (sheetNow === 'todo') again(); break; }
    case 'tododel': S.todos = S.todos.filter(x => x.id !== a); save(); render(); again(); break;
    case 'todoclear': S.todos = S.todos.filter(x => !x.done); save(); render(); again(); break;
    case 'puzzle': await sheet('rest'); $('.pzw')?.scrollIntoView({ block: 'center' }); break;
    case 'dopen': { const [d, ...x] = a.split(':'); Daily.open(d, x.join(':')); break; }
    case 'days': await sheet('todo'); $('#dy-n')?.scrollIntoView({ block: 'center' }); break;
    case 'daydel': S.days = S.days.filter(x => x.id !== a); save(); render(); again(); break;
    case 'breath': Breath.open(S.breath); break;
    case 'bmode': S.breath.m = a; save(); again(); break; case 'bmin': S.breath.min = +a; save(); again(); break;
    case 'stimer': stm = +a; Sound.timer(stm); again(); break;
    case 'todohome': S.todoHome = !S.todoHome; homeKey = ''; save(); render(); again(); break;
    case 'jumpdel': S.jumps = S.jumps.filter(j => j.k !== a); save(); again(); break;
    case 'vaudit': vMode = vMode === 'audit' && sheetNow === 'vault' ? '' : 'audit'; await sheet('vault'); break;
    case 'fullshot': { if (!desk()) break; toast('ページ全体を撮っています'); const r = await host.call('page.full', cur().wc); toast(`ダウンロードに保存しました: ${r.name}${r.cut ? '（長いので途中まで）' : ''}`); break; }
    case 'every': { if (!desk()) break; const t = cur(); if (a) { t.every = +a; t.everyAt = Date.now(); t.everyHost = hostOf(t.url); renderTabs(); toast(`${a}分ごとに読み直します`); } else pop($('[data-do=tools]'), `<h2>自動で読み直す</h2><p>この間隔で開き直します。書きかけの入力は消えるので、見るだけのページで使ってください。別のサイトへ移ると止まります。</p><div class="tools">${[1, 5, 15, 30, 60].map(n => `<button data-do="every:${n}" aria-pressed="${t.every === n}"><b>${n}</b><span>分</span></button>`).join('')}${t.every ? `<button data-do="everyoff:${t.id}">${icon('stop')}<span>やめる</span></button>` : ''}</div>`); break; }
    case 'everyoff': if (on) { on.every = 0; renderTabs(); toast('自動の読み直しをやめました'); } break;
    case 'mfolder': popFrom === el && el ? closePop() : pop(el, `<h2 class="cut">${esc(a)}</h2>${S.marks.filter(m => m.f === a).slice(0, 100).map(m => `<button class="mi" data-do="markgo:${esc(m.url)}" title="${esc(m.url)}">${mdot(m)}<span class="cut">${esc(m.title || hostOf(m.url))}</span></button>`).join('')}`); break;
    case 'markf': markF = a === 'all' ? null : a.slice(1); markE = null; again(); break;
    case 'markedit': markE = markE === a ? null : a; await sheet('marks'); $('#mk-t')?.focus(); break;
    case 'foldrop': S.marks.forEach(m => { if (m.f === a) { delete m.f; m.t = Date.now(); } }); markF = null; syncSoon(); save(); again(); renderBar(); toast('フォルダーをなくしました。ブックマークは残っています'); break;
    case 'tableft': case 'tabright': moveTab(on, c === 'tableft' ? -1 : 1); break;
    case 'full': { const f = DEMO ? !document.fullscreenElement : await host.call('win.full'); if (DEMO) await (f ? document.documentElement.requestFullscreen() : document.exitFullscreen()); setFull(f); break; }
    case 'print': if (a) { closePop(); const r = await host.call('page.print', cur().wc, S.print); if (r === 'none') toast('使えるプリンターが見つかりません。「PDFに保存」は使えます'); else if (r === 'fail') toast('印刷できませんでした。プリンターの状態を確かめてください'); } else if (desk()) popFrom && $('#pop .paper1') ? closePop() : printPop(); break;
    case 'prset': { const [k, v] = a.split('='); S.print[k] = k === 'scale' ? +v : k === 'land' ? v === '1' : !S.print[k]; save(); printPop(a); break; }
    case 'desklink': toast(await host.call('desk.link') ? 'デスクトップに置きました' : '置けませんでした'); break;
    case 'refno': delete $('#ask').dataset.ref; $('#ask').hidden = true; break;
    case 'refopen': { let ok = false; try { ok = await host.call('refused.open', a); } catch {} delete $('#ask').dataset.ref; $('#ask').hidden = true; toast(ok ? '普段のブラウザで開きました' : '普段のブラウザを開けませんでした'); break; }
    case 'mark': case 'markc': {
      if (c === 'markc') { const l = S.lines[el.dataset.u]?.l.find(x => x.id === a); if (l) { l.c = { a: 'b', b: 'c', c: 'a' }[l.c]; save(); again(); S.tabs.forEach(t => lineKey(t.url) === el.dataset.u && paintLines(t)); } break; }
      if (!page()) break; const t = cur(); if (t.space === 'private') { toast('「記録しない」スペースのページには残しません'); break; }
      const q = DEMO ? pageMarks('pick', view(t).querySelector('.pg') || view(t)) : await host.call('page.mark', t.wc).catch(() => null); if (!q) { toast('先に、線を引きたい文字を選んでください'); break; } if (q.long) { toast('一度に引けるのは3000字までです'); break; }
      const k = lineKey(t.url), p = S.lines[k] ||= { title: t.title, l: [] }; p.title = t.title; if (!p.l.some(x => x.s === q.s && x.pre === q.pre)) p.l.push({ id: uid(), ...q, c: 'a', t: Date.now() }); save(); await paintLines(t); toast('線を引きました。次に開いたときも残ります'); break;
    }
    case 'linego': { const k = el.dataset.u; closeSheet(); const t = S.tabs.find(x => x.space === S.space && lineKey(x.url) === k); lineGo = a; if (t) { select(t.id); if (view(t) && !t.loading) paintLines(t, true); } else go(k, { fresh: !!cur()?.url }); if (DEMO) paintLines(cur(), true); break; }
    case 'linedel': { const k = el.dataset.u, p = S.lines[k]; if (!p) break; p.l = p.l.filter(x => x.id !== a); if (!p.l.length) delete S.lines[k]; save(); again(); S.tabs.forEach(t => lineKey(t.url) === k && paintLines(t)); break; }
    case 'linecopy': { const p = S.lines[a]; if (p) await copy(p.l.map(x => x.s).join('\n\n') + `\n\n${p.title}\n${a}`); break; }
    case 'hide': { if (!page() || !desk()) break; const t = cur(), h = hostOf(t.url); if (t.space === 'private') { toast('「記録しない」スペースでは使えません'); break; } view(t).focus(); const r = await host.call('page.hide', t.wc).catch(() => null); if (!r || hostOf(t.url) !== h) break; (S.hide[h] ||= []).push(r); save(); S.tabs.forEach(x => hostOf(x.url) === h && paintHide(x)); toast('隠しました。盾のボタンから戻せます'); break; }
    case 'unhide': { const h = hostOf(cur()?.url || ''); if (!S.hide[h]) break; a === 'all' ? S.hide[h] = [] : S.hide[h].pop(); if (!S.hide[h].length) delete S.hide[h]; save(); S.tabs.forEach(x => hostOf(x.url) === h && paintHide(x)); toast('戻しました'); break; }
    case 'watchadd': { if (!page() || !desk()) break; const t = cur(); if (t.space === 'private') { toast('「記録しない」スペースのページは見張れません'); break; } if (S.watch.some(w => w.url === t.url)) { sheet('watch'); break; } if (S.watch.length >= 20) { toast('見張れるのは20ページまでです'); break; }
      let r; try { r = await host.call('watch.get', 'persist:space-' + t.space, t.url, null); } catch { toast('このページは見張れませんでした'); break; } if (r.chars < 60) { toast('文字をあとから組み立てるページなので、見張れません'); break; }
      S.watch.unshift({ id: uid(), url: t.url, title: t.title, space: t.space, every: 60, at: Date.now(), marks: r.marks, news: null }); save(); await sheet('watch'); toast('見張りを始めました'); break; }
    case 'watchnow': { const w = S.watch.find(x => x.id === a); if (w) { el.disabled = true; await look(w); again(); toast(w.err ? '確かめられませんでした' : w.news ? '変わっています' : '変わっていません'); } break; }
    case 'watchopen': { const w = S.watch.find(x => x.id === a); if (!w) break; closeSheet(); w.news = null; save(); if (S.space !== w.space) setSpace(w.space); go(w.url, { fresh: !!cur()?.url }); break; }
    case 'watchdel': S.watch = S.watch.filter(x => x.id !== a); save(); again(); break;
    case 'timeon': S.timeOn = !S.timeOn; save(); again(); break;
    case 'timeclear': S.time = {}; save(); again(); break;
    case 'tonemix': Sound.mix = !Sound.mix; toneChip(); again(); break;
    case 'tone': if (!a) Sound.stop(); else { Sound.volume = S.vol / 100; if (!Sound.tap(a)) toast('重ねられるのは3つまでです'); } if (!Sound.kind) stm = 0; toneChip(); again(); break;
    case 'warm': S.warm = +a; paintWarm(); save(); again(); break;
    case 'warmnight': S.warmNight = !S.warmNight; paintWarm(); save(); again(); break;
    case 'keep': { if (!page()) break; const t = cur(); if (t.space === 'private') { toast('「記録しない」スペースのページは残しません'); break; } const r = await article(t); if (!r) break; await reads('put', { id: t.url, url: t.url, title: r.title || t.title, blocks: r.blocks, t: Date.now() }); toast('あとで読むに入れました。電波がなくても読めます'); break; }
    case 'readopen': { const r = await reads('get', a); if (!r) break; closeSheet(); hush(); const e = $('#saved'); e.innerHTML = readerHtml(r, r.url, 'readclose', '閉じる'); e.style.setProperty('--rs', S.readSize + 'px'); e.hidden = false; e.scrollTop = 0; e.querySelector('button').focus(); break; }
    case 'readclose': hush(); $('#saved').hidden = true; $('#saved').innerHTML = ''; sheet('reads'); break;
    case 'readdel': await reads('delete', a); again(); break;
    case 'setnew': { const l = inSpace().filter(t => t.url); if (S.space === 'private') { toast('「記録しない」スペースのタブは残しません'); break; } if (!l.length) { toast('束にするタブがありません'); break; } S.sets.unshift({ id: uid(), name: `${(l[0].title || hostOf(l[0].url)).slice(0, 24)}${l.length > 1 ? `と、ほか${l.length - 1}件` : ''}`, tabs: l.map(t => ({ url: t.url, title: t.title })), t: Date.now() }); save(); await sheet('sets'); toast(`${l.length}個のタブを束にしました`); break; }
    case 'setopen': { const s = S.sets.find(x => x.id === a); if (!s) break; closeSheet(); const l = s.tabs.map(x => { const t = newTab(S.space, x.url, x.title); t.sleep = true; return t; }); S.tabs.push(...l); select(l[0].id); break; }
    case 'setdel': if (el.dataset.sure) { S.sets = S.sets.filter(x => x.id !== a); save(); again(); } else { el.dataset.sure = 1; el.style.color = 'var(--mark)'; toast('もう一度押すと削除します'); } break;
    case 'focusmin': S.focus.min = +a; save(); again(); break;
    case 'focusgo': { const l = focusSites($('#fs').value); if (!l.length) { toast('開かないサイトを1つ以上入れてください'); $('#fs').focus(); break; } S.focus = { sites: l, min: S.focus.min, from: Date.now(), until: Date.now() + S.focus.min * 6e4 }; await syncHost(); save(); tickFocus(); S.tabs.filter(t => t.url && focusHit(t.url)).forEach(t => { t.danger = { kind: 'focus', host: hostOf(t.url), url: t.url }; t.error = { code: '', url: t.url }; view(t)?.remove(); fail(t); }); render(); again(); break; }
    case 'focusend': S.focus.until = 0; await syncHost(); endFocus(false); break;
    case 'qr': if (page()) qrPop(); break;
    case 'speed': if (a) { const n = await host.call('page.speed', cur().wc, +a); toast(n ? `${a}倍で再生します` : '動画や音声が見つかりません'); } else if (desk()) pop($('[data-do=tools]'), `<h2>動画の速さ</h2><p>声の高さは変わりません。</p><div class="tools">${[0.5, 0.75, 1, 1.25, 1.5, 2].map(x => `<button data-do="speed:${x}"><b>${x}</b><span>倍</span></button>`).join('')}</div>`); break;
    case 'lookauto': S.lookAuto = !S.lookAuto; if (S.lookAuto) { S.lookKept = S.look; byTime(); } else { S.look = S.lookKept; render(); } render(); again(); save(); toast(S.lookAuto ? '景色を時刻に合わせます' : '元の景色に戻しました'); break;
    case 'backup': if (DEMO) { toast('デスクトップ版で使えます'); break; } if (await host.call('backup.save', JSON.stringify({ kind: 'ground-backup', v: 1, marks: S.marks, notes: S.notes, sets: S.sets, todos: S.todos, days: S.days, daily: Daily.copyOf(), jumps: S.jumps, tiles: S.tiles, look: S.lookAuto ? S.lookKept : S.look, pos: S.pos, focusSites: S.focus.sites }, null, 1))) toast('控えを保存しました'); break;
    case 'tools': if (page()) popFrom === el && el ? closePop() : toolsPop(el || $('[data-do=tools]')); break;
    case 'reader': if (!page()) break; if (document.getElementById('r-' + cur().id)) { closeReader(cur()); render(); } else await openReader(cur()); break;
    case 'rsize': S.readSize = Math.max(14, Math.min(32, S.readSize + 2 * a)); document.querySelectorAll('.reader').forEach(e => e.style.setProperty('--rs', S.readSize + 'px')); save(); break;
    case 'speak': await speak(); break;
    case 'split': if (!page()) break; if (pair()) { live.pair = null; render(); } else splitPop(); break;
    case 'splitwith': beside(on); break;
    case 'dark': { if (!page()) break; const h = hostOf(cur().url), i = S.dark.indexOf(h); i < 0 ? S.dark.push(h) : S.dark.splice(i, 1); S.tabs.filter(t => hostOf(t.url) === h).forEach(paintDark); save(); toast(i < 0 ? 'このサイトを暗く表示します' : '元の明るさに戻しました'); break; }
    case 'shot': case 'pdf': { if (!desk()) break; if (c === 'shot') await new Promise(r => setTimeout(r, 120)); else toast('PDFを作っています'); toast(`ダウンロードに保存しました: ${await host.call('page.' + c, cur().wc, S.print)}`); break; }
    case 'pip': { if (!desk()) break; const r = await host.call('page.pip', cur().wc); toast(r === 'none' ? '再生できる動画が見つかりません' : r === 'on' ? '小窓に出しました。もう一度選ぶと戻ります' : '元の場所に戻しました'); break; }
    case 'forget': if (!desk()) break; if (el && !el.dataset.sure) { el.dataset.sure = 1; el.style.color = 'var(--mark)'; el.lastChild.textContent = 'もう一度押すと、ログイン状態も消えます'; break; } closePop(); await host.call('page.forget', cur().wc); toast('このサイトのCookieと保存データを消しました'); break;
    case 'pin': { if (!on) break; on.pin = !on.pin; const l = S.tabs; l.splice(l.indexOf(on), 1); const last = l.findLastIndex(t => t.space === on.space && t.pin); l.splice(on.pin || last >= 0 ? last + 1 : 0, 0, on); render(); break; }
    case 'mute': if (!on?.url) break; on.mute = !on.mute; try { view(on)?.setAudioMuted?.(on.mute); } catch {} render(); break;
    case 'dup': if (on?.url) go(on.url, { tab: on, fresh: true }); break;
    case 'others': { const l = S.tabs.filter(t => t.space === on.space && t !== on && !t.pin); select(on.id); l.forEach(t => closeTab(t.id)); toast(`${l.length}個のタブを閉じました`); break; }
    case 'notenew': noteId = newNote('', a === 'page' ? cur()?.url && cur() : null).id; await sheet('notes'); $('#note').focus(); break;
    case 'note': noteId = a; await sheet('notes'); break; case 'noteback': S.notes = S.notes.filter(n => n.id !== noteId || n.text.trim()); noteId = null; again(); save(); break;
    case 'notecopy': copy(S.notes.find(n => n.id === a).text); break;
    case 'notedel': if (el.dataset.sure) { S.notes = S.notes.filter(n => n.id !== a); noteId = null; save(); again(); } else { el.dataset.sure = 1; el.style.color = 'var(--mark)'; toast('もう一度押すと削除します'); } break;
    case 'dlpause': case 'dlresume': case 'dlcancel': case 'dlopen': case 'dlshow': if (!await host.call('dl.act', a, c.slice(2)) && c !== 'dlcancel') toast('ファイルが見つからないか、開けませんでした'); break;
    case 'dlforget': await host.call('dl.act', a, 'forget'); live.dl = live.dl.filter(d => d.id !== a); again(); break;
    case 'delhist': { const i = S.history.findIndex(h => h.t === +a); if (i >= 0) S.history.splice(i, 1); save(); again(); break; }
    case 'delday': if (el.dataset.sure) { S.history = S.history.filter(h => day(new Date(h.t)) !== a); save(); again(); } else { el.dataset.sure = 1; el.textContent = 'もう一度押すと消えます'; } break;
    case 'clearhist': S.history = []; S.time = {}; save(); again(); break;
    case 'recmode': vMode = 'recover'; again(); break; case 'vadd': vMode = vMode === 'add' ? '' : 'add'; again(); break;
    case 'gen': { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789-_.!'; let s = ''; while (s.length < 20) { const b = crypto.getRandomValues(new Uint8Array(1))[0]; if (b < 256 - 256 % A.length) s += A[b % A.length]; } $('#a3').value = s; break; }
    case 'vdemo': await vault.add([{ title: '海辺の町の図書館', url: 'https://library.example', user: 'umibe-0142', pass: 'shiokaze-mihon-12' }, { title: '受信箱', url: 'https://mail.example', user: 'mihon', pass: 'mihon-no-kagi-34' }]); again(); toast('見本を入れました。図書館のページで鍵のボタンを試せます'); break;
    case 'vlock': await vault.lock(); vMode = ''; if (sheetNow === 'vault') again(); toast('金庫を施錠しました'); break;
    case 'vshow': { const e = document.getElementById('p-' + a); if (e.textContent) e.textContent = ''; else { e.textContent = await vault.reveal(a); setTimeout(() => { if (e.isConnected) e.textContent = ''; }, 15000); } break; }
    case 'vcopy': copy(await vault.reveal(a)); break;
    case 'vdel': { if (el.dataset.sure) { await vault.remove(a); again(); syncSoon(); } else { el.dataset.sure = 1; el.style.color = 'var(--mark)'; toast('もう一度押すと削除します'); setTimeout(() => { delete el.dataset.sure; el.style.color = ''; }, 3000); } break; }
    case 'copycode': copy(vCode); break; case 'codeok': vCode = ''; again(); break;
    case 'zoomin': zoom(1); break; case 'zoomout': zoom(-1); break; case 'zoom0': zoom(0); break;
    case 'devtools': if (!DEMO) view(cur())?.openDevTools(); break;
    case 'find': if (desk()) { $('#find').hidden = false; $('#find-q').select(); $('#find-q').focus(); } break;
    case 'findnext': findRun(1); break; case 'findprev': findRun(-1); break;
    case 'findclose': findClose(); break;
    case 'allow': case 'once': case 'deny': {
      const q = live.asks.find(x => x.id === a); live.asks = live.asks.filter(x => x !== q); showAsk(); if (!q) break;
      if (c !== 'once' && !q.private) { for (const k of q.kinds) setPerm(q.host, k, c); await syncHost(); save(); }
      await host.call('answer', a, c !== 'deny', c === 'once' ? 'once' : 'always'); if (sheetNow === 'privacy') again(); if (c === 'deny' && !q.private) toast('断りました。盾のボタンからいつでも変えられます'); break;
    }
    case 'pmode': S.permAll = a === 'strict' ? { ...STRICT } : {}; await syncHost(); save(); again(); toast(a === 'strict' ? 'きびしい設定にしました。サイトごとの設定はそのままです' : 'ふつうの設定に戻しました'); break;
    case 'pdel': delete S.perm[a]; host?.call('perm.forget', a); await syncHost(); save(); again(); break;
    case 'pclear': S.asked = []; save(); again(); break;
  }
}
const copy = async s => { try { await navigator.clipboard.writeText(s); toast('写しました'); } catch { toast('写せませんでした。手で選んで写してください'); } };
const guardAct = (c, el) => act(c, el).catch(e => { console.error(e); toast(vErr(e)); if (/locked/.test(e.message)) again(); });

document.addEventListener('click', e => {
  const x = e.target.closest('[data-close]'); if (x) return closeTab(x.dataset.close);
  const d = e.target.closest('[data-do]'); if (d) return guardAct(d.dataset.do, d);
  const o = e.target.closest('[data-open]'); if (o) { closeSheet(); return go(o.dataset.open, { fresh: !!cur()?.url }); }
  const f = e.target.closest('[data-fill]'); if (f) { closePop(); vault.fill(cur().wc, f.dataset.fill).then(ok => toast(ok ? '入力しました' : '入力できる欄が見つかりません')); return; }
  const t = e.target.closest('.tab'); if (t) return Date.now() - dropped < 80 ? undefined : select(t.dataset.id);
  if (e.target.id === 'veil') { closePalette(); closeSheet(); }
});
document.addEventListener('pointerdown', e => { if (!e.target.closest('#pop') && !popFrom?.contains(e.target)) closePop(); }, true);
document.addEventListener('contextmenu', e => { const el = e.target.closest('.tab'), t = el && S.tabs.find(x => x.id === el.dataset.id); if (t) { e.preventDefault(); tabPop(el, t); } });
document.addEventListener('input', e => { if (e.target.id === 'vol') { S.vol = +e.target.value; Sound.volume = S.vol / 100; save(); return; } if (e.target.id === 'mk-q') { markQ = e.target.value; $('#mk-l').innerHTML = markRows(); return; } if (e.target.id === 'hs-q') { histQ = e.target.value; $('#hs-l').innerHTML = histRows(); return; } if (e.target.id !== 'note') return; const n = S.notes.find(x => x.id === noteId); if (n) { n.text = e.target.value; n.t = Date.now(); clearTimeout(noteT); noteT = setTimeout(save, 200); } });
addEventListener('resize', () => { if (live.pair) render(); else if (S.markBar) fitMarks(); });
document.addEventListener('auxclick', e => { const t = e.button === 1 && e.target.closest('.tab'); if (t) closeTab(t.dataset.id); const m = e.button === 1 && e.target.closest('[data-do^="markgo:"]'); if (m) { closePop(); go(m.dataset.do.slice(7), { fresh: true, back: true }); } });
addEventListener('blur', () => { if (!DEMO) closePop(); });
document.addEventListener('submit', async e => {
  const f = e.target.dataset.form; if (!f) return; e.preventDefault(); const er = e.target.querySelector('.err'), b = e.target.querySelector('.btn'), v = id => $('#' + id).value; er.textContent = ''; b.disabled = true;
  try {
    if (f === 'setup') { if (v('m1') !== v('m2')) throw new Error('mismatch'); vCode = await vault.setup(v('m1')); }
    if (f === 'unlock') await vault.unlock(v('m1'));
    if (f === 'recover') { await vault.recover(v('rc'), v('m1')); toast('新しいマスターパスワードに変えました'); }
    if (f === 'add') { const o = GroundVault.originOf(v('a1')); if (!o) throw new Error('https'); await vault.add([{ title: hostOf(o), url: o, user: v('a2'), pass: v('a3') }]); }
    if (f === 'join') { const n = await vault.join(v('j1')); live.foreign = false; toast(n ? `${n}件を移して、ひとつの金庫にしました` : 'この端末でも使えるようになりました'); }
    if (f === 'place') { const la = +v('pl-a').trim(), lo = +v('pl-o').trim(); if (!v('pl-a').trim() || !v('pl-o').trim() || !(Math.abs(la) <= 90 && Math.abs(lo) <= 180)) throw new Error('place'); S.place = { name: '自分で入れた場所', lat: la, lon: lo }; placeOwn = false; await syncHost(); save(); toast('教える位置を変えました'); }
    if (f === 'mark') {
      const m = S.marks.find(x => x.url === markE); let u = v('mk-u').trim(); if (!/^[a-z][\w+.-]*:/i.test(u)) u = 'https://' + u; try { u = /^https?:/i.test(u) ? new URL(u).href : ''; } catch { u = ''; } if (!u) throw new Error('murl'); if (u !== markE && S.marks.some(x => x.url === u)) throw new Error('mdup');
      if (m) { const fo = v('mk-f').trim().slice(0, 30); if (u !== m.url) { S.dead[m.url] = Date.now(); delete S.dead[u]; } Object.assign(m, { url: u, title: v('mk-t').trim() || hostOf(u), t: Date.now() }); if (fo) m.f = fo; else delete m.f; if (markF !== null && markF !== fo) markF = null; } markE = null; syncSoon(); save(); renderBar();
    }
    if (f === 'day') { const x = Days.read(e.target); if (typeof x === 'string') { er.textContent = x; e.target.querySelector('.btn').disabled = false; return; } S.days.push({ id: uid(), ...x }); save(); render(); await sheet('todo'); $('#dy-n')?.scrollIntoView({ block: 'center' }); return; }
    if (f === 'todo') { const s = v('td-n').trim().slice(0, 200); if (!s) throw new Error('fname'); S.todos.unshift({ id: uid(), s, done: false, t: Date.now(), ...Due.take() }); save(); render(); await sheet('todo'); return; }
    if (f === 'jump') {
      const k = v('jp-k').trim().toLowerCase(); let u = v('jp-u').trim(); if (!/^\S{1,12}$/.test(k)) throw new Error('jkey'); if (jumpOf(k)) throw new Error('jdup'); if (!/^https?:/i.test(u)) u = 'https://' + u; if (!u.includes('%s') || !hostOf(u.replaceAll('%s', 'x'))) throw new Error('jurl');
      S.jumps.push({ k, name: v('jp-n').trim().slice(0, 30) || hostOf(u.replaceAll('%s', 'x')), url: u }); save(); toast(`「${k} 言葉」で探せます`);
    }
    if (f === 'folder') { const n = v('fo-n').trim().slice(0, 30); if (!n) throw new Error('fname'); S.marks.forEach(m => { if (m.f === markF && n !== markF) { m.f = n; m.t = Date.now(); } }); markF = n; syncSoon(); save(); renderBar(); toast('フォルダーの名前を変えました'); }
    if (['setup', 'recover', 'add', 'join'].includes(f)) syncSoon();
    if (f === 'sync') { const c = await host.call('sync.start', { mode: syMode, target: syMode === 'folder' ? syFolder : v('sy-t'), name: v('sy-n'), code: syJoin ? v('sy-c') : '' }); live.sync = { on: true }; if (!syJoin) { syShow = c; S.marks.forEach(m => { m.t ||= Date.now(); }); if (!S.prefsT) S.prefsT = Date.now(); } syncNow(); }
    vMode = ''; again();
  } catch (x) { er.textContent = { murl: 'https:// で始まるアドレスを入れてください。', mdup: 'このアドレスは、もう入っています。', fname: '文字を入れてください。', jkey: '合図は、空白のない12文字までにしてください。', jdup: 'その合図は、もう使っています。', jurl: '言葉が入る場所を %s にしたアドレスを入れてください。' }[x.message] || (x.message === 'place' ? '緯度は-90から90、経度は-180から180の数字で入れてください。' : x.message === 'mismatch' ? '二つの入力が違います。' : x.message === 'https' ? 'https で始まるアドレスを入れてください。' : f === 'sync' ? x.message.replace(/^.*Error: /, '') : vErr(x)); b.disabled = false; }
});
function csv(t) { const rows = [[]]; let c = '', q = false; for (let i = 0; i < t.length; i++) { const x = t[i]; if (q) { if (x === '"') { if (t[i + 1] === '"') { c += x; i++; } else q = false; } else c += x; } else if (x === '"') q = true; else if (x === ',') { rows.at(-1).push(c); c = ''; } else if (x === '\n') { rows.at(-1).push(c.replace(/\r$/, '')); c = ''; rows.push([]); } else c += x; } rows.at(-1).push(c.replace(/\r$/, '')); return rows.filter(r => r.length > 1); }
document.addEventListener('change', async e => {
  const el = e.target;
  if (el.dataset.perm) { const [h, k] = el.dataset.perm.split('|'); if (h) { setPerm(h, k, el.value); if (el.value === 'follow') host?.call('perm.forget', h, k); } else if (el.value === DEFS[k]) delete S.permAll[k]; else S.permAll[k] = el.value; await syncHost(); save(); if (sheetNow === 'privacy') again(); else toast('変えました。ページを再読み込みすると反映されます'); }
  if (el.dataset.every) { const w = S.watch.find(x => x.id === el.dataset.every); if (w) { w.every = +el.value; save(); } }
  if (el.dataset.place !== undefined) { if (el.value === 'own') placeOwn = true; else { placeOwn = false; S.place = el.value === 'os' ? null : { ...PLACES[el.value] }; await syncHost(); save(); } again(); }
  if (el.dataset.set) { S.set[el.dataset.set] = /^\d+$/.test(el.value) ? +el.value : el.value; await syncHost(); save(); }
  if (el.dataset.tile) { const [i, k] = el.dataset.tile.split(','); if (el.value.trim()) S.tiles[i][k] = el.value.trim(); render(); syncSoon(); }
  if (el.dataset.file && el.files[0]) {
    const txt = await el.files[0].text();
    if (el.dataset.file === 'backup') { const n = restore(txt); if (n) { syncSoon(); render(); again(); toast(`控えから、ブックマーク${n[0]}件、メモ${n[1]}件、束${n[2]}件を足しました`); } else toast('Groundの控えとして読めませんでした'); }
    else if (el.dataset.file === 'marks') { const have = new Set(S.marks.map(m => m.url)), n = [...new DOMParser().parseFromString(txt, 'text/html').querySelectorAll('a[href]')].map(a => ({ url: a.getAttribute('href'), title: a.textContent.trim(), t: Date.now(), ...((f => f && { f })(folderOf(a))) })).filter(m => /^https?:/i.test(m.url) && !have.has(m.url) && have.add(m.url)); S.marks.push(...n); n.forEach(m => { delete S.dead[m.url]; }); syncSoon(); save(); again(); toast(n.length ? `${n.length}件を取り込みました` : '新しいブックマークは見つかりませんでした'); }
    else { const [h, ...r] = csv(txt.replace(/^\ufeff/, '')), at = (...n) => h?.findIndex(x => n.includes(x.trim().toLowerCase())) ?? -1, u = at('url', 'login_uri', 'website'), n = at('username', 'login_username', 'user'), p = at('password', 'login_password'), t = at('name', 'title'); if (u < 0 || p < 0) return toast('列の見出しに url と password が必要です'); const l = r.filter(x => x[u] && x[p]).map(x => ({ url: x[u], user: x[n], pass: x[p], title: x[t] || hostOf(x[u]) })); try { await vault.add(l); again(); syncSoon(); toast(`${l.length}件を取り込みました。元のCSVは消してください`); } catch (x) { toast(vErr(x)); } }
  }
});
$('#find-q').addEventListener('keydown', e => { if (e.isComposing) return; if (e.key === 'Enter') act(e.shiftKey ? 'findprev' : 'findnext'); if (e.key === 'Escape') { e.stopPropagation(); act('findclose'); } });
let findT; $('#find-q').addEventListener('input', () => { clearTimeout(findT); findT = setTimeout(() => findRun(0), 150); });
addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (drag?.on) return dropTab(false); if (!$('#saved').hidden) guardAct('readclose'); else if (!$('#pop').hidden) closePop(); else if (!$('#palette').hidden) closePalette(); else closeSheet(); return; }
  if (e.key === 'Tab' && sheetNow) { const f = [...$('#sheet').querySelectorAll('button,input:not([hidden]),select')].filter(x => x.offsetParent); const a = f[0], z = f.at(-1); if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
  if (!DEMO || !(e.ctrlKey || e.metaKey) || e.altKey) return; // デスクトップ版はメニューが受け取る
  const c = { k: 'palette', d: 'star', ',': 'settings', 1: 'space1', 2: 'space2', 3: 'space3' }[e.key]; if (c) { e.preventDefault(); guardAct(c); }
});

/* ===== 本体からの知らせ ===== */
const byWc = id => S.tabs.find(t => t.wc === id);
let dirty; const later = () => { dirty ||= setTimeout(() => { dirty = 0; renderBar(); save(); }, 300); };
host?.on((type, d) => {
  if (type === 'blocked') { S.counts[day()] = (S.counts[day()] || 0) + 1; const t = byWc(d.wc); if (t) live.per.set(t.id, (live.per.get(t.id) || 0) + 1); if (t?.space !== 'private') { const x = live.log.find(y => y.host === d.host && y.site === d.site); x ? x.n++ : live.log.unshift({ ...d, n: 1 }); live.log.length = Math.min(live.log.length, 500); } later(); }
  if (type === 'posted') { const t = byWc(d.wc); if (t) posted.set(t.id, d.url); }
  if (type === 'upgraded') { const t = byWc(d.wc) || cur(); if (t) t.upgraded = d.host; }
  if (type === 'danger') { const t = byWc(d.wc) || cur(); if (t) { t.danger = d; t.error = { code: '', url: d.url }; t.title = '警告'; fail(t); render(); } }
  if (type === 'stopped') toast(d.kind === 'focus' ? `集中する時間なので開きませんでした: ${d.host}` : `危険なサイトの窓を止めました: ${d.host}`);
  if (type === 'lists') { live.lists = d; if (sheetNow === 'settings') again(); }
  if (type === 'update') { live.update = d; if (sheetNow === 'settings') again(); if (d.state === 'ready') toast(`新しい版 ${d.next} は、次の起動で入ります`); if (d.state === 'found') toast(`新しい版 ${d.next} があります。設定から入れられます`); }
  if (type === 'open') { const from = byWc(d.wc), left = from || cur(); go(d.url, { tab: left, fresh: true, back: d.back || d.side }); if (d.side && left) { select(left.id); beside(S.tabs[S.tabs.indexOf(left) + 1]); } }
  if (type === 'touch') { const t = byWc(d.wc); if (t && t !== cur() && pair()?.includes(t)) select(t.id); }
  if (type === 'picked') { const t = byWc(d.wc) || cur(); if (d.to === 'search') go(ENGINES[S.set.engine][1] + encodeURIComponent(d.text), { tab: t, fresh: true }); else { newNote(d.text, t); toast('メモに入れました'); } }
  if (type === 'cmd') guardAct(d);
  if (type === 'full') setFull(d);
  if (type === 'inpage' && body.classList.contains('peek')) unpeek();
  if (type === 'own') { const h = hostOf(d.url); live.own.set(h, { n: (live.own.get(h)?.n || 0) + 1, why: d.why || live.own.get(h)?.why }); }
  if (type === 'locked' && sheetNow === 'vault') { vMode = ''; again(); }
  if (type === 'download') { const i = live.dl.findIndex(x => x.id === d.id), first = i < 0; first ? live.dl.unshift(d) : live.dl[i] = d; if (sheetNow === 'downloads') again(); if (d.state === 'completed') toast(`保存しました: ${d.name}`); else if (d.state === 'interrupted') toast(`保存できませんでした: ${d.name}`); else if (d.state === 'progressing' && first) toast(`保存しています: ${d.name}`); }
  if (type === 'refused') { $('#ask').innerHTML = `<div><b>Googleがこのブラウザからのログインを断りました</b><br>${esc(d.host)} を普段のブラウザで開けます</div><button class="btn q" data-do="refno">閉じる</button><button class="btn" data-do="refopen:${d.id}">普段のブラウザで開く</button>`; $('#ask').dataset.ref = d.id; $('#ask').hidden = false; }
  if (type === 'refusedend' && $('#ask').dataset.ref === d.id) { delete $('#ask').dataset.ref; $('#ask').hidden = true; }
  if (type === 'asked') { if (!d.private) { S.asked.unshift({ host: d.host, kinds: d.kinds, ok: d.ok, how: d.how, t: Date.now() }); S.asked.length = Math.min(S.asked.length, 200); save(); } if (d.how === 'auto' && !d.ok) toast(`設定に従って断りました: ${kindNames(d.kinds)}（${d.host}）`); if (sheetNow === 'privacy' && !$('#sheet').contains(document.activeElement?.closest('input,select'))) again(); }
  if (type === 'permission') { live.asks.push(d); showAsk(); }
  if (type === 'memory') { live.mem = d.mb; if (S.set.memMB && d.mb > S.set.memMB) { const t = S.tabs.filter(x => x !== cur() && x.url && !x.sleep).sort((a, b) => a.used - b.used)[0]; if (suspend(t)) renderTabs(); } }
});
setInterval(() => { if (!S.set.sleepMin) return; const lim = Date.now() - S.set.sleepMin * 6e4; const c = cur(); if (c) c.used = Date.now(); if (S.tabs.filter(t => t.used < lim && suspend(t)).length) renderTabs(); }, 30000);

if (DEMO) { // 体験版の自動施錠（デスクトップ版は本体側で見張る）
  let last = Date.now(); for (const n of ['pointerdown', 'keydown']) addEventListener(n, () => { last = Date.now(); }, true);
  setInterval(async () => { if (Date.now() - last > S.set.autolock * 6e4 && (await vault.status()).unlocked) act('vlock'); }, 10000);
}

(async () => {
  if (host) { body.classList.add('native'); if (host.platform === 'darwin') body.classList.add('mac'); S.tabs.forEach(t => { t.sleep = !!t.url; }); const r = await syncHost(); live.trackers = r.trackers; live.osKey = r.osKey; live.lists = r.lists; live.update = r.update; live.device = r.device; }
  try { await document.fonts.load('500 12px "Noto Sans JP"'); } catch {}
  Scenes.init(); byTime(); paintWarm(); if (focusOn()) tickFocus(); setSpace(SPACES.some(s => s[0] === S.space) ? S.space : 'work');
  if (host) { live.exts = await host.call('ext.list'); live.sync = await host.call('sync.status'); if (live.sync.on) syncNow(); setInterval(() => { if (live.sync?.on) syncNow(); }, 6e4); }
})();
}
