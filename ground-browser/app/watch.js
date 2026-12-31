// 見張るページから文字の行だけを取り出し、前と比べる。HTMLは表示にも保存にも使わない
const { createHash } = require('node:crypto');
const DROP = /^(script|style|noscript|template|svg|head|title|iframe|select)$/, INLINE = /^(a|b|i|u|s|em|strong|span|small|sub|sup|mark|code|abbr|time|font|label|bdi|bdo|cite|q|var|kbd|wbr)$/;
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', yen: '¥', copy: '©', hellip: '…', mdash: '—', ndash: '–' };
function lines(html) {
  let out = '', i = 0; const n = html.length;
  while (i < n) {
    const a = html.indexOf('<', i); if (a < 0) { out += html.slice(i); break; } out += html.slice(i, a);
    if (html.startsWith('<!--', a)) { const e = html.indexOf('-->', a + 4); if (e < 0) break; i = e + 3; continue; }
    const m = /^<\/?([a-zA-Z][\w-]*)/.exec(html.slice(a, a + 40)); if (!m) { if (html[a + 1] === '!' || html[a + 1] === '?') { const e = html.indexOf('>', a); if (e < 0) break; i = e + 1; } else { out += '<'; i = a + 1; } continue; }
    let e = a + m[0].length, q = ''; for (; e < n; e++) { const c = html[e]; if (q) { if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if (c === '>') break; } if (e >= n) break;
    const t = m[1].toLowerCase(); i = e + 1;
    if (DROP.test(t) && html[a + 1] !== '/' && html[e - 1] !== '/') { const re = new RegExp(`</${t}\\b[^>]{0,200}>`, 'ig'); re.lastIndex = i; const z = re.exec(html); if (!z) break; i = re.lastIndex; out += '\n'; }
    else if (!INLINE.test(t)) out += '\n';
  }
  out = out.replace(/&(#x[\da-f]{1,6}|#\d{1,7}|[a-z]{2,8});/gi, (all, x) => { if (x[0] !== '#') return ENT[x.toLowerCase()] ?? all; const c = /^#x/i.test(x) ? parseInt(x.slice(2), 16) : +x.slice(1); return c > 31 && c < 0x110000 && !(c >= 0xd800 && c < 0xe000) ? String.fromCodePoint(c) : ' '; });
  // 見るたびに変わる時刻だけの行は除く
  return [...new Set(out.split('\n').map(x => x.replace(/\s+/g, ' ').trim()).filter(x => x && !/^[\d\s:：/年月日時分秒.\-APMapm]*[:：時分秒][\d\s:：/年月日時分秒.\-APMapm]*$/.test(x) && !/^\d+\s*(秒|分|時間|日)前$/.test(x)))].slice(0, 3000);
}
const mark = s => createHash('sha256').update(s).digest('base64url').slice(0, 8);
exports.lines = lines;
exports.compare = (html, prev) => { const l = lines(html), marks = l.map(mark), old = Array.isArray(prev) && prev.length ? new Set(prev) : null, now = new Set(marks); return { marks, chars: l.join('').length, added: old ? l.filter((_, i) => !old.has(marks[i])).slice(0, 5).map(x => x.slice(0, 160)) : [], gone: old ? prev.filter(x => !now.has(x)).length : 0 }; };
