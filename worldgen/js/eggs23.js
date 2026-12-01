// 卵と子ども（ロードマップ 第 23 段階）
// ・カメ：海草で恋をすると、片方が卵を抱えて近くの砂浜へ行き、1〜4 個の卵を産む。卵は夜によくひびが入り（3 段階）、かえると子ガメ。
//   上を歩くと割れることがある（しゃがめば割れない）。卵はカメの卵のアイテムで重ねて置ける（4 個まで）
// ・カエル：スライムボールで恋をすると、片方が近くの水面にカエルの卵を産む。しばらくするとオタマジャクシが 2〜6 匹
// ・大鼻獣：トーチフラワーの種で恋をすると、子どものかわりに卵を落とす。置くと 2 段階のひびを経てかえる（苔ブロックの上では倍の速さ）
// ・生き物入りのバケツ：水入りバケツで魚・アホロートル・オタマジャクシをすくう。置くと水といっしょに出てくる（その生き物は自然に消えない）
(function (G) {
  'use strict';
  var WG = G.WG = G.WG || {};
  var B = WG.B, ITEMS = WG.ITEMS, Game = WG.Game, Mobs = WG.Mobs, TYPES = WG.MOB_TYPES;
  if (!Game || !Mobs || !TYPES) return;
  function keyOf(id) { return WG.BLOCKS[id] ? WG.BLOCKS[id].key : ''; }
  function store(wd) { return wd.eggs || (wd.eggs = new Map()); }   // 'x,y,z' → { kind, t }
  function k3(x, y, z) { return x + ',' + y + ',' + z; }
  function teggOf(id) { var m = /^TURTLE_EGG_(\d)_(\d)$/.exec(keyOf(id)); return m ? { n: +m[1], s: +m[2] } : null; }
  function snifferStage(id) { var m = /^SNIFFER_EGG_(\d)$/.exec(keyOf(id)); return m ? +m[1] : -1; }
  function remesh(g, x, z) { if (g.walker && g.walker.remesh) g.walker.remesh(x, z); }

  // ---------------- アイテム ----------------
  for (var n = 1; n <= 4; n++) for (var s = 0; s <= 2; s++) {
    var tk = 'TURTLE_EGG_' + n + '_' + s;
    ITEMS[tk] = { key: tk, name: 'カメの卵', block: B[tk], max: 64, hardness: 0.5, drop: null, dropMin: 1, dropMax: 1, dropChance: 1 };
  }
  ITEMS.TURTLE_EGG = { key: 'TURTLE_EGG', name: 'カメの卵', block: B.TURTLE_EGG_1_0, max: 64, hardness: 0.5, drop: null };
  ITEMS.FROGSPAWN = { key: 'FROGSPAWN', name: 'カエルの卵', block: B.FROGSPAWN, max: 64, hardness: 0, drop: null };
  for (s = 0; s <= 2; s++) ITEMS['SNIFFER_EGG_' + s] = { key: 'SNIFFER_EGG_' + s, name: '大鼻獣の卵', block: B['SNIFFER_EGG_' + s], max: 64, hardness: 0.5, drop: 'SNIFFER_EGG', dropMin: 1, dropMax: 1, dropChance: 1 };
  ITEMS.SNIFFER_EGG = { key: 'SNIFFER_EGG', name: '大鼻獣の卵', block: B.SNIFFER_EGG_0, max: 64, hardness: 0.5, drop: 'SNIFFER_EGG', dropMin: 1, dropMax: 1, dropChance: 1 };
  var CATCH = { COD: 'COD_BUCKET', SALMON: 'SALMON_BUCKET', PUFFERFISH: 'PUFFERFISH_BUCKET', TROPICAL: 'TROPICAL_FISH_BUCKET', FISH: 'COD_BUCKET', AXOLOTL: 'AXOLOTL_BUCKET', TADPOLE: 'TADPOLE_BUCKET' };
  var BUCKET_NAMES = { COD_BUCKET: 'タラ入りバケツ', SALMON_BUCKET: 'サケ入りバケツ', PUFFERFISH_BUCKET: 'フグ入りバケツ', TROPICAL_FISH_BUCKET: '熱帯魚入りバケツ', AXOLOTL_BUCKET: 'アホロートル入りバケツ', TADPOLE_BUCKET: 'オタマジャクシ入りバケツ' };
  Object.keys(BUCKET_NAMES).forEach(function (k) { ITEMS[k] = { key: k, name: BUCKET_NAMES[k], block: -1, max: 1, shape: 'lump', color: '#6a8ab0', mobBucket: true }; });
  WG.MOB_BUCKETS = CATCH;
  // クリエイティブの一覧：卵は状態ごとではなく 1 つずつ（カエルの卵は手に入らない）
  if (WG.PLACEABLE) {
    for (var pi = WG.PLACEABLE.length - 1; pi >= 0; pi--) if (/^TURTLE_EGG_\d_\d$|^SNIFFER_EGG_\d$|^FROGSPAWN$/.test(WG.PLACEABLE[pi])) WG.PLACEABLE.splice(pi, 1);
    WG.PLACEABLE.push('TURTLE_EGG', 'SNIFFER_EGG');
  }

  // ---------------- 恋のあと：子どものかわりに卵 ----------------
  var breed = Mobs.prototype.breed;
  Mobs.prototype.breed = function (a, b) {
    if (a.type === 'TURTLE' || a.type === 'FROG' || a.type === 'BIG_NOSE') {
      a.love = b.love = 0; a.breedCd = b.breedCd = 6000;
      var g = this.game;
      if (g.puff) g.puff((a.x + b.x) / 2, Math.max(a.y, b.y) + 0.5, (a.z + b.z) / 2, [230, 80, 100], 8, 0.5);
      if (g.spawnOrbs) g.spawnOrbs(a.x, a.y + 0.5, a.z, 1 + Math.floor(Math.random() * 7));
      if (a.type === 'TURTLE') a.hasEgg = 1;
      else if (a.type === 'FROG') a.spawning = 1;
      else g.spawnItem('SNIFFER_EGG', 1, a.x, a.y + 0.5, a.z, 0.1, 10);
      if (WG.advance) WG.advance(g, 'breed');
      return a;
    }
    return breed.apply(this, arguments);
  };
  // カメは海草で恋をする
  if (TYPES.TURTLE) { TYPES.TURTLE.food = ['SEAGRASS']; TYPES.TURTLE.breed = ['SEAGRASS']; TYPES.TURTLE.breeds = true; }

  // ---------------- 産む・かえる ----------------
  function findTop(wd, x, z, y0, test) {
    for (var y = y0 + 4; y >= y0 - 6; y--) if (test(wd.block(x, y, z), wd.block(x, y + 1, z))) return y;
    return null;
  }
  function seek(wd, m, R, test) {
    var best = null, bd = 1e9, cx = Math.floor(m.x), cz = Math.floor(m.z), cy = Math.floor(m.y);
    for (var dz = -R; dz <= R; dz += 2) for (var dx = -R; dx <= R; dx += 2) {
      var y = findTop(wd, cx + dx, cz + dz, cy, test);
      if (y == null) continue;
      var d = dx * dx + dz * dz;
      if (d < bd) { bd = d; best = [cx + dx, y, cz + dz]; }
    }
    return best;
  }
  var sandTop = function (id, up) { return id === B.SAND && up === B.AIR; };
  var waterTop = function (id, up) { return id === B.WATER && up === B.AIR; };
  function hatchTurtles(g, x, y, z, n) {
    for (var i = 0; i < n; i++) { var c = g.mobs.spawn('TURTLE', x + 0.3 + Math.random() * 0.4, y, z + 0.3 + Math.random() * 0.4); if (c) c.baby = 24000; }
    if (g.puff) g.puff(x + 0.5, y + 0.3, z + 0.5, [232, 228, 200], 10, 0.4);
    if (WG.Sound) WG.Sound.play('break', x + 0.5, y, z + 0.5, 'stone');
  }

  var tick = Mobs.prototype.tick;
  Mobs.prototype.tick = function () {
    var r = tick.apply(this, arguments), g = this.game, wd = this.world, t = g.tickCount || 0, self = this;
    this.list.forEach(function (m) {
      if (m.dead) return;
      // 卵を抱えたカメ：砂浜を探して歩き、砂の上で少し待ってから産む
      if (m.type === 'TURTLE' && m.hasEgg) {
        m.hasEgg++;
        var bx = Math.floor(m.x), by = Math.floor(m.y), bz = Math.floor(m.z);
        if (wd.block(bx, by - 1, bz) === B.SAND && wd.block(bx, by, bz) === B.AIR) {
          m.vx *= 0.5; m.vz *= 0.5; m.digT = (m.digT || 0) + 1;
          if (m.digT % 10 === 0 && g.puff) g.puff(m.x, m.y + 0.1, m.z, [220, 200, 150], 2, 0.2);
          if (m.digT > 80) { var ne = 1 + Math.floor(Math.random() * 4); wd.setBlock(bx, by, bz, B['TURTLE_EGG_' + ne + '_0']); store(wd).set(k3(bx, by, bz), { kind: 'turtle' }); remesh(g, bx, bz); m.hasEgg = 0; m.digT = 0; }
        } else if (m.hasEgg % 20 === 2) {
          var sp = seek(wd, m, 12, sandTop);
          if (sp) { m.ai.tx = sp[0] + 0.5; m.ai.tz = sp[2] + 0.5; m.ai.timer = 200; }
        }
        if (m.hasEgg > 4800) m.hasEgg = 0;   // 砂浜が見つからなければあきらめる
      }
      // 卵を産むカエル：水面を探し、そばまで来たら水面にカエルの卵
      if (m.type === 'FROG' && m.spawning) {
        m.spawning++;
        if (m.spawning % 20 === 2 || !m.spawnAt) m.spawnAt = seek(wd, m, 10, waterTop);
        var at = m.spawnAt;
        if (at) {
          m.ai.tx = at[0] + 0.5; m.ai.tz = at[2] + 0.5; m.ai.timer = 200;
          if (Math.hypot(at[0] + 0.5 - m.x, at[2] + 0.5 - m.z) < 2.5 && wd.block(at[0], at[1] + 1, at[2]) === B.AIR && wd.block(at[0], at[1], at[2]) === B.WATER) {
            wd.setBlock(at[0], at[1] + 1, at[2], B.FROGSPAWN); store(wd).set(k3(at[0], at[1] + 1, at[2]), { kind: 'frog', t: 0 }); remesh(g, at[0], at[2]);
            m.spawning = 0; m.spawnAt = null;
          }
        }
        if (m.spawning > 4800) { m.spawning = 0; m.spawnAt = null; }
      }
    });
    // 卵の育ち（1 秒ごと）。読み込んでいない所の卵は止まったまま
    if (t % 20 === 0 && wd.eggs && wd.eggs.size) {
      var night = g.dayAngle ? Math.cos(g.dayAngle() * Math.PI * 2) < -0.1 : false, gone = [];
      wd.eggs.forEach(function (e, key) {
        var q = key.split(','), x = +q[0], y = +q[1], z = +q[2], id = wd.block(x, y, z);
        if (wd.hasChunk && !wd.hasChunk(x >> 4, z >> 4)) return;
        if (e.kind === 'turtle') {
          var te = teggOf(id); if (!te) { gone.push(key); return; }
          if (Math.random() < (night ? 1 / 60 : 1 / 600)) {
            if (te.s < 2) { wd.setBlock(x, y, z, B['TURTLE_EGG_' + te.n + '_' + (te.s + 1)]); remesh(g, x, z); if (WG.Sound) WG.Sound.play('break', x + 0.5, y, z + 0.5, 'stone'); }
            else { wd.setBlock(x, y, z, B.AIR); remesh(g, x, z); gone.push(key); hatchTurtles(g, x, y, z, te.n); }
          }
        } else if (e.kind === 'frog') {
          if (id !== B.FROGSPAWN) { gone.push(key); return; }
          if (wd.block(x, y - 1, z) !== B.WATER) { wd.setBlock(x, y, z, B.AIR); remesh(g, x, z); gone.push(key); return; }
          e.t = (e.t || 0) + 20;
          if (e.t >= (e.need || (e.need = 1200 + Math.floor(Math.random() * 1200)))) {
            wd.setBlock(x, y, z, B.AIR); remesh(g, x, z); gone.push(key);
            var nt = 2 + Math.floor(Math.random() * 5);
            for (var i = 0; i < nt; i++) self.spawn('TADPOLE', x + 0.2 + Math.random() * 0.6, y - 0.8, z + 0.2 + Math.random() * 0.6);
          }
        } else if (e.kind === 'sniffer') {
          var ss = snifferStage(id); if (ss < 0) { gone.push(key); return; }
          e.t = (e.t || 0) + (wd.block(x, y - 1, z) === B.MOSS_BLOCK ? 40 : 20);
          var stage = Math.min(3, Math.floor(e.t / 2000));
          if (stage >= 3) { wd.setBlock(x, y, z, B.AIR); remesh(g, x, z); gone.push(key); var bn = self.spawn('BIG_NOSE', x + 0.5, y, z + 0.5); if (bn) bn.baby = 24000; if (g.puff) g.puff(x + 0.5, y + 0.5, z + 0.5, [168, 74, 50], 12, 0.5); }
          else if (stage !== ss) { wd.setBlock(x, y, z, B['SNIFFER_EGG_' + stage]); remesh(g, x, z); }
        }
      });
      gone.forEach(function (k) { wd.eggs.delete(k); });
    }
    // カメの卵を踏むと割れることがある（しゃがんでいれば割れない。カメは割らない）
    if (t % 5 === 0) {
      var walkers = [];
      var w = g.walker; if (w && !w.sneak && !w.flying && w.pos) walkers.push([w.pos[0], w.pos[1], w.pos[2]]);
      this.list.forEach(function (m) { if (m.type !== 'TURTLE' && !m.dead && m.ground && (TYPES[m.type].w || 1) >= 0.5) walkers.push([m.x, m.y, m.z]); });
      walkers.forEach(function (p) {
        var x = Math.floor(p[0]), y = Math.floor(p[1] + 0.01), z = Math.floor(p[2]), te = teggOf(wd.block(x, y, z));
        if (!te || Math.random() > 0.08) return;
        wd.setBlock(x, y, z, te.n > 1 ? B['TURTLE_EGG_' + (te.n - 1) + '_' + te.s] : B.AIR); remesh(g, x, z);
        if (g.puff) g.puff(x + 0.5, y + 0.2, z + 0.5, [232, 228, 200], 6, 0.3);
        if (WG.Sound) WG.Sound.play('break', x + 0.5, y, z + 0.5, 'stone');
        if (te.n === 1 && wd.eggs) wd.eggs.delete(k3(x, y, z));
      });
    }
    return r;
  };

  // ---------------- 置く：カメの卵は 4 個まで重ねる。大鼻獣の卵は置くと育ち始める ----------------
  var place = Game.prototype.place;
  Game.prototype.place = function () {
    var w = this.walker, t = w.target, held = this.inv.held(), wd = this.world, surv = this.mode === 'survival';
    if (!t || !held || (held.key !== 'TURTLE_EGG' && held.key !== 'SNIFFER_EGG')) return place.apply(this, arguments);
    var te = held.key === 'TURTLE_EGG' ? teggOf(t.id) : null, x, y, z, id;
    if (te) { if (te.n >= 4) return; x = t.x; y = t.y; z = t.z; id = B['TURTLE_EGG_' + (te.n + 1) + '_' + te.s]; }
    else {
      x = t.px; y = t.py; z = t.pz;
      if (wd.block(x, y, z) !== B.AIR || WG.COLLIDE[wd.block(x, y - 1, z)] < 1) return;
      id = held.key === 'TURTLE_EGG' ? B.TURTLE_EGG_1_0 : B.SNIFFER_EGG_0;
    }
    wd.setBlock(x, y, z, id); remesh(this, x, z);
    store(wd).set(k3(x, y, z), held.key === 'TURTLE_EGG' ? { kind: 'turtle' } : { kind: 'sniffer', t: 0 });
    if (surv) this.inv.take(this.inv.sel, 1);
    if (WG.Sound) WG.Sound.play('place', x + 0.5, y + 0.5, z + 0.5);
  };

  // ---------------- 生き物入りのバケツ：すくう・放す ----------------
  var use = Game.prototype.use;
  Game.prototype.use = function () {
    var mt = this.mobs.target && this.mobs.target.mob, held = this.inv.held(), surv = this.mode === 'survival';
    if (mt && !mt.dead && held && held.key === 'WATER_BUCKET' && CATCH[mt.type]) {
      var keep = { type: mt.type, tint: mt.tint || null, variant: mt.variant || null, color: mt.color || null, baby: mt.baby || 0 };
      this.inv.slots[this.inv.sel] = { key: CATCH[mt.type], n: 1, mob: keep }; this.inv.changed();
      mt.dead = 1; mt.silentDeath = true; this.mobs.list = this.mobs.list.filter(function (q) { return q !== mt; });
      this.mobs.target = null;
      if (WG.Sound) WG.Sound.play('splash', mt.x, mt.y, mt.z);
      this.mouseR = this.clickR = false; return;
    }
    if (held && ITEMS[held.key] && ITEMS[held.key].mobBucket && this.walker.target) {
      var t = this.walker.target, info = held.mob || { type: { COD_BUCKET: 'COD', SALMON_BUCKET: 'SALMON', PUFFERFISH_BUCKET: 'PUFFERFISH', TROPICAL_FISH_BUCKET: 'TROPICAL', AXOLOTL_BUCKET: 'AXOLOTL', TADPOLE_BUCKET: 'TADPOLE' }[held.key] };
      var sel = this.inv.sel, orig = held;
      this.inv.slots[sel] = { key: 'WATER_BUCKET', n: 1 };
      var r = use.apply(this, arguments);
      var px = t.px, py = t.py, pz = t.pz;
      if (WG.isWater(this.world.block(px, py, pz))) {
        var m = this.mobs.spawn(info.type, px + 0.5, py + 0.1, pz + 0.5);
        if (m) { if (info.tint) m.tint = info.tint; if (info.variant) m.variant = info.variant; if (info.color) m.color = info.color; if (info.baby) m.baby = info.baby; m.fromBucket = true; }
        if (!surv) this.inv.slots[sel] = orig;   // クリエイティブでは減らない
      } else this.inv.slots[sel] = orig;          // 置けなかった
      this.inv.changed();
      return r;
    }
    return use.apply(this, arguments);
  };
})(typeof window !== 'undefined' ? window : globalThis);
