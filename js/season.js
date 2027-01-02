// 季節の景色。始めの画面だけに、花びら、蛍、落ち葉、雪を静かに流す。見えていない間は止める
const Season = (() => {
  const NAMES = { haru: '春', natsu: '夏', aki: '秋', fuyu: '冬' }, TAU = Math.PI * 2;
  const INK = { haru: { strata: ['#D98F86', '#E8B4A6', '#C9776C'], mori: ['#DDA39A', '#EFC9BE', '#C9857A'], sea: ['#D98F86', '#F0C4B8', '#C9776C'], dusk: ['#F3C9C2', '#E9AFB0', '#FBE3DC'], snow: ['#F3C9C2', '#E9AFB0', '#FBE3DC'], contour: ['#D9A79A', '#BF8A7E', '#E9C9BC'] }, natsu: { strata: ['#B98A2E'], mori: ['#C79A35'], sea: ['#C98A32'], dusk: ['#F6DC9A'], snow: ['#F6DC9A'], contour: ['#E3CC86'] }, aki: { strata: ['#A9502F', '#C98A32', '#7E4A2E'], mori: ['#B4552F', '#C98A32', '#8A5A2E'], sea: ['#B4552F', '#C98A32', '#7E4A2E'], dusk: ['#E0A35A', '#C8705A', '#F0C684'], snow: ['#E0A35A', '#C8705A', '#F0C684'], contour: ['#C98F4A', '#A9643E', '#DCC9A0'] }, fuyu: { strata: ['#FFFFFF'], mori: ['#FFFFFF'], sea: ['#FFFFFF'], dusk: ['#FFFFFF'], snow: ['#FFFFFF'], contour: ['#E9EFE8'] } };
  let kind = '', c, g, l = [], raf = 0, last = 0, w = 0, h = 0, look = 'strata'; const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const auto = (m = new Date().getMonth()) => m >= 2 && m <= 4 ? 'haru' : m >= 5 && m <= 7 ? 'natsu' : m >= 8 && m <= 10 ? 'aki' : 'fuyu', R = (a, b) => a + Math.random() * (b - a);
  const make = first => { const z = Math.random(); return { z, x: R(-.05, 1.05), y: first ? R(-.05, 1) : -.06, r: { haru: R(5, 11), natsu: R(1.6, 3), aki: R(8, 16), fuyu: R(1.3, 4.6) }[kind] * (.6 + z * .5), a: R(0, TAU), s: R(-1, 1), p: R(0, TAU), i: Math.floor(R(0, 9)), t: R(0, 9) }; };
  function size() { if (!c) return; const d = Math.min(2, devicePixelRatio || 1); w = innerWidth; h = innerHeight; c.width = w * d; c.height = h * d; g.setTransform(d, 0, 0, d, 0, 0); }
  // 桜の花びら。先が割れた形を、傾きに合わせて細く見せる
  function petal(r) { g.beginPath(); g.moveTo(0, r); g.bezierCurveTo(-r * .95, r * .35, -r * .7, -r * .8, -r * .16, -r); g.lineTo(0, -r * .7); g.lineTo(r * .16, -r); g.bezierCurveTo(r * .7, -r * .8, r * .95, r * .35, 0, r); g.fill(); }
  function leaf(r, two) {
    g.beginPath(); if (two) { g.moveTo(0, r * .75); g.quadraticCurveTo(-r * .3, r * .15, -r * 1.15, -r * .1); g.bezierCurveTo(-r * 1.05, -r * .5, -r * .75, -r * .72, -r * .42, -r * .74); g.quadraticCurveTo(-r * .2, -r * .8, -r * .07, -r * .7); g.lineTo(0, -r * .38); g.lineTo(r * .07, -r * .7); g.quadraticCurveTo(r * .2, -r * .8, r * .42, -r * .74); g.bezierCurveTo(r * .75, -r * .72, r * 1.05, -r * .5, r * 1.15, -r * .1); g.quadraticCurveTo(r * .3, r * .15, 0, r * .75); } else { g.moveTo(0, r); g.quadraticCurveTo(-r * .72, 0, 0, -r); g.quadraticCurveTo(r * .72, 0, 0, r); } g.fill();
    g.globalAlpha *= .55; g.lineWidth = Math.max(.7, r * .07); g.beginPath(); g.moveTo(0, r * 1.35); g.lineTo(0, two ? r * .5 : -r * .8); g.stroke();
  }
  function paint(dt) {
    g.clearRect(0, 0, w, h); const ink = INK[kind][look];
    for (const o of l) {
      o.t += dt; const deep = .45 + o.z * .55; g.save();
      if (kind === 'natsu') { o.x += Math.sin(o.t * .31 + o.p) * dt * .012; o.y += Math.cos(o.t * .23 + o.p * 2) * dt * .014; const y = .52 + (((o.y % 1) + 1) % 1) * .42, k = Math.max(0, Math.sin(o.t * .8 + o.p)) ** 2; g.globalAlpha = k * .85; g.fillStyle = ink[0]; g.beginPath(); g.arc(o.x * w, y * h, o.r, 0, TAU); g.fill(); g.globalAlpha = k * .13; g.beginPath(); g.arc(o.x * w, y * h, o.r * 3.4, 0, TAU); g.fill(); g.restore(); continue; }
      const v = { haru: .035, aki: .05, fuyu: .038 }[kind] * (.55 + o.z * .7); o.y += v * dt; o.x += (Math.sin(o.t * .7 + o.p) * .018 + (kind === 'fuyu' ? .003 : .014)) * dt; if (o.y > 1.06 || o.x > 1.08) Object.assign(o, make(false));
      g.translate(o.x * w, o.y * h); g.fillStyle = g.strokeStyle = ink[o.i % ink.length];
      if (kind === 'fuyu') { g.globalAlpha = deep * (['strata', 'sea', 'mori'].includes(look) ? .95 : .8); if (['strata', 'sea', 'mori'].includes(look)) { g.shadowColor = '#7a563a66'; g.shadowBlur = 3; } g.beginPath(); g.arc(0, 0, o.r, 0, TAU); g.fill(); }
      else { g.globalAlpha = deep * .9; g.rotate(o.a + o.t * o.s * .5); g.scale(.35 + .65 * Math.abs(Math.cos(o.t * .9 + o.p)), 1); kind === 'haru' ? petal(o.r) : leaf(o.r, o.i % 3 === 0); }
      g.restore();
    }
  }
  const home = () => (document.body.dataset.page || document.body.dataset.mode) === 'home', on = () => kind && !document.hidden && home(); // スマホ版は data-page
  function loop(t) { raf = 0; if (!on()) return; if (t - last >= 30) { paint(Math.min(.1, (t - last) / 1000)); last = t; } raf = requestAnimationFrame(loop); }
  function run() { if (!c) return; c.hidden = !kind || !home(); if (!on()) return; if (calm.matches) return paint(0); if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  function set(want, now) {
    const k = want === 'auto' ? auto() : NAMES[want] ? want : ''; look = now;
    if (!c && k) { c = document.createElement('canvas'); c.id = 'season'; c.setAttribute('aria-hidden', 'true'); document.getElementById('scene').after(c); g = c.getContext('2d'); size(); addEventListener('resize', () => { size(); run(); }); document.addEventListener('visibilitychange', run); }
    if (k !== kind) { kind = k; l = k ? Array.from({ length: Math.round({ haru: 26, natsu: 24, aki: 18, fuyu: 70 }[k] * Math.max(.5, Math.min(1, innerWidth / 1100))) }, () => make(true)) : []; if (!k && g) g.clearRect(0, 0, w, h); } run();
  }
  return { set, run, auto, NAMES };
})();
