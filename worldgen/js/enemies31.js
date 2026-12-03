// 敵のふるまい（ロードマップ 第 31 段階）
// ・ゾンビ（ハードのとき）：木のドアの向こうにプレイヤーがいると、ドアを叩き続けて壊す（約 12 秒）
// ・ゾンビの仲間（ゾンビ・ハスク・溺れゾンビ・ゾンビ村人）は、近くのカメの卵を踏みにいく
// ・骸骨の仲間はオオカミから逃げ、オオカミ（座っていないもの）は骸骨を追いかけて噛む
// ・ハゼゴケは猫とヤマネコから逃げる
// ・影の長足は、草・土・砂・花などのブロックを持ち上げて運び、しばらくして別の場所に置く（倒すと持っていたブロックを落とす）
// ・スライムは「スライムチャンク」（ワールドの種で決まる 10 個に 1 個のチャンク）の y 40 より下と、夜の沼（y 51〜69）にだけ出る
// ・ゲームルール mobGriefing を false にすると、ドア壊しとブロック運びは起きない
(function (G) {
  'use strict';
  var WG = G.WG = G.WG || {};
  var B = WG.B, Game = WG.Game, Mobs = WG.Mobs, TYPES = WG.MOB_TYPES, ITEMS = WG.ITEMS;
  if (!Game || !Mobs || !TYPES) return;
  if (WG.GAME_RULES && WG.GAME_RULES.mobGriefing == null) { WG.GAME_RULES.mobGriefing = true; if (WG.GAME_RULE_NAMES) WG.GAME_RULE_NAMES.mobGriefing = '敵がブロックを壊したり運んだりする'; }
  function keyOf(id) { return WG.BLOCKS[id] ? WG.BLOCKS[id].key : ''; }
  function k3(x, y, z) { return x + ',' + y + ',' + z; }
  function griefing(g) { return WG.gameRule ? WG.gameRule(g, 'mobGriefing') !== false : true; }
  function diff(g) { return WG.difficultyOf ? WG.difficultyOf(g) : 'normal'; }
  function remesh(g, x, z) { if (g.walker && g.walker.remesh) g.walker.remesh(x, z); }
  function sound(name, x, y, z, kind) { if (WG.Sound) WG.Sound.play(name, x, y, z, kind); }

  var ZOMBIES = { ZOMBIE: 1, HUSK: 1, DROWNED: 1, ZOMBIE_VILLAGER: 1 };
  var SKELETONS = { SKELETON: 1, STRAY: 1, DARK_SKELETON: 1, BOGGED: 1 };

  // ---------------- 木のドア ----------------
  var WOOD_DOOR = {};   // id → { base, closed, upper }
  WG.BLOCKS.forEach(function (b) {
    var m = /^(.+_DOOR)_([NESW])([CO])([LU])$/.exec(b.key);
    if (!m || /^IRON_|COPPER/.test(m[1])) return;
    WOOD_DOOR[b.id] = { base: m[1], closed: m[3] === 'C', upper: m[4] === 'U' };
  });
  WG.isWoodDoor = function (id) { return !!WOOD_DOOR[id]; };
  // ゾンビの前にある閉じた木のドア（プレイヤーのいる側）
  function doorAhead(wd, m, p) {
    var bx = Math.floor(m.x), by = Math.floor(m.y + 0.1), bz = Math.floor(m.z), best = null, bd = 1.6;
    for (var dz = -1; dz <= 1; dz++) for (var dx = -1; dx <= 1; dx++) {
      var x = bx + dx, z = bz + dz, d0 = WOOD_DOOR[wd.block(x, by, z)];
      if (!d0 || !d0.closed) continue;
      var cx = x + 0.5 - m.x, cz = z + 0.5 - m.z, d = Math.hypot(cx, cz);
      // ドアがプレイヤーの方向にある
      if (d < bd && (d < 0.75 || cx * (p[0] - m.x) + cz * (p[2] - m.z) > 0)) { bd = d; best = [x, by, z]; }   // 自分のいるマスのドアも
    }
    return best;
  }
  function breakDoor(g, wd, x, y, z) {
    var d0 = WOOD_DOOR[wd.block(x, y, z)]; if (!d0) return false;
    var y0 = d0.upper ? y - 1 : y;
    [y0, y0 + 1].forEach(function (yy) { if (WOOD_DOOR[wd.block(x, yy, z)]) wd.setBlock(x, yy, z, B.AIR); });
    remesh(g, x, z);
    if (g.puff) g.puff(x + 0.5, y0 + 1, z + 0.5, [150, 110, 70], 16, 0.6);
    sound('break', x + 0.5, y0 + 1, z + 0.5, 'wood');
    return true;
  }
  WG.zombieBreakDoor = breakDoor;

  // ---------------- 影の長足が運ぶブロック ----------------
  var LIFTABLE = {};
  ['GRASS', 'DIRT', 'COARSE_DIRT', 'PODZOL', 'MYCELIUM', 'SAND', 'RED_SAND', 'GRAVEL', 'CLAY', 'POPPY', 'DANDELION', 'BLUE_ORCHID', 'ALLIUM', 'AZURE_BLUET',
    'OXEYE_DAISY', 'CORNFLOWER', 'LILY_OF_THE_VALLEY', 'RED_TULIP', 'ORANGE_TULIP', 'WHITE_TULIP', 'PINK_TULIP', 'RED_MUSHROOM', 'BROWN_MUSHROOM',
    'PUMPKIN', 'CARVED_PUMPKIN', 'MELON', 'CACTUS', 'TNT', 'MUD', 'MOSS_BLOCK', 'ROOTED_DIRT'].forEach(function (k) { if (B[k] != null) LIFTABLE[B[k]] = 1; });
  WG.SHADOW_LIFTABLE = LIFTABLE;
  function solid(id) { return WG.COLLIDE[id] >= 1; }
  function isPlant(id) { return WG.blockKind && WG.blockKind(id) === 'plant'; }
  // 拾う：足元のまわり 2 ブロック以内の、上が空いているブロック
  function liftNear(g, wd, m) {
    var bx = Math.floor(m.x), by = Math.floor(m.y), bz = Math.floor(m.z);
    for (var n = 0; n < 12; n++) {
      var x = bx + Math.floor(Math.random() * 5) - 2, z = bz + Math.floor(Math.random() * 5) - 2, y = by + Math.floor(Math.random() * 3) - 1, id = wd.block(x, y, z);
      if (!LIFTABLE[id] || wd.block(x, y + 1, z) !== B.AIR && !isPlant(wd.block(x, y + 1, z))) continue;
      if (Math.abs(x + 0.5 - m.x) < 0.8 && Math.abs(z + 0.5 - m.z) < 0.8 && y < by) continue;   // 自分の足元は取らない
      if (isPlant(wd.block(x, y + 1, z))) wd.setBlock(x, y + 1, z, B.AIR);
      wd.setBlock(x, y, z, B.AIR); remesh(g, x, z);
      m.carryB = id;
      sound('pop', x + 0.5, y + 0.5, z + 0.5);
      return true;
    }
    return false;
  }
  // 置く：上が空いている固い地面の上
  function placeNear(g, wd, m) {
    var bx = Math.floor(m.x), by = Math.floor(m.y), bz = Math.floor(m.z), id = m.carryB, plant = isPlant(id);
    for (var n = 0; n < 12; n++) {
      var x = bx + Math.floor(Math.random() * 5) - 2, z = bz + Math.floor(Math.random() * 5) - 2, y = by + Math.floor(Math.random() * 3) - 1;
      if (wd.block(x, y, z) !== B.AIR || !solid(wd.block(x, y - 1, z)) || wd.block(x, y + 1, z) !== B.AIR) continue;
      if (Math.abs(x + 0.5 - m.x) < 0.9 && Math.abs(z + 0.5 - m.z) < 0.9) continue;   // 自分の立っている所には置かない
      if (plant && [B.GRASS, B.DIRT, B.PODZOL, B.MYCELIUM, B.MOSS_BLOCK].indexOf(wd.block(x, y - 1, z)) < 0) continue;
      wd.setBlock(x, y, z, id); remesh(g, x, z); m.carryB = null;
      sound('place', x + 0.5, y + 0.5, z + 0.5);
      return true;
    }
    return false;
  }
  WG.shadowLift = liftNear; WG.shadowPlace = placeNear;
  // ブロックを抱えているときは、腕を前に伸ばす
  var SM = WG.MOB_MODELS && WG.MOB_MODELS.SHADOW;
  if (SM && SM.length === 8) {
    var carrying = function (m) { return m.carryB != null; };
    [3, 4].forEach(function (i) {
      var arm = SM[i], fwd = { o: [arm.o[0], 38, -1], s: [2, 2, 13], c: arm.c.slice(), sw: null, only: carrying };
      arm.only = function (m) { return m.carryB == null; };
      SM.push(fwd);
    });
  }

  // ---------------- スライムチャンク ----------------
  WG.isSlimeChunk = function (seed, cx, cz) { return WG.hash(seed | 0, cx, 0, cz, 987) % 10 === 0; };
  function slimeOK(wd, x, y, z) {
    if (y < 40 && WG.isSlimeChunk(wd.seed, x >> 4, z >> 4)) return true;
    return false;
  }

  // ---------------- 動き ----------------
  function nearest(list, m, test, R) {
    var best = null, bd = R;
    for (var i = 0; i < list.length; i++) {
      var o = list[i]; if (o === m || o.dead || !test(o)) continue;
      var d = Math.hypot(o.x - m.x, o.z - m.z); if (d < bd && Math.abs(o.y - m.y) < 4) { bd = d; best = o; }
    }
    return best;
  }
  function away(m, o, T, k) { var dx = m.x - o.x, dz = m.z - o.z, d = Math.hypot(dx, dz) || 1; return { want: [m.x + dx / d * 6, m.z + dz / d * 6], speed: T.speed * k, chase: false }; }
  function eggNear(wd, m, R) {
    if (!wd.eggs || !wd.eggs.size) return null;
    var best = null, bd = R;
    wd.eggs.forEach(function (e, k) {
      if (e.kind !== 'turtle') return;
      var q = k.split(','), x = +q[0], y = +q[1], z = +q[2], d = Math.hypot(x + 0.5 - m.x, z + 0.5 - m.z);
      if (d < bd && Math.abs(y - m.y) < 4) { bd = d; best = [x, y, z]; }
    });
    return best;
  }
  function stomp(g, wd, x, y, z) {
    var m = /^TURTLE_EGG_(\d)_(\d)$/.exec(keyOf(wd.block(x, y, z))); if (!m) return false;
    var n = +m[1];
    wd.setBlock(x, y, z, n > 1 ? B['TURTLE_EGG_' + (n - 1) + '_' + m[2]] : B.AIR); remesh(g, x, z);
    if (g.puff) g.puff(x + 0.5, y + 0.2, z + 0.5, [232, 228, 200], 6, 0.3);
    sound('break', x + 0.5, y, z + 0.5, 'stone');
    if (n === 1 && wd.eggs) wd.eggs.delete(k3(x, y, z));
    return true;
  }
  var special = Mobs.prototype.special;
  Mobs.prototype.special = function (m, T, dist, dx, dy, dz) {
    var g = this.game, wd = this.world, list = this.list, t = g.tickCount || 0;
    // 骸骨はオオカミから逃げる
    if (SKELETONS[m.type]) {
      var wolf = nearest(list, m, function (o) { return o.type === 'WOLF' && !o.sit; }, 6);
      if (wolf) return away(m, wolf, T, 1.2);
    }
    // ハゼゴケは猫とヤマネコから逃げる
    if (m.type === 'BOMBER') {
      var cat = nearest(list, m, function (o) { return o.type === 'CAT' || o.type === 'OCELOT'; }, 6);
      if (cat) { m.ai.fuse = 0; m.fuse = 0; return away(m, cat, T, 1.5); }
    }
    // オオカミは骸骨を追いかけて噛む
    if (m.type === 'WOLF' && !m.sit && !m.baby && !(m.ai && m.ai.panic > 0)) {
      var sk = nearest(list, m, function (o) { return !!SKELETONS[o.type]; }, 12);
      if (sk) {
        var sd = Math.hypot(sk.x - m.x, sk.z - m.z);
        if (sd < 1.3 && (m.ai.bite = (m.ai.bite || 0) - 1) <= 0) { this.hurt(sk, m.tame ? 4 : 3, [m.x, m.z, 0.4]); m.ai.bite = 20; }
        return { want: [sk.x, sk.z], speed: T.speed * 2, chase: true };
      }
    }
    // ゾンビ：カメの卵を踏みにいく（プレイヤーを追っていないとき）
    if (ZOMBIES[m.type] && !(dist < 12 && g.mode === 'survival' && !g.dead)) {
      if (!m.eggT || t % 40 === m.age % 40) m.eggT = eggNear(wd, m, 12) || 0;
      if (m.eggT) {
        if (!(wd.eggs && wd.eggs.has(k3(m.eggT[0], m.eggT[1], m.eggT[2])))) m.eggT = 0;
        else {
          var ex = m.eggT[0] + 0.5, ez = m.eggT[2] + 0.5;
          if (Math.hypot(ex - m.x, ez - m.z) < 0.9) {   // 卵の上に乗って踏む（ときどき割れる）
            m.vx *= 0.3; m.vz *= 0.3; m.yaw = Math.atan2(ex - m.x, ez - m.z);
            if (t % 5 === 0 && Math.random() < 0.08) stomp(g, wd, m.eggT[0], m.eggT[1], m.eggT[2]);
            return 'done';
          }
          return { want: [ex, ez], speed: T.speed, chase: true };
        }
      }
    }
    return special.apply(this, arguments);
  };

  var tick = Mobs.prototype.tick;
  Mobs.prototype.tick = function () {
    var r = tick.apply(this, arguments), g = this.game, wd = this.world, p = g.walker && g.walker.pos, t = g.tickCount || 0, self = this;
    if (!p) return r;
    var grief = griefing(g), hard = diff(g) === 'hard';
    this.list.forEach(function (m) {
      if (m.dead || m.frozen) return;
      // ゾンビがドアを叩く
      if (ZOMBIES[m.type] && m.type !== 'DROWNED' && hard && grief && g.mode === 'survival' && !g.dead && !(m.baby > 0)) {
        var dist = Math.hypot(p[0] - m.x, p[2] - m.z), door = dist < 16 ? doorAhead(wd, m, p) : null;
        if (door && m.doorK !== k3(door[0], door[1], door[2])) { m.doorK = k3(door[0], door[1], door[2]); m.doorT = 0; }
        if (!door) { m.doorK = null; m.doorT = 0; }
        else {
          m.doorT++;
          m.yaw = Math.atan2(door[0] + 0.5 - m.x, door[2] + 0.5 - m.z); m.swing = 6;
          if (m.doorT % 20 === 0) { sound('hit', door[0] + 0.5, door[1] + 1, door[2] + 0.5, 'wood'); if (g.puff) g.puff(door[0] + 0.5, door[1] + 1, door[2] + 0.5, [150, 110, 70], 3, 0.3); }
          if (m.doorT >= 240) { breakDoor(g, wd, door[0], door[1], door[2]); m.doorT = 0; m.doorK = null; }
        }
      }
      // 影の長足：怒っていないとき、ときどきブロックを拾ったり置いたりする
      if (m.type === 'SHADOW' && !m.angry && grief && wd.dimKey !== 'end' && t % 20 === m.age % 20) {
        if (m.carryB == null) { if (Math.random() < 0.05) liftNear(g, wd, m); }
        else if (Math.random() < 0.0125) placeNear(g, wd, m);
      }
    });
    return r;
  };
  // 影の長足が倒れたら、持っていたブロックを落とす
  var die = Mobs.prototype.die;
  Mobs.prototype.die = function (m) {
    if (m.type === 'SHADOW' && m.carryB != null) {
      var key = keyOf(m.carryB); if (key === 'GRASS') key = ITEMS.GRASS ? 'GRASS' : 'DIRT';
      if (ITEMS[key]) this.game.spawnItem(key, 1, m.x, m.y + 1, m.z, 0.1, 10);
      m.carryB = null;
    }
    return die.apply(this, arguments);
  };

  // ---------------- スライムの出かた ----------------
  var spawnTick = Mobs.prototype.spawnTick;
  Mobs.prototype.spawnTick = function () {
    var before = this.list.slice(), wd = this.world;
    var r = spawnTick.apply(this, arguments);
    if (wd.dimKey !== 'overworld') return r;
    // ふつうの湧きで出たスライムは、スライムチャンクの地下でなければ取り消す
    var old = new Set(before), self = this;
    for (var i = this.list.length - 1; i >= 0; i--) {
      var m = this.list[i];
      if (m.type === 'SLIME' && !old.has(m) && !slimeOK(wd, Math.floor(m.x), Math.floor(m.y), Math.floor(m.z))) this.list.splice(i, 1);
    }
    this.spawnSlimes();
    return r;
  };
  Mobs.prototype.spawnSlimes = function () {
    var g = this.game, wd = this.world, w = g.walker, t = g.tickCount || 0;
    if (t % 20 !== 11 || !w || !w.pos) return;
    if (WG.gameRule && WG.gameRule(g, 'doMobSpawning') === false) return;
    if (diff(g) === 'peaceful') return;
    if (this.list.filter(function (m) { return m.type === 'SLIME'; }).length >= 6) return;
    var a = Math.random() * Math.PI * 2, rr = 24 + Math.random() * 24;
    var x = Math.floor(w.pos[0] + Math.cos(a) * rr), z = Math.floor(w.pos[2] + Math.sin(a) * rr), y0 = Math.floor(w.pos[1]);
    var sky = g.sky ? g.sky() : null, dark = sky ? sky.dark || 0 : 0;
    function stand(y) { return solid(wd.block(x, y - 1, z)) && !solid(wd.block(x, y, z)) && !solid(wd.block(x, y + 1, z)) && !WG.isWater(wd.block(x, y, z)) && !WG.isLava(wd.block(x, y, z)); }
    // 地下のスライムチャンク
    if (WG.isSlimeChunk(wd.seed, x >> 4, z >> 4) && Math.random() < 0.3) {
      for (var y = Math.min(39, y0 + 12), k = 0; k < 24; k++, y--) if (stand(y)) { this.spawn('SLIME', x + 0.5, y, z + 0.5); return; }
    }
    // 夜の沼
    if (dark > 8 && wd.biomeAt && /swamp/.test(WG.BIOMES[wd.biomeAt(x, z)].key) && Math.random() < 0.5) {
      for (var y2 = 69, k2 = 0; y2 >= 51; y2--, k2++) if (stand(y2)) {
        var lv = w.lightLevels(x + 0.5, y2, z + 0.5);
        if (lv[1] <= 7) this.spawn('SLIME', x + 0.5, y2, z + 0.5);
        return;
      }
    }
  };

  // ---------------- 描く：影の長足が抱えたブロック ----------------
  var drawExtra = Game.prototype.drawExtra;
  Game.prototype.drawExtra = function (solidArr, a, cube) {
    if (drawExtra) drawExtra.apply(this, arguments);
    if (!this.mobs || !cube) return;
    var w = this.walker, p = w.pos;
    this.mobs.list.forEach(function (m) {
      if (m.type !== 'SHADOW' || m.carryB == null || m.dead) return;
      if (Math.abs(m.x - p[0]) > 64 || Math.abs(m.z - p[2]) > 64) return;
      var x = m.px != null ? m.px + (m.x - m.px) * a : m.x, y = m.py != null ? m.py + (m.y - m.py) * a : m.y, z = m.pz != null ? m.pz + (m.z - m.pz) * a : m.z;
      var fx = Math.sin(m.yaw || 0), fz = Math.cos(m.yaw || 0), id = m.carryB;
      var cx = x + fx * 0.6, cy = y + 1.86, cz = z + fz * 0.6, lt = w.lightLevels(cx, cy + 0.25, cz);
      cube(solidArr, cx, cy, cz, 0.5, 0, function (fc) { return WG.atlasTile(id, fc); }, function () { return [255, 255, 255]; }, lt);
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
