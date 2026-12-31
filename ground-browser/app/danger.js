// 危険サイトの照合。一覧は端末内に置き、開いたアドレスはどこにも送らない。
const { createHash } = require('node:crypto'), { domainToUnicode } = require('node:url'), { parse } = require('tldts');
const h64 = s => createHash('sha256').update(s).digest().readBigUInt64LE(0);
exports.hashes = text => {
  const out = [];
  for (let l of text.split('\n')) { l = l.trim().toLowerCase().replace(/^\*\.|^www\./, ''); if (l && l[0] !== '#' && /^[a-z0-9.-]+\.[a-z0-9-]{2,}$/.test(l)) out.push(h64(l)); }
  return BigUint64Array.from(new Set(out)).sort();
};
const has = (a, x) => { let lo = 0, hi = a.length - 1; while (lo <= hi) { const m = (lo + hi) >> 1; if (a[m] === x) return true; a[m] < x ? lo = m + 1 : hi = m - 1; } return false; };

// よく真似される正規のアドレス
const BRANDS = 'google.com youtube.com facebook.com instagram.com twitter.com amazon.com amazon.co.jp apple.com icloud.com microsoft.com live.com outlook.com paypal.com netflix.com rakuten.co.jp rakuten-card.co.jp rakuten-bank.co.jp yahoo.co.jp yahoo.com mercari.com paypay.ne.jp docomo.ne.jp softbank.jp kddi.com smbc.co.jp smbc-card.com mufg.jp mizuhobank.co.jp jibunbank.co.jp netbk.co.jp jcb.co.jp saisoncard.co.jp aeon.co.jp eki-net.com sagawa-exp.co.jp kuronekoyamato.co.jp e-tax.nta.go.jp github.com dropbox.com linkedin.com discord.com whatsapp.com coinbase.com binance.com'.split(' ');
const label = d => parse(d).domainWithoutSuffix || d.split('.')[0];
const OWN = new Set(BRANDS.map(b => parse(b).domain));
// 見分けにくい文字を同じ形にそろえる
const LOOK = { 'а': 'a', 'е': 'e', 'о': 'o', 'р': 'p', 'с': 'c', 'у': 'y', 'х': 'x', 'і': 'i', 'ѕ': 's', 'ԁ': 'd', 'ɡ': 'g', 'ο': 'o', 'α': 'a', 'ν': 'v', 'ı': 'i', 'ł': 'l', 'ӏ': 'l', 0: 'o', 1: 'l', 3: 'e', 5: 's' };
const skel = s => [...s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '')].map(c => LOOK[c] || c).join('').replace(/rn/g, 'm').replace(/vv/g, 'w').replace(/i/g, 'l');
const near = (a, b) => { // 1文字違い、または隣どうしの入れ替え
  if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const x = a.slice(i), y = b.slice(i); return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
};
exports.lookalike = host => {
  const p = parse(host); if (!p.domain || p.isIp || OWN.has(p.domain)) return null;
  const own = domainToUnicode(p.domainWithoutSuffix || ''), sk = skel(own);
  for (const b of BRANDS) {
    if (p.subdomain && ('.' + p.subdomain + '.').includes('.' + b + '.')) return b; // amazon.co.jp.例.com
    const l = label(b); if (l.length < 5) continue;
    if (own !== l && sk === skel(l)) return b;          // rakuten と rаkuten
    if (l.length >= 6 && own.length >= 6 && own !== l && near(own, l)) return b; // amazom、gogole
    if (l.length >= 6 && own !== l && new RegExp(`^${l}-(login|signin|secure|security|support|account|verify|update|card|pay)$|^(login|secure|account|verify)-${l}$`).test(own)) return b;
  }
  return null;
};
exports.check = (href, list) => {
  let u; try { u = new URL(href); } catch { return null; } if (!/^https?:$/.test(u.protocol)) return null;
  const host = u.hostname.replace(/^www\./, ''), p = parse(host, { allowPrivateDomains: true });
  if (list?.length && !OWN.has(p.domain)) for (let d = host; ;) { if (has(list, h64(d))) return { kind: 'list' }; if (d === p.domain || !d.includes('.') || p.isIp) break; d = d.slice(d.indexOf('.') + 1); if (d === p.publicSuffix) break; }
  const of = exports.lookalike(u.hostname); return of ? { kind: 'like', of } : null;
};
