// 毎日: 日記、続けること、タイマー、世界の時計、今夜の月。パソコン版とスマホ版で同じものを使う
const Daily = (() => {
  const DAY = 864e5, MOODS = [['晴れやか', '#E3B04B'], ['おだやか', '#C98A3C'], ['ふつう', '#B65A35'], ['くもり', '#7C6A72'], ['しずむ', '#45616B']];
  const CITIES = { 'Asia/Tokyo': '東京', 'Asia/Seoul': 'ソウル', 'Asia/Shanghai': '上海', 'Asia/Taipei': '台北', 'Asia/Bangkok': 'バンコク', 'Asia/Singapore': 'シンガポール', 'Asia/Kolkata': 'デリー', 'Asia/Dubai': 'ドバイ', 'Europe/Istanbul': 'イスタンブール', 'Africa/Cairo': 'カイロ', 'Africa/Nairobi': 'ナイロビ', 'Europe/Paris': 'パリ', 'Europe/Berlin': 'ベルリン', 'Europe/Rome': 'ローマ', 'Europe/London': 'ロンドン', 'America/Sao_Paulo': 'サンパウロ', 'America/New_York': 'ニューヨーク', 'America/Chicago': 'シカゴ', 'America/Denver': 'デンバー', 'America/Los_Angeles': 'ロサンゼルス', 'Pacific/Honolulu': 'ホノルル', 'Pacific/Auckland': 'オークランド', 'Australia/Sydney': 'シドニー' };
  const fresh = () => ({ part: 'diary', diary: {}, habits: [], clocks: ['Europe/London', 'America/New_York'], decks: [], timer: null });
  const p2 = n => String(n).padStart(2, '0'), key = (d = new Date()) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`, utc = k => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(k); if (!m) return NaN; const t = Date.UTC(+m[1], m[2] - 1, +m[3]); return new Date(t).toISOString().slice(0, 10) === k ? t : NaN; }, shift = (k, n) => new Date(utc(k) + n * DAY).toISOString().slice(0, 10);
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), say = (k, o = { month: 'long', day: 'numeric', weekday: 'short' }) => new Date(utc(k)).toLocaleDateString('ja-JP', { ...o, timeZone: 'UTC' });
  // きょうまでの連続。きょうの分がまだでも、きのうまでの続きは切らない
  function streak(days, today = key()) { const s = new Set(days); let k = s.has(today) ? today : shift(today, -1), n = 0; while (s.has(k)) { n++; k = shift(k, -1); } return n; }
  // 月: 2000年1月6日18時14分（世界時）の新月から、平均の周期で数える。半日ほどずれることがある
  const SYN = 29.530588853, NEW = Date.UTC(2000, 0, 6, 18, 14);
  function moon(t = Date.now()) { const age = (((t - NEW) / DAY) % SYN + SYN) % SYN, p = age / SYN, names = ['新月', '三日月', '上弦の月', '満ちていく月', '満月', '欠けていく月', '下弦の月', '細い月'], name = age < 1 || age > SYN - 1 ? names[0] : age < 6.4 ? names[1] : age < 8.4 ? names[2] : age < 13.7 ? names[3] : age < 15.9 ? names[4] : age < 21.1 ? names[5] : age < 23.1 ? names[6] : names[7]; return { age, p, name, full: t + ((SYN / 2 - age + SYN) % SYN) * DAY, dark: t + (SYN - age) * DAY }; }
  function clean(b) {
    const o = { diary: {}, habits: [], clocks: [], decks: [] }; if (!b || typeof b !== 'object') return o; const obj = x => x && typeof x === 'object' ? x : {}, arr = x => Array.isArray(x) ? x : [];
    for (const [k, v] of Object.entries(obj(b.diary)).slice(0, 20000)) if (utc(k) && Number.isInteger(v?.m) && MOODS[v.m]) o.diary[k] = { m: v.m, s: typeof v.s === 'string' ? v.s.slice(0, 500) : '' };
    o.habits = arr(b.habits).filter(h => typeof h?.s === 'string' && h.s.trim()).slice(0, 50).map(h => ({ s: h.s.trim().slice(0, 40), d: [...new Set(arr(h.d).filter(k => typeof k === 'string' && utc(k)))].slice(-4000) })); o.clocks = [...new Set(arr(b.clocks).filter(c => typeof c === 'string' && Object.hasOwn(CITIES, c)))];
    o.decks = arr(b.decks).filter(d => typeof d?.name === 'string' && d.name.trim()).slice(0, 200).map(d => ({ name: d.name.trim().slice(0, 40), c: arr(d.c).filter(c => typeof c?.q === 'string' && typeof c.a === 'string' && c.q && c.a).slice(0, 5000).map(c => ({ q: c.q.slice(0, 200), a: c.a.slice(0, 400), b: Number.isInteger(c.b) && c.b >= 0 && c.b < 6 ? c.b : 0, due: typeof c.due === 'string' && utc(c.due) ? c.due : key() })) })); return o;
  }
  // 控えを足す。いまあるものは書き換えない
  function merge(my, b, uid) { const o = clean(b); let n = 0; for (const [k, v] of Object.entries(o.diary)) if (!my.diary[k]) { my.diary[k] = v; n++; } for (const h of o.habits) { const x = my.habits.find(y => y.s === h.s); if (x) { const all = [...new Set([...x.d, ...h.d])].sort(); if (all.length > x.d.length) { x.d = all; n++; } } else { my.habits.push({ id: uid(), ...h }); n++; } } for (const c of o.clocks) if (!my.clocks.includes(c)) { my.clocks.push(c); n++; } for (const d of o.decks) { let x = my.decks.find(y => y.name === d.name); if (!x) { my.decks.push(x = { id: uid(), name: d.name, c: [] }); n++; } const have = new Set(x.c.map(c => c.q + '\n' + c.a)), more = d.c.filter(c => !have.has(c.q + '\n' + c.a) && have.add(c.q + '\n' + c.a)); x.c.push(...more.map(c => ({ id: uid(), ...c }))); if (more.length && x.c.length > more.length) n++; } return n; }

  let ctx, draft = null, month = '', ac, rang = false; const D = () => ctx.S().daily;
  /* 日記。1日を1つの層にして積む */
  function strata(ym) {
    const ds = Object.keys(D().diary).filter(k => k.startsWith(ym)).sort(), W = 640, H = 300, h = Math.min(30, 214 / Math.max(1, ds.length)), wave = (y, i) => { const a = 5 + (i * 7 % 5), s = i * 47 % 80; return `M0 ${y}C${120 + s} ${y - a * 1.6} ${210 + s} ${y - a} ${330 + s / 2} ${y + a * .6}S${540 - s / 3} ${y + a * 1.5} ${W} ${y - a * .4}`; };
    let o = '', top = H - ds.length * h; for (let i = ds.length - 1; i >= 0; i--) { const y = H - (i + 1) * h, d = wave(y, i); o += `<path d="${d}V${H}H0Z" fill="${MOODS[D().diary[ds[i]].m][1]}"/><path d="${d}" fill="none" stroke="#FFF3DC" stroke-opacity=".38" stroke-width="1.4"/>${h > 14 ? `<path d="${d}" transform="translate(0 ${h * .45})" fill="none" stroke="#2B1C16" stroke-opacity=".15"/>` : ''}`; }
    return `<svg class="dstrata" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" role="img" aria-label="${ds.length}日分の地層"><circle class="halo" cx="470" cy="${Math.max(54, top - 8)}" r="62"/><circle class="orb" cx="470" cy="${Math.max(54, top - 8)}" r="38"/>${o || `<path d="${wave(H - 12, 1)}V${H}H0Z" fill="#4A2B20"/>`}</svg>`;
  }
  function diary() {
    const t = key(); draft ||= { k: t, m: 2, s: '', ...D().diary[t] }; month ||= t.slice(0, 7); const has = D().diary[draft.k], ds = Object.keys(D().diary).filter(k => k.startsWith(month)).sort().reverse(), nm = say(month + '-01', { year: 'numeric', month: 'long' });
    return `<p>1日を1つの層にして積みます。この端末にだけ残ります。</p><form data-dlform="diary" class="dly"><div class="dday"><input class="in1" type="date" id="dl-k" aria-label="日付" value="${draft.k}" max="${t}"><span>${draft.k === t ? '今日のこと' : 'この日のこと'}</span></div><div class="moods" role="group" aria-label="気分">${MOODS.map(([n, c], i) => `<button type="button" data-dl="mood:${i}" aria-pressed="${draft.m === i}"><i style="--c:${c}"><svg viewBox="0 0 60 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 ${[25, 21, 18, 14, 10][i]}C16 ${8 + i * 2} 38 ${32 - i} 60 ${15 + i}V40H0Z" fill="#2B1C16" opacity=".2"/></svg></i>${n}</button>`).join('')}</div><textarea class="in1" id="dl-s" maxlength="500" rows="3" aria-label="ひとこと" placeholder="ひとこと（なくても積めます）">${esc(draft.s)}</textarea><button class="btn">${has ? '書き直す' : '積む'}</button></form>
      <div class="dhead"><button data-dl="month:-1" aria-label="前の月">${icon('back')}</button><b>${nm}</b><button data-dl="month:1" aria-label="次の月" ${month >= t.slice(0, 7) ? 'disabled' : ''}>${icon('forward')}</button></div>${strata(month)}${ds.map(k => { const v = D().diary[k]; return `<div class="row dlog"><i style="background:${MOODS[v.m][1]}"></i><div><b>${say(k)}<small>${MOODS[v.m][0]}</small></b>${v.s ? `<p>${esc(v.s)}</p>` : ''}</div><button class="ib more" data-dl="deldiary:${k}" aria-label="${say(k)}を消す">${icon('trash')}</button></div>`; }).join('')}`;
  }
  /* 続けること */
  function habits() {
    const t = key(), week = Array.from({ length: 7 }, (_, i) => shift(t, i - 6));
    return `<p>できた日の丸を押します。続いた日どうしは、道でつながります。</p><form class="fren tform" data-dlform="habit"><input class="in1 sfield" id="dl-h" aria-label="続けること" placeholder="散歩、読書など" maxlength="40" autocomplete="off"><button class="btn">足す</button></form>${D().habits.map(h => { const n = streak(h.d, t), s = new Set(h.d); return `<div class="habit"><div class="hh"><div><b>${esc(h.s)}</b><small>${n ? `${n}日続いています` : 'きょうから始めましょう'}　全部で${h.d.length}日</small></div><button class="ib more" data-dl="delhabit:${h.id}" aria-label="${esc(h.s)}を消す">${icon('trash')}</button></div><div class="hw">${week.map((k, i) => `<button data-dl="tick:${h.id}:${k}" aria-pressed="${s.has(k)}" aria-label="${say(k)}" class="${s.has(k) && i && s.has(week[i - 1]) ? 'join' : ''}"><small>${k === t ? 'きょう' : say(k, { weekday: 'short' })}</small><i>${s.has(k) ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6.500 12.500 3.500 3.500 7.500-8.500"/></svg>' : ''}</i></button>`).join('')}</div></div>`; }).join('')}`;
  }
  /* タイマー */
  const left = () => { const t = D().timer; return t ? Math.max(0, t.until - Date.now()) : 0; }, mmss = ms => { const s = Math.ceil(ms / 1000), h = Math.floor(s / 3600); return `${h ? h + ':' + p2(Math.floor(s % 3600 / 60)) : Math.floor(s / 60)}:${p2(s % 60)}`; };
  const dial = () => { const t = D().timer, f = t ? 1 - left() / (t.min * 6e4) : 0; return `<div class="dial"><svg viewBox="0 0 200 200" aria-hidden="true"><circle class="tr" cx="100" cy="100" r="94"/><circle class="tg" cx="100" cy="100" r="94" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${100 * f}" transform="rotate(-90 100 100)"/></svg><div class="disc" style="--f:${f}">${logo}</div></div>`; };
  function timer() {
    const t = D().timer;
    return `<h3>タイマー</h3>${t ? `<div class="tnow">${dial()}<div><b class="tleft">${mmss(left())}</b><small>${new Date(t.until).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })}に鳴ります</small><button class="btn" data-dl="tstop">${icon('stop')}やめる</button></div></div>` : `<form class="tset" data-dlform="timer"><div class="tq">${[1, 3, 5, 10, 15, 30].map(m => `<button type="button" data-dl="tgo:${m}">${m}<small>分</small></button>`).join('')}</div><input class="in1" id="dl-m" type="number" inputmode="numeric" min="1" max="600" aria-label="分" placeholder="ほかの分数"><button class="btn">始める</button></form>`}<p>${ctx.phone ? 'Groundを開いている間に鳴ります。画面を消したり、ほかのアプリに移ったりすると鳴らず、戻ったときに知らせます。' : 'Groundを開いている間に鳴ります。'}</p>`;
  }
  function chime() { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {} try { ac ||= new AudioContext(); ac.resume(); const t = ac.currentTime + .05; for (let r = 0; r < 3; r++) [[523.25, .22], [784, .13], [1318.5, .06]].forEach(([f, v], i) => { const o = ac.createOscillator(), g = ac.createGain(), s = t + r * 1.5 + i * .13; o.frequency.value = f; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(v, s + .012); g.gain.exponentialRampToValueAtTime(.0001, s + 1.9); o.connect(g); g.connect(ac.destination); o.start(s); o.stop(s + 2); }); } catch {} }
  function go(min) { D().timer = { min, until: Date.now() + min * 6e4 }; try { ac ||= new AudioContext(); ac.resume(); } catch {} ctx.save(); draw(); }
  /* 世界の時計。空の色と、日と月の高さで時刻を表す */
  const at = z => { const o = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: z, hour12: false, year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(new Date()).map(x => [x.type, +x.value])), h = o.hour % 24; return { h, m: o.minute, off: Math.round((Date.UTC(o.year, o.month - 1, o.day, h, o.minute) - Date.now()) / 9e5) * 15 }; };
  function clock(z) {
    const { h, m, off } = at(z), x = h + m / 60, day = x >= 6 && x < 18, f = day ? (x - 6) / 12 : ((x + 6) % 24) / 12, [a, b] = x < 5 || x >= 19 ? ['#1B2438', '#3A4668'] : x < 7 ? ['#5C6A94', '#EBAE8C'] : x < 16 ? ['#A9C6CC', '#F3E3C4'] : ['#54608C', '#E39A72'], df = off + new Date().getTimezoneOffset(), dark = x < 7 || x >= 16, ah = Math.floor(Math.abs(df) / 60), am = Math.abs(df) % 60, dd = Math.floor((new Date().getHours() * 60 + new Date().getMinutes() + df) / 1440);
    return `<div class="wclk" style="--a:${a};--b:${b};color:${dark ? '#FFF6E6' : '#2B1C16'}"><i style="left:${43 + f * 14}%;top:${72 - Math.sin(f * Math.PI) * 46}%;background:${day ? (x < 7 || x >= 16 ? '#F6C27A' : '#C9603A') : '#F5E7C6'}"></i><svg viewBox="0 0 320 120" preserveAspectRatio="none" aria-hidden="true"><path d="M0 96C70 82 130 104 200 94S290 84 320 92V120H0Z" fill="#2B1C16" opacity=".22"/><path d="M0 108C80 98 150 114 220 106S300 100 320 106V120H0Z" fill="#2B1C16" opacity=".35"/></svg><div><b>${CITIES[z]}</b><small>${dd ? (dd > 0 ? 'あした　' : 'きのう　') : ''}${df ? `${ah ? ah + '時間' : ''}${am ? am + '分' : ''}${df > 0 ? '進んでいます' : '遅れています'}` : 'ここと同じ'}</small></div><strong>${h}:${p2(m)}</strong><button data-dl="delclock:${z}" aria-label="${CITIES[z]}を消す">${icon('close')}</button></div>`;
  }
  function moonSvg(p) { const w = p > .5, q = w ? 1 - p : p, k = Math.cos(2 * Math.PI * q), r = 46; return `<svg class="moon" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="${r}" fill="#46506F"/><g transform="${w ? 'translate(120 0) scale(-1 1)' : ''}"><path d="M60 ${60 - r}A${r} ${r} 0 0 1 60 ${60 + r}A${Math.abs(k) * r} ${r} 0 0 ${k > 0 ? 0 : 1} 60 ${60 - r}Z" fill="#F7E8C4"/></g><g fill="#2B2440" opacity=".12"><circle cx="46" cy="44" r="9"/><circle cx="70" cy="54" r="6"/><circle cx="54" cy="74" r="11"/><circle cx="78" cy="76" r="5"/><circle cx="76" cy="36" r="4"/></g></svg>`; }
  function clocks() {
    const o = moon(), d = t => new Date(t).toLocaleDateString('ja-JP', { month: 'long', day: 'numeric' }), rest = Object.entries(CITIES).filter(([z]) => !D().clocks.includes(z));
    return `${timer()}<h3>世界の時計</h3><div class="wl">${D().clocks.map(clock).join('')}</div>${rest.length ? `<select id="dl-c" class="in1" aria-label="都市を足す"><option value="">都市を足す</option>${rest.map(([z, n]) => `<option value="${z}">${n}</option>`).join('')}</select>` : ''}<h3>今夜の月</h3><div class="mcard">${moonSvg(o.p)}<div><b>${o.name}</b><small>月齢 およそ${o.age.toFixed(1)}</small><small>次の満月は${d(o.full)}ごろ</small><small>次の新月は${d(o.dark)}ごろ</small></div></div>`;
  }
  const PARTS = { diary: ['日記', diary], habits: ['続ける', habits], clocks: ['時計と月', clocks] };
  const html = () => `<div class="daily"><div class="seg" role="group" aria-label="毎日">${Object.entries(PARTS).map(([k, [n]]) => `<button data-dl="part:${k}" aria-pressed="${D().part === k}">${n}</button>`).join('')}</div>${(PARTS[D().part] || PARTS.diary)[1]()}</div>`;
  const pill = () => D().timer ? `<button class="run tpill" data-dl="show">${icon('timer')}<span class="tleft">${mmss(left())}</span></button>` : '';
  function chip() { if (ctx.phone) return; let e = document.getElementById('tpill'); if (!D().timer) return e?.remove(); if (!e) { e = document.createElement('div'); e.id = 'tpill'; document.body.append(e); e.innerHTML = pill(); } }
  const draw = () => { chip(); ctx.redraw(); };
  const ACT = {
    part: a => { D().part = a; draft = null; if (typeof Say !== 'undefined') Say.stop(); ctx.save(); }, mood: a => { draft.m = +a; }, month: a => { const [y, m] = month.split('-').map(Number); month = new Date(Date.UTC(y, m - 1 + +a, 1)).toISOString().slice(0, 7); }, show: () => { D().part = 'clocks'; ctx.show(); return 1; },
    deldiary: a => { delete D().diary[a]; draft = null; ctx.save(); ctx.toast('消しました'); }, delhabit: a => { D().habits = D().habits.filter(h => h.id !== a); ctx.save(); ctx.toast('消しました'); }, tick: (a, k) => { const h = D().habits.find(x => x.id === a); if (!h) return; h.d = h.d.includes(k) ? h.d.filter(x => x !== k) : [...h.d, k].sort(); ctx.save(); },
    tgo: a => { go(+a); return 1; }, tstop: () => { D().timer = null; ctx.save(); }, delclock: a => { D().clocks = D().clocks.filter(z => z !== a); ctx.save(); },
  };
  const FORM = {
    diary: () => { const k = draft.k; if (!utc(k) || k > key()) return ctx.toast('今日までの日付を選んでください'); const was = D().diary[k]; D().diary[k] = { m: draft.m, s: draft.s.trim() }; month = k.slice(0, 7); ctx.save(); draw(); ctx.toast(was ? '書き直しました' : '1つ積みました'); },
    habit: () => { const s = document.getElementById('dl-h').value.trim(); if (!s) return; if (D().habits.some(h => h.s === s)) return ctx.toast('同じものが、もうあります'); D().habits.push({ id: ctx.uid(), s, d: [] }); ctx.save(); draw(); },
    timer: () => { const m = Math.round(+document.getElementById('dl-m').value); if (m >= 1 && m <= 600) go(m); else ctx.toast('1から600までの数を入れてください'); },
  };
  function init(c) {
    ctx = c;
    document.addEventListener('click', e => { const b = e.target.closest('[data-dl]'); if (!b) return; const [k, ...a] = b.dataset.dl.split(':'); setTimeout(() => { if (!ACT[k](...a)) draw(); }); });
    document.addEventListener('submit', e => { const f = e.target.dataset.dlform; if (f) { e.preventDefault(); FORM[f](); } });
    document.addEventListener('input', e => { if (e.target.id === 'dl-s') draft.s = e.target.value; });
    document.addEventListener('change', e => { if (e.target.id === 'dl-k') { const k = e.target.value; if (utc(k)) { draft = { k, m: 2, s: '', ...D().diary[k] }; draw(); } } if (e.target.id === 'dl-c' && e.target.value) { D().clocks.push(e.target.value); ctx.save(); draw(); } });
    let min = new Date().getMinutes();
    const beat = () => {
      const t = D().timer; if (t && !left()) { const late = Date.now() - t.until > 5000; D().timer = null; ctx.save(); draw(); chime(); ctx.toast(late ? `${t.min}分のタイマーは、もう終わっています` : `${t.min}分たちました`); return; }
      if (t) { const s = mmss(left()); document.querySelectorAll('.tleft').forEach(e => { e.textContent = s; }); const f = 1 - left() / (t.min * 6e4); document.querySelector('.dial .tg')?.setAttribute('stroke-dashoffset', 100 * f); document.querySelector('.dial .disc')?.style.setProperty('--f', f); }
      const m = new Date().getMinutes(); if (m !== min) { min = m; const l = document.querySelector('.wl'); if (l) l.innerHTML = D().clocks.map(clock).join(''); }
    };
    setInterval(beat, 500); document.addEventListener('visibilitychange', () => { if (!document.hidden) beat(); }); chip();
  }
  const copyOf = () => ({ diary: D().diary, habits: D().habits, clocks: D().clocks, decks: D().decks });
  // 検索から、日記と単語帳を探す
  function find(q) { const w = q.trim().toLowerCase(); if (!w) return []; const o = []; for (const k of Object.keys(D().diary).sort().reverse()) { if (o.length > 1) break; if (D().diary[k].s.toLowerCase().includes(w)) o.push({ i: 'leaf', b: D().diary[k].s.replace(/\s+/g, ' '), s: `日記　${say(k)}`, to: 'diary:' + k }); } let n = 0; for (const d of D().decks) for (const c of d.c) if (n < 2 && (c.q + '\n' + c.a).toLowerCase().includes(w)) { n++; o.push({ i: 'cap', b: `${c.q}　${c.a}`, s: `単語帳　${d.name}`, to: 'cards:' + d.id }); } return o; }
  function open(part, x) { D().part = part; if (part === 'diary') { draft = { k: x, m: 2, s: '', ...D().diary[x] }; month = x.slice(0, 7); } if (part === 'cards') Cards.go(x); ctx.show(); }
  const add = (k, part, act, form) => { PARTS[k] = part; Object.assign(ACT, act); Object.assign(FORM, form); };
  return { add, find, open, copyOf, esc, key, shift, data: () => D(), uid: () => ctx.uid(), save: () => ctx.save(), draw: () => draw(), toast: t => ctx.toast(t), fresh, init, html, pill, clean, merge, streak, moon, MOODS };
})();
if (typeof module !== 'undefined') module.exports = { Daily };
