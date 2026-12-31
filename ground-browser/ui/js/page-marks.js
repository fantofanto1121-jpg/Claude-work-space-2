// 線を引く。ページの中身は書き換えず、重ねて塗るだけ（CSS Custom Highlight）。閲覧ページの隔離した場所と体験版の両方で動く
function pageMarks(op, root, arg) {
  const doc = root.ownerDocument || root, base = root.body || root, win = doc.defaultView, nodes = []; let text = '';
  const w = doc.createTreeWalker(base, 4, n => /^(script|style|noscript|textarea|title)$/i.test(n.parentElement?.localName || '') ? 2 : 1);
  for (let n; (n = w.nextNode()) && text.length < 3e6;) { nodes.push([n, text.length]); text += n.data; }
  if (op === 'pick') {
    const s = win.getSelection(); if (!s?.rangeCount || s.isCollapsed) return null; const r = s.getRangeAt(0); let a = -1, b = -1;
    for (const [n, at] of nodes) { if (!r.intersectsNode(n)) continue; const x = n === r.startContainer ? r.startOffset : 0, y = n === r.endContainer ? r.endOffset : n.length; if (y <= x) continue; if (a < 0) a = at + x; b = at + y; }
    if (a < 0) return null; while (a < b && /\s/.test(text[a])) a++; while (b > a && /\s/.test(text[b - 1])) b--; if (b - a < 1 || b - a > 3000) return b > a ? { long: true } : null;
    s.removeAllRanges(); return { s: text.slice(a, b), pre: text.slice(Math.max(0, a - 40), a), post: text.slice(b, b + 40) };
  }
  // 前後の文字も比べ、同じ言葉がほかにあっても引いた場所を選ぶ
  const same = (a, b, back) => { let n = 0; while (n < a.length && n < b.length && (back ? a[a.length - 1 - n] === b[b.length - 1 - n] : a[n] === b[n])) n++; return n; };
  const spot = k => { let lo = 0, hi = nodes.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; nodes[m][1] <= k ? lo = m : hi = m - 1; } return lo; };
  const by = {}, found = []; let jump = null;
  for (const m of arg.list) {
    let best = -1, top = -1; for (let i = text.indexOf(m.s), c = 0; i >= 0 && c < 2000; i = text.indexOf(m.s, i + 1), c++) { const v = same(m.pre, text.slice(Math.max(0, i - 40), i), true) + same(m.post, text.slice(i + m.s.length, i + m.s.length + 40)); if (v > top) { top = v; best = i; } }
    if (best < 0) continue; const x = nodes[spot(best)], y = nodes[spot(best + m.s.length - 1)], r = doc.createRange(); r.setStart(x[0], best - x[1]); r.setEnd(y[0], best + m.s.length - y[1]); (by[m.c] ||= []).push(r); found.push(m.id); if (m.id === arg.go) jump = r;
  }
  const H = win.CSS?.highlights; if (H) for (const c of ['a', 'b', 'c']) by[c] ? H.set('ground-' + c, new win.Highlight(...by[c])) : H.delete('ground-' + c);
  if (jump) { const e = jump.startContainer.parentElement; for (let d = e; d; d = d.parentElement) if (d.localName === 'details') d.open = true; e.scrollIntoView({ block: 'center' }); }
  return found;
}
if (typeof module !== 'undefined') module.exports = pageMarks;
