// 空の友だち（ロードマップ 第 26 段階）
// ・乾いた泣き霊（ブロック）：泣き霊の涙 8 個とソウルサンドで作る。水に触れていると 4 段階でふくらみ、子どもの笑い霊が生まれる
// ・笑い霊（ハッピーガストにあたる、おだやかな空飛ぶ生き物）：子どもは近くの人について回り、20 分で大人に。雪玉で体力が戻る。
//   大人にハーネスを付けて乗ると、見ている向き（上下も）へ飛ぶ。ジャンプで上がる。雪玉を持っている人にはついてくる
// ・矢細工台：火打石 2 個と板 4 枚。村人の矢師の仕事場で、矢師と取引できる
(function (G) {
  'use strict';
  var WG = G.WG = G.WG || {};
  var B = WG.B, ITEMS = WG.ITEMS, Craft = WG.Craft, Game = WG.Game, Mobs = WG.Mobs, TYPES = WG.MOB_TYPES, MODELS = WG.MOB_MODELS;
  if (!Mobs || !TYPES || !MODELS) return;
  function hex(c) { return [parseInt(c.substr(1, 2), 16), parseInt(c.substr(3, 2), 16), parseInt(c.substr(5, 2), 16)]; }
  function box(x, y, z, w, h, d, c, sw, extra) { var b = { o: [x, y, z], s: [w, h, d], c: hex(c), sw: sw || null }; for (var k in extra || {}) b[k] = extra[k]; return b; }
  function k3(x, y, z) { return x + ',' + y + ',' + z; }
  function store(wd) { return wd.driedGhasts || (wd.driedGhasts = new Map()); }

  // ---------------- アイテムとブロック ----------------
  for (var s = 0; s <= 3; s++) ITEMS['DRIED_GHAST_' + s] = { key: 'DRIED_GHAST_' + s, name: '乾いた泣き霊', block: B['DRIED_GHAST_' + s], max: 64, hardness: 0, drop: 'DRIED_GHAST', dropMin: 1, dropMax: 1, dropChance: 1 };
  ITEMS.DRIED_GHAST = Object.assign({}, ITEMS.DRIED_GHAST_0, { key: 'DRIED_GHAST' });
  ITEMS.FLETCHING_TABLE = { key: 'FLETCHING_TABLE', name: '矢細工台', block: B.FLETCHING_TABLE, max: 64, hardness: 2.5, drop: 'FLETCHING_TABLE', dropMin: 1, dropMax: 1, dropChance: 1, tool: 'axe', needTier: null };
  ITEMS.HARNESS = { key: 'HARNESS', name: 'ハーネス', block: -1, max: 1, shape: 'lump', color: '#e8e4dc' };
  Craft.SHAPED.push([['TTT', 'TST', 'TTT'], { T: 'GHAST_TEAR', S: 'SOUL_SAND' }, 'DRIED_GHAST', 1],
    [['LLL', 'GWG'], { L: 'LEATHER', G: 'GLASS', W: 'WHITE_WOOL' }, 'HARNESS', 1],
    [['FF', 'PP', 'PP'], { F: 'FLINT', P: 'PLANKS' }, 'FLETCHING_TABLE', 1]);
  Craft.FUEL.FLETCHING_TABLE = 300;
  if (WG.PLACEABLE) { for (var pi = WG.PLACEABLE.length - 1; pi >= 0; pi--) if (/^DRIED_GHAST_\d$/.test(WG.PLACEABLE[pi])) WG.PLACEABLE.splice(pi, 1); WG.PLACEABLE.push('DRIED_GHAST'); }

  // 矢師（矢細工台が仕事場）
  if (WG.VILLAGER_PROFS) {
    var E = 'EMERALD';
    WG.VILLAGER_PROFS.FLETCHER = ['矢師', '#c8a870', '#6a8a3a', [[['STICK', 32], null, [E, 1]], [['FLINT', 26], null, [E, 1]], [['STRING', 14], null, [E, 1]],
      [[E, 1], null, ['ARROW', 16]], [[E, 2], null, ['BOW', 1]], [[E, 3], null, ['CROSSBOW', 1]], [[E, 2], ['ARROW', 5], ['SPECTRAL_ARROW', 5]]]];
    if (WG.VILLAGER_PROF_KEYS && WG.VILLAGER_PROF_KEYS.indexOf('FLETCHER') < 0) WG.VILLAGER_PROF_KEYS.push('FLETCHER');
  }

  // ---------------- 笑い霊 ----------------
  MODELS.HAPPY_GHAST = [box(-8, 8, -8, 16, 16, 16, '#f6f4f0'),
    box(-5, 16, 8, 3, 3, 0.3, '#2a2a30'), box(2, 16, 8, 3, 3, 0.3, '#2a2a30'), box(-4.5, 17.5, 8.05, 1, 1, 0.3, '#ffffff'), box(2.5, 17.5, 8.05, 1, 1, 0.3, '#ffffff'),
    box(-2, 12.5, 8, 4, 1, 0.3, '#3a3a40'), box(-7, 13.5, 8.05, 2, 1.5, 0.3, '#f0b0b8'), box(5, 13.5, 8.05, 2, 1.5, 0.3, '#f0b0b8'),
    box(-8.3, 20, -8.3, 16.6, 4.4, 16.6, '#d8d4cc', null, { only: function (m) { return !!m.harness; } }),
    box(-2, 24.3, -6, 4, 1, 12, '#8a5a3a', null, { only: function (m) { return !!m.harness; } }),
    box(-8.4, 14, -2, 0.4, 6, 4, '#6a9ac8', null, { only: function (m) { return !!m.harness; } }), box(8, 14, -2, 0.4, 6, 4, '#6a9ac8', null, { only: function (m) { return !!m.harness; } })
  ].concat([[-6, -6], [-1, -6], [4, -6], [-6, -1], [4, -1], [-6, 4], [-1, 4], [4, 4], [-1, -1]].map(function (p, i) { return box(p[0], 0, p[1], 2, 8, 2, '#ecebe8', i % 2 ? 'T1' : 'T2'); }));
  TYPES.HAPPY_GHAST = { name: '笑い霊', w: 4, h: 4, hp: 20, speed: 0.05, flies: true, noFall: true, scale: 4, seat: 4.2, food: ['SNOWBALL'], drops: [] };
  if (WG.MOB_ORDER.indexOf('HAPPY_GHAST') < 0) WG.MOB_ORDER.push('HAPPY_GHAST');
  ITEMS.SPAWN_EGG_HAPPY_GHAST = { key: 'SPAWN_EGG_HAPPY_GHAST', name: '笑い霊のスポーンエッグ', block: -1, max: 64, shape: 'lump', color: '#f6f4f0', egg: 'HAPPY_GHAST' };

  function groundBelow(wd, x, y, z) { for (var k = 0; k < 24; k++) if (WG.COLLIDE[wd.block(Math.floor(x), Math.floor(y) - k, Math.floor(z))] >= 1 || WG.FLUID[wd.block(Math.floor(x), Math.floor(y) - k, Math.floor(z))]) return Math.floor(y) - k + 1; return Math.floor(y) - 24; }
  var special = Mobs.prototype.special;
  Mobs.prototype.special = function (m, T, dist, dx, dy, dz) {
    if (m.type !== 'HAPPY_GHAST') return special.apply(this, arguments);
    var g = this.game, w = g.walker, wd = this.world, ai = m.ai;
    // 乗っている人が見ている向きへ飛ぶ
    if (g.riding === m && m.harness && !m.baby) {
      var kk = w.keys || {}, f = (kk.KeyW ? 1 : 0) - (kk.KeyS ? 1 : 0), sp = 0.18, cp = Math.cos(w.pitch || 0);   // 操作はキーから直接（乗り物の操作の受け渡しを待たない）
      var vx = -Math.sin(w.yaw) * cp * f, vy = Math.sin(w.pitch || 0) * f + (w.keys && w.keys.Space ? 0.6 : 0), vz = -Math.cos(w.yaw) * cp * f;
      m.vx += (vx * sp - m.vx) * 0.15; m.vy += (vy * sp - m.vy) * 0.15; m.vz += (vz * sp - m.vz) * 0.15;
      m.yaw = Math.atan2(-Math.sin(w.yaw), -Math.cos(w.yaw));
      return 'done';
    }
    // 子ども、または雪玉を持った人には、ついていく（少し上に浮かんで）
    var held = g.inv && g.inv.held && g.inv.held(), lure = held && held.key === 'SNOWBALL';
    if ((m.baby > 0 || lure) && dist < 16 && !g.dead) {
      var p = w.pos, d3 = Math.hypot(dx, dy, dz);
      if (d3 > 5) { var k = 0.06; m.vx += (dx / d3 * 0.12 - m.vx) * k; m.vy += ((p[1] + 2.5 - m.y) * 0.05 - m.vy) * k * 2; m.vz += (dz / d3 * 0.12 - m.vz) * k; }
      else { m.vx *= 0.9; m.vy *= 0.9; m.vz *= 0.9; }
      m.yaw = Math.atan2(dx, dz);
      return 'done';
    }
    // ふだん：地面から 3〜6 ブロック上を、ゆっくりただよう
    if (!(ai.timer > 0) || ai.tx == null) { var a = Math.random() * Math.PI * 2; ai.tx = m.x + Math.cos(a) * 8; ai.tz = m.z + Math.sin(a) * 8; ai.timer = 120 + Math.floor(Math.random() * 160); }
    ai.timer--;
    var gy = (m.age % 20 === 0 || m.groundY == null) ? (m.groundY = groundBelow(wd, m.x, m.y, m.z)) : m.groundY, want = gy + 4 + Math.sin(m.age * 0.02) * 1.5;
    var tx = ai.tx - m.x, tz = ai.tz - m.z, td = Math.hypot(tx, tz) || 1;
    m.vx += (tx / td * 0.04 - m.vx) * 0.05; m.vz += (tz / td * 0.04 - m.vz) * 0.05; m.vy += ((want - m.y) * 0.02 - m.vy) * 0.1;
    m.yaw = Math.atan2(m.vx, m.vz);
    return 'done';
  };

  // ハーネスを付ける・乗る・雪玉で治す
  var use = Game.prototype.use;
  Game.prototype.use = function () {
    var mt = this.mobs.target && this.mobs.target.mob, held = this.inv.held(), surv = this.mode === 'survival';
    if (mt && !mt.dead && mt.type === 'HAPPY_GHAST') {
      if (held && held.key === 'HARNESS' && !mt.harness && !mt.baby) { mt.harness = true; if (surv) this.inv.take(this.inv.sel, 1); this.mouseR = this.clickR = false; return; }
      if (held && held.key === 'SNOWBALL' && mt.hp < (mt.maxHp || 20)) { mt.hp = Math.min(mt.maxHp || 20, mt.hp + 4); if (surv) this.inv.take(this.inv.sel, 1); if (this.puff) this.puff(mt.x, mt.y + 2, mt.z, [230, 80, 100], 6, 0.5); this.mouseR = this.clickR = false; return; }
      if (held && held.key === 'SHEARS' && mt.harness) { mt.harness = false; this.spawnItem('HARNESS', 1, mt.x, mt.y + 1, mt.z, 0.1, 10); this.mouseR = this.clickR = false; return; }
      if (mt.harness && !mt.baby && !this.riding) { this.mount(mt); this.mouseR = this.clickR = false; return; }
    }
    return use.apply(this, arguments);
  };

  // ---------------- 乾いた泣き霊：置く・水を吸ってふくらむ ----------------
  var place = Game.prototype.place;
  Game.prototype.place = function () {
    var w = this.walker, t = w.target, held = this.inv.held(), wd = this.world;
    if (!t || !held || held.key !== 'DRIED_GHAST') return place.apply(this, arguments);
    var x = t.px, y = t.py, z = t.pz, here = wd.block(x, y, z);
    if (here !== B.AIR && !WG.isWater(here)) return;
    wd.setBlock(x, y, z, B.DRIED_GHAST_0); store(wd).set(k3(x, y, z), { t: 0, wet: WG.isWater(here) });
    if (w.remesh) w.remesh(x, z);
    if (this.mode === 'survival') this.inv.take(this.inv.sel, 1);
  };
  function wet(wd, x, y, z, e) {
    if (e && e.wet) return true;   // 水の中に置いた
    return [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].some(function (d) { return WG.isWater(wd.block(x + d[0], y + d[1], z + d[2])); });
  }
  var tick = Mobs.prototype.tick;
  Mobs.prototype.tick = function () {
    var r = tick.apply(this, arguments), g = this.game, wd = this.world, t = g.tickCount || 0, self = this;
    if (t % 20 === 0 && wd.driedGhasts && wd.driedGhasts.size) {
      var gone = [];
      wd.driedGhasts.forEach(function (e, key) {
        var q = key.split(','), x = +q[0], y = +q[1], z = +q[2], id = wd.block(x, y, z), m = /^DRIED_GHAST_(\d)$/.exec(WG.BLOCKS[id] ? WG.BLOCKS[id].key : '');
        if (!m) { gone.push(key); return; }
        if (wd.hasChunk && !wd.hasChunk(x >> 4, z >> 4)) return;
        if (!wet(wd, x, y, z, e)) return;
        e.t += 20;
        var st = Math.min(4, Math.floor(e.t / 1200));
        if (st >= 4) {
          wd.setBlock(x, y, z, e.wet ? B.WATER : B.AIR); gone.push(key);
          var c = self.spawn('HAPPY_GHAST', x + 0.5, y + 0.2, z + 0.5); if (c) c.baby = 24000;
          if (g.puff) g.puff(x + 0.5, y + 0.5, z + 0.5, [246, 244, 240], 14, 0.5);
        } else if (st !== +m[1]) wd.setBlock(x, y, z, B['DRIED_GHAST_' + st]);
        if (st !== +m[1] && g.walker && g.walker.remesh) g.walker.remesh(x, z);
      });
      gone.forEach(function (k) { wd.driedGhasts.delete(k); });
    }
    return r;
  };
})(typeof window !== 'undefined' ? window : globalThis);
