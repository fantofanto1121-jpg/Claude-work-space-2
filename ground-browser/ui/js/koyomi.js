// 二十四節気。太陽の黄経から計算する（日本時間の日付）
const Koyomi = (() => {
  const DAY = 864e5, RAD = Math.PI / 180;
  const T = [['春分', 'しゅんぶん', '昼と夜の長さが、ほぼ同じになります'], ['清明', 'せいめい', '草木が芽吹き、空気が澄むころ'], ['穀雨', 'こくう', '畑をうるおす春の雨が降るころ'], ['立夏', 'りっか', '暦のうえで夏が始まります'], ['小満', 'しょうまん', '草木が育ち、あたりに満ちるころ'], ['芒種', 'ぼうしゅ', '稲や麦など、穂の出る種をまくころ'], ['夏至', 'げし', '一年でいちばん昼が長くなります'], ['小暑', 'しょうしょ', '梅雨が明け、暑さが増すころ'], ['大暑', 'たいしょ', '一年でいちばん暑いころ'], ['立秋', 'りっしゅう', '暦のうえで秋が始まります'], ['処暑', 'しょしょ', '暑さがおさまってくるころ'], ['白露', 'はくろ', '草に朝つゆが光るころ'], ['秋分', 'しゅうぶん', '昼と夜の長さが、ふたたび同じになります'], ['寒露', 'かんろ', '朝つゆが冷たく感じられるころ'], ['霜降', 'そうこう', '朝に霜が降りはじめるころ'], ['立冬', 'りっとう', '暦のうえで冬が始まります'], ['小雪', 'しょうせつ', '山に雪が降りはじめるころ'], ['大雪', 'たいせつ', '雪が本格的に降りだすころ'], ['冬至', 'とうじ', '一年でいちばん夜が長くなります'], ['小寒', 'しょうかん', '寒の入り。寒さが増していくころ'], ['大寒', 'だいかん', '一年でいちばん寒いころ'], ['立春', 'りっしゅん', '暦のうえで春が始まります'], ['雨水', 'うすい', '雪が雨に変わり、氷が解けるころ'], ['啓蟄', 'けいちつ', '土の中の虫が目を覚ますころ']];
  // 太陽の見かけの黄経（度）。誤差は0.01度ほどで、時刻にして十数分
  function lon(t) { const c = (t / DAY + 2440587.5 - 2451545 + 69 / 86400) / 36525, m = (357.52911 + 35999.05029 * c) * RAD; return (((280.46646 + 36000.76983 * c + (1.914602 - .004817 * c) * Math.sin(m) + .019993 * Math.sin(2 * m) + .000289 * Math.sin(3 * m) - .00569 - .00478 * Math.sin((125.04 - 1934.136 * c) * RAD)) % 360) + 360) % 360; }
  const gap = (t, d) => ((lon(t) - d + 540) % 360) - 180;
  // t のいちばん近くで、黄経が d 度になる時刻
  function when(d, t) { for (let i = 0; i < 12; i++) t -= gap(t, d) / 360 * 365.2422 * DAY; return t; }
  const date = t => new Date(t + 9 * 36e5).toISOString().slice(0, 10), noon = k => Date.parse(k + 'T12:00:00+09:00');
  // その日の節気。入りの日は、時刻に関わらずその日から数える
  function of(k) { let i = Math.floor(lon(noon(k)) / 15), a = date(when(i * 15, noon(k))); const n = (i + 1) % 24, b = date(when(n * 15, noon(k))); if (b <= k) { i = n; a = b; } const j = (i + 1) % 24; return { i, from: a, next: j, to: date(when(j * 15, noon(a) + 15 * DAY)) }; }
  const TONE = ['#D89A8C', '#DDB0A0', '#A9B07E', '#7F9F78', '#6E9A80', '#5F9490', '#4F8A93', '#4B7F94', '#5E8796', '#C9A255', '#D09A45', '#C98A3C', '#C0732F', '#B65A35', '#A14A32', '#8A4A46', '#6E5A70', '#556489', '#4A5C86', '#5C7197', '#7B8CAA', '#B79CA6', '#C79E9E', '#CF9A92'];
  const pt = (a, r) => [(120 + r * Math.sin(a)).toFixed(2), (120 - r * Math.cos(a)).toFixed(2)];
  // 輪の中の景色。春は花の枝、夏は青葉と日、秋は月とすすき、冬は雪の木
  const IN = [
    '<path fill="#F7E4D6" d="M52 52h136v136H52z"/><path d="M50 160q36-16 70-4t72-6v44H50z" fill="#B9BE8C"/><path d="M56 158C86 140 92 112 126 104S168 86 182 72M112 110q-4-18 8-30M142 98q12 8 28 6" fill="none" stroke="#6B4535" stroke-width="4" stroke-linecap="round"/><g fill="#E0958C">F(120,80)F(148,92)F(172,104)F(178,74)F(92,128)F(104,106)</g>',
    '<path fill="#DCE9DC" d="M52 52h136v136H52z"/><circle cx="148" cy="92" r="17" fill="#E2A24E"/><path d="M50 146q34-22 70-8t72-10v64H50z" fill="#7FA58A"/><path d="M50 164q40-16 74-4t68-8v42H50z" fill="#4F8078"/><path d="M92 168V104" stroke="#4A3A2C" stroke-width="5" stroke-linecap="round"/><path d="M92 74c20 6 28 22 24 38-4 14-14 20-24 20s-20-6-24-20c-4-16 4-32 24-38z" fill="#3C6E5E"/><path d="M92 82v44M92 106l12-10M92 116l-12-10" stroke="#9CC0A0" stroke-width="1.800" stroke-linecap="round"/>',
    '<path fill="#3B3F58" d="M52 52h136v136H52z"/><circle cx="138" cy="98" r="25" fill="#F3DCA6"/><path d="M50 160q34-14 70-4t72-4v40H50z" fill="#7A4A34"/><g fill="none" stroke="#D9B27A" stroke-width="2.400" stroke-linecap="round"><path d="M84 172q0-44 18-70M98 174q2-36 24-54M72 172q-2-34 4-58"/></g><g fill="none" stroke="#F0DDB4" stroke-width="5" stroke-linecap="round"><path d="M102 102q8-12 20-12M122 120q8-8 18-8M76 114q2-14 12-20"/></g>',
    '<path fill="#33436A" d="M52 52h136v136H52z"/><circle cx="92" cy="90" r="13" fill="#F4E7C8"/><path d="M50 156q36-18 72-6t70-8v50H50z" fill="#DCE5EE"/><path d="M50 172q40-12 72-3t70-5v28H50z" fill="#F7FAFB"/><path d="M142 82l17 28h-8l14 22h-9l15 24h-58l15-24h-9l14-22h-8z" fill="#3E5A66"/><path d="M142 82l17 28q-9 5-17-1t-17 1zM126 128q8 5 16 0t15 4l-9-14h-14z" fill="#F7FAFB"/><g fill="#F7FAFB"><circle cx="72" cy="116" r="2.400"/><circle cx="108" cy="122" r="2"/><circle cx="116" cy="76" r="2.400"/><circle cx="170" cy="96" r="2"/><circle cx="88" cy="140" r="2"/></g>',
  ].map(s => s.replace(/F\((\d+),(\d+)\)/g, (_, x, y) => [0, 72, 144, 216, 288].map(a => `<ellipse cx="${x}" cy="${y - 6}" rx="3.600" ry="5.400" transform="rotate(${a} ${x} ${y})"/>`).join('') + `<circle cx="${x}" cy="${y}" r="2.200" fill="#F7E2A8"/>`));
  // 冬至を下、夏至を上に置いた1年の輪
  function wheel(o, k) {
    const at = d => (d - 90) * RAD, seg = T.map((_, i) => { const a = at(i * 15 + .7), b = at(i * 15 + 14.3), r = i === o.i ? 114 : 108, q = 86, [x1, y1] = pt(a, r), [x2, y2] = pt(b, r), [x3, y3] = pt(b, q), [x4, y4] = pt(a, q); return `<path d="M${x1} ${y1}A${r} ${r} 0 0 1 ${x2} ${y2}L${x3} ${y3}A${q} ${q} 0 0 0 ${x4} ${y4}Z" fill="${TONE[i]}" ${i === o.i ? '' : 'opacity=".62"'}/>`; }).join(''), [sx, sy] = pt(at(lon(noon(k))), 97);
    const se = ((o.i + 3) % 24) / 6 | 0; // 立春から季節を分ける
    return `<svg class="kring" viewBox="0 0 240 240" role="img" aria-label="1年のうちの${T[o.i][0]}">${seg}<clipPath id="kc"><circle cx="120" cy="120" r="68"/></clipPath><g clip-path="url(#kc)">${IN[se]}</g><circle cx="120" cy="120" r="76" fill="none" stroke="currentColor" stroke-opacity=".18"/><circle cx="${sx}" cy="${sy}" r="8.500" fill="#FFF6E2" stroke="#2B1C16" stroke-opacity=".35"/><circle cx="${sx}" cy="${sy}" r="4.500" fill="#C9603A"/></svg>`;
  }
  const html = () => { const k = date(Date.now()), o = of(k), [n, y, s] = T[o.i], d = Math.round((Date.parse(o.to) - Date.parse(k)) / DAY); return `<h3>季節の暦</h3><div class="koyo">${wheel(o, k)}<div><small>二十四節気</small><b><ruby>${n}<rt>${y}</rt></ruby></b><p>${s}</p><small>${Daily.say(o.from, { month: 'long', day: 'numeric' })}から。あと${d}日で「${T[o.next][0]}」</small></div></div>`; };
  if (typeof Daily !== 'undefined' && Daily.wrap) Daily.wrap('clocks', was => was() + html(), {});
  return { lon, of, name: i => T[i][0], wheel };
})();
if (typeof module !== 'undefined') module.exports = { Koyomi };
