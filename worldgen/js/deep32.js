// 地下の資源（ロードマップ 第 32 段階）
// ・大きな鉱脈：y 0〜50 に銅と花崗岩の鉱脈、y -60〜-8 に鉄と凝灰岩の鉱脈。長く曲がりくねった筋で、ところどころに原石ブロックが混じる
// ・アメジストの芽：芽生えたアメジストのまわりに小さな芽が出て、中くらい → 大きな芽 → 結晶と育つ。晶洞にもいろいろな大きさの芽がある
// ・調律されたスカルクセンサー：16 ブロック先の振動まで感じる。横か下からレッドストーンの信号が入ると、その強さと同じ「振動の種類」にだけ反応する
//   （振動の種類：歩く 1・ブロックを壊す 12・ブロックを置く 13）。スカルクセンサーのまわりにアメジストのかけら 3 つで作る
// ・青くなったジャガイモ：育ったジャガイモを収穫すると、ときどき混じる。食べると 6 割の確率で毒になる
(function (G) {
  'use strict';
  var WG = G.WG = G.WG || {};
  var B = WG.B, Game = WG.Game, ITEMS = WG.ITEMS, Craft = WG.Craft, Overworld = WG.Overworld;
  if (!Game || !ITEMS || B.SMALL_AMETHYST_BUD == null) return;
  var MINY = -64;
  function keyOf(id) { return WG.BLOCKS[id] ? WG.BLOCKS[id].key : ''; }
  function k3(x, y, z) { return x + ',' + y + ',' + z; }
  function blockItem(key, hardness, drop, tool) { var id = B[key]; ITEMS[key] = { key: key, name: WG.blockName(id), block: id, max: 64, hardness: hardness, drop: drop === undefined ? key : drop, dropMin: 1, dropMax: 1, dropChance: 1 }; if (tool) { ITEMS[key].tool = tool; ITEMS[key].needTier = 0; } return ITEMS[key]; }

  // ---------------- 品物 ----------------
  ['SMALL_AMETHYST_BUD', 'MEDIUM_AMETHYST_BUD', 'LARGE_AMETHYST_BUD'].forEach(function (k) { blockItem(k, 1.5, null, 'pickaxe'); });
  blockItem('CALIBRATED_SCULK_SENSOR', 1.5, 'CALIBRATED_SCULK_SENSOR'); blockItem('CALIBRATED_SCULK_SENSOR_ON', 1.5, 'CALIBRATED_SCULK_SENSOR');
  ITEMS.POISONOUS_POTATO = { key: 'POISONOUS_POTATO', name: '青くなったジャガイモ', block: -1, max: 64, shape: 'lump', color: '#a8b058', food: 2, sat: 0.3 };
  if (WG.PLACEABLE) ['SMALL_AMETHYST_BUD', 'MEDIUM_AMETHYST_BUD', 'LARGE_AMETHYST_BUD', 'CALIBRATED_SCULK_SENSOR'].forEach(function (k) { if (WG.PLACEABLE.indexOf(k) < 0) WG.PLACEABLE.push(k); });
  if (WG.COMPOST) WG.COMPOST.POISONOUS_POTATO = 0.65;
  if (Craft) Craft.SHAPED.push([[' A ', 'ASA'], { A: 'AMETHYST_SHARD', S: 'SCULK_SENSOR' }, 'CALIBRATED_SCULK_SENSOR', 1]);

  // ---------------- アメジストの芽が育つ ----------------
  var STAGES = [B.SMALL_AMETHYST_BUD, B.MEDIUM_AMETHYST_BUD, B.LARGE_AMETHYST_BUD, B.AMETHYST_CLUSTER];
  WG.AMETHYST_STAGES = STAGES;
  var FACES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  function growBud(g, x, y, z) {
    var wd = g.world, d = FACES[Math.floor(Math.random() * 6)], nx = x + d[0], ny = y + d[1], nz = z + d[2], id = wd.block(nx, ny, nz), i = STAGES.indexOf(id);
    var next = id === B.AIR || WG.isWater(id) ? STAGES[0] : i >= 0 && i < 3 ? STAGES[i + 1] : null;
    if (next == null) return false;
    wd.setBlock(nx, ny, nz, next); if (g.walker && g.walker.remesh) g.walker.remesh(nx, nz);
    return true;
  }
  WG.growAmethyst = growBud;
  if (WG.RANDOM_TICK) WG.RANDOM_TICK[B.BUDDING_AMETHYST] = function (g, x, y, z) { if (Math.random() < 0.2) growBud(g, x, y, z); };

  // ---------------- 青くなったジャガイモ ----------------
  var dropFor = Game.prototype.dropFor;
  Game.prototype.dropFor = function (id, x, y, z) {
    var r = dropFor.apply(this, arguments);
    if (keyOf(id) === 'POTATOES_3' && Math.random() < (WG.poisonPotatoChance != null ? WG.poisonPotatoChance : 0.02)) this.spawnItem('POISONOUS_POTATO', 1, x + 0.5, y + 0.25, z + 0.5, 0.1, 10);
    return r;
  };
  var consume = Game.prototype.consumeExtra;
  Game.prototype.consumeExtra = function (it) {
    var r = consume ? consume.apply(this, arguments) : undefined;
    if (it && it.key === 'POISONOUS_POTATO' && Math.random() < 0.6) this.addEffect('POISON', 100, 0);
    return r;
  };

  // ---------------- 調律されたスカルクセンサー ----------------
  var CAL = B.CALIBRATED_SCULK_SENSOR, CAL_ON = B.CALIBRATED_SCULK_SENSOR_ON;
  function inputLevel(rs, x, y, z) {
    var best = 0;
    [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0]].forEach(function (d) {
      var nx = x + d[0], ny = y + d[1], nz = z + d[2], m = /^REDSTONE_WIRE_(\d+)$/.exec(keyOf(rs.get(nx, ny, nz)));
      var lv = m ? +m[1] : (rs.emit(nx, ny, nz, x, y, z) || 0);
      if (lv === true) lv = 15;
      if (lv > best) best = lv;
    });
    return best;
  }
  WG.calibratedInput = inputLevel;
  var vibrate = Game.prototype.vibrate;
  Game.prototype.vibrate = function (x, y, z) {
    var r = vibrate.apply(this, arguments), wd = this.world, rs = this.rs;
    if (!rs) return r;
    var freq = this._vf || 1, pw = wd.sculkPow || (wd.sculkPow = new Map()), tm = wd.sculkTime || (wd.sculkTime = new Map()), on = wd.calOn || (wd.calOn = new Set());
    var fx = Math.floor(x), fy = Math.floor(y), fz = Math.floor(z);
    for (var sx = fx - 16; sx <= fx + 16; sx++) for (var sz = fz - 16; sz <= fz + 16; sz++) for (var sy = fy - 16; sy <= fy + 16; sy++) {
      var id = wd.peekBlock ? wd.peekBlock(sx, sy, sz) : wd.block(sx, sy, sz);
      if (id !== CAL) continue;
      var key = k3(sx, sy, sz), d = Math.hypot(sx + 0.5 - x, sy + 0.5 - y, sz + 0.5 - z);
      if (d > 16 || tm.get(key)) continue;
      var input = inputLevel(rs, sx, sy, sz);
      if (input > 0 && input !== freq) continue;   // 調律した種類の振動だけ
      pw.set(key, Math.max(1, 15 - Math.floor(d * 14 / 16))); tm.set(key, 30); on.add(key);
      rs.set(sx, sy, sz, CAL_ON); rs.dirty.push([sx, sy - 1, sz]); rs.dirty.push([sx, sy + 1, sz]);
      if (this.puff) this.puff(sx + 0.5, sy + 1, sz + 0.5, [170, 130, 240], 5, 0.05);
      if (WG.Sound) WG.Sound.play('chime', sx + 0.5, sy + 0.5, sz + 0.5);
    }
    return r;
  };
  function withFreq(name, f) {
    var orig = Game.prototype[name];
    Game.prototype[name] = function () { var old = this._vf; this._vf = f; try { return orig.apply(this, arguments); } finally { this._vf = old; } };
  }
  withFreq('breakBlock', 12); withFreq('place', 13);
  var tick = Game.prototype.tick;
  Game.prototype.tick = function () {
    var r = tick.apply(this, arguments), wd = this.world, rs = this.rs;
    // 調律されたセンサーの「動いている時間」が終わったら戻す（時間と休みは js/redstone2.js の sculkPow / sculkTime）
    if (rs && wd.calOn && wd.calOn.size) wd.calOn.forEach(function (key) {
      if (wd.sculkPow && wd.sculkPow.has(key)) return;
      wd.calOn.delete(key);
      var c = key.split(',').map(Number);
      if (wd.block(c[0], c[1], c[2]) === CAL_ON) { rs.set(c[0], c[1], c[2], CAL); rs.dirty.push([c[0], c[1] - 1, c[2]]); rs.dirty.push([c[0], c[1] + 1, c[2]]); }
    });
    return r;
  };

  // ---------------- 生成：大きな鉱脈、晶洞の芽 ----------------
  if (!Overworld) return;
  var HOST = {}; ['STONE', 'DEEPSLATE', 'TUFF', 'GRANITE', 'DIORITE', 'ANDESITE'].forEach(function (k) { if (B[k] != null) HOST[B[k]] = 1; });
  var VEINS = [
    { lo: 0, hi: 50, sign: 1, ore: B.COPPER_ORE, raw: B.RAW_COPPER_BLOCK, fill: B.GRANITE },
    { lo: -60, hi: -8, sign: -1, ore: B.DEEPSLATE_IRON_ORE, raw: B.RAW_IRON_BLOCK, fill: B.TUFF }
  ];
  WG.ORE_VEINS = VEINS;
  var noiseCache = {};
  function noises(seed) {
    var n = noiseCache[seed];
    if (!n) { n = noiseCache[seed] = [new WG.Perlin(seed, 3201), new WG.Perlin(seed, 3202), new WG.Perlin(seed, 3203)]; }
    return n;
  }
  // その場所が鉱脈なら、置くブロック（でなければ 0）。生成の順番に関係なく、場所だけで決まる
  // 鉱脈の種類を決める値は、横 4・縦 8 ブロックごとの格子点で計算して間をなめらかにつなぐ（速さのため。場所だけで決まる）
  function lat(seed, X, Y, Z) { return noises(seed)[0].noise(X * 0.012, Y * 0.012, Z * 0.012); }
  function lerp3(g, fx, fy, fz) {   // g = [000, 100, 010, 110, 001, 101, 011, 111]（x, y, z の順）
    var c00 = g[0] + (g[1] - g[0]) * fx, c10 = g[2] + (g[3] - g[2]) * fx, c01 = g[4] + (g[5] - g[4]) * fx, c11 = g[6] + (g[7] - g[6]) * fx;
    var a = c00 + (c10 - c00) * fy, b = c01 + (c11 - c01) * fy;
    return a + (b - a) * fz;
  }
  function toggle(seed, x, y, z) {
    var X0 = Math.floor(x / 4) * 4, Y0 = Math.floor(y / 8) * 8, Z0 = Math.floor(z / 4) * 4, g = [];
    for (var k = 0; k < 8; k++) g.push(lat(seed, X0 + (k & 1) * 4, Y0 + ((k >> 1) & 1) * 8, Z0 + ((k >> 2) & 1) * 4));
    return lerp3(g, (x - X0) / 4, (y - Y0) / 8, (z - Z0) / 4);
  }
  function veinAt(seed, x, y, z, tv) {
    var v = y >= 0 ? VEINS[0] : VEINS[1];
    if (y < v.lo || y > v.hi) return 0;
    var n = noises(seed), t = (tv != null ? tv : toggle(seed, x, y, z)) * v.sign;
    var edge = Math.min(y - v.lo, v.hi - y), need = 0.28 + (edge < 8 ? (8 - edge) * 0.03 : 0);
    if (t < need) return 0;
    var a = n[1].noise(x * 0.07, y * 0.07, z * 0.07); if (a > 0.09 || a < -0.09) return 0;
    var b = n[2].noise(x * 0.07, y * 0.07, z * 0.07); if (b > 0.09 || b < -0.09) return 0;
    var r = WG.rnd(seed, x, y, z, 3204);
    if (r < 0.02) return v.raw;
    if (r < Math.min(0.45, 0.22 + (t - need) * 1.2)) return v.ore;
    return v.fill;
  }
  WG.veinAt = veinAt;
  var gen = Overworld.prototype.generate;
  Overworld.prototype.generate = function (cx, cz, surfaceOnly) {
    var r = gen.apply(this, arguments), bl = r.blocks, hm = r.hmap, seed = this.seed, x0 = cx << 4, z0 = cz << 4;
    // このチャンクの格子点（横 5×5、縦 -64〜56 の 16 段）
    var G = new Float64Array(5 * 5 * 16), gi, gx, gy, gz;
    for (gy = 0; gy < 16; gy++) for (gz = 0; gz < 5; gz++) for (gx = 0; gx < 5; gx++) G[(gy * 5 + gz) * 5 + gx] = lat(seed, x0 + gx * 4, -64 + gy * 8, z0 + gz * 4);
    var cell = [0, 0, 0, 0, 0, 0, 0, 0];
    for (var c = 0; c < 256; c++) {
      var lx = c & 15, lz = c >> 4, x = x0 + lx, z = z0 + lz, top = Math.min(50, hm[c]), y0 = surfaceOnly ? Math.max(-60, hm[c] - 2) : -60;
      var ix = lx >> 2, iz = lz >> 2, fx = (lx & 3) / 4, fz = (lz & 3) / 4;
      for (var y = y0; y <= top; y++) {
        var i = ((y - MINY) << 8) | c;
        if (!HOST[bl[i]]) continue;
        var iy = (y + 64) >> 3;
        for (var k = 0; k < 8; k++) cell[k] = G[((iy + ((k >> 1) & 1)) * 5 + iz + ((k >> 2) & 1)) * 5 + ix + (k & 1)];
        var tv = lerp3(cell, fx, ((y + 64) & 7) / 8, fz);
        if ((y >= 0 ? tv : -tv) < 0.28) continue;   // 鉱脈の外（いちばん多い場合を先に除く）
        var nb = veinAt(seed, x, y, z, tv); if (nb) bl[i] = nb;
      }
    }
    // 晶洞の結晶を、いろいろな大きさの芽にする
    if (!surfaceOnly) {
      var topH = 0; for (var q = 0; q < 256; q++) if (hm[q] > topH) topH = hm[q];
      var lim = Math.min(bl.length, (topH - MINY + 1) << 8);
      for (var j = 0; j < lim; j++) if (bl[j] === B.AMETHYST_CLUSTER) bl[j] = STAGES[WG.hash(seed, x0 + (j & 15), (j >> 8) + MINY, z0 + ((j >> 4) & 15), 3205) & 3];
    }
    return r;
  };
})(typeof window !== 'undefined' ? window : globalThis);
