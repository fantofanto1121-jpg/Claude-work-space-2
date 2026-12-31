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
if (typeof module !== 'undefined') module.exports = calc;
