// 鉱石と建材（ロードマップ 第 21 段階）
// エメラルド鉱石（山のバイオームだけ。y -16 より上、高いほど多い）、鉄・銅・金の原石ブロック、クォーツの柱・レンガ・模様入り・なめらか、
// ハニカムブロック、乾燥した昆布ブロック（燃料）、プリズマリンクリスタル（シーランタンの材料・シーランタンを壊すと出る）、
// 補強された深層岩（古代都市の門の枠。壊せない）、模様入りの銅、スカルクカタリスト（近くで生き物が倒れると、経験値のかわりにスカルクが広がる）とスカルクの脈
(function (G) {
  'use strict';
  var WG = G.WG = G.WG || {};
  var B = WG.B, ITEMS = WG.ITEMS, Craft = WG.Craft, Mobs = WG.Mobs, hash = WG.hash;
  function blockItem(key, hardness, drop, n) {
    var id = B[key];
    ITEMS[key] = { key: key, name: WG.blockName(id), block: id, max: 64, hardness: hardness, drop: drop === undefined ? key : drop, dropMin: n || 1, dropMax: n || 1, dropChance: 1 };
    return ITEMS[key];
  }

  // ---------------- アイテム ----------------
  blockItem('EMERALD_ORE', 3, 'EMERALD'); blockItem('DEEPSLATE_EMERALD_ORE', 4.5, 'EMERALD');
  ['RAW_IRON_BLOCK', 'RAW_COPPER_BLOCK', 'RAW_GOLD_BLOCK'].forEach(function (k) { blockItem(k, 5); });
  ['QUARTZ_PILLAR', 'QUARTZ_BRICKS', 'CHISELED_QUARTZ_BLOCK'].forEach(function (k) { blockItem(k, 0.8); });
  blockItem('SMOOTH_QUARTZ', 2); blockItem('HONEYCOMB_BLOCK', 0.6); blockItem('DRIED_KELP_BLOCK', 0.5);
  blockItem('REINFORCED_DEEPSLATE', -1, null);   // 壊せない（Minecraft と同じ）
  blockItem('CHISELED_COPPER', 3); blockItem('SCULK_CATALYST', 3); blockItem('SCULK_VEIN', 0.2);
  ITEMS.PRISMARINE_CRYSTALS = { key: 'PRISMARINE_CRYSTALS', name: 'プリズマリンクリスタル', block: -1, max: 64, shape: 'gem', color: '#b8e4d4' };
  // シーランタンはクリスタルを 2〜3 個落とす
  if (ITEMS.SEA_LANTERN) { ITEMS.SEA_LANTERN.drop = 'PRISMARINE_CRYSTALS'; ITEMS.SEA_LANTERN.dropMin = 2; ITEMS.SEA_LANTERN.dropMax = 3; }
  // 目玉魚もときどきクリスタルを落とす
  ['EYE_FISH', 'ELDER_EYE_FISH'].forEach(function (t) { var T = WG.MOB_TYPES && WG.MOB_TYPES[t]; if (T && T.drops) T.drops.push(['PRISMARINE_CRYSTALS', 0, 1]); });
  // 採掘の道具と段階（0 木 1 石 2 鉄 3 ダイヤ）
  var MINE = WG.MINE_INFO || null;
  function needs(tool, tier, keys) {
    keys.forEach(function (k) { var it = ITEMS[k]; if (!it) return; it.tool = tool; it.needTier = tier; if (MINE) MINE[k] = { tool: tool, tier: tier }; });
  }
  needs('pickaxe', 2, ['EMERALD_ORE', 'DEEPSLATE_EMERALD_ORE']);
  needs('pickaxe', 1, ['RAW_IRON_BLOCK', 'RAW_COPPER_BLOCK', 'CHISELED_COPPER']);
  needs('pickaxe', 2, ['RAW_GOLD_BLOCK']);
  needs('pickaxe', 0, ['QUARTZ_PILLAR', 'QUARTZ_BRICKS', 'CHISELED_QUARTZ_BLOCK', 'SMOOTH_QUARTZ']);
  needs('hoe', 0, ['SCULK_CATALYST', 'SCULK_VEIN', 'DRIED_KELP_BLOCK']);
  if (WG.ORE_XP) { WG.ORE_XP.EMERALD_ORE = [3, 7]; WG.ORE_XP.DEEPSLATE_EMERALD_ORE = [3, 7]; WG.ORE_XP.SCULK_CATALYST = [5, 5]; }

  // ---------------- レシピ ----------------
  [['RAW_IRON', 'RAW_IRON_BLOCK'], ['RAW_COPPER', 'RAW_COPPER_BLOCK'], ['RAW_GOLD', 'RAW_GOLD_BLOCK'], ['DRIED_KELP', 'DRIED_KELP_BLOCK']].forEach(function (p) {
    Craft.SHAPED.push([['###', '###', '###'], { '#': p[0] }, p[1], 1]);
    Craft.SHAPELESS.push([[p[1]], p[0], 9]);
  });
  Craft.SHAPED.push(
    [['#', '#'], { '#': 'QUARTZ_BLOCK' }, 'QUARTZ_PILLAR', 2],
    [['##', '##'], { '#': 'QUARTZ_BLOCK' }, 'QUARTZ_BRICKS', 4],
    [['##', '##'], { '#': 'HONEYCOMB' }, 'HONEYCOMB_BLOCK', 1],
    [['SCS', 'CCC', 'SCS'], { S: 'PRISMARINE_SHARD', C: 'PRISMARINE_CRYSTALS' }, 'SEA_LANTERN', 1]);
  Craft.SMELT.QUARTZ_BLOCK = 'SMOOTH_QUARTZ';
  Craft.FUEL.DRIED_KELP_BLOCK = 4000;
  // 石切台：クォーツブロックから柱・レンガ・模様入り、銅ブロックから模様入りの銅
  if (WG.STONECUT) {
    WG.STONECUT.QUARTZ_BLOCK = (WG.STONECUT.QUARTZ_BLOCK || []).concat([['QUARTZ_PILLAR', 1], ['QUARTZ_BRICKS', 1], ['CHISELED_QUARTZ_BLOCK', 1]]);
    WG.STONECUT.COPPER_BLOCK = (WG.STONECUT.COPPER_BLOCK || []).concat([['CHISELED_COPPER', 4], ['CUT_COPPER', 4]]);
  }

  // ---------------- 生成：山のエメラルド鉱石、ディープダークの触媒と脈 ----------------
  var MOUNT = { jagged_peaks: 1, frozen_peaks: 1, snowy_slopes: 1, windswept_hills: 1, meadow: 1, grove: 1, snowy_mountain: 1, rocky_mountain: 1 }, MINY = -64;
  var Overworld = WG.Overworld, ogen = Overworld.prototype.generate;
  Overworld.prototype.generate = function (cx, cz, surfaceOnly) {
    var r = ogen.apply(this, arguments), bl = r.blocks, hm = r.hmap, bio = r.biome, seed = this.seed, x0 = cx << 4, z0 = cz << 4;
    // エメラルド：1 チャンクに 16 回ためし（石に当たった所だけ）、高い所ほど当たりやすい。1 か所に 1 個（Minecraft と同じくばらばら）
    var mountain = 0; for (var c = 0; c < 256; c += 17) if (MOUNT[WG.BIOMES[bio[c]].key]) mountain++;
    if (mountain >= 3) for (var i = 0; i < 16; i++) {
      var hv = hash(seed, cx, i, cz, 2101), lx = hv & 15, lz = (hv >>> 4) & 15, col = (lz << 4) | lx, top = hm[col] - 2;
      var y = -16 + ((hv >>> 8) % 1000) / 1000 * (top + 16);
      y = Math.floor(-16 + (y + 16) * Math.sqrt(((hv >>> 18) % 1000) / 1000 + 0.15));   // 高い方へ寄せる
      if (y > top || y < -16) continue;
      var idx = ((y - MINY) << 8) | col, b = bl[idx];
      if (b === B.STONE) bl[idx] = B.EMERALD_ORE; else if (b === B.DEEPSLATE) bl[idx] = B.DEEPSLATE_EMERALD_ORE;
    }
    // ディープダーク：スカルクのまわりにスカルクの脈、ところどころ触媒
    if (!surfaceOnly && B.SCULK != null) for (var k = 256; k < Math.min(bl.length, (64 - MINY) << 8); k++) {
      if (bl[k] !== B.AIR || bl[k - 256] === B.AIR) continue;
      var below = bl[k - 256];
      if (below !== B.SCULK && below !== B.DEEPSLATE && below !== B.DEEPSLATE_TILES) continue;
      var near = below === B.SCULK, hv2 = hash(seed, x0 + (k & 15), k >> 8, z0 + ((k >> 4) & 15), 2102);
      if (!near) { var e = (k & 15), f = (k >> 4) & 15; near = (e > 0 && bl[k - 257] === B.SCULK) || (e < 15 && bl[k - 255] === B.SCULK) || (f > 0 && bl[k - 272] === B.SCULK) || (f < 15 && bl[k - 240] === B.SCULK); }
      if (!near) continue;
      if (below === B.SCULK && hv2 % 61 === 0) bl[k - 256] = B.SCULK_CATALYST;
      else if (hv2 % 5 === 0) bl[k] = B.SCULK_VEIN;
    }
    return r;
  };

  // ---------------- スカルクカタリスト：近くで倒れた生き物の経験値を吸い、スカルクが広がる ----------------
  function findCatalyst(wd, x, y, z) {
    for (var dy = -8; dy <= 8; dy++) for (var dz = -8; dz <= 8; dz++) for (var dx = -8; dx <= 8; dx++)
      if (wd.block(x + dx, y + dy, z + dz) === B.SCULK_CATALYST) return [x + dx, y + dy, z + dz];
    return null;
  }
  var SPREAD_OK = null;
  function spreadable(id) {
    if (!SPREAD_OK) {
      SPREAD_OK = new Uint8Array(WG.BLOCKS.length);
      WG.BLOCKS.forEach(function (b) { SPREAD_OK[b.id] = b.kind === 'solid' && WG.OPAQUE[b.id] && !/ORE$|BEDROCK|SCULK|REINFORCED|CHEST|SPAWNER|_LOG$|PLANKS|OBSIDIAN|PORTAL/.test(b.key) ? 1 : 0; });
    }
    return SPREAD_OK[id];
  }
  WG.sculkBloom = function (game, x, y, z, charge) {
    var wd = game.world, changed = 0, tries = 0;
    while (charge > 0 && tries++ < charge * 12) {
      var px = x + Math.floor(Math.random() * 9) - 4, pz = z + Math.floor(Math.random() * 9) - 4;
      for (var py = y + 2; py >= y - 3; py--) {
        var id = wd.block(px, py, pz), up = wd.block(px, py + 1, pz);
        if (up !== B.AIR && up !== B.SCULK_VEIN) continue;
        if (spreadable(id)) { wd.setBlock(px, py, pz, B.SCULK); if (up === B.SCULK_VEIN) wd.setBlock(px, py + 1, pz, B.AIR); charge--; changed++; break; }
        if (id === B.SCULK && up === B.AIR && Math.random() < 0.3) { wd.setBlock(px, py + 1, pz, B.SCULK_VEIN); changed++; break; }
      }
    }
    if (changed && game.walker && game.walker.remesh) for (var ax = -1; ax <= 1; ax++) for (var az = -1; az <= 1; az++) game.walker.remesh(x + ax * 8, z + az * 8);
    return changed;
  };
  if (Mobs) {
    var die = Mobs.prototype.die;
    Mobs.prototype.die = function (m) {
      var g = this.game, wd = this.world;
      var cat = wd && wd.dimKey === 'overworld' && m.y < 64 ? findCatalyst(wd, Math.floor(m.x), Math.floor(m.y), Math.floor(m.z)) : null;
      if (!cat || !g.spawnOrbs) return die.apply(this, arguments);
      // 経験値の玉のかわりに、その量だけスカルクを広げる
      var charge = 0, own = Object.prototype.hasOwnProperty.call(g, 'spawnOrbs'), orbs = g.spawnOrbs;
      g.spawnOrbs = function (x, y, z, n) { charge += n || 0; };
      try { return die.apply(this, arguments); }
      finally {
        if (own) g.spawnOrbs = orbs; else delete g.spawnOrbs;
        if (charge > 0) {
          WG.sculkBloom(g, Math.floor(m.x), Math.floor(m.y), Math.floor(m.z), charge);
          if (g.puff) g.puff(cat[0] + 0.5, cat[1] + 1.1, cat[2] + 0.5, [80, 220, 230], 6, 0.4);
          if (WG.Sound) WG.Sound.play('pop', cat[0], cat[1], cat[2]);
        }
      }
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
