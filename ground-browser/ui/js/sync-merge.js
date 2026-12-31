// 同期のまとめ方。同じアドレスは新しい操作（追加または削除）を採る。
(function (root) {
  const web = u => typeof u === 'string' && /^https?:/i.test(u);
  function merge(local, others, now = Date.now()) {
    const best = new Map(), put = (url, v) => { const o = best.get(url); if (!o || v.t > o.t) best.set(url, v); };
    for (const s of [local, ...others]) {
      for (const m of s.marks || []) if (web(m.url)) put(m.url, { t: Math.min(+m.t || 1, now), title: String(m.title || ''), ...(typeof m.f === 'string' && m.f ? { f: m.f.slice(0, 30) } : {}) });
      for (const [u, t] of Object.entries(s.dead || {})) if (web(u)) put(u, { t: Math.min(+t || 1, now), dead: true });
    }
    const marks = [], dead = {};
    for (const [url, v] of best) if (!v.dead) marks.push({ url, title: v.title, t: v.t, ...(v.f ? { f: v.f } : {}) }); else if (now - v.t < 180 * 864e5) dead[url] = v.t;
    marks.sort((a, b) => b.t - a.t);
    let prefs = local.prefs || { t: 0 }; for (const o of others) if (o.prefs && o.prefs.t <= now && o.prefs.t > prefs.t) prefs = o.prefs;
    return { marks, dead, prefs };
  }
  root.GroundSync = { merge }; if (typeof module !== 'undefined') module.exports = root.GroundSync;
})(typeof window !== 'undefined' ? window : globalThis);
