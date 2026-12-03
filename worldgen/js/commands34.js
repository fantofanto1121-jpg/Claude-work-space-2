// コマンドを増やす（ロードマップ 第 34 段階）
// 新しいコマンド：/enchant /spawnpoint /setworldspawn /clone /title /say /me /tell /tellraw /particle /playsound /damage /place /list
// これまでのコマンドの追加：/fill の置き方（replace・hollow・outline・keep・destroy）、/setblock の置き方（replace・keep・destroy）、
//   /locate biome、/tp で生き物の所へ・向きの指定、/kill @e[type=item]、/xp query、/time query daytime|gametime|day
// 入力欄：/ のあとに候補を出し、Tab で補う。↑↓ で前に打ったコマンドを呼び出す
(function (G) {
  'use strict';
  var WG = G.WG = G.WG || {};
  var B = WG.B, ITEMS = WG.ITEMS, run = WG.runCommand;
  if (!run) return;

  function has(t, k) { return Object.prototype.hasOwnProperty.call(t, k); }
  function upper(s) { return String(s || '').replace(/^minecraft:/i, '').toUpperCase(); }
  function blockId(n) {
    if (!n) return null;
    var k = upper(n);
    if (has(B, k)) return B[k];
    for (var key in B) if (has(B, key) && WG.blockName && WG.blockName(B[key]) === n) return B[key];
    return null;
  }
  function mobKey(n) {
    var T = WG.MOB_TYPES, k = upper(n), AL = { CREEPER: 'BOMBER', ENDERMAN: 'SHADOW', IRON_GOLEM: 'GOLEM', BLAZE: 'FIRE_SPIRIT', GHAST: 'WAILER', WARDEN: 'DEEP_WARDEN', PHANTOM: 'NIGHT_RAY', SHULKER: 'SHELL_GUARD' };
    if (has(T, k)) return k;
    if (AL[k] && has(T, AL[k])) return AL[k];
    for (var key in T) if (T[key].name === n) return key;
    return null;
  }
  function coord(s, base) {
    if (s == null) return null;
    if (s[0] === '~') { if (s.length === 1) return base; var v = Number(s.slice(1)); return isFinite(v) ? base + v : null; }
    var n = Number(s); return isFinite(n) ? n : null;
  }
  function xyz(a, i, p) { var x = coord(a[i], p[0]), y = coord(a[i + 1], p[1]), z = coord(a[i + 2], p[2]); return x == null || y == null || z == null ? null : [x, y, z]; }
  function dropSel(a, i) { if (a[i] && /^@[spa](\[.*\])?$/i.test(a[i])) a.splice(i, 1); }
  // 対象：@s・@p（自分）、@e、@e[type=生き物]、@e[type=item]
  function target(s) {
    if (!s || /^@[spa]$/i.test(s)) return { self: true };
    var m = /^@e(?:\[type=!?([^\],]+)\])?$/i.exec(s);
    if (!m) return null;
    if (!m[1]) return { all: true };
    if (/^(minecraft:)?item$/i.test(m[1])) return { items: true };
    var k = mobKey(m[1]); return k ? { type: k } : { bad: m[1] };
  }
  function remeshBox(w, lo, hi) { if (!w.remesh) return; for (var cx = lo[0] >> 4; cx <= hi[0] >> 4; cx++) for (var cz = lo[2] >> 4; cz <= hi[2] >> 4; cz++) w.remesh(cx * 16 + 1, cz * 16 + 1); }
  function box(a, b) { return [[0, 1, 2].map(function (q) { return Math.floor(Math.min(a[q], b[q])); }), [0, 1, 2].map(function (q) { return Math.floor(Math.max(a[q], b[q])); })]; }
  function inWorld(wd, y) { return y >= wd.minY && y <= wd.maxY; }
  var ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'];

  // ---------------- 画面の真ん中の大きな文字（/title） ----------------
  var titleEl = null, titleTimer = null, actionEl = null, actionTimer = null, pendingSub = '';
  function ensureTitle() {
    if (typeof document === 'undefined') return false;
    if (titleEl) return true;
    var st = document.createElement('style');
    st.textContent = '#cmdTitle{position:absolute;left:0;right:0;top:30%;text-align:center;pointer-events:none;z-index:6;opacity:0;transition:opacity .5s ease}' +
      '#cmdTitle.show{opacity:1}#cmdTitle .t{font:700 clamp(30px,6vw,64px)/1.15 system-ui,sans-serif;color:#f4f1ea;letter-spacing:.04em;text-shadow:0 3px 0 rgba(0,0,0,.55),0 0 18px rgba(0,0,0,.35)}' +
      '#cmdTitle .s{margin-top:10px;font:500 clamp(15px,2.4vw,24px)/1.3 system-ui,sans-serif;color:#d9d4c8;text-shadow:0 2px 0 rgba(0,0,0,.55)}' +
      '#cmdAction{position:absolute;left:0;right:0;bottom:118px;text-align:center;pointer-events:none;z-index:6;opacity:0;transition:opacity .4s ease;font:500 15px/1.3 system-ui,sans-serif;color:#f0ece2;text-shadow:0 2px 0 rgba(0,0,0,.6)}#cmdAction.show{opacity:1}' +
      '#chatSug{display:flex;flex-direction:column;gap:1px;max-height:180px;overflow:hidden}#chatSug div{align-self:flex-start;padding:2px 8px;background:rgba(22,23,25,.86);color:#b8b4aa;font:12px ui-monospace,Menlo,monospace;border-radius:3px;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}' +
      '#chatSug div.on{color:#f2efe8;background:rgba(58,60,64,.95)}#chatSug div b{color:#f2efe8;font-weight:600}#chat.closed #chatSug{display:none}';
    document.head.appendChild(st);
    titleEl = document.createElement('div'); titleEl.id = 'cmdTitle'; titleEl.innerHTML = '<div class="t"></div><div class="s"></div>'; var host = document.querySelector('main') || document.body; host.appendChild(titleEl);
    actionEl = document.createElement('div'); actionEl.id = 'cmdAction'; host.appendChild(actionEl);
    return true;
  }
  function showTitle(t, sub) {
    if (!ensureTitle()) return;
    titleEl.querySelector('.t').textContent = t; titleEl.querySelector('.s').textContent = sub || '';
    titleEl.classList.add('show'); clearTimeout(titleTimer);
    titleTimer = setTimeout(function () { titleEl.classList.remove('show'); }, 3500);
  }
  function showAction(t) {
    if (!ensureTitle()) return;
    actionEl.textContent = t; actionEl.classList.add('show'); clearTimeout(actionTimer);
    actionTimer = setTimeout(function () { actionEl.classList.remove('show'); }, 2500);
  }
  WG.lastTitle = null;

  // ---------------- 粒と音 ----------------
  var PARTICLES = { flame: [[255, 150, 50], '炎'], smoke: [[70, 70, 70], '煙'], large_smoke: [[50, 50, 50], '大きな煙'], heart: [[230, 70, 90], 'ハート'],
    happy_villager: [[90, 220, 90], '緑のきらめき'], angry_villager: [[90, 60, 60], '怒り'], portal: [[150, 70, 210], 'ポータル'], snowflake: [[240, 248, 255], '雪'],
    cloud: [[232, 232, 232], '雲'], end_rod: [[250, 248, 230], 'エンドロッド'], bubble: [[160, 205, 255], '泡'], enchant: [[160, 130, 255], 'エンチャント'],
    crit: [[240, 236, 190], 'クリティカル'], note: [[90, 200, 120], '音符'], lava: [[255, 110, 30], '溶岩'], dust: [[220, 40, 40], 'レッドストーン'],
    soul: [[90, 200, 210], '魂'], cherry_leaves: [[240, 170, 200], '桜の花びら'], explosion: [[200, 200, 200], '爆発'] };
  var SOUNDS = ['step', 'hit', 'break', 'place', 'hurt', 'explode', 'door', 'piston', 'click', 'pop', 'orb', 'eat', 'drink', 'splash', 'ignite', 'portal', 'trade', 'bow',
    'firework', 'bell', 'levelup', 'thunder', 'shriek', 'fangs', 'raidhorn', 'wind', 'horn', 'totem'];

  // ---------------- 木の種類（/place） ----------------
  var TREES = { oak: 'OAK_SAPLING', spruce: 'SPRUCE_SAPLING', birch: 'BIRCH_SAPLING', jungle: 'JUNGLE_SAPLING', acacia: 'ACACIA_SAPLING', cherry: 'CHERRY_SAPLING',
    dark_oak: 'DARK_OAK_SAPLING', mangrove: 'MANGROVE_PROPAGULE', pale_oak: 'PALE_OAK_SAPLING' };

  // ---------------- バイオームを探す ----------------
  function biomeKey(n) {
    var k = String(n || '').replace(/^minecraft:/i, '').toLowerCase();
    for (var i = 0; i < WG.BIOMES.length; i++) if (WG.BIOMES[i].key === k || WG.BIOMES[i].name === n) return i;
    return -1;
  }
  WG.locateBiome = function (wd, bi, x0, z0, maxR) {
    if (!wd.biomeAt) return null;
    maxR = maxR || 3200;
    if (wd.biomeAt(Math.floor(x0), Math.floor(z0)) === bi) return [Math.floor(x0), Math.floor(z0)];
    for (var r = 32; r <= maxR; r += 32) {
      var n = Math.max(8, Math.round(2 * Math.PI * r / 32)), best = null, bd = 1e9;
      for (var i = 0; i < n; i++) {
        var a = i / n * Math.PI * 2, x = Math.floor(x0 + Math.cos(a) * r), z = Math.floor(z0 + Math.sin(a) * r);
        if (wd.biomeAt(x, z) === bi) { var d = Math.hypot(x - x0, z - z0); if (d < bd) { bd = d; best = [x, z]; } }
      }
      if (best) return best;
    }
    return null;
  };

  // ---------------- 実行 ----------------
  WG.runCommand = function (g, text) {
    var raw = String(text || '').trim().replace(/^\//, ''), a = raw.split(/\s+/), cmd = (a[0] || '').toLowerCase(), w = g.walker, p = w.pos, wd = g.world, k, n, i;
    var rest = function (from) { return a.slice(from).join(' '); };   // 対象の指定（@s など）を除いたあとの文
    switch (cmd) {
      case 'enchant': {
        dropSel(a, 1);
        var held = g.inv.held(); if (!held) return '手に何も持っていません';
        k = upper(a[1]); if (!WG.ENCHANTS[k]) k = Object.keys(WG.ENCHANTS).filter(function (e) { return WG.ENCHANTS[e].name === a[1]; })[0];
        if (!k) return 'エンチャントがわかりません。使えるもの：' + Object.keys(WG.ENCHANTS).join(', ').toLowerCase();
        var E = WG.ENCHANTS[k], lv = a[2] == null ? 1 : parseInt(a[2], 10);
        if (!(lv >= 1) || lv > E.max) return E.name + 'のレベルは 1〜' + E.max + ' です';
        if (WG.enchApplies && !WG.enchApplies(k, held.key)) return ITEMS[held.key].name + 'には' + E.name + 'を付けられません';
        var ench = held.ench || {};
        var clash = Object.keys(ench).filter(function (o) { return o !== k && (WG.ENCH_EXCL || []).some(function (gr) { return gr.indexOf(o) >= 0 && gr.indexOf(k) >= 0; }); })[0];
        if (clash) return E.name + 'は' + WG.ENCHANTS[clash].name + 'と一緒に付けられません';
        ench[k] = lv; held.ench = ench; g.inv.changed();
        if (g.puff) g.puff(p[0], p[1] + 1.2, p[2], [160, 130, 255], 12, 0.6);
        return ITEMS[held.key].name + 'に' + E.name + (E.max > 1 ? ' ' + ROMAN[lv] : '') + 'を付けました';
      }
      case 'spawnpoint': case 'setworldspawn': {
        dropSel(a, 1);
        var sp = a[1] != null ? xyz(a, 1, p) : p.slice();
        if (!sp) return '使い方：/' + cmd + ' [x y z]';
        sp = [Math.floor(sp[0]) + 0.5, Math.floor(sp[1]), Math.floor(sp[2]) + 0.5];
        w.spawnPoint = sp.slice();
        if (cmd === 'setworldspawn') { wd.spawn = sp.slice(); return '世界の始まりの場所を ' + sp.map(Math.floor).join(', ') + ' にしました'; }
        if (g.player) { g.player.bed = null; g.player.spawnPoint = sp.slice(); }
        return '生き返る場所を ' + sp.map(Math.floor).join(', ') + ' にしました（ベッドの場所は消えます）';
      }
      case 'clone': {
        var c1 = xyz(a, 1, p), c2 = xyz(a, 4, p), dst = xyz(a, 7, p), mode = (a[10] || 'replace').toLowerCase();
        if (!c1 || !c2 || !dst || ['replace', 'masked'].indexOf(mode) < 0) return '使い方：/clone <x1> <y1> <z1> <x2> <y2> <z2> <x> <y> <z> [replace|masked]';
        var bx = box(c1, c2), lo = bx[0], hi = bx[1], d0 = dst.map(Math.floor), size = [hi[0] - lo[0] + 1, hi[1] - lo[1] + 1, hi[2] - lo[2] + 1], vol = size[0] * size[1] * size[2];
        if (vol > 32768) return '広すぎます（' + vol + ' ブロック。32768 まで）';
        if (!inWorld(wd, lo[1]) || !inWorld(wd, hi[1]) || !inWorld(wd, d0[1]) || !inWorld(wd, d0[1] + size[1] - 1)) return '高さが世界の外です（' + wd.minY + '〜' + wd.maxY + '）';
        var buf = [], cnt = 0;
        for (var x = 0; x < size[0]; x++) for (var y = 0; y < size[1]; y++) for (var z = 0; z < size[2]; z++) buf.push(wd.block(lo[0] + x, lo[1] + y, lo[2] + z));
        var bi2 = 0;
        for (x = 0; x < size[0]; x++) for (y = 0; y < size[1]; y++) for (z = 0; z < size[2]; z++) {
          var id = buf[bi2++]; if (mode === 'masked' && id === B.AIR) continue;
          var tx = d0[0] + x, ty = d0[1] + y, tz = d0[2] + z;
          if (wd.block(tx, ty, tz) !== id) { wd.setBlock(tx, ty, tz, id); cnt++; }
          var ck = (lo[0] + x) + ',' + (lo[1] + y) + ',' + (lo[2] + z);   // チェストの中身も写す
          if (wd.chests && wd.chests.has(ck)) wd.chests.set(tx + ',' + ty + ',' + tz, wd.chests.get(ck).map(function (s) { return s ? Object.assign({}, s, s.ench ? { ench: Object.assign({}, s.ench) } : {}) : null; }));
        }
        remeshBox(w, d0, [d0[0] + size[0] - 1, 0, d0[2] + size[2] - 1]);
        return cnt + ' ブロックを写しました';
      }
      case 'fill': {
        var mode2 = (a[8] || '').toLowerCase();
        if (!mode2) break;   // 置き方がなければ、これまでの /fill
        var f1 = xyz(a, 1, p), f2 = xyz(a, 4, p), fid = blockId(a[7]), filt = mode2 === 'replace' && a[9] ? blockId(a[9]) : null;
        if (!f1 || !f2 || fid == null || ['replace', 'hollow', 'outline', 'keep', 'destroy'].indexOf(mode2) < 0 || (mode2 === 'replace' && a[9] && filt == null))
          return '使い方：/fill <x1> <y1> <z1> <x2> <y2> <z2> <ブロック> [replace [前のブロック]|hollow|outline|keep|destroy]';
        var fb = box(f1, f2), flo = fb[0], fhi = fb[1];
        if (fhi[1] < wd.minY || flo[1] > wd.maxY) return '高さが世界の外です（' + wd.minY + '〜' + wd.maxY + '）';
        flo[1] = Math.max(flo[1], wd.minY); fhi[1] = Math.min(fhi[1], wd.maxY);
        var fvol = (fhi[0] - flo[0] + 1) * (fhi[1] - flo[1] + 1) * (fhi[2] - flo[2] + 1);
        if (fvol > 32768) return '広すぎます（' + fvol + ' ブロック。32768 まで）';
        var put = 0;
        for (var fx = flo[0]; fx <= fhi[0]; fx++) for (var fy = flo[1]; fy <= fhi[1]; fy++) for (var fz = flo[2]; fz <= fhi[2]; fz++) {
          var edge = fx === flo[0] || fx === fhi[0] || fy === flo[1] || fy === fhi[1] || fz === flo[2] || fz === fhi[2], cur = wd.block(fx, fy, fz), nb = fid;
          if (mode2 === 'outline' && !edge) continue;
          if (mode2 === 'hollow' && !edge) nb = B.AIR;
          if (mode2 === 'keep' && cur !== B.AIR) continue;
          if (filt != null && cur !== filt) continue;
          if (cur === nb) continue;
          if (mode2 === 'destroy' && cur !== B.AIR && g.dropFor) g.dropFor(cur, fx, fy, fz);
          wd.setBlock(fx, fy, fz, nb); put++;
          if (wd.fluids && edge) wd.fluids.notify(fx, fy, fz);
        }
        if (mode2 === 'destroy' && g.puff) g.puff((flo[0] + fhi[0]) / 2 + 0.5, (flo[1] + fhi[1]) / 2 + 0.5, (flo[2] + fhi[2]) / 2 + 0.5, [150, 140, 130], 20, Math.min(4, (fhi[0] - flo[0] + 1) / 2));
        remeshBox(w, flo, fhi);
        return put + ' ブロックを置きました（' + mode2 + '）';
      }
      case 'setblock': {
        var mode3 = (a[5] || '').toLowerCase();
        if (!mode3 || mode3 === 'replace') break;
        var s1 = xyz(a, 1, p), sid = blockId(a[4]);
        if (!s1 || sid == null || ['keep', 'destroy'].indexOf(mode3) < 0) return '使い方：/setblock <x> <y> <z> <ブロック> [replace|keep|destroy]';
        s1 = s1.map(Math.floor);
        if (!inWorld(wd, s1[1])) return '高さが世界の外です（' + wd.minY + '〜' + wd.maxY + '）';
        var old = wd.block(s1[0], s1[1], s1[2]);
        if (mode3 === 'keep' && old !== B.AIR) return 'そこにはもう' + WG.blockName(old) + 'があります';
        if (mode3 === 'destroy' && old !== B.AIR) { if (g.dropFor) g.dropFor(old, s1[0], s1[1], s1[2]); if (g.puff) g.puff(s1[0] + 0.5, s1[1] + 0.5, s1[2] + 0.5, [150, 140, 130], 8, 0.4); if (WG.Sound) WG.Sound.play('break', s1[0] + 0.5, s1[1] + 0.5, s1[2] + 0.5); }
        wd.setBlock(s1[0], s1[1], s1[2], sid); if (w.remesh) w.remesh(s1[0], s1[2]);
        if (wd.fluids) wd.fluids.notify(s1[0], s1[1], s1[2]);
        return WG.blockName(sid) + 'を置きました';
      }
      case 'title': {
        dropSel(a, 1);
        var sub = (a[1] || '').toLowerCase(), msg = rest(2);
        if (sub === 'clear' || sub === 'reset') { pendingSub = ''; if (titleEl) titleEl.classList.remove('show'); WG.lastTitle = null; return '大きな文字を消しました'; }
        if (sub === 'subtitle') { pendingSub = msg; return '小さな文字を「' + msg + '」にしました（次の /title title で出ます）'; }
        if (sub === 'actionbar') { if (!msg) return '使い方：/title actionbar <文>'; showAction(msg); WG.lastTitle = { action: msg }; return ''; }
        if (sub !== 'title' || !msg) return '使い方：/title title <文> ・ /title subtitle <文> ・ /title actionbar <文> ・ /title clear';
        showTitle(msg, pendingSub); WG.lastTitle = { title: msg, sub: pendingSub }; pendingSub = '';
        return '';
      }
      case 'say': case 'tellraw': case 'tell': case 'msg': case 'w': case 'me': {
        if (cmd !== 'say' && cmd !== 'me') dropSel(a, 1);
        var body = cmd === 'say' || cmd === 'me' ? rest(1) : a.slice(1).join(' ');
        if (cmd === 'tellraw') { try { var j = JSON.parse(body); body = typeof j === 'string' ? j : Array.isArray(j) ? j.map(function (q) { return typeof q === 'string' ? q : q.text || ''; }).join('') : j.text || ''; } catch (e) { return '使い方：/tellraw @s {"text":"文"}'; } }
        if (!body) return '使い方：/' + cmd + ' <文>';
        return cmd === 'me' ? '* あなた ' + body : cmd === 'say' ? '[あなた] ' + body : body;
      }
      case 'list':
        return 'このワールドにいるのは 1 人です：あなた';
      case 'particle': {
        var pk = (a[1] || '').replace(/^minecraft:/i, '').toLowerCase();
        if (!PARTICLES[pk]) pk = Object.keys(PARTICLES).filter(function (q) { return PARTICLES[q][1] === a[1]; })[0];
        if (!pk) return '粒の種類：' + Object.keys(PARTICLES).join(', ');
        var pp = a.length >= 5 ? xyz(a, 2, p) : [p[0] - Math.sin(w.yaw) * 2, p[1] + 1.2, p[2] - Math.cos(w.yaw) * 2];
        if (!pp) return '座標がわかりません';
        n = a[5] != null ? parseInt(a[5], 10) : 16; if (!(n >= 1)) return '数は 1 以上で書きます'; n = Math.min(n, 400);
        g.puff(pp[0], pp[1], pp[2], PARTICLES[pk][0], n, pk === 'explosion' || pk === 'cloud' ? 1.2 : 0.5);
        return PARTICLES[pk][1] + 'の粒を ' + n + ' 個出しました';
      }
      case 'playsound': {
        var snd = (a[1] || '').replace(/^minecraft:/i, '').toLowerCase().replace(/^.*\./, '');
        if (SOUNDS.indexOf(snd) < 0) return '音の種類：' + SOUNDS.join(', ');
        var sp2 = a.length >= 5 ? xyz(a, 2, p) : p;
        if (!sp2) return '座標がわかりません';
        if (WG.Sound) WG.Sound.play(snd, sp2[0], sp2[1], sp2[2]);
        return '「' + snd + '」の音を鳴らしました';
      }
      case 'damage': {
        var tg = target(a[1]), amt = parseFloat(a[2]);
        if (!tg || tg.bad || tg.items || !(amt > 0)) return tg && tg.bad ? '生き物がわかりません：' + tg.bad : '使い方：/damage <@s|@e[type=生き物]> <量>';
        if (tg.self) { if (g.mode !== 'survival') return 'サバイバル・アドベンチャーのときだけダメージを受けます'; g.damage(amt, true); return amt + ' のダメージを受けました'; }
        n = 0; g.mobs.list.slice().forEach(function (m) { if (!m.dead && (tg.all || m.type === tg.type)) { m.invul = 0; g.mobs.hurt(m, amt, null); n++; } });
        return n + ' 体に ' + amt + ' のダメージを与えました';
      }
      case 'place': {
        var kind = (a[1] || '').toLowerCase(), tk = (a[2] || '').replace(/^minecraft:/i, '').toLowerCase();
        if (kind !== 'feature' && kind !== 'tree' || !TREES[tk]) return '使い方：/place tree <' + Object.keys(TREES).join('|') + '> [x y z]';
        var tp = a.length >= 6 ? xyz(a, 3, p) : [p[0] - Math.sin(w.yaw) * 3, p[1], p[2] - Math.cos(w.yaw) * 3];
        if (!tp) return '座標がわかりません';
        tp = tp.map(Math.floor);
        var below = wd.block(tp[0], tp[1] - 1, tp[2]), was = wd.block(tp[0], tp[1], tp[2]);
        if (was !== B.AIR && !(WG.blockKind && WG.blockKind(was) === 'plant')) return 'そこはふさがっています';
        if ([B.GRASS, B.DIRT, B.PODZOL, B.COARSE_DIRT, B.MOSS_BLOCK, B.MUD, B.ROOTED_DIRT].indexOf(below) < 0) return '木は土か草の上にしか生えません';
        wd.setBlock(tp[0], tp[1], tp[2], B[TREES[tk]]);
        if (!WG.growTree(wd, tp[0], tp[1], tp[2])) { wd.setBlock(tp[0], tp[1], tp[2], was); return 'ここでは木が育ちません（場所が狭いか、2×2 の苗木が要る木です）'; }
        remeshBox(w, [tp[0] - 8, 0, tp[2] - 8], [tp[0] + 8, 0, tp[2] + 8]);
        return '木（' + tk + '）を生やしました';
      }
      case 'locate': {
        if ((a[1] || '').toLowerCase() !== 'biome') break;
        var bi = biomeKey(a[2]);
        if (bi < 0) return 'バイオームの種類：' + WG.BIOMES.map(function (b) { return b.key; }).join(', ');
        if (wd.dimKey !== 'overworld' || !wd.biomeAt) return 'バイオームは地上で探せます';
        var at = WG.locateBiome(wd, bi, p[0], p[2]);
        return at ? 'いちばん近い' + WG.BIOMES[bi].name + '：' + at[0] + ', ' + at[1] + '（' + Math.round(Math.hypot(at[0] - p[0], at[1] - p[2])) + ' ブロック）' : '近くに' + WG.BIOMES[bi].name + 'はありません';
      }
      case 'tp': case 'teleport': {
        var t0 = target(a[1]);
        if (t0 && t0.type) {
          var best = null, bd = 1e9;
          g.mobs.list.forEach(function (m) { if (!m.dead && m.type === t0.type) { var d = Math.hypot(m.x - p[0], m.y - p[1], m.z - p[2]); if (d < bd) { bd = d; best = m; } } });
          if (!best) return '近くに' + WG.MOB_TYPES[t0.type].name + 'はいません';
          w.pos = [best.x, best.y, best.z]; w.prev = w.pos.slice(); w.vel = [0, 0, 0]; w.fallDist = 0;
          return WG.MOB_TYPES[t0.type].name + 'の所へ移りました';
        }
        var a2 = a.slice(); dropSel(a2, 1);
        if (a2.length >= 6) {
          var tt = xyz(a2, 1, p), yaw = coord(a2[4], (Math.PI - w.yaw) * 180 / Math.PI), pit = coord(a2[5], -w.pitch * 180 / Math.PI);
          if (!tt || yaw == null || pit == null) return '使い方：/tp <x> <y> <z> [向き 縦の向き]（度。向き 0 が南）';
          var r0 = run.call(this, g, 'tp ' + a2.slice(1, 4).join(' '));
          w.yaw = Math.PI - yaw * Math.PI / 180; w.pitch = Math.max(-1.55, Math.min(1.55, -pit * Math.PI / 180));
          return r0;
        }
        break;
      }
      case 'kill': {
        var tk2 = target(a[1]);
        if (!tk2 || !tk2.items) break;
        var before = g.entities.length;
        for (i = g.entities.length - 1; i >= 0; i--) if (g.entities[i].key) g.entities.splice(i, 1);
        return '落ちているアイテムを ' + (before - g.entities.length) + ' 個消しました';
      }
      case 'xp': case 'experience': {
        if ((a[1] || '').toLowerCase() !== 'query') break;
        dropSel(a, 2);
        var need = WG.xpNeed ? WG.xpNeed(g.xp.level) : 0;
        return (a[2] || '').toLowerCase() === 'points' ? '経験値：' + Math.floor(g.xp.points) + (need ? ' / ' + need + '（次のレベルまで）' : '') : 'レベル：' + g.xp.level;
      }
      case 'time': {
        if ((a[1] || '').toLowerCase() !== 'query' || !a[2]) break;
        var q = a[2].toLowerCase(), tm = wd.time || 0;
        if (q === 'daytime') return '時刻（一日の中）：' + Math.floor(tm % 24000);
        if (q === 'gametime') return '始めてからの刻み：' + (g.tickCount || 0);
        if (q === 'day') return '始めてから ' + Math.floor((g.tickCount || 0) / 24000) + ' 日たちました';
        return '使い方：/time query <daytime|gametime|day>';
      }
    }
    return run.apply(this, arguments);
  };

  var HELP_NEW = ['/enchant <エンチャント> [レベル]', '/spawnpoint [x y z] ・ /setworldspawn [x y z]', '/clone <x1 y1 z1> <x2 y2 z2> <x y z> [replace|masked]',
    '/fill … <ブロック> [replace [前のブロック]|hollow|outline|keep|destroy] ・ /setblock … [replace|keep|destroy]', '/title <title|subtitle|actionbar|clear> <文>',
    '/say <文> ・ /me <文> ・ /tell @s <文> ・ /tellraw @s {"text":"文"} ・ /list', '/particle <粒> [x y z] [数] ・ /playsound <音> [x y z]',
    '/damage <@s|@e[type=生き物]> <量> ・ /kill @e[type=item]', '/place tree <oak|spruce|birch|jungle|acacia|cherry|dark_oak|mangrove|pale_oak> [x y z]',
    '/locate biome <バイオーム> ・ /tp @e[type=生き物] ・ /tp <x y z> <向き> <縦の向き>', '/xp query [levels|points] ・ /time query <daytime|gametime|day>'];
  if (WG.COMMAND_HELP) WG.COMMAND_HELP.splice.apply(WG.COMMAND_HELP, [WG.COMMAND_HELP.length - 1, 0].concat(HELP_NEW));

  // ---------------- 入力欄：候補・Tab・履歴 ----------------
  var NAMES = ['help', 'gamemode', 'time', 'tp', 'teleport', 'give', 'summon', 'kill', 'effect', 'xp', 'clear', 'setblock', 'fill', 'locate', 'seed', 'weather', 'difficulty',
    'gamerule', 'worldborder', 'enchant', 'spawnpoint', 'setworldspawn', 'clone', 'title', 'say', 'me', 'tell', 'msg', 'tellraw', 'list', 'particle', 'playsound', 'damage', 'place'];
  WG.COMMAND_NAMES = NAMES;
  // その名前の使い方（一覧の 1 行に「・」で並んでいるものは、その部分だけ）
  function helpFor(name) {
    var parts = []; (WG.COMMAND_HELP || []).forEach(function (h) { h.split(' ・ ').forEach(function (q) { parts.push(q); }); });
    return parts.filter(function (q) { return q === '/' + name || q.indexOf('/' + name + ' ') === 0; })[0] || '/' + name;
  }
  WG.commandSuggest = function (text) {
    var m = /^\/?(\S*)$/.exec(text || ''); if (!m || text[0] !== '/') return [];
    return NAMES.filter(function (c) { return c.indexOf(m[1].toLowerCase()) === 0; });
  };
  if (typeof document !== 'undefined') {
    var setup = function () {
      var inp = document.getElementById('chatIn'), chat = document.getElementById('chat');
      if (!inp || !chat || document.getElementById('chatSug')) return;
      ensureTitle();
      var sug = document.createElement('div'); sug.id = 'chatSug'; chat.insertBefore(sug, inp);
      var hist = [], hi = -1, list = [], sel = 0;
      function render() {
        var v = inp.value; list = WG.commandSuggest(v);
        if (!list.length || (list.length === 1 && v === '/' + list[0])) {
          var one = /^\/(\S+)\s/.exec(v); sug.innerHTML = '';
          if (one && NAMES.indexOf(one[1].toLowerCase()) >= 0) { var d = document.createElement('div'); d.textContent = helpFor(one[1].toLowerCase()); sug.appendChild(d); }
          return;
        }
        sel = Math.min(sel, list.length - 1);
        sug.innerHTML = '';
        list.slice(0, 8).forEach(function (c, i) {
          var d = document.createElement('div'); if (i === sel) d.className = 'on';
          var typed = v.slice(1).length, b = document.createElement('b'); b.textContent = '/' + c.slice(0, typed);
          d.appendChild(b); d.appendChild(document.createTextNode(c.slice(typed) + '　' + helpFor(c).replace(/^\/\S+\s?/, '')));
          sug.appendChild(d);
        });
      }
      inp.addEventListener('input', function () { sel = 0; render(); });
      inp.addEventListener('focus', render);
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'Tab' && list.length) { e.preventDefault(); inp.value = '/' + list[sel] + ' '; render(); return; }
        if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && list.length > 1 && /^\/\S*$/.test(inp.value)) { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : list.length - 1)) % Math.min(8, list.length); render(); return; }
        if (e.key === 'ArrowUp' && hist.length) { e.preventDefault(); hi = hi < 0 ? hist.length - 1 : Math.max(0, hi - 1); inp.value = hist[hi]; render(); return; }
        if (e.key === 'ArrowDown' && hi >= 0) { e.preventDefault(); hi++; inp.value = hi < hist.length ? hist[hi] : ''; if (hi >= hist.length) hi = -1; render(); return; }
        if (e.key === 'Enter') { var t = inp.value.trim(); if (t && t !== hist[hist.length - 1]) hist.push(t); if (hist.length > 50) hist.shift(); hi = -1; sug.innerHTML = ''; }
      }, true);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup); else setup();
  }
})(typeof window !== 'undefined' ? window : globalThis);
