// 新しい草花（ロードマップ 第 25 段階）
// 落ち葉（森）・野の花（シラカバの森・草地・花の森）・低木（平原・森・タイガ）・ホタルの茂み（沼。夜は光の粒が舞う）・
// サボテンの花（砂漠のサボテンの上）・短い枯れ草と背の高い枯れ草（砂漠・荒野）・アイブロッサム（青白い庭。夜に開き、昼に閉じる）
// 樹脂：軋み木を叩くと、その心臓から樹脂の塊がこぼれる。9 個で樹脂ブロック、焼くと樹脂のレンガ（4 個で樹脂のレンガのブロック、石切台で模様入り）
(function (G) {
  'use strict';
  var WG = G.WG = G.WG || {};
  var B = WG.B, ITEMS = WG.ITEMS, Craft = WG.Craft, Game = WG.Game, Mobs = WG.Mobs, hash = WG.hash;
  function blockItem(key, hardness, drop, name) {
    ITEMS[key] = { key: key, name: name || WG.blockName(B[key]), block: B[key], max: 64, hardness: hardness, drop: drop === undefined ? key : drop, dropMin: 1, dropMax: 1, dropChance: 1 };
    return ITEMS[key];
  }

  // ---------------- アイテム ----------------
  ['LEAF_LITTER', 'WILDFLOWERS', 'BUSH', 'FIREFLY_BUSH', 'CACTUS_FLOWER'].forEach(function (k) { blockItem(k, 0); });
  blockItem('SHORT_DRY_GRASS', 0, null); blockItem('TALL_DRY_GRASS', 0, null);
  blockItem('EYEBLOSSOM_CLOSED', 0, 'EYEBLOSSOM_CLOSED', '閉じたアイブロッサム'); blockItem('EYEBLOSSOM_OPEN', 0, 'EYEBLOSSOM_OPEN', '開いたアイブロッサム');
  ['RESIN_BLOCK', 'RESIN_BRICKS', 'CHISELED_RESIN_BRICKS'].forEach(function (k) { var it = blockItem(k, k === 'RESIN_BLOCK' ? 0 : 1.5); if (k !== 'RESIN_BLOCK') { it.tool = 'pickaxe'; it.needTier = 0; } });
  ITEMS.RESIN_CLUMP = { key: 'RESIN_CLUMP', name: '樹脂の塊', block: -1, max: 64, shape: 'lump', color: '#e07a28' };
  ITEMS.RESIN_BRICK = { key: 'RESIN_BRICK', name: '樹脂のレンガ', block: -1, max: 64, shape: 'ingot', color: '#d06a22' };

  // ---------------- レシピ ----------------
  Craft.SHAPED.push([['###', '###', '###'], { '#': 'RESIN_CLUMP' }, 'RESIN_BLOCK', 1], [['##', '##'], { '#': 'RESIN_BRICK' }, 'RESIN_BRICKS', 1]);
  Craft.SHAPELESS.push([['RESIN_BLOCK'], 'RESIN_CLUMP', 9], [['WILDFLOWERS'], 'YELLOW_DYE', 1], [['CACTUS_FLOWER'], 'PINK_DYE', 1],
    [['EYEBLOSSOM_OPEN'], 'ORANGE_DYE', 1], [['EYEBLOSSOM_CLOSED'], 'GRAY_DYE', 1]);
  Craft.SMELT.RESIN_CLUMP = 'RESIN_BRICK';
  Craft.FUEL.LEAF_LITTER = 100; Craft.FUEL.BUSH = 100; Craft.FUEL.SHORT_DRY_GRASS = 100; Craft.FUEL.TALL_DRY_GRASS = 100;
  if (WG.STONECUT) WG.STONECUT.RESIN_BRICKS = (WG.STONECUT.RESIN_BRICKS || []).concat([['CHISELED_RESIN_BRICKS', 1]]);

  // ---------------- 生成 ----------------
  var MINY = -64, Overworld = WG.Overworld, ogen = Overworld.prototype.generate;
  var RULES = [
    // [バイオームの正規表現, 下のブロック, 置くブロック, 1/何回]
    [/^(forest|dark_forest|birch_forest|wooded_badlands|old_growth_taiga)$/, ['GRASS', 'PODZOL'], 'LEAF_LITTER', 9],
    [/^(birch_forest|meadow|flower_forest)$/, ['GRASS'], 'WILDFLOWERS', 22],
    [/^(plains|forest|birch_forest|taiga|meadow|sunflower_plains)$/, ['GRASS'], 'BUSH', 70],
    [/^(swamp|mangrove_swamp)$/, ['GRASS', 'MUD'], 'FIREFLY_BUSH', 30],
    [/^(desert)$/, ['SAND'], 'SHORT_DRY_GRASS', 40], [/^(desert)$/, ['SAND'], 'TALL_DRY_GRASS', 70],
    [/^(badlands|eroded_badlands|wooded_badlands)$/, ['RED_SAND', 'TERRACOTTA'], 'SHORT_DRY_GRASS', 30],
    [/^(pale_garden)$/, ['GRASS', 'PALE_MOSS_BLOCK'], 'EYEBLOSSOM_CLOSED', 18]
  ].map(function (r) { return { re: r[0], under: r[1].map(function (k) { return B[k]; }).filter(function (v) { return v != null; }), id: B[r[2]], n: r[3] }; });
  Overworld.prototype.generate = function (cx, cz, surfaceOnly) {
    var res = ogen.apply(this, arguments), bl = res.blocks, hm = res.hmap, bio = res.biome, seed = this.seed, x0 = cx << 4, z0 = cz << 4;
    for (var c = 0; c < 256; c++) {
      var bk = WG.BIOMES[bio[c]].key, h = hm[c], at = ((h - MINY) << 8) | c, up = at + 256;
      if (up >= bl.length) continue;
      var under = bl[at], wx = x0 + (c & 15), wz = z0 + (c >> 4), hv = hash(seed, wx, h, wz, 2501);
      // サボテンの花：砂漠のサボテンのいちばん上
      if (bk === 'desert' && bl[up] === B.CACTUS) {
        var t = up; while (t + 256 < bl.length && bl[t + 256] === B.CACTUS) t += 256;
        if (t + 256 < bl.length && bl[t + 256] === 0 && hv % 4 === 0) bl[t + 256] = B.CACTUS_FLOWER;
        continue;
      }
      if (bl[up] !== 0) continue;
      for (var i = 0; i < RULES.length; i++) {
        var R = RULES[i];
        if (!R.re.test(bk) || R.under.indexOf(under) < 0) continue;
        if (hash(seed, wx, i, wz, 2502) % R.n === 0) { bl[up] = R.id; break; }
      }
    }
    return res;
  };

  // ---------------- 毎刻：アイブロッサムの開け閉め・ホタルの光 ----------------
  if (Game) {
    var tickExtra = Game.prototype.tickExtra;
    Game.prototype.tickExtra = function () {
      if (tickExtra) tickExtra.apply(this, arguments);
      var g = this, wd = this.world, w = this.walker, t = this.tickCount || 0;
      if (wd.dimKey !== 'overworld' || !w || !w.pos) return;
      var night = g.dayAngle ? Math.cos(g.dayAngle() * Math.PI * 2) < -0.1 : false;
      // 2 秒ごとに、まわり 16 ブロックを見て回る
      if (t % 40 === 11) {
        var px = Math.floor(w.pos[0]), py = Math.floor(w.pos[1]), pz = Math.floor(w.pos[2]), flies = [], changed = {};
        for (var y = py - 6; y <= py + 6; y++) for (var z = pz - 16; z <= pz + 16; z++) for (var x = px - 16; x <= px + 16; x++) {
          var id = wd.block(x, y, z);
          if (id === B.FIREFLY_BUSH) flies.push([x, y, z]);
          else if ((night && id === B.EYEBLOSSOM_CLOSED) || (!night && id === B.EYEBLOSSOM_OPEN)) {
            if (Math.random() < 0.5) { wd.setBlock(x, y, z, night ? B.EYEBLOSSOM_OPEN : B.EYEBLOSSOM_CLOSED); changed[(x >> 4) + ',' + (z >> 4)] = [x, z]; if (night && g.puff) g.puff(x + 0.5, y + 0.6, z + 0.5, [240, 150, 60], 2, 0.15); }
          }
        }
        Object.keys(changed).forEach(function (k) { var q = changed[k]; if (w.remesh) w.remesh(q[0], q[1]); });
        this.fireflies = flies;
      }
      if (night && this.fireflies && this.fireflies.length && this.particles && t % 3 === 0) {
        var f = this.fireflies[Math.floor(Math.random() * this.fireflies.length)];
        this.particles.push({ x: f[0] + 0.5 + (Math.random() - 0.5) * 2, y: f[1] + 0.6 + Math.random() * 1.5, z: f[2] + 0.5 + (Math.random() - 0.5) * 2,
          vx: (Math.random() - 0.5) * 0.02, vy: (Math.random() - 0.3) * 0.02, vz: (Math.random() - 0.5) * 0.02, life: 30 + Math.floor(Math.random() * 30), c: [230, 250, 120], glow: true, smoke: true });
      }
    };
  }

  // ---------------- 樹脂：軋み木を叩くと、心臓から樹脂の塊がこぼれる ----------------
  if (Mobs) {
    var hurt = Mobs.prototype.hurt;
    Mobs.prototype.hurt = function (m, amount, from) {
      var r = hurt.apply(this, arguments), g = this.game;
      if (from && m.type === 'CREAKING_TREE' && m.heart && g.spawnItem) {
        var h = m.heart, n = 1 + Math.floor(Math.random() * 3);
        g.spawnItem('RESIN_CLUMP', n, h[0] + 0.5, h[1] + 1.2, h[2] + 0.5, 0.2, 10);
        if (g.puff) g.puff(h[0] + 0.5, h[1] + 0.8, h[2] + 0.5, [230, 130, 40], 6, 0.3);
      }
      return r;
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
