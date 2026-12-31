// 記事の本文だけを取り出す。閲覧ページの中（隔離した場所）と体験版の両方で動く。文字だけを返し、HTMLは返さない
function readPage(root) {
  const doc = root.ownerDocument || root, win = doc.defaultView, SKIP = 'nav,aside,footer,form,button,dialog,script,style,noscript,template,svg,[hidden],[aria-hidden=true],[role=navigation],[role=complementary],[role=banner],[role=contentinfo]';
  const BLOCK = 'h1,h2,h3,h4,p,li,blockquote,pre,figcaption,dd,dt', text = e => (e.innerText || '').replace(/[ \t\u00a0]+/g, ' ').replace(/\n{2,}/g, '\n').trim(), base = root.body || root;
  // 段落の文字数を親へ足し、最も本文らしい囲みを選ぶ
  const score = new Map(); for (const p of base.querySelectorAll('p,pre,blockquote,li')) { if (p.closest(SKIP)) continue; let n = (p.textContent || '').trim().length; if (n < 20) continue; if (p.localName === 'li') n *= .4; const links = [...p.querySelectorAll('a')].reduce((a, x) => a + x.textContent.length, 0); n = Math.max(0, n - links * 1.4); let e = p.parentElement; for (let k = 1; e && base.contains(e) && k < 4; k++, e = e.parentElement) score.set(e, (score.get(e) || 0) + n / k); }
  let best = [...score].sort((a, b) => b[1] - a[1])[0]?.[0] || base; const art = best.closest('article,main,[role=main]'); if (art && base.contains(art)) best = art;
  const out = []; let total = 0;
  for (const e of best.querySelectorAll(BLOCK)) {
    if (out.length > 1500 || total > 4e5) break; if (e.closest(SKIP) || e.parentElement.closest('p,li,blockquote,pre')) continue; if (win && e.getClientRects().length === 0) continue;
    const s = e.localName === 'pre' ? (e.innerText || '').trim() : text(e); if (!s || s === out.at(-1)?.s) continue; const n = e.localName; out.push({ k: n[0] === 'h' ? (n < 'h3' ? 'h2' : 'h3') : n === 'blockquote' ? 'q' : n === 'pre' ? 'pre' : n === 'li' ? 'li' : 'p', s }); total += s.length;
  }
  const h = base.querySelector('h1'), title = (h && !h.closest('nav,aside') && text(h)) || doc.title || ''; if (out[0]?.s === title) out.shift();
  return { title, len: total, blocks: out };
}
if (typeof module !== 'undefined') module.exports = readPage;
