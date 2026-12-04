// 乗り物の騒ぎ（ロードマップ 第 36 段階）
// ・オウムガイ：暖かい海・ふつうの海にすむ。フグを与えるとなつき（3 回に 1 回）、鞍を付けると水の中で乗れる。
//   見ている向きへ泳ぎ（上下にも）、スペースで突進。乗っている間は息が続く。オウムガイの鎧（銅・鉄・金・ダイヤモンド・ネザライト）を着せられる
// ・ゾンビオウムガイ：溺れたゾンビが乗って、水の中を追いかけてくる
// ・ゾンビ騎兵：平原のゾンビがときどき、ゾンビ馬に乗って槍を構えて現れる
// ・ゾンビラクダ：砂漠の砂漠のゾンビがときどき、ゾンビラクダに乗って現れる。後ろには干からびた骸骨が乗る
// ・干からびた骸骨：砂漠の骸骨。当たると「弱化」になる矢を撃つ
// ・ネザライトの馬鎧：ダイヤモンドの馬鎧を鍛冶台でネザライトインゴットと合わせる
(function (G) {
  'use strict';
  var WG = G.WG = G.WG || {};
  var B = WG.B, ITEMS = WG.ITEMS, Craft = WG.Craft, Game = WG.Game, Mobs = WG.Mobs, TYPES = WG.MOB_TYPES, MODELS = WG.MOB_MODELS;
  if (!Game || !Mobs) return;
  function hex(c) { return [parseInt(c.substr(1, 2), 16), parseInt(c.substr(3, 2), 16), parseInt(c.substr(5, 2), 16)]; }
  function box(x, y, z, w, h, d, c, sw, extra) { var b = { o: [x, y, z], s: [w, h, d], c: hex(c), sw: sw || null }; for (var k in extra || {}) b[k] = extra[k]; return b; }
  function lum(c) { return c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11; }
  function recolor(parts, main, keepDark) {
    var base = Math.max(1, Math.max.apply(null, parts.map(function (p) { return lum(p.c); })) * 0.8), m = hex(main);
    return parts.map(function (p) {
      var q = Object.assign({}, p), l = lum(p.c);
      if (keepDark && l < 40) return q;
      var k = Math.min(1.35, l / base);
      q.c = [Math.min(255, m[0] * k), Math.min(255, m[1] * k), Math.min(255, m[2] * k)];
      return q;
    });
  }
  function T(k, o) {
    TYPES[k] = Object.assign({ food: [], drops: [] }, o);
    if (WG.MOB_ORDER && WG.MOB_ORDER.indexOf(k) < 0) WG.MOB_ORDER.push(k);
    ITEMS['SPAWN_EGG_' + k] = { key: 'SPAWN_EGG_' + k, name: o.name + 'のスポーンエッグ', block: -1, max: 64, shape: 'lump', color: '#888888', egg: k };
  }
  var EYE = '#1f1d1c';
  function biomeKey(wd, x, z) {
    if (!wd.biomeAt) return '';
    var k0 = WG.BIOMES[wd.biomeAt(Math.floor(x), Math.floor(z))].key;
    return ((WG.BIOME_PARENT && WG.BIOME_PARENT[k0]) || k0) + ' ' + k0;
  }

  // ---------------- 見た目 ----------------
  // オウムガイ：縞の入った巻き貝の殻と、前に垂れる触手。殻の後ろは渦を巻く
  var shell = function (c1, c2, flesh, tent) {
    var p = [box(-4, 3, -7, 8, 11, 11, c1), box(-3.5, 5, -9, 7, 7, 2, c1), box(-2.5, 6.5, -9.6, 5, 4, 0.6, c2), box(-1, 7.8, -9.9, 2, 1.4, 0.4, c1),
      box(-3, 14, -5, 6, 0.6, 8, c1)];
    [-5.5, -2.5, 0.5].forEach(function (z) {
      p.push(box(-4.2, 4, z, 0.4, 9.5, 1.4, c2), box(3.8, 4, z, 0.4, 9.5, 1.4, c2), box(-3, 13.9, z, 6, 0.4, 1.4, c2));
    });
    p.push(box(-3.5, 3, 4, 7, 7, 2.5, flesh), box(-3, 9.6, 4, 6, 1.4, 2.6, c1),
      box(-3.7, 7.4, 4.6, 0.3, 1.2, 1.2, EYE), box(3.4, 7.4, 4.6, 0.3, 1.2, 1.2, EYE), box(-3.71, 7.8, 5.1, 0.3, 0.5, 0.5, '#f0f0e8'), box(3.41, 7.8, 5.1, 0.3, 0.5, 0.5, '#f0f0e8'));
    [[-3, 'T1'], [-1.6, 'T2'], [-0.2, 'T1'], [1.2, 'T2'], [2.4, 'T1']].forEach(function (t, i) {
      p.push(box(t[0], 2.2 + (i % 2) * 0.8, 6, 0.9, 0.9, 5 + (i % 3), tent, t[1]));
    });
    p.push(box(-3.6, 14.2, -5, 7.2, 1.2, 7, '#6a3e22', null, { saddle: true }), box(-4.3, 10, -2.5, 8.6, 4.4, 1.2, '#3a2a1e', null, { saddle: true }));
    return p;
  };
  MODELS.NAUTILUS = shell('#efe4d0', '#c86a3a', '#b08070', '#c8988a');
  MODELS.ZOMBIE_NAUTILUS = shell('#8a9a7a', '#4a5a42', '#6a3a3a', '#7a8a6a').concat([box(-4.3, 6, -1, 0.5, 3, 3, '#5a2a2a'), box(3.9, 9, -5, 0.5, 2.5, 2.5, '#5a2a2a'), box(-1.5, 14.1, 0, 3, 0.5, 2, '#d8d4c0')]);
  // オウムガイの鎧：殻に重ねる板
  var NARMOR = { COPPER_NAUTILUS_ARMOR: ['銅のオウムガイの鎧', 4, '#c4714f'], IRON_NAUTILUS_ARMOR: ['鉄のオウムガイの鎧', 5, '#c8cace'], GOLDEN_NAUTILUS_ARMOR: ['金のオウムガイの鎧', 7, '#e8c440'],
    DIAMOND_NAUTILUS_ARMOR: ['ダイヤモンドのオウムガイの鎧', 11, '#56d2c8'], NETHERITE_NAUTILUS_ARMOR: ['ネザライトのオウムガイの鎧', 15, '#4a4246'] };
  Object.keys(NARMOR).forEach(function (k) {
    var on = function (m) { return m.narmor === k; }, c = NARMOR[k][2], dk = '#' + hex(c).map(function (v) { return ('0' + Math.floor(v * 0.7).toString(16)).slice(-2); }).join('');
    [MODELS.NAUTILUS].forEach(function (P) {
      P.push(box(-4.5, 4.5, -6.5, 9, 10, 9, c, null, { only: on }), box(-4.6, 4.4, -2.6, 9.2, 10.2, 1, dk, { only: on }), box(-4.6, 4.4, 0.6, 9.2, 10.2, 1, dk, { only: on }),
        box(-3.8, 9.8, 3.8, 7.6, 1.6, 3, c, { only: on }));
    });
  });
  // 干からびた骸骨：日に焼けた骨と、頭と腰の布
  if (MODELS.SKELETON) MODELS.PARCHED_SKELETON = recolor(MODELS.SKELETON, '#d8c8a0', true).concat([box(-4.3, 29.5, -4.3, 8.6, 2.9, 8.6, '#a8865a'), box(-4.4, 31.5, -4.4, 8.8, 1, 8.8, '#8a6a44'), box(-4.3, 24, -4.4, 8.6, 5.5, 1.2, '#a8865a'),
    box(-4.2, 20, -1.3, 8.4, 4, 2.6, '#9a7a50'), box(-4.2, 12, -1.3, 8.4, 3, 2.6, '#8a6a44'), box(-1, 9, -1.2, 2, 3, 0.4, '#8a6a44')]);
  // ゾンビラクダ：くすんだ毛と、腐って骨の見える脇腹
  if (MODELS.CAMEL) MODELS.ZOMBIE_CAMEL = recolor(MODELS.CAMEL, '#8c8a62', true).concat([box(-6.2, 22, -6, 0.4, 6, 8, '#5a3a32'), box(-6.3, 23, -5, 0.4, 1, 6, '#d8d2bc'), box(-6.3, 25, -5, 0.4, 1, 6, '#d8d2bc'),
    box(5.8, 21, 2, 0.4, 5, 6, '#5a3a32'), box(5.9, 22, 3, 0.4, 1, 4, '#d8d2bc'), box(-3.2, 40, 18, 6.4, 3, 4, '#7a8a62'), box(-3.25, 41, 21.9, 1, 1, 0.3, '#b8d070'), box(2.25, 41, 21.9, 1, 1, 0.3, '#b8d070')]);
  // ネザライトの馬鎧
  if (MODELS.HORSE) (function () {
    var k = 'NETHERITE_HORSE_ARMOR', on = function (m) { return m.harmor === k; }, c = '#4a4246', dk = '#2e2a2c';
    MODELS.HORSE.push(box(-5.5, 12.5, -9, 11, 9, 17, c, null, { only: on }), box(-5.6, 12.4, 2.5, 11.2, 9.2, 1, dk, null, { only: on }), box(-3.4, 18, 8.6, 6.8, 10, 6.8, c, null, { only: on }),
      box(-3.4, 28.1, 12.6, 6.8, 2.2, 9.6, c, null, { only: on }), box(-0.6, 29.6, 12.8, 1.2, 1.4, 9, '#8a5a4a', null, { only: on }));
  })();

  // ---------------- 種類 ----------------
  T('NAUTILUS', { name: 'オウムガイ', w: 0.875, h: 0.95, hp: 15, speed: 0.06, swims: true, rideable: true, tameWith: ['PUFFERFISH'], seat: 0.95, nautilus: true, drops: [['NAUTILUS_SHELL', 0, 1]] });
  T('ZOMBIE_NAUTILUS', { name: 'ゾンビオウムガイ', w: 0.875, h: 0.95, hp: 15, speed: 0.07, swims: true, rideable: true, seat: 0.95, nautilus: true, drops: [['ROTTEN_FLESH', 0, 2]], rare: ['NAUTILUS_SHELL'], rareP: 0.1 });
  if (TYPES.CAMEL) T('ZOMBIE_CAMEL', Object.assign({}, TYPES.CAMEL, { name: 'ゾンビラクダ', breeds: false, food: [], breed: null, hp: 32, drops: [['ROTTEN_FLESH', 0, 2]] }));
  if (TYPES.SKELETON) T('PARCHED_SKELETON', { name: '干からびた骸骨', w: 0.6, h: 1.99, hp: 20, speed: 0.1, hostile: true, range: 16, burns: true, ai: 'ranged', shot: 'bolt', cd: 50, keep: [5, 12], arrowEffect: 'WEAKNESS', drops: [['BONE', 0, 2], ['ARROW', 0, 2]] });

  // ---------------- アイテム ----------------
  Object.keys(NARMOR).forEach(function (k) { ITEMS[k] = { key: k, name: NARMOR[k][0], block: -1, max: 1, shape: 'lump', color: NARMOR[k][2], nautilusArmor: NARMOR[k][1] }; });
  [['COPPER', 'COPPER_INGOT'], ['IRON', 'IRON_INGOT'], ['GOLDEN', 'GOLD_INGOT'], ['DIAMOND', 'DIAMOND']].forEach(function (m) {
    Craft.SHAPED.push([['M M', 'MSM', 'MMM'], { M: m[1], S: 'NAUTILUS_SHELL' }, m[0] + '_NAUTILUS_ARMOR', 1]);
  });
  ITEMS.NETHERITE_HORSE_ARMOR = { key: 'NETHERITE_HORSE_ARMOR', name: 'ネザライトの馬鎧', block: -1, max: 1, shape: 'lump', color: '#4a4246', horseArmor: 15 };
  var fireproof = WG.FIREPROOF_ITEM;
  if (fireproof) WG.FIREPROOF_ITEM = function (key) { return fireproof(key) || /^NETHERITE_/.test(key); };

  // ---------------- 生まれるとき ----------------
  WG.MOUNT36_CHANCE = { horseman: 0.04, camel: 0.06, znautilus: 0.12, parched: 0.8 };
  var spawn = Mobs.prototype.spawn;
  Mobs.prototype.spawn = function (type, x, y, z) {
    var wd = this.world, args = Array.prototype.slice.call(arguments, 1), C = WG.MOUNT36_CHANCE;
    if (this._m36) return spawn.apply(this, arguments);
    var bk = wd.dimKey === 'overworld' ? biomeKey(wd, x, z) : '';
    if (type === 'SKELETON' && /desert/.test(bk) && Math.random() < C.parched) type = 'PARCHED_SKELETON';
    var m = spawn.apply(this, [type].concat(args));
    if (!m || !bk) return m;
    this._m36 = true;
    try {
      // ゾンビ騎兵（平原・ヒマワリ平原・草地）：ゾンビ馬と、槍
      if (type === 'ZOMBIE' && /plains|meadow/.test(bk) && !m.mount && !m.baby && Math.random() < C.horseman) {
        var h = spawn.call(this, 'ZOMBIE_HORSE', x, y, z);
        if (h) { h.jockey = true; h.raised = true; m.mount = h; m.spear = m.spear || ['IRON', 'STONE', 'COPPER', 'IRON', 'GOLDEN'][Math.floor(Math.random() * 5)]; }
      }
      // ゾンビラクダ（砂漠）：前に砂漠のゾンビ、後ろに干からびた骸骨
      if (type === 'HUSK' && /desert/.test(bk) && !m.mount && !m.baby && Math.random() < C.camel && TYPES.ZOMBIE_CAMEL) {
        var c = spawn.call(this, 'ZOMBIE_CAMEL', x, y, z);
        if (c) { c.jockey = true; c.raised = true; m.mount = c; m.seat = 'front'; var p = spawn.call(this, 'PARCHED_SKELETON', x, y, z); if (p) { p.mount = c; p.seat = 'back'; } }
      }
      // ゾンビオウムガイ（海）：溺れたゾンビが乗る
      if (type === 'DROWNED' && /ocean/.test(bk) && !m.mount && Math.random() < C.znautilus) {
        var n = spawn.call(this, 'ZOMBIE_NAUTILUS', x, y, z);
        if (n) { n.raised = true; m.mount = n; }
      }
    } finally { this._m36 = false; }
    return m;
  };
  // 海の群れ：はじめて読み込んだ海のチャンクに、ときどきオウムガイ
  var populate = Mobs.prototype.populate;
  if (populate) Mobs.prototype.populate = function (cx, cz) {
    var wd = this.world, first = wd.dimKey === 'overworld' && wd.populated && !wd.populated.has(cx + ',' + cz);
    var r = populate.apply(this, arguments);
    if (!first || !wd.biomeAt) return r;
    var x = (cx << 4) + 8, z = (cz << 4) + 8, bk = biomeKey(wd, x, z);
    if (/ocean/.test(bk) && !/frozen|cold/.test(bk) && Math.random() < 0.035) {
      var top = 0, bot = 0;
      for (var y = 62; y > 20; y--) { if (WG.isWater(wd.block(x, y, z))) { if (!top) top = y; bot = y; } else if (top) break; }
      if (top - bot >= 4) for (var k = 1 + Math.floor(Math.random() * 2); k > 0; k--) this.spawn('NAUTILUS', x + (Math.random() - 0.5) * 3, Math.floor((top + bot) / 2), z + (Math.random() - 0.5) * 3);
    }
    return r;
  };

  // ---------------- 動き ----------------
  function swimTo(m, tx, ty, tz, sp, k) { var dx = tx - m.x, dy = ty - m.y, dz = tz - m.z, d = Math.hypot(dx, dy, dz) || 1; m.vx += (dx / d * sp - m.vx) * k; m.vy += (dy / d * sp - m.vy) * k; m.vz += (dz / d * sp - m.vz) * k; if (Math.hypot(m.vx, m.vz) > 0.01) m.yaw = Math.atan2(m.vx, m.vz); }
  function inWater(wd, m) { return WG.isWater(wd.block(Math.floor(m.x), Math.floor(m.y + 0.4), Math.floor(m.z))); }
  function riders(list, m) { return list.filter(function (q) { return q.mount === m && !q.dead; }); }
  var special = Mobs.prototype.special;
  Mobs.prototype.special = function (m, T2, dist, dx, dy, dz) {
    var g = this.game, w = g.walker, wd = this.world, ai = m.ai, surv = g.mode === 'survival' && !g.dead;
    // ---- オウムガイに乗る：見ている向きへ泳ぐ、スペースで突進 ----
    if (T2.nautilus && g.riding === m) {
      if (!m.saddled) return 'done';
      var c = m.ctrl || {}, wet = inWater(wd, m), cp = Math.cos(w.pitch || 0);
      var fx = -Math.sin(w.yaw) * cp, fy = Math.sin(w.pitch || 0), fz = -Math.cos(w.yaw) * cp, rx = Math.cos(w.yaw), rz = -Math.sin(w.yaw);
      var f = c.f || 0, s = (c.s || 0) * 0.5, sp = wet ? 0.2 : 0.035;
      var tx = (fx * f + rx * s) * sp, ty = wet ? fy * f * sp : m.vy, tz = (fz * f + rz * s) * sp;
      m.vx += (tx - m.vx) * 0.3; m.vz += (tz - m.vz) * 0.3; if (wet) m.vy += (ty - m.vy) * 0.3;
      if (Math.hypot(m.vx, m.vz) > 0.01) m.yaw = Math.atan2(m.vx, m.vz);
      if (ai.dashCd > 0) ai.dashCd--;
      var space = !!(w.keys && w.keys.Space);
      if (space && !ai.spaceWas && wet && !(ai.dashCd > 0)) {
        m.vx += fx * 0.75; m.vy += fy * 0.75; m.vz += fz * 0.75; ai.dashCd = 40;
        for (var i = 0; i < 14; i++) g.particles.push({ x: m.x - fx * 0.6 + (Math.random() - 0.5) * 0.6, y: m.y + 0.5 + (Math.random() - 0.5) * 0.6, z: m.z - fz * 0.6 + (Math.random() - 0.5) * 0.6, vx: -fx * 0.05, vy: 0.03, vz: -fz * 0.05, life: 14 + (Math.random() * 8 | 0), c: [214, 236, 250] });
        if (WG.Sound) WG.Sound.play('splash', m.x, m.y, m.z);
      }
      ai.spaceWas = space;
      g.air = 300;   // 乗っている間は息が続く
      return 'done';
    }
    // ---- 乗っている敵の攻撃（乗り物の上から） ----
    if (m.mount && !m.mount.dead && T2.hostile && surv && Math.abs(dy) < 3) {
      if (ai.cd > 0) ai.cd--;
      else if (T2.ai === 'ranged' && dist < 16 && this.shoot) { m.yaw = Math.atan2(dx, dz); this.shoot(m, T2); ai.cd = 40 + Math.floor(Math.random() * 20); }
      else if (T2.ai !== 'ranged' && dist < 2.4) { g.hurtPlayer(3, m.x, m.z); ai.cd = 20; ai.swing = 8; }
    }
    // ---- ゾンビオウムガイ：乗っている溺れたゾンビと一緒に、水の中を追う ----
    if (m.type === 'ZOMBIE_NAUTILUS' && g.riding !== m) {
      if (riders(this.list, m).length && surv && dist < 24 && inWater(wd, m)) {
        var e = w.eye || w.pos;
        swimTo(m, e[0], Math.min(e[1] - 1.2, 62), e[2], 0.11, 0.15);
        return 'done';
      }
    }
    // ---- 野生のオウムガイ：ゆっくり泳ぎまわる ----
    if (T2.nautilus && !inWater(wd, m)) return null;
    if (T2.nautilus && !(g.riding === m)) {
      if (!ai.goal || ai.timer-- <= 0 || Math.hypot(ai.goal[0] - m.x, ai.goal[2] - m.z) < 1) {
        var a = Math.random() * Math.PI * 2; ai.goal = [m.x + Math.cos(a) * 8, m.y + (Math.random() - 0.5) * 3, m.z + Math.sin(a) * 8]; ai.timer = 80;
        if (!WG.isWater(wd.block(Math.floor(ai.goal[0]), Math.floor(ai.goal[1]), Math.floor(ai.goal[2])))) ai.goal = [m.x, m.y - 1, m.z];
      }
      swimTo(m, ai.goal[0], ai.goal[1], ai.goal[2], T2.speed, 0.05);
      return 'done';
    }
    return special.apply(this, arguments);
  };

  // 乗っている者の座る位置（ラクダは前と後ろ）。乗り手がいなくなった乗り物は、遠ければ消える
  var mtick = Mobs.prototype.tick;
  Mobs.prototype.tick = function () {
    var r = mtick.apply(this, arguments), self = this, g = this.game, p = g.walker.pos;
    this.list.forEach(function (m) {
      if (m.dead || !m.mount || m.mount.dead) return;
      var mt = m.mount, sy = Math.sin(mt.yaw), cy = Math.cos(mt.yaw);
      if (mt.type === 'ZOMBIE_CAMEL' || mt.type === 'CAMEL') {
        var off = m.seat === 'back' ? -0.55 : m.seat === 'front' ? 0.35 : 0;
        m.x = mt.x + sy * off; m.z = mt.z + cy * off; m.y = mt.y + 1.55; m.yaw = mt.yaw;
      } else if (TYPES[mt.type] && TYPES[mt.type].nautilus) { m.y = mt.y + 0.7; m.yaw = mt.yaw; }
      else if (mt.type === 'ZOMBIE_HORSE') m.yaw = mt.yaw;
    });
    for (var i = this.list.length - 1; i >= 0; i--) {
      var m = this.list[i];
      if (!m.raised || m.dead || m.tame || m.rider || m.saddled) continue;
      if (riders(this.list, m).length) continue;
      if (Math.hypot(m.x - p[0], m.z - p[2]) > 64) this.list.splice(i, 1);
    }
    void self;
    return r;
  };

  // ---------------- 使う：なつける・鞍・鎧 ----------------
  var use = Game.prototype.use;
  Game.prototype.use = function () {
    var mt = this.mobs.target && this.mobs.target.mob, held = this.inv.held(), it = held && ITEMS[held.key], surv = this.mode === 'survival', self = this, w = this.walker;
    var done = function () { self.mouseR = self.clickR = false; };
    if (mt && !mt.dead && !this.spectator) {
      var T2 = TYPES[mt.type], shift = w.keys && (w.keys.ShiftLeft || w.keys.ShiftRight);
      if (mt.type === 'NAUTILUS') {
        if (it && it.key === 'SADDLE' && !mt.tame) { if (this.ui && this.ui.toast) this.ui.toast('まだなついていません（フグを与えます）'); done(); return; }
        if (it && it.nautilusArmor && mt.tame && !mt.narmor) { mt.narmor = held.key; if (surv) this.inv.take(this.inv.sel, 1); if (WG.Sound) WG.Sound.play('place', mt.x, mt.y, mt.z, 'metal'); done(); return; }
        if (!held && shift && mt.narmor) { this.spawnItem(mt.narmor, 1, mt.x, mt.y + 1, mt.z, 0.1, 10); mt.narmor = null; done(); return; }
      }
      // ゾンビ馬・ゾンビラクダは、乗っている敵がいる間は乗れない
      if ((mt.jockey || mt.type === 'ZOMBIE_NAUTILUS') && riders(this.mobs.list, mt).length) { done(); return; }
      void T2;
    }
    return use.apply(this, arguments);
  };
  // オウムガイの鎧は、受けるダメージを減らす（馬鎧と同じ式）
  var hurt = Mobs.prototype.hurt;
  Mobs.prototype.hurt = function (m, dmg) {
    if (m && m.narmor && ITEMS[m.narmor]) { var a = Array.prototype.slice.call(arguments); a[1] = dmg * (1 - ITEMS[m.narmor].nautilusArmor * 0.04); return hurt.apply(this, a); }
    return hurt.apply(this, arguments);
  };
  var die = Mobs.prototype.die;
  Mobs.prototype.die = function (m) {
    if (m && m.narmor && this.game && this.game.spawnItem) { this.game.spawnItem(m.narmor, 1, m.x, m.y + 0.5, m.z, 0.1, 10); m.narmor = null; }
    return die.apply(this, arguments);
  };
})(typeof window !== 'undefined' ? window : globalThis);
