// ネザーの住人（ロードマップ 第 22 段階）
// ・ゾンビ化した豚人：ネザーの荒地に群れでいて、ふだんは襲ってこない。1 体を叩くと、まわり 20 ブロックの仲間がいっしょに怒る（30 秒ほどで静まる）。
//   地上のネザーポータルからも、ときどき出てくる。地上に出た豚人は 15 秒でゾンビ化し、雷に打たれた豚もゾンビ化した豚人になる。
// ・溶岩渡りに鞍を付け、歪んだキノコ付きの棒で行き先を決める（js/creatures.js の乗るところ）
// ・豚人は地面に落ちた金インゴットを拾って、物々交換をする（交換の品は js/creatures.js の重み付きの一覧）
(function (G) {
  'use strict';
  var WG = G.WG = G.WG || {};
  var B = WG.B, ITEMS = WG.ITEMS, Craft = WG.Craft, Game = WG.Game, Mobs = WG.Mobs, TYPES = WG.MOB_TYPES, MODELS = WG.MOB_MODELS;
  if (!Mobs || !TYPES || !MODELS) return;
  function hex(c) { return [parseInt(c.substr(1, 2), 16), parseInt(c.substr(3, 2), 16), parseInt(c.substr(5, 2), 16)]; }
  function box(x, y, z, w, h, d, c, sw) { return { o: [x, y, z], s: [w, h, d], c: hex(c), sw: sw || null }; }

  // ---------------- 見た目：豚人の体を、ところどころ肉が落ちて骨が見える色に ----------------
  var ZC = ['#5e4a3c', '#5e4a3c', '#7a6450', '#c69488', '#c69488', '#d0a094', null, null, '#c08478', '#c08478', '#c08478', '#c8a040', '#e8c040'];
  MODELS.ZOMBIE_PIGLIN = (MODELS.PIGLIN || []).map(function (p, i) {
    var q = Object.assign({}, p); q.o = p.o.slice(); q.s = p.s.slice();
    if (ZC[i]) q.c = hex(ZC[i]);
    return q;
  }).concat([
    box(-4.2, 26, -2, 0.4, 4, 4, '#e8e0cc'), box(-4.2, 25, -3, 0.4, 2, 2, '#e8e0cc'),          // 頭の左に見える頭蓋骨
    box(-2, 17, 2.05, 4, 0.6, 0.3, '#e8e0cc'), box(-2, 19, 2.05, 4, 0.6, 0.3, '#e8e0cc'), box(-2, 21, 2.05, 4, 0.6, 0.3, '#e8e0cc'),   // あばら
    box(4.05, 16, -1, 0.3, 4, 2, '#7a9a5a'), box(-8.05, 19, 0, 0.3, 3, 2, '#7a9a5a'), box(1, 29, 4.05, 2, 2, 0.3, '#7a9a5a')           // 腐った所
  ]);
  TYPES.ZOMBIE_PIGLIN = { name: 'ゾンビ化した豚人', w: 0.6, h: 1.95, hp: 20, speed: 0.08, neutral: true, despawn: true, range: 16, dmg: 5, fireproof: true,
    food: [], drops: [['ROTTEN_FLESH', 0, 1], ['GOLD_NUGGET', 0, 1]], rare: ['GOLD_INGOT'], rareP: 0.025 };
  if (WG.MOB_ORDER.indexOf('ZOMBIE_PIGLIN') < 0) WG.MOB_ORDER.push('ZOMBIE_PIGLIN');
  ITEMS.SPAWN_EGG_ZOMBIE_PIGLIN = { key: 'SPAWN_EGG_ZOMBIE_PIGLIN', name: 'ゾンビ化した豚人のスポーンエッグ', block: -1, max: 64, shape: 'lump', color: '#c69488', egg: 'ZOMBIE_PIGLIN' };

  // ---------------- 歪んだキノコ付きの棒 ----------------
  ITEMS.WARPED_FUNGUS_ON_A_STICK = { key: 'WARPED_FUNGUS_ON_A_STICK', name: '歪んだキノコ付きの棒', block: -1, max: 1, dur: 100, shape: 'stick', color: '#2a8a7a' };
  Craft.SHAPELESS.push([['FISHING_ROD', 'WARPED_FUNGUS'], 'WARPED_FUNGUS_ON_A_STICK', 1]);

  // ---------------- 群れで怒る・静まる ----------------
  var hurt = Mobs.prototype.hurt;
  Mobs.prototype.hurt = function (m, amount, from) {
    var g = this.game;
    // 雷に打たれた豚は、ゾンビ化した豚人に
    if (g && g._bolt && m.type === 'PIG' && !m.dead) { this._convert = this._convert || []; this._convert.push([m, 'ZOMBIE_PIGLIN']); return false; }
    var r = hurt.apply(this, arguments);
    if (r && from && m.type === 'ZOMBIE_PIGLIN') {
      var t = (g.tickCount || 0);
      this.list.forEach(function (o) {
        if (o.type === 'ZOMBIE_PIGLIN' && !o.dead && Math.hypot(o.x - m.x, o.z - m.z) < 20 && Math.abs(o.y - m.y) < 10) { o.angry = true; o.angerUntil = t + 400 + Math.floor(Math.random() * 400); }
      });
    }
    return r;
  };
  if (Game && Game.prototype.lightningNear) {
    var bolt = Game.prototype.lightningNear;
    Game.prototype.lightningNear = function () { this._bolt = true; try { return bolt.apply(this, arguments); } finally { this._bolt = false; } };
  }

  var tick = Mobs.prototype.tick;
  Mobs.prototype.tick = function () {
    var r = tick.apply(this, arguments), g = this.game, wd = this.world, self = this, t = g.tickCount || 0, conv = this._convert || [];
    this._convert = null;
    this.list.forEach(function (m) {
      if (m.dead) return;
      if (m.type === 'ZOMBIE_PIGLIN' && m.angry && m.angerUntil && t > m.angerUntil) { m.angry = false; m.angerUntil = 0; }
      // 地上（ネザー以外）の豚人は 15 秒でゾンビ化
      if ((m.type === 'PIGLIN' || m.type === 'PIGLIN_BRUTE') && wd.dimKey !== 'nether') {
        m.zomb = (m.zomb || 0) + 1;
        if (m.zomb % 10 === 0 && g.puff) g.puff(m.x, m.y + 1.6, m.z, [140, 170, 110], 2, 0.3);
        if (m.zomb > 300) conv.push([m, 'ZOMBIE_PIGLIN']);
      }
      // 豚人は落ちている金インゴットを拾って、交換を始める
      if (m.type === 'PIGLIN' && !m.angry && !(m.barter > 0) && g.entities && t % 5 === 0) {
        for (var i = 0; i < g.entities.length; i++) {
          var e = g.entities[i];
          if (e.key === 'GOLD_INGOT' && !(e.delay > 0) && Math.hypot(e.x - m.x, e.z - m.z) < 1.4 && Math.abs(e.y - m.y) < 1.5) {
            if (--e.n <= 0) g.entities.splice(i, 1);
            m.barter = 120; break;
          }
          if (e.key === 'GOLD_INGOT' && Math.hypot(e.x - m.x, e.z - m.z) < 8) { m.ai.tx = e.x; m.ai.tz = e.z; }
        }
      }
    });
    if (conv.length) {
      conv.forEach(function (c) {
        var m = c[0]; if (m.dead) return;
        m.dead = 1; m.silentDeath = true;
        self._swap = true; var n2 = self.spawn(c[1], m.x, m.y, m.z); self._swap = false;
        if (n2) { n2.yaw = n2.pyaw = m.yaw; if (g.puff) g.puff(m.x, m.y + 1, m.z, [120, 160, 90], 14, 0.6); }
      });
      this.list = this.list.filter(function (m) { return !m.silentDeath; });
    }
    // 地上のネザーポータルから、ときどきゾンビ化した豚人が出る（近くに 3 体まで）
    if (wd.dimKey === 'overworld' && wd.portals && wd.portals.length && t % 200 === 7 && (WG.difficultyOf ? WG.difficultyOf(g) : 'normal') !== 'peaceful' && Math.random() < 0.35) {
      var w = g.walker, pt = wd.portals[Math.floor(Math.random() * wd.portals.length)];
      if (pt && Math.hypot(pt.x - w.pos[0], pt.z - w.pos[2]) < 64 && this.list.filter(function (m) { return m.type === 'ZOMBIE_PIGLIN' && Math.hypot(m.x - pt.x, m.z - pt.z) < 16; }).length < 3) {
        for (var dy = 0; dy > -4; dy--) {
          var y = pt.y + dy;
          if (WG.COLLIDE[wd.block(pt.x, y - 1, pt.z)] >= 1 && !WG.COLLIDE[wd.block(pt.x, y, pt.z)]) { this.spawn('ZOMBIE_PIGLIN', pt.x + 0.5, y, pt.z + 0.5); break; }
        }
      }
    }
    return r;
  };

  // ---------------- ネザーでの出かた：荒地（ネザーラックの上）に 2〜4 体の群れ ----------------
  var spawnTick = Mobs.prototype.spawnTick;
  Mobs.prototype.spawnTick = function () {
    var r = spawnTick.apply(this, arguments), g = this.game, wd = this.world, w = g.walker;
    if (wd.dimKey !== 'nether' || (g.tickCount || 0) % 40 !== 13 || Math.random() > 0.3) return r;
    if (this.list.filter(function (m) { return m.type === 'ZOMBIE_PIGLIN'; }).length >= 8) return r;
    var a = Math.random() * Math.PI * 2, d = 18 + Math.random() * 22, x = Math.floor(w.pos[0] + Math.cos(a) * d), z = Math.floor(w.pos[2] + Math.sin(a) * d);
    for (var y = Math.floor(w.pos[1]) + 12; y > w.pos[1] - 24; y--) {
      if (wd.block(x, y - 1, z) === B.NETHERRACK && wd.block(x, y, z) === B.AIR && wd.block(x, y + 1, z) === B.AIR) {
        var n = 2 + Math.floor(Math.random() * 3);
        for (var i = 0; i < n; i++) this.spawn('ZOMBIE_PIGLIN', x + 0.5 + (i % 2), y, z + 0.5 + (i >> 1));
        break;
      }
    }
    return r;
  };
})(typeof window !== 'undefined' ? window : globalThis);
