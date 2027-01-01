// 本棚、お金、日記の1年のながめ。「毎日」の中に入る
const Shelf = (() => {
  const esc = Daily.esc, D = () => Daily.data(), val = id => document.getElementById(id)?.value.trim() || '', num = s => { const n = Math.round(+String(s).normalize('NFKC').replace(/[,\s円]/g, '')); return Number.isSafeInteger(n) ? n : NaN; };
  /* ---- 本棚。背表紙は題名から決まるので、いつも同じ姿で並ぶ ---- */
  const INK = [['#7E3B26', '#F1D9AE'], ['#B4552F', '#FBE9CB'], ['#C8923A', '#38241D'], ['#2F4F55', '#E9D9B4'], ['#5A7A72', '#FBF3E3'], ['#4A3A52', '#EBC9A4'], ['#E2CDA4', '#5A3426'], ['#38241D', '#D9B06A'], ['#8C5A62', '#FBE9DC'], ['#6B6A45', '#F6E9C8']];
  const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); return (h ^ h >>> 13) >>> 0; };
  const STATE = ['いつか', '読んでいる', '読み終えた']; let one = '', sure = '', sort = 1;
  const pct = b => b.st === 2 ? 1 : b.n ? Math.min(1, b.p / b.n) : 0;
  function spine(b) {
    const h = hash(b.t), [c, k] = INK[h % INK.length], tall = 132 + (h >>> 5) % 5 * 9, w = b.n ? Math.round(Math.max(30, Math.min(56, 26 + b.n / 18))) : 34 + (h >>> 9) % 3 * 5, kind = (h >>> 12) % 4;
    return `<button class="spine k${kind}" data-dl="bk:${b.id}" aria-label="${esc(b.t)}　${STATE[b.st]}" style="--c:${c};--k:${k};--w:${w}px;--h:${tall}px"><span>${esc(b.t)}</span>${b.st === 1 ? `<i style="--p:${pct(b)}"></i>` : ''}</button>`;
  }
  // 表紙。ページが進むほど、日が昇る
  function cover(b) {
    const h = hash(b.t), [c, k] = INK[h % INK.length], f = pct(b), wave = (y, a, i) => `M0 ${y}C40 ${y - a} 62 ${y + a} 100 ${y}S${150 + i} ${y - a} 180 ${y + a * .3}`;
    return `<svg class="bcov" viewBox="0 0 180 250" aria-hidden="true"><defs><clipPath id="bc"><rect width="180" height="250" rx="7"/></clipPath><linearGradient id="bg" x2="1"><stop stop-color="#000" stop-opacity=".34"/><stop offset=".05" stop-color="#fff" stop-opacity=".16"/><stop offset=".1" stop-color="#000" stop-opacity=".16"/><stop offset=".16" stop-color="#000" stop-opacity="0"/></linearGradient></defs><g clip-path="url(#bc)"><rect width="180" height="250" fill="${c}"/><circle cx="${104 + h % 22}" cy="${(190 - f * 112).toFixed(1)}" r="31" fill="${k}"/>${[166, 188, 208, 228].map((y, i) => `<path d="${wave(y, 7 + (h >>> i * 3) % 6, h % 20)}V250H0Z" fill="${c}"/><path d="${wave(y, 7 + (h >>> i * 3) % 6, h % 20)}V250H0Z" fill="#1d0f08" opacity="${.1 + i * .1}"/><path d="${wave(y, 7 + (h >>> i * 3) % 6, h % 20)}" fill="none" stroke="${k}" stroke-opacity=".6" stroke-width="1.5"/>`).join('')}<rect x="20" y="12" width="148" height="226" rx="3" fill="none" stroke="${k}" stroke-opacity=".5"/><rect width="180" height="250" fill="url(#bg)"/></g></svg>`;
  }
  function books() {
    const b = D().books.find(x => x.id === one);
    if (b) return `<div class="chead"><button class="btn q" data-dl="bk:">${icon('back')}本棚</button><button class="ib more" data-dl="delbook:${b.id}" aria-label="この本を消す">${icon('trash')}</button></div><div class="bopen">${cover(b)}<div><h3 class="cname">${esc(b.t)}</h3>${b.a ? `<p>${esc(b.a)}</p>` : ''}<div class="seg" role="group" aria-label="読み具合">${STATE.map((n, i) => `<button data-dl="bst:${i}" aria-pressed="${b.st === i}">${n}</button>`).join('')}</div>${b.st === 2 && b.end ? `<p>${Daily.say(b.end, { year: 'numeric', month: 'long', day: 'numeric' })}に読み終えました</p>` : ''}
      <form class="bform" data-dlform="bsave">${b.st === 1 ? `<label><input class="in1" id="dl-bp" type="number" inputmode="numeric" min="0" max="99999" value="${b.p || ''}" placeholder="0" aria-label="読んだページ"><span>/</span><input class="in1" id="dl-bn" type="number" inputmode="numeric" min="0" max="99999" value="${b.n || ''}" placeholder="全部で" aria-label="全部のページ"><span>ページ</span></label>${b.n ? `<div class="cprog" role="img" aria-label="${Math.round(pct(b) * 100)}%"><i style="width:${pct(b) * 100}%"></i></div>` : ''}` : ''}<textarea class="in1" id="dl-bs" rows="4" maxlength="2000" aria-label="覚え書き" placeholder="覚え書き">${esc(b.s)}</textarea><button class="btn">残す</button></form></div></div>`;
    const y = Daily.key().slice(0, 4), done = D().books.filter(x => x.st === 2 && x.end?.startsWith(y)).length, shelf = i => { const l = D().books.filter(x => x.st === i); if (i === 2) l.sort((a, c) => (c.end || '').localeCompare(a.end || '')); return l.length ? `<h3>${STATE[i]}<small>${l.length}冊</small></h3><div class="shelf">${l.map(spine).join('')}</div>` : ''; };
    return `<p>本を足すと、背表紙が棚に並びます。${done ? `ことしは${done}冊読み終えました。` : ''}</p><form class="bnew" data-dlform="book"><input class="in1" id="dl-bt" aria-label="題名" placeholder="題名" maxlength="100" autocomplete="off"><input class="in1" id="dl-ba" aria-label="書いた人" placeholder="書いた人（なくても可）" maxlength="60" autocomplete="off"><div class="seg" role="group" aria-label="置く棚">${STATE.map((n, i) => `<button type="button" data-dl="bsort:${i}" aria-pressed="${sort === i}">${n}</button>`).join('')}</div><button class="btn">棚に置く</button></form>${D().books.length ? [1, 2, 0].map(shelf).join('') : '<div class="shelf none" aria-hidden="true"></div>'}`;
  }
  const keep = b => { if (document.getElementById('dl-bs')) b.s = document.getElementById('dl-bs').value.trim().slice(0, 2000); if (document.getElementById('dl-bp')) { const p = num(val('dl-bp') || 0), n = num(val('dl-bn') || 0); if (!(p >= 0 && p < 1e5 && n >= 0 && n < 1e5)) return false; b.n = n; b.p = n ? Math.min(p, n) : p; } return true; };
  Daily.add('books', ['本棚', books], {
    bk: id => { one = id; sure = ''; }, bsort: i => { sort = +i; document.querySelectorAll('.bnew [data-dl]').forEach((x, n) => { x.ariaPressed = String(n === sort); }); return 1; },
    bst: i => { const b = D().books.find(x => x.id === one); if (!b || b.st === +i) return 1; keep(b); b.st = +i; if (b.st === 2) { b.end = Daily.key(); if (b.n) b.p = b.n; } else { b.end = ''; if (b.st === 0 || b.p === b.n) b.p = 0; } Daily.save(); },
    delbook: id => { if (sure !== id) { sure = id; setTimeout(() => { sure = ''; }, 4000); Daily.toast('もう一度押すと、覚え書きごと消えます'); return 1; } one = sure = ''; D().books = D().books.filter(b => b.id !== id); Daily.save(); Daily.toast('消しました'); },
  }, {
    book: () => { const t = val('dl-bt').slice(0, 100), a = val('dl-ba').slice(0, 60); if (!t) return Daily.toast('題名を入れてください'); if (D().books.some(b => b.t === t && b.a === a)) return Daily.toast('同じ本が、もう棚にあります'); D().books.push({ id: Daily.uid(), t, a, n: 0, p: 0, st: sort, s: '', end: sort === 2 ? Daily.key() : '' }); Daily.save(); Daily.draw(); Daily.toast('棚に置きました'); },
    bsave: () => { const b = D().books.find(x => x.id === one); if (!b) return; if (!keep(b)) return Daily.toast('ページは0から99999までの数で入れてください'); Daily.save(); Daily.draw(); Daily.toast('残しました'); },
  });

  /* ---- お金 ---- */
  const CATS = Daily.CATS, yen = n => n.toLocaleString('ja-JP') + '円'; let ym = '', cat = 0, day = '', budget = false;
  const last = m => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 0)).getUTCDate(), step = (m, n) => new Date(Date.UTC(+m.slice(0, 4), m.slice(5, 7) - 1 + n, 1)).toISOString().slice(0, 7);
  // ひと月のまとめ。最後の分類だけが収入
  function sum(list, m) { const l = list.filter(x => x.k.startsWith(m)), out = l.filter(x => x.c !== CATS.length - 1), by = CATS.map((_, i) => l.filter(x => x.c === i).reduce((a, x) => a + x.v, 0)), days = Array(last(m)).fill(0); for (const x of out) days[x.k.slice(8) - 1] += x.v; return { l, out: out.reduce((a, x) => a + x.v, 0), inn: by.at(-1), by, days }; }
  function money() {
    const t = Daily.key(); ym ||= t.slice(0, 7); const r = sum(D().money, ym), was = sum(D().money, step(ym, -1)).out, max = Math.max(1, ...r.days), top = Math.max(1, ...r.by.slice(0, -1)), B = D().budget, list = r.l.filter(x => !day || x.k === day).sort((a, b) => b.k.localeCompare(a.k));
    return `<form class="mform" data-dlform="money"><div class="mamt"><input id="dl-v" inputmode="numeric" aria-label="金額" placeholder="0" maxlength="12" autocomplete="off"><span>円</span></div><div class="mcats" role="group" aria-label="分類">${CATS.map((n, i) => `<button type="button" data-dl="mcat:${i}" aria-pressed="${cat === i}">${n}</button>`).join('')}</div><div class="mrow"><input class="in1" type="date" id="dl-mk" aria-label="日付" value="${t}" max="${t}"><input class="in1" id="dl-ms" aria-label="ひとこと" placeholder="ひとこと（なくても可）" maxlength="60" autocomplete="off"></div><button class="btn">つける</button></form>
      <div class="dhead"><button data-dl="mgo:-1" aria-label="前の月">${icon('back')}</button><b>${Daily.say(ym + '-01', { year: 'numeric', month: 'long' })}</b><button data-dl="mgo:1" aria-label="次の月" ${ym >= t.slice(0, 7) ? 'disabled' : ''}>${icon('forward')}</button></div>
      <div class="msum"><small>使ったお金</small><strong>${yen(r.out)}</strong><small>${was ? `前の月は${yen(was)}` : '前の月の記録はありません'}${r.inn ? `　収入は${yen(r.inn)}` : ''}</small>
      ${B ? `<div class="cprog${r.out > B ? ' over' : ''}"><i style="width:${Math.min(100, 100 * r.out / B)}%"></i></div><small>${r.out > B ? `予算${yen(B)}を${yen(r.out - B)}超えました` : `予算${yen(B)}まで、あと${yen(B - r.out)}`}</small>` : ''}</div>
      ${budget ? `<form class="fren tform" data-dlform="budget"><input class="in1 sfield" id="dl-bg" inputmode="numeric" aria-label="ひと月の予算" placeholder="ひと月の予算（空ならなし）" value="${B || ''}" maxlength="12" autocomplete="off"><button class="btn">決める</button></form>` : `<button class="btn q" data-dl="mbud">${B ? '予算を変える' : '予算を決める'}</button>`}
      ${r.out ? `<h3>日ごと</h3><div class="mdays" role="group" aria-label="日ごとに使ったお金">${r.days.map((v, i) => { const k = `${ym}-${String(i + 1).padStart(2, '0')}`; return `<button data-dl="mday:${k}" aria-pressed="${day === k}" aria-label="${Daily.say(k)}　${yen(v)}" title="${Daily.say(k)}　${yen(v)}" ${v ? '' : 'disabled'}><i style="height:${v ? Math.max(3, 100 * v / max) : 0}%"></i></button>`; }).join('')}</div><div class="maxis" aria-hidden="true"><span>1日</span><span>${Math.ceil(r.days.length / 2)}日</span><span>${r.days.length}日</span></div>
      <h3>分類ごと</h3><div class="mby">${CATS.slice(0, -1).map((n, i) => [n, r.by[i]]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).map(([n, v]) => `<div><span>${n}</span><i><b style="width:${100 * v / top}%"></b></i><em>${yen(v)}</em></div>`).join('')}</div>` : ''}
      ${list.length ? `<h3>${day ? Daily.say(day) : '記録'}${day ? '<button class="mall" data-dl="mday:">全部の日を見る</button>' : ''}</h3>${list.slice(0, 400).map(x => `<div class="row crow mlog"><div><b>${esc(x.s || CATS[x.c])}</b><small>${Daily.say(x.k)}　${CATS[x.c]}</small></div><em>${x.c === CATS.length - 1 ? '+' : ''}${yen(x.v)}</em><button class="ib more" data-dl="delmoney:${x.id}" aria-label="${esc(x.s || CATS[x.c])}を消す">${icon('trash')}</button></div>`).join('')}` : ''}`;
  }
  Daily.add('money', ['お金', money], {
    mcat: i => { cat = +i; document.querySelectorAll('.mcats button').forEach((x, n) => { x.ariaPressed = String(n === cat); }); return 1; }, mgo: n => { ym = step(ym, +n); day = ''; }, mday: k => { day = day === k ? '' : k || ''; }, mbud: () => { budget = true; },
    delmoney: id => { D().money = D().money.filter(x => x.id !== id); if (day && !D().money.some(x => x.k === day)) day = ''; Daily.save(); Daily.toast('消しました'); },
  }, {
    money: () => { const v = num(val('dl-v')), k = val('dl-mk'); if (!(v >= 1 && v <= 1e9)) return Daily.toast('金額を数で入れてください'); if (!Daily.valid(k) || k > Daily.key()) return Daily.toast('今日までの日付を選んでください'); D().money.push({ id: Daily.uid(), k, c: cat, v, s: val('dl-ms').slice(0, 60) }); ym = k.slice(0, 7); day = ''; Daily.save(); Daily.draw(); Daily.toast(`${CATS[cat]}に${yen(v)}をつけました`); },
    budget: () => { const s = val('dl-bg'), v = s ? num(s) : 0; if (!(v >= 0 && v <= 1e9)) return Daily.toast('金額を数で入れてください'); D().budget = v; budget = false; Daily.save(); Daily.draw(); },
  });

  /* ---- 1年のながめ ---- */
  let on = false, yr = 0;
  function year() {
    const now = Daily.key(); yr ||= +now.slice(0, 4); const d = D().diary, ks = Object.keys(d).filter(k => k.startsWith(yr + '-')), n = Daily.MOODS.map((_, i) => ks.filter(k => d[k].m === i).length), best = n.indexOf(Math.max(...n));
    return `<button class="btn q" data-dl="year">${icon('back')}日記</button><div class="dhead"><button data-dl="yr:-1" aria-label="前の年">${icon('back')}</button><b>${yr}年</b><button data-dl="yr:1" aria-label="次の年" ${yr >= +now.slice(0, 4) ? 'disabled' : ''}>${icon('forward')}</button></div>
      <div class="ygrid">${Array.from({ length: 12 }, (_, m) => { const a = `${yr}-${String(m + 1).padStart(2, '0')}`, e = last(a); return `<small>${m + 1}<u>月</u></small>` + Array.from({ length: 31 }, (_, i) => { const k = `${a}-${String(i + 1).padStart(2, '0')}`, v = d[k]; return i >= e ? '<s></s>' : v || k <= now ? `<button data-dl="yday:${k}" class="${v ? 'has' : ''}${k === now ? ' now' : ''}" ${v ? `style="--c:${Daily.MOODS[v.m][1]}"` : ''} aria-label="${Daily.say(k)}　${v ? Daily.MOODS[v.m][0] : 'まだ'}" title="${Daily.say(k)}　${v ? Daily.MOODS[v.m][0] + (v.s ? '　' + esc(v.s.slice(0, 40)) : '') : 'まだ'}"></button>` : '<i></i>'; }).join(''); }).join('')}</div>
      <div class="yleg">${Daily.MOODS.map(([s, c], i) => `<span><i style="background:${c}"></i>${s}<b>${n[i]}</b></span>`).join('')}</div><p>${ks.length ? `${ks.length}日書きました。いちばん多いのは「${Daily.MOODS[best][0]}」です。` : 'この年の日記はまだありません。'}日を押すと、その日の日記が開きます。</p>`;
  }
  Daily.wrap('diary', was => on ? year() : was().replace('<div class="dhead">', `<button class="btn q ybtn" data-dl="year">${icon('calendar')}1年のながめ</button><div class="dhead">`), {
    year: () => { on = !on; yr = 0; }, yr: n => { yr += +n; }, yday: k => { on = false; Daily.open('diary', k); return 1; },
  });
  return { sum, num, go: (part, x) => { if (part === 'books') one = x; if (part === 'money') { day = x; ym = x.slice(0, 7); } if (part === 'diary') on = false; } };
})();
if (typeof module !== 'undefined') module.exports = { Shelf };
