// こよみと手書き。「毎日」の中に入る
const Cal = (() => {
  const DAY = 864e5, p2 = n => String(n).padStart(2, '0'), wd = k => new Date(Date.parse(k)).getUTCDay(), memo = {};
  const FIX = { '01-01': '元日', '02-11': '建国記念の日', '02-23': '天皇誕生日', '04-29': '昭和の日', '05-03': '憲法記念日', '05-04': 'みどりの日', '05-05': 'こどもの日', '08-11': '山の日', '11-03': '文化の日', '11-23': '勤労感謝の日' }, MON = [[1, 2, '成人の日'], [7, 3, '海の日'], [9, 3, '敬老の日'], [10, 2, 'スポーツの日']];
  // いまの決まりがそろった2022年から先だけ。春分と秋分は太陽の位置から計算する
  function holidays(y) {
    if (memo[y]) return memo[y]; const o = {}; if (y < 2022 || y > 2099) return memo[y] = o;
    for (const [k, n] of Object.entries(FIX)) o[`${y}-${k}`] = n; for (const [m, n, s] of MON) { const f = wd(`${y}-${p2(m)}-01`); o[`${y}-${p2(m)}-${p2(1 + (8 - f) % 7 + (n - 1) * 7)}`] = s; }
    o[Koyomi.of(`${y}-03-27`).from] = '春分の日'; o[Koyomi.of(`${y}-09-29`).from] = '秋分の日';
    const days = Object.keys(o).sort(); for (const k of days) { const a = Daily.shift(k, 1), b = Daily.shift(k, 2); if (o[b] && !o[a] && wd(a) !== 0) o[a] = '国民の休日'; } for (const k of days) if (wd(k) === 0) { let n = Daily.shift(k, 1); while (o[n]) n = Daily.shift(n, 1); o[n] = '振替休日'; }
    return memo[y] = o;
  }
  const hit = (x, k) => x.yearly ? x.date.slice(5) === k.slice(5) && x.date <= k : x.date === k, esc = Daily.esc;
  let ym = '', day = '';
  function html() {
    const now = Daily.key(), S = Daily.state(), D = Daily.data(); day ||= now; ym ||= day.slice(0, 7); const [y, m] = ym.split('-').map(Number), lead = wd(ym + '-01'), last = new Date(Date.UTC(y, m, 0)).getUTCDate(), H = holidays(y);
    const cells = Array.from({ length: last }, (_, i) => { const k = `${ym}-${p2(i + 1)}`, w = wd(k), v = D.diary[k], t = S.todos.filter(x => !x.done && x.d === k).length, a = S.days.some(x => hit(x, k)), h = H[k]; return `<button data-dl="cday:${k}" aria-pressed="${k === day}" class="${w === 0 || h ? 'sun' : w === 6 ? 'sat' : ''}${k === now ? ' now' : ''}" ${i ? '' : `style="grid-column:${lead + 1}"`} aria-label="${Daily.say(k)}${h ? '　' + h : ''}${t ? `　やること${t}件` : ''}${a ? '　数えている日' : ''}${v ? '　日記あり' : ''}"><b>${i + 1}</b><span>${a ? '<i class="dd"></i>' : ''}${'<i></i>'.repeat(Math.min(3, t))}</span>${v ? `<svg viewBox="0 0 60 16" preserveAspectRatio="none" aria-hidden="true"><path d="M0 ${7 + i % 3}C14 ${1 + i % 4} 34 ${12 - i % 3} 60 ${4 + i % 4}V16H0Z" fill="${Daily.MOODS[v.m][1]}"/></svg>` : ''}</button>`; }).join('');
    const H2 = holidays(+day.slice(0, 4))[day], ko = Koyomi.of(day), term = ko.from === day ? Koyomi.name(ko.i) : '', v = D.diary[day], ts = S.todos.filter(x => x.d === day), ds = S.days.filter(x => hit(x, day)), cost = D.money.filter(x => x.k === day && x.c !== Daily.CATS.length - 1).reduce((s, x) => s + x.v, 0), rd = D.books.filter(x => x.st === 2 && x.end === day);
    const row = (ic, a, b, go) => `<${go ? `button data-dl="${go}"` : 'div'} class="crw">${icon(ic)}<span><b>${a}</b>${b ? `<small>${b}</small>` : ''}</span></${go ? 'button' : 'div'}>`;
    return `<div class="dhead"><button data-dl="cmon:-1" aria-label="前の月">${icon('back')}</button><b>${y}年${m}月</b><button data-dl="cmon:1" aria-label="次の月">${icon('forward')}</button></div><div class="calg cwk" aria-hidden="true">${[...'日月火水木金土'].map(d => `<small>${d}</small>`).join('')}</div><div class="calg">${cells}</div><div class="cleg"><span><i></i>やること</span><span><i class="dd"></i>数えている日</span><span><svg viewBox="0 0 24 10" aria-hidden="true"><path d="M0 4C6 0 14 8 24 2V10H0Z" fill="#C98A3C"/></svg>日記</span></div>
      <div class="cdet"><h3>${Daily.say(day)}${H2 || term ? `<small>${[H2, term].filter(Boolean).join('　')}</small>` : ''}</h3>${ds.map(x => row('calendar', esc(x.name), x.yearly ? '毎年' : '数えている日')).join('')}${ts.map(x => `<button class="tick" role="checkbox" aria-checked="${x.done}" data-dl="ctick:${x.id}"><i>${x.done ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6.500 12.500 3.500 3.500 7.500-8.500"/></svg>' : ''}</i><span>${esc(x.s)}</span></button>`).join('')}${v ? row('leaf', esc(v.s || '日記'), Daily.MOODS[v.m][0], 'copen:diary') : ''}${rd.map(x => row('book', esc(x.t), '読み終えた')).join('')}${cost ? row('calc', cost.toLocaleString('ja-JP') + '円', '使ったお金', 'copen:money') : ''}
      <form class="fren tform" data-dlform="ctodo"><input class="in1 sfield" id="dl-ct" aria-label="この日までにやること" placeholder="この日までにやること" maxlength="200" autocomplete="off"><button class="btn">足す</button></form>${!v && day <= now ? `<button class="btn q" data-dl="copen:diary">${icon('leaf')}この日の日記を書く</button>` : ''}${day !== now || ym !== now.slice(0, 7) ? '<button class="btn q" data-dl="cnow">きょうに戻る</button>' : ''}</div>`;
  }
  Daily.add('cal', ['こよみ', html], {
    cday: k => { day = k; }, cmon: n => { const [y, m] = ym.split('-').map(Number); ym = new Date(Date.UTC(y, m - 1 + +n, 1)).toISOString().slice(0, 7); }, cnow: () => { day = Daily.key(); ym = day.slice(0, 7); },
    ctick: id => { const x = Daily.state().todos.find(t => t.id === id); if (!x) return; const nx = Due.tick(x); if (nx) Daily.toast(nx); Daily.save(); Daily.home(); }, copen: p => { Daily.open(p, day); return 1; },
  }, { ctodo: () => { const s = document.getElementById('dl-ct').value.trim().slice(0, 200); if (!s) return; Daily.state().todos.unshift({ id: Daily.uid(), s, done: false, t: Date.now(), d: day }); Daily.save(); Daily.home(); Daily.draw(); } });
  return { holidays };
})();
const Sketch = (() => {
  const INK = ['#2B1C16', '#A9502F', '#C8923A', '#6E8A5E', '#2F6872', '#4A5C86', '#8C5A62', '#FFFDF4'], NAME = ['すみ', 'れんが', 'からし', '若葉', '海', '藍', 'ぶどう', '白'], SIZE = [6, 14, 30], TOOL = { b: ['筆', 'pen'], p: ['ペン', 'pen'], e: ['消す', 'erase'] }, MAX = 150000, f1 = n => n.toFixed(1);
  const pairs = p => { const o = []; for (let i = 0; i < p.length; i += 2) o.push([p[i], p[i + 1]]); return o; };
  // なめらかな線。点と点の中央を通す
  const smooth = (l, go = 'M') => l.length < 2 ? '' : go + `${f1(l[0][0])} ${f1(l[0][1])}` + l.slice(1, -1).map(([x, y], i) => `Q${f1(x)} ${f1(y)} ${f1((x + l[i + 2][0]) / 2)} ${f1((y + l[i + 2][1]) / 2)}`).join('') + `L${f1(l.at(-1)[0])} ${f1(l.at(-1)[1])}`;
  function shape(s) {
    const l = pairs(s.p), w = SIZE[s.w], c = INK[s.c]; if (l.length < 2) return `<circle cx="${l[0][0]}" cy="${l[0][1]}" r="${w / 2}" fill="${c}"/>`; if (s.t === 'p') return `<path d="${smooth(l)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
    // 筆。速く動かすほど細く、入りと払いを細くする
    let q = w * .8; const n = l.length, a = [], b = []; for (let i = 0; i < n; i++) { const [x, y] = l[i], [x0, y0] = l[Math.max(0, i - 1)], [x1, y1] = l[Math.min(n - 1, i + 1)], d = Math.hypot(x - x0, y - y0), g = Math.hypot(x1 - x0, y1 - y0) || 1; q = q * .72 + w * Math.max(.34, Math.min(1.3, 1.35 - d / 62)) * .28; const k = q / 2 * Math.min(1, .5 + i * .25) * Math.min(1, .12 + (n - 1 - i) * .24), nx = -(y1 - y0) / g * k, ny = (x1 - x0) / g * k; a.push([x + nx, y + ny]); b.push([x - nx, y - ny]); }
    return `<path d="${smooth(a)}${smooth(b.reverse(), 'L')}Z" fill="${c}" stroke="${c}" stroke-width="1" stroke-linejoin="round"/><circle cx="${f1(l[0][0])}" cy="${f1(l[0][1])}" r="${f1(w * .2)}" fill="${c}"/>`;
  }
  const near = (s, x, y, r) => { const l = pairs(s.p); r += SIZE[s.w] / 2; return l.some(([a, b], i) => { const [c, d] = l[Math.max(0, i - 1)], u = a - c, v = b - d, t = Math.max(0, Math.min(1, ((x - c) * u + (y - d) * v) / (u * u + v * v || 1))); return Math.hypot(x - c - t * u, y - d - t * v) < r; }); };
  const paper = '<rect width="1000" height="1000" fill="#FBF4E6"/>', svg = (st, cls) => `<svg class="${cls}" viewBox="0 0 1000 1000" xmlns="http://www.w3.org/2000/svg" ${cls === 'skb' ? 'role="img" aria-label="手書きの紙"' : 'aria-hidden="true"'}>${paper}<g>${st.map(s => `<g>${shape(s)}</g>`).join('')}</g></svg>`;
  let id = null, tool = 'b', ink = 0, size = 1, back = [], now = null, pid = null, sure = ''; const all = () => Daily.data().draws, cur = () => all().find(d => d.id === id), dots = () => all().reduce((n, d) => n + d.st.reduce((m, s) => m + s.p.length / 2, 0), 0);
  function html() {
    if (id === null) return `<p>指やマウスで描けます。描いたものは、この端末にだけ残ります。</p><button class="btn" data-dl="snew">${icon('pen')}新しい紙</button>${all().length ? `<div class="skl">${[...all()].reverse().map(d => `<button data-dl="sopen:${d.id}" aria-label="${new Date(d.t).toLocaleDateString('ja-JP', { month: 'long', day: 'numeric' })}の手書き">${svg(d.st, 'skt')}<small>${new Date(d.t).toLocaleDateString('ja-JP', { month: 'long', day: 'numeric' })}</small></button>`).join('')}</div>` : ''}`;
    const st = cur()?.st || [];
    return `<div class="chead"><button class="btn q" data-dl="sopen:">${icon('back')}一覧</button><span class="skh"><button class="ib more" data-dl="sundo" aria-label="1つ戻す" ${back.length ? '' : 'disabled'}>${icon('reload')}</button>${Daily.canPic() ? `<button class="ib more" data-dl="spic" aria-label="画像にして渡す">${icon('down')}</button>` : ''}<button class="ib more" data-dl="sdel" aria-label="この紙を消す">${icon('trash')}</button></span></div><div class="skw">${svg(st, 'skb')}<div class="skp"><div class="seg" role="group" aria-label="道具">${Object.entries(TOOL).map(([k, [n]]) => `<button data-dl="stool:${k}" aria-pressed="${tool === k}">${n}</button>`).join('')}</div><div class="sks" role="group" aria-label="太さ">${SIZE.map((w, i) => `<button data-dl="ssize:${i}" aria-pressed="${size === i}" aria-label="${['細い', 'ふつう', '太い'][i]}"><i style="width:${6 + i * 7}px;height:${6 + i * 7}px"></i></button>`).join('')}</div><div class="ski" role="group" aria-label="色">${INK.map((c, i) => `<button data-dl="sink:${i}" aria-pressed="${ink === i}" aria-label="${NAME[i]}" title="${NAME[i]}" style="--c:${c}"></button>`).join('')}</div></div></div>`;
  }
  const press = (sel, i) => { document.querySelectorAll(sel).forEach((b, n) => { b.ariaPressed = String(n === i); }); return 1; }, mark = () => { const u = document.querySelector('[data-dl=sundo]'); if (u) u.disabled = !back.length; }, paint = () => { const g = document.querySelector('.skb>g'); if (g) g.innerHTML = (cur()?.st || []).map(s => `<g>${shape(s)}</g>`).join(''); };
  const at = (e, b) => { const r = b.getBoundingClientRect(); return [Math.round((e.clientX - r.left) * 1000 / r.width), Math.round((e.clientY - r.top) * 1000 / r.height)]; };
  const rub = (x, y) => { const d = cur(), l = d?.st.filter(s => !near(s, x, y, 16)); if (l && l.length < d.st.length) { if (!now.cut) { back.push(d.st); now.cut = true; } d.st = l; paint(); } };
  document.addEventListener?.('pointerdown', e => {
    const b = e.target.closest?.('.skb'); if (!b || pid !== null || e.button) return; e.preventDefault(); pid = e.pointerId; try { b.setPointerCapture(pid); } catch {} const [x, y] = at(e, b);
    if (tool === 'e') { now = {}; rub(x, y); return; } if (dots() > MAX) { pid = null; Daily.toast('紙がいっぱいです。使わない手書きを消すと、また描けます'); return; }
    now = { t: tool, c: ink, w: size, p: [x, y], el: document.createElementNS('http://www.w3.org/2000/svg', 'g') }; b.querySelector('g').append(now.el); now.el.innerHTML = shape(now);
  });
  document.addEventListener?.('pointermove', e => {
    if (e.pointerId !== pid || !now) return; const b = document.querySelector('.skb'); if (!b) return; for (const v of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const [x, y] = at(v, b); if (!now.p) { rub(x, y); continue; } if (Math.hypot(x - now.p.at(-2), y - now.p.at(-1)) >= 5 && now.p.length < 6000) now.p.push(Math.max(-50, Math.min(1050, x)), Math.max(-50, Math.min(1050, y))); } if (now?.p) now.el.innerHTML = shape(now);
  });
  const end = e => { if (e.pointerId !== pid) return; pid = null; const s = now; now = null; if (!s) return; if (s.p) { let d = cur(); if (!d) { d = { id: Daily.uid(), t: Date.now(), st: [] }; all().push(d); id = d.id; } back.push(d.st); d.st = [...d.st, { t: s.t, c: s.c, w: s.w, p: s.p }]; } if (back.length > 60) back.shift(); mark(); Daily.save(); };
  document.addEventListener?.('pointerup', end); document.addEventListener?.('pointercancel', end);
  Daily.add('draw', ['手書き', html], {
    snew: () => { id = ''; back = []; }, sopen: x => { const d = cur(); if (d && !d.st.length) Daily.data().draws = all().filter(y => y !== d); id = x || null; back = []; sure = ''; Daily.save(); }, stool: k => { tool = k; return press('.skp .seg button', Object.keys(TOOL).indexOf(k)); }, ssize: i => { size = +i; return press('.sks button', size); }, sink: i => { ink = +i; if (tool === 'e') { tool = 'b'; press('.skp .seg button', 0); } return press('.ski button', ink); },
    sundo: () => { const d = cur(); if (d && back.length) { d.st = back.pop(); paint(); mark(); Daily.save(); } return 1; }, sdel: () => { const d = cur(); if (!d) { id = null; return; } if (sure !== d.id) { sure = d.id; setTimeout(() => { sure = ''; }, 4000); Daily.toast('もう一度押すと、この紙が消えます'); return 1; } Daily.data().draws = all().filter(y => y !== d); id = null; Daily.save(); Daily.toast('消しました'); },
    spic: () => { const d = cur(); if (!d?.st.length) { Daily.toast('まだ何も描いていません'); return 1; } const im = new Image(); im.onload = () => { const v = document.createElement('canvas'); v.width = v.height = 1600; v.getContext('2d').drawImage(im, 0, 0, 1600, 1600); v.toBlob(b => Daily.give(new File([b], `Ground-${Daily.key()}.png`, { type: 'image/png' })), 'image/png'); }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg(d.st, 'x').replace('<svg ', '<svg width="1600" height="1600" ')); return 1; },
  }, {});
  return { shape, near, INK, SIZE };
})();
if (typeof module !== 'undefined') module.exports = { Cal, Sketch };
