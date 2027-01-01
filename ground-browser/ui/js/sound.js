// 背景の音。録音は使わず、雑音を削ってその場で作る
const Sound = (() => {
  const LEN = 7; let ctx, vol = .5, until = 0, tm;
  // 終わりと始まりを重ねて、つなぎ目の音を消す
  const buf = (c, fill) => { const r = c.sampleRate, n = r * LEN, x = r, b = c.createBuffer(2, n, r); for (let ch = 0; ch < 2; ch++) { const s = new Float32Array(n + x), d = b.getChannelData(ch); fill(s, r); for (let i = 0; i < n; i++) d[i] = i < x ? s[i] * Math.sqrt(i / x) + s[n + i] * Math.sqrt(1 - i / x) : s[i]; } return b; };
  const white = s => { for (let i = 0; i < s.length; i++) s[i] = Math.random() * 2 - 1; };
  const brown = s => { let v = 0; for (let i = 0; i < s.length; i++) { v = (v + .02 * (Math.random() * 2 - 1)) / 1.02; s[i] = v * 3.5; } };
  const dots = (rate, make) => (s, r) => { for (let k = 0; k < rate * s.length / r; k++) make(s, Math.random() * s.length | 0, r); };
  const drop = (s, at, r) => { const f = 1400 + Math.random() * 3200, a = Math.random() ** 3 * .5, l = r * .03; for (let i = 0; i < l && at + i < s.length; i++) s[at + i] += Math.sin(i / r * 6.283 * f * (1 + i / l * .3)) * a * Math.exp(-i / l * 6); };
  const crack = (s, at, r) => { const a = Math.random() ** 4 * .95, l = r * (.003 + Math.random() * .014); for (let i = 0; i < l && at + i < s.length; i++) s[at + i] += (Math.random() * 2 - 1) * a * Math.exp(-i / l * 4); };
  // 小川の泡。低い音から上へ抜ける
  const bubble = (s, at, r) => { const f = 320 + Math.random() ** 2 * 900, a = .05 + Math.random() ** 2 * .3, l = r * (.03 + Math.random() * .06); let p = 0; for (let i = 0; i < l && at + i < s.length; i++) { p += 6.283 * f * (1 + i / l * .7) / r; s[at + i] += Math.sin(p) * a * Math.sin(Math.PI * i / l) ** 2; } };
  // 虫の声。高い音を細かくふるわせ、ゆっくり大きくして消す
  const chirp = (hz, beat, sec, v) => (s, at, r) => { const f = hz * (.985 + Math.random() * .03), a = v * (.3 + Math.random() * .7), l = r * sec * (.8 + Math.random() * .5); for (let i = 0; i < l && at + i < s.length; i++) { const t = i / r; s[at + i] += (Math.sin(6.283 * f * t) + Math.sin(12.566 * f * t) * .12) * a * Math.sin(Math.PI * i / l) * Math.max(0, Math.sin(6.283 * beat * t)) ** 1.5; } };
  function build(c, k, out) {
    const src = [], play = (fill, ...chain) => { const s = c.createBufferSource(); s.buffer = buf(c, fill); s.loop = true; let n = s; for (const x of chain) { n.connect(x); n = x; } n.connect(out); s.start(); src.push(s); return n; };
    const f = (type, hz, q = .7) => { const x = c.createBiquadFilter(); x.type = type; x.frequency.value = hz; x.Q.value = q; return x; }, g = v => { const x = c.createGain(); x.gain.value = v; return x; };
    const sway = (p, hz, depth) => { const o = c.createOscillator(), d = g(depth); o.frequency.value = hz; o.connect(d); d.connect(p); o.start(); src.push(o); };
    if (k === 'wave') { const a = g(.75), b = g(.055); play(brown, f('lowpass', 520), a); play(white, f('highpass', 1100), f('lowpass', 5200), b); sway(a.gain, .088, .38); sway(a.gain, .053, .18); sway(b.gain, .088, .038); }
    else if (k === 'rain') { play(white, f('highpass', 700), f('lowpass', 6800), g(.13)); play(brown, f('lowpass', 300), g(.28)); play(dots(38, drop), g(.4)); }
    else if (k === 'fire') { const a = g(.6); play(brown, f('lowpass', 210), a); sway(a.gain, .31, .14); play(dots(13, crack), f('highpass', 500), g(.8)); }
    else if (k === 'brook') { const a = g(.16), p = f('bandpass', 950, .6); play(white, p, a); sway(p.frequency, .21, 180); sway(p.frequency, .37, 90); sway(a.gain, .17, .035); play(brown, f('lowpass', 420), g(.2)); play(dots(46, bubble), g(.55)); }
    else if (k === 'insect') { play(dots(1.1, chirp(4150, 27, 1.1, .2)), g(.6)); play(dots(.8, chirp(3350, 17, .7, .16)), g(.5)); play(dots(.9, chirp(5200, 38, 1.5, .07)), g(.5)); play(brown, f('lowpass', 240), g(.22)); }
    else { const p = f('bandpass', 430, 1.1), a = g(.42); play(white, p, a); sway(p.frequency, .071, 190); sway(p.frequency, .127, 90); sway(a.gain, .093, .17); play(brown, f('lowpass', 160), g(.4)); }
    return src;
  }
  const on = new Map(); let mix = false; const level = () => vol / Math.sqrt(Math.max(1, on.size));
  const fade = (n, to, s) => { n.gain.cancelScheduledValues(ctx.currentTime); n.gain.setValueAtTime(n.gain.value, ctx.currentTime); n.gain.linearRampToValueAtTime(to, ctx.currentTime + s); }, even = s => on.forEach(o => fade(o.out, level(), s));
  const off = (k, s = .8) => { const o = on.get(k); if (!o) return; on.delete(k); fade(o.out, 0, s); setTimeout(() => { o.src.forEach(x => x.stop()); o.out.disconnect(); if (!on.size) ctx.suspend(); }, s * 1000 + 100); }, halt = s => [...on.keys()].forEach(k => off(k, s));
  const timer = min => { clearTimeout(tm); until = min ? Date.now() + min * 6e4 : 0; if (min) tm = setTimeout(() => { until = 0; halt(8); document.dispatchEvent(new Event('sound-end')); }, min * 6e4); }, stop = () => { timer(0); halt(); };
  const add = k => { ctx ||= new AudioContext(); ctx.resume(); const out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination); on.set(k, { out, src: build(ctx, k, out) }); even(1.2); }, play = k => { halt(); add(k); };
  // 押した音を流す、止める。重ねるときは3つまで。いっぱいなら false
  const tap = k => { if (on.has(k)) { if (on.size === 1) stop(); else { off(k); even(1.2); } } else if (mix && on.size) { if (on.size > 2) return false; add(k); } else play(k); return true; };
  return { build, play, tap, stop, timer, has: k => on.has(k), get names() { return [...on.keys()].map(k => TONES[k][0]).join('と'); }, get mix() { return mix; }, set mix(v) { mix = v; if (!v) [...on.keys()].slice(1).forEach(k => off(k)); if (on.size) even(1.2); }, get until() { return until; }, get kind() { return on.keys().next().value || ''; }, set volume(v) { vol = v; even(.1); } };
})();
