// 背景の景色。すべてコードで描く（画像ファイルは使わない）
const Scenes = (() => {
  const W = 1440, H = 900, PAD = 60; let wide = false;
  // 決まった種から作る乱数。毎回同じ絵になる
  const rng = s => () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0) >>> 0) / 4294967296;
  // 参考画面(720x450)の座標を通る滑らかな稜線
  const ridge = pts => {
    const p = pts.map(([x, y]) => [x * 2, y * 2]);
    p.unshift([-PAD * 3, p[0][1] + 6]); p.push([W + PAD * 3, p.at(-1)[1] + 4]);
    return x => {
      let i = 0; while (i < p.length - 2 && x > p[i + 1][0]) i++;
      const [x1, y1] = p[i], [x2, y2] = p[i + 1], a = p[i - 1] || p[i], b = p[i + 2] || p[i + 1];
      const h = x2 - x1, t = (x - x1) / h, m1 = (y2 - a[1]) / (x2 - a[0]) * h, m2 = (b[1] - y1) / (b[0] - x1) * h;
      const t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * y1 + (t3 - 2 * t2 + t) * m1 + (3 * t2 - 2 * t3) * y2 + (t3 - t2) * m2;
    };
  };
  const line = (f, step = 12) => { let d = ''; for (let x = -PAD; x <= W + PAD; x += step) d += (d ? 'L' : 'M') + x + ' ' + f(x).toFixed(1); return d; };
  const area = f => line(f) + `L${W + PAD} ${H + 40}L${-PAD} ${H + 40}Z`;
  const svg = body => `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${body}</svg>`;
  const grad = (id, stops, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`;

  /* ---- 地層 ---- */
  function strata() {
    const r = rng(7);
    const L = [
      { c: ['#DCBE91', '#D2AE7C'], f: ridge([[0, 318], [90, 322], [260, 314], [480, 294], [610, 303], [720, 313]]) },
      { c: ['#C99849', '#BC863B'], f: ridge([[0, 342], [150, 332], [300, 322], [430, 333], [560, 341], [720, 348]]) },
      { c: ['#AE5533', '#9A4527'], f: ridge([[0, 355], [110, 347], [270, 371], [400, 376], [520, 377], [620, 364], [720, 348]]) },
      { c: ['#764531', '#633626'], f: ridge([[0, 403], [150, 397], [290, 387], [400, 382], [560, 391], [720, 399]]) },
      { c: ['#3C2720', '#2E1C16'], f: ridge([[0, 420], [180, 413], [330, 418], [480, 426], [610, 428], [720, 419]]) },
    ];
    const defs = L.map((l, i) => grad('sa' + i, [[0, l.c[0]], [.5, l.c[1]]])).join('') +
      L.map((l, i) => `<clipPath id="sc${i}"><path d="${area(l.f)}"/></clipPath>`).join('');
    const layers = L.map((l, i) => {
      let g = `<path d="${area(l.f)}" fill="url(#sa${i})"/>`, inner = '';
      const nx = L[i + 1]?.f || (x => H + 10);
      // 堆積の筋: 上下の境目のあいだを少しずつ移る細線
      const n = [6, 5, 7, 4, 4][i];
      for (let k = 1; k <= n; k++) {
        const t = k / (n + .6), w = r() * 6;
        const dash = k % 2 ? '' : ` stroke-dasharray="${(140 + r() * 260) | 0} ${(18 + r() * 50) | 0} ${(40 + r() * 90) | 0} ${(20 + r() * 60) | 0}"`;
        inner += `<path d="${line(x => l.f(x) * (1 - t) + nx(x) * t + Math.sin(x / (90 + w * 14) + k) * 1.8, 20)}" fill="none" stroke="${i < 4 ? '#2b120a' : '#e9c9a0'}" stroke-opacity="${i < 4 ? .07 + (k % 3) * .025 : .06}" stroke-width="${1 + (k % 3 === 0) * 1.4}"${dash}/>`;
      }
      // 礫: 層ごとに密度と大きさを変える
      const m = [0, 34, 0, 46, 22][i];
      for (let k = 0; k < m; k++) {
        const x = i === 4 ? 420 + r() * 700 : r() * (W + 80) - 40, y = l.f(x) + 10 + r() * Math.max(8, nx(x) - l.f(x) - 16), s = 1.2 + r() ** 3 * (i === 3 ? 9 : 5);
        inner += `<ellipse cx="${x | 0}" cy="${y | 0}" rx="${(s * 1.5).toFixed(1)}" ry="${s.toFixed(1)}" transform="rotate(${(r() * 24 - 12) | 0} ${x | 0} ${y | 0})" fill="${['#fff3dc', '#f1d9ac', '', '#c98a5e', '#8c5a44'][i]}" fill-opacity="${[0, .24, 0, .26, .4][i]}"/>`;
      }
      if (i === 3) { // 埋もれたアンモナイト
        let d = ''; for (let a = 0; a < 19; a += .25) { const q = 1.2 * Math.exp(a * .148); d += (d ? 'L' : 'M') + (1090 + Math.cos(a) * q).toFixed(1) + ' ' + (822 + Math.sin(a) * q).toFixed(1); }
        inner += `<path d="${d}" fill="none" stroke="#d9a47a" stroke-opacity=".42" stroke-width="1.7"/>`;
        for (let a = 6.5; a < 18.8; a += .36) { const q = 1.2 * Math.exp(a * .148), p = q * .42; inner += `<path d="M${(1090 + Math.cos(a) * p).toFixed(1)} ${(822 + Math.sin(a) * p).toFixed(1)}L${(1090 + Math.cos(a) * q).toFixed(1)} ${(822 + Math.sin(a) * q).toFixed(1)}" stroke="#d9a47a" stroke-opacity=".2"/>`; }
      }
      g += `<g clip-path="url(#sc${i})">${inner}</g><path d="${line(l.f)}" fill="none" stroke="#fff" stroke-opacity="${.22 - i * .035}" stroke-width="1.5"/>`;
      return `<g class="ly" style="--d:${i}">${g}</g>`;
    }).join('');
    // 地表の草: ごく小さく
    let grass = '';
    for (let k = 0; k < 60; k++) { const x = 820 + (r() + r() - 1) * 260, y = L[0].f(x) + 1, h = 4 + r() * 8; grass += `M${x.toFixed(1)} ${y.toFixed(1)}q${(r() * 3 - 1).toFixed(1)} ${(-h * .6).toFixed(1)} ${(r() * 6 - 1.5).toFixed(1)} ${(-h).toFixed(1)}`; }
    return svg(`<defs>${defs}</defs>${layers.replace('style="--d:0">', `style="--d:0"><path d="${grass}" fill="none" stroke="#A88350" stroke-width="1.3" stroke-linecap="round"/>`)}`);
  }

  /* ---- 夕暮れ ---- */
  function dusk() {
    const r = rng(21);
    const L = [
      { c: ['#B78B8D', '#9A7280'], f: ridge([[0, 308], [130, 306], [260, 297], [350, 276], [440, 263], [530, 266], [620, 269], [720, 274]]) },
      { c: ['#75607A', '#5D4C64'], f: ridge([[0, 316], [80, 299], [165, 290], [250, 306], [340, 334], [450, 343], [560, 334], [640, 314], [720, 296]]) },
      { c: ['#4A4259', '#383148'], f: ridge([[0, 338], [90, 350], [200, 371], [310, 375], [430, 379], [530, 362], [640, 344], [720, 345]]) },
      { c: ['#292536', '#1C1926'], f: ridge([[0, 414], [130, 398], [260, 387], [350, 394], [450, 416], [540, 420], [640, 410], [720, 403]]) },
    ];
    let stars = '';
    for (let k = 0; k < 46; k++) { const y = r() ** 1.6 * 270; stars += `<circle cx="${(r() * W) | 0}" cy="${y | 0}" r="${(.5 + r() * .8).toFixed(2)}" fill="#fff" fill-opacity="${((1 - y / 300) * .55).toFixed(2)}"/>`; }
    // 薄くたなびく雲
    let clouds = '';
    [[1050, 398, 330, 9], [1210, 424, 250, 6], [820, 446, 380, 7], [250, 470, 330, 8], [420, 432, 240, 5], [1300, 366, 200, 5]].forEach(([x, y, w, h], i) => {
      clouds += `<path class="cl" style="--c:${i}" d="M${x - w} ${y}C${x - w * .5} ${y - h} ${x - w * .2} ${y - h * 1.7} ${x} ${y - h * 1.5}S${x + w * .6} ${y - h * .4} ${x + w} ${y}C${x + w * .5} ${y + h * .5} ${x - w * .5} ${y + h * .6} ${x - w} ${y}Z" fill="${i % 2 ? '#F3C7A0' : '#E9B596'}" fill-opacity="${.2 + (i % 3) * .06}"/>`;
    });
    // 手前の尾根の針葉樹
    let trees = '';
    for (let k = 0; k < 74; k++) {
      const c = [330, 560, 1240][k % 3], x = c + (r() + r() + r() - 1.5) * 210, y = L[3].f(x) + 3, h = 10 + r() * 21, w = h * .19;
      trees += `M${x.toFixed(1)} ${(y - h).toFixed(1)}l${w.toFixed(1)} ${(h * .45).toFixed(1)}h${(-w * .45).toFixed(1)}l${(w * .75).toFixed(1)} ${(h * .55).toFixed(1)}h${(-w * 2.6).toFixed(1)}l${(w * .75).toFixed(1)} ${(-h * .55).toFixed(1)}h${(-w * .45).toFixed(1)}Z`;
    }
    const defs = grad('sky', [[0, '#22324A'], [.16, '#3A4865'], [.34, '#596485'], [.45, '#7C748C'], [.55, '#AE8785'], [.62, '#D29B80'], [.69, '#E8B189']]) +
      L.map((l, i) => grad('da' + i, [[0, l.c[0]], [.45, l.c[1]]])).join('') +
      L.slice(0, 3).map((l, i) => grad('mi' + i, [[0, '#F0C3A2', 0], [1, ['#EBC0AA', '#C39CA2', '#8A7688'][i], [.38, .26, .2][i]]])).join('') +
      `<radialGradient id="halo"><stop offset="0" stop-color="#FFE3B8" stop-opacity=".62"/><stop offset=".35" stop-color="#F7C598" stop-opacity=".28"/><stop offset="1" stop-color="#F2B58C" stop-opacity="0"/></radialGradient>` +
      `<linearGradient id="rim" gradientUnits="userSpaceOnUse" x1="860" x2="1440" y1="0" y2="0"><stop offset="0" stop-color="#FFE3BE" stop-opacity="0"/><stop offset=".53" stop-color="#FFE9C8" stop-opacity=".95"/><stop offset="1" stop-color="#FFE3BE" stop-opacity="0"/></linearGradient>` +
      `<clipPath id="ds"><rect x="-60" width="1560" height="900"/></clipPath>`;
    return svg(`<defs>${defs}</defs><rect x="-60" y="0" width="1560" height="900" fill="url(#sky)"/>${stars}<g clip-path="url(#ds)"><circle cx="1170" cy="560" r="430" fill="url(#halo)"/></g>${clouds}<circle class="sun" cx="1170" cy="594" r="90" fill="#FDE9C6"/>` +
      L.map((l, i) => `<g class="ly" style="--d:${i}">${i === 3 ? `<path d="${trees}" fill="#262233"/>` : ''}<path d="${area(l.f)}" fill="url(#da${i})"/>${i === 0 ? `<path d="${line(l.f)}" fill="none" stroke="url(#rim)" stroke-width="2"/>` : ''}${i < 3 ? `<path d="${area(l.f)}" fill="url(#mi${i})"/>` : ''}</g>`).join(''));
  }

  /* ---- 海辺 ---- 朝の海。切り絵のように波を重ねる */
  function sea() {
    const r = rng(33), HOR = 592, tallView = !wide && innerWidth / innerHeight < .8, SX = tallView ? 797 : 1120, BX = tallView ? 628 : 336; // 縦長の画面では、見える幅に日と舟を寄せる
    // 先が立ち、後ろがなだらかな波
    const swell = (y, a, len, ph) => x => { const u = (x / len + ph) % 1, v = (u + 1) % 1, k = v < .62 ? v / .62 : 1 - (v - .62) / .38, s = k * k * (3 - 2 * k); return y - a * s + Math.sin(x / 233 + ph * 9) * a * .35 + Math.sin(x / 97 + ph * 5) * a * .12; };
    const L = [
      { c: ['#74A6A6', '#5F969A'], f: swell(646, 9, 236, .1) }, { c: ['#528D95', '#417C87'], f: swell(694, 14, 318, .52) }, { c: ['#386F7B', '#2C5F6C'], f: swell(752, 20, 412, .2) }, { c: ['#24525F', '#1B4451'], f: swell(816, 26, 540, .7) }, { c: ['#153642', '#102B35'], f: swell(868, 20, 690, .35) },
    ];
    const isle = (x, w, h, c, bumps) => { let d = `M${x} ${HOR + 1}`; for (let i = 0; i <= 40; i++) { const t = i / 40; d += `L${(x + t * w).toFixed(1)} ${(HOR - h * Math.sin(t * Math.PI) ** .8 * (.7 + .3 * Math.sin(t * bumps + 1))).toFixed(1)}`; } return `<path d="${d}V${HOR + 1}Z" fill="${c}"/>`; };
    let glint = ''; for (let k = 0; k < 26; k++) { const y = HOR + 5 + k * 2.1 + r() * 2, w = (8 + r() * 30) * (1 + k / 18), x = SX + (r() - .5) * (26 + k * 3.4); glint += `M${(x - w).toFixed(1)} ${y.toFixed(1)}h${(w * 2).toFixed(1)}`; }
    let far = ''; for (let k = 0; k < 40; k++) { const y = HOR + 4 + r() ** 1.4 * 46, w = 12 + r() * 60; far += `M${(r() * W - w).toFixed(1)} ${y.toFixed(1)}h${w.toFixed(1)}`; }
    const gull = (x, y, s) => `M${x - 13 * s} ${y - 3 * s}q${7 * s} ${-6 * s} ${13 * s} ${3 * s}q${6 * s} ${-9 * s} ${13 * s} ${-5 * s}`;
    let cl = ''; [[250, 420, 300, 9], [1180, 372, 330, 8], [760, 470, 380, 7], [1330, 456, 230, 6]].forEach(([x, y, w, h], i) => { cl += `<path class="cl" style="--c:${i}" d="M${x - w} ${y}C${x - w * .5} ${y - h} ${x - w * .2} ${y - h * 1.7} ${x} ${y - h * 1.5}S${x + w * .6} ${y - h * .4} ${x + w} ${y}C${x + w * .5} ${y + h * .5} ${x - w * .5} ${y + h * .6} ${x - w} ${y}Z" fill="#fff" fill-opacity="${.38 + i % 2 * .1}"/>`; });
    const defs = grad('ssky', [[0, '#CFE0E0'], [.3, '#DFE9E4'], [.5, '#F3EBD8'], [.66, '#F8DFC2']]) + grad('ssea', [[0, '#B9D0CA'], [1, '#86B2B1']]) + L.map((l, i) => grad('se' + i, [[0, l.c[0]], [.55, l.c[1]]])).join('') + L.map((l, i) => `<clipPath id="so${i}"><path d="${area(l.f)}"/></clipPath>`).join('') + '<radialGradient id="shalo"><stop offset="0" stop-color="#FBD0A6" stop-opacity=".85"/><stop offset=".4" stop-color="#FBDDBB" stop-opacity=".35"/><stop offset="1" stop-color="#FBDDBB" stop-opacity="0"/></radialGradient>';
    const waves = L.map((l, i) => {
      let inner = ''; for (let k = 1; k <= [2, 3, 4, 4, 2][i]; k++) { const off = k * (8 + i * 3.4); inner += `<path d="${line(x => l.f(x) + off + Math.sin(x / 61 + k * 2 + i) * 1.6, 16)}" fill="none" stroke="#E9F3EC" stroke-opacity="${(.24 - k * .035 - i * .012).toFixed(3)}" stroke-width="${k === 1 ? 1.8 : 1.1}" stroke-dasharray="${(90 + r() * 200) | 0} ${(30 + r() * 80) | 0} ${(30 + r() * 60) | 0} ${(40 + r() * 90) | 0}" stroke-linecap="round"/>`; }
      if (i > 0 && i < 4) for (let k = 0; k < 46; k++) { const x = r() * (W + 80) - 40, y = l.f(x) + 3 + r() ** 2 * (16 + i * 6); inner += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(.7 + r() * 1.7).toFixed(1)}" fill="#F4F6EC" fill-opacity="${(.2 + r() * .35).toFixed(2)}"/>`; }
      return `<g class="ly" style="--d:${i}"><path d="${area(l.f)}" fill="#0E2C36" fill-opacity=".13" transform="translate(0 -5)"/><path d="${area(l.f)}" fill="url(#se${i})"/><g clip-path="url(#so${i})">${inner}</g><path d="${line(l.f)}" fill="none" stroke="#F7F7EC" stroke-opacity="${[.6, .62, .55, .4, .26][i]}" stroke-width="${[1.6, 2.2, 2.6, 2.4, 1.6][i]}"/>${i === 0 ? '<g class="boat" transform="translate(' + BX + ' 640)"><path d="M-1 -56C-14 -38 -20 -22 -22 -9H-1Z" fill="#FFFBF0"/><path d="M2 -50C14 -34 19 -20 20 -9H2Z" fill="#E9A27C"/><path d="M-27 -5H27C23 4 17 7 10 7H-13C-20 7 -25 3 -27 -5Z" fill="#5A3A2E"/><path d="M.500 -59V-5" stroke="#5A3A2E" stroke-width="1.800"/></g>' : ''}</g>`;
    }).join('');
    return svg(`<defs>${defs}</defs><rect x="-60" width="1560" height="900" fill="url(#ssky)"/><circle cx="${SX}" cy="530" r="330" fill="url(#shalo)"/>${cl}<circle class="sun" cx="${SX}" cy="${tallView ? 588 : 532}" r="${tallView ? 36 : 46}" fill="#E48C64"/><path d="${gull(905, 330, 1)}${gull(960, 352, .7)}${gull(868, 362, .6)}${gull(420, 300, .8)}" fill="none" stroke="#3E5D63" stroke-opacity=".62" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>${tallView ? isle(400, 240, 44, '#B4CBC6', 7) + isle(520, 170, 26, '#9DBBB8', 9) + isle(880, 260, 40, '#A9C3BF', 6) : isle(-80, 420, 66, '#B4CBC6', 7) + isle(150, 330, 40, '#9DBBB8', 9) + isle(1240, 330, 54, '#A9C3BF', 6)}<rect x="-60" y="${HOR}" width="1560" height="320" fill="url(#ssea)"/><path d="${far}" stroke="#fff" stroke-opacity=".34" stroke-width="1.3" stroke-linecap="round"/><path d="${glint}" stroke="#F9C9A0" stroke-opacity=".8" stroke-width="1.7" stroke-linecap="round"/>${waves}`);
  }

  /* ---- 雪の夜 ---- 谷あいの小さな村。明かりだけを暖かくする */
  function snow() {
    const r = rng(58), tall = !wide && innerWidth / innerHeight < .8, MX = tall ? 872 : 1146, MY = tall ? 92 : 168, VX = tall ? -322 : 0, VY = tall ? 54 : 0; // 縦長の画面では、村を見える幅に寄せる
    const jag = (y, a, s) => x => y - a * (.5 + .5 * Math.sin(x / (118 + s * 9) + s)) * (.6 + .4 * Math.sin(x / 47 + s * 3)) - Math.abs(((x / 64 + s) % 2 + 2) % 2 - 1) * a * .34;
    const M = [{ c: ['#5A6C95', '#70829F'], f: jag(520, 104, 1.4) }, { c: ['#6E81A6', '#8C9DB9'], f: jag(578, 70, 4.1) }];
    const L = [{ c: tall ? ['#6D80A4', '#62769C'] : ['#A3B3CB', '#8799B8'], f: ridge([[0, 318], [140, 308], [300, 322], [460, 312], [600, 300], [720, 308]]) }, { c: ['#C6D3E1', '#A4B5CD'], f: ridge([[0, 352], [120, 362], [280, 346], [430, 350], [580, 366], [720, 352]].map(([x, y]) => [x, y + VY * .55])) }, { c: ['#E3EAF0', '#BECCDD'], f: ridge([[0, 392], [150, 380], [320, 396], [480, 404], [620, 390], [720, 384]].map(([x, y]) => [x, y + VY * .3])) }, { c: ['#F4F7F9', '#D3DEE9'], f: ridge([[0, 430], [180, 424], [340, 434], [520, 422], [720, 430]]) }];
    let stars = ''; for (let k = 0; k < 120; k++) { const y = r() ** 1.4 * 430, b = r(); stars += `<circle cx="${(r() * W).toFixed(1)}" cy="${y.toFixed(1)}" r="${(.5 + b * b * 1.3).toFixed(2)}" fill="${b > .86 ? '#F8E6BF' : '#fff'}" fill-opacity="${((1 - y / 470) * (.35 + b * .5)).toFixed(2)}"/>`; }
    // 雪をかぶった木
    const fir = (x, y, h, c) => { const w = h * .3; let a = '', b = ''; for (let i = 0; i < 4; i++) { const t = y - h + h * .2 * i, e = t + h * .31, q = w * (.42 + i * .2); a += `M${x} ${t.toFixed(1)}L${(x + q).toFixed(1)} ${e.toFixed(1)}Q${x} ${(e + h * .035).toFixed(1)} ${(x - q).toFixed(1)} ${e.toFixed(1)}Z`; b += `M${x} ${t.toFixed(1)}L${(x + q * .74).toFixed(1)} ${(t + h * .23).toFixed(1)}q${(-q * .3).toFixed(1)} ${(h * .045).toFixed(1)} ${(-q * .56).toFixed(1)} ${(-h * .012).toFixed(1)}t${(-q * .58).toFixed(1)} ${(h * .02).toFixed(1)}L${(x - q * .6).toFixed(1)} ${(t + h * .2).toFixed(1)}Z`; } return `<path d="M${x - h * .022} ${y - h * .1}h${h * .044}v${h * .12}h${-h * .044}Z" fill="#2E2A36"/><path d="${a}" fill="${c}"/><path d="${b}" fill="#EEF3F7" fill-opacity=".93"/>`; };
    let far = ''; for (let k = 0; k < 96; k++) { const x = r() * (W + 60) - 30, y = L[0].f(x) + 3, h = 11 + r() * 19; far += `M${x.toFixed(1)} ${(y - h).toFixed(1)}l${(h * .24).toFixed(1)} ${h.toFixed(1)}h${(-h * .48).toFixed(1)}Z`; }
    const win = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.5" fill="#F7CF8A"/><path d="M${x + w / 2} ${y}v${h}M${x} ${y + h / 2}h${w}" stroke="#6B4632" stroke-width="1.6"/>`;
    // 家。壁、切妻の側、雪の屋根、つらら、煙突
    const house = (x, y, s, flip) => `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})"><ellipse cx="6" cy="5" rx="92" ry="17" fill="#F4BE78" opacity=".3"/><path d="M26 -84h13v34H26z" fill="#4A3A44"/><path d="M23 -89h19v7H23z" fill="#F4F7F9"/><path d="M-50 -42H54V2H-50z" fill="#54414A"/><path d="M-50 -42L-24 -72L2 -42V2H-50z" fill="#6B5152"/><path d="M-50 -28H54M-50 -14H54" stroke="#2B2230" stroke-opacity=".24"/><path d="M-24 -76L44 -76Q50 -75 66 -40Q60 -33 52 -37T34 -36T14 -37L2 -37Z" fill="#F4F7F9"/><path d="M-24 -76L6 -38L1 -34Q-8 -44 -24 -65Q-40 -44 -50 -33Q-58 -32 -57 -38Z" fill="#DCE6EF"/><path d="M14 -37v7M27 -36v5M40 -36v8M52 -37v5" stroke="#F4F7F9" stroke-width="2" stroke-linecap="round"/>${win(-33, -36, 18, 17)}${win(14, -27, 15, 15)}${win(35, -27, 15, 15)}<path d="M-9 -24h12V2h-12z" fill="#3A2A30"/><path d="M-60 2Q0 -7 64 2T-60 2Z" fill="#F4F7F9"/></g>`;
    const smoke = (x, y, s) => `<path d="M${x} ${y}c${-9 * s} ${-16 * s} ${13 * s} ${-25 * s} ${5 * s} ${-44 * s}s${14 * s} ${-27 * s} ${7 * s} ${-51 * s}c${16 * s} ${20 * s} ${2 * s} ${33 * s} ${7 * s} ${51 * s}s${-14 * s} ${27 * s} ${-12 * s} ${44 * s}Z" fill="#E6ECF4" fill-opacity=".34"/>`;
    const H1 = [1000 + VX, L[1].f(1000 + VX) + 10, .78], H2 = [1158 + VX, L[1].f(1158 + VX) + 24, 1.06], H3 = [872 + VX, L[1].f(872 + VX) + 34, .92];
    // 村から手前へ続く足あと
    let steps = ''; for (let k = 0; k < 30; k++) { const t = k / 29, x = H3[0] + 4 - t * 150 + Math.sin(t * 5) * 44, y = H3[1] + 16 + t * 130, s = 1.4 + t * 3; steps += `<ellipse cx="${(x + (k % 2 ? 1 : -1) * s * 1.7).toFixed(1)}" cy="${y.toFixed(1)}" rx="${s.toFixed(1)}" ry="${(s * .62).toFixed(1)}"/>`; }
    const shade = f => `<path d="${[14, 31, 52].map((o, k) => line(x => f(x) + o + Math.sin(x / (130 + k * 40) + k) * 7, 24)).join('')}" fill="none" stroke="#7F93B4" stroke-opacity=".17" stroke-width="2" stroke-dasharray="260 130 90 200" stroke-linecap="round"/>`;
    const firs = l => l.map(([x, h, d, c]) => fir(x, d(x) + 6, h, c)).join(''), A = L[1].f, B = L[2].f, C = L[3].f;
    const defs = grad('nsky', [[0, '#1A2540'], [.25, '#253456'], [.48, '#3E5079'], [.66, '#6E80A3']]) + M.map((l, i) => grad('nm' + i, [[.2, l.c[0]], [.75, l.c[1]]])).join('') + L.map((l, i) => grad('nl' + i, [[0, l.c[0]], [.5, l.c[1]]])).join('') + '<radialGradient id="nhalo"><stop offset="0" stop-color="#F6E9C6" stop-opacity=".42"/><stop offset=".3" stop-color="#C9D3E2" stop-opacity=".15"/><stop offset="1" stop-color="#C9D3E2" stop-opacity="0"/></radialGradient>';
    const land = i => `<path d="${area(L[i].f)}" fill="url(#nl${i})"/>${shade(L[i].f)}<path d="${line(L[i].f)}" fill="none" stroke="#fff" stroke-opacity="${.3 + i * .14}" stroke-width="2"/>`;
    const peaks = M.map((l, i) => `<path d="${area(l.f)}" fill="url(#nm${i})"/><path d="${line(l.f)}" fill="none" stroke="#E8EEF5" stroke-opacity="${.5 - i * .14}" stroke-width="2"/>`).join('');
    const layers = [`${peaks}<path d="${far}" fill="#4C5E80"/>${land(0)}`, `${firs(tall ? [[524, 62, A, '#3A4E63'], [606, 54, A, '#31445A'], [926, 74, A, '#31445A']] : [[120, 104, A, '#3A4E63'], [176, 138, A, '#31445A'], [232, 92, A, '#3A4E63'], [742, 96, A, '#3A4E63'], [1278, 142, A, '#31445A'], [1336, 104, A, '#3A4E63']])}${land(1)}${smoke(H1[0] + 25, H1[1] - 68, .8)}${house(...H1)}${smoke(H2[0] - 34, H2[1] - 92, 1.1)}${house(...H2, 1)}${smoke(H3[0] + 30, H3[1] - 80, .95)}${house(...H3)}`, `${land(2)}<g fill="#7F93B4" fill-opacity=".5">${steps}</g>${firs(tall ? [[506, 104, B, '#2C3F52']] : [[330, 168, B, '#2C3F52'], [402, 122, B, '#33475B'], [1392, 176, B, '#2C3F52']])}`, `${firs(tall ? [[934, 132, C, '#263747']] : [[60, 214, C, '#263747'], [1300, 168, C, '#263747']])}${land(3)}`];
    return svg(`<defs>${defs}</defs><rect x="-60" width="1560" height="900" fill="url(#nsky)"/>${stars}<circle cx="${MX}" cy="${MY}" r="230" fill="url(#nhalo)"/><circle class="sun" cx="${MX}" cy="${MY}" r="${tall ? 26 : 40}" fill="#F5E9CC"/>${layers.map((l, i) => `<g class="ly" style="--d:${i}">${l}</g>`).join('')}`);
  }

  /* ---- 森 ---- 朝もやの杉木立 */
  function mori() {
    const r = rng(91), tall = !wide && innerWidth / innerHeight < .8, SX = tall ? 842 : 1118, DX = tall ? 790 : 1010, AT = tall ? 3 : 4;
    // 枝の段が少しずつ垂れる杉
    const cedar = (x, y, h) => { const n = 5 + (h > 90) * 2 + (h > 190) * 3, w = h * (.15 + r() * .035); let a = '', b = ''; for (let i = 1; i <= n; i++) { const t = i / n, q = w * (t ** .8) * (.84 + r() * .3), q2 = w * (t ** .8) * (.84 + r() * .3), yy = y - h + h * .94 * t, up = h * .94 / n; a += `L${(x + q).toFixed(1)} ${(yy + up * .16).toFixed(1)}Q${(x + q * .55).toFixed(1)} ${(yy - up * .04).toFixed(1)} ${(x + q * .34).toFixed(1)} ${(yy - up * .1).toFixed(1)}`; b = `L${(x - q2 * .34).toFixed(1)} ${(yy - up * .1).toFixed(1)}Q${(x - q2 * .55).toFixed(1)} ${(yy - up * .04).toFixed(1)} ${(x - q2).toFixed(1)} ${(yy + up * .16).toFixed(1)}` + b; } const s = (h * .018).toFixed(1); return `M${x.toFixed(1)} ${(y - h).toFixed(1)}${a}L${x + +s} ${y + 6}h${-2 * s}${b}Z`; };
    const L = [
      { c: '#CEDAC7', f: ridge([[0, 290], [140, 276], [300, 292], [450, 300], [600, 284], [720, 272]]), n: 64, h: [34, 50] }, { c: '#B0C4AC', f: ridge([[0, 314], [160, 318], [300, 326], [470, 322], [610, 312], [720, 304]]), n: 56, h: [48, 60] },
      { c: '#84A387', f: ridge([[0, 346], [150, 352], [320, 366], [470, 360], [600, 348], [720, 340]].map(([x, y]) => [x, y - (tall ? 16 : 0)])), n: 42, h: [66, 76] }, { c: '#557D63', f: ridge([[0, 380], [140, 388], [300, 404], [460, 402], [600, 388], [720, 376]].map(([x, y]) => [x, y - (tall ? 50 : 0)])), n: 26, h: [96, 100] },
      { c: '#2F5443', f: ridge([[0, 410], [160, 416], [320, 428], [500, 428], [620, 418], [720, 408]]), n: 12, h: [150, 130] }, { c: '#1A342A', f: ridge([[0, 436], [200, 432], [400, 440], [560, 438], [720, 432]]), n: 0, h: [0, 0] },
    ];
    // まんなかに開けた場所を残す。奥ほど木が多い
    const mid = tall ? 720 : 900, open = [0, 0, 120, tall ? 130 : 250, tall ? 205 : 400];
    const layers = L.map((l, i) => {
      let d = ''; for (let k = 0; k < l.n; k++) { let x = -50 + (k + r() * .9) * 1540 / l.n; const off = Math.abs(x - mid); if (off < open[i]) continue; const edge = Math.min(1, (off - open[i]) / 200 + .62); d += cedar(x, l.f(x) + 5, (l.h[0] + r() * l.h[1]) * edge); }
      if (tall && i === 4) for (const [x, h] of [[500, 210], [940, 236]]) d += cedar(x, l.f(x) + 5, h);
      let grass = ''; if (i > 2) for (let k = 0; k < 210; k++) { const x = -40 + r() * 1520, y = l.f(x) + 2, h = 5 + r() * (i * 3.2); grass += `M${x.toFixed(1)} ${y.toFixed(1)}q${(r() * 3 - 1.5).toFixed(1)} ${(-h * .6).toFixed(1)} ${(r() * 8 - 4).toFixed(1)} ${(-h).toFixed(1)}`; }
      const mist = i < 4 ? `<path d="${area(x => l.f(x) - 6)}" fill="url(#fm${i})"/>` : '';
      // 鹿の親子。縦長の画面では、検索欄に隠れないよう1つ奥の丘に立つ
      const deer = i === AT ? `<g fill="#1F3A2E"><g transform="translate(${DX} ${(l.f(DX) + 2).toFixed(1)}) scale(${tall ? .74 : 1})"><path d="M-27 -43C-20 -49 -4 -47 7 -48C13 -52 17 -62 20 -72C18 -74 14 -76 13 -79C17 -80 21 -79 23 -77C26 -81 30 -82 33 -79L41 -72C43 -70 41 -67 38 -68L31 -69C29 -60 27 -48 22 -40C20 -36 19 -33 18 -29L19 0H15L12 -26C4 -25 -8 -25 -16 -28L-19 -16L-17 0H-21L-24 -16L-25 -29C-30 -33 -31 -39 -27 -43Z"/><path d="M9 -28L8 0H4.500L4 -28ZM-13 -28L-10 -15L-12 0H-15.500L-15 -15L-20 -28Z" opacity=".8"/><path d="M-27 -43C-32 -43 -34 -39 -33 -35C-30 -36 -28 -38 -26 -40Z"/><path d="M25 -79C22 -87 23 -95 28 -102M24 -88C20 -90 18 -95 18 -100M25 -94C29 -95 32 -98 33 -102M28 -79C31 -85 36 -88 42 -90M33 -85C34 -91 37 -95 41 -98" fill="none" stroke="#1F3A2E" stroke-width="2" stroke-linecap="round"/></g><g transform="translate(${DX - (tall ? 56 : 74)} ${(l.f(DX - 74) + 2).toFixed(1)}) scale(${tall ? .45 : .6})"><path d="M-25 -42C-18 -48 -4 -46 6 -47C11 -50 14 -58 17 -67C14 -69 11 -72 11 -75C15 -75 19 -74 21 -72C24 -76 28 -76 31 -73L38 -67C39 -65 38 -62 35 -63L28 -64C27 -56 25 -46 21 -39L18 -29L19 0H15L12 -26C4 -25 -8 -25 -16 -28L-18 -16L-16 0H-20L-23 -16L-24 -29C-29 -33 -29 -38 -25 -42Z"/><path d="M9 -28L8 0H4.500L4 -28ZM-12 -28L-10 -15L-12 0H-15.500L-15 -15L-19 -28Z" opacity=".8"/></g></g>` : '';
      return `<g class="ly" style="--d:${Math.min(4, i)}"><path d="${d}${area(l.f)}" fill="${l.c}"/>${grass ? `<path d="${grass}" fill="none" stroke="${l.c}" stroke-width="1.800" stroke-linecap="round"/>` : ''}${mist}${deer}</g>`;
    }).join('');
    // 木のあいだから差す光
    let rays = ''; for (const [a, w, o] of [[-46, 5, .3], [-31, 9, .42], [-14, 6, .34], [4, 10, .4], [21, 6, .3]]) { const p = (q, l) => { const t = (q + 90 + 20) * Math.PI / 180; return `${(SX + Math.cos(t) * l).toFixed(0)} ${(420 + Math.sin(t) * l).toFixed(0)}`; }; rays += `<path d="M${p(a - w / 2, 62)}L${p(a + w / 2, 62)}L${p(a + w / 1.3, 720)}L${p(a - w / 1.3, 720)}Z" fill="url(#fray)" opacity="${o}"/>`; }
    const bird = (x, y, s) => `M${x - 11 * s} ${y - 2 * s}q${6 * s} ${-6 * s} ${11 * s} ${3 * s}q${5 * s} ${-9 * s} ${11 * s} ${-5 * s}`;
    const defs = grad('fsky', [[0, '#DDE6D8'], [.28, '#E8EDDC'], [.52, '#F3EBCF'], [.7, '#EFE6C6']]) + L.slice(0, 4).map((l, i) => grad('fm' + i, [[0, '#F3F2E0', 0], [.3, ['#F0F0DD', '#E3E9D3', '#C6D5BD', '#8FAE93'][i], [.75, .62, .5, .42][i]], [1, '#DCE5CF', .2]])).join('') + `<radialGradient id="fhalo"><stop offset="0" stop-color="#F9DFA4" stop-opacity=".9"/><stop offset=".4" stop-color="#F9E6BC" stop-opacity=".4"/><stop offset="1" stop-color="#F9E6BC" stop-opacity="0"/></radialGradient><radialGradient id="fray" gradientUnits="userSpaceOnUse" cx="${SX}" cy="420" r="640"><stop offset=".1" stop-color="#FFF3CF" stop-opacity=".9"/><stop offset=".62" stop-color="#FFF3CF" stop-opacity=".34"/><stop offset="1" stop-color="#FFF3CF" stop-opacity="0"/></radialGradient>`;
    const cut = layers.indexOf('<g class="ly" style="--d:4">');
    return svg(`<defs>${defs}</defs><rect x="-60" width="1560" height="900" fill="url(#fsky)"/><circle cx="${SX}" cy="${tall ? 560 : 420}" r="330" fill="url(#fhalo)"/><circle class="sun" cx="${SX}" cy="${tall ? 560 : 420}" r="${tall ? 34 : 46}" fill="#F0C37C"/><path d="${bird(390, 330, 1)}${bird(440, 352, .7)}${bird(tall ? 620 : 356, 366, .6)}" fill="none" stroke="#5B7560" stroke-opacity=".7" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round"/>${layers.slice(0, cut)}${tall ? '' : rays}${layers.slice(cut)}`);
  }

  /* ---- 等高線 ---- */
  const topo = { cell: 8 };
  function height(x, y) { // 0..144, 0..9 の仮想地形（標高 m）
    const g = (cx, cy, sx, sy, a, rot = 0) => { const dx = x - cx, dy = y - cy, c = Math.cos(rot), s = Math.sin(rot), u = (dx * c + dy * s) / sx, v = (dy * c - dx * s) / sy; return a * Math.exp(-(u * u + v * v) / 2); };
    const w = Math.sin(x / 97 + y / 210) * 7 + Math.sin(y / 71 - x / 160) * 6 + Math.sin((x + y) / 53) * 2.5 + Math.sin(x / 39 - y / 47) * 1.6;
    return 60 + g(1222, 146, 250, 180, 330, .35) + g(1010, 330, 210, 260, 80, -.5) + g(140, 800, 230, 190, 300, -.3) + g(640, 1010, 330, 170, 70) + g(1420, 640, 200, 160, -60) + g(500, 120, 260, 220, -35) + w * 1.5;
  }
  function contour(level) {
    const { v, cols, rows, cell } = topo, seg = [];
    const t = (a, b) => (level - a) / (b - a);
    for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
      const k = j * cols + i, a = v[k], b = v[k + 1], c = v[k + cols + 1], d = v[k + cols];
      const m = (a > level) | (b > level) << 1 | (c > level) << 2 | (d > level) << 3;
      if (!m || m === 15) continue;
      const x = i * cell, y = j * cell;
      const T = [x + t(a, b) * cell, y], R = [x + cell, y + t(b, c) * cell], B = [x + t(d, c) * cell, y + cell], Q = [x, y + t(a, d) * cell];
      const add = (p, q) => seg.push(p[0], p[1], q[0], q[1]);
      switch (m) { case 1: case 14: add(Q, T); break; case 2: case 13: add(T, R); break; case 3: case 12: add(Q, R); break; case 4: case 11: add(R, B); break; case 6: case 9: add(T, B); break; case 7: case 8: add(Q, B); break; case 5: add(Q, T); add(R, B); break; case 10: add(T, R); add(Q, B); }
    }
    return seg;
  }
  const strokeSeg = (g, s) => { g.beginPath(); for (let i = 0; i < s.length; i += 4) { g.moveTo(s[i], s[i + 1]); g.lineTo(s[i + 2], s[i + 3]); } g.stroke(); };
  function contours(el) {
    el.innerHTML = '<canvas class="base"></canvas><canvas class="live"></canvas>';
    const base = el.children[0], live = el.children[1], w = el.clientWidth || 1, h = el.clientHeight || 1, dpr = Math.min(2, devicePixelRatio || 1);
    const s = Math.max(w / W, h / H); // 参考画面と同じ切り取り方
    const ox = (w - W * s) / 2, oy = (h - H * s) / 2;
    const { cell } = topo; topo.cols = Math.ceil(w / cell) + 2; topo.rows = Math.ceil(h / cell) + 2;
    topo.v = new Float32Array(topo.cols * topo.rows);
    for (let j = 0; j < topo.rows; j++) for (let i = 0; i < topo.cols; i++) topo.v[j * topo.cols + i] = height((i * cell - ox) / s, (j * cell - oy) / s);
    for (const c of [base, live]) { c.width = w * dpr; c.height = h * dpr; c.getContext('2d').scale(dpr, dpr); }
    const g = base.getContext('2d');
    // 高さで地の色をわずかに変える（段彩）＋北西からの陰影
    const im = new OffscreenCanvas(topo.cols, topo.rows), ig = im.getContext('2d'), px = ig.createImageData(topo.cols, topo.rows);
    for (let j = 0; j < topo.rows; j++) for (let i = 0; i < topo.cols; i++) {
      const k = j * topo.cols + i, v = topo.v[k], sh = (topo.v[k + topo.cols + 1] ?? v) - v, q = Math.max(0, Math.min(1, (v - 20) / 380)), e = Math.max(-5, Math.min(5, -sh * .5));
      px.data.set([22 + q * 12 + e, 30 + q * 17 + e, 26 + q * 14 + e, 255], k * 4);
    }
    ig.putImageData(px, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, topo.cols * cell, topo.rows * cell);
    g.lineCap = 'round';
    for (let l = 20; l < 440; l += 14) {
      const idx = (l - 20) % 70 === 0, sg = contour(l);
      g.strokeStyle = idx ? 'rgba(150,184,166,.62)' : 'rgba(126,160,143,.2)'; g.lineWidth = idx ? 1.15 : 1; strokeSeg(g, sg);
      if (idx && sg.length > 200) { // 計曲線の標高
        const k = (Math.floor(sg.length * .37 / 4)) * 4, x = sg[k], y = sg[k + 1]; let a = Math.atan2(sg[k + 3] - y, sg[k + 2] - x); if (a > 1.57) a -= Math.PI; if (a < -1.57) a += Math.PI;
        g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#1a2420'; g.fillRect(-14, -7, 28, 14); g.fillStyle = 'rgba(168,196,180,.8)'; g.font = '500 10px "Noto Sans JP",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(l, 0, .5); g.restore();
      }
    }
    // 三角点
    for (const [a, b] of [[1222, 146], [140, 800]]) {
      const x = a * s + ox, y = b * s + oy; g.strokeStyle = g.fillStyle = '#DCC9A0'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x + 5.5, y + 4); g.lineTo(x - 5.5, y + 4); g.closePath(); g.stroke(); g.beginPath(); g.arc(x, y + .6, 1, 0, 7); g.fill();
      g.font = '500 11px "Noto Sans JP",sans-serif'; g.textAlign = 'left'; g.fillText(height(a, b).toFixed(1), x + 11, y + 4);
    }
  }
  function trace(x, y) { // カーソルのいる高さをなぞる
    const c = document.querySelector('#scene .live'); if (!c || !topo.v) return;
    const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height);
    const i = Math.min(topo.cols - 2, x / topo.cell | 0), j = Math.min(topo.rows - 2, y / topo.cell | 0);
    g.strokeStyle = 'rgba(220,201,160,.75)'; g.lineWidth = 1.3; g.lineCap = 'round'; strokeSeg(g, contour(topo.v[j * topo.cols + i]));
  }

  function grain() { // 紙のざらつき
    const c = document.createElement('canvas'); c.width = c.height = 180; const g = c.getContext('2d'), d = g.createImageData(180, 180), r = rng(3);
    for (let i = 0; i < d.data.length; i += 4) { const v = 150 + r() * 105; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 16; }
    g.putImageData(d, 0, 0); return `url(${c.toDataURL()})`;
  }

  let look, raf;
  // パズルに使う、真四角に切り取った絵
  const still = (k, [x, y, s]) => { wide = true; try { return { strata, dusk, sea, snow, mori }[k]().replace(/^<svg [^>]*>/, `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="960" viewBox="${x} ${y} ${s} ${s}">${k === 'strata' ? '<rect x="-60" width="1560" height="900" fill="#F3E3C8"/>' : ''}`); } finally { wide = false; } };
  function draw(next) {
    const el = document.getElementById('scene'); look = next;
    if (look === 'contour') contours(el); else el.innerHTML = look === 'dusk' ? dusk() : look === 'sea' ? sea() : look === 'snow' ? snow() : look === 'mori' ? mori() : strata();
  }
  function init() {
    document.documentElement.style.setProperty('--grain', grain());
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    addEventListener('pointermove', e => {
      if (raf || calm.matches || document.body.dataset.mode !== 'home') return;
      raf = requestAnimationFrame(() => { raf = 0; if (look === 'contour') trace(e.clientX, e.clientY); else document.getElementById('scene').style.setProperty('--px', (e.clientX / innerWidth - .5).toFixed(3)); });
    });
    let t; addEventListener('resize', () => { if (look !== 'contour') return; clearTimeout(t); t = setTimeout(() => draw(look), 120); });
  }
  return { draw, init, still };
})();
