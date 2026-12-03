// 銅の時代（ロードマップ 第 28 段階）
// ・銅の道具と防具（js/items.js の素材表に「銅」を足した。石より少し強く、鉄より弱い）
// ・銅の粒（インゴット 1 個 ↔ 9 個）、銅のたいまつ（緑の炎）・銅のランタン・銅の格子・銅の鎖
// ・銅のチェスト：ふつうのチェストと同じように使える。銅のゴーレムが中身を運ぶ
// ・棚：品物を 3 つまで飾れる。手に持った物を置き、素手で右クリックすると取り出す。壊すと中身が落ちる
// ・銅のゴーレム：銅ブロックの上にくり抜いたカボチャを置くと生まれ、銅ブロックは銅のチェストになる。
//   銅のチェストから品物（16 個まで）を取り、近くのふつうのチェスト（同じ品物が入っているものを先に）へ運んで仕分ける
(function (G) {
  'use strict';
  var WG = G.WG = G.WG || {};
  var B = WG.B, ITEMS = WG.ITEMS, Craft = WG.Craft, Game = WG.Game, Mobs = WG.Mobs, TYPES = WG.MOB_TYPES, MODELS = WG.MOB_MODELS;
  if (!Game || !Mobs) return;
  var DIRS = ['N', 'E', 'S', 'W'], OPP = { N: 'S', S: 'N', E: 'W', W: 'E' }, NV = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] }, RIGHT = { N: [-1, 0], S: [1, 0], E: [0, -1], W: [0, 1] };
  function keyOf(id) { return WG.BLOCKS[id] ? WG.BLOCKS[id].key : ''; }
  function k3(x, y, z) { return x + ',' + y + ',' + z; }
  function remesh(g, x, z) { if (g.walker && g.walker.remesh) g.walker.remesh(x, z); }
  function blockItem(key, hardness, drop, tool) {
    ITEMS[key] = { key: key, name: WG.blockName(B[key]), block: B[key], max: 64, hardness: hardness, drop: drop === undefined ? key : drop, dropMin: 1, dropMax: 1, dropChance: 1 };
    if (tool) { ITEMS[key].tool = tool; ITEMS[key].needTier = 0; }
    return ITEMS[key];
  }
  function shelfDir(id) { var m = /^SHELF_([NESW])$/.exec(keyOf(id)); return m ? m[1] : null; }

  // ---------------- アイテム ----------------
  ITEMS.COPPER_NUGGET = { key: 'COPPER_NUGGET', name: '銅の粒', block: -1, max: 64, shape: 'nugget', color: '#c4714f' };
  blockItem('COPPER_TORCH', 0); DIRS.forEach(function (d) { blockItem('COPPER_WALL_TORCH_' + d, 0, 'COPPER_TORCH'); blockItem('SHELF_' + d, 2, 'SHELF', 'axe'); });
  blockItem('COPPER_LANTERN', 3.5, 'COPPER_LANTERN', 'pickaxe'); blockItem('COPPER_BARS', 5, 'COPPER_BARS', 'pickaxe'); blockItem('COPPER_CHAIN', 5, 'COPPER_CHAIN', 'pickaxe');
  blockItem('COPPER_CHEST', 3, 'COPPER_CHEST', 'axe');
  ITEMS.SHELF = Object.assign({}, ITEMS.SHELF_N, { key: 'SHELF', name: '棚', shelf: true });
  if (WG.PLACEABLE) {
    for (var pi = WG.PLACEABLE.length - 1; pi >= 0; pi--) if (/^SHELF_[NESW]$|^COPPER_WALL_TORCH_/.test(WG.PLACEABLE[pi])) WG.PLACEABLE.splice(pi, 1);
    WG.PLACEABLE.push('SHELF');
  }

  // ---------------- レシピ ----------------
  Craft.SHAPED.push([['###', '###', '###'], { '#': 'COPPER_NUGGET' }, 'COPPER_INGOT', 1],
    [['N', 'C', 'S'], { N: 'COPPER_NUGGET', C: 'COALS', S: 'STICK' }, 'COPPER_TORCH', 4],
    [['NNN', 'NTN', 'NNN'], { N: 'COPPER_NUGGET', T: 'COPPER_TORCH' }, 'COPPER_LANTERN', 1],
    [['###', '###'], { '#': 'COPPER_INGOT' }, 'COPPER_BARS', 16],
    [['N', 'I', 'N'], { N: 'COPPER_NUGGET', I: 'COPPER_INGOT' }, 'COPPER_CHAIN', 1],
    [['III', 'ICI', 'III'], { I: 'COPPER_INGOT', C: 'CHEST' }, 'COPPER_CHEST', 1],
    [['LLL', '   ', 'LLL'], { L: 'LOGS' }, 'SHELF', 6]);
  Craft.SHAPELESS.push([['COPPER_INGOT'], 'COPPER_NUGGET', 9]);
  Craft.FUEL.SHELF = 300;
  // 銅の道具・防具をかまどで溶かすと銅の粒
  ['SWORD', 'PICKAXE', 'AXE', 'SHOVEL', 'HOE', 'HELMET', 'CHESTPLATE', 'LEGGINGS', 'BOOTS'].forEach(function (p) { Craft.SMELT['COPPER_' + p] = 'COPPER_NUGGET'; });

  // 銅のチェストは、ふつうのチェストと同じように開く
  var isChest = WG.isChest;
  WG.isChest = function (id) { return id === B.COPPER_CHEST || isChest(id); };
  function copperChests(wd) { return wd.copperChests || (wd.copperChests = new Set()); }
  function shelves(wd) { return wd.shelves || (wd.shelves = new Map()); }

  // ---------------- 置く：銅のたいまつ（床と壁）・棚（こちら向き）・チェストの場所を覚える ----------------
  var place = Game.prototype.place;
  Game.prototype.place = function () {
    var w = this.walker, t = w.target, held = this.inv.held(), wd = this.world, surv = this.mode === 'survival', self = this;
    if (!t || !held) return place.apply(this, arguments);
    var x = t.px, y = t.py, z = t.pz, free = wd.block(x, y, z) === B.AIR;
    var used = function (id) { wd.setBlock(x, y, z, id); if (surv) self.inv.take(self.inv.sel, 1); remesh(self, x, z); if (WG.Sound) WG.Sound.play('place', x + 0.5, y + 0.5, z + 0.5); };
    if (held.key === 'COPPER_TORCH') {
      if (!free) return;
      if (y === t.y + 1 && WG.COLLIDE[wd.block(x, y - 1, z)] >= 1) used(B.COPPER_TORCH);
      else if (y === t.y && WG.COLLIDE[t.id] >= 1) { var dx = x - t.x, dz = z - t.z; used(B['COPPER_WALL_TORCH_' + (dx === 1 ? 'E' : dx === -1 ? 'W' : dz === 1 ? 'S' : 'N')]); }
      return;
    }
    if (held.key === 'SHELF') { if (free) used(B['SHELF_' + OPP[this.facing()]]); return; }
    var r = place.apply(this, arguments);
    if (held.key === 'COPPER_CHEST' && wd.block(x, y, z) === B.COPPER_CHEST) { copperChests(wd).add(k3(x, y, z)); if (!wd.chests.has(k3(x, y, z))) wd.chests.set(k3(x, y, z), new Array(27).fill(null)); }
    return r;
  };

  // ---------------- 棚：飾る・取り出す ----------------
  var use = Game.prototype.use;
  Game.prototype.use = function () {
    var t = this.walker.target, wd = this.world, sd = t && shelfDir(t.id);
    if (!sd || this.walker.keys && (this.walker.keys.ShiftLeft || this.walker.keys.ShiftRight)) return use.apply(this, arguments);
    var key = k3(t.x, t.y, t.z), slots = shelves(wd).get(key) || [null, null, null], held = this.inv.held(), surv = this.mode === 'survival';
    var i = slots.indexOf(null);
    void surv;
    if (held && i >= 0) { slots[i] = Object.assign({}, held); this.inv.slots[this.inv.sel] = null; }
    else if (held && i < 0) { var out = slots[0]; slots[0] = Object.assign({}, held); this.inv.slots[this.inv.sel] = out; }   // いっぱいなら左の品物と入れかえ
    else if (!held) { for (var j = 2; j >= 0; j--) if (slots[j]) { this.inv.slots[this.inv.sel] = slots[j]; slots[j] = null; break; } }
    shelves(wd).set(key, slots); this.inv.changed();
    if (WG.Sound) WG.Sound.play('place', t.x + 0.5, t.y + 0.5, t.z + 0.5);
    this.mouseR = this.clickR = false;
  };
  // 壊すと中身が落ちる。銅のチェストの場所を忘れる
  WG.dropShelf = function (wd, x, y, z) {
    if (!wd.shelves || !wd.shelves.has(k3(x, y, z))) return;
    var g = WG.curGame, sl = wd.shelves.get(k3(x, y, z)); wd.shelves.delete(k3(x, y, z));
    if (g && g.world === wd) sl.forEach(function (s) { if (s) g.spawnItem(s.key, s.n, x + 0.5, y + 0.5, z + 0.5, 0.1, 10, s.dmg, s.ench); });
  };
  var setBlock = WG.World && WG.World.prototype.setBlock;
  if (setBlock) WG.World.prototype.setBlock = function (x, y, z, id) {
    var was = this.block(x, y, z), r = setBlock.apply(this, arguments);
    if (was !== id) {
      if (was === B.COPPER_CHEST && this.copperChests) this.copperChests.delete(k3(x, y, z));
      if (shelfDir(was) && !shelfDir(id)) WG.dropShelf(this, x, y, z);
    }
    return r;
  };
  // 描く：棚の品物（前の面に 3 つ並べる）
  var drawExtra = Game.prototype.drawExtra;
  Game.prototype.drawExtra = function (solid, a, cube) {
    if (drawExtra) drawExtra.apply(this, arguments);
    var wd = this.world, w = this.walker, p = w.pos;
    if (!wd.shelves || !wd.shelves.size || !WG.quad3d) return;
    wd.shelves.forEach(function (sl, k) {
      var q = k.split(',').map(Number);
      if (Math.abs(q[0] - p[0]) > 48 || Math.abs(q[2] - p[2]) > 48) return;
      var d = shelfDir(wd.block(q[0], q[1], q[2])); if (!d) return;
      var n = NV[d], R = RIGHT[d], lt = w.lightLevels(q[0] + 0.5 + n[0] * 0.8, q[1] + 0.5, q[2] + 0.5 + n[1] * 0.8);
      sl.forEach(function (s, i) {
        if (!s) return;
        var it = ITEMS[s.key], off = (i - 1) * 0.31, cx = q[0] + 0.5 + n[0] * 0.53 + R[0] * off, cz = q[2] + 0.5 + n[1] * 0.53 + R[1] * off, cy = q[1] + 0.36, h = 0.14;
        if (it && it.block >= 0 && cube) { cube(solid, cx, cy - 0.05, cz, 0.22, 0, function (fc) { return WG.atlasTile(it.block, fc); }, function () { return [255, 255, 255]; }, lt); return; }
        var tile = WG.itemTile ? WG.itemTile(s.key) : null; if (tile == null) return;
        WG.quad3d(solid, [[cx - R[0] * h, cy + h, cz - R[1] * h], [cx + R[0] * h, cy + h, cz + R[1] * h], [cx + R[0] * h, cy - h, cz + R[1] * h], [cx - R[0] * h, cy - h, cz - R[1] * h]], tile, [255, 255, 255], lt);
      });
    });
  };

  // ---------------- 銅のゴーレム ----------------
  function hex(c) { return [parseInt(c.substr(1, 2), 16), parseInt(c.substr(3, 2), 16), parseInt(c.substr(5, 2), 16)]; }
  function box(x, y, z, w, h, d, c, sw, extra) { var b = { o: [x, y, z], s: [w, h, d], c: hex(c), sw: sw || null }; for (var kk in extra || {}) b[kk] = extra[kk]; return b; }
  if (MODELS && TYPES) {
    MODELS.COPPER_GOLEM = [box(-2.5, 0, -1.5, 2.5, 5, 3, '#b8643e', 'L1'), box(0, 0, -1.5, 2.5, 5, 3, '#b8643e', 'L2'),
      box(-3, 5, -2, 6, 5, 4, '#c87048'), box(-4.5, 5.5, -1.5, 1.5, 5, 3, '#b8643e', 'A'), box(3, 5.5, -1.5, 1.5, 5, 3, '#b8643e', 'A'),
      box(-4, 10, -3.5, 8, 6, 7, '#d07a50'), box(-2.5, 12.5, 3.5, 1.8, 1.8, 0.3, '#2a8a8a'), box(0.7, 12.5, 3.5, 1.8, 1.8, 0.3, '#2a8a8a'),
      box(-1, 11, 3.5, 2, 1.5, 0.8, '#b8643e'), box(-0.5, 16, -0.5, 1, 4, 1, '#c87048'), box(-1, 20, -1, 2, 1, 2, '#e09060'),
      box(-3, 10.5, -3.6, 1.5, 2, 0.3, '#5aa890'), box(2, 14, -3.6, 1.5, 1.5, 0.3, '#5aa890'),
      box(-1.5, 6, 3, 3, 3, 3, '#e8c870', null, { only: function (m) { return !!m.carry; } })];
    TYPES.COPPER_GOLEM = { name: '銅のゴーレム', w: 0.7, h: 1.3, hp: 12, speed: 0.08, food: [], drops: [['COPPER_INGOT', 1, 3]] };
    if (WG.MOB_ORDER.indexOf('COPPER_GOLEM') < 0) WG.MOB_ORDER.push('COPPER_GOLEM');
    ITEMS.SPAWN_EGG_COPPER_GOLEM = { key: 'SPAWN_EGG_COPPER_GOLEM', name: '銅のゴーレムのスポーンエッグ', block: -1, max: 64, shape: 'lump', color: '#c87048', egg: 'COPPER_GOLEM' };
  }
  // 作る：銅ブロックの上にくり抜いたカボチャ
  var tryGolem = Game.prototype.tryGolem;
  Game.prototype.tryGolem = function (x, y, z) {
    var wd = this.world;
    if (wd.block(x, y, z) === B.CARVED_PUMPKIN && wd.block(x, y - 1, z) === B.COPPER_BLOCK) {
      wd.setBlock(x, y, z, B.AIR); wd.setBlock(x, y - 1, z, B.COPPER_CHEST);
      copperChests(wd).add(k3(x, y - 1, z)); wd.chests.set(k3(x, y - 1, z), new Array(27).fill(null));
      var m = this.mobs.spawn('COPPER_GOLEM', x + 0.5, y, z + 0.5); if (m) m.home = [x, y - 1, z];
      remesh(this, x, z); if (this.puff) this.puff(x + 0.5, y + 0.5, z + 0.5, [210, 130, 90], 16, 0.6);
      return true;
    }
    return tryGolem ? tryGolem.apply(this, arguments) : false;
  };
  function addTo(slots, s) {
    var max = (ITEMS[s.key] && ITEMS[s.key].max) || 64;
    for (var i = 0; i < slots.length && s.n > 0; i++) if (slots[i] && slots[i].key === s.key && !slots[i].ench && !s.ench && slots[i].n < max) { var put = Math.min(s.n, max - slots[i].n); slots[i].n += put; s.n -= put; }
    for (i = 0; i < slots.length && s.n > 0; i++) if (!slots[i]) { slots[i] = Object.assign({}, s); s.n = 0; }
    return s.n;
  }
  function findTarget(g, m) {
    var wd = g.world, bx = Math.floor(m.x), by = Math.floor(m.y), bz = Math.floor(m.z), best = null, bs = -Infinity;
    for (var dy = -3; dy <= 3; dy++) for (var dz = -12; dz <= 12; dz++) for (var dx = -12; dx <= 12; dx++) {
      var id = wd.block(bx + dx, by + dy, bz + dz);
      if (id !== B.CHEST && id !== B.TRAPPED_CHEST) continue;
      var key = k3(bx + dx, by + dy, bz + dz); g.chestAt(bx + dx, by + dy, bz + dz);
      var sl = wd.chests.get(key); if (!sl) continue;
      var same = sl.some(function (s) { return s && s.key === m.carry.key; }), room = sl.some(function (s) { return !s || (s.key === m.carry.key && s.n < ((ITEMS[s.key] && ITEMS[s.key].max) || 64)); });
      if (!room) continue;
      var score = (same ? 1000 : 0) - Math.hypot(dx, dy, dz);
      if (score > bs) { bs = score; best = [bx + dx, by + dy, bz + dz]; }
    }
    return best;
  }
  var special = Mobs.prototype.special;
  Mobs.prototype.special = function (m, T, dist) {
    if (m.type !== 'COPPER_GOLEM') return special.apply(this, arguments);
    var g = this.game, wd = this.world, ai = m.ai, t = g.tickCount || 0;
    var near = function (p) { return Math.hypot(p[0] + 0.5 - m.x, p[2] + 0.5 - m.z) < 1.9 && Math.abs(p[1] - m.y) < 2.5; };
    if (!m.carry) {
      // 中身のある銅のチェストを探す
      if (!m.src || t % 40 === 0) {
        var bestC = null, bd = 1e9;
        copperChests(wd).forEach(function (k) {
          var q = k.split(',').map(Number), d = Math.hypot(q[0] - m.x, q[2] - m.z); if (d > 16 || wd.block(q[0], q[1], q[2]) !== B.COPPER_CHEST) return;
          var sl = wd.chests.get(k); if (!sl || !sl.some(Boolean)) return;
          if (d < bd) { bd = d; bestC = q; }
        });
        m.src = bestC;
      }
      if (!m.src) return null;   // することがなければ、ふつうに歩き回る
      if (near(m.src)) {
        var sl = wd.chests.get(k3(m.src[0], m.src[1], m.src[2])), i = sl ? sl.findIndex(Boolean) : -1;
        if (i >= 0) { var take = Math.min(16, sl[i].n); m.carry = Object.assign({}, sl[i], { n: take }); sl[i].n -= take; if (sl[i].n <= 0) sl[i] = null; m.from = m.src; m.carryT = 0; m.dst = null; if (WG.Sound) WG.Sound.play('pop', m.x, m.y, m.z); }
        m.src = null; return 'done';
      }
      return { want: [m.src[0] + 0.5, m.src[2] + 0.5], speed: T.speed, chase: true };
    }
    // 運ぶ：同じ品物が入っているチェストを先に。見つからなければ元の銅のチェストへ戻す
    m.carryT = (m.carryT || 0) + 1;
    if (!m.dst || t % 40 === 0) m.dst = findTarget(g, m) || (m.carryT > 300 ? m.from : null);
    if (!m.dst) return null;
    if (near(m.dst)) {
      var key = k3(m.dst[0], m.dst[1], m.dst[2]); g.chestAt(m.dst[0], m.dst[1], m.dst[2]);
      var left = addTo(wd.chests.get(key), m.carry);
      m.carry = left > 0 ? Object.assign({}, m.carry, { n: left }) : null; m.dst = null;
      if (WG.Sound) WG.Sound.play('pop', m.x, m.y, m.z);
      return 'done';
    }
    return { want: [m.dst[0] + 0.5, m.dst[2] + 0.5], speed: T.speed, chase: true };
  };
  // 倒れたら運んでいた物を落とす
  var die = Mobs.prototype.die;
  Mobs.prototype.die = function (m) { if (m.type === 'COPPER_GOLEM' && m.carry) { this.game.spawnItem(m.carry.key, m.carry.n, m.x, m.y + 0.5, m.z, 0.1, 10, m.carry.dmg, m.carry.ench); m.carry = null; } return die.apply(this, arguments); };
})(typeof window !== 'undefined' ? window : globalThis);
