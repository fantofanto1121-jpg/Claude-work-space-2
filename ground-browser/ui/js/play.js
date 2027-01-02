// やることの期限と、景色の並べかえパズル。パソコン版とスマホ版で同じものを使う
const Due = (() => {
  const DAY = 864e5, p2 = n => String(n).padStart(2, '0'), key = (d = new Date()) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const utc = k => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(k); if (!m) return NaN; const t = Date.UTC(+m[1], m[2] - 1, +m[3]); return new Date(t).toISOString().slice(0, 10) === k ? t : NaN; }, ok = k => typeof k === 'string' && !Number.isNaN(utc(k));
  const left = (d, now = key()) => Math.round((utc(d) - utc(now)) / DAY);
  const label = (d, now = key()) => { const n = left(d, now); return n < 0 ? `${-n}日過ぎ` : n === 0 ? 'きょう' : n === 1 ? 'あした' : n < 8 ? `あと${n}日` : `${d.slice(0, 4) === now.slice(0, 4) ? '' : +d.slice(0, 4) + '年'}${+d.slice(5, 7)}月${+d.slice(8)}日`; };
  // 期限の近い順。期限のないものは、今までの並びのまま後ろに置く
  const sort = l => [...l].sort((a, b) => (a.d || '9') < (b.d || '9') ? -1 : (a.d || '9') > (b.d || '9') ? 1 : 0);
  const tag = x => x.d && !x.done ? `<em class="due${left(x.d) < 0 ? ' late' : left(x.d) < 2 ? ' soon' : ''}">${x.r ? REP[x.r] + '　' : ''}${label(x.d)}</em>` : '';
  const REP = { d: '毎日', w: '毎週', m: '毎月' }, iso = t => new Date(t).toISOString().slice(0, 10);
  // くり返しの次の日。たまっていた分は飛ばし、きょうより後にする。毎月の31日は、ない月には末日にして、次の月で戻す
  function next(x, now = key()) { let k = x.d; if (x.r === 'm') { const day = x.rd || +x.d.slice(8); let y = +k.slice(0, 4), m = k.slice(5, 7) - 1; do { m++; const end = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); k = iso(Date.UTC(y, m, Math.min(day, end))); } while (k <= now); return k; } const n = x.r === 'w' ? 7 : 1; do k = iso(utc(k) + n * DAY); while (k <= now); return k; }
  // 済みの印。くり返しのものは、済みにせず次の日へ送り、知らせる文を返す
  function tick(x, now = key()) { x.t = Date.now(); if (!x.r || x.done) { x.done = !x.done; return ''; } x.d = next(x, now); return `済みました。次は${+x.d.slice(5, 7)}月${+x.d.slice(8)}日です`; }
  const keep = x => ok(x.d) ? { d: x.d, ...(Object.hasOwn(REP, x.r) ? { r: x.r, ...(Number.isInteger(x.rd) && x.rd > 0 && x.rd < 32 ? { rd: x.rd } : {}) } : {}) } : {};
  let ctx, on = '';
  const field = () => `<label class="duef">期限<input class="in1" type="date" id="td-d" aria-label="期限（なくても可）"></label>`;
  const btn = x => x.done ? '' : `<button class="ib more" data-due="${x.id}" aria-label="期限を決める" aria-expanded="${on === x.id}">${icon('calendar')}</button>`, edit = x => on === x.id && !x.done ? `<div class="duee"><input class="in1" type="date" data-duein="${x.id}" aria-label="期限" value="${x.d || ''}"><select class="in1" data-duerep="${x.id}" aria-label="くり返し"><option value="">くり返さない</option>${Object.entries(REP).map(([k, n]) => `<option value="${k}" ${x.r === k ? 'selected' : ''}>${n}</option>`).join('')}</select>${x.d ? `<button class="btn q" data-dueoff="${x.id}">期限をなくす</button>` : ''}</div>` : '';
  const take = () => { const k = document.getElementById('td-d')?.value; return ok(k) ? { d: k } : {}; };
  function init(c) {
    ctx = c; const find = id => ctx.list().find(x => x.id === id);
    document.addEventListener('click', e => { const b = e.target.closest('[data-due],[data-dueoff]'); if (!b) return; setTimeout(() => { if (b.dataset.due) on = on === b.dataset.due ? '' : b.dataset.due; else { const x = find(b.dataset.dueoff); if (x) { delete x.d; delete x.r; delete x.rd; } on = ''; ctx.save(); } ctx.redraw(); }); });
    // 日付を打っている途中で閉じないよう、入力が終わってから描き直す
    document.addEventListener('change', e => { const y = e.target.dataset?.duerep && find(e.target.dataset.duerep); if (y) { const v = e.target.value; if (v) { y.r = v; y.d ||= key(); y.rd = +y.d.slice(8); } else { delete y.r; delete y.rd; } ctx.save(); ctx.redraw(); return; } const x = e.target.dataset?.duein && find(e.target.dataset.duein); if (!x) return; if (ok(e.target.value)) { x.d = e.target.value; if (x.r) x.rd = +x.d.slice(8); } else if (!e.target.value) { delete x.d; delete x.r; delete x.rd; } ctx.save(); });
    document.addEventListener('focusout', e => { const id = e.target.dataset?.duein || e.target.dataset?.duerep; if (id) setTimeout(() => { if (on === id && !document.activeElement?.closest?.('.duee')) { on = ''; ctx.redraw(); } }, 250); });
  }
  return { next, tick, keep, ok, left, label, sort, tag, field, btn, edit, take, init };
})();
const Puzzle = (() => {
  const PIC = { strata: [780, 560, 340], dusk: [760, 380, 520], sea: [640, 286, 600], snow: [690, 130, 660], mori: [690, 330, 570] }, done = c => c.every((t, i) => t === i);
  // 空きと同じ列か行を押すと、あいだの札がまとめて動く。動かせなければ null
  function slide(c, n, at) { const h = c.indexOf(c.length - 1), x = at % n, y = at / n | 0, hx = h % n, hy = h / n | 0; if (at === h || x !== hx && y !== hy) return null; const o = [...c], d = y === hy ? Math.sign(at - h) : Math.sign(at - h) * n; for (let i = h; i !== at; i += d) o[i] = o[i + d]; o[at] = c.length - 1; return o; }
  // 完成から動かして混ぜるので、必ず解ける
  function mix(n, rnd = Math.random) { let c = Array.from({ length: n * n }, (_, i) => i); for (let k = 0; k < n * n * 12 || done(c); k++) { const h = c.indexOf(n * n - 1), same = []; for (let i = 0; i < c.length; i++) if (i !== h && (k % 2 ? i % n === h % n : (i / n | 0) === (h / n | 0))) same.push(i); c = slide(c, n, same[Math.floor(rnd() * same.length)]); } return c; }
  let ctx, n = 3, c = null, moves = 0, look = '', nums = false, url = {}, busy = '';
  const best = () => ctx.S().puzzle || {}, pos = i => `--x:${i % n};--y:${i / n | 0}`;
  function paint() { // 景色を1枚の絵に焼いてから切り分ける
    const k = look; if (url[k] || busy === k) return; busy = k; const im = new Image(); im.onload = () => { const v = document.createElement('canvas'); v.width = v.height = 960; v.getContext('2d').drawImage(im, 0, 0, 960, 960); url[k] = `url(${v.toDataURL('image/jpeg', .92)})`; busy = ''; document.querySelectorAll('.pz').forEach(e => { if (look === k) e.style.setProperty('--pic', url[k]); }); }; im.onerror = () => { busy = ''; }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(Scenes.still(k, PIC[k]));
  }
  const note = () => !c ? (best()[n] ? `いちばん少ない手数は${best()[n]}手です` : '絵をばらばらにして、元に戻します') : done(c) ? `${moves}手で元に戻りました` : `${moves}手`;
  function html(h = 'h3') {
    if (!PIC[look]) look = PIC[ctx.S().look] ? ctx.S().look : 'strata'; paint(); const fin = !c || done(c), cells = c || Array.from({ length: n * n }, (_, i) => i);
    return `<${h}>並べかえパズル</${h}><div class="pzw"><div class="pz${fin ? ' fin' : ''}${nums ? ' nums' : ''}" style="--n:${n};--pic:${url[look] || 'none'}">${Array.from({ length: n * n }, (_, t) => `<button data-pz="move:${t}" style="${pos(cells.indexOf(t))};--hx:${t % n};--hy:${t / n | 0}" aria-label="${t + 1}番の札" ${t === n * n - 1 ? 'class="gap" tabindex="-1" aria-hidden="true"' : ''}><b>${t + 1}</b></button>`).join('')}</div>
      <div class="pzs"><p class="pzn" aria-live="polite">${note()}</p><button class="btn" data-pz="mix">${c ? 'まぜ直す' : '始める'}</button><div class="seg" role="group" aria-label="大きさ">${[3, 4].map(k => `<button data-pz="size:${k}" aria-pressed="${n === k}">${k}×${k}</button>`).join('')}</div><button class="btn q" data-pz="nums" aria-pressed="${nums}">${nums ? '番号をしまう' : '番号を出す'}</button><div class="pzl" role="group" aria-label="絵">${Object.keys(PIC).map(k => `<button data-pz="look:${k}" aria-pressed="${look === k}" aria-label="${ctx.looks[k][0]}" title="${ctx.looks[k][0]}">${thumb[k]}</button>`).join('')}</div></div></div>`;
  }
  const ACT = {
    mix: () => { c = mix(n); moves = 0; }, size: a => { n = +a; c = null; moves = 0; }, nums: () => { nums = !nums; }, look: a => { look = a; },
    move: t => { // 動きを見せるため、描き直さずに札の場所だけ変える
      if (!c || done(c)) return 1; const o = slide(c, n, c.indexOf(+t)); if (!o) return 1; c = o; moves++; const e = document.querySelector('.pz'); e.querySelectorAll('button').forEach((b, i) => { const p = c.indexOf(i); b.style.setProperty('--x', p % n); b.style.setProperty('--y', p / n | 0); });
      if (done(c)) { const s = ctx.S(), was = s.puzzle?.[n]; if (!was || moves < was) { s.puzzle = { ...s.puzzle, [n]: moves }; ctx.save(); } e.classList.add('fin'); } document.querySelector('.pzn').textContent = note(); return 1;
    },
  };
  function init(x) { ctx = x; document.addEventListener('click', e => { const b = e.target.closest('[data-pz]'); if (!b) return; const [k, a] = b.dataset.pz.split(':'); setTimeout(() => { if (!ACT[k](a)) ctx.redraw(); }); }); }
  return { slide, mix, done, html, init };
})();
if (typeof module !== 'undefined') module.exports = { Due, Puzzle };
