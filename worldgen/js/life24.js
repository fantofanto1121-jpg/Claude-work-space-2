// 生き物の暮らし（ロードマップ 第 24 段階）
// ・バイオームごとの群れ：初めて読み込んだチャンクに、その土地らしい動物（砂漠と雪原のウサギ、ジャングルの鶏とヤマネコ、沼のカエル、
//   キノコ島のキノコ牛、草地のロバとウサギ、林のオオカミとキツネ、荒野のアルマジロ、山のヤギ、桜の林の豚とハチ など）。地面が草でなくても出る
// ・キノコ島の地上には敵がわかない
// ・家畜の色違い：寒い土地（雪・タイガ・山）と暖かい土地（砂漠・サバンナ・荒野・ジャングル）で、豚・牛・鶏の見た目が変わる。子は親と同じ。
//   暖かい土地の鶏は茶色の卵、寒い土地の鶏は青い卵を産み、投げると同じ色違いのひよこがかえる
// ・泳げない生き物が水に落ちると、浮かびながら近くの岸へ泳いでいく
(function (G) {
  'use strict';
  var WG = G.WG = G.WG || {};
  var B = WG.B, ITEMS = WG.ITEMS, Craft = WG.Craft, Game = WG.Game, Mobs = WG.Mobs, TYPES = WG.MOB_TYPES, MODELS = WG.MOB_MODELS;
  if (!Mobs || !TYPES || !MODELS) return;
  function hex(c) { return [parseInt(c.substr(1, 2), 16), parseInt(c.substr(3, 2), 16), parseInt(c.substr(5, 2), 16)]; }
  function box(x, y, z, w, h, d, c, sw) { return { o: [x, y, z], s: [w, h, d], c: hex(c), sw: sw || null }; }
  function lum(c) { return c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11; }
  function biomeKey(wd, x, z) { return wd.biomeAt ? WG.BIOMES[wd.biomeAt(Math.floor(x), Math.floor(z))].key : 'plains'; }

  // ---------------- 家畜の色違い ----------------
  // 体の色だけ塗りかえる（目・くちばし・とさかのような濃い色や赤・黄色は残す）
  function recolor(parts, main, extra) {
    var m = hex(main), base = Math.max.apply(null, parts.map(function (p) { return lum(p.c); })) * 0.82;
    return parts.map(function (p) {
      var q = Object.assign({}, p); q.o = p.o.slice(); q.s = p.s.slice();
      var c = p.c, keep = lum(c) < 50 || (c[0] > 170 && c[2] < 110 && Math.abs(c[0] - c[1]) > 40) || (c[0] > 200 && c[1] > 150 && c[2] < 90);
      if (!keep) { var k = Math.min(1.3, lum(c) / base); q.c = [Math.min(255, m[0] * k), Math.min(255, m[1] * k), Math.min(255, m[2] * k)]; }
      return q;
    }).concat(extra || []);
  }
  MODELS.PIG_WARM = recolor(MODELS.PIG, '#b8704e', [box(-3, 16.05, -4, 4, 0.4, 5, '#6a4a32'), box(1, 16.05, 2, 3, 0.4, 3, '#6a4a32'), box(-5.05, 10, -2, 0.4, 3, 4, '#6a4a32')]);
  MODELS.PIG_COLD = recolor(MODELS.PIG, '#d8c4a8', [box(-4.5, 16, -6, 9, 1.2, 12, '#c8b496'), box(-5.2, 9, -5, 0.6, 6, 10, '#c8b496'), box(4.6, 9, -5, 0.6, 6, 10, '#c8b496')]);
  MODELS.COW_WARM = recolor(MODELS.COW, '#b8623c', [box(-5.5, 23, 10, 1.5, 1.5, 1.5, '#e8e0c8'), box(4, 23, 10, 1.5, 1.5, 1.5, '#e8e0c8'), box(-6.5, 24, 10, 1, 2, 1, '#e8e0c8'), box(5.5, 24, 10, 1, 2, 1, '#e8e0c8')]);
  MODELS.COW_COLD = recolor(MODELS.COW, '#5e3e2a', [box(-6.4, 10, -8, 0.8, 4, 16, '#4a3020'), box(5.6, 10, -8, 0.8, 4, 16, '#4a3020'), box(-6, 9, 8.5, 12, 3, 0.8, '#4a3020'), box(-6.2, 19.2, -8, 12.4, 1, 16, '#6a4a34')]);
  MODELS.CHICKEN_WARM = recolor(MODELS.CHICKEN, '#c8783e');
  MODELS.CHICKEN_COLD = recolor(MODELS.CHICKEN, '#8a90a0', [box(-2.1, 9, 2.5, 4.2, 2, 1.6, '#e8eaee')]);
  var VAR_TYPES = { PIG: 1, COW: 1, CHICKEN: 1 };
  var COLD = /snowy|frozen|ice|taiga|grove|jagged|peaks|slopes|windswept|old_growth/, WARM = /desert|savanna|badlands|jungle|mangrove|warm/;
  function climate(bk) { return COLD.test(bk) ? 'cold' : WARM.test(bk) ? 'warm' : null; }
  WG.mobClimate = climate;

  // ---------------- バイオームごとの群れ ----------------
  var HERDS = {
    desert: [['RABBIT', 3]], snowy_plains: [['RABBIT', 3]], ice_spikes: [['RABBIT', 2]], snowy_slopes: [['GOAT', 3], ['RABBIT', 1]], grove: [['WOLF', 1], ['FOX', 1], ['RABBIT', 2]],
    jungle: [['CHICKEN', 3], ['OCELOT', 1], ['PARROT', 2]], bamboo_jungle: [['PANDA', 2], ['CHICKEN', 2], ['PARROT', 1]], sparse_jungle: [['CHICKEN', 3], ['OCELOT', 1]],
    swamp: [['FROG', 3], ['SLIME', 1]], mangrove_swamp: [['FROG', 4]], mushroom_fields: [['MUSHROOM_COW', 1]], meadow: [['DONKEY', 1], ['RABBIT', 2], ['SHEEP', 2]],
    cherry_grove: [['PIG', 2], ['RABBIT', 2], ['BEE', 1]], taiga: [['WOLF', 2], ['RABBIT', 2], ['FOX', 2]], old_growth_taiga: [['WOLF', 2], ['RABBIT', 2], ['FOX', 1]],
    badlands: [['ARMOR_ROLLER', 2]], eroded_badlands: [['ARMOR_ROLLER', 2]], wooded_badlands: [['ARMOR_ROLLER', 2], ['WOLF', 1]], savanna: [['HORSE', 2], ['DONKEY', 1], ['LLAMA', 2], ['ARMOR_ROLLER', 1]],
    windswept_hills: [['LLAMA', 2], ['SHEEP', 2]], jagged_peaks: [['GOAT', 3]], frozen_peaks: [['GOAT', 3]], dark_forest: [['SHEEP', 1], ['PIG', 1]], birch_forest: [['RABBIT', 1], ['PIG', 1]],
    flower_forest: [['RABBIT', 2], ['BEE', 1]], sunflower_plains: [['DONKEY', 1], ['HORSE', 1]]
  };
  var GROUND = {}; ['GRASS', 'SAND', 'SNOW_BLOCK', 'SNOW', 'PODZOL', 'COARSE_DIRT', 'MYCELIUM', 'MUD', 'MOSS_BLOCK', 'RED_SAND', 'TERRACOTTA', 'DIRT', 'STONE', 'GRAVEL', 'CALCITE', 'PACKED_ICE'].forEach(function (k) { if (B[k] != null) GROUND[B[k]] = 1; });
  WG.BIOME_HERDS = HERDS;
  var populate = Mobs.prototype.populate;
  Mobs.prototype.populate = function (cx, cz) {
    var wd = this.world, first = wd.dimKey === 'overworld' && wd.populated && !wd.populated.has(cx + ',' + cz);
    this._populating = first;
    try { populate.apply(this, arguments); } finally { this._populating = false; }
    if (!first || Math.random() >= 0.1) return;
    var c = wd.chunk(cx, cz); if (!c.hmap) return;
    var q0 = Math.floor(Math.random() * 256), bk = biomeKey(wd, (cx << 4) + (q0 & 15), (cz << 4) + (q0 >> 4)), list = HERDS[bk];
    if (!list) return;
    var tot = list.reduce(function (a, e) { return a + e[1]; }, 0), r = Math.random() * tot, type = list[0][0];
    for (var i = 0; i < list.length; i++) { if (r < list[i][1]) { type = list[i][0]; break; } r -= list[i][1]; }
    if (!TYPES[type]) return;
    var n = 2 + Math.floor(Math.random() * 3), bl = c.blocks;
    if (type === 'SWAMP_SLIME' || type === 'SLIME') n = 1;
    for (var k = 0; k < n * 4 && n > 0; k++) {
      var q = Math.floor(Math.random() * 256), h = c.hmap[q], top = bl[((h - wd.minY) << 8) | q], above = bl[((h + 1 - wd.minY) << 8) | q];
      if (!GROUND[top] || (above !== 0 && WG.blockKind(above) !== 'plant')) continue;
      this.spawn(type, (cx << 4) + (q & 15) + 0.5, h + 1, (cz << 4) + (q >> 4) + 0.5); n--;
    }
  };

  // ---------------- 生まれるとき：色違い・キノコ島の敵・ふつうの群れの置きかえ ----------------
  var spawn = Mobs.prototype.spawn;
  Mobs.prototype.spawn = function (type, x, y, z) {
    var wd = this.world, bk = wd.dimKey === 'overworld' ? biomeKey(wd, x, z) : null;
    // キノコ島の地上には敵が出ない（自然にわくときだけ）
    if (this._natural && bk === 'mushroom_fields' && TYPES[type] && TYPES[type].hostile && y > 50) return null;
    // ふつうの家畜の群れ：キノコ島ではキノコ牛に
    if (this._populating && bk === 'mushroom_fields' && VAR_TYPES[type]) type = 'MUSHROOM_COW';
    var m = spawn.apply(this, [type].concat(Array.prototype.slice.call(arguments, 1)));
    if (m && VAR_TYPES[m.type] && bk && m.variant == null) { var cl = climate(bk); if (cl) m.variant = cl; }
    return m;
  };
  var spawnTick = Mobs.prototype.spawnTick;
  Mobs.prototype.spawnTick = function () { this._natural = true; try { return spawnTick.apply(this, arguments); } finally { this._natural = false; } };
  // 子は親と同じ色違い
  var breed = Mobs.prototype.breed;
  Mobs.prototype.breed = function (a, b) {
    var c = breed.apply(this, arguments);
    if (c && c !== a && VAR_TYPES[a.type]) c.variant = Math.random() < 0.5 ? (a.variant || null) : (b.variant || null);
    return c;
  };

  // ---------------- 描く：色違いの見た目で ----------------
  var draw = Mobs.prototype.draw;
  Mobs.prototype.draw = function (bt, a, cube) {
    var all = this.list, arrows = this.arrows, groups = {}, plain = [];
    all.forEach(function (m) { if (m.variant && VAR_TYPES[m.type]) (groups[m.type + '_' + m.variant.toUpperCase()] = groups[m.type + '_' + m.variant.toUpperCase()] || []).push(m); else plain.push(m); });
    var keys = Object.keys(groups);
    if (!keys.length) return draw.apply(this, arguments);
    try {
      this.arrows = [];
      var self = this;
      keys.forEach(function (vk) {
        var type = vk.replace(/_(WARM|COLD)$/, ''), orig = MODELS[type];
        if (!MODELS[vk]) { plain = plain.concat(groups[vk]); return; }
        MODELS[type] = MODELS[vk];
        try { self.list = groups[vk]; draw.call(self, bt, a, cube); } finally { MODELS[type] = orig; }
      });
      this.list = plain; this.arrows = arrows;
      return draw.call(this, bt, a, cube);
    } finally { this.list = all; this.arrows = arrows; }
  };

  // ---------------- 色違いの卵 ----------------
  ITEMS.BLUE_EGG = Object.assign({}, ITEMS.EGG, { key: 'BLUE_EGG', name: '青い卵', throwColor: '#a8c8e0', color: '#a8c8e0' });
  ITEMS.BROWN_EGG = Object.assign({}, ITEMS.EGG, { key: 'BROWN_EGG', name: '茶色の卵', throwColor: '#c08a5a', color: '#c08a5a' });
  // ケーキとパンプキンパイは、どの卵でも作れる
  Craft.GROUPS.EGGS = ['EGG', 'BLUE_EGG', 'BROWN_EGG'];
  Craft.SHAPED.forEach(function (r) { Object.keys(r[1]).forEach(function (k) { if (r[1][k] === 'EGG') r[1][k] = 'EGGS'; }); });
  Craft.SHAPELESS.forEach(function (r) { r[0] = r[0].map(function (k) { return k === 'EGG' ? 'EGGS' : k; }); });
  WG.EGG_OF = { cold: 'BLUE_EGG', warm: 'BROWN_EGG' };
  if (Game) {
    // 鶏が産んだ卵を、色違いの卵に替える
    var spawnItem = Game.prototype.spawnItem;
    Game.prototype.spawnItem = function (key) {
      if (key === 'EGG' && this._layingHen && this._layingHen.variant) arguments[0] = WG.EGG_OF[this._layingHen.variant];
      return spawnItem.apply(this, arguments);
    };
    var splash = Game.prototype.splash;
    Game.prototype.splash = function (t) {
      if (t.key !== 'BLUE_EGG' && t.key !== 'BROWN_EGG') return splash.apply(this, arguments);
      this.puff(t.x, t.y, t.z, t.key === 'BLUE_EGG' ? [168, 200, 224] : [192, 138, 90], 8, 0.15);
      if (Math.random() < 1 / 8) { var c = this.mobs.spawn('CHICKEN', t.x, Math.floor(t.y) + 0.1, t.z); if (c) { c.baby = 24000; c.variant = t.key === 'BLUE_EGG' ? 'cold' : 'warm'; } }
    };
  }

  // ---------------- 毎刻：卵を産む鶏の印・岸へ泳ぐ ----------------
  var tick = Mobs.prototype.tick;
  Mobs.prototype.tick = function () {
    var g = this.game, wd = this.world, t = g.tickCount || 0;
    // 色違いの鶏が卵を産むときに印を付ける（js/items2.js の卵を産む所は 1 刻ずつ数える）
    var hens = this.list.filter(function (m) { return m.type === 'CHICKEN' && m.variant && !m.baby && m.eggT === 1; });
    var hen = hens[0] || null;
    if (hen) g._layingHen = hen;
    var r;
    try { r = tick.apply(this, arguments); } finally { g._layingHen = null; }
    this.list.forEach(function (m) {
      var T = TYPES[m.type];
      if (m.dead || !T || T.swims || T.swimOk || T.flies || T.vehicle || m.pinned || m.rider || m.leash) return;
      var bx = Math.floor(m.x), bz = Math.floor(m.z), inW = WG.isWater(wd.block(bx, Math.floor(m.y + 0.3), bz));
      if (!inW) { m.shore = null; return; }
      // 水面まで浮く
      if (WG.isWater(wd.block(bx, Math.floor(m.y + (T.h || 1) * 0.6), bz))) m.vy = Math.max(m.vy, 0.06);
      // 岸を探す（1 秒ごと）：水の上に乾いた地面がある所
      if (!m.shore || t % 20 === (m.age % 20)) {
        var best = null, bd = 1e9, y0 = Math.floor(m.y);
        for (var dz = -10; dz <= 10; dz += 2) for (var dx = -10; dx <= 10; dx += 2) {
          for (var dy = 2; dy >= -2; dy--) {
            var id = wd.block(bx + dx, y0 + dy, bz + dz), up = wd.block(bx + dx, y0 + dy + 1, bz + dz);
            if (WG.COLLIDE[id] >= 1 && !WG.FLUID[id] && !WG.COLLIDE[up] && !WG.FLUID[up]) { var d = dx * dx + dz * dz; if (d < bd) { bd = d; best = [bx + dx + 0.5, bz + dz + 0.5]; } break; }
          }
        }
        m.shore = best;
      }
      if (m.shore) {
        var sx = m.shore[0] - m.x, sz = m.shore[1] - m.z, sd = Math.hypot(sx, sz) || 1, sp = Math.max(0.05, (T.speed || 0.05) * 0.9);
        m.vx += (sx / sd * sp - m.vx) * 0.2; m.vz += (sz / sd * sp - m.vz) * 0.2; m.yaw = Math.atan2(sx, sz);
        if (m.collided) m.vy = Math.max(m.vy, 0.3);   // 岸に着いたら上がる
      }
    });
    return r;
  };
})(typeof window !== 'undefined' ? window : globalThis);
