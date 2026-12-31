// 四則計算。式として読めないものは null を返す（eval は使わない）
function calc(src) {
  const s = src.normalize('NFKC').replace(/[×✕]/g, '*').replace(/÷/g, '/').replace(/[−ー]/g, '-').replace(/,(?=\d{3})/g, '').replace(/\s+/g, ' ').trim().replace(/=$/, '');
  if (s.length > 200 || !/^[\d.+\-*/^()% ]+$/.test(s) || !/\d/.test(s) || !/[+\-*/^%]/.test(s.slice(1))) return null;
  if (/^\d{2,4}(-\d{1,4}){1,3}$/.test(s) || /^(\d{4}\/)?(0?[1-9]|1[0-2])\/(0?[1-9]|[12]\d|3[01])$/.test(src.normalize('NFKC').trim())) return null; // 日付や電話番号
  const t = s.match(/\d+\.?\d*|\.\d+|[+\-*/^()%]/g); let i = 0, depth = 0;
  const atom = () => { if (++depth > 60) throw 0; let v; const x = t[i++]; if (x === '(') { v = sum(); if (t[i++] !== ')') throw 0; } else if (x === '-') v = -pow(); else if (x === '+') v = pow(); else if (/^[\d.]/.test(x || '')) v = +x; else throw 0; while (t[i] === '%' && !/^[\d.(]/.test(t[i + 1] || '')) { v /= 100; i++; } depth--; return v; };
  const pow = () => { const a = atom(); if (t[i] !== '^') return a; i++; return a ** pow(); };
  const mul = () => { let a = pow(); while (/^[*/%]$/.test(t[i] || '')) { const o = t[i++], b = pow(); a = o === '*' ? a * b : o === '/' ? a / b : a % b; } return a; };
  const sum = () => { let a = mul(); while (t[i] === '+' || t[i] === '-') a = t[i++] === '+' ? a + mul() : a - mul(); return a; };
  try { const v = sum(); return i === t.length && Number.isFinite(v) ? +v.toPrecision(12) : null; } catch { return null; }
}
// 単位の換算。「10km」「72F」「3坪」「5 mile km」
const UNITS = (() => {
  const g = [
    { 'mm,ミリ': 1e-3, 'cm,センチ': .01, 'm,メートル': 1, 'km,キロメートル': 1000, 'インチ,inch,in': .0254, 'フィート,ft,feet': .3048, 'ヤード,yd': .9144, 'マイル,mile,miles,mi': 1609.344, '寸': 1 / 33, '尺': 10 / 33, '間': 60 / 33, '里': 3927.2727 },
    { 'mg': 1e-3, 'g,グラム': 1, 'kg,キログラム': 1000, 't,トン': 1e6, 'オンス,oz': 28.349523, 'ポンド,lb,lbs': 453.59237, '匁': 3.75, '斤': 600, '貫': 3750 },
    { 'm2,平米,平方メートル': 1, 'ha,ヘクタール': 1e4, 'km2,平方キロ': 1e6, '坪': 400 / 121, '畳': 1.62, 'エーカー,acre': 4046.8564 },
    { 'mL,ミリリットル,cc': 1, 'L,リットル': 1000, '合': 180.39, '升': 1803.9, 'カップ': 200, 'ガロン,gal': 3785.4118 },
    { 'km/h,時速': 1 / 3.6, 'm/s,秒速': 1, 'mph': .44704, 'ノット,kt': .514444 },
    { 'KB': 1e3, 'MB': 1e6, 'GB': 1e9, 'TB': 1e12, 'KiB': 1024, 'MiB': 1048576, 'GiB': 1073741824 },
  ], m = new Map(); g.forEach((o, i) => Object.entries(o).forEach(([k, v]) => { const n = k.split(','); n.forEach(x => m.set(x.toLowerCase(), { g: i, v, n: n[0] })); })); return m;
})();
const PAIR = { mm: 'インチ', cm: 'インチ', m: 'フィート', km: 'マイル', 'インチ': 'cm', 'フィート': 'cm', 'ヤード': 'm', 'マイル': 'km', '寸': 'cm', '尺': 'cm', '間': 'm', '里': 'km', mg: 'g', g: 'オンス', kg: 'ポンド', t: 'kg', 'オンス': 'g', 'ポンド': 'kg', '匁': 'g', '斤': 'g', '貫': 'kg', m2: '坪', ha: 'm2', km2: 'ha', '坪': 'm2', '畳': 'm2', 'エーカー': 'm2', mL: '合', L: 'ガロン', '合': 'mL', '升': 'L', 'カップ': 'mL', 'ガロン': 'L', 'km/h': 'm/s', 'm/s': 'km/h', mph: 'km/h', 'ノット': 'km/h', KB: 'MB', MB: 'GB', GB: 'MB', TB: 'GB', KiB: 'KB', MiB: 'MB', GiB: 'GB' };
function convert(src) {
  const s = src.normalize('NFKC').replace(/,(?=\d{3})/g, '').trim(), t = /^(-?\d+(?:\.\d+)?)\s*(?:°\s*)?(c|f|度|摂氏|華氏)$/i.exec(s), out = (v, u) => ({ v: +v.toPrecision(5), u });
  if (t) { const v = +t[1], f = /^(f|華氏)$/i.test(t[2]); return f ? out((v - 32) / 1.8, '°C') : out(v * 1.8 + 32, '°F'); }
  const m = /^(\d+(?:\.\d+)?)\s*([^\d\s][^\s]*?)(?:\s*(?:を|は|\s(?:to|in)\s|\s)\s*([^\d\s]\S*?))?$/i.exec(s); if (!m) return null;
  const a = UNITS.get(m[2].toLowerCase()), b = m[3] ? UNITS.get(m[3].toLowerCase()) : a && UNITS.get(PAIR[a.n]?.toLowerCase()); return a && b && a.g === b.g && a !== b ? out(+m[1] * a.v / b.v, b.n) : null;
}
if (typeof module !== 'undefined') module.exports = Object.assign(calc, { convert });
