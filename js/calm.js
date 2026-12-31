// 息を整える、日付を数える。パソコン版とスマホ版で同じものを使う
const Breath = (() => {
  const MODES = { calm: ['落ち着く', [4, 0, 6, 0]], box: ['整える', [4, 4, 4, 4]], sleep: ['ゆっくり', [4, 7, 8, 0]] }, MINS = [1, 3, 5], WORD = ['吸う', '止める', '吐く', '止める'];
  const WAVE = ['M0 34C130 4 250 10 390 40S660 84 800 30', 'M0 104C140 134 270 118 420 90S690 76 800 116', 'M0 186C150 160 290 172 440 200S700 214 800 182', 'M0 262C160 246 300 274 450 270S700 246 800 266'];
  const land = `<svg class="bland" viewBox="0 0 800 440" preserveAspectRatio="none" aria-hidden="true">${WAVE.map((d, i) => `<path class="sh" d="${d}V440H0Z" transform="translate(0 -7)"/><path class="l${i + 1}" d="${d}V440H0Z"/><path class="edge" d="${d}" vector-effect="non-scaling-stroke"/>${i < 3 ? [22, 44].map(y => `<path class="ln" d="${d}" transform="translate(0 ${y})" vector-effect="non-scaling-stroke"/>`).join('') : ''}`).join('')}</svg>`;
  let el, tick, wake, back;
  function close() { if (!el) return; clearInterval(tick); wake?.release?.().catch(() => {}); wake = null; el.remove(); el = null; document.removeEventListener('keydown', key, true); if (back?.isConnected) back.focus({ preventScroll: true }); }
  const key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } else if (e.key === 'Tab') { e.preventDefault(); el.querySelector('button').focus(); } };
  function open({ m, min }) {
    close(); back = document.activeElement; const plan = (MODES[m] || MODES.calm)[1], one = plan.reduce((a, b) => a + b), rounds = Math.max(1, Math.round(min * 60 / one)), LEAD = 3;
    el = document.createElement('div'); el.id = 'breath'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '息を整える');
    el.innerHTML = `<div class="bsun"></div>${land}<div class="bsay"><b aria-live="polite">楽な姿勢で</b><span></span></div><small class="bleft"></small><button class="bend">終える</button>`; document.body.append(el);
    const sun = el.querySelector('.bsun'), say = el.querySelector('b'), num = el.querySelector('span'), rest = el.querySelector('.bleft'), end = el.querySelector('button'); end.onclick = close; end.focus({ preventScroll: true }); document.addEventListener('keydown', key, true);
    navigator.wakeLock?.request('screen').then(w => { if (el) wake = w; else w.release(); }).catch(() => {});
    const from = performance.now(); let now = -1, shown = '';
    const step = () => {
      const t = (performance.now() - from) / 1000 - LEAD; if (t < 0) return; const r = Math.floor(t / one);
      if (r >= rounds) { if (now !== 9) { now = 9; el.classList.add('done'); say.textContent = 'おつかれさまでした'; num.textContent = rest.textContent = ''; } if (t > rounds * one + 4) close(); return; }
      let k = 0, x = t - r * one; while (x >= plan[k]) x -= plan[k++]; const id = r * 4 + k;
      if (shown !== id) { shown = id; now = k; say.textContent = WORD[k]; if (k % 2 === 0) { sun.style.transitionDuration = plan[k] + 's'; sun.classList.toggle('up', k === 0); } }
      num.textContent = Math.ceil(plan[k] - x); const s = Math.ceil(rounds * one - t); rest.textContent = `あと${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    };
    tick = setInterval(step, 100);
  }
  const card = ({ m, min }, h = 'h3') => `<${h}>息を整える</${h}><button class="bcard" data-do="breath"><i class="bsun"></i>${land}<span><b>始める</b><small>日が昇るあいだ吸い、沈むあいだ吐きます</small></span></button><div class="bopt"><div class="seg" role="group" aria-label="息の速さ">${Object.entries(MODES).map(([k, [n]]) => `<button data-do="bmode:${k}" aria-pressed="${k === m}">${n}</button>`).join('')}</div><div class="seg" role="group" aria-label="長さ">${MINS.map(v => `<button data-do="bmin:${v}" aria-pressed="${v === min}">${v}分</button>`).join('')}</div></div><p>${(p => `${p[0]}秒吸う${p[1] ? `、${p[1]}秒止める` : ''}、${p[2]}秒吐く${p[3] ? `、${p[3]}秒止める` : ''}。苦しいときは、すぐにやめてください。`)((MODES[m] || MODES.calm)[1])}</p>`;
  return { open, close, card, MODES, MINS };
})();
const Days = (() => {
  const DAY = 864e5, parse = s => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s); if (!m) return null; const t = Date.UTC(+m[1], m[2] - 1, +m[3]), d = new Date(t); return d.getUTCMonth() === m[2] - 1 && d.getUTCDate() === +m[3] ? d : null; };
  // きょうから数えた日数。毎年のものは次に来る日。2月29日は、ない年には3月1日とする
  function left(x, now = new Date()) { const d = parse(x.date), t = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()); let at = d.getTime(); if (x.yearly) for (let y = now.getFullYear(); (at = Date.UTC(y, d.getUTCMonth(), d.getUTCDate())) < t; y++); return { n: Math.round((at - t) / DAY), at }; }
  const say = n => n > 0 ? `あと${n.toLocaleString('ja-JP')}日` : n === 0 ? 'きょう' : `${(-n).toLocaleString('ja-JP')}日たちました`, sort = l => l.map(x => ({ ...x, ...left(x) })).sort((a, b) => (a.n < 0) - (b.n < 0) || Math.abs(a.n) - Math.abs(b.n)), next = l => sort(l).find(x => x.n >= 0);
  const clean = l => (Array.isArray(l) ? l : []).filter(x => typeof x?.name === 'string' && x.name.trim() && typeof x.date === 'string' && parse(x.date)).slice(0, 500).map(x => ({ name: x.name.trim().slice(0, 40), date: x.date, yearly: x.yearly === true }));
  const merge = (have, more, uid) => { const k = x => x.name + x.date, s = new Set(have.map(k)), l = clean(more).filter(x => !s.has(k(x)) && s.add(k(x))).map(x => ({ id: uid(), ...x })); have.push(...l); return l.length; };
  const esc = s => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const form = () => `<form class="dform" data-form="day"><input class="in1" id="dy-n" aria-label="名前" placeholder="旅行、誕生日など" maxlength="40" autocomplete="off"><input class="in1" id="dy-d" type="date" aria-label="日付"><label><input type="checkbox" id="dy-y">毎年</label><button class="btn">足す</button><div class="err" role="alert"></div></form>`;
  const rows = l => sort(l).map(x => `<div class="row dayr"><span class="dn${x.n < 0 ? ' past' : ''}">${x.n ? `<small>${x.n > 0 ? 'あと' : 'たった'}</small><b>${Math.abs(x.n)}</b>` : '<b class="now">きょう</b>'}</span><div><b>${esc(x.name)}</b><small>${new Date(x.at).toLocaleDateString('ja-JP', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short', timeZone: 'UTC' })}${x.yearly ? '　毎年' : ''}</small></div><button class="ib more" data-do="daydel:${x.id}" aria-label="${esc(x.name)}を消す">${icon('trash')}</button></div>`).join('');
  const chip = l => { const x = next(l); return x ? `<button class="dchip" data-do="days">${icon('calendar')}<span>${esc(x.name)}</span><b>${say(x.n)}</b></button>` : ''; };
  // 入力欄から1件読む。足りなければ理由を返す
  const read = f => { const name = f.querySelector('#dy-n').value, date = f.querySelector('#dy-d').value, [x] = clean([{ name, date, yearly: f.querySelector('#dy-y').checked }]); return x || (name.trim() ? '日付を選んでください。' : '名前を入れてください。'); };
  return { left, say, sort, next, clean, merge, form, rows, chip, read };
})();
if (typeof module !== 'undefined') module.exports = { Breath, Days };
