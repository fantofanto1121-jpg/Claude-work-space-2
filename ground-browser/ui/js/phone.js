'use strict';
// スマホ版。サイトは端末のブラウザで開く（ホーム画面のアプリは、ほかのサイトを中に表示できない）
{
const $ = s => document.querySelector(s), body = document.body, main = $('#main'), esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), uid = () => crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2);
const hostOf = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } }, web = u => typeof u === 'string' && /^https?:\/\/[^\s/]/i.test(u);
const LOOKS = { strata: ['地層', '#F3EADC'], dusk: ['夕暮れ', '#26354D'], contour: ['等高線', '#18211D'], sea: ['海辺', '#D9E6E4'], snow: ['雪の夜', '#1C2740'], mori: ['森', '#E4EADB'] };
const ENGINES = { duckduckgo: ['DuckDuckGo', 'https://duckduckgo.com/?q='], google: ['Google', 'https://www.google.com/search?q='], bing: ['Bing', 'https://www.bing.com/search?q='], yahoo: ['Yahoo! JAPAN', 'https://search.yahoo.co.jp/search?p='] };
const JUMPS = { w: ['Wikipedia', 'https://ja.wikipedia.org/w/index.php?search='], yt: ['YouTube', 'https://www.youtube.com/results?search_query='], map: ['OpenStreetMap', 'https://www.openstreetmap.org/search?query='], tr: ['Google翻訳', 'https://translate.google.com/?sl=auto&tl=ja&op=translate&text='], d: ['コトバンク', 'https://kotobank.jp/search?q='] };
const TILES = [['mail', 'メール', 'https://mail.google.com/'], ['calendar', '予定表', 'https://calendar.google.com/'], ['pin', '地図', 'https://www.openstreetmap.org/'], ['doc', '資料', 'https://drive.google.com/'], ['cap', '学習', 'https://ja.wikipedia.org/'], ['book', '読みもの', 'https://www.aozora.gr.jp/']];
const COLORS = ['#A9502F', '#6F7F5C', '#A87527', '#5B4038', '#4E7480', '#8C5A6B'], colorOf = h => COLORS[[...h].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];
const TRACK = /^(utm_\w+|fbclid|gclid|dclid|gbraid|wbraid|msclkid|yclid|twclid|ttclid|igshid|mc_eid|_hsenc|_hsmi|mkt_tok|vero_id|oly_enc_id|oly_anon_id)$/i;
const clean = href => { try { const u = new URL(href); for (const k of [...u.searchParams.keys()]) if (TRACK.test(k)) u.searchParams.delete(k); return u.href; } catch { return href; } };
const KEY = 'ground-phone-1', base = { v: 1, look: 'strata', engine: 'duckduckgo', log: true, marks: [], history: [], notes: [], todos: [], todoHome: true, daily: Daily.fresh(), days: [], breath: { m: 'calm', min: 3 }, jumps: [], lookAuto: false, lookKept: 'strata', season: 'off', sets: [], tiles: TILES, focus: { sites: [], min: 25, from: 0, until: 0 }, vol: 50, guide: true, tabs: [], on: '', safari: false, how: false };
let S = {}; try { S = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {} S = { ...structuredClone(base), ...(S.v === 1 ? S : {}) }; if (!LOOKS[S.look]) S.look = 'strata';
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S.log ? S : { ...S, tabs: [], on: '' })); } catch { toast('この端末に保存できませんでした'); } };
let page = 'home', ntab = 'notes', tab = 'marks', q = '', nq = '', stm = 0, note = null, toastT, back = null;
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2600); }
const app = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true, ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const when = t => new Date(t).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const focusOn = () => S.focus.until > Date.now(), left = () => { const s = Math.max(0, Math.ceil((S.focus.until - Date.now()) / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }, clockAt = t => new Date(t).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' });

/* 開く */
const jumpOf = k => { const j = S.jumps.find(x => x.k === k); return j ? [j.name, w => j.url.split('%s').join(encodeURIComponent(w))] : Object.hasOwn(JUMPS, k) ? [JUMPS[k][0], w => JUMPS[k][1] + encodeURIComponent(w)] : null; };
function toUrl(s) { s = s.trim(); if (/^https?:\/\//i.test(s)) return s; if (!/\s/.test(s) && /^[^/?#@]+\.[a-z\u3040-\u9fff]{2,}(:\d+)?([/?#]|$)/i.test(s)) return 'https://' + s; return ENGINES[S.engine][1] + encodeURIComponent(s); }
// ホーム画面のアプリから開くと、iPhoneの表示が全体に重なりタブを出せない。Safariへ渡せばSafariのタブになる
function launch(url) {
  const a = document.createElement('a'), safari = S.safari && app && ios; if (safari) a.href = 'x-safari-' + url; else { a.href = url; a.target = '_blank'; } a.rel = 'noopener noreferrer'; document.body.append(a); a.click(); a.remove(); if (!safari) return;
  // 画面が切り替わらなければ、Safariへ渡せなかったとみなす
  const ok = () => { clearTimeout(t); removeEventListener('blur', ok); removeEventListener('pagehide', ok); document.removeEventListener('visibilitychange', ok); }, t = setTimeout(() => { ok(); if (document.hidden) return; S.safari = false; save(); draw(); sheet(`<h2>Safariで開けませんでした</h2><p>元の開き方に戻しました。</p>${mi('open', 'Groundの中で開く', 'launch')}${mi('close', 'やめる', 'off')}`); }, 3000);
  addEventListener('blur', ok); addEventListener('pagehide', ok); document.addEventListener('visibilitychange', ok);
}
let goal = '';
function open(url, title) {
  if (!web(url)) return; url = clean(url); const h = hostOf(url);
  if (focusOn() && S.focus.sites.some(x => h === x || h.endsWith('.' + x))) { toast(`集中する時間なので開きません（${clockAt(S.focus.until)}まで）`); return; }
  if (S.log) { S.history = [{ url, title: title || h, t: Date.now() }, ...S.history.filter(x => x.url !== url)].slice(0, 500); }
  // サイトの表示は端末のもので、上にGroundのタブを重ねられない。開いたものをタブとして残し、戻ったときに選べるようにする
  const t = S.tabs.find(x => x.url === url); if (!t) S.tabs = [...S.tabs, { id: uid(), url, title: title || h }].slice(-30); S.on = t ? t.id : S.tabs.at(-1).id; save();
  closeSearch(); draw(); goal = url;
  if (app && ios && !S.how) return sheet(`<h2>どこで開きますか</h2><p>タブを切り替えながら見るなら、Safariが向いています。あとで「設定」から変えられます。</p>${mi('window', 'Safariのタブで開く', 'how:1')}${mi('open', 'Groundの中で開く（1つずつ）', 'how:')}`);
  launch(url);
}
const copy = async t => { try { await navigator.clipboard.writeText(t); toast('写しました'); } catch { toast('写せませんでした'); } };

/* 画面 */
const seg = (cmd, now, l) => `<div class="seg" role="group">${l.map(([k, n]) => `<button data-do="${cmd}:${k}" aria-pressed="${k === now}">${n}</button>`).join('')}</div>`, empty = (i, t) => `<div class="empty">${icon(i)}${t}</div>`;
const item = (x, k, i) => `<div class="it"><button data-open="${esc(x.url)}" data-title="${esc(x.title)}"><span class="ltr" style="--c:${colorOf(hostOf(x.url))}">${esc([...(x.title || hostOf(x.url) || '?')][0].toUpperCase())}</span><div><b>${esc(x.title || x.url)}</b><small>${esc(hostOf(x.url))}${k === 'history' ? '　' + when(x.t) : ''}</small></div></button><button class="more" data-do="more:${k}:${i}" aria-label="${esc(x.title || x.url)}の操作">${icon('dots')}</button></div>`;
const todoRow = x => `<button class="tick" role="checkbox" aria-checked="${x.done}" data-do="todotick:${x.id}"><i>${x.done ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6.500 12.500 3.500 3.500 7.500-8.500"/></svg>' : ''}</i><span>${esc(x.s)}</span>${Due.tag(x)}</button>`;
const todoHome = () => { const l = Due.sort(S.todos.filter(x => !x.done)); const d = Days.chip(S.days); return S.todoHome && (l.length || d) ? `<div class="todos">${d}${l.slice(0, 3).map(todoRow).join('')}${l.length > 3 ? `<button class="tmore" data-do="todo">ほか${l.length - 3}件</button>` : ''}</div>` : ''; };
const todoHtml = () => { const a = Due.sort(S.todos.filter(x => !x.done)), b = S.todos.filter(x => x.done), row = x => `<div class="row td">${todoRow(x)}${Due.btn(x)}<button class="more" data-do="tododel:${x.id}" aria-label="${esc(x.s)}を消す">${icon('trash')}</button></div>${Due.edit(x)}`; return `<form class="tform" data-form="todo"><input class="sfield" id="td-n" aria-label="やること" placeholder="やることを書く" maxlength="200" autocomplete="off" enterkeyhint="done"><button class="btn">足す</button>${Due.field()}</form>${a.map(row).join('') || (b.length ? '' : empty('check', 'まだありません'))}${b.length ? `<h2>済んだこと</h2>${b.map(row).join('')}<div class="btns" style="margin-top:14px"><button class="btn q" data-do="todoclear">済んだことを消す</button></div>` : ''}<div class="row" style="margin-top:18px"><div><b>ホームに出す</b><small>いちばん近い日と、やること3件まで（期限の近い順）</small></div><button class="sw" role="switch" aria-checked="${S.todoHome}" aria-label="ホームに出す" data-do="todohome"></button></div>`; };
const strip = () => S.tabs.length ? `<div class="strip"><div class="tabs" role="list" aria-label="開いたタブ">${S.tabs.map(t => `<div class="pt${t.id === S.on ? ' on' : ''}" role="listitem"><button data-open="${esc(t.url)}" data-title="${esc(t.title)}"><i style="background:${colorOf(hostOf(t.url))}"></i><span>${esc(t.title || hostOf(t.url))}</span></button><button class="x" data-do="tabx:${t.id}" aria-label="${esc(t.title)}を閉じる">${icon('close')}</button></div>`).join('')}</div><button class="tn" data-do="tabs" aria-label="タブの一覧 ${S.tabs.length}件"><b>${S.tabs.length}</b></button></div>` : '';
const tabList = () => sheet(`<h2>タブ</h2><p>${S.tabs.length}件。押すと、そのサイトを開きます。</p><div class="list" style="margin:0">${S.tabs.map(t => `<div class="it"><button data-open="${esc(t.url)}" data-title="${esc(t.title)}"><span class="ltr" style="--c:${colorOf(hostOf(t.url))}">${esc([...(t.title || hostOf(t.url) || '?')][0].toUpperCase())}</span><div><b>${esc(t.title || t.url)}</b><small>${esc(hostOf(t.url))}</small></div></button><button class="more" data-do="tabx:${t.id}:l" aria-label="${esc(t.title)}を閉じる">${icon('close')}</button></div>`).join('')}</div>${mi('trash', 'すべて閉じる', 'tabsoff')}`);
const daysHtml = () => `<p>旅行や誕生日まで、あと何日かを数えます。いちばん近い日はホームにも出ます。</p>${Days.form()}${Days.rows(S.days) || empty('calendar', 'まだありません')}`;
const memos = () => { const w = nq.trim().toLowerCase().split(/\s+/).filter(Boolean), l = [...S.notes].filter(n => w.every(y => n.text.toLowerCase().includes(y))).sort((a, b) => !!b.pin - !!a.pin || b.t - a.t); return l.map(n => { const [h, ...r] = n.text.trim().split('\n'); return `<button class="memo" data-do="note:${n.id}"><b>${n.pin ? icon('tack') : ''}${esc(h || '何も書いていないメモ')}</b>${r.length ? `<span>${esc(r.join(' ').trim())}</span>` : ''}<small>${when(n.t)}${n.url ? '　' + esc(hostOf(n.url)) : ''}</small></button>`; }).join('') || empty('note', w.length ? '見つかりません' : 'まだありません'); };
const jumpsHtml = () => `<h2>自分の検索の近道</h2><p>「本 図鑑」のように、合図と言葉を入れて、好きなサイトの中を探せます。</p>${S.jumps.map((j, i) => `<div class="row jrow"><span class="jk">${esc(j.k)}</span><div><b>${esc(j.name)}</b><small>${esc(hostOf(j.url))}</small></div><button class="more" data-do="jumpdel:${i}" aria-label="${esc(j.name)}を消す">${icon('trash')}</button></div>`).join('')}<div class="btns" style="margin-top:12px"><button class="btn q" data-do="jumpnew">${icon('plus')}近道を足す</button></div>`;
const PAGES = {
  home: () => `<div class="home">${strip()}${Daily.pill()}${logo}<h1 class="wm">Ground</h1><div class="date">${new Date().toLocaleDateString('ja-JP', { month: 'long', day: 'numeric', weekday: 'long' })}</div>${focusOn() ? `<button class="run" data-do="page:rest">${icon('focus')}<span id="left">集中　あと${left()}</span></button>` : ''}
    <div class="ptiles">${S.tiles.map((t, i) => `<button data-open="${esc(t[2])}" data-title="${esc(t[1])}" data-tile="${i}"><span class="k">${ICONS[t[0]] ? (typeof art === 'undefined' ? icon : art)(t[0]) : `<b>${esc([...t[1]][0] || '?')}</b>`}</span><span>${esc(t[1])}</span></button>`).join('')}</div>${todoHome()}<button class="go" data-do="search">${icon('search')}検索するか、アドレスを入力</button></div>`,
  marks: () => `<div class="pad"><h1>しおり</h1>${seg('tab', tab, [['marks', 'ブックマーク'], ['history', '履歴'], ['sets', 'タブの束']])}${tab === 'sets' ? '' : `<input class="sfield" id="q" type="search" placeholder="${tab === 'marks' ? 'ブックマーク' : '履歴'}から探す" aria-label="探す" value="${esc(q)}" autocomplete="off">`}<div id="l">${rows()}</div></div>`,
  notes: () => { const n = note && S.notes.find(x => x.id === note); if (n) return `<div class="ed"><header><button data-do="noteback">${icon('back')}一覧</button><span><button data-do="notemore" aria-label="このメモの操作">${icon('dots')}</button></span></header><textarea id="ed" aria-label="メモ" placeholder="ここに書く">${esc(n.text)}</textarea></div>`;
    return `<div class="pad"><h1>メモ</h1>${seg('ntab', ntab, [['notes', 'メモ'], ['todo', 'やること'], ['days', '日付'], ['daily', '毎日']])}${note ? '' : nag()}${ntab === 'daily' ? Daily.html() + '</div>' : ntab === 'days' ? daysHtml() + '</div>' : ntab === 'todo' ? todoHtml() + '</div>' : `<div class="btns"><button class="btn" data-do="notenew">${icon('plus')}新しいメモ</button></div>${S.notes.length ? `<input class="sfield" id="nq" type="search" placeholder="メモから探す" aria-label="メモから探す" value="${esc(nq)}" autocomplete="off">` : ''}<div id="ml">${memos()}</div></div>`}`; },
  rest: () => `<div class="pad"><h1>休む、集中する</h1>${focusOn() ? `<div class="fcard">${pile((Date.now() - S.focus.from) / (S.focus.until - S.focus.from), 445)}<div class="fleft"><b id="left">${left()}</b><small>${clockAt(S.focus.until)}まで</small></div></div><p style="margin-top:12px">${S.focus.sites.length ? `Groundから開かないサイト: ${S.focus.sites.map(esc).join('、')}` : ''}</p><div class="btns"><button class="btn q" data-do="focusend">いま終える</button></div>` : `<h2 style="margin-top:4px">集中する時間</h2><div class="mins" role="group" aria-label="時間">${[15, 25, 45, 60, 90].map(m => `<button data-do="min:${m}" aria-pressed="${S.focus.min === m}">${m}分</button>`).join('')}</div><label for="fs" style="font-size:13px;color:var(--psub)">そのあいだ、Groundから開かないサイト（なくても始められます）</label><input class="sfield" id="fs" style="margin-top:6px" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="youtube.com、x.com" value="${esc(S.focus.sites.join('、'))}"><div class="btns"><button class="btn" data-do="focusgo">${icon('focus')}始める</button></div>`}
    <h2>背景の音</h2>${Sound.kind ? `<div class="playing">${icon('sound')}<span><b>${Sound.names}</b><small>流れています</small></span><button class="btn" data-do="toneoff">${icon('stop')}止める</button></div>` : ''}<div class="tones">${Object.entries(TONES).map(([k, [n, , s]]) => `<button data-do="tone:${k}" aria-pressed="${Sound.has(k)}"><svg viewBox="0 0 200 110" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${s}</svg><span><b>${n}</b><small>${Sound.has(k) ? '流れています' : ''}</small></span></button>`).join('')}</div><div class="row mixr"><div><b>音を重ねる</b><small style="white-space:normal">雨と焚き火など、3つまで一緒に流せます</small></div><button class="sw" role="switch" aria-checked="${Sound.mix}" aria-label="音を重ねる" data-do="tonemix"></button></div><label class="vol" for="vol">${icon('sound')}<input type="range" id="vol" min="5" max="100" value="${S.vol}" aria-label="音の大きさ"></label>${Sound.kind ? `<div class="stm"><span>${icon('timer')}${Sound.until ? `${clockAt(Sound.until)}に止まります` : '自動で止める'}</span><div class="seg" role="group" aria-label="自動で止めるまでの時間">${[[0, 'なし'], [15, '15分'], [30, '30分'], [60, '60分']].map(([v, n]) => `<button data-do="stimer:${v}" aria-pressed="${stm === v}">${n}</button>`).join('')}</div></div>` : ''}<p>画面を閉じたり、ほかのアプリに移ったりすると、音は止まります。</p>${Breath.card(S.breath, 'h2')}${Puzzle.html('h2')}</div>`,
  set: () => `<div class="pad"><h1>設定</h1>${guide()}<h2>景色</h2><div class="looks">${Object.entries(LOOKS).map(([k, [n]]) => `<button data-do="look:${k}" aria-pressed="${S.look === k}"><i>${thumb[k]}</i>${n}</button>`).join('')}</div><div class="row"><div><b>景色を時刻に合わせる</b><small>朝から地層、16時から夕暮れ、19時から等高線になります</small></div><button class="sw" role="switch" aria-checked="${S.lookAuto}" aria-label="景色を時刻に合わせる" data-do="lookauto"></button></div>${typeof Season === 'undefined' ? '' : `<h2>季節の景色</h2><p>ホームに、花びら、蛍、落ち葉、雪が静かに流れます。「合わせる」は月に合わせて替わります。</p><div class="ssn" role="group" aria-label="季節の景色">${[['off', 'なし'], ['auto', '合わせる'], ...Object.entries(Season.NAMES)].map(([k, n]) => `<button data-do="season:${k}" aria-pressed="${S.season === k}">${n}</button>`).join('')}</div>`}
    <div class="row"><div><b>検索先</b></div><select id="engine" aria-label="検索先">${Object.entries(ENGINES).map(([k, [n]]) => `<option value="${k}" ${k === S.engine ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
    <div class="row"><div><b>開いたサイトを履歴に残す</b><small>この端末の中だけに残ります</small></div><button class="sw" role="switch" aria-checked="${S.log}" aria-label="開いたサイトを履歴に残す" data-do="log"></button></div>
    ${app && ios ? `<div class="row"><div><b>Safariのタブで開く</b><small>サイトをSafariのアプリで開き、タブを切り替えられます。オフにすると、Groundの中で1つずつ開きます</small></div><button class="sw" role="switch" aria-checked="${S.safari}" aria-label="Safariのタブで開く" data-do="safari"></button></div>` : ''}
    ${jumpsHtml()}<h2>パソコン版と行き来する</h2><p>パソコンのGroundの「設定」にある「控えを保存」で作ったファイルを、iCloud DriveやAirDrop、メールなどでこの端末に送って読み込みます。ブックマーク、メモ、やること、日付、毎日の記録、検索の近道、タブの束、見た目が入ります。控えは暗号化されていません。</p><div class="btns"><label class="btn">控えを読み込む<input type="file" id="file" accept=".json,application/json"></label><button class="btn q" data-do="export">控えを作る</button></div>
    <h2>Groundについて</h2><p>サイトはこの端末のブラウザで開きます。開くとき、アドレスについた追跡用の文字は外します。サイトの中の広告を止める機能と金庫は、パソコン版だけで働きます。書いたことや開いた記録は、どこにも送りません。</p><div class="btns"><button class="btn q" data-do="wipe">この端末のデータをすべて消す</button></div></div>`,
};
const guide = () => app || !S.guide ? '' : `<div class="guide"><b>ホーム画面に置く</b><p>アプリのように全画面で開き、電波がなくても使えます。</p><ol>${ios ? '<li>Safariでこのページを開く</li><li>共有ボタン（四角から上矢印）を押す</li><li>「ホーム画面に追加」を選ぶ</li>' : '<li>ブラウザのメニューを開く</li><li>「ホーム画面に追加」か「インストール」を選ぶ</li>'}</ol><p style="margin-top:8px">先に置いてから使い始めてください。ブラウザで開いたときの記録は、引き継がれないことがあります。</p><button class="btn q" data-do="guideoff">閉じる</button></div>`;
function rows() {
  if (tab === 'sets') return S.sets.map((s, i) => `<div class="it"><button data-do="set:${i}"><span class="ltr" style="--c:#A87527">${s.tabs.length}</span><div><b>${esc(s.name)}</b><small>${esc([...new Set(s.tabs.map(t => hostOf(t.url)))].slice(0, 3).join('、'))}</small></div></button><button class="more" data-do="more:sets:${i}" aria-label="${esc(s.name)}の操作">${icon('dots')}</button></div>`).join('') || empty('stack', 'パソコン版で作った束を、控えから読み込めます');
  const w = q.trim().toLowerCase().split(/\s+/).filter(Boolean), l = S[tab].map((x, i) => [x, i]).filter(([x]) => w.every(y => (x.title + ' ' + x.url).toLowerCase().includes(y)));
  return `${tab === 'marks' && !w.length ? `<div class="btns"><button class="btn" data-do="paste">${icon('plus')}写したアドレスを入れる</button></div>` : ''}<div class="list">${l.slice(0, 300).map(([x, i]) => item(x, tab, i)).join('')}</div>${l.length ? (tab === 'history' && !w.length ? '<div class="btns" style="margin-top:14px"><button class="btn q" data-do="clearhist">履歴をすべて消す</button></div>' : '') : empty(tab === 'marks' ? 'bookmark' : 'clock', w.length ? '見つかりません' : 'まだありません')}`;
}
const NAV = [['home', 'home', 'ホーム'], ['marks', 'bookmark', 'しおり'], ['notes', 'note', 'メモ'], ['rest', 'rest', '休む'], ['set', 'sliders', '設定']];
function draw(top) { body.dataset.page = page; if (typeof Season !== 'undefined') Season.set(S.season, S.look); const y = main.scrollTop; main.innerHTML = PAGES[page](); main.scrollTop = top ? 0 : y; const on = $('.pt.on'); if (on) { const l = on.parentNode; l.scrollLeft = on.offsetLeft - (l.clientWidth - on.offsetWidth) / 2; } $('#nav').innerHTML = NAV.map(([k, i, n]) => `<button data-do="page:${k}" ${k === page ? 'aria-current="page"' : ''}>${icon(i)}${n}</button>`).join(''); }
function look() { body.dataset.look = S.look; $('meta[name=theme-color]').content = LOOKS[S.look][1]; document.documentElement.style.background = LOOKS[S.look][1]; Scenes.draw(S.look); }

/* 検索 */
function openSearch(v = '') { const e = $('#search'); e.hidden = false; e.innerHTML = `<div class="sbar"><form id="sf" role="search" action="#">${icon('search')}<input id="sq" type="text" inputmode="web" enterkeyhint="go" autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="off" placeholder="検索するか、アドレスを入力" aria-label="検索するか、アドレスを入力"></form><button data-do="searchoff">閉じる</button></div><div class="hits" id="hits"></div>`; $('#sq').value = v; hits(); $('#sq').focus(); }
function closeSearch() { $('#search').hidden = true; $('#search').innerHTML = ''; }
function hits() {
  const v = $('#sq').value.trim(), row = (i, b, s, d, c = '') => `<button class="hit ${c}" ${d}>${icon(i)}<div><b>${esc(b)}</b><small>${esc(s)}</small></div></button>`, go = (u, t) => `data-open="${esc(u)}" data-title="${esc(t || '')}"`;
  if (!v) { $('#hits').innerHTML = S.history.slice(0, 8).map(x => row('clock', x.title, hostOf(x.url), go(x.url, x.title))).join('') || '<p style="padding:8px 10px;color:var(--psub);line-height:1.9">「1200*1.1」で計算、「10km」や「3坪」で換算、「w 図書館」でWikipediaを探せます。</p>'; return; }
  const n = calc(v), c = convert(v), j = /^(\S+)\s+(.+)$/.exec(v), to = j && jumpOf(j[1].toLowerCase()), u = toUrl(v), direct = !u.startsWith(ENGINES[S.engine][1]), w = v.toLowerCase(), seen = new Set();
  $('#hits').innerHTML = (n === null ? '' : row('calc', '= ' + n.toLocaleString('ja-JP', { maximumFractionDigits: 10 }), '押すと写します', `data-do="copy:${n}"`, 'num')) + (c ? row('calc', `= ${c.v.toLocaleString('ja-JP', { maximumFractionDigits: 6 })} ${c.u}`, '押すと写します', `data-do="copy:${c.v}"`, 'num') : '') + (to ? row('search', j[2], to[0] + 'で探す', go(to[1](j[2]), j[2])) : '')
    + row(direct ? 'open' : 'search', v, direct ? 'このアドレスを開く' : ENGINES[S.engine][0] + 'で検索', go(u, v)) + [...S.marks.map(x => ['bookmark', x]), ...S.history.map(x => ['clock', x])].filter(([, x]) => (x.title + ' ' + x.url).toLowerCase().includes(w) && !seen.has(x.url) && seen.add(x.url)).slice(0, 12).map(([i, x]) => row(i, x.title || x.url, hostOf(x.url), go(x.url, x.title))).join('')
    + S.notes.filter(x => x.text.toLowerCase().includes(w)).slice(0, 4).map(x => row('note', x.text.trim().split('\n').find(l => l.toLowerCase().includes(w)) || x.text, 'メモ', `data-do="sopen:note:${x.id}"`)).join('') + S.todos.filter(x => !x.done && x.s.toLowerCase().includes(w)).slice(0, 3).map(x => row('check', x.s, 'やること' + (x.d ? '　' + Due.label(x.d) : ''), 'data-do="sopen:todo"')).join('') + Daily.find(v).map(x => row(x.i, x.b, x.s, `data-do="sopen:${esc(x.to)}"`)).join('');
}
/* 操作の札 */
function sheet(html) { back = document.activeElement; $('#act').innerHTML = html; $('#act').hidden = $('#shade').hidden = false; $('#act').scrollTop = 0; $('#act').querySelector('button,input')?.focus({ preventScroll: true }); }
function off() { if ($('#act').hidden) return; $('#act').hidden = $('#shade').hidden = true; $('#act').innerHTML = ''; if (back?.isConnected) back.focus({ preventScroll: true }); }
const mi = (i, l, d) => `<button class="mi" data-do="${d}">${icon(i)}${l}</button>`;
const form = (kind, head, title, url, x = '') => sheet(`<h2>${head}</h2><form data-form="${kind}"><label>名前<input class="in1" name="t" value="${esc(title)}" autocomplete="off"></label><label>アドレス<input class="in1" name="u" value="${esc(url)}" inputmode="url" autocapitalize="none" autocorrect="off" autocomplete="off" placeholder="example.com"></label><div class="err" role="alert"></div><button class="btn">${x || '入れる'}</button><button type="button" class="btn q" data-do="off">やめる</button></form>`);

/* 控え。形を確かめたものだけを足す */
function restore(txt) {
  let b; try { b = JSON.parse(txt); } catch { return null; } if (b?.kind !== 'ground-backup' || b.v !== 1) return null;
  const arr = x => Array.isArray(x) ? x.slice(0, 20000) : [], str = (x, n) => typeof x === 'string' ? x.slice(0, n) : '', num = x => Number.isFinite(x) ? Math.min(x, Date.now()) : Date.now();
  const have = new Set(S.marks.map(m => m.url)), m = arr(b.marks).filter(x => web(x?.url) && !have.has(x.url) && have.add(x.url)).map(x => ({ url: x.url, title: str(x.title, 300), t: num(x.t) })); S.marks.push(...m);
  const nk = n => n.text + '\n' + (n.url || ''), same = new Set(S.notes.map(nk)), n = arr(b.notes).filter(x => typeof x?.text === 'string').map(x => ({ id: uid(), text: x.text.slice(0, 1e5), url: web(x.url) ? x.url : '', title: str(x.title, 300), t: num(x.t) })).filter(x => !same.has(nk(x)) && same.add(nk(x))); S.notes.push(...n);
  const sk = s => JSON.stringify(s.tabs.map(t => t.url)), had = new Set(S.sets.map(sk)), s = arr(b.sets).map(x => ({ id: uid(), name: str(x?.name, 80) || '名前のない束', tabs: arr(x?.tabs).filter(t => web(t?.url)).slice(0, 200).map(t => ({ url: t.url, title: str(t.title, 300) })), t: num(x?.t) })).filter(x => x.tabs.length && !had.has(sk(x))); S.sets.push(...s);
  const dy = Days.merge(S.days, b.days, uid), dn = Daily.merge(S.daily, b.daily, uid); let jn = 0; for (const j of arr(b.jumps).slice(0, 200)) if (typeof j?.k === 'string' && /^\S{1,12}$/.test(j.k) && web(j.url) && j.url.includes('%s') && !jumpOf(j.k)) { S.jumps.push({ k: j.k, name: str(j.name, 30) || hostOf(j.url), url: j.url }); jn++; }
  const td = new Set(S.todos.map(x => x.s)), d = arr(b.todos).filter(x => typeof x?.s === 'string' && x.s.trim() && !td.has(x.s) && td.add(x.s)).slice(0, 2000).map(x => ({ id: uid(), s: x.s.slice(0, 200), done: x.done === true, t: num(x.t), ...Due.keep(x) })); S.todos.push(...d);
  if (arr(b.tiles).length === 6 && b.tiles.every(t => Array.isArray(t) && t.length === 3 && t.every(x => typeof x === 'string') && web(t[2]))) S.tiles = b.tiles.map(t => [Object.hasOwn(ICONS, t[0]) ? t[0] : '', t[1].slice(0, 12), t[2]]);
  if (typeof b.look === 'string' && Object.hasOwn(LOOKS, b.look)) S.look = S.lookKept = b.look; byTime(); if (!S.focus.sites.length) S.focus.sites = sitesOf(arr(b.focusSites).filter(x => typeof x === 'string').join(' ')); save(); return [m.length, n.length, s.length, d.length, dy, jn, dn];
}
const kept = () => { S.backupT = Date.now(); S.nagT = 0; save(); if (page === 'notes') draw(); };
// 書いたものが増えたのに控えが30日ないとき、メモの画面で知らせる
function nag() {
  const d = S.daily, n = S.notes.length + S.todos.length + S.days.length + S.marks.length + Object.keys(d.diary || {}).length + (d.books || []).length + (d.money || []).length + (d.draws || []).length + (d.decks || []).reduce((a, x) => a + x.c.length, 0), t = Date.now(); if (n < 10 || t - (S.backupT || 0) < 30 * 864e5 || t < (S.nagT || 0)) return '';
  return `<div class="nag">${icon('layers')}<div><b>${S.backupT ? `控えを最後に取ってから${Math.floor((t - S.backupT) / 864e5)}日たちました` : 'まだ控えを取っていません'}</b><small>記録はこのiPhoneの中だけにあります。Safariのデータを消すと、いっしょに消えます。</small><div><button class="btn" data-do="export">控えを取る</button><button class="btn q" data-do="naglater">あとで</button></div></div></div>`;
}
async function exportAll() {
  const f = new File([JSON.stringify({ kind: 'ground-backup', v: 1, marks: S.marks, notes: S.notes, sets: S.sets, todos: S.todos, days: S.days, daily: Daily.copyOf(), jumps: S.jumps, tiles: S.tiles.every(t => t[0]) ? S.tiles : [], look: S.lookAuto ? S.lookKept : S.look, focusSites: S.focus.sites }, null, 1)], `Ground-${new Date().toISOString().slice(0, 10)}.json`, { type: 'application/json' });
  if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); kept(); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'), u = URL.createObjectURL(f); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1e4); toast('控えを保存しました'); kept();
}
const sitesOf = t => [...new Set(t.split(/[\s,、]+/).map(x => x.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/[/?#:].*$/, '').replace(/^www\./, '')).filter(x => /^[^.\s]+(\.[^.\s]+)+$/.test(x)))].slice(0, 100);

/* 操作 */
let sure = '', sureT; const twice = (k, t) => { if (sure === k) { sure = ''; return true; } sure = k; clearTimeout(sureT); sureT = setTimeout(() => { sure = ''; }, 4000); toast(t); return false; };
async function act(cmd, el) {
  const [c, a, i] = cmd.split(':');
  switch (c) {
    case 'page': Say.stop(); if (page === 'notes' && note) tidy(); page = a; q = nq = ''; draw(true); break;
    case 'tab': tab = a; q = ''; draw(true); break;
    case 'search': openSearch(); break; case 'searchoff': closeSearch(); break; case 'off': off(); break;
    case 'copy': copy(cmd.slice(5)); break;
    case 'paste': { let t = ''; try { t = (await navigator.clipboard.readText()).trim(); } catch {} const u = web(t) ? clean(t.split(/\s/)[0]) : ''; form('mark', 'ブックマークに入れる', u ? hostOf(u) : '', u); break; }
    case 'more': { const x = S[a][i]; if (!x) break; sheet(a === 'sets' ? `<h2>${esc(x.name)}</h2>${mi('trash', '束を消す', `del:sets:${i}`)}` : `<h2>${esc(x.title || x.url)}</h2><p>${esc(x.url)}</p>${mi('copy', 'アドレスを写す', `copyof:${a}:${i}`)}${navigator.share ? mi('open', '共有する', `share:${a}:${i}`) : ''}${mi('qr', 'QRで渡す', `qr:${a}:${i}`)}${a === 'marks' ? mi('pen', '名前とアドレスを変える', `edit:${i}`) : S.marks.some(m => m.url === x.url) ? '' : mi('bookmark', 'ブックマークに入れる', `keep:${i}`)}${mi('home', 'ホームに置く', `pin:${a}:${i}`)}${mi('trash', '消す', `del:${a}:${i}`)}`); break; }
    case 'qr': { const x = S[a][i], g = l => { const z = qrcode(0, l); z.addData(x.url); z.make(); return z; }; let z; try { z = g('M'); } catch { try { z = g('L'); } catch { off(); toast('アドレスが長すぎて、QRにできませんでした'); break; } }
      const n = z.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let k = 0; k < n; k++) if (z.isDark(y, k)) d += `M${k + 4} ${y + 4}h1v1h-1z`; sheet(`<h2>QRで渡す</h2><p>ほかの端末のカメラで読むと、同じページが開きます。</p><svg class="qrc" viewBox="0 0 ${n + 8} ${n + 8}" role="img" aria-label="QRコード"><path fill="#fff" d="M0 0h${n + 8}v${n + 8}H0z"/><path fill="#1E1612" d="${d}" shape-rendering="crispEdges"/></svg><p style="text-align:center">${esc(x.title || hostOf(x.url))}</p>${mi('close', '閉じる', 'off')}`); break; }
    case 'days': page = 'notes'; ntab = 'days'; note = null; draw(true); break;
    case 'daydel': S.days = S.days.filter(x => x.id !== a); save(); draw(); toast('消しました'); break;
    case 'breath': Breath.open(S.breath); break;
    case 'bmode': S.breath.m = a; save(); draw(); break; case 'bmin': S.breath.min = +a; save(); draw(); break;
    case 'stimer': stm = +a; Sound.timer(stm); draw(); break;
    case 'jumpdel': S.jumps.splice(a, 1); save(); draw(); toast('消しました'); break;
    case 'jumpnew': sheet(`<h2>検索の近道を足す</h2><p>そのサイトで何かを検索し、出てきたアドレスの、言葉の部分を %s に変えて入れます。</p><form data-form="jump"><label>合図（12文字まで）<input class="in1" name="k" maxlength="12" placeholder="本" autocapitalize="none" autocorrect="off" autocomplete="off"></label><label>名前<input class="in1" name="t" maxlength="30" placeholder="本の店" autocomplete="off"></label><label>アドレス<input class="in1" name="u" inputmode="url" autocapitalize="none" autocorrect="off" autocomplete="off" placeholder="https://example.com/search?q=%s"></label><div class="err" role="alert"></div><button class="btn">足す</button><button type="button" class="btn q" data-do="off">やめる</button></form>`); break;
    case 'lookauto': S.lookAuto = !S.lookAuto; if (S.lookAuto) { S.lookKept = S.look; byTime(); } else S.look = S.lookKept; save(); look(); draw(); break;
    case 'notepin': { const n = S.notes.find(x => x.id === note); n.pin = !n.pin; save(); off(); toast(n.pin ? '上に固定しました' : '固定を外しました'); break; }
    case 'copyof': copy(S[a][i].url); off(); break;
    case 'share': { const x = S[a][i]; off(); navigator.share({ title: x.title, url: x.url }).catch(() => {}); break; }
    case 'keep': { const x = S.history[a]; S.marks.unshift({ url: x.url, title: x.title, t: Date.now() }); save(); off(); toast('ブックマークに入れました'); break; }
    case 'edit': editing = S.marks[a].url; form('edit', 'ブックマークを変える', S.marks[a].title, S.marks[a].url, '変える'); break;
    case 'del': S[a].splice(i, 1); save(); off(); draw(); toast('消しました'); break;
    case 'pin': pinning = S[a][i]; sheet(`<h2>どこに置きますか</h2><p>選んだ場所と入れ替わります。</p>${S.tiles.map((t, n) => mi(ICONS[t[0]] ? t[0] : 'window', esc(t[1]), `pinto:${n}`)).join('')}`); break;
    case 'pinto': S.tiles[a] = ['', (pinning.title || hostOf(pinning.url)).slice(0, 12), pinning.url]; save(); off(); toast('ホームに置きました'); break;
    case 'tiledel': S.tiles[a] = [...TILES[a]]; save(); off(); draw(); break;
    case 'set': { const s = S.sets[a]; sheet(`<h2>${esc(s.name)}</h2><p>${s.tabs.length}件。1つずつ開きます。</p><div class="list" style="margin:0">${s.tabs.map(t => `<div class="it"><button data-open="${esc(t.url)}" data-title="${esc(t.title)}"><span class="ltr" style="--c:${colorOf(hostOf(t.url))}">${esc([...(t.title || hostOf(t.url))][0].toUpperCase())}</span><div><b>${esc(t.title || t.url)}</b><small>${esc(hostOf(t.url))}</small></div></button></div>`).join('')}</div>`); break; }
    case 'clearhist': if (twice('h', 'もう一度押すと、履歴をすべて消します')) { S.history = []; save(); draw(true); } break;
    case 'notenew': { const n = { id: uid(), text: '', url: '', title: '', t: Date.now() }; S.notes.unshift(n); note = n.id; draw(true); $('#ed').focus(); break; }
    case 'note': note = a; draw(true); break; case 'noteback': Say.stop(); tidy(); draw(true); break;
    case 'notemore': { const n = S.notes.find(x => x.id === note); sheet(`<h2>メモ</h2>${mi('tack', n.pin ? '固定を外す' : '上に固定する', 'notepin')}${mi('sound', Say.on ? '読み上げを止める' : '読み上げる', 'notesay')}${mi('copy', '文章を写す', 'notecopy')}${navigator.share ? mi('open', '共有する', 'noteshare') : ''}${n.url ? `<button class="mi" data-open="${esc(n.url)}">${icon('open')}元のページを開く</button>` : ''}${mi('trash', 'このメモを消す', 'notedel')}`); break; }
    case 'notecopy': copy(S.notes.find(x => x.id === note).text); off(); break;
    case 'noteshare': { const n = S.notes.find(x => x.id === note); off(); navigator.share({ text: n.text }).catch(() => {}); break; }
    case 'notedel': S.notes = S.notes.filter(x => x.id !== note); note = null; save(); off(); draw(true); toast('消しました'); break;
    case 'sopen': closeSearch(); if (a === 'todo') return act('todo'); if (a === 'note') { page = 'notes'; ntab = 'notes'; note = i; draw(true); } else Daily.open(a, i); break;
    case 'notesay': { const n = S.notes.find(x => x.id === note); off(); if (Say.on) Say.stop(); else if (!Say.talk(n.text)) toast('この端末に、使える読み上げの声がありません'); break; }
    case 'ntab': Say.stop(); ntab = a; draw(true); break;
    case 'todo': page = 'notes'; ntab = 'todo'; note = null; draw(true); break;
    case 'todotick': { const x = S.todos.find(y => y.id === a); if (!x) break; const nx = Due.tick(x); save(); draw(); if (nx) toast(nx); else if (page === 'home') toast(`済みにしました: ${x.s.slice(0, 20)}`); break; }
    case 'tododel': S.todos = S.todos.filter(x => x.id !== a); save(); draw(); toast('消しました'); break;
    case 'todoclear': S.todos = S.todos.filter(x => !x.done); save(); draw(); break;
    case 'todohome': S.todoHome = !S.todoHome; save(); draw(); break;
    case 'season': S.season = a; save(); draw(); break;
    case 'tabs': tabList(); break;
    case 'tabx': { const n = S.tabs.findIndex(x => x.id === a); if (n < 0) break; S.tabs.splice(n, 1); if (S.on === a) S.on = S.tabs[Math.min(n, S.tabs.length - 1)]?.id || ''; save(); draw(); if (i) { if (S.tabs.length) tabList(); else off(); } break; }
    case 'tabsoff': S.tabs = []; S.on = ''; save(); off(); draw(); toast('タブをすべて閉じました'); break;
    case 'safari': S.safari = !S.safari; S.how = true; save(); draw(); break;
    case 'how': S.safari = !!a; S.how = true; save(); off(); launch(goal); break; case 'launch': off(); launch(goal); break;
    case 'tonemix': Sound.mix = !Sound.mix; draw(); break;
    case 'toneoff': stm = 0; Sound.stop(); draw(); break;
    case 'min': S.focus.sites = sitesOf($('#fs').value); S.focus.min = +a; save(); draw(); break;
    case 'focusgo': S.focus = { sites: sitesOf($('#fs').value), min: S.focus.min, from: Date.now(), until: Date.now() + S.focus.min * 6e4 }; save(); draw(true); break;
    case 'focusend': S.focus.until = 0; save(); draw(true); break;
    case 'tone': try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {} Sound.volume = S.vol / 100; if (!Sound.tap(a)) toast('重ねられるのは3つまでです'); if (!Sound.kind) stm = 0; draw(); break;
    case 'look': S.look = S.lookKept = a; S.lookAuto = false; save(); look(); draw(); break; case 'log': S.log = !S.log; save(); draw(); break; case 'guideoff': S.guide = false; save(); draw(); break;
    case 'export': exportAll(); break; case 'naglater': S.nagT = Date.now() + 14 * 864e5; save(); draw(); toast('2週間後に、もう一度お知らせします'); break;
    case 'wipe': if (twice('w', 'もう一度押すと、ブックマークやメモもすべて消えます')) { Sound.stop(); S = structuredClone(base); note = null; save(); look(); draw(true); toast('消しました'); } break;
  }
}
let editing = '', pinning = null;
const tidy = () => { S.notes = S.notes.filter(n => n.text.trim()); note = null; save(); };
document.addEventListener('click', e => { if (held) { held = false; e.preventDefault(); return; } if (e.target.id === 'shade') return off(); const o = e.target.closest('[data-open]'); if (o) { off(); return open(o.dataset.open, o.dataset.title); } const d = e.target.closest('[data-do]'); if (d) act(d.dataset.do, d); });
document.addEventListener('submit', e => {
  e.preventDefault(); if (e.target.id === 'sf') { const v = $('#sq').value.trim(); if (v) { const j = /^(\S+)\s+(.+)$/.exec(v), to = j && jumpOf(j[1].toLowerCase()); to ? open(to[1](j[2]), j[2]) : open(toUrl(v), v); } return; }
  const f = e.target, k = f.dataset.form; if (!k) return; if (k === 'todo') { const s = $('#td-n').value.trim(); if (s) { S.todos.unshift({ id: uid(), s, done: false, t: Date.now(), ...Due.take() }); save(); draw(); } $('#td-n').focus(); return; }
  if (k === 'day') { const x = Days.read(f); if (typeof x === 'string') { f.querySelector('.err').textContent = x; return; } S.days.push({ id: uid(), ...x }); save(); draw(); toast(`${x.name}　${Days.say(Days.left(x).n)}`); return; }
  if (k === 'jump') { const w = f.k.value.trim().toLowerCase(), no = t => { f.querySelector('.err').textContent = t; }; let u = f.u.value.trim(); if (!/^\S{1,12}$/.test(w)) return no('合図は、空白のない12文字までにしてください。'); if (jumpOf(w)) return no('その合図は、もう使っています。'); if (!/^https?:/i.test(u)) u = 'https://' + u; if (!u.includes('%s') || !hostOf(u.replaceAll('%s', 'x'))) return no('言葉が入る場所を %s にしたアドレスを入れてください。'); S.jumps.push({ k: w, name: f.t.value.trim() || hostOf(u.replaceAll('%s', 'x')), url: u }); save(); off(); draw(); toast(`「${w} 言葉」で探せます`); return; }
  let u = f.u.value.trim(); if (u && !/^[a-z][\w+.-]*:/i.test(u)) u = 'https://' + u; try { u = web(u) ? new URL(u).href : ''; } catch { u = ''; } if (!u) { f.querySelector('.err').textContent = 'https:// で始まるアドレスを入れてください。'; return; }
  const t = f.t.value.trim() || hostOf(u); if (k === 'mark') { if (S.marks.some(m => m.url === u)) { f.querySelector('.err').textContent = 'このアドレスは、もう入っています。'; return; } S.marks.unshift({ url: u, title: t, t: Date.now() }); toast('ブックマークに入れました'); }
  if (k === 'edit') { const m = S.marks.find(x => x.url === editing); if (m) Object.assign(m, { url: u, title: t }); } if (k === 'tile') S.tiles[editing] = ['', t.slice(0, 12), u]; save(); off(); draw();
});
document.addEventListener('input', e => { const v = e.target.value; if (e.target.id === 'sq') hits(); if (e.target.id === 'nq') { nq = v; $('#ml').innerHTML = memos(); } if (e.target.id === 'q') { q = v; $('#l').innerHTML = rows(); } if (e.target.id === 'vol') { S.vol = +v; Sound.volume = S.vol / 100; save(); } if (e.target.id === 'ed') { const n = S.notes.find(x => x.id === note); if (n) { n.text = v; n.t = Date.now(); save(); } } });
document.addEventListener('change', async e => { if (e.target.id === 'engine') { S.engine = e.target.value; save(); } if (e.target.id === 'file' && e.target.files[0]) { const f = e.target.files[0], n = f.size < 5e7 ? restore(await f.text()) : null; e.target.value = ''; if (n) { look(); draw(); toast(n.every(x => !x) ? '新しく足すものはありませんでした' : `ブックマーク${n[0]}件、メモ${n[1]}件、束${n[2]}件${n[3] ? `、やること${n[3]}件` : ''}${n[4] ? `、日付${n[4]}件` : ''}${n[5] ? `、検索の近道${n[5]}件` : ''}${n[6] ? `、毎日の記録${n[6]}件` : ''}を足しました`); } else toast('Groundの控えとして読めませんでした'); } });
document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (!$('#act').hidden) off(); else closeSearch(); });
// ホームのボタンを長押しすると、置くものを変えられる
let held = false, holdT, hx = 0, hy = 0; const drop = () => clearTimeout(holdT);
document.addEventListener('pointerdown', e => { held = false; drop(); const t = e.target.closest('[data-tile]'); if (!t) return; hx = e.clientX; hy = e.clientY; const n = +t.dataset.tile; holdT = setTimeout(() => { held = true; editing = n; form('tile', 'ホームのボタンを変える', S.tiles[n][1], S.tiles[n][2], '変える'); }, 550); });
document.addEventListener('pointermove', e => { if (Math.hypot(e.clientX - hx, e.clientY - hy) > 10) drop(); }); document.addEventListener('pointerup', () => { drop(); setTimeout(() => { held = false; }, 60); }); document.addEventListener('pointercancel', drop); document.addEventListener('contextmenu', e => { if (e.target.closest('[data-tile]')) e.preventDefault(); });
let was = focusOn(); setInterval(() => { const on = focusOn(), l = $('#left'); if (was && !on) { was = false; if (S.focus.until) { S.focus.until = 0; save(); toast('集中する時間が終わりました。おつかれさまでした'); } if (page !== 'notes') draw(); return; } was = on; if (!on || !l) return; l.textContent = page === 'home' ? `集中　あと${left()}` : left(); const p = $('.pile'); if (p) p.outerHTML = pile((Date.now() - S.focus.from) / (S.focus.until - S.focus.from), 445); }, 1000);
document.addEventListener('sound-end', () => { stm = 0; if (page === 'rest') draw(); });
function byTime() { if (!S.lookAuto) return false; const h = new Date().getHours(), l = h >= 5 && h < 16 ? 'strata' : h >= 16 && h < 19 ? 'dusk' : 'contour'; if (l === S.look) return false; S.look = l; return true; }
setInterval(() => { if (byTime()) { look(); if (page !== 'notes') draw(); } }, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && byTime()) look(); if (!document.hidden && page === 'home' && $('#search').hidden) draw(); });
Due.init({ list: () => S.todos, save, redraw: () => { if (page === 'home' || page === 'notes' && ntab === 'todo') draw(); } }); Puzzle.init({ S: () => S, save, looks: LOOKS, redraw: () => { if (page === 'rest') draw(); } });
Daily.init({ S: () => S, save, toast, uid, phone: true, show: () => { page = 'notes'; ntab = 'daily'; note = null; draw(true); }, redraw: () => { if ((page === 'notes' && ntab === 'daily') || page === 'home') draw(); } });
byTime(); Scenes.init(); look(); draw(true); navigator.storage?.persist?.().catch(() => {});
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});
}
