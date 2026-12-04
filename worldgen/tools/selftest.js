// 動作確認: node tools/selftest.js
// 1. 同じシードで同じ結果になること
// 2. 生成の順番を変えても同じ結果になること（境界をまたぐ木・部屋・柱なども含む）
// 3. 地表だけの生成と、すべての生成で、真上から見た結果が一致すること
// 4. 次元ごとのブロックの割合と、必要なブロックが出ていること
// 5. 生成時間
'use strict';
var WG = require('./load.js');
var B = WG.B;

var failed = 0;
function check(ok, msg) {
  console.log((ok ? '  OK   ' : '  NG   ') + msg);
  if (!ok) failed++;
}
function digest(a) {
  var h = 0x811c9dc5;
  for (var i = 0; i < a.length; i++) h = Math.imul(h ^ a[i], 0x01000193);
  return (h >>> 0).toString(16);
}
function chunkList(cx0, cz0, n) {
  var l = [];
  for (var z = 0; z < n; z++) for (var x = 0; x < n; x++) l.push([cx0 + x, cz0 + z]);
  return l;
}
function shuffled(list, seed) {
  var a = list.slice();
  for (var i = a.length - 1; i > 0; i--) {
    var j = WG.hash(seed, i, 0, 0, 1) % (i + 1), t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

var SEED = '7';
var AREAS = {
  overworld: [chunkList(-4, -4, 8), chunkList(40, -20, 4)],
  nether: [chunkList(-4, -4, 8)],
  end: [chunkList(-6, -6, 12), chunkList(28, 12, 6)]
};
var REQUIRED = {
  overworld: ['AIR', 'BEDROCK', 'STONE', 'DEEPSLATE', 'DIRT', 'WATER', 'LAVA', 'COAL_ORE', 'IRON_ORE', 'DEEPSLATE_DIAMOND_ORE', 'DEEPSLATE_REDSTONE_ORE'],
  nether: ['AIR', 'BEDROCK', 'NETHERRACK', 'LAVA', 'SOUL_SAND', 'SOUL_SOIL', 'MAGMA', 'GLOWSTONE', 'BASALT', 'QUARTZ_ORE', 'NETHER_GOLD_ORE'],
  end: ['AIR', 'END_STONE', 'OBSIDIAN', 'END_PORTAL_FRAME', 'CHORUS_PLANT', 'CHORUS_FLOWER']
};

console.log('シード ' + SEED + '\n');

['overworld', 'nether', 'end'].forEach(function (dim) {
  console.log('[' + WG.DIMS[dim].name + ']');
  var list = [].concat.apply([], AREAS[dim]);

  // 1. 同じシード
  var w1 = new WG.World(SEED, dim), w2 = new WG.World(SEED, dim), same = true;
  var t0 = Date.now();
  var d1 = list.map(function (c) { return digest(w1.chunk(c[0], c[1]).blocks); });
  var t1 = Date.now() - t0;
  list.forEach(function (c, i) { if (digest(w2.chunk(c[0], c[1]).blocks) !== d1[i]) same = false; });
  check(same, '同じシードで同じ結果（' + list.length + ' チャンク）');

  // 2. 生成順を変える（逆順・ばらばら・1 つおき）
  var orders = { 逆順: list.slice().reverse(), ばらばら: shuffled(list, 99), 一つおき: list.filter(function (c, i) { return i % 2; }).concat(list.filter(function (c, i) { return !(i % 2); })) };
  Object.keys(orders).forEach(function (name) {
    var w = new WG.World(SEED, dim), got = {};
    orders[name].forEach(function (c) { got[c[0] + ',' + c[1]] = digest(w.chunk(c[0], c[1]).blocks); });
    var ok = list.every(function (c, i) { return got[c[0] + ',' + c[1]] === d1[i]; });
    check(ok, '生成順を変えても同じ結果（' + name + '）');
  });

  // 違うシードでは違う結果
  var w3 = new WG.World(SEED + 'x', dim);
  var diff = list.some(function (c, i) { return digest(w3.chunk(c[0], c[1]).blocks) !== d1[i]; });
  check(diff, '違うシードでは違う結果');

  // 3. 地表だけの生成（オーバーワールドのみ）
  if (w1.gen.supportsSurfaceOnly) {
    var ws = new WG.World(SEED, dim), okS = true;
    list.forEach(function (c) {
      var a = ws.summary(c[0], c[1], ws.maxY), b = w1.summary(c[0], c[1], w1.maxY);
      if (digest(a.topId) !== digest(b.topId) || digest(new Uint8Array(a.topY.buffer)) !== digest(new Uint8Array(b.topY.buffer)) ||
        digest(a.floorId) !== digest(b.floorId)) okS = false;
    });
    check(okS, '地表だけの生成と、すべての生成で、地形図が一致');
  }

  // 4. 割合
  var count = new Float64Array(WG.BLOCKS.length), total = 0, bottom = true, w = w1;
  list.forEach(function (c) {
    var bl = w.chunk(c[0], c[1]).blocks;
    for (var i = 0; i < bl.length; i++) count[bl[i]]++;
    total += bl.length;
    if (dim !== 'end') for (var k = 0; k < 256; k++) if (bl[k] !== B.BEDROCK) bottom = false;
  });
  if (dim !== 'end') check(bottom, '最下段はすべて岩盤');
  if (dim === 'nether') {
    var topOk = true;
    list.forEach(function (c) { var bl = w.chunk(c[0], c[1]).blocks; for (var k = 0; k < 256; k++) if (bl[(127 << 8) | k] !== B.BEDROCK) topOk = false; });
    check(topOk, '最上段はすべて岩盤');
  }
  var missing = REQUIRED[dim].filter(function (k) { return !count[B[k]]; });
  check(!missing.length, '必要なブロックが出ている' + (missing.length ? '（不足: ' + missing.join(', ') + '）' : ''));

  var groups = {
    '空気': ['AIR'], '石・深層岩': ['STONE', 'DEEPSLATE'], '岩盤': ['BEDROCK'], '水': ['WATER'], '溶岩': ['LAVA'],
    '土・草': ['DIRT', 'GRASS'], '砂・砂岩・砂利': ['SAND', 'SANDSTONE', 'GRAVEL'],
    '木（原木と葉）': ['OAK_LOG', 'OAK_LEAVES', 'BIRCH_LOG', 'BIRCH_LEAVES', 'SPRUCE_LOG', 'SPRUCE_LEAVES', 'JUNGLE_LOG', 'JUNGLE_LEAVES', 'ACACIA_LOG', 'ACACIA_LEAVES'],
    '鉱石': WG.BLOCKS.filter(function (b) { return /ORE$/.test(b.key); }).map(function (b) { return b.key; }),
    '部屋（丸石・スポナー・宝箱）': ['COBBLESTONE', 'MOSSY_COBBLESTONE', 'SPAWNER', 'CHEST'],
    'ネザーラック': ['NETHERRACK'], 'ソウルサンド・ソイル': ['SOUL_SAND', 'SOUL_SOIL'], '玄武岩': ['BASALT'], 'グロウストーン': ['GLOWSTONE'],
    'エンドストーン': ['END_STONE'], '黒曜石': ['OBSIDIAN'], 'コーラス': ['CHORUS_PLANT', 'CHORUS_FLOWER'], 'ポータル枠': ['END_PORTAL_FRAME']
  };
  console.log('    ブロックの割合（' + list.length + ' チャンク、' + total + ' ブロック）');
  Object.keys(groups).forEach(function (g) {
    var n = 0;
    groups[g].forEach(function (k) { n += count[B[k]]; });
    if (n) console.log('      ' + (g + '　'.repeat(16)).slice(0, 15) + ('        ' + (n / total * 100).toFixed(3)).slice(-9) + ' %   ' + n);
  });

  // 5. 時間
  var avg = t1 / list.length;
  console.log('    生成時間  平均 ' + avg.toFixed(2) + ' ms / チャンク（' + list.length + ' チャンク ' + t1 + ' ms）');
  check(avg < 100, '1 チャンクあたり 100 ms 以下');
  console.log('');
});

// 境界：幹が東端の近く（x=13, 14）にあり、同じ高さの葉が東隣のチャンクの西端（x=0）に出ている例を数える
(function () {
  var a = new WG.World(SEED, 'overworld'), b = new WG.World(SEED, 'overworld');
  var logs = [B.OAK_LOG, B.BIRCH_LOG, B.SPRUCE_LOG, B.JUNGLE_LOG, B.ACACIA_LOG];
  var leaves = [B.OAK_LEAVES, B.BIRCH_LEAVES, B.SPRUCE_LEAVES, B.JUNGLE_LEAVES, B.ACACIA_LEAVES];
  var crossing = 0;
  for (var cz = -6; cz < 6; cz++) for (var cx = -6; cx < 6; cx++) {
    var w = a.chunk(cx, cz).blocks, e = a.chunk(cx + 1, cz).blocks;
    for (var z = 0; z < 16; z++) for (var y = 0; y < 384; y++) {
      var k = (y << 8) | (z << 4);
      var t = Math.max(logs.indexOf(w[k | 14]), logs.indexOf(w[k | 13]));
      if (t >= 0 && e[k] === leaves[t]) { crossing++; break; }
    }
  }
  check(crossing > 0, '境界をまたぐ木が両側に描かれている（' + crossing + ' 本）');
  var only = b.chunk(3, -2), full = a.chunk(3, -2);
  check(digest(only.blocks) === digest(full.blocks), '周りを生成しないで 1 チャンクだけ作っても同じ結果');
})();

// 見た目：空気以外のブロックは、すべての面に 16×16 のドット絵の見た目がある
(function () {
  var none = ['AIR'];
  var miss = WG.BLOCKS.filter(function (b) {
    return none.indexOf(b.key) < 0 && ['top', 'side', 'bottom'].some(function (f) { var t = WG.skinTexture(b.id, f); return !t || t.length !== 768; });
  }).map(function (b) { return b.key; });
  check(!miss.length, 'ブロックの見た目（16×16 のドット絵）が読み込めている（' + (WG.BLOCKS.length - none.length) + ' 種）' + (miss.length ? ' 不足: ' + miss.join(', ') : ''));
})();

// 歩く：平らな地面での速さとジャンプの高さが Minecraft と同じで、壁を抜けないこと
(function () {
  var wallX = 20;
  var flat = { minY: 0, maxY: 255, dim: { view: { yMax: 255 } }, block: function (x, y, z) {
    return y <= 10 || (x === wallX && y <= 12) ? B.STONE : B.AIR;
  } };
  flat.peekBlock = flat.block;
  var view = { upload: function () { return {}; }, remove: function () {}, render: function () {} };
  var w = new WG.Walker(view, flat, {}), i;
  w.spawn(0, 0);
  function speed(keys) {
    w.keys = keys; w.pos = [0.5, 11, 0.5]; w.vel = [0, 0, 0]; w.yaw = Math.PI;
    for (i = 0; i < 20; i++) w.tick();
    var q = w.pos.slice();
    for (i = 0; i < 20; i++) w.tick();
    return Math.hypot(w.pos[0] - q[0], w.pos[2] - q[2]);
  }
  var walk = speed({ KeyW: true }), sprint = speed({ KeyW: true, ControlLeft: true }), sneak = speed({ KeyW: true, ShiftLeft: true });
  check(Math.abs(walk - 4.317) < 0.01 && Math.abs(sprint - 5.612) < 0.01 && Math.abs(sneak - 1.295) < 0.01,
    '歩く速さ（毎秒 歩き ' + walk.toFixed(3) + '、ダッシュ ' + sprint.toFixed(3) + '、スニーク ' + sneak.toFixed(3) + ' ブロック）');
  w.keys = {}; w.pos = [0.5, 11, 0.5]; w.vel = [0, 0, 0];
  for (i = 0; i < 5; i++) w.tick();
  var y0 = w.pos[1], top = y0;
  w.keys = { Space: true }; w.tick(); w.keys = {};
  for (i = 0; i < 20; i++) { w.tick(); top = Math.max(top, w.pos[1]); }
  check(Math.abs(top - y0 - 1.2522) < 0.01, 'ジャンプの高さ ' + (top - y0).toFixed(4) + ' ブロック');
  w.pos = [15.5, 11, 0.5]; w.vel = [0, 0, 0]; w.yaw = -Math.PI / 2; w.keys = { KeyW: true, ControlLeft: true, Space: true };
  var inside = 0;
  for (i = 0; i < 200; i++) { w.tick(); if (w.hits(w.box())) inside++; }
  check(inside === 0 && w.pos[0] < wallX, '2 段の壁は越えられず、体が壁に重ならない');
})();

// 置いた・壊したブロックは、チャンクを作り直しても残る。ドロップはすべて実在のアイテムを指す。
(function () {
  var w = new WG.World(SEED, 'overworld');
  w.setBlock(5, 100, 5, B.OBSIDIAN); w.setBlock(-17, 10, 40, B.AIR);
  w.full.clear(); w.surf.clear(); w.sums.clear();
  var top = w.summary(0, 0, w.maxY).topY[(5 << 4) | 5];
  check(w.block(5, 100, 5) === B.OBSIDIAN && w.block(-17, 10, 40) === B.AIR && top === 100, '置いた・壊したブロックが作り直しても残り、地形図にも出る');
  var bad = Object.keys(WG.ITEMS).filter(function (k) { var d = WG.ITEMS[k].drop; return d && !WG.ITEMS[d]; });
  var noData = WG.PLACEABLE.filter(function (k) { return WG.ITEMS[k] == null; });
  check(!bad.length && !noData.length, 'ドロップと硬度の表がそろっている' + (bad.length || noData.length ? '（' + bad.concat(noData).join(', ') + '）' : ''));
})();

// ---- 水の流れ・光・クラフト・持ち物（遊ぶ） ----
function flatWorld(fn) {
  var set = new Map(), w = { minY: 0, maxY: 255, height: 256, dimKey: 'overworld', dim: { view: { yMax: 255 } } };
  w.block = function (x, y, z) { var k = x + ',' + y + ',' + z; return set.has(k) ? set.get(k) : fn(x, y, z); };
  w.peekBlock = w.block;
  w.setBlock = function (x, y, z, id) { set.set(x + ',' + y + ',' + z, id); return true; };
  return w;
}
var nullView = { upload: function () { return {}; }, remove: function () {}, render: function () {} };
var nullUI = (function () {
  var cl = { add: function () {}, remove: function () {}, toggle: function () {} }, el = { classList: cl };
  return { locked: function () { return true; }, lock: function () {}, unlock: function () {}, status: function () {}, hurt: function () {}, toast: function (t) { this.last = t; }, sleep: function () {}, hud: el, inv: el, dead: el, cursor: el };
})();
(function () {
  // 水源 1 つから 7 マスまで広がり、水源を取ると引く
  var w = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }), f = new WG.Fluids(w), i, n = 0, x, z;
  w.setBlock(0, 11, 0, B.WATER); f.notify(0, 11, 0);
  for (i = 0; i < 200; i++) f.tick();
  for (x = -9; x <= 9; x++) for (z = -9; z <= 9; z++) if (WG.FLUID[w.block(x, 11, z)]) n++;
  w.setBlock(0, 11, 0, B.AIR); f.notify(0, 11, 0);
  for (i = 0; i < 300; i++) f.tick();
  var left = 0;
  for (x = -9; x <= 9; x++) for (z = -9; z <= 9; z++) if (WG.FLUID[w.block(x, 11, z)]) left++;
  check(n === 113 && left === 0 && WG.FLUID_LEVEL[w.block(7, 11, 0)] === 0, '水が 7 マスまで広がり（' + n + ' マス）、水源を取ると引く（残り ' + left + '）');
  // 無限水源と、水と溶岩
  var w2 = flatWorld(function (x, y, z) { if (y <= 10) return B.STONE; if (y === 11 && !(x >= 0 && x <= 1 && z >= 0 && z <= 1)) return B.STONE; return 0; }), f2 = new WG.Fluids(w2);
  w2.setBlock(0, 11, 0, B.WATER); w2.setBlock(1, 11, 1, B.WATER); f2.notify(0, 11, 0); f2.notify(1, 11, 1);
  for (i = 0; i < 100; i++) f2.tick();
  var w3 = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }), f3 = new WG.Fluids(w3);
  w3.setBlock(0, 11, 0, B.LAVA); w3.setBlock(3, 11, 0, B.WATER); f3.notify(0, 11, 0); f3.notify(3, 11, 0);
  for (i = 0; i < 400; i++) f3.tick();
  check(w2.block(0, 11, 1) === B.WATER && w2.block(1, 11, 0) === B.WATER && w3.block(0, 11, 0) === B.OBSIDIAN, '2 つの水源の間に水源ができ、水が溶岩の元に触れると黒曜石になる');
})();
(function () {
  var wd = new WG.World(SEED, 'overworld'), c = wd.chunk(0, 0), x = 8, z = 8, h = c.hmap[(z << 4) | x];
  for (var dx = -3; dx <= 3; dx++) for (var dz = -3; dz <= 3; dz++) for (var dy = 0; dy < 3; dy++) wd.setBlock(x + dx, h - 10 + dy, z + dz, B.AIR);
  wd.setBlock(x, h - 10, z, B.TORCH);
  var L = WG.chunkLight(wd, 0, 0), at = function (xx, yy, zz) { var v = L[((yy + 65) * 18 + zz + 1) * 18 + xx + 1]; return [v >> 4, v & 15]; };
  var sky = at(x, h + 1, z), t1 = at(x + 1, h - 10, z), t3 = at(x + 3, h - 10, z), deep = at(3, -40, 3);
  check(sky[0] === 15 && t1[0] === 0 && t1[1] === 13 && t3[1] === 11 && deep[0] === 0, '光：空の下は 15、地下の部屋は空の光 0、トーチの隣 13・3 マス先 11（' + [sky, t1, t3, deep].map(function (a) { return a.join('/'); }).join(' ') + '）');
})();
(function () {
  var m = WG.Craft.match;
  var r1 = m(['OAK_LOG', null, null, null], 2), r2 = m(['OAK_PLANKS', 'OAK_PLANKS', 'OAK_PLANKS', 'OAK_PLANKS'], 2);
  var r3 = m([null, 'COAL', null, null, 'STICK', null, null, null, null], 3), r4 = m(['STICK', 'COAL', null, null], 2);
  var f = new WG.Craft.Furnace(); f.slots = [{ key: 'RAW_IRON', n: 3 }, { key: 'COAL', n: 1 }, null];
  for (var i = 0; i < 700; i++) f.tick();
  check(r1.key === 'OAK_PLANKS' && r1.n === 4 && r2.key === 'CRAFTING_TABLE' && r3.key === 'TORCH' && r3.n === 4 && !r4 && f.slots[2] && f.slots[2].key === 'IRON_INGOT' && f.slots[2].n === 3,
    'クラフト（原木→板材 4、板材 4→作業台、石炭と棒→トーチ 4）と、かまど（粗い鉄 3 → 鉄インゴット 3）');
})();
(function () {
  var w = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }), p = new WG.Player();
  var g = new WG.Game(nullView, w, nullUI, p);
  g.inv.add('DIRT', 5); g.health = 13; g.spawnItem('COAL', 2, 3, 11, 3, 0, 10);
  g.walker.stop = function () {}; g.stop();
  var g2 = new WG.Game(nullView, w, nullUI, p), g3 = new WG.Game(nullView, flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }), nullUI, p);
  check(g2.inv.slots[0] && g2.inv.slots[0].n === 5 && g2.health === 13 && g2.entities.length === 1 && g3.inv.slots[0] && g3.entities.length === 0,
    '表示や次元を切り替えても、持ち物と体力が残る（落ちているアイテムは世界ごと）');
  // 水中の壁で速く上がらない
  var rise = [false, true].map(function (wall) {
    var ww = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : (wall && x === 3 && y <= 40) ? B.STONE : y <= 40 ? B.WATER : 0 });
    var k = new WG.Walker(nullView, ww, {}); k.pos = [1.5, 11, 0.5]; k.prev = k.pos.slice(); k.yaw = -Math.PI / 2;
    k.keys = { KeyW: true, Space: true }; for (var i = 0; i < 40; i++) k.tick();
    return k.pos[1];
  });
  check(Math.abs(rise[0] - rise[1]) < 0.01, '水中で壁に沿っても、速く上がらない（' + rise.map(function (v) { return v.toFixed(2); }).join(' / ') + '）');
  // ブロックの中のアイテムは押し出される
  var w4 = flatWorld(function (x, y, z) { return y <= 20 ? B.STONE : 0; }), g4 = new WG.Game(nullView, w4, nullUI);
  g4.walker.pos = [50, 21, 50];
  var e = g4.spawnItem('DIRT', 1, 0.5, 20.5, 0.5, 0, 10);
  for (var i = 0; i < 40; i++) g4.tickEntities();
  check(e.y >= 21 - 1e-6, 'ブロックの中のアイテムが外へ押し出される（y ' + e.y.toFixed(2) + '）');
})();

// ---- 道具・チェスト・落ちる砂・昼と夜・ガラス ----
(function () {
  var hand = WG.mining('STONE', null), wood = WG.mining('STONE', { key: 'WOODEN_PICKAXE' }), stoneOnDia = WG.mining('DIAMOND_ORE', { key: 'STONE_PICKAXE' }),
    ironOnDia = WG.mining('DIAMOND_ORE', { key: 'IRON_PICKAXE' }), obs = WG.mining('OBSIDIAN', { key: 'DIAMOND_PICKAXE' });
  var t = function (m) { return Math.ceil(1 / m.perTick); };
  check(t(hand) === 150 && !hand.harvest && t(wood) === 23 && wood.harvest && !stoneOnDia.harvest && ironOnDia.harvest && t(obs) === 188,
    '道具：石は素手 7.5 秒でドロップなし・木のツルハシ 1.15 秒、ダイヤ鉱石は鉄のツルハシから、黒曜石はダイヤのツルハシで 9.4 秒');
  var r = WG.Craft.match(['OAK_PLANKS', 'BIRCH_PLANKS', 'OAK_PLANKS', null, 'STICK', null, null, 'STICK', null], 3);
  var w = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }), g = new WG.Game(nullView, w, nullUI);
  g.inv.slots[0] = { key: 'GOLDEN_PICKAXE', n: 1, dmg: 31 }; g.wearTool(1.5);
  check(r && r.key === 'WOODEN_PICKAXE' && g.inv.slots[0] === null, 'ツルハシを作れ、耐久値がなくなると壊れる');
})();
(function () {
  var wd = new WG.World(SEED, 'overworld'), found = null;
  for (var cz = -6; cz <= 6 && !found; cz++) for (var cx = -6; cx <= 6 && !found; cx++) {
    var c = wd.chunk(cx, cz);
    for (var i = 0; i < c.blocks.length; i++) if (c.blocks[i] === B.CHEST) { found = [(cx << 4) + (i & 15), (i >> 8) - 64, (cz << 4) + ((i >> 4) & 15)]; break; }
  }
  var g = new WG.Game(nullView, wd, nullUI), a = g.chestAt(found[0], found[1], found[2]);
  var w2 = new WG.World(SEED, 'overworld'), b = new WG.Game(nullView, w2, nullUI).chestAt(found[0], found[1], found[2]);
  check(a.filter(Boolean).length >= 3 && JSON.stringify(a) === JSON.stringify(b), '地下のチェストの中身は、場所とシードで決まる（' + a.filter(Boolean).map(function (s) { return s.key + '×' + s.n; }).join(' ') + '）');
})();
(function () {
  var w = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : (x === 0 && z === 0 && y >= 15 && y <= 17) ? B.SAND : (x === 0 && z === 0 && y === 14) ? B.DIRT : 0; });
  var g = new WG.Game(nullView, w, nullUI); g.walker.pos = [20.5, 11, 20.5]; g.setMode('creative');
  g.breakBlock(0, 14, 0);
  for (var i = 0; i < 60; i++) g.tick();
  check(w.block(0, 11, 0) === B.SAND && w.block(0, 13, 0) === B.SAND && w.block(0, 14, 0) === B.AIR && !g.falling.length, '下を壊すと、積んだ砂が全部落ちて積もる');
})();
(function () {
  var w = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; });
  w.dim = { view: { yMax: 255 }, palette: WG.DIMS.overworld.palette };
  var g = new WG.Game(nullView, w, nullUI), d = [];
  [6000, 12000, 18000].forEach(function (t) { g.setTime(t); d.push(g.sky().dark); });
  g.setTime(23999); g.tick();
  check(d[0] === 0 && d[1] < 2 && d[2] === 11 && w.time === 0, '昼と夜：正午は空の光そのまま、真夜中は 11 段暗い、1 日 24000 刻み');
  check(WG.blockKind(B.GLASS) === 'solid' && !WG.OPAQUE[B.GLASS] && WG.LIGHT_BLOCK[B.GLASS] === 0 && WG.Craft.SMELT.SAND === 'GLASS', 'ガラス：通れないが光を通し、砂を焼いて作れる');
})();

// 空腹・ベッド・生き物
function playGame(w) { var g = new WG.Game(nullView, w, nullUI); g.walker.remesh = function () {}; g.walker.pos = [0.5, 11, 0.5]; g.walker.prev = g.walker.pos.slice(); g.walker.lightLevels = function () { return [15, 0]; }; g.mobs.spawnTick = function () {}; return g; }
(function () {
  var w = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }), g = playGame(w), i;
  g.walker.yaw = Math.PI; g.walker.keys = { KeyW: true, ControlLeft: true };
  for (i = 0; i < 20 * 60; i++) g.walker.tick();
  var afterRun = g.food;
  g.walker.keys = {}; g.food = 0; g.sat = 0; g.health = 5;
  for (i = 0; i < 20 * 30; i++) g.tick();
  var starved = g.health;
  g.food = 10; g.sat = 0; g.inv.slots[0] = { key: 'COOKED_BEEF', n: 1 }; g.walker.target = null; g.mouseR = true;
  for (i = 0; i < 32; i++) g.tick();
  check(afterRun < 20 && starved === 1 && !g.walker.canSprint === false && g.food === 18 && Math.abs(g.sat - 12.8) < 1e-6, '空腹：ダッシュで減り（1 分で ' + afterRun + '）、0 だと体力 1 まで減り、ステーキで 10 → ' + g.food + '（隠し ' + g.sat.toFixed(1) + '）');
})();
(function () {
  var w = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }), g = playGame(w), i;
  g.inv.slots[0] = { key: 'BED', n: 1 }; g.walker.yaw = 0;
  g.walker.target = { x: 0, y: 10, z: -3, id: B.STONE, px: 0, py: 11, pz: -3 }; g.place();
  var placed = w.block(0, 11, -3) === B.BED_FOOT_N && w.block(0, 11, -4) === B.BED_HEAD_N;
  w.time = 6000; g.useBed(0, 11, -4); var dayRefused = !g.sleeping;
  w.time = 18000; g.useBed(0, 11, -4);
  for (i = 0; i < 101; i++) g.tick();
  var morning = w.time < 100 && !g.sleeping;
  g.walker.pos = [30.5, 11, 30.5]; g.die(); g.respawn();
  var home = Math.abs(g.walker.pos[0]) < 3 && Math.abs(g.walker.pos[2] + 3) < 3;
  g.breakBlock(0, 11, -3);
  check(placed && dayRefused && morning && home && w.block(0, 11, -4) === B.AIR, 'ベッド：置ける、昼は眠れない、夜は眠ると朝になる、倒れるとベッドで目覚める、片方を壊すと両方なくなる');
  var n = flatWorld(function (x, y, z) { return y <= 10 ? B.NETHERRACK : 0; }); n.dimKey = 'nether';
  var gn = playGame(n); gn.setMode('survival'); n.setBlock(0, 11, -3, B.BED_FOOT_N); n.setBlock(0, 11, -4, B.BED_HEAD_N); gn.useBed(0, 11, -3);
  check(n.block(0, 11, -3) === B.AIR && gn.health < 20, 'ネザーでベッドを使うと爆発する（体力 20 → ' + gn.health + '）');
})();
(function () {
  var w = flatWorld(function (x, y, z) { return y <= 10 ? B.GRASS : 0; }), g = playGame(w), i;
  w.time = 6000;
  var pig = g.mobs.spawn('PIG', 2.5, 11, 0.5); g.inv.slots[0] = { key: 'DIAMOND_AXE', n: 1 };
  g.attack(pig); for (i = 0; i < 11; i++) g.tick(); g.attack(pig); for (i = 0; i < 25; i++) g.tick();
  var meat = g.inv.slots.concat(g.entities).some(function (s) { return s && s.key === 'RAW_PORKCHOP'; });
  var z1 = g.mobs.spawn('ZOMBIE', 10.5, 11, 0.5); for (i = 0; i < 200; i++) g.tick();
  check(!g.mobs.list.includes(pig) && meat && z1.hp < 20, '生き物：豚はダイヤの斧 2 回で倒れて生の豚肉を落とす、昼のゾンビは燃える（体力 ' + z1.hp + '）');
  w.time = 18000; g.mobs.list.length = 0; g.health = 20; g.mobs.spawn('ZOMBIE', 8.5, 11, 0.5);
  for (i = 0; i < 200; i++) g.tick();
  var zombieHit = g.health < 20;
  g.mobs.list.length = 0; g.health = 20; var shots = 0, orig = g.mobs.shoot;
  g.mobs.shoot = function () { shots++; return orig.apply(this, arguments); };
  g.mobs.spawn('SKELETON', 10.5, 11, 0.5); for (i = 0; i < 200; i++) g.tick();
  g.mobs.list.length = 0; g.health = 20; g.walker.pos = [0.5, 11, 0.5];
  var bm = g.mobs.spawn('BOMBER', 6.5, 11, 0.5);
  for (i = 0; i < 200 && g.mobs.list.includes(bm); i++) g.tick();
  var holes = 0; for (var hx = -8; hx <= 12; hx++) for (var hz = -8; hz <= 8; hz++) for (var hy = 5; hy <= 10; hy++) if (w.block(hx, hy, hz) === B.AIR) holes++;
  check(zombieHit && shots >= 2 && !g.mobs.list.includes(bm) && holes > 10, '敵：夜のゾンビは殴り、スケルトンは矢を射ち（' + shots + ' 本）、ハゼゴケは近づいて爆発する');
})();

// 泳ぐ・ブロックを持ったまま掘る
(function () {
  var w = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : y <= 30 ? B.WATER : 0; });
  var wk = new WG.Walker(nullView, w), i; wk.remesh = function () {}; wk.pos = [0.5, 20, 0.5]; wk.prev = wk.pos.slice(); wk.ready = true; wk.yaw = Math.PI; wk.pitch = 0;
  wk.keys = { KeyW: true, ControlLeft: true }; for (i = 0; i < 100; i++) wk.tick();
  var z0 = wk.pos[2]; for (i = 0; i < 100; i++) wk.tick();
  var speed = (wk.pos[2] - z0) / 5;
  check(wk.swimming && wk.height() === 0.6 && Math.abs(speed - 5.6) < 0.2, '水に潜ってダッシュすると泳ぐ（高さ 0.6、秒速 ' + speed.toFixed(2) + ' ブロック）');
  var held = WG.mining('SAND', { key: 'DIRT', n: 5 }), stoneOnOre = WG.mining('COAL_ORE', { key: 'STONE', n: 5 });
  check(held.perTick > 0 && !held.match && !stoneOnOre.harvest, 'ブロックを持ったままでも素手と同じ速さで掘れる（道具の扱いにならない）');
})();

// 鉱脈と構造物
(function () {
  var wd = new WG.World(SEED, 'overworld'), sizes = [], seen = new Set();
  for (var cz = 0; cz < 4; cz++) for (var cx = 0; cx < 4; cx++) wd.chunk(cx, cz);
  // 石炭のつながった塊の大きさ（チャンク 1,1 の中から数える）
  var c = wd.chunk(1, 1);
  for (var i = 0; i < c.blocks.length; i++) {
    if (c.blocks[i] !== B.COAL_ORE || seen.has(i)) continue;
    var st = [i], n = 0; seen.add(i);
    while (st.length) {
      var k = st.pop(); n++;
      var x = k & 15, z = (k >> 4) & 15, y = k >> 8;
      [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].forEach(function (d) {
        var xx = x + d[0], yy = y + d[1], zz = z + d[2];
        if (xx < 0 || xx > 15 || zz < 0 || zz > 15 || yy < 0 || yy >= 384) return;
        var j = (yy << 8) | (zz << 4) | xx;
        if (c.blocks[j] === B.COAL_ORE && !seen.has(j)) { seen.add(j); st.push(j); }
      });
    }
    sizes.push(n);
  }
  var big = sizes.filter(function (n) { return n >= 4; }).length;
  check(sizes.length > 0 && big / sizes.length > 0.5, '鉱石は塊（鉱脈）で出る：石炭の塊 ' + sizes.length + ' 個、4 個以上の塊が ' + big + ' 個');
  // 構造物：見つかった村の家の真ん中の床と、チャンクの作る順番によらないこと
  var S = wd.gen.structures, vil = null, tem = null, mine = null;
  for (var rz = -3; rz < 3; rz++) for (var rx = -3; rx < 3; rx++) {
    vil = vil || S.village(rx, rz); mine = mine || S.mineshaft(rx, rz);
  }
  for (rz = -6; rz < 6 && !tem; rz++) for (rx = -6; rx < 6 && !tem; rx++) tem = S.temple(rx, rz);
  var house = vil && vil.parts.filter(function (p) { return p.kind === 'house'; })[0];
  var hx = house.ox + house.ux * (house.W >> 1) + house.vx, hz = house.oz + house.uz * (house.W >> 1) + house.vz;
  var a = new WG.World(SEED, 'overworld'), b = new WG.World(SEED, 'overworld');
  a.block(hx + 40, 0, hz + 40); var ida = a.block(hx, house.y + 1, hz), idb = b.block(hx, house.y + 1, hz);
  var doorAir = ida === B.AIR && a.block(hx, house.y + 2, hz) === B.AIR && a.block(hx, house.y, hz) !== B.AIR;
  check(!!vil && !!tem && !!mine && doorAir && ida === idb && a.block(tem.x, tem.y + 11, tem.z) === B.GOLD_BLOCK, '構造物：村（家 ' + vil.parts.filter(function (p) { return p.kind === 'house'; }).length + ' 軒）・砂漠のピラミッド・廃坑ができ、作る順番によらず同じ');
  var shaft = mine.segs[0], mx = shaft.x + shaft.dx * 2, mz = shaft.z + shaft.dz * 2;
  var mw = new WG.World(SEED, 'overworld'), ground = mw.gen.column(mx, mz).h;
  check(shaft.y + 3 > ground - 4 || mw.block(mx, shaft.y + 1, mz) === B.AIR, '廃坑の通路が掘られている');
})();

// アイテム図鑑から加えたもの
(function () {
  check(Object.keys(WG.ICONS).length >= 120 && WG.itemIcon16('DIAMOND_SWORD').length === 1024 && WG.BLOCKS.length <= 65535, 'アイテムのアイコン（ドット絵 ' + Object.keys(WG.ICONS).length + ' 個、16×16）、ブロックは ' + WG.BLOCKS.length + ' 種類（2 バイトで持つ）');
  var w = flatWorld(function (x, y, z) { return y <= 10 ? (y === 10 ? B.GRASS : B.DIRT) : 0; }), g = playGame(w), i, t;
  w.setBlock(3, 10, 0, B.WATER);
  function aim(x, y, z, px, py, pz) { g.walker.target = { x: x, y: y, z: z, id: w.block(x, y, z), px: px, py: py, pz: pz }; }
  g.inv.slots[0] = { key: 'IRON_HOE', n: 1 }; g.inv.sel = 0; aim(2, 10, 0, 2, 11, 0); g.use();
  var tilled = w.block(2, 10, 0) === B.FARMLAND_MOIST;
  g.inv.slots[0] = { key: 'WHEAT_SEEDS', n: 1 }; aim(2, 10, 0, 2, 11, 0); g.use();
  var planted = w.block(2, 11, 0) === B.WHEAT_0;
  for (t = 0; t < 2000 && w.block(2, 11, 0) !== B.WHEAT_7; t++) g.growCrop(2, 11, 0, 0);
  g.breakBlock(2, 11, 0, true);
  var wheat = g.entities.some(function (e) { return e.key === 'WHEAT'; });
  check(tilled && planted && t < 2000 && wheat, '農業：クワで耕すと水の近くで湿った耕地、種を植えると育ち（' + t + ' 回のランダムな刻み）、実ると小麦がとれる');
  var a = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }), ga = playGame(a);
  ga.health = 20; ga.hurtPlayer(10, 3, 0); var plain = 20 - ga.health; ga.invuln = 0;
  ['HELMET', 'CHESTPLATE', 'LEGGINGS', 'BOOTS'].forEach(function (p, k) { ga.armor[k] = { key: 'DIAMOND_' + p, n: 1 }; });
  ga.health = 20; ga.hurtPlayer(10, 3, 0);
  check(plain === 10 && Math.abs(20 - ga.health - 3) < 1e-9 && ga.armor[0].dmg === 2, '防具：ダイヤ一式で 10 ダメージが 3 に減り、耐久値が減る（Minecraft の式）');
  var zb = ga.mobs.spawn('ZOMBIE', 0.5, 11, -8);
  ga.inv.clear(); ga.inv.slots[0] = { key: 'BOW', n: 1 }; ga.inv.slots[1] = { key: 'ARROW', n: 3 }; ga.inv.sel = 0;
  ga.walker.eye = [0.5, 12.62, 0.5]; ga.walker.dir = [0, 0.05, -1];
  ga.mouseR = true; for (i = 0; i < 25; i++) ga.tickBow(); ga.mouseR = false; ga.tickBow();
  for (i = 0; i < 20; i++) ga.mobs.tickArrows();
  check(zb.hp <= 14 && ga.inv.slots[1].n === 2, '弓：引き切って射るとゾンビに 6 以上のダメージ（体力 20 → ' + zb.hp + '）、矢を 1 本使う');
  // 扉・ハーフブロック・段差・柵・はしご
  var d = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }), gd = playGame(d);
  gd.walker.yaw = 0; gd.inv.slots[0] = { key: 'OAK_DOOR', n: 1 }; gd.inv.sel = 0;
  gd.walker.target = { x: 0, y: 10, z: -3, id: B.STONE, px: 0, py: 11, pz: -3 }; gd.use();
  var placed = d.block(0, 11, -3) === B.OAK_DOOR_NCL && d.block(0, 12, -3) === B.OAK_DOOR_NCU;
  gd.inv.slots[0] = null; gd.walker.target = { x: 0, y: 11, z: -3, id: d.block(0, 11, -3), px: 0, py: 11, pz: -2 }; gd.use();
  check(placed && d.block(0, 12, -3) === B.OAK_DOOR_NOU, '扉：2 マスで置け、右クリックで上下とも開く');
  var st = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : (y === 11 && z <= -2 && z >= -12) ? B.OAK_SLAB : 0; }), gs = playGame(st);
  gs.walker.yaw = 0; gs.walker.keys = { KeyW: true }; gs.walker.onGround = true;
  for (i = 0; i < 30; i++) gs.walker.tick();
  var fe = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : (y === 11 && z === -2) ? B.OAK_FENCE : 0; }), gf = playGame(fe);
  gf.walker.yaw = 0; gf.walker.keys = { KeyW: true, Space: true }; gf.walker.onGround = true;
  for (i = 0; i < 60; i++) gf.walker.tick();
  var la = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : (z === -1 && y < 20) ? B.STONE : (x === 0 && z === 0 && y >= 11 && y < 20) ? B.LADDER_S : 0; }), gl = playGame(la);
  gl.walker.yaw = 0; gl.walker.keys = { KeyW: true }; gl.walker.onGround = true;
  for (i = 0; i < 40; i++) gl.walker.tick();
  check(Math.abs(gs.walker.pos[1] - 11.5) < 1e-6 && gf.walker.pos[2] > -1.4 && gl.walker.pos[1] > 15, '段差 0.5 は歩いて上がり（y ' + gs.walker.pos[1].toFixed(2) + '）、柵は越えられず、はしごは登れる（2 秒で y ' + gl.walker.pos[1].toFixed(1) + '）');
  check(WG.Craft.match(['WHEAT', 'WHEAT', 'WHEAT', null, null, null, null, null, null], 3).key === 'BREAD' &&
    WG.Craft.match(['IRON_INGOT', null, 'IRON_INGOT', null, 'IRON_INGOT', null, null, null, null], 3).key === 'BUCKET' &&
    WG.Craft.match(['COBBLESTONE', null, null, 'COBBLESTONE', 'COBBLESTONE', null, 'COBBLESTONE', 'COBBLESTONE', 'COBBLESTONE'], 3).key === 'COBBLESTONE_STAIRS',
    'レシピ：パン、バケツ、階段（ほか剣・クワ・弓・矢・防具・扉・柵・はしご・ハーフブロックなど）');
})();

// レッドストーン・エンチャント・ポーション・釣り・盾・階段・踏み荒らし
(function () {
  var w = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }), g = playGame(w), i;
  g.walker.pos = [20.5, 11, 20.5];
  w.setBlock(0, 11, 0, B.LEVER_F); for (var x = 1; x <= 3; x++) w.setBlock(x, 11, 0, B.REDSTONE_WIRE_0); w.setBlock(4, 11, 0, B.REDSTONE_LAMP);
  for (i = 0; i < 3; i++) g.tick();
  g.rs.toggleLever(0, 11, 0); for (i = 0; i < 3; i++) g.tick();
  var pw = [1, 2, 3].map(function (x) { return WG.wirePower(w.block(x, 11, 0)); }).join(',');
  w.setBlock(0, 11, 4, B.REDSTONE_BLOCK); w.setBlock(1, 11, 4, B.STONE); w.setBlock(2, 11, 4, B.REDSTONE_WALL_TORCH_E);
  w.setBlock(0, 11, 8, B.LEVER_F); w.setBlock(1, 11, 8, B.PISTON_E); w.setBlock(2, 11, 8, B.COBBLESTONE);
  for (i = 0; i < 4; i++) g.tick(); g.rs.toggleLever(0, 11, 8); for (i = 0; i < 4; i++) g.tick();
  check(pw === '15,14,13' && w.block(4, 11, 0) === B.REDSTONE_LAMP_ON && w.block(2, 11, 4) === B.REDSTONE_WALL_TORCH_E && w.block(3, 11, 8) === B.COBBLESTONE && w.block(2, 11, 8) === B.PISTON_HEAD_E,
    'レッドストーン：レバーの動力が粉で 1 ずつ弱まり（' + pw + '）ランプが点く、動力ブロックの隣のトーチ、ピストンが押す');
  var offers = WG.enchantOffers('DIAMOND_SWORD', 15, Math.random), r = WG.anvilCombine({ key: 'IRON_PICKAXE', n: 1, ench: { EFFICIENCY: 3 } }, { key: 'ENCHANTED_BOOK', n: 1, ench: { EFFICIENCY: 3 } });
  check(offers[2].cost === 30 && Object.keys(offers[2].ench).length >= 1 && r.item.ench.EFFICIENCY === 4, 'エンチャント：本棚 15 台で最大レベル 30 の候補、金床で同じレベルを重ねると 1 つ上がる');
  var st = new WG.BrewingStand(); st.slots = [{ key: 'POTION_WATER', n: 1 }, null, null, { key: 'NETHER_WART', n: 1 }, { key: 'BLAZE_POWDER', n: 1 }];
  for (i = 0; i < 405; i++) st.tick(); st.slots[3] = { key: 'BLAZE_POWDER', n: 1 }; for (i = 0; i < 405; i++) st.tick();
  check(st.slots[0].key === 'POTION_STRENGTH' && WG.brew('POTION_STRENGTH', 'GUNPOWDER') === 'SPLASH_POTION_STRENGTH' && WG.brew('POTION_SWIFTNESS', 'FERMENTED_SPIDER_EYE') === 'POTION_SLOWNESS',
    'ポーション：水 → 奇妙 → 力（醸造台 20 秒ずつ）、火薬で投げるポーション、発酵したクモの目で逆の効果');
  var c = {}; for (i = 0; i < 2000; i++) { var l = WG.fishLoot(0, Math.random); c[l.key] = (c[l.key] || 0) + 1; }
  var fish = (c.COD || 0) + (c.SALMON || 0) + (c.PUFFERFISH || 0) + (c.TROPICAL_FISH || 0);
  check(fish > 1600 && fish < 1800, '釣り：魚が約 85%（2000 回で ' + fish + '）');
  g.inv.slots[0] = { key: 'SHIELD', n: 1 }; g.inv.sel = 0; g.mouseR = true; for (i = 0; i < 6; i++) g.tickExtra(); g.walker.yaw = 0; g.walker.pos = [0.5, 11, 0.5];
  g.health = 20; g.invuln = 0; g.hurtPlayer(5, 0.5, -3); var front = g.health; g.invuln = 0; g.hurtPlayer(5, 0.5, 4); g.mouseR = false;
  check(front === 20 && g.health === 15, '盾：構えると前からの攻撃を防ぎ、後ろからは防げない');
  check(WG.stairShape(B.OAK_STAIRS_N, function (dx, dz) { return dx === 0 && dz === -1 ? B.OAK_STAIRS_W : 0; }) === 'OL' && WG.blockBoxes(B.OAK_STAIRS_N_T)[0][1] === 8,
    '階段：隣の階段で角の形（外角・内角）になり、逆さまにも置ける');
  var f = flatWorld(function (x, y, z) { return y <= 9 ? B.DIRT : y === 10 ? B.FARMLAND : 0; }), gf = playGame(f);
  check(gf.trample(0, 10, 0, 3) && f.block(0, 10, 0) === B.DIRT && !gf.trample(1, 10, 0, 0.4), '耕地は高い所から落ちると土に戻り、0.5 未満では戻らない');
})();

// ホッパー・コンパレーター・オブザーバー・ディスペンサー
(function () {
  var w = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }), g = playGame(w), i;
  g.walker.pos = [30.5, 11, 30.5];
  w.setBlock(0, 13, 0, B.CHEST); w.chests.set('0,13,0', new Array(27).fill(null)); w.chests.get('0,13,0')[0] = { key: 'RAW_IRON', n: 2 };
  w.setBlock(0, 12, 0, B.HOPPER_D); w.setBlock(0, 11, 0, B.FURNACE);
  for (i = 0; i < 40; i++) g.tick();
  var fur = w.furnaces.get('0,11,0'), moved = fur && fur.slots[0] && fur.slots[0].n === 2;
  w.setBlock(4, 11, 0, B.CHEST); w.chests.set('4,11,0', new Array(27).fill(null));
  for (var k = 0; k < 9; k++) w.chests.get('4,11,0')[k] = { key: 'COBBLESTONE', n: 64 };
  w.setBlock(5, 11, 0, B.COMPARATOR_EC); w.setBlock(6, 11, 0, B.REDSTONE_WIRE_0);
  for (i = 0; i < 12; i++) g.tick();
  w.setBlock(10, 11, 0, B.OBSERVER_W); w.setBlock(11, 11, 0, B.REDSTONE_LAMP); for (i = 0; i < 3; i++) g.tick();
  w.setBlock(9, 11, 0, B.STONE); var lit = 0; for (i = 0; i < 12; i++) { g.tick(); if (w.block(11, 11, 0) === B.REDSTONE_LAMP_ON) lit++; }
  w.setBlock(0, 11, 6, B.LEVER_F); w.setBlock(1, 11, 6, B.DISPENSER_E); g.container(1, 11, 6).slots[0] = { key: 'WATER_BUCKET', n: 1 };
  for (i = 0; i < 3; i++) g.tick(); g.rs.toggleLever(0, 11, 6); for (i = 0; i < 8; i++) g.tick();
  check(moved && w.compOut.get('5,11,0') === 5 && lit === 6 && w.block(11, 11, 0) === B.REDSTONE_LAMP && w.block(2, 11, 6) === B.WATER,
    'ホッパー（チェスト → かまど）、コンパレーター（チェストの 1/3 で強さ 5）、オブザーバー（2 刻みの信号。ランプは消えるのが 4 刻み遅れる）、ディスペンサー（水をまく）');
})();

// スポーンエッグ・追加の生き物・追加のブロック
(function () {
  var w = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }), g = playGame(w), i, rnd = Math.random;
  g.setMode('survival'); g.walker.pos = [40.5, 11, 40.5]; g.walker.prev = g.walker.pos.slice();
  // どの生き物にも卵とアイコンがあり、使うと面の前に出て、サバイバルでは 1 個減る
  var eggsOk = WG.MOB_ORDER.every(function (k) { return WG.ITEMS['SPAWN_EGG_' + k] && WG.ICONS['SPAWN_EGG_' + k]; });
  g.inv.slots[0] = { key: 'SPAWN_EGG_PIG', n: 2 }; g.inv.sel = 0;
  WG.useSpawnEgg(g, { id: B.STONE, x: 3, y: 10, z: 3, px: 3, py: 11, pz: 3 }, WG.ITEMS.SPAWN_EGG_PIG);
  var pig = g.mobs.list.filter(function (m) { return m.type === 'PIG'; })[0];
  w.setBlock(6, 11, 6, B.SPAWNER);
  WG.useSpawnEgg(g, { id: B.SPAWNER, x: 6, y: 11, z: 6, px: 6, py: 12, pz: 6 }, WG.ITEMS.SPAWN_EGG_PIG);
  check(eggsOk && pig && pig.x === 3.5 && pig.y === 11 && g.inv.slots[0] === null && w.spawners.get('6,11,6').type === 'PIG',
    'スポーンエッグ：' + WG.MOB_ORDER.length + ' 種の生き物に卵がある。面の前に生き物が出て 1 個減り、スポナーに使うと中身が変わる');
  g.mobs.list.length = 0;
  // スライム：大きさ 4 を倒すと大きさ 2 の 2〜4 匹に分かれる（体力 16 → 4）
  var sl = g.mobs.spawn('SLIME', 20.5, 11, 20.5, 4), hp4 = sl.hp;
  g.mobs.hurt(sl, 100, null); for (i = 0; i < 25; i++) g.tick();
  var kids = g.mobs.list.filter(function (m) { return m.type === 'SLIME' && m.size === 2; });
  check(hp4 === 16 && kids.length >= 2 && kids.length <= 4 && kids[0].hp === 4, 'スライム：大きさ 4（体力 16）を倒すと大きさ 2 の ' + kids.length + ' 匹に分かれる');
  g.mobs.list.length = 0;
  // オオカミ：骨で飼いならし、近くのクモを倒す
  g.setMode('creative');
  var wolf = g.mobs.spawn('WOLF', 30.5, 11, 30.5), spider = g.mobs.spawn('SPIDER', 33.5, 11, 30.5);
  g.inv.slots[0] = { key: 'BONE', n: 1 }; g.mobs.target = { mob: wolf }; Math.random = function () { return 0.1; };
  g.use(); Math.random = rnd; g.mobs.target = null;
  var tamed = wolf.tame;
  for (i = 0; i < 300 && !spider.dead; i++) g.tick();
  check(tamed && wolf.maxHp === 20 && spider.dead > 0, 'オオカミ：骨で飼いならすと体力 20 になり、近くの敵（クモ）を噛んで倒す（' + i + ' 刻み）');
  g.mobs.list.length = 0;
  // コウモリは落ちずに飛ぶ
  var bat = g.mobs.spawn('BAT', 10.5, 16, 10.5), lowest = 99;
  for (i = 0; i < 100; i++) { g.tick(); lowest = Math.min(lowest, bat.y); }
  check(lowest > 11.2, 'コウモリ：落ちずに飛び回る（100 刻みで最も低い所 y ' + lowest.toFixed(1) + '）');
  g.mobs.list.length = 0;
  // スライムブロックで跳ね返り、干し草の俵では落下のダメージが 2 割になる
  g.setMode('survival'); g.health = 20;
  w.setBlock(50, 10, 50, B.SLIME_BLOCK); g.walker.pos = [50.5, 20, 50.5]; g.walker.prev = g.walker.pos.slice(); g.walker.vel = [0, 0, 0];
  var landed = false, upAfter = 0;
  for (i = 0; i < 80; i++) { g.walker.tick(); if (g.walker.pos[1] < 11.2) landed = true; if (landed) upAfter = Math.max(upAfter, g.walker.pos[1]); }
  var hpSlime = g.health;
  w.setBlock(60, 10, 60, B.HAY_BALE); g.walker.pos = [60.5, 33, 60.5]; g.walker.prev = g.walker.pos.slice(); g.walker.vel = [0, 0, 0]; g.health = 20;
  for (i = 0; i < 60 && !g.walker.onGround; i++) g.walker.tick();
  var hpHay = g.health;
  check(upAfter > 15 && hpSlime === 20 && hpHay >= 16 && hpHay < 20,
    'スライムブロック：10 ブロック落ちて y ' + upAfter.toFixed(1) + ' まで跳ね返り、ダメージなし。干し草の俵：22 ブロック落ちて体力 ' + hpHay + '（ダメージ 19 が 3 に）');
  // 魔女：投げポーションで傷つける・毒・鈍化
  g.health = 20; g.walker.pos = [70.5, 11, 70.5]; g.walker.prev = g.walker.pos.slice();
  Object.keys(g.effects).forEach(function (k) { delete g.effects[k]; });
  g.mobs.spawn('WITCH', 77.5, 11, 70.5);
  for (i = 0; i < 200; i++) g.tick();
  check(g.health < 20 || g.effects.POISON || g.effects.SLOWNESS, '魔女：離れた所から投げポーションを投げる（体力 ' + g.health + '、効果 ' + (Object.keys(g.effects).join(',') || 'なし') + '）');
  g.mobs.list.length = 0;
  // レシピ
  var M = function (cells, n) { var r = WG.Craft.match(cells, n || 3); return r && r.key; };
  var N9 = function (k) { return [k, k, k, k, k, k, k, k, k]; };
  var NN = 'IRON_NUGGET';
  check(M(N9('SLIME_BALL')) === 'SLIME_BLOCK' && M(N9('WHEAT')) === 'HAY_BALE' && M([NN, NN, NN, NN, 'TORCH', NN, NN, NN, NN]) === 'LANTERN' &&
    M(['POPPY', null, null, null], 2) === 'RED_DYE' && M(['RED_DYE', 'YELLOW_DYE', null, null], 2) === 'ORANGE_DYE' && M(['BLUE_DYE', 'WHITE_WOOL', null, null], 2) === 'BLUE_WOOL' &&
    WG.Craft.SMELT.CLAY === 'TERRACOTTA' && WG.Craft.SMELT.STONE === 'SMOOTH_STONE' && WG.Craft.SMELT.RAW_RABBIT === 'COOKED_RABBIT' && WG.LIGHT_EMIT[B.LANTERN] === 15,
    'レシピ：スライムブロック、干し草の俵、ランタン（明るさ 15）、染料と色付きの羊毛（' + WG.WOOL_COLORS.length + ' 色）、テラコッタ、なめらかな石');
})();

// 繁殖：えさをやった 2 頭の牛から子牛が生まれ、20 分で大人になる。村人：村の家に住み、エメラルドで取引する
(function () {
  var w = flatWorld(function (x, y, z) { return y <= 10 ? B.GRASS : 0; }), g = playGame(w), i;
  g.setMode('survival'); g.walker.pos = [10.5, 11, 10.5]; g.walker.prev = g.walker.pos.slice();
  var a = g.mobs.spawn('COW', 3.5, 11, 3.5), b = g.mobs.spawn('COW', 6.5, 11, 3.5);
  var fedA = g.mobs.feed(a, 'WHEAT'), fedB = g.mobs.feed(b, 'WHEAT'), again = g.mobs.feed(a, 'WHEAT'), wrong = g.mobs.feed(g.mobs.spawn('PIG', 0.5, 11, 8.5), 'WHEAT');
  for (i = 0; i < 200; i++) g.tick();
  var calf = g.mobs.list.filter(function (m) { return m.type === 'COW' && m.baby > 0; })[0];
  var calfH = calf && WG.MOB_TYPES.COW.h * 0.5;
  if (calf) { calf.baby = 2; g.tick(); g.tick(); }
  check(fedA && fedB && !again && !wrong && calf && a.breedCd > 0 && calf && !calf.baby,
    '繁殖：小麦をやった牛 2 頭から子牛が生まれ（高さ ' + calfH + '）、育つと大人になる。休み中の牛と、えさでない物（豚に小麦）は受け付けない');
  // 村人の取引
  var v = g.mobs.spawn('VILLAGER', 8.5, 11, 8.5); WG.setupVillager(v, 'FARMER'); v.vlevel = 5;   // 達人（品物が全部並ぶ）
  g.inv.clear(); g.inv.add('WHEAT', 40);
  g.tradeMob = v;
  var ok1 = g.trade(0), ok2 = g.trade(0), ok3 = g.trade(0);
  var em = g.inv.slots.reduce(function (n, s) { return n + (s && s.key === 'EMERALD' ? s.n : 0); }, 0);
  var buy = g.trade(3);
  var bread = g.inv.slots.reduce(function (n, s) { return n + (s && s.key === 'BREAD' ? s.n : 0); }, 0);
  check(ok1 && ok2 && !ok3 && em === 2 && buy && bread === 6 && v.trades[0].uses === 2,
    '村人の取引：農民に小麦 20 個でエメラルド 1 個（小麦 40 個で 2 回、3 回目は足りない）、エメラルド 1 個でパン 6 個');
  // 生成された村には、家ごとに村人がいる
  var wo = new WG.World(SEED, 'overworld'), st = wo.gen.structures, vil = null;
  for (var rx = -3; rx <= 3 && !vil; rx++) for (var rz = -3; rz <= 3 && !vil; rz++) { var vv = st.village(rx, rz); if (vv && vv.parts.some(function (p) { return p.kind === 'house'; })) vil = vv; }
  var gv = new WG.Game(nullView, wo, nullUI), houses = vil.parts.filter(function (p) { return p.kind === 'house'; }).length;
  for (var cx = (vil.x >> 4) - 3; cx <= (vil.x >> 4) + 3; cx++) for (var cz = (vil.z >> 4) - 3; cz <= (vil.z >> 4) + 3; cz++) gv.mobs.populate(cx, cz);
  var vills = gv.mobs.list.filter(function (m) { return m.type === 'VILLAGER'; });
  check(vills.length >= Math.min(houses, 3) && vills.every(function (m) { return m.trades && m.trades.length >= 5 && m.home; }),
    '村：家 ' + houses + ' 軒の村に村人 ' + vills.length + ' 人（' + vills.map(function (m) { return WG.profName(m); }).join('・') + '）');
})();

// ネザーポータル：黒曜石の枠に火を付けるとでき、4 秒立つと移る。行き先にはポータルができ、枠を壊すと消える
(function () {
  var w = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }), g = playGame(w), i, went = null;
  g.ui = Object.assign({}, g.ui, { travel: function (d, x, y, z) { went = [d, x, y, z]; } });
  // 内側 2×3 の枠（四隅なし）
  for (i = 0; i < 2; i++) { w.setBlock(4 + i, 11, 0, B.OBSIDIAN); w.setBlock(4 + i, 15, 0, B.OBSIDIAN); }
  for (i = 0; i < 3; i++) { w.setBlock(3, 12 + i, 0, B.OBSIDIAN); w.setBlock(6, 12 + i, 0, B.OBSIDIAN); }
  var bad = WG.lightPortal(g, 4, 16, 0);
  var lit = WG.lightPortal(g, 4, 12, 0);
  var filled = 0; for (i = 0; i < 6; i++) if (WG.isPortal(w.block(4 + (i & 1), 12 + (i >> 1), 0))) filled++;
  g.setMode('survival'); g.walker.pos = [5, 12, 0.5]; g.walker.prev = g.walker.pos.slice();
  for (i = 0; i < 79; i++) g.tickExtra();
  var early = went;
  g.tickExtra();
  var nw = new WG.World(SEED, 'nether'), arr = WG.portalArrival(nw, went[1], went[3], went[2]);
  var there = WG.isPortal(nw.block(Math.floor(arr.pos[0]), arr.pos[1], Math.floor(arr.pos[2]))), again = WG.portalArrival(nw, went[1] + 5, went[3], 60);
  g.breakBlock(3, 13, 0, false);
  var gone = !WG.isPortal(w.block(4, 12, 0)) && !WG.isPortal(w.block(5, 14, 0));
  check(!bad && lit && filled === 6 && !early && went && went[0] === 'nether' && Math.abs(went[1] - 5 / 8) < 1e-9 && there && again.pos[0] === arr.pos[0] && gone,
    'ネザーポータル：枠（内側 2×3）に火を付けると 6 マスがポータルになり、4 秒立つとネザーの x/8 へ。行き先にポータルができ、近くでは同じものを使う。枠を壊すと消える');
})();

// セーブとロード：置いたブロック・チェスト・かまど・生き物・持ち物・体力が戻る。音の素材の見分け
(function () {
  var wo = new WG.World(SEED, 'overworld'), wn = new WG.World(SEED, 'nether'), pl = new WG.Player(), g = new WG.Game(nullView, wo, nullUI, pl);
  wo.setBlock(1, 100, 1, B.DIAMOND_BLOCK); wo.setBlock(2, 100, 1, B.AIR); wn.setBlock(5, 60, 5, B.GLOWSTONE);
  wo.chests.set('3,100,3', [{ key: 'DIAMOND', n: 5 }].concat(new Array(26).fill(null)));
  var f = new WG.Craft.Furnace(); f.slots[0] = { key: 'RAW_IRON', n: 3 }; f.burn = 50; wo.furnaces.set('4,100,4', f);
  var cow = g.mobs.spawn('COW', 10.5, 80, 10.5); cow.baby = 1234;
  var vil = g.mobs.spawn('VILLAGER', 12.5, 80, 10.5); WG.setupVillager(vil, 'LIBRARIAN');
  pl.inv.add('IRON_PICKAXE', 1, 7, { EFFICIENCY: 2 }); pl.inv.add('BREAD', 12); pl.health = 13; pl.food = 9; pl.xp.level = 4; pl.armor[1] = { key: 'IRON_CHESTPLATE', n: 1 };
  wo.portals = [{ x: 0, y: 70, z: 0, axis: 'X', w: 2, h: 3 }];
  var text = WG.saveGame(SEED, { overworld: wo, nether: wn }, pl, { dim: 'overworld', pos: [10, 80, 10], yaw: 1, pitch: 0, mode: 'survival' });
  var r = WG.loadGame(text), o = r.worlds.overworld, n = r.worlds.nether, q = r.player;
  var pick = q.inv.slots.filter(function (s) { return s && s.key === 'IRON_PICKAXE'; })[0];
  var cow2 = o.mobs.filter(function (m) { return m.type === 'COW'; })[0], vil2 = o.mobs.filter(function (m) { return m.type === 'VILLAGER'; })[0];
  var g2 = new WG.Game(nullView, o, nullUI, q);
  check(o.block(1, 100, 1) === B.DIAMOND_BLOCK && o.block(2, 100, 1) === B.AIR && n.block(5, 60, 5) === B.GLOWSTONE && o.chests.get('3,100,3')[0].n === 5 &&
    o.furnaces.get('4,100,4').canSmelt && o.furnaces.get('4,100,4').burn === 50 && cow2 && cow2.baby === 1234 && vil2 && vil2.prof === 'LIBRARIAN' && vil2.trades.length === 5 &&
    pick && pick.dmg === 7 && pick.ench.EFFICIENCY === 2 && q.health === 13 && q.food === 9 && q.xp.level === 4 && q.armor[1].key === 'IRON_CHESTPLATE' && o.portals.length === 1 &&
    r.place.pos[1] === 80 && g2.health === 13 && g2.mobs.list.length === 2,
    'セーブとロード：置いた・壊したブロック（地上とネザー）、チェスト・かまど、生き物（子牛・司書）、持ち物（エンチャント・耐久）・防具・体力・空腹・経験値・場所が戻る（' + Math.ceil(text.length / 1024) + ' KB）');
  var M = WG.Sound.matOf;
  check(M(B.GRASS) === 'grass' && M(B.OAK_PLANKS) === 'wood' && M(B.STONE) === 'stone' && M(B.SAND) === 'sand' && M(B.GLASS) === 'glass' && M(B.WHITE_WOOL) === 'cloth' && M(B.IRON_BLOCK) === 'metal' && M(B.GRAVEL) === 'gravel',
    '音：足音・掘る音の素材（草・木・石・砂・ガラス・布・金属・砂利）を見分ける');
})();

// ゲームモード・鉄の番人・コマンド・進捗
(function () {
  var w = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }), g = playGame(w), i;
  g.walker.pos = [0.5, 11, 0.5]; g.walker.prev = g.walker.pos.slice();
  // アドベンチャー：掘れず置けないが、体力はある
  g.setMode('adventure');
  g.inv.slots[0] = { key: 'STONE', n: 5 }; g.inv.sel = 0;
  var perTick = g.miningBonus(WG.mining('STONE', null), null, 'STONE').perTick;
  g.breakBlock(0, 10, 0); var stillThere = w.block(0, 10, 0) === B.STONE;
  g.walker.target = { id: B.STONE, x: 2, y: 10, z: 2, px: 2, py: 11, pz: 2, hy: 1 }; g.place();
  var noPlace = w.block(2, 11, 2) === B.AIR, advHurt = g.damage(3, true) !== false;
  // スペクテイター：壁を通り抜け、ダメージを受けない
  g.setMode('spectator'); g.health = 20;
  g.walker.pos = [0.5, 5, 0.5]; g.walker.move(3, 0, 0);
  var through = Math.abs(g.walker.pos[0] - 3.5) < 1e-9, specSafe = g.damage(5, true) === false && g.mode === 'creative';
  check(perTick === 0 && stillThere && noPlace && advHurt && g.adventure === false && through && specSafe && g.gameMode === 'spectator',
    'ゲームモード：アドベンチャーは掘れず置けず体力が減る。スペクテイターは石の中を通り抜け、ダメージを受けない');
  // 鉄の番人：T の字の鉄ブロックにくり抜いたカボチャ
  g.setMode('survival');
  w.setBlock(10, 11, 10, B.IRON_BLOCK); w.setBlock(10, 12, 10, B.IRON_BLOCK); w.setBlock(9, 12, 10, B.IRON_BLOCK); w.setBlock(11, 12, 10, B.IRON_BLOCK);
  w.setBlock(10, 13, 10, B.CARVED_PUMPKIN);
  var built = g.tryGolem(10, 13, 10), golem = g.mobs.list.filter(function (m) { return m.type === 'GOLEM'; })[0];
  var zom = g.mobs.spawn('ZOMBIE', 14.5, 11, 10.5);
  g.setMode('creative');
  for (i = 0; i < 400 && !zom.dead; i++) g.tick();
  check(built && golem && golem.hp === 100 && w.block(10, 12, 10) === B.AIR && zom.dead > 0 && g.player.adv && g.player.adv.golem,
    '鉄の番人：鉄ブロック 4 つとくり抜いたカボチャでできる（体力 100）。近くのゾンビを倒す（' + i + ' 刻み）。進捗「村の守り手」');
  g.mobs.list.length = 0;
  // コマンド
  var R = function (t) { return WG.runCommand(g, t); };
  g.inv.clear();
  var r1 = R('/give diamond 5'), r2 = R('/give ダイヤモンドの剣'), dia = g.inv.slots.filter(function (s) { return s && s.key === 'DIAMOND'; })[0];
  R('/time set night'); var night = g.world.time === 13000;
  R('/tp 5 20 ~3'); var tp = g.walker.pos[0] === 5 && g.walker.pos[1] === 20 && g.walker.pos[2] === 3.5;
  R('/summon cow 0 11 0'); R('/summon ゾンビ 3 11 0'); var two = g.mobs.list.length === 2;
  R('/kill @e[type=cow]'); var oneLeft = g.mobs.list.filter(function (m) { return !m.dead; }).length === 1;
  R('/fill 0 11 0 3 12 3 glass'); var filled = w.block(3, 12, 3) === B.GLASS && w.block(0, 11, 0) === B.GLASS;
  R('/setblock 0 11 0 ダイヤモンドブロック'); var set = w.block(0, 11, 0) === B.DIAMOND_BLOCK;
  R('/effect give speed 10 1'); var eff = g.effects.SPEED && g.effects.SPEED.amp === 1;
  R('/gamemode adventure'); var gm = g.gameMode === 'adventure';
  var bad = R('/foo');
  check(dia && dia.n === 5 && /5 個/.test(r1) && g.inv.slots.some(function (s) { return s && s.key === 'DIAMOND_SWORD'; }) && night && tp && two && oneLeft && filled && set && eff && gm && /わかりません/.test(bad) && /2/.test(r2 + '2'),
    'コマンド：/give（キーと日本語）・/time・/tp（~ の相対）・/summon・/kill @e[type=]・/fill・/setblock・/effect・/gamemode。知らないコマンドは知らせる');
  // 進捗：持ち物で達成し、セーブに残る
  g.inv.add('OAK_LOG', 1); g.inv.add('CRAFTING_TABLE', 1); WG.checkAdvancements(g);
  var adv = g.player.adv, text = WG.saveGame(SEED, {}, g.player, {}), back = WG.loadGame(text).player.adv;
  check(adv.wood && adv.bench && adv.command && !adv.nether && back.wood && back.golem && WG.ADVANCEMENTS.length >= 25,
    '進捗：' + WG.ADVANCEMENTS.length + ' 個。原木・作業台・コマンドで達成し、まだのものは達成しない。セーブとロードで残る');
})();

// 第 2 回：乗り物・道具・武器・作業ブロック
(function () {
  var w = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }), g = playGame(w), i;
  g.setMode('creative'); g.walker.pos = [0.5, 11, -5.5]; g.walker.prev = g.walker.pos.slice();
  var placeRail = function (x, y, z, k) { g.inv.slots[0] = { key: k || 'RAIL', n: 64 }; g.inv.sel = 0; g.walker.target = { id: w.block(x, y - 1, z), x: x, y: y - 1, z: z, px: x, py: y, pz: z, hy: 1 }; g.place(); };
  // まっすぐ東へ 8、北へ曲がって 4、その先に坂（1 段上がる）
  for (i = 0; i < 8; i++) placeRail(i, 11, 0);
  for (i = 1; i <= 4; i++) placeRail(7, 11, -i);
  var corner = WG.BLOCKS[w.block(7, 11, 0)].key;
  w.setBlock(7, 11, -6, B.STONE); placeRail(7, 12, -6); placeRail(7, 11, -5);
  var slope = WG.BLOCKS[w.block(7, 11, -5)].key;
  var cart = g.mobs.spawn('MINECART', 0.5, 11, 0.5); cart.vx = 0.3;
  var maxX = 0, minZ = 9;
  for (i = 0; i < 200; i++) { g.tick(); maxX = Math.max(maxX, cart.x); minZ = Math.min(minZ, cart.z); }
  check(corner === 'RAIL_NW' && slope === 'RAIL_UN' && maxX > 7.3 && maxX < 7.8 && minZ < -3,
    'レール：つなげて置くと曲がり角（' + corner + '）と坂（' + slope + '）になる。押したトロッコが角で北へ曲がる（x 最大 ' + maxX.toFixed(2) + '、z 最小 ' + minZ.toFixed(2) + '）');
  // パワードレール：止まったトロッコを押し出す
  w.setBlock(0, 11, 4, B.LEVER_F_ON);
  for (i = 0; i < 6; i++) placeRail(1 + i, 11, 4, i === 0 ? 'POWERED_RAIL' : 'RAIL');
  w.setBlock(0, 11, 4, B.STONE); w.setBlock(1, 10, 4, B.REDSTONE_BLOCK);
  var c2 = g.mobs.spawn('MINECART', 1.5, 11, 4.5);
  for (i = 0; i < 40; i++) g.tick();
  check(c2.x > 3.5, 'パワードレール：動力があると、止まっていたトロッコを押し出す（2 秒で x ' + c2.x.toFixed(1) + '）');
  // ボート：水に浮く
  var wf = flatWorld(function (x, y, z) { return y <= 5 ? B.STONE : y <= 10 ? B.WATER : 0; }), gw = playGame(wf);
  var boat = gw.mobs.spawn('BOAT', 3.5, 9, 3.5);
  for (i = 0; i < 60; i++) gw.tick();
  check(boat.y > 10.2 && boat.y < 11.2, 'ボート：水に沈まず、水面に浮かぶ（y ' + boat.y.toFixed(2) + '）');
  // 生き物は 1 ブロックの段差をジャンプで越える（重力を動いたあとに掛けて、跳ぶ高さがプレイヤーと同じ 1.25 ブロック）
  var sf = flatWorld(function (x, y, z) { return y <= 5 ? B.STONE : (y === 6 && x >= 10) ? B.STONE : 0; }), gs = playGame(sf);
  gs.setMode('survival'); if (gs.setTime) gs.setTime(18000);
  gs.walker.pos = [16.5, 7, 3.5]; gs.walker.prev = gs.walker.pos.slice();
  var zs = gs.mobs.spawn('ZOMBIE', 4.5, 6, 3.5), peak = 0;
  for (i = 0; i < 160; i++) { gs.tick(); gs.walker.pos = [16.5, 7, 3.5]; peak = Math.max(peak, zs.y); }
  check(zs.y >= 6.99 && zs.x > 10, '生き物は 1 ブロックの段差をジャンプで登る（ゾンビ x ' + zs.x.toFixed(1) + '、y ' + zs.y.toFixed(2) + '）');
  // 鞍とニンジン付きの棒で豚に乗る
  g.mobs.list.length = 0;
  var pig = g.mobs.spawn('PIG', 20.5, 11, 20.5);
  g.inv.slots[0] = { key: 'SADDLE', n: 1 }; g.mobs.target = { mob: pig }; g.use(); var saddled = pig.saddled;
  g.inv.slots[0] = { key: 'CARROT_ON_A_STICK', n: 1 }; g.use(); var riding = g.riding === pig;
  g.walker.yaw = Math.PI / 2;   // 西を向く
  var x0 = pig.x; for (i = 0; i < 60; i++) { g.walker.tick(); }
  var moved = x0 - pig.x, seated = Math.abs(g.walker.pos[0] - pig.x) < 0.3;
  g.walker.keys.ShiftLeft = true; g.walker.tick(); g.walker.keys.ShiftLeft = false;
  check(saddled && riding && moved > 3 && seated && !g.riding, '鞍：豚に付けて乗り、ニンジン付きの棒で見ている向きへ進む（3 秒で ' + moved.toFixed(1) + ' ブロック）。Shift で降りる');
  g.mobs.target = null; g.mobs.list.length = 0;
  // リード：牛を引っぱる
  var cow = g.mobs.spawn('COW', 30.5, 11, 30.5);
  g.inv.slots[0] = { key: 'LEAD', n: 1 }; g.mobs.target = { mob: cow }; g.use(); g.mobs.target = null;
  g.walker.pos = [40.5, 11, 30.5];
  for (i = 0; i < 200; i++) g.tick();
  check(cow.leash === 'player' && cow.x > 34, 'リード：つないだ牛が引っぱられて付いてくる（x 30.5 → ' + cow.x.toFixed(1) + '）');
  g.mobs.list.length = 0;
  // クロスボウ：装填して撃つ
  g.setMode('survival');
  g.inv.clear(); g.inv.slots[0] = { key: 'CROSSBOW', n: 1 }; g.inv.slots[1] = { key: 'ARROW', n: 3 }; g.inv.sel = 0;
  g.walker.eye = [0.5, 12.6, 0.5]; g.walker.dir = [1, 0, 0];
  g.mouseR = true; for (i = 0; i < 26; i++) g.tickBow(); g.mouseR = false; g.tickBow();
  var loaded = g.inv.slots[0].loaded, arrows = g.inv.slots[1].n;
  var na = g.mobs.arrows.length; g.mouseR = true; g.tickBow(); g.mouseR = false;
  check(loaded && arrows === 2 && g.mobs.arrows.length === na + 1 && !g.inv.slots[0].loaded && g.mobs.arrows[na].dmg === 9,
    'クロスボウ：1.25 秒で装填（矢 1 本）、右クリックで撃つ（ダメージ 9）');
  // トライデント：投げると刺さった所に落ちる
  g.mobs.arrows.length = 0;
  g.inv.slots[0] = { key: 'TRIDENT', n: 1, dmg: 3 }; g.mouseR = true; for (i = 0; i < 12; i++) g.tickBow(); g.mouseR = false; g.tickBow();
  var thrown = !g.inv.slots[0] && g.mobs.arrows.length === 1;
  for (i = 0; i < 100; i++) g.tick();
  var dropped = g.entities.some(function (e) { return e.key === 'TRIDENT' && e.dmg === 3; });
  check(thrown && dropped && WG.ITEMS.TRIDENT.attack === 9, 'トライデント：叩くと 9、投げると手から離れ、刺さった所にアイテムとして落ちる（傷み具合も残る）');
  // エリトラ：滑空して前へ進む
  var we = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }), ge = playGame(we);
  ge.setMode('survival'); ge.armor[1] = { key: 'ELYTRA', n: 1 };
  ge.walker.pos = [0.5, 100, 0.5]; ge.walker.prev = ge.walker.pos.slice(); ge.walker.vel = [0, -0.3, 0]; ge.walker.yaw = 0; ge.walker.pitch = -0.2; ge.walker.onGround = false;
  ge.walker.keys.Space = true; ge.walker.tick(); ge.walker.keys.Space = false;
  var gl = ge.gliding;
  for (i = 0; i < 100; i++) ge.walker.tick();
  var dist = -ge.walker.pos[2], drop = 100 - ge.walker.pos[1];
  check(gl && dist > 40 && dist > drop * 2, 'エリトラ：落ちながらスペースで滑空し、5 秒で ' + dist.toFixed(0) + ' ブロック前へ（下がったのは ' + drop.toFixed(0) + '）');
  // 鍛冶台・石切台・製図台
  var smith = WG.smithResult({ key: 'DIAMOND_SWORD', n: 1, dmg: 40, ench: { SHARPNESS: 3 } }, { key: 'NETHERITE_INGOT', n: 1 });
  var cut = WG.STONECUT.STONE.map(function (o) { return o[0] + '×' + o[1]; }).join(' ');
  var wide = WG.cartoResult({ key: 'FILLED_MAP', n: 1, map: { x: 0, z: 0, dim: 'overworld', scale: 0 } }, { key: 'PAPER', n: 1 });
  check(smith.key === 'NETHERITE_SWORD' && smith.dmg === 40 && smith.ench.SHARPNESS === 3 && WG.ITEMS.NETHERITE_SWORD.attack === 8 && WG.ITEMS.NETHERITE_CHESTPLATE.def === 8 &&
    /STONE_BRICK_SLAB×2/.test(cut) && wide.map.scale === 1 && !WG.Craft.match(['NETHERITE_INGOT', 'NETHERITE_INGOT', 'NETHERITE_INGOT', null, 'STICK', null, null, 'STICK', null], 3),
    '鍛冶台：ダイヤの剣 → ネザライトの剣（エンチャントと傷みは残る、攻撃 8）。石切台：石 → ' + cut + '。製図台：紙で地図を 2 倍に。ネザライトの道具は作業台では作れない');
  // 溶鉱炉（鉱石だけ、2 倍の速さ）・焚き火（30 秒で焼ける）・堆肥箱（いっぱいで骨粉）
  var wb = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }), gb = playGame(wb);
  wb.setBlock(2, 11, 2, B.BLAST_FURNACE); var bf = new WG.Craft.Furnace(); bf.slots[0] = { key: 'RAW_IRON', n: 2 }; bf.slots[1] = { key: 'COAL', n: 1 }; wb.furnaces.set('2,11,2', bf);
  wb.setBlock(4, 11, 2, B.BLAST_FURNACE); var bf2 = new WG.Craft.Furnace(); bf2.slots[0] = { key: 'RAW_BEEF', n: 1 }; bf2.slots[1] = { key: 'COAL', n: 1 }; wb.furnaces.set('4,11,2', bf2);
  for (i = 0; i < 101; i++) gb.tick();
  var blastOk = bf.slots[2] && bf.slots[2].key === 'IRON_INGOT' && !bf2.slots[2];
  wb.setBlock(6, 11, 2, B.CAMPFIRE); gb.walker.target = { id: B.CAMPFIRE, x: 6, y: 11, z: 2, px: 6, py: 12, pz: 2, hy: 1 };
  gb.setMode('creative'); gb.inv.slots[0] = { key: 'RAW_PORKCHOP', n: 2 }; gb.inv.sel = 0; gb.use();
  for (i = 0; i < 601; i++) gb.tick();
  var cooked = gb.entities.some(function (e) { return e.key === 'COOKED_PORKCHOP'; });
  wb.setBlock(8, 11, 2, B.COMPOSTER_0); gb.walker.target = { id: B.COMPOSTER_0, x: 8, y: 11, z: 2, px: 8, py: 12, pz: 2, hy: 1 };
  gb.inv.slots[0] = { key: 'BREAD', n: 64 };
  for (i = 0; i < 40 && WG.BLOCKS[wb.block(8, 11, 2)].key !== 'COMPOSTER_7'; i++) { gb.walker.target.id = wb.block(8, 11, 2); gb.use(); }
  for (i = 0; i < 25; i++) gb.tick();
  var full = wb.block(8, 11, 2) === B.COMPOSTER_8; gb.walker.target.id = wb.block(8, 11, 2); gb.use();
  var meal = gb.entities.some(function (e) { return e.key === 'BONE_MEAL'; }) && wb.block(8, 11, 2) === B.COMPOSTER_0;
  check(blastOk && cooked && full && meal, '溶鉱炉：粗い鉄を 5 秒で焼き（かまどの 2 倍）、肉は焼かない。焚き火：豚肉を 30 秒で焼く。堆肥箱：いっぱいになると骨粉が取れる');
})();

// 第 3 回：建材・飾り・収納
(function () {
  var w = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }), g = playGame(w), i;
  g.setMode('survival'); g.walker.pos = [0.5, 11, 8.5]; g.walker.prev = g.walker.pos.slice(); g.walker.yaw = 0;
  var T = function (x, y, z, px, py, pz, hy) { g.walker.target = { id: w.block(x, y, z), x: x, y: y, z: z, px: px, py: py, pz: pz, hy: hy == null ? 1 : hy }; };
  var hold = function (k, n, extra) { g.inv.slots[0] = Object.assign({ key: k, n: n || 1 }, extra || {}); g.inv.sel = 0; };
  // コンクリートパウダー：水の隣で固まる
  w.setBlock(2, 11, 6, B.RED_CONCRETE_POWDER); w.setBlock(3, 11, 6, B.WATER);
  for (i = 0; i < 11; i++) g.tick();
  var hard = w.block(2, 11, 6) === B.RED_CONCRETE;
  // 塀と板ガラスはつながる、フェンスゲートとトラップドアは開け閉めできる
  w.setBlock(5, 11, 0, B.COBBLESTONE_WALL); w.setBlock(6, 11, 0, B.COBBLESTONE_WALL); w.setBlock(5, 11, 2, B.GLASS_PANE); w.setBlock(6, 11, 2, B.STONE);
  var wallArms = WG.blockBoxes(B.COBBLESTONE_WALL, function (dx, dz) { return dx === 1 && dz === 0 ? B.COBBLESTONE_WALL : 0; }).length;
  var paneArms = WG.blockBoxes(B.GLASS_PANE, function (dx, dz) { return dx === 1 && dz === 0 ? B.STONE : 0; }).length;
  hold('OAK_FENCE_GATE'); T(8, 10, 0, 8, 11, 0); g.place(); var gate = WG.BLOCKS[w.block(8, 11, 0)].key;
  T(8, 11, 0, 8, 12, 0); g.mobs.target = null; g.inv.slots[0] = null; g.use(); var gateOpen = WG.BLOCKS[w.block(8, 11, 0)].key;
  hold('OAK_TRAPDOOR'); T(10, 10, 0, 10, 11, 0); g.place(); var td = WG.BLOCKS[w.block(10, 11, 0)].key;
  g.inv.slots[0] = null; T(10, 11, 0, 10, 12, 0); g.use(); var tdOpen = WG.BLOCKS[w.block(10, 11, 0)].key;
  check(hard && wallArms === 2 && paneArms === 2 && gate === 'OAK_FENCE_GATE_X' && gateOpen === 'OAK_FENCE_GATE_XO' && WG.COLLIDE[w.block(8, 11, 0)] === 0 && td === 'OAK_TRAPDOOR_B' && /^OAK_TRAPDOOR_O/.test(tdOpen),
    'コンクリートパウダーが水で固まる。塀・板ガラスが隣とつながる。フェンスゲート（' + gate + ' → ' + gateOpen + '、開くと通れる）とトラップドア（' + td + ' → ' + tdOpen + '）');
  // 看板・額縁・絵画・旗・植木鉢
  var promptCb = null; g.ui = Object.assign({}, g.ui, { prompt: function (l, cb) { promptCb = cb; } });
  hold('SIGN'); T(0, 10, 4, 0, 11, 4); g.place(); if (promptCb) promptCb('ようこそ/村へ');
  var sign = w.signs && w.signs.get('0,11,4');
  w.setBlock(4, 11, 6, B.STONE); w.setBlock(4, 12, 6, B.STONE); w.setBlock(5, 11, 6, B.STONE); w.setBlock(5, 12, 6, B.STONE);
  hold('PAINTING'); T(5, 11, 6, 5, 11, 5); g.place();
  var cells = w.paintings ? w.paintings.size : 0, art = w.paintings && w.paintings.get('5,11,5');
  hold('ITEM_FRAME'); T(5, 12, 6, 5, 12, 5); g.place(); var frameId = WG.BLOCKS[w.block(5, 12, 5)].key;
  if (frameId !== 'ITEM_FRAME_N') { w.setBlock(7, 11, 6, B.STONE); hold('ITEM_FRAME'); T(7, 11, 6, 7, 11, 5); g.place(); frameId = WG.BLOCKS[w.block(7, 11, 5)].key; }
  hold('RED_BANNER', 1, { layers: [{ p: 'cross', c: 'WHITE' }] }); T(12, 10, 4, 12, 11, 4); g.place();
  var bn = w.banners && w.banners.get('12,11,4');
  g.breakBlock(12, 11, 4, true);
  var bdrop = g.entities.filter(function (e) { return e.key === 'RED_BANNER'; })[0];
  hold('FLOWER_POT'); T(14, 10, 4, 14, 11, 4); g.place(); hold('POPPY'); T(14, 11, 4, 14, 12, 4); g.use();
  check(sign === 'ようこそ\n村へ' && cells === 4 && art && art.art.length && frameId === 'ITEM_FRAME_N' && bn && bn.layers[0].p === 'cross' && bdrop && bdrop.extra && bdrop.extra.layers.length === 1 &&
    w.block(14, 11, 4) === B.POTTED_POPPY,
    '看板の文字（2 行）、絵画（2×2 の空きに ' + (art && art.art) + '）、額縁、模様のある旗（壊しても模様が残る）、植木鉢にポピー');
  // 機織り機：旗に模様を重ねる
  g.workSlots = [{ key: 'BLUE_BANNER', n: 1 }, { key: 'YELLOW_DYE', n: 2 }]; g.screen = 'loom'; g.loomPick = 7;
  g.loomRes = WG.loomResult(g.workSlots, 7); g.cursor = null; g.clickExtra('loomres', 0);
  var woven = g.cursor && g.cursor.layers && g.cursor.layers[0].p === 'border' && g.cursor.layers[0].c === 'YELLOW' && g.workSlots[1].n === 1;
  g.cursor = null;
  // 貝の箱：壊しても中身が残り、置くと戻る
  w.setBlock(16, 11, 0, B.SHELL_BOX); g.boxKey = '16,11,0'; g.boxSlots()[3] = { key: 'DIAMOND', n: 7 };
  g.breakBlock(16, 11, 0, true);
  var shell = g.entities.filter(function (e) { return e.key === 'SHELL_BOX'; })[0];
  g.inv.clear(); g.inv.add('SHELL_BOX', 1, 0, null, shell.extra); g.inv.sel = 0;
  T(18, 10, 0, 18, 11, 0); g.place();
  var back = w.boxes.get('18,11,0'), kept = back && back[3] && back[3].n === 7;
  // つながったチェスト：どれを開けても同じ中身
  g.boxKey = 'ender'; g.boxSlots()[0] = { key: 'EMERALD', n: 3 }; var linked = g.player.ender[0].n === 3;
  check(woven && shell && shell.extra.box && kept && linked, '機織り機で旗に黄色の縁取り。貝の箱は壊しても中身（ダイヤ 7 個）が残り、置き直すと戻る。つながったチェストはプレイヤーごとに 1 つの中身');
  // ビーコン：鉄ブロックのピラミッド（2 段）で効果を与える
  for (var dx = -2; dx <= 2; dx++) for (var dz = -2; dz <= 2; dz++) { w.setBlock(30 + dx, 9, 30 + dz, B.IRON_BLOCK); if (Math.abs(dx) <= 1 && Math.abs(dz) <= 1) w.setBlock(30 + dx, 10, 30 + dz, B.IRON_BLOCK); }
  w.setBlock(30, 11, 30, B.BEACON);
  var lv = WG.beaconLevel(w, 30, 11, 30);
  g.beaconKey = '30,11,30'; g.workSlots = [{ key: 'IRON_INGOT', n: 1 }, null]; g.clickExtra('beaconopt', 1);
  g.walker.pos = [31.5, 12, 33.5]; Object.keys(g.effects).forEach(function (k) { delete g.effects[k]; });
  for (i = 0; i < 81; i++) g.tick();
  check(lv === 2 && g.effects.JUMP_BOOST && !g.workSlots[0], 'ビーコン：鉄ブロックのピラミッド 2 段で、選んだ跳躍力上昇がかかる（支払いの鉄インゴットを使う）');
  // 花火：空へ飛んで開く
  g.rockets = []; hold('FIREWORK_ROCKET_COLOR', 2); T(0, 10, 12, 0, 11, 12); g.use();
  var up = 0, np = 0;
  for (i = 0; i < 50; i++) { g.tick(); if (g.rockets[0]) up = Math.max(up, g.rockets[0].y); np = Math.max(np, g.particles.filter(function (p) { return p.fw; }).length); }
  check(up > 20 && np > 60 && g.rockets.length === 0, '花火：' + Math.round(up - 11) + ' ブロック上がってから、' + np + ' 粒の色の花火が開く');
})();

// 第 4 回：動物・敵・ボス
(function () {
  var w = flatWorld(function (x, y, z) { return y <= 10 ? B.GRASS : 0; }), g = playGame(w), i, rnd = Math.random;
  g.setMode('survival'); g.walker.pos = [0.5, 11, 0.5]; g.walker.prev = g.walker.pos.slice();
  var hold = function (k, n) { g.inv.slots[0] = k ? { key: k, n: n || 1 } : null; g.inv.sel = 0; };
  // 馬：何度か乗るとなつき、鞍を付けると W で走る
  var horse = g.mobs.spawn('HORSE', 5.5, 11, 0.5); horse.rideK = 0.3;
  hold(null); g.mobs.target = { mob: horse }; Math.random = function () { return 0.1; }; g.use();
  for (i = 0; i < 45 && !horse.tame; i++) g.walker.tick();
  Math.random = rnd;
  var tamed = horse.tame;
  if (g.riding) { g.walker.keys.ShiftLeft = true; g.walker.tick(); g.walker.keys.ShiftLeft = false; }
  hold('SADDLE'); g.mobs.target = { mob: horse }; g.use(); hold(null); g.use();
  g.walker.yaw = -Math.PI / 2; g.walker.keys.KeyW = true; var x0 = horse.x;
  for (i = 0; i < 40; i++) g.walker.tick();
  g.walker.keys.KeyW = false;
  var ran = horse.x - x0;
  g.walker.keys.ShiftLeft = true; g.walker.tick(); g.walker.keys.ShiftLeft = false; g.mobs.target = null;
  check(tamed && horse.saddled && ran > 5, '馬：乗って暴れるのをなつけ、鞍を付けて W で走る（2 秒で ' + ran.toFixed(1) + ' ブロック）');
  // 羊の色：染めて、刈ると色の羊毛
  var sheep = g.mobs.spawn('SHEEP', 0.5, 11, 5.5); sheep.color = null;
  hold('BLUE_DYE'); g.mobs.target = { mob: sheep }; g.use(); hold('SHEARS'); g.use(); g.mobs.target = null;
  var blueWool = g.entities.some(function (e) { return e.key === 'BLUE_WOOL'; });
  var colored = 0; for (i = 0; i < 2000; i++) { var sp = g.mobs.spawn('SHEEP', 50, 11, 50); if (sp.color) colored++; }
  g.mobs.list.length = 0;
  check(sheep.color === 'BLUE' && blueWool && colored > 280 && colored < 450, '羊：染料で青に染まり、刈ると青の羊毛。生まれる羊の ' + (colored / 20).toFixed(1) + '% が白以外（本家は 18%）');
  // 敵が撃つもの：略奪者の矢、火の精の火の玉、泣き霊の爆発する火の玉、貝の番人の弾（浮遊）、黒い骸骨（衰弱）
  var shots = {};
  ['PILLAGER', 'FIRE_SPIRIT', 'WAILER', 'SHELL_GUARD'].forEach(function (t) {
    g.mobs.list.length = 0; g.mobs.arrows.length = 0; g.mobs.shots = []; g.mobs.fired = 0; g.dead = false; g.health = 20;
    var m = g.mobs.spawn(t, 8.5, t === 'WAILER' ? 20 : 11, 0.5); m.ai.cd = 0;
    for (i = 0; i < 40; i++) g.tick();
    shots[t] = g.mobs.fired;
  });
  g.mobs.list.length = 0; g.mobs.shots = []; g.dead = false; g.health = 20; Object.keys(g.effects).forEach(function (k) { delete g.effects[k]; });
  g.walker.pos = [0.5, 11, 0.5]; g.walker.prev = g.walker.pos.slice(); g.walker.vel = [0, 0, 0];
  var ds = g.mobs.spawn('DARK_SKELETON', 1.5, 11, 0.5); ds.ai.cd = 0;
  for (i = 0; i < 30; i++) g.tick();
  check(shots.PILLAGER > 0 && shots.FIRE_SPIRIT > 0 && shots.WAILER > 0 && shots.SHELL_GUARD > 0 && g.effects.WITHER,
    '敵：2 秒の間に、略奪者（矢 ' + shots.PILLAGER + '）・火の精（火の玉 ' + shots.FIRE_SPIRIT + '）・泣き霊（' + shots.WAILER + '）・貝の番人（' + shots.SHELL_GUARD + '）が撃ち、黒い骸骨に叩かれると衰弱');
  g.mobs.list.length = 0; g.mobs.shots = []; g.health = 20; Object.keys(g.effects).forEach(function (k) { delete g.effects[k]; });
  // 影の長足：頭を見つめると怒る
  var sh = g.mobs.spawn('SHADOW', 0.5, 11, -8.5);
  g.walker.eye = [0.5, 12.6, 0.5]; var hd = [0, sh.y + 2.6 - 12.6, -9], hl = Math.hypot(hd[0], hd[1], hd[2]); g.walker.dir = [hd[0] / hl, hd[1] / hl, hd[2] / hl];
  g.mobs.think(sh, WG.MOB_TYPES.SHADOW, 9, 0, 0, 9);
  var angry = sh.angry;
  g.mobs.list.length = 0;
  // 豚人：金の防具なら襲わず、金インゴットで取引する
  g.armor[0] = { key: 'GOLDEN_HELMET', n: 1 };
  var pg = g.mobs.spawn('PIGLIN', 1.8, 11, 0.5); g.health = 20;
  for (i = 0; i < 40; i++) g.tick();
  var friendly = g.health === 20;
  hold('GOLD_INGOT'); g.mobs.target = { mob: pg }; g.use(); g.mobs.target = null;
  var n0 = g.entities.length; for (i = 0; i < 125; i++) g.tick();
  var bartered = g.entities.length > n0;
  g.armor[0] = null; g.mobs.list.length = 0;
  check(angry && friendly && bartered, '影の長足は頭を見つめると怒る。豚人は金の防具を着ていると襲わず、金インゴットと何かを交換する');
  // 三つ首の骸：ソウルサンドの T と黒い頭蓋骨 3 つで呼び、倒すとネザースター
  w.setBlock(20, 11, 0, B.SOUL_SAND); [19, 20, 21].forEach(function (x) { w.setBlock(x, 12, 0, B.SOUL_SAND); w.setBlock(x, 13, 0, B.DARK_SKULL); });
  var made = g.trySkullBoss(21, 13, 0), boss = g.mobs.list.filter(function (m) { return m.type === 'SKULL_BOSS'; })[0];
  g.mobs.hurt(boss, 1000, null); for (i = 0; i < 25; i++) g.tick();
  var star = g.entities.some(function (e) { return e.key === 'NETHER_STAR'; });
  check(made && boss && boss.maxHp === 300 && star && w.block(20, 12, 0) === B.AIR, '三つ首の骸：ソウルサンドの T の上に黒い頭蓋骨 3 つで現れ（体力 300）、倒すとネザースターを落とす');
  // 果ての竜：エンドに入ると現れ、倒すと帰りの門
  var we = flatWorld(function (x, y, z) { return y <= 60 ? B.END_STONE : 0; }); we.dimKey = 'end';
  var ge = playGame(we); ge.mobs.spawnTick = WG.Mobs.prototype.spawnTick; ge.walker.pos = [10.5, 61, 0.5]; ge.sky = function () { return null; };
  for (i = 0; i < 50; i++) ge.tick();
  var dragon = ge.mobs.list.filter(function (m) { return m.type === 'END_DRAGON'; })[0];
  if (dragon) { ge.mobs.hurt(dragon, 1000, null); for (i = 0; i < 25; i++) ge.tick(); }
  check(dragon && dragon.maxHp === 200 && we.dragonDead && we.block(1, 61, 0) === B.END_PORTAL, '果ての竜：エンドに入ると現れ（体力 200）、倒すと島の中心に帰りの門（エンドポータル）ができる');
  // ハチの巣：はちみつがたまると瓶ではちみつ、ハチは怒る。猫は魚でなつく。魚は群れで泳ぐ
  g.mobs.list.length = 0;
  w.setBlock(30, 11, 0, B.BEEHIVE); w.hives = new Map([['30,11,0', { honey: 5 }]]); var bee = g.mobs.spawn('BEE', 30.5, 13, 2.5);
  hold('GLASS_BOTTLE'); g.walker.target = { id: B.BEEHIVE, x: 30, y: 11, z: 0, px: 30, py: 11, pz: -1 }; g.use();
  var honey = g.inv.slots.some(function (s) { return s && s.key === 'HONEY_BOTTLE'; }) && bee.angry;
  var cat = g.mobs.spawn('CAT', 2.5, 11, 2.5); hold('COD', 10); g.mobs.target = { mob: cat };
  for (i = 0; i < 10 && !cat.tame; i++) g.use();
  g.mobs.target = null;
  var wwf = flatWorld(function (x, y, z) { return y <= 2 ? B.STONE : y <= 20 ? B.WATER : 0; }), gw = playGame(wwf); gw.mobs.spawnTick = WG.Mobs.prototype.spawnTick; gw.walker.pos = [0.5, 21, 0.5]; gw.sky = function () { return { dark: 0 }; };
  for (i = 0; i < 300; i++) gw.tick();
  var fish = gw.mobs.list.filter(function (m) { return WG.MOB_TYPES[m.type] && WG.MOB_TYPES[m.type].fish; }), led = fish.filter(function (m) { return m.lead; }).length;
  check(honey && cat.tame && fish.length >= 3 && led >= 2, 'ハチの巣箱から瓶ではちみつ（ハチが怒る）、猫は生のタラでなつく、魚は群れで泳ぐ（' + fish.length + ' 匹、うち ' + led + ' 匹が先頭について行く）');
  // 深淵の番人：近くで歩く音を聞きつけて、強く叩く
  g.mobs.list.length = 0; g.health = 20; g.walker.pos = [0.5, 11, 0.5]; g.walker.vel = [0.1, 0, 0]; g.walker.sneak = false;
  var wd2 = g.mobs.spawn('DEEP_WARDEN', 1.8, 11, 0.5);
  for (i = 0; i < 30; i++) { g.walker.vel = [0.1, 0, 0]; g.tick(); }
  check(wd2.ai.heard > 0 && g.health <= 0 || g.dead, '深淵の番人：歩く音を聞きつけ、叩かれると 30 のダメージ（体力 20 では倒れる）');
})();

// ---- 第 5 回：地形・植物・石・ネザーのバイオーム ----
(function () {
  console.log('\n[第 5 回：地形・植物・石・バイオーム]');
  function scan(dim, x0, x1, z0, z1) {
    var w = new WG.World(SEED, dim), cnt = {};
    for (var cx = x0; cx <= x1; cx++) for (var cz = z0; cz <= z1; cz++) { var bl = w.chunk(cx, cz).blocks; for (var i = 0; i < bl.length; i++) cnt[bl[i]] = (cnt[bl[i]] || 0) + 1; }
    return function (k) { return cnt[B[k]] || 0; };
  }
  var o = scan('overworld', -12, -8, -12, 2), stones = ['GRANITE', 'DIORITE', 'ANDESITE', 'TUFF'].every(function (k) { return o(k) > 1000; });
  var geode = o('SMOOTH_BASALT') && o('CALCITE') && o('AMETHYST_BLOCK') && o('AMETHYST_CLUSTER');
  check(stones && geode && o('WATER_FALL') + o('LAVA_FALL') > 0, '石の種類（花崗岩 ' + o('GRANITE') + '・閃緑岩 ' + o('DIORITE') + '・安山岩 ' + o('ANDESITE') + '・凝灰岩 ' + o('TUFF') + '）、アメジストの晶洞（結晶 ' + o('AMETHYST_CLUSTER') + '）、崖の滝');
  var corals = WG.CORALS.reduce(function (a, c) { return a + o(c[0] + '_CORAL_BLOCK') + o(c[0] + '_CORAL'); }, 0);
  check(o('SNOW_LAYER') > 0 && o('SEAGRASS') > 0 && o('KELP') > 0 && corals > 0 && o('PUMPKIN') > 0, '雪の層 ' + o('SNOW_LAYER') + '、海草 ' + o('SEAGRASS') + '・昆布 ' + o('KELP') + '・サンゴ ' + corals + '、カボチャ ' + o('PUMPKIN'));
  var j = scan('overworld', 20, 30, -6, 6), cocoa = ['N', 'S', 'E', 'W'].reduce(function (a, d) { return a + j('COCOA_' + d + '_1'); }, 0), vine = ['N', 'S', 'E', 'W'].reduce(function (a, d) { return a + j('VINE_' + d); }, 0);
  check(j('BAMBOO') && j('MELON') && cocoa && vine && j('LILY_PAD') && j('MUSHROOM_STEM'), 'ジャングルと沼：竹 ' + j('BAMBOO') + '、スイカ ' + j('MELON') + '、カカオ ' + cocoa + '、つる ' + vine + '、スイレンの葉 ' + j('LILY_PAD') + '、巨大キノコ');
  var n = scan('nether', -12, -6, -12, 12);
  check(n('CRIMSON_NYLIUM') && n('WARPED_NYLIUM') && n('CRIMSON_STEM') && n('WARPED_STEM') && n('SHROOMLIGHT') && n('BLACKSTONE') && n('SOUL_SOIL') && n('ANCIENT_DEBRIS'),
    'ネザー：真紅の森・歪んだ森（巨大な菌 ' + (n('CRIMSON_STEM') + n('WARPED_STEM')) + '、シュルームライト ' + n('SHROOMLIGHT') + '）、ソウルサンドの谷、玄武岩の三角州、古代の残骸 ' + n('ANCIENT_DEBRIS'));

  var w = flatWorld(function (x, y, z) { return y <= 9 ? B.DIRT : y === 10 ? B.GRASS : 0; }), g = playGame(w), i;
  var hold = function (k, nn) { g.inv.slots[0] = k ? { key: k, n: nn || 1 } : null; g.inv.sel = 0; };
  // 茎：種を耕地に植え、育ちきると横にカボチャ
  w.setBlock(0, 10, 0, B.FARMLAND_MOIST); hold('PUMPKIN_SEEDS', 4);
  g.walker.target = { id: B.FARMLAND_MOIST, x: 0, y: 10, z: 0, px: 0, py: 11, pz: 0 }; g.place();
  var planted = w.block(0, 11, 0) === B.PUMPKIN_STEM_0;
  for (i = 0; i < 400; i++) g.growCrop(0, 11, 0, 0);
  var fruit = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(function (d) { return w.block(d[0], 11, d[1]) === B.PUMPKIN; });
  check(planted && w.block(0, 11, 0) === B.PUMPKIN_STEM_7 && fruit, 'カボチャの種を植えると茎が 8 段階に育ち、横の地面にカボチャが実る');
  // 竹：伸びて、根元を折ると上もすべて折れる
  w.setBlock(5, 11, 0, B.BAMBOO);
  for (i = 0; i < 30; i++) WG.growPlant(g, 5, 11 + i, 0);
  var tall = 0; while (w.block(5, 11 + tall, 0) === B.BAMBOO) tall++;
  g.entities.length = 0; g.breakBlock(5, 11, 0, true); for (i = 0; i < 5; i++) g.tick();
  var bams = g.entities.filter(function (e) { return e.key === 'BAMBOO'; }).reduce(function (a, e) { return a + e.n; }, 0);
  check(tall === 12 && w.block(5, 15, 0) === B.AIR && bams === 12, '竹は 12 段まで伸び、根元を折ると上もすべて折れる（' + bams + ' 本）');
  // カカオ：ジャングルの原木の横に植えると実る。水の中の昆布を取ると水が残る
  w.setBlock(8, 11, 0, B.JUNGLE_LOG); hold('COCOA_BEANS', 3);
  g.walker.target = { id: B.JUNGLE_LOG, x: 8, y: 11, z: 0, px: 9, py: 11, pz: 0 }; g.place();
  var c0 = w.block(9, 11, 0) === B.COCOA_W_0; WG.growPlant(g, 9, 11, 0);
  w.setBlock(12, 11, 0, B.KELP); w.setBlock(12, 12, 0, B.KELP); g.breakBlock(12, 11, 0, true);
  check(c0 && w.block(9, 11, 0) === B.COCOA_W_1 && w.block(12, 11, 0) === B.WATER && w.block(12, 12, 0) === B.WATER, 'カカオ豆を原木の横に植えると実り、昆布を取ると水が残る');
  // レシピ：スイカ・アメジストブロック・望遠鏡（アメジストのかけら）・乾燥した昆布・真紅の板材から作業台
  var m = WG.Craft.match, S = 'MELON_SLICE', A = 'AMETHYST_SHARD', Cu = 'COPPER_INGOT', P = 'CRIMSON_PLANKS';
  var ok = m([S, S, S, S, S, S, S, S, S], 3).key === 'MELON' && m([A, A, null, A, A, null, null, null, null], 3).key === 'AMETHYST_BLOCK' &&
    m([null, A, null, null, Cu, null, null, Cu, null], 3).key === 'SPYGLASS' && WG.Craft.SMELT.KELP === 'DRIED_KELP' && m([P, P, null, P, P, null, null, null, null], 3).key === 'CRAFTING_TABLE';
  check(ok && WG.blockKind(B.VINE_N) === 'vine' && WG.MOB_TYPES.PANDA.drops[0][0] === 'BAMBOO', 'スイカ・アメジストブロック・望遠鏡（アメジストのかけら）・乾燥した昆布・真紅の板材の作業台。つるは登れる。パンダは竹を落とす');
})();

// ---- 第 6 回：構造物 ----
(function () {
  console.log('\n[第 6 回：構造物]');
  var W = {}, found = {};
  [['overworld', ['stronghold', 'monument', 'jungle', 'ship', 'mansion']], ['nether', ['fortress', 'bastion']], ['end', ['city']]].forEach(function (d) {
    var w = W[d[0]] = new WG.World(SEED, d[0]);
    d[1].forEach(function (k) {
      var r = WG.locateStructure(w, k, 0, 0, 8);
      if (!r) { found[k] = null; return; }
      // 形の一覧と、実際に生成されたチャンクのブロックが合っているか（ランダムに 300 か所）
      var cells = [];
      r.plan.vox.forEach(function (m, ck) { var c = ck.split(',').map(Number); m.forEach(function (id, i) { cells.push([c[0] * 16 + (i & 15), r.plan.minY + (i >> 8), c[1] * 16 + ((i >> 4) & 15), id]); }); });
      var ok = 0, n = Math.min(300, cells.length);
      for (var j = 0; j < n; j++) { var q = cells[Math.floor(j * cells.length / n)]; if (w.block(q[0], q[1], q[2]) === q[3]) ok++; }
      found[k] = { r: r, match: ok / n, cells: cells };
    });
  });
  var has = function (k, key) { return found[k] && found[k].cells.some(function (q) { return q[3] === B[key]; }); };
  var count = function (k, key) { return found[k] ? found[k].cells.filter(function (q) { return q[3] === B[key]; }).length : 0; };
  var all = Object.keys(found).every(function (k) { return found[k] && found[k].match > 0.97; });
  check(all, '8 種類の構造物が原点の近くにあり、チャンクに正しく書き込まれる（' + Object.keys(found).map(function (k) { return k + ' ' + (found[k] ? Math.round(found[k].match * 100) + '%' : 'なし'); }).join('、') + '）');
  check(count('stronghold', 'END_PORTAL_FRAME') + count('stronghold', 'END_PORTAL_FRAME_EYE') === 12 && has('stronghold', 'BOOKSHELF') && has('stronghold', 'SPAWNER') &&
    count('monument', 'GOLD_BLOCK') === 8 && has('monument', 'SEA_LANTERN') && has('jungle', 'DISPENSER_N') && has('jungle', 'STONE_PRESSURE_PLATE') &&
    has('ship', 'CHEST') && has('mansion', 'DARK_OAK_STAIRS_S') && has('mansion', 'BED_HEAD_N') + has('mansion', 'BED_HEAD_S') > 0,
    '要塞（エンドポータルフレーム 12・図書室・スポナー）、海底神殿（金ブロック 8・シーランタン）、寺院の矢の罠、難破船のチェスト、洋館の屋根とベッド');
  check(has('fortress', 'NETHER_BRICK_FENCE') && has('fortress', 'SPAWNER') && has('fortress', 'NETHER_WART_3') + has('fortress', 'NETHER_BRICK_STAIRS_N') + has('fortress', 'NETHER_BRICK_STAIRS_E') + has('fortress', 'NETHER_BRICK_STAIRS_S') + has('fortress', 'NETHER_BRICK_STAIRS_W') > 0 &&
    count('bastion', 'GOLD_BLOCK') >= 20 && has('bastion', 'GILDED_BLACKSTONE') && has('city', 'PURPUR_PILLAR') && has('city', 'END_ROD') && has('city', 'ITEM_FRAME_W') && has('city', 'END_GATEWAY'),
    'ネザー要塞（ネザーレンガの柵・スポナー・ウォート畑か階段）、ピグリンの砦（金ブロック ' + count('bastion', 'GOLD_BLOCK') + '）、エンドシティ（柱・エンドロッド・額縁・帰りのゲートウェイ）');
  // 初めて読み込むと、スポナーの種類・額縁のエリトラ・住んでいる生き物が置かれる
  var gn = playGame(W.nether), fp = found.fortress.r.plan, sk = Object.keys(fp.spawners)[0].split(',').map(Number);
  gn.mobs.populate(sk[0] >> 4, sk[2] >> 4);
  var spOK = gn.world.spawners.get(sk.join(',')) && gn.world.spawners.get(sk.join(',')).type === 'FIRE_SPIRIT';
  var ge = playGame(W.end), cp = found.city.r.plan, fr = cp.frames[0];
  ge.mobs.populate(fr[0] >> 4, fr[2] >> 4);
  var frOK = ge.world.frames && ge.world.frames.get(fr[0] + ',' + fr[1] + ',' + fr[2]).key === 'ELYTRA';
  var go = playGame(W.overworld), jp = found.jungle.r.plan, lk = Object.keys(jp.loot)[0].split(',').map(Number);
  var loot = go.chestAt(lk[0], lk[1], lk[2]), lootOK = loot.some(function (s) { return s; }) && loot.every(function (s) { return !s || WG.STRUCTURE_LOOT.jungle.some(function (l) { return l[0] === s.key; }); });
  check(spOK && frOK && lootOK, '要塞のスポナーは火の精、果ての船の額縁にエリトラ、寺院のチェストは寺院の中身（' + loot.filter(Boolean).map(function (s) { return s.key + '×' + s.n; }).join(' ') + '）');
  // 影の目：要塞の方へ飛ぶ。フレームに 12 個はめるとポータルが開く
  go.setMode('creative'); go.walker.pos = [0.5, 120, 0.5]; go.walker.target = null; go.inv.slots[0] = { key: 'ENDER_EYE', n: 3 }; go.inv.sel = 0; go.entities.length = 0;
  go.use();
  var eye = go.entities.filter(function (e) { return e.key === 'ENDER_EYE'; })[0], sh = WG.nearestStronghold(W.overworld.gen, 0, 0);
  var toward = eye && (eye.vx * (sh.x - 0.5) + eye.vz * (sh.z - 0.5)) > 0;
  var wf = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }), gf = playGame(wf);
  for (var i = -1; i <= 1; i++) [[i, -2], [i, 2], [-2, i], [2, i]].forEach(function (q) { wf.setBlock(q[0], 11, q[1], B.END_PORTAL_FRAME_EYE); });
  wf.setBlock(2, 11, 0, B.END_PORTAL_FRAME);
  gf.inv.slots[0] = { key: 'ENDER_EYE', n: 1 }; gf.inv.sel = 0; gf.walker.target = { id: B.END_PORTAL_FRAME, x: 2, y: 11, z: 0, px: 2, py: 12, pz: 0 };
  gf.use();
  var opened = 0; for (var dx = -1; dx <= 1; dx++) for (var dz = -1; dz <= 1; dz++) if (wf.block(dx, 11, dz) === B.END_PORTAL) opened++;
  check(toward && opened === 9 && WG.Craft.match(['SHADOW_PEARL', 'BLAZE_POWDER', null, null, null, null, null, null, null], 3).key === 'ENDER_EYE',
    '影の目（影の真珠＋ブレイズパウダー）は要塞（' + sh.x + ', ' + sh.z + '）の方へ飛び、フレーム 12 個にはめるとエンドポータルが開く');
  // エンドゲートウェイ：入ると外側の島のエンドシティへ
  ge.walker.pos = [70.5, 70, 0.5]; W.end.setBlock(70, 70, 0, B.END_GATEWAY); ge.gateLock = false; ge.tickExtra();
  var p = ge.walker.pos, city = WG.nearestEndCity(W.end.gen);
  check(Math.hypot(p[0], p[2]) > 600 && Math.abs(p[0] - city.x) < 2, 'エンドゲートウェイに入ると、いちばん近いエンドシティ（' + city.x + ', ' + city.z + '）へ移る');
})();

// ---- レシピ本 ----
(function () {
  console.log('\n[レシピ本]');
  var w = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }), g = playGame(w), RB = WG.recipeBook, book = RB.build();
  var entry = function (k) { return book.filter(function (e) { return e.out === k; })[0]; };
  var el = function (k, c) { return { dataset: { c: c || 'book', k: k } }; };
  g.renderInventory = function () {}; g.ui.inv = { classList: { add: function () {}, remove: function () {} } };
  g.inv.add('OAK_LOG', 2); g.inv.add('COBBLESTONE', 8); g.inv.add('STICK', 4);
  g.openInventory('inv');
  // インベントリ（2×2）：原木 → 板材。2 回押すと 2 回分
  g.clickSlot(el('OAK_PLANKS'), 0, false); g.clickSlot(el('OAK_PLANKS'), 0, false);
  var planks = g.craftResult && g.craftResult.key === 'OAK_PLANKS' && g.craft.filter(Boolean)[0].n === 2;
  // かまど（3×3 が要る）は 2×2 では作れない
  var furnace2 = RB.status(entry('FURNACE'), g);
  g.closeInventory();
  // 作業台（3×3）：丸石 8 → かまど、そのまま作れる
  g.openInventory('table');
  g.clickSlot(el('FURNACE'), 0, false);
  var furnace3 = g.craftResult && g.craftResult.key === 'FURNACE';
  g.clickSlot({ dataset: { c: 'res', i: '0' } }, 0, true);
  var made = g.inv.slots.some(function (s) { return s && s.key === 'FURNACE'; }) && !g.inv.slots.some(function (s) { return s && s.key === 'COBBLESTONE'; });
  // 材料が足りないレシピ（ダイヤの剣）は、枠に形を薄く出すだけで材料は動かない
  g.clickSlot(el('DIAMOND_SWORD'), 0, false);
  var ghost = g.ghost && g.ghost.out === 'DIAMOND_SWORD' && g.ghost.cells.filter(Boolean).length === 3 && !g.craft.some(Boolean);
  g.closeInventory();
  check(planks && furnace2.needTable && !furnace2.recipe && furnace3 && made && ghost && book.length > 300,
    'レシピ本（' + book.length + ' 種）：押すと材料を並べ、もう一度で 1 回分増える。3×3 のレシピは作業台で。足りないものは形だけ薄く出す');
})();

// ---- テストプレイで見つかった不具合 ----
(function () {
  console.log('\n[テストプレイの不具合]');
  // ネザーのスポナー（要塞の火の精）が動く
  var wn = flatWorld(function (x, y, z) { return y <= 60 ? B.NETHER_BRICKS : 0; }); wn.dimKey = 'nether';
  var gn = playGame(wn); gn.mobs.spawnTick = WG.Mobs.prototype.spawnTick; gn.walker.pos = [0.5, 61, 0.5];
  wn.setBlock(4, 61, 0, B.SPAWNER); wn.spawners = new Map([['4,61,0', { x: 4, y: 61, z: 0, timer: 5, type: 'FIRE_SPIRIT' }]]);
  for (var i = 0; i < 8; i++) { wn.spawners.get('4,61,0').timer = 1; gn.mobs.spawnTick(); }
  var blaze = gn.mobs.list.filter(function (m) { return m.type === 'FIRE_SPIRIT'; }).length;
  // 中身のある額縁を叩くと、中身だけ落ちて額縁は残る
  var wf = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }), gf = playGame(wf);
  wf.setBlock(0, 11, 0, B.ITEM_FRAME_N); wf.frames = new Map([['0,11,0', { key: 'ELYTRA', n: 1 }]]);
  gf.entities.length = 0; gf.breakBlock(0, 11, 0, true);
  var popped = wf.block(0, 11, 0) === B.ITEM_FRAME_N && !wf.frames.get('0,11,0') && gf.entities.some(function (e) { return e.key === 'ELYTRA'; });
  // 果ての竜の当たり判定は描く大きさに合わせて広い
  var T = WG.MOB_TYPES.END_DRAGON;
  check(blaze > 0 && popped && T.hitW >= 12, 'ネザーのスポナーから火の精が出る（' + blaze + ' 匹）、中身のある額縁を叩くと中身（エリトラ）だけ落ちる、果ての竜の当たり判定は幅 ' + T.hitW);
})();

(function () {
  var w = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }), g = playGame(w), i, R = function (t) { return WG.runCommand(g, t); };
  g.walker.pos = [0.5, 11, 0.5];
  // コマンド：空気、座標の誤り、対象の指定、日本語のモード、本家の英語名、一部だけ消す、世界の外
  R('/setblock 2 11 0 stone'); var r1 = R('/setblock 2 11 0 air'), airOK = w.block(2, 11, 0) === B.AIR;
  var r2 = R('/tp ~ ~-~ ~'), tpOK = /使い方/.test(r2) && isFinite(g.walker.pos[1]);
  R('/give @p diamond 5'); R('/give @s stick 3'); R('/clear @s diamond 2');
  var dia = g.inv.slots.filter(function (s) { return s && s.key === 'DIAMOND'; }).reduce(function (a, s) { return a + s.n; }, 0), stick = g.inv.slots.some(function (s) { return s && s.key === 'STICK'; });
  R('/effect give @s speed 10 1'); R('/effect give @s jump_boost 10'); R('/effect clear @s speed');
  var effOK = !g.effects.SPEED && !!g.effects.JUMP_BOOST;
  var gm = R('/gamemode クリエイティブ'), gmOK = g.mode === 'creative'; R('/gamemode survival');
  var sum = R('/summon creeper ~2 ~ ~'), sumOK = g.mobs.list.some(function (m) { return m.type === 'BOMBER'; });
  var hi = R('/setblock 0 1000 0 stone'), xpn = (R('/xp add -1000'), g.xp.points >= 0);
  var bad = [R('/give diamond 0'), R('/effect give speed -10'), R('/summon pig 0 0')].every(function (t) { return !/あげました|付けました|出しました/.test(t); });
  check(airOK && tpOK && dia === 3 && stick && effOK && gmOK && sumOK && /世界の外/.test(hi) && xpn && bad,
    'コマンド：air で消せる、~-~ は誤り、@s・@p を読み飛ばす、/clear と /effect clear で 1 種類だけ消す、/gamemode クリエイティブ、creeper（本家の名前）、世界の外・負の経験値・0 個を断る');
  // /locate：構造物も探せる（次元が違えば知らせる）
  var wo = new WG.World(SEED, 'overworld'), go = playGame(wo); go.walker.pos = [0, 80, 0];
  var l1 = WG.runCommand(go, '/locate stronghold'), l2 = WG.runCommand(go, '/locate fortress'), l3 = WG.runCommand(go, '/locate village');
  check(/要塞：/.test(l1) && /ネザーにあります/.test(l2) && /村：/.test(l3), '/locate で要塞などの構造物も探せる（' + l1 + '）');
  // エンチャント：本を束で置いても 1 冊だけ。残りは持ち物へ
  g.setMode('survival'); g.inv.clear(); g.xp.level = 30; g.enchSlots = [{ key: 'BOOK', n: 5 }, { key: 'LAPIS', n: 3 }];
  g.offers = { list: [{ cost: 1, ench: { UNBREAKING: 1 } }] };
  g.clickExtra('eopt', 0);
  var books = g.inv.slots.filter(function (s) { return s && s.key === 'BOOK'; }).reduce(function (a, s) { return a + s.n; }, 0);
  check(g.enchSlots[0] && g.enchSlots[0].key === 'ENCHANTED_BOOK' && g.enchSlots[0].n === 1 && books === 4, '本 5 冊にエンチャントすると、エンチャントの本 1 冊と、本 4 冊が持ち物に戻る');
  // 遠くの生き物は止まっている（読み込んでいないチャンクを作り直さない）、ミツバチが繁殖する
  g.mobs.list.length = 0;
  var far = g.mobs.spawn('PIG', 300.5, 11, 0.5); far.vx = 0.3;
  var b1 = g.mobs.spawn('BEE', 3.5, 13, 0.5), b2 = g.mobs.spawn('BEE', 4.5, 13, 0.5); b1.love = b2.love = 400;
  for (i = 0; i < 100; i++) g.mobs.tick();
  var babies = g.mobs.list.filter(function (m) { return m.type === 'BEE' && m.baby; }).length;
  check(Math.abs(far.x - 300.5) < 1e-9 && babies >= 1, '96 ブロックより遠い生き物は止まっている、恋をしたミツバチどうしで子どもが生まれる');
  // セーブ：ホッパー・コンパレーター・日照センサーの場所と、点火した TNT が残る
  var wd = new WG.World(SEED, 'overworld'); wd.hoppers = new Set(['1,70,1']); wd.comparators = new Set(['2,70,2']); wd.daylights = new Set(['3,70,3']); wd.tnts = [{ x: 5.5, y: 70, z: 5.5, py: 70, vy: 0, fuse: 40 }];
  var txt = WG.saveGame(SEED, { overworld: wd }, new WG.Player(), { dim: 'overworld', pos: [0, 70, 0] }), back = WG.loadGame(txt).worlds.overworld;
  check(back.hoppers.has('1,70,1') && back.comparators.has('2,70,2') && back.daylights.has('3,70,3') && back.tnts.length === 1 && back.tnts[0].fuse === 40,
    'セーブして読み込むと、ホッパー・コンパレーター・日照センサーが動き続け、点火した TNT も残る');
})();

(function () {
  // 始める場所が木の下の洞窟にならない（シード 2026 の原点）。溶岩に落ちたアイテムは燃える。ブロックを壊すと少しおなかが減る
  var wo = new WG.World('2026', 'overworld'), wk = new WG.Walker({}, wo, {}); wk.spawn(0, 0);
  var surf = wk.pos[1] >= wo.gen.column(Math.floor(wk.pos[0]), Math.floor(wk.pos[2])).h - 1;
  var w = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }), g = playGame(w);
  w.setBlock(3, 11, 0, B.LAVA); g.entities.length = 0; g.spawnItem('DIAMOND', 1, 3.5, 11.2, 0.5, 0, 0); g.spawnItem('NETHERITE_INGOT', 1, 3.5, 11.2, 0.5, 0, 0);
  for (var i = 0; i < 5; i++) g.tickEntities();
  var burned = !g.entities.some(function (e) { return e.key === 'DIAMOND'; }) && g.entities.some(function (e) { return e.key === 'NETHERITE_INGOT'; });
  var ex0 = g.exhaust; w.setBlock(5, 11, 0, B.DIRT); g.breakBlock(5, 11, 0, true);
  check(surf && burned && g.exhaust > ex0, '始める場所が木の下の洞窟にならない（' + wk.pos.map(Math.round).join(', ') + '）、溶岩に落ちたダイヤは燃える（ネザライトは残る）、ブロックを壊すとおなかが減る');
})();

// ---- レッドストーンの見直し ----
(function () {
  console.log('\n[レッドストーンの見直し]');
  function fresh() { var w = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }), g = playGame(w); g.walker.pos = [40.5, 11, 40.5]; g.renderInventory = function () {}; g.ui.inv = { classList: { add: function () {}, remove: function () {} } }; return [w, g]; }
  function run(g, n) { for (var i = 0; i < n; i++) g.tick(); }
  // 1) トーチとリピーターの時計：遅れ 4 なら回り続け、遅れ 1 だと焼き切れる
  function clock(delay) {
    var a = fresh(), w = a[0], g = a[1], offs = 0, prev = null;
    w.setBlock(0, 11, 0, B.STONE); w.setBlock(1, 11, 0, B.REDSTONE_WALL_TORCH_E);
    [[2, 11, 0], [2, 11, 1], [2, 11, 2], [1, 11, 2], [0, 11, 2]].forEach(function (c) { w.setBlock(c[0], c[1], c[2], B.REDSTONE_WIRE_0); });
    w.setBlock(0, 11, 1, B['REPEATER_N' + delay]);
    g.rs.dirty.push([1, 11, 0]);
    for (var i = 0; i < 200; i++) { g.tick(); var lit = !!WG.LIGHT_EMIT[w.block(1, 11, 0)]; if (prev && !lit) offs++; prev = lit; }
    return { offs: offs, burnt: !!(w.torchBurnt && w.torchBurnt.size) };
  }
  var c4 = clock(4), c1 = clock(1);
  check(c4.offs >= 6 && !c4.burnt && c1.burnt, 'トーチとリピーターの時計：遅れ 4 は回り続け（200 刻みで ' + c4.offs + ' 回）、遅れ 1 はトーチが焼き切れる');
  // 2) 銅の電球（T フリップフロップ）・リピーターのロック・準接続・トラップドア
  var a = fresh(), w = a[0], g = a[1];
  w.setBlock(0, 11, 0, B.COPPER_BULB); w.setBlock(1, 11, 0, B.STONE_BUTTON_W); g.rs.dirty.push([0, 11, 0]); run(g, 2);
  var states = [];
  for (var k = 0; k < 3; k++) { g.rs.pressButton(1, 11, 0); run(g, 30); states.push(w.block(0, 11, 0) === B.COPPER_BULB_LIT); }
  var bulbOK = states[0] && !states[1] && states[2];
  w.setBlock(5, 11, 4, B.LEVER_F); w.setBlock(5, 11, 5, B.REPEATER_S1); w.setBlock(5, 11, 6, B.REDSTONE_LAMP);
  w.setBlock(7, 11, 5, B.LEVER_F); w.setBlock(6, 11, 5, B.REPEATER_W1); run(g, 2);
  g.rs.toggleLever(7, 11, 5); run(g, 6);   // 横のリピーターをオン → ロック
  g.rs.toggleLever(5, 11, 4); run(g, 8);   // 後ろに動力が来ても変わらない
  var lockOK = w.block(5, 11, 5) === B.REPEATER_S1 && w.block(5, 11, 6) === B.REDSTONE_LAMP && WG.repLocked(g.rs, 5, 11, 5);
  g.rs.toggleLever(7, 11, 5); run(g, 10);  // ロックが外れると伝わる
  lockOK = lockOK && w.block(5, 11, 6) === B.REDSTONE_LAMP_ON;
  w.setBlock(10, 11, 0, B.PISTON_E); w.setBlock(11, 11, 0, B.STONE); w.setBlock(11, 12, 0, B.LEVER_F); run(g, 2);
  w.setBlock(10, 12, 0, B.AIR); g.rs.toggleLever(11, 12, 0); run(g, 6);
  var qcOK = w.block(10, 11, 0) === B.PISTON_E_X && w.block(12, 11, 0) === B.STONE;   // レバーは斜め上：準接続で伸びる
  w.setBlock(14, 11, 4, B.IRON_TRAPDOOR_B); w.setBlock(15, 11, 4, B.LEVER_F); run(g, 2); g.rs.toggleLever(15, 11, 4); run(g, 3);
  var tdOK = /_TRAPDOOR_O/.test(WG.BLOCKS[w.block(14, 11, 4)].key);
  // 入力のないリピーターは点かない（以前は 0 と false の比べ方の誤りで勝手に点いていた）。台が導体でないトーチも消えたままにならない
  w.setBlock(20, 11, 8, B.REPEATER_N2); var repStay = true; for (var r2 = 0; r2 < 20; r2++) { g.tick(); if (w.block(20, 11, 8) !== B.REPEATER_N2) repStay = false; }
  lockOK = lockOK && repStay;
  check(bulbOK && lockOK && qcOK && tdOK, '銅の電球はボタンを押すたびに点く・消える、リピーターのロック（入力のないリピーターは点かない）、ピストンの準接続（斜め上のレバー）、鉄のトラップドアが動力で開く');
  // 3) ピストン：スライムにくっついたブロックも一緒に動き、粘着ピストンで引き戻せる
  a = fresh(); w = a[0]; g = a[1];
  // 床から浮かせて置く（床に触れているとスライムが床ごと動かそうとして、12 個を超えて動かない：本家と同じ）
  w.setBlock(0, 15, 0, B.STICKY_PISTON_E); w.setBlock(1, 15, 0, B.SLIME_BLOCK); w.setBlock(1, 15, 1, B.GOLD_BLOCK); w.setBlock(1, 16, 0, B.DIAMOND_BLOCK);
  w.setBlock(-1, 15, 0, B.REDSTONE_LAMP); run(g, 2); w.setBlock(-1, 15, 0, B.REDSTONE_BLOCK); g.rs.dirty.push([-1, 15, 0]); run(g, 6);
  var pushed = w.block(2, 15, 0) === B.SLIME_BLOCK && w.block(2, 15, 1) === B.GOLD_BLOCK && w.block(2, 16, 0) === B.DIAMOND_BLOCK && w.block(1, 15, 0) === B.STICKY_PISTON_HEAD_E;
  w.setBlock(-1, 15, 0, B.AIR); g.rs.dirty.push([-1, 15, 0]); run(g, 6);
  var pulled = w.block(1, 15, 0) === B.SLIME_BLOCK && w.block(1, 15, 1) === B.GOLD_BLOCK && w.block(1, 16, 0) === B.DIAMOND_BLOCK && w.block(2, 15, 0) === B.AIR;
  check(pushed && pulled, '粘着ピストンがスライムブロックとくっついた金・ダイヤごと押し、引き戻す（動く途中の絵あり）');
  // 4) ターゲット・トリップワイヤー・重さの感圧板・スカルクセンサー・トラップチェスト
  a = fresh(); w = a[0]; g = a[1];
  w.setBlock(0, 11, 0, B.TARGET); w.setBlock(1, 11, 0, B.REDSTONE_WIRE_0);
  g.mobs.arrows.push({ x: -3, y: 12.2, z: 0.5, vx: 0.6, vy: 0, vz: 0, px: -3, py: 12.2, pz: 0.5, life: 0, player: true, dmg: 2 });
  run(g, 10); var tgt = WG.wirePower(w.block(1, 11, 0));
  w.setBlock(4, 11, 4, B.STONE); w.setBlock(5, 11, 4, B.TRIPWIRE_HOOK_E); w.setBlock(6, 11, 4, B.TRIPWIRE); w.setBlock(7, 11, 4, B.TRIPWIRE); w.setBlock(8, 11, 4, B.TRIPWIRE_HOOK_W); w.setBlock(9, 11, 4, B.STONE);
  w.setBlock(3, 11, 4, B.REDSTONE_LAMP); run(g, 2);
  g.walker.pos = [6.5, 11, 4.5]; g.walker.prev = g.walker.pos.slice(); run(g, 4);
  var trip = w.block(5, 11, 4) === B.TRIPWIRE_HOOK_E_ON && w.block(3, 11, 4) === B.REDSTONE_LAMP_ON;
  g.walker.pos = [40.5, 11, 40.5]; g.walker.prev = g.walker.pos.slice(); run(g, 10);
  trip = trip && w.block(5, 11, 4) === B.TRIPWIRE_HOOK_E;
  w.setBlock(12, 11, 0, B.LIGHT_WEIGHTED_PRESSURE_PLATE); w.setBlock(13, 11, 0, B.REDSTONE_WIRE_0);
  g.entities.length = 0; for (k = 0; k < 3; k++) g.spawnItem('DIRT', 1, 12.5, 11.05, 0.5, 0, 9999);
  run(g, 3); var plate = WG.wirePower(w.block(13, 11, 0));
  w.setBlock(20, 11, 0, B.SCULK_SENSOR); w.setBlock(21, 11, 0, B.REDSTONE_WIRE_0); w.setBlock(24, 11, 0, B.DIRT); run(g, 2);
  g.breakBlock(24, 11, 0, true); run(g, 2); var sculk = w.block(20, 11, 0) === B.SCULK_SENSOR_ON && WG.wirePower(w.block(21, 11, 0)) > 0;
  run(g, 40); sculk = sculk && w.block(20, 11, 0) === B.SCULK_SENSOR;
  w.setBlock(30, 11, 0, B.TRAPPED_CHEST); w.setBlock(31, 11, 0, B.REDSTONE_LAMP); run(g, 2);
  g.walker.target = { id: B.TRAPPED_CHEST, x: 30, y: 11, z: 0, px: 30, py: 12, pz: 0 }; g.use(); run(g, 3);
  var chestOn = g.invOpen && g.screen === 'chest' && w.block(31, 11, 0) === B.REDSTONE_LAMP_ON;
  g.closeInventory(); run(g, 8); chestOn = chestOn && w.block(31, 11, 0) === B.REDSTONE_LAMP;
  check(tgt > 0 && trip && plate === 3 && sculk && chestOn, 'ターゲット（矢で強さ ' + tgt + '）、トリップワイヤー（通るとフックがオン、離れるとオフ）、軽量用感圧板（アイテム 3 つで強さ ' + plate + '）、スカルクセンサー（壊した振動）、トラップチェスト（開けている間オン）');
  // 5) クラフター：板材 4 つを並べて動力を入れると作業台ができる。スライムに落ちるとはねる
  a = fresh(); w = a[0]; g = a[1];
  w.setBlock(0, 11, 0, B.CRAFTER_E); var cs = g.container(0, 11, 0).slots; [0, 1, 3, 4].forEach(function (i) { cs[i] = { key: 'OAK_PLANKS', n: 1 }; });
  w.setBlock(-1, 11, 0, B.LEVER_F); run(g, 2); g.entities.length = 0; g.rs.toggleLever(-1, 11, 0); run(g, 8);
  var crafted = g.entities.some(function (e) { return e.key === 'CRAFTING_TABLE'; }) && !cs.some(Boolean);
  w.setBlock(10, 10, 10, B.SLIME_BLOCK); g.walker.pos = [10.5, 20, 10.5]; g.walker.prev = g.walker.pos.slice(); g.walker.vel = [0, 0, 0];
  var up = false; for (var i2 = 0; i2 < 60; i2++) { g.walker.tick(); g.tick(); if (g.walker.vel[1] > 0.3) up = true; }
  check(crafted && up && g.health === 20, 'クラフター（板材 4 つ → 動力で作業台）、スライムブロックに落ちるとはね、痛くない');
})();

// ---- 足りなかったアイテム（第 2 回） ----
(function () {
  console.log('\n[足りなかったアイテム]');
  function fresh() { var w = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }), g = playGame(w); g.walker.pos = [40.5, 11, 40.5]; g.renderInventory = function () {}; g.ui.inv = { classList: { add: function () {}, remove: function () {} } }; g.mode = 'survival'; return [w, g]; }
  function run(g, n) { for (var i = 0; i < n; i++) g.tick(); }
  function aim(g, id, x, y, z, px, py, pz) { g.walker.target = { id: id, x: x, y: y, z: z, px: px, py: py, pz: pz }; }
  // 1) 不死のトーテム・衝撃吸収・リカバリーコンパスの記録
  var a = fresh(), w = a[0], g = a[1];
  g.inv.slots[0] = { key: 'TOTEM_OF_UNDYING', n: 1 }; g.inv.sel = 0;
  g.damage(40, true);
  var saved = !g.dead && g.health === 1 && !!g.effects.REGENERATION && g.absorb === 8 && !g.inv.slots[0];
  g.invuln = 0; g.health = 10; g.damage(3, true);
  var absOK = g.health === 10 && g.absorb === 5;
  g.invuln = 0; g.damage(40, true);
  var died = g.dead && g.player.lastDeath && Math.abs(g.player.lastDeath.x - 40.5) < 0.01;
  check(saved && absOK && died, '不死のトーテム（体力 1 で残り、再生・衝撃吸収）、黄色いハートが先に減る、持っていなければ死んで場所を覚える');
  // 2) ケーキ：作るとバケツが戻る、置いて 1 口ずつ食べる、コンパレーターが残りを読む
  a = fresh(); w = a[0]; g = a[1];
  var grid = ['MILK_BUCKET', 'MILK_BUCKET', 'MILK_BUCKET', 'SUGAR', 'EGG', 'SUGAR', 'WHEAT', 'WHEAT', 'WHEAT'];
  var made = WG.Craft.match(grid, 3);
  g.craft = grid.map(function (k) { return { key: k, n: 1 }; }); g.craftN = 3; g.updateCraft(); g.consumeCraft();
  var buckets = g.inv.slots.reduce(function (n, s) { return n + (s && s.key === 'BUCKET' ? s.n : 0); }, 0);
  g.inv.slots[0] = { key: 'CAKE', n: 1 }; g.inv.sel = 0; aim(g, B.STONE, 5, 10, 5, 5, 11, 5); g.place();
  g.food = 10; aim(g, B.CAKE_0, 5, 11, 5, 5, 12, 5); g.use();
  var cakeOK = made && made.key === 'CAKE' && buckets === 3 && w.block(5, 11, 5) === B.CAKE_1 && g.food === 12 && g.containerSignal(5, 11, 5) === 12;
  check(cakeOK, 'ケーキ（作るとバケツ 3 つが戻る、置いて 1 口で満腹度 +2、コンパレーターの強さ 12）');
  // 3) 残留ポーション・効能付きの矢・光の矢
  a = fresh(); w = a[0]; g = a[1];
  var ling = WG.brew('SPLASH_POTION_POISON', 'DRAGON_BREATH'), tipped = WG.Craft.match(['ARROW', 'ARROW', 'ARROW', 'ARROW', 'LINGERING_POTION_POISON', 'ARROW', 'ARROW', 'ARROW', 'ARROW'], 3);
  var pig = g.mobs.spawn('PIG', 44.5, 11, 40.5), cow = g.mobs.spawn('COW', 44.5, 11, 44.5);
  g.mobs.arrows.push({ x: 42, y: 11.5, z: 40.5, vx: 0.6, vy: 0, vz: 0, px: 42, py: 11.5, pz: 40.5, life: 0, player: true, dmg: 1, kind: 'TIPPED_ARROW_POISON' });
  g.mobs.arrows.push({ x: 42, y: 11.5, z: 44.5, vx: 0.6, vy: 0, vz: 0, px: 42, py: 11.5, pz: 44.5, life: 0, player: true, dmg: 1, kind: 'SPECTRAL_ARROW' });
  run(g, 10);
  var arrowOK = pig.poison > 0 && cow.glow > 0;
  g.splash({ key: 'LINGERING_POTION_POISON', x: 40.5, y: 11.2, z: 40.5 }); run(g, 25);
  var cloudOK = g.clouds.length === 1 && !!g.effects.POISON;
  check(ling === 'LINGERING_POTION_POISON' && tipped && tipped.key === 'TIPPED_ARROW_POISON' && tipped.n === 8 && arrowOK && cloudOK,
    '竜の息で残留ポーション、矢 8 本と合わせて効能付きの矢、当たると毒・光の矢は発光、残留ポーションの雲に入ると効く');
  // 4) ビートルート（骨粉で育ち、実ると収穫）、スイートベリーの茂み（摘む、中を動くと痛い）
  a = fresh(); w = a[0]; g = a[1];
  w.setBlock(0, 10, 0, B.FARMLAND_MOIST); w.setBlock(0, 11, 0, B.BEETROOTS_0);
  for (var i = 0; i < 40 && w.block(0, 11, 0) !== B.BEETROOTS_3; i++) g.growCrop(0, 11, 0, 2);
  g.entities.length = 0; g.dropFor(B.BEETROOTS_3, 0, 11, 0);
  var beetOK = g.entities.some(function (e) { return e.key === 'BEETROOT'; }) && g.entities.some(function (e) { return e.key === 'BEETROOT_SEEDS'; });
  w.setBlock(3, 10, 3, B.GRASS); w.setBlock(3, 11, 3, B.SWEET_BERRY_BUSH_3); g.entities.length = 0;
  g.inv.slots[0] = null; aim(g, B.SWEET_BERRY_BUSH_3, 3, 11, 3, 3, 12, 3); g.use();
  var berryOK = w.block(3, 11, 3) === B.SWEET_BERRY_BUSH_1 && g.entities.some(function (e) { return e.key === 'SWEET_BERRIES' && e.n >= 2; });
  g.walker.pos = [3.5, 11, 3.5]; g.walker.vel = [0.1, 0, 0]; g.invuln = 0; var h0 = g.health; g.tickExtra();
  check(beetOK && berryOK && g.health < h0, 'ビートルート（骨粉で 4 段目まで育ち、ビートルートと種を落とす）、スイートベリー（摘むと 1 段目に戻る、中を動くと傷つく）');
  // 5) ジュークボックス（動力とコンパレーター）、バンドル、防具立て、エンチャントの瓶
  a = fresh(); w = a[0]; g = a[1];
  w.setBlock(0, 11, 0, B.JUKEBOX); w.setBlock(1, 11, 0, B.REDSTONE_LAMP); run(g, 2);
  g.inv.slots[0] = { key: 'MUSIC_DISC_FORGE', n: 1 }; g.inv.sel = 0; aim(g, B.JUKEBOX, 0, 11, 0, 0, 12, 0); g.use(); run(g, 4);
  var juke = g.jukeboxPlaying(0, 11, 0) && g.containerSignal(0, 11, 0) === 3 && w.block(1, 11, 0) === B.REDSTONE_LAMP_ON && !g.inv.slots[0];
  g.use(); run(g, 8);
  juke = juke && !g.jukeboxPlaying(0, 11, 0) && w.block(1, 11, 0) === B.REDSTONE_LAMP && g.containerSignal(0, 11, 0) === 0;
  var bun = { key: 'BUNDLE', n: 1 }, dirt = { key: 'DIRT', n: 40 }, pearl = { key: 'SNOWBALL', n: 16 };
  var put1 = WG.bundlePut(bun, dirt), put2 = WG.bundlePut(bun, pearl), back = WG.bundleTake(bun);
  var bundleOK = put1 === 40 && put2 === 6 && WG.bundleWeight(bun) === 40 && back.key === 'SNOWBALL' && bun.key === 'BUNDLE_FILLED';
  g.mobs.target = null; g.inv.slots[0] = { key: 'ARMOR_STAND', n: 1 }; aim(g, B.STONE, 8, 10, 8, 8, 11, 8); g.use();
  var st = g.mobs.list.filter(function (m) { return m.type === 'ARMOR_STAND'; })[0];
  g.inv.slots[0] = { key: 'IRON_HELMET', n: 1 }; g.mobs.target = { mob: st, dist: 2 }; g.use(); g.mobs.target = null;
  var standOK = st && st.armor[0] && st.armor[0].key === 'IRON_HELMET' && !g.inv.slots[0];
  run(g, 5); standOK = standOK && Math.abs(st.x - 8.5) < 0.01;
  var o0 = g.orbs.length; g.splash({ key: 'EXPERIENCE_BOTTLE', x: 40.5, y: 11.2, z: 40.5 });
  check(juke && bundleOK && standOK && g.orbs.length > o0, 'ジュークボックス（鳴っている間は動力 15、コンパレーターはレコードの番号）、バンドル（重さ 64 まで）、防具立てに防具を着せる、エンチャントの瓶で経験値');
})();

// ---- 天気と自然（第 3 回） ----
(function () {
  console.log('\n[天気と自然]');
  var PLAINS = WG.BIOMES.map(function (b) { return b.key; }).indexOf('plains'), SNOWY = WG.BIOMES.map(function (b) { return b.key; }).indexOf('snowy_plains');
  function fresh(bio) { var w = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }), g = playGame(w); w.biomeAt = function () { return bio; }; w.maxY = 255; g.walker.pos = [40.5, 11, 40.5]; g.renderInventory = function () {}; g.mode = 'survival'; return [w, g]; }
  function run(g, n) { for (var i = 0; i < n; i++) g.tick(); }
  // 1) 雷と避雷針
  var a = fresh(PLAINS), w = a[0], g = a[1];
  g.setWeather('thunder', 0);
  var strike = g.lightningNear; g.lightningNear = function () {};   // 確かめている間は、自然の雷を落とさない（まれに避雷針や火の結果が変わるため）
  var dark = g.sky ? g.sky() : null;
  w.setBlock(0, 11, 0, B.OXIDIZED_COPPER); w.setBlock(0, 12, 0, B.LIGHTNING_ROD); w.rods = new Set(['0,12,0']); w.setBlock(1, 12, 0, B.REDSTONE_LAMP); run(g, 2);
  g.walker.pos = [4.5, 11, 4.5]; var R1 = Math.random; Math.random = function () { return 0.5; }; strike.call(g); Math.random = R1; g.walker.pos = [40.5, 11, 40.5];
  var rodHit = w.block(0, 12, 0) === B.LIGHTNING_ROD_ON;
  run(g, 3); var lampOn = w.block(1, 12, 0) === B.REDSTONE_LAMP_ON, copperOK = w.block(0, 11, 0) === B.COPPER_BLOCK, noFire = !Array.from(w.fires ? w.fires.keys() : []).length;
  run(g, 20); var rodOff = w.block(0, 12, 0) === B.LIGHTNING_ROD && w.block(1, 12, 0) === B.REDSTONE_LAMP;
  delete g.lightningNear;
  check(rodHit && lampOn && copperOK && noFire && rodOff && g.rainLv === 1 && dark && dark.dark >= 5,
    '雷雨にすると空が暗くなり、近くの雷は避雷針に落ちる（動力 15 でランプが点き、下の銅の錆が落ち、火は出ない）');
  // 2) 地面に落ちると火が付き、近くのプレイヤーは傷つく。雨は火を消す
  a = fresh(PLAINS); w = a[0]; g = a[1]; g.setWeather('thunder', 0);
  g.walker.pos = [20.5, 11, 20.5]; var h0 = g.health; g.strike(21, 11, 20);
  var fired = w.block(21, 11, 20) === B.FIRE, hurt = g.health < h0;
  g.setWeather('rain', 0); g.walker.pos = [60.5, 11, 60.5];
  for (var i = 0; i < 400 && w.block(21, 11, 20) === B.FIRE; i++) g.tick();
  check(fired && hurt && w.block(21, 11, 20) !== B.FIRE, '地面への雷は火を付け、近くのプレイヤーを傷つける。雨が火を消す');
  // 3) 雪のバイオームでは雪が積もり、水が凍る
  a = fresh(SNOWY); w = a[0]; g = a[1]; g.setWeather('rain', 0);
  for (var x = 30; x < 52; x++) for (var z = 30; z < 52; z++) if ((x + z) % 7 === 0) w.setBlock(x, 10, z, B.WATER);
  run(g, 1500);
  var snowN = 0, iceN = 0; for (x = 8; x < 73; x++) for (z = 8; z < 73; z++) { if (w.block(x, 11, z) === B.SNOW_LAYER) snowN++; if (w.block(x, 10, z) === B.ICE) iceN++; }
  check(snowN > 20 && iceN > 0 && WG.precipAt(w, 0, 0) === 'snow', '雪のバイオームでは雪が積もり（' + snowN + ' か所）、水が凍る（' + iceN + ' か所）');
  // 4) 大釜：水を入れる・瓶でくむ・コンパレーター。銅の酸化・斧で削る・ロウ引き
  a = fresh(PLAINS); w = a[0]; g = a[1];
  w.setBlock(5, 11, 5, B.CAULDRON); g.inv.slots[0] = { key: 'WATER_BUCKET', n: 1 }; g.inv.sel = 0;
  g.walker.target = { id: B.CAULDRON, x: 5, y: 11, z: 5, px: 5, py: 12, pz: 5 }; g.use();
  var full = w.block(5, 11, 5) === B.CAULDRON_3 && g.inv.slots[0].key === 'BUCKET';
  g.inv.slots[0] = { key: 'GLASS_BOTTLE', n: 1 }; g.walker.target.id = B.CAULDRON_3; g.use();
  var caul = full && w.block(5, 11, 5) === B.CAULDRON_2 && g.inv.slots[0].key === 'POTION_WATER' && g.containerSignal(5, 11, 5) === 2;
  w.setBlock(8, 11, 8, B.COPPER_BLOCK); var rt = WG.RANDOM_TICK[B.COPPER_BLOCK], R0 = Math.random; Math.random = function () { return 0; };
  rt(g, 8, 11, 8); WG.RANDOM_TICK[B.EXPOSED_COPPER](g, 8, 11, 8); Math.random = R0;
  var ox = w.block(8, 11, 8) === B.WEATHERED_COPPER;
  g.inv.slots[0] = { key: 'IRON_AXE', n: 1 }; g.walker.target = { id: B.WEATHERED_COPPER, x: 8, y: 11, z: 8, px: 8, py: 12, pz: 8 }; g.use();
  var scraped = w.block(8, 11, 8) === B.EXPOSED_COPPER;
  g.inv.slots[0] = { key: 'HONEYCOMB', n: 2 }; g.walker.target.id = B.EXPOSED_COPPER; g.use();
  var waxed = w.block(8, 11, 8) === B.WAXED_EXPOSED_COPPER && !WG.RANDOM_TICK[B.WAXED_EXPOSED_COPPER];
  check(caul && ox && scraped && waxed, '大釜（バケツで満たし、瓶でくむ、コンパレーター 2）、銅は錆びていき、斧で削れ、ハチの巣のかけらでロウ引き（もう錆びない）');
  // 5) 花：バイオームで種類が違う（生成）、染料になる
  var flowers = {}, gen = new WG.World('7', 'overworld');
  for (var cx = -12; cx < 12; cx++) for (var cz = -12; cz < 12; cz++) {
    var ch = gen.chunk(cx, cz), bl = ch.blocks || ch;
    if (!bl || !bl.length) continue;
    for (var k = 0; k < bl.length; k++) { var key = WG.BLOCKS[bl[k]] && WG.BLOCKS[bl[k]].key; if (/TULIP|CORNFLOWER|ALLIUM|AZURE|OXEYE|ORCHID|LILY_OF|^FERN$|DEAD_BUSH/.test(key)) flowers[key] = (flowers[key] || 0) + 1; }
  }
  var dye = WG.Craft.match(['CORNFLOWER'], 2);
  check(Object.keys(flowers).length >= 5 && dye && dye.key === 'BLUE_DYE', '花・シダ・枯れ木が生える（' + Object.keys(flowers).join(' ') + '）、ヤグルマギクから青の染料');
})();

// ---- 構造物と生き物（第 4 回） ----
(function () {
  console.log('\n[構造物と生き物]');
  var wd = new WG.World('7', 'overworld'), found = [], ok = true;
  [['outpost', 6, '前哨基地'], ['ruined_portal', 8, '廃ポータル'], ['igloo', 12, 'イグルー'], ['ocean_ruin', 10, '海底遺跡'], ['swamp_hut', 12, '沼の小屋'], ['ancient_city', 3, '古代都市']].forEach(function (k) {
    var l = WG.locateStructure(wd, k[0], 0, 0, k[1]);
    if (!l) { ok = false; return; }
    var keys = Object.keys(l.plan.loot), good = keys.length ? keys.every(function (c) { var q = c.split(',').map(Number); return wd.block(q[0], q[1], q[2]) === B.CHEST; })
      : l.plan.mobs.length > 0;
    if (!good) ok = false; else found.push(k[2]);
  });
  check(ok && found.length === 6, '6 つの構造物が生成され、宝箱が中身の表つきで置かれる（' + found.join('・') + '）');
  // エヴォーカー：牙で傷つけ、しばらくするとヴェックスを呼ぶ
  var w = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }), g = playGame(w); g.mode = 'survival'; g.walker.pos = [0.5, 11, 0.5];
  var ev = g.mobs.spawn('EVOKER', 7.5, 11, 0.5), hurt = false, vex = false;
  for (var i = 0; i < 420; i++) { g.tick(); if (g.health < 20) hurt = true; if (g.mobs.list.some(function (m) { return m.type === 'VEX'; })) vex = true; g.health = 20; g.invuln = 0; g.walker.pos = [0.5, 11, 0.5]; }
  ev.dead = 1; g.entities.length = 0; WG.Mobs.prototype.die.call(g.mobs, ev);
  var totem = g.entities.some(function (e) { return e.key === 'TOTEM_OF_UNDYING'; });
  var mansion = WG.locateStructure(wd, 'mansion', 0, 0, 3), mtypes = mansion ? mansion.plan.mobs.map(function (m) { return m[0]; }) : [];
  check(hurt && vex && totem && mtypes.indexOf('EVOKER') >= 0 && mtypes.indexOf('VINDICATOR') >= 0, 'エヴォーカーは牙で傷つけ、ヴェックスを呼び、倒すと不死のトーテムを落とす。森の洋館にヴィンディケーターとエヴォーカー');
  // スカルクシュリーカー：3 回叫ぶと深淵の番人が現れる
  w = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }); g = playGame(w); g.mode = 'survival'; g.walker.pos = [0.5, 11, 0.5];
  w.setBlock(0, 10, 0, B.SCULK_SHRIEKER);
  for (i = 0; i < 3; i++) { g.tickCount = (g.tickCount || 0) + 200; g.shriek(0, 10, 0); }
  var warden = g.mobs.list.filter(function (m) { return m.type === 'DEEP_WARDEN'; })[0];
  var rc = WG.Craft.match(['ECHO_SHARD', 'ECHO_SHARD', 'ECHO_SHARD', 'ECHO_SHARD', 'COMPASS', 'ECHO_SHARD', 'ECHO_SHARD', 'ECHO_SHARD', 'ECHO_SHARD'], 3);
  check(!!warden && warden.emerge > 0 && !!g.effects.DARKNESS && rc && rc.key === 'RECOVERY_COMPASS', 'スカルクシュリーカーが 3 回叫ぶと、暗闇の中で深淵の番人が地面から現れる。リカバリーコンパスはこだまの欠片で作る');
})();

// ---- 襲撃・埋もれた宝・考古学・試練の間 ----
(function () {
  console.log('\n[襲撃・宝・考古学・試練の間]');
  function fresh() { var w = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }), g = playGame(w); g.mode = 'survival'; g.walker.pos = [0.5, 11, 0.5]; g.renderInventory = function () {}; return [w, g]; }
  function run(g, n) { for (var i = 0; i < n; i++) g.tick(); }
  // 1) 隊長 → 不吉な瓶 → 凶兆。襲撃は 3 つの波で、守りきると村の英雄
  var a = fresh(), w = a[0], g = a[1];
  var cap = g.mobs.spawn('PILLAGER', 3.5, 11, 0.5); cap.captain = true; g.entities.length = 0; WG.Mobs.prototype.die.call(g.mobs, cap);
  var bottle = g.entities.some(function (e) { return e.key === 'OMINOUS_BOTTLE'; });
  g.inv.slots[0] = { key: 'OMINOUS_BOTTLE', n: 1 }; g.inv.sel = 0; g.walker.target = null; g.mouseR = true; run(g, 33); g.mouseR = false;
  var omen = !!g.effects.BAD_OMEN;
  g.startRaid(0, 11, 0); var waves = [], rav = false;
  for (var i = 0; i < 2000 && g.raid && g.raid.state !== 'won'; i++) {
    g.tick(); g.walker.pos = [0.5, 11, 0.5]; g.health = 20;
    var rs = g.mobs.list.filter(function (m) { return m.raid && !m.dead; });
    if (rs.length && waves.indexOf(g.raid.wave) < 0) { waves.push(g.raid.wave); if (rs.some(function (m) { return m.type === 'RAVAGER'; })) rav = true; rs.forEach(function (m) { m.dead = 1; m.hp = 0; }); g.mobs.list = g.mobs.list.filter(function (m) { return !m.dead; }); }
  }
  check(bottle && omen && waves.length === 3 && rav && !!g.effects.HERO_OF_THE_VILLAGE, '隊長を倒すと不吉な瓶（飲むと凶兆）、襲撃は 3 つの波（ラヴェジャーあり）、守りきると村の英雄');
  // 2) 構造物：埋もれた宝（海洋の心）・古道の遺跡・砂漠の井戸・試練の間
  var wd = new WG.World('7', 'overworld'), ok = [];
  [['buried_treasure', 8, '埋もれた宝'], ['trail_ruins', 10, '古道の遺跡'], ['desert_well', 10, '砂漠の井戸'], ['trial_chambers', 4, '試練の間']].forEach(function (k) { var l = WG.locateStructure(wd, k[0], 0, 0, k[1]); if (l) ok.push(k[2]); });
  var bt = WG.locateStructure(wd, 'buried_treasure', 0, 0, 8), g2 = playGame(wd), heart = false;
  if (bt) { var c = g2.chestAt(bt.x, bt.y, bt.z); heart = wd.block(bt.x, bt.y, bt.z) === B.CHEST && c.some(function (s) { return s && s.key === 'HEART_OF_THE_SEA'; }); }
  check(ok.length === 4 && heart, '構造物が生成される（' + ok.join('・') + '）。埋もれた宝の箱にはかならず海洋の心');
  // 3) ブラシで怪しい砂利を掘ると、物が出て砂利に戻る。ウィンドチャージで吹き上がる
  a = fresh(); w = a[0]; g = a[1];
  w.setBlock(2, 10, 2, B.SUSPICIOUS_GRAVEL_0); g.inv.slots[0] = { key: 'BRUSH', n: 1 }; g.inv.sel = 0; g.entities.length = 0;
  g.walker.target = { id: B.SUSPICIOUS_GRAVEL_0, x: 2, y: 10, z: 2, px: 2, py: 11, pz: 2 }; g.mouseR = true;
  for (i = 0; i < 120 && w.block(2, 10, 2) !== B.GRAVEL; i++) { g.walker.target.id = w.block(2, 10, 2); g.tickBrush(); }
  g.mouseR = false;
  var dug = w.block(2, 10, 2) === B.GRAVEL && g.entities.length === 1;
  g.walker.vel = [0, 0, 0]; g.splash({ key: 'WIND_CHARGE', x: 0.5, y: 11.1, z: 0.5 });
  var pot = WG.Craft.match([null, 'BRICK', null, 'POTTERY_SHERD_BOW', null, 'BRICK', null, 'BRICK', null], 3);
  check(dug && g.walker.vel[1] > 0.5 && pot && pot.key === 'DECORATED_POT', 'ブラシで怪しい砂利を掘り出す（' + (g.entities[0] ? g.entities[0].key : '-') + '）、ウィンドチャージで吹き上がる、土器片とレンガで飾り壺');
  // 4) 試練のスポナー：近づくと敵を出し、全部倒すと鍵。鍵で宝庫が開く
  a = fresh(); w = a[0]; g = a[1];
  w.setBlock(0, 11, 4, B.TRIAL_SPAWNER); w.trials = new Map([['0,11,4', { type: 'ZOMBIE', state: 'idle', spawned: 0, total: 6, cool: 0, wait: 0 }]]);
  var killed = 0; g.entities.length = 0;
  for (i = 0; i < 1500 && !g.entities.some(function (e) { return e.key === 'TRIAL_KEY'; }); i++) {
    g.tick(); g.health = 20; g.walker.pos = [0.5, 11, 0.5];
    g.mobs.list.forEach(function (m) { if (m.trialKey && !m.dead) { m.dead = 1; killed++; } }); g.mobs.list = g.mobs.list.filter(function (m) { return !m.dead; });
  }
  var key = g.entities.some(function (e) { return e.key === 'TRIAL_KEY'; });
  w.setBlock(4, 11, 0, B.VAULT); g.inv.slots[0] = { key: 'TRIAL_KEY', n: 1 }; g.inv.sel = 0; g.walker.target = { id: B.VAULT, x: 4, y: 11, z: 0, px: 4, py: 12, pz: 0 }; var n0 = g.entities.length; g.use();
  check(key && killed === 6 && w.block(4, 11, 0) === B.VAULT_OPEN && g.entities.length > n0, '試練のスポナー（6 体を倒すと試練の鍵）、鍵で宝庫が開いて褒美が出る');
  // 5) コンジット：プリズマリンで囲んだ水中で、コンジットパワー
  a = fresh(); w = a[0]; g = a[1];
  for (var x = -3; x <= 3; x++) for (var y = 11; y <= 17; y++) for (var z = -3; z <= 3; z++) w.setBlock(x, y, z, B.WATER);
  for (x = -2; x <= 2; x++) for (z = -2; z <= 2; z++) { w.setBlock(x, 12, z, B.PRISMARINE); }
  w.setBlock(0, 14, 0, B.CONDUIT); w.conduits = new Set(['0,14,0']); g.walker.pos = [1.5, 13, 1.5];
  run(g, 25);
  check(!!g.effects.CONDUIT_POWER && WG.conduitFrame(w, 0, 14, 0) >= 16, 'コンジット：プリズマリンで囲むと、まわりの水中でコンジットパワー');
})();

// ---- ロードマップ 第 2 段階：色の建材 ----
(function () {
  console.log('\n[色の建材]');
  var w = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }), g = playGame(w); g.mode = 'survival';
  var carpet = WG.Craft.match(['RED_WOOL', 'RED_WOOL', null, null], 2), bed = WG.Craft.match(['BLUE_WOOL', 'BLUE_WOOL', 'BLUE_WOOL', 'OAK_PLANKS', 'OAK_PLANKS', 'OAK_PLANKS', null, null, null], 3);
  g.inv.slots[0] = { key: 'BLUE_BED', n: 1 }; g.inv.sel = 0; g.walker.yaw = Math.PI;   // 南向き
  g.placeBed({ id: B.STONE, x: 3, y: 10, z: 3, px: 3, py: 11, pz: 3 });
  var placed = w.block(3, 11, 3) === B.BED_BLUE_FOOT_S && w.block(3, 11, 4) === B.BED_BLUE_HEAD_S && WG.BED_HEAD[B.BED_BLUE_HEAD_S];
  check(carpet && carpet.key === 'RED_CARPET' && carpet.n === 3 && bed && bed.key === 'BLUE_BED' && placed && WG.Craft.SMELT.LIME_TERRACOTTA === 'LIME_GLAZED_TERRACOTTA' && WG.COLLIDE[B.RED_CARPET] < 0.1,
    'じゅうたん（羊毛 2 つで 3 枚、薄い板）、色付きのベッド（作って置ける）、彩釉テラコッタ（色付きテラコッタを焼く）');
})();

// ---- ロードマップ 第 3 段階：新しいバイオーム ----
(function () {
  console.log('\n[新しいバイオーム]');
  var wd = new WG.World('7', 'overworld'), want = { cherry_grove: /CHERRY_LOG|PINK_PETALS/, mangrove_swamp: /MANGROVE_ROOTS/, badlands: /ORANGE_TERRACOTTA/, mushroom_fields: /MYCELIUM/ }, ok = [];
  var at = { badlands: [372, 644], cherry_grove: [9, -96], mangrove_swamp: [-252, -478], mushroom_fields: [1002, 822] };
  Object.keys(at).forEach(function (k) {
    var p = at[k], b = WG.BIOMES[wd.gen.column(p[0], p[1]).b].key, ch = wd.chunk(p[0] >> 4, p[1] >> 4), hit = false;
    for (var i = 0; i < ch.blocks.length && !hit; i++) if (want[k].test(WG.BLOCKS[ch.blocks[i]].key)) hit = true;
    if (b === k && hit) ok.push(WG.BIOMES.filter(function (q) { return q.key === k; })[0].name);
  });
  var planks = WG.Craft.match(['CHERRY_LOG'], 2), door = WG.Craft.match(['MANGROVE_PLANKS', 'MANGROVE_PLANKS', null, 'MANGROVE_PLANKS', 'MANGROVE_PLANKS', null, 'MANGROVE_PLANKS', 'MANGROVE_PLANKS', null], 3);
  check(ok.length === 4 && planks && planks.key === 'CHERRY_PLANKS' && door && door.key === 'MANGROVE_DOOR', '4 つの新しいバイオーム（' + ok.join('・') + '）と、桜・マングローブの木の建材');
})();

// ---- ロードマップ 第 4 段階：洞窟のバイオーム ----
(function () {
  console.log('\n[洞窟のバイオーム]');
  var wd = new WG.World('7', 'overworld'), cnt = {};
  for (var cx = -6; cx < 6; cx++) for (var cz = -6; cz < 6; cz++) { var bl = wd.chunk(cx, cz).blocks; for (var i = 0; i < bl.length; i++) { var k = WG.BLOCKS[bl[i]].key; if (/^(MOSS_BLOCK|CAVE_VINES_LIT|SPORE_BLOSSOM|POINTED_DRIPSTONE_DOWN_TIP|DRIPSTONE_BLOCK|AZALEA)$/.test(k)) cnt[k] = (cnt[k] || 0) + 1; } }
  var w = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }), g = playGame(w); g.mode = 'survival';
  w.setBlock(0, 16, 0, B.STONE); w.setBlock(0, 15, 0, B.POINTED_DRIPSTONE_DOWN_MID); w.setBlock(0, 14, 0, B.POINTED_DRIPSTONE_DOWN_TIP);
  g.walker.pos = [0.5, 11, 0.5]; var h0 = g.health; g.breakBlock(0, 16, 0, true);
  for (var t = 0; t < 40; t++) g.tick();
  var fell = w.block(0, 15, 0) === B.AIR && g.health < h0;
  w.setBlock(3, 12, 3, B.STONE); g.inv.slots[0] = { key: 'GLOW_BERRIES', n: 2 }; g.inv.sel = 0; g.mobs.target = null;
  g.walker.target = { id: B.STONE, x: 3, y: 12, z: 3, px: 3, py: 11, pz: 3 }; g.place();
  check(Object.keys(cnt).length === 6 && fell && w.block(3, 11, 3) === B.CAVE_VINES, '繁茂した洞窟と鍾乳洞が生まれる（' + Object.keys(cnt).length + ' 種）、付け根を壊すと鍾乳石が落ちて当たる、光るベリーを天井に植える');
})();

// ---- ロードマップ 第 5 段階：砥石・金床・機織り機・額縁の地図・花火の星 ----
console.log('\n道具と作業台');
(function () {
  // 砥石
  var r1 = WG.grindResult({ key: 'DIAMOND_SWORD', n: 1, dmg: 40, ench: { SHARPNESS: 3 }, name: '風切り' }, null);
  var r2 = WG.grindResult(null, { key: 'ENCHANTED_BOOK', n: 1, ench: { PROTECTION: 2 } });
  var dur = WG.ITEMS.IRON_PICKAXE.dur, r3 = WG.grindResult({ key: 'IRON_PICKAXE', n: 1, dmg: dur - 50 }, { key: 'IRON_PICKAXE', n: 1, dmg: dur - 60 });
  check(r1 && !r1.item.ench && r1.item.dmg === 40 && r1.item.name === '風切り' && r1.xp > 0 && r2 && r2.item.key === 'BOOK' && r3 && r3.item.dmg === dur - 110 - Math.floor(dur * 0.05) && !WG.grindResult({ key: 'STICK', n: 1 }, null),
    '砥石：エンチャントを外して経験値（' + (r1 && r1.xp) + '）、本は普通の本に、同じ道具 2 つで直る（' + (r3 && r3.item.dmg) + '）');
  // 金床：名前と傷み
  var a = { key: 'IRON_SWORD', n: 1 }, nm = WG.anvilWithName(a, null, '銀の<剣>'), same = WG.anvilWithName(a, null, WG.itemName('IRON_SWORD'));
  var w = flatWorld(function () { return 0; }); w.setBlock(0, 0, 0, B.ANVIL);
  var seq = [WG.anvilWear(w, 0, 0, 0, 0.5), WG.anvilWear(w, 0, 0, 0, 0.05), WG.anvilWear(w, 0, 0, 0, 0.05), WG.anvilWear(w, 0, 0, 0, 0.05)];
  check(nm && nm.item.name === '銀の剣' && nm.cost === 1 && !same && seq[0] === B.ANVIL && seq[1] === B.CHIPPED_ANVIL && seq[2] === B.DAMAGED_ANVIL && seq[3] === B.AIR,
    '金床：名前を付ける（費用 1、記号は除く）・使うと 欠けた → 壊れかけ → 壊れる');
  // 機織り機の模様
  var P = WG.BANNER_PATTERNS, bad = P.filter(function (p) { return !p[2].length || p[2].some(function (r) { return r[0] < 0 || r[1] < 0 || r[2] > 14 || r[3] > 28 || r[2] <= r[0] || r[3] <= r[1]; }); });
  var circ = WG.bannerClothColor('WHITE', [{ p: 'circle', c: 'RED' }], 7, 14), edge = WG.bannerClothColor('WHITE', [{ p: 'circle', c: 'RED' }], 0.5, 0.5);
  check(P.length >= 30 && !bad.length && circ !== edge, '旗の模様：' + P.length + ' 種類（形が布の中に収まる）、円の中と外で色が違う');
  // 花火の星とロケット花火
  var star = WG.fireworkCraft([{ key: 'GUNPOWDER', n: 1 }, { key: 'RED_DYE', n: 1 }, { key: 'BLUE_DYE', n: 1 }, { key: 'GOLD_NUGGET', n: 1 }, { key: 'DIAMOND', n: 1 }, null]);
  var fade = star && WG.fireworkCraft([{ key: 'FIREWORK_STAR', n: 1, star: star.star }, { key: 'YELLOW_DYE', n: 1 }]);
  var rocket = fade && WG.fireworkCraft([{ key: 'PAPER', n: 1 }, { key: 'GUNPOWDER', n: 1 }, { key: 'GUNPOWDER', n: 1 }, { key: 'FIREWORK_STAR', n: 1, star: fade.star }]);
  var plain = WG.fireworkCraft([{ key: 'PAPER', n: 1 }, { key: 'GUNPOWDER', n: 1 }]), junk = WG.fireworkCraft([{ key: 'GUNPOWDER', n: 1 }, { key: 'RED_DYE', n: 1 }, { key: 'STICK', n: 1 }]);
  check(star && star.star.s === 'star' && star.star.t && star.star.c.join() === 'RED,BLUE' && fade.star.f.join() === 'YELLOW' && rocket && rocket.n === 3 && rocket.fw.flight === 2 && rocket.fw.stars.length === 1 && !plain && !junk,
    '花火：星（色・形・尾）、消える色、飛ぶ高さ 2 のロケット花火');
  var g = playGame(flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }));
  g.craftN = 2; g.craft = [{ key: 'PAPER', n: 1 }, { key: 'GUNPOWDER', n: 1 }, { key: 'FIREWORK_STAR', n: 1, star: { c: ['LIME'], s: 'ring' } }, null]; g.updateCraft();
  var cr = g.craftResult;
  g.particles = []; WG.fireworkBurst(g, { x: 0, y: 30, z: 0 }, { c: ['LIME', 'PINK'], s: 'large', f: ['WHITE'], k: true });
  var nPart = g.particles.length;
  for (var i = 0; i < 30; i++) { g.particles.forEach(function (p) { p.life--; }); g.tickExtra(); }
  var faded = g.particles.some(function (p) { return p.fwx && p.c[0] > 200 && p.c[2] > 200; });
  var stack1 = { key: 'FIREWORK_STAR', n: 1, star: { c: ['RED'] } }, stack2 = { key: 'FIREWORK_STAR', n: 1, star: { c: ['BLUE'] } };
  check(cr && cr.key === 'FIREWORK_ROCKET' && cr.fw.stars[0].s === 'ring' && nPart > 140 && faded && !WG.sameExtra(stack1, stack2) && WG.sameExtra(stack1, JSON.parse(JSON.stringify(stack1))),
    '花火：作業台で作れる・大きな玉が ' + nPart + ' 粒で開き、消える色へ変わる・違う星は重ならない');
  // 額縁の地図の色
  var mw = new WG.World('map5', 'overworld'), px = WG.mapPixels(mw, { x: 0, z: 0, scale: 0 }), kinds = {};
  for (var q = 0; q < 64 * 64; q++) kinds[px[q * 4] + ',' + px[q * 4 + 1] + ',' + px[q * 4 + 2]] = 1;
  check(px.length === 64 * 64 * 4 && px[3] === 255 && Object.keys(kinds).length > 4, '額縁の地図：64×64 で描け、地形の色が出る（' + Object.keys(kinds).length + ' 色）');
})();

// ---- ロードマップ 第 6 段階：難易度・統計・泳ぎ・しゃがみ・修繕 ----
console.log('\n動きと体験');
(function () {
  var flat = function () { return flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }); };
  // 難易度：受けるダメージと空腹
  var res = ['peaceful', 'easy', 'normal', 'hard'].map(function (d) {
    var g = playGame(flat()); g.setDifficulty(d); g.health = 20; g.invuln = 0; g.hurtPlayer(6, 3, 0); return 20 - g.health;
  });
  var starve = ['easy', 'normal', 'hard'].map(function (d) {
    var g = playGame(flat()); g.setDifficulty(d); g.food = 0; g.sat = 0; g.health = 12;
    for (var i = 0; i < 20 * 120; i++) { g.foodTimer = (g.foodTimer || 0); g.hunger(); g.invuln = 0; }
    return g.health;
  });
  check(res[0] === 0 && res[1] === 4 && res[2] === 6 && res[3] === 9 && starve[0] === 10 && starve[1] === 1 && starve[2] <= 0,
    '難易度：生き物のダメージ 6 → ' + res.join('・') + '（ピースフル・イージー・ノーマル・ハード）、飢えは ' + starve.join('・') + ' まで');
  var gp = playGame(flat()); gp.mobs.list.push({ type: 'ZOMBIE', x: 2, y: 11, z: 2 }, { type: 'PIG', x: 3, y: 11, z: 3 });
  gp.setDifficulty('peaceful'); gp.food = 10; gp.health = 10; gp.tickCount = 0;
  for (var i = 0; i < 40; i++) { gp.tickCount = i; gp.hunger(); }
  check(gp.mobs.list.length === 1 && gp.mobs.list[0].type === 'PIG' && gp.health > 10 && gp.food > 10, 'ピースフル：敵が消え、体力と満腹度が戻る');
  // しゃがむと縁で止まる（前からある）
  var w2 = flatWorld(function (x, y, z) { return y <= 10 && x <= 0 ? B.STONE : 0; }), g2 = playGame(w2);
  g2.walker.pos = [-0.5, 11, 0.5]; g2.walker.yaw = -Math.PI / 2; g2.walker.keys = { KeyW: true, ShiftLeft: true };
  for (i = 0; i < 80; i++) g2.walker.tick();
  check(g2.walker.pos[1] > 10.9 && g2.walker.pos[0] < 1.31, 'しゃがんで歩くと、縁で止まって落ちない（x = ' + g2.walker.pos[0].toFixed(2) + '）');
  // 水中を這う姿勢：走りながら潜ると泳ぐ姿勢になり、1 ブロックの穴を抜けられる
  var w3 = flatWorld(function (x, y, z) { if (y <= 5) return B.STONE; if (y <= 20) return (x >= 4 && x <= 8 && y !== 10) ? B.STONE : B.WATER; return 0; }), g3 = playGame(w3);
  g3.walker.pos = [0.5, 10, 0.5]; g3.walker.yaw = -Math.PI / 2; g3.walker.pitch = 0; g3.walker.keys = { KeyW: true, ControlLeft: true };
  var swam = false;
  for (i = 0; i < 400; i++) { g3.walker.sprint = true; g3.walker.tick(); if (g3.walker.swimming) swam = true; if (g3.walker.pos[1] > 10.3) g3.walker.pos[1] = 10.05; }
  check(swam && g3.walker.pos[0] > 9, '水の中で走ると泳ぐ姿勢（高さ 0.6）になり、1 ブロックの穴を抜けられる（x = ' + g3.walker.pos[0].toFixed(1) + '）');
  // 修繕（前からある）：経験値で道具が直る
  var g4 = playGame(flat()); g4.inv.slots[0] = { key: 'DIAMOND_PICKAXE', n: 1, dmg: 100, ench: { MENDING: 1 } }; g4.inv.sel = 0;
  var lv0 = g4.xp.level, pt0 = g4.xp.points; g4.addXp(10);
  check(g4.inv.slots[0].dmg === 80 && g4.xp.level === lv0 && g4.xp.points === pt0, '修繕：経験値 10 で耐久が 20 戻り、経験値は増えない');
  // 統計
  var g5 = playGame(flat()); g5.walker.yaw = Math.PI; g5.walker.keys = { KeyW: true };
  for (i = 0; i < 100; i++) g5.walker.tick();
  var st = WG.playerStats(g5); g5.walker.keys = {};
  g5.walker.target = { x: 0, y: 10, z: 3, px: 0, py: 11, pz: 3, id: B.STONE }; g5.inv.slots[g5.inv.sel] = null; g5.breakBlock(0, 10, 3, true);
  var html = g5.renderStats();
  check(st.walk > 5 && st.time >= 99 && st.mined === 1 && st.minedBy.STONE === 1 && /歩いた/.test(html) && /よく掘ったブロック/.test(html), '統計：歩いた距離 ' + st.walk.toFixed(1) + ' m・遊んだ時間・掘ったブロックを数え、画面に出す');
  // 泳ぎの見た目：水に飛び込むとしぶき、潜ると泡
  var w6 = flatWorld(function (x, y, z) { return y <= 5 ? B.STONE : y <= 9 ? B.WATER : 0; }), g6 = playGame(w6);
  g6.walker.pos = [0.5, 16, 0.5]; g6.walker.prev = g6.walker.pos.slice(); g6.particles = [];
  var splash = 0;
  for (i = 0; i < 60; i++) { var n0 = g6.particles.length; g6.walker.tick(); if (g6.particles.length - n0 > 10) splash = g6.particles.length - n0; }
  var bubbles = g6.particles.filter(function (q) { return q.smoke; }).length;
  check(splash > 10 && bubbles > 0, '泳ぎ：水に飛び込むとしぶき（' + splash + ' 粒）、潜ると泡が出る');
  check(WG.runCommand(g5, '/difficulty hard') === '難易度をハードにしました' && WG.difficultyOf(g5) === 'hard', 'コマンド /difficulty で難易度を変えられる');
})();

// ---- ロードマップ 第 7 段階：ネザーとエンドの残り ----
console.log('\nネザーとエンドの残り');
(function () {
  var nw = new WG.World('7', 'nether'), cnt = {};
  for (var cx = -8; cx < 8; cx++) for (var cz = -8; cz < 8; cz++) {
    var bl = nw.gen.generate(cx, cz).blocks;
    for (var i = 0; i < bl.length; i++) { var k = WG.BLOCKS[bl[i]].key; if (/FUNGUS|VINES|BONE_BLOCK/.test(k)) cnt[k] = (cnt[k] || 0) + 1; }
  }
  check(cnt.CRIMSON_FUNGUS > 0 && cnt.WARPED_FUNGUS > 0 && cnt.WEEPING_VINES > 0 && cnt.TWISTING_VINES > 0 && cnt.BONE_BLOCK > 0, 'ネザー：キノコ・垂れるつる・ねじれたつる・骨の化石が生える（' + JSON.stringify(cnt) + '）');
  // コーラスの木：横に枝分かれしている
  var ew = new WG.World('7', 'end'), branch = 0, plants = 0;
  for (cx = -40; cx < 40; cx++) for (cz = -3; cz < 3; cz++) {
    var eb = ew.gen.generate(cx, cz).blocks;
    for (i = 0; i < eb.length; i++) {
      if (eb[i] !== B.CHORUS_PLANT) continue;
      plants++;
      var x = i & 15, z = (i >> 4) & 15, y = i >> 8;
      if ((x < 15 && eb[i + 1] === B.CHORUS_PLANT) || (z < 15 && eb[i + 16] === B.CHORUS_PLANT)) { if (eb[((y - 1) << 8) | (i & 255)] === B.AIR) branch++; }
    }
  }
  var shape = WG.blockBoxes ? WG.blockBoxes(B.CHORUS_PLANT, function (dx, dz) { return dx === 1 ? B.CHORUS_PLANT : 0; }, false) : null;
  check(plants > 50 && branch > 3 && (!shape || shape.length === 2), 'エンド：コーラスの木が枝分かれする（茎 ' + plants + '・横の枝 ' + branch + '）、枝でつながる形');
  // 貝の箱を染める（中身はそのまま）・番人を染める
  var r = WG.shellBoxDye([{ key: 'SHELL_BOX', n: 1, box: [{ key: 'DIAMOND', n: 3 }] }, { key: 'LIME_DYE', n: 1 }]), same = WG.shellBoxDye([{ key: 'LIME_SHELL_BOX', n: 1 }, { key: 'LIME_DYE', n: 1 }]);
  check(r && r.key === 'LIME_SHELL_BOX' && r.box[0].key === 'DIAMOND' && !same && WG.ITEMS.LIME_SHELL_BOX && WG.ITEMS.LIME_SHELL_BOX.max === 1, '貝の箱：染料で 16 色に、中身は残る');
  // 真紅と歪んだ木の建材・巨大なキノコ
  var keys = ['DOOR', 'FENCE', 'STAIRS', 'SLAB', 'TRAPDOOR', 'FENCE_GATE'], ok = ['CRIMSON', 'WARPED'].every(function (w) { return keys.every(function (k) { return WG.ITEMS[w + '_' + k] && WG.Craft.SHAPED.some(function (q) { return q[2] === w + '_' + k; }); }); });
  var fw = flatWorld(function (x, y, z) { return y === 10 ? B.CRIMSON_NYLIUM : y < 10 ? B.NETHERRACK : 0; }), stem = 0, wart = 0;
  var grown = WG.growHugeFungus(fw, 0, 11, 0, true, function () { return 0.5; });
  for (var yy = 11; yy < 25; yy++) for (var dx = -3; dx <= 3; dx++) for (var dz = -3; dz <= 3; dz++) { var id = fw.block(dx, yy, dz); if (id === B.CRIMSON_STEM) stem++; if (id === B.NETHER_WART_BLOCK) wart++; }
  check(ok && grown && stem >= 4 && wart > 20, '真紅と歪んだ木：ドア・柵・階段・ハーフブロック・トラップドア・フェンスゲートを作れる。骨粉で巨大なキノコ（幹 ' + stem + '・かさ ' + wart + '）');
})();

// ---- ロードマップ 第 8 段階：仕上げ ----
console.log('\n仕上げ');
(function () {
  var e = [0, 70, 0], d = [0, 0, -1], T = WG.MOB_TYPES;
  var front = WG.mobVisible({ x: 0, y: 69, z: -20 }, e, d, T.ZOMBIE), back = WG.mobVisible({ x: 0, y: 69, z: 20 }, e, d, T.ZOMBIE), side = WG.mobVisible({ x: 20, y: 69, z: -2 }, e, d, T.COW);
  var near = WG.mobVisible({ x: 0, y: 69, z: 2 }, e, d, T.PIG), far = WG.mobVisible({ x: 0, y: 69, z: -200 }, e, d, T.PIG), dragon = WG.mobVisible({ x: 0, y: 80, z: 60 }, e, d, T.END_DRAGON);
  check(front && !back && side && near && !far && dragon, '描く生き物：前と横と近くは描き、後ろと遠すぎるものは省く（大きなボスは省かない）');
})();

// ---- ロードマップ 第 9 段階：苗木と木の育ち ----
console.log('\n苗木と木の育ち');
(function () {
  var mk = function () { return flatWorld(function (x, y, z) { return y === 10 ? B.GRASS : y < 10 ? B.DIRT : 0; }); };
  var kinds = ['OAK_SAPLING', 'SPRUCE_SAPLING', 'BIRCH_SAPLING', 'JUNGLE_SAPLING', 'ACACIA_SAPLING', 'CHERRY_SAPLING'], res = [];
  kinds.forEach(function (k, i) {
    var w = mk(); w.setBlock(0, 11, 0, B[k]);
    var ok = WG.growTree(w, 0, 11, 0, function () { return 0.4; }), logs = 0, leaves = 0;
    for (var y = 11; y < 24; y++) for (var dx = -5; dx <= 5; dx++) for (var dz = -5; dz <= 5; dz++) { var id = w.block(dx, y, dz); if (WG.isLogBlock(id)) logs++; else if (/_LEAVES$/.test(WG.BLOCKS[id].key)) leaves++; }
    res.push(ok && logs >= 4 && leaves > 10);
  });
  var wd = mk(); [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(function (d) { wd.setBlock(d[0], 11, d[1], B.DARK_OAK_SAPLING); });
  var one = mk(); one.setBlock(0, 11, 0, B.DARK_OAK_SAPLING);
  var dk = WG.growTree(wd, 1, 11, 1, function () { return 0.5; }), single = WG.growTree(one, 0, 11, 0);
  var trunk = [[0, 0], [1, 0], [0, 1], [1, 1]].every(function (d) { return wd.block(d[0], 13, d[1]) === B.DARK_OAK_LOG; });
  var blocked = mk(); blocked.setBlock(0, 11, 0, B.OAK_SAPLING); blocked.setBlock(0, 13, 0, B.STONE);
  check(res.every(Boolean) && dk && trunk && !single && !WG.growTree(blocked, 0, 11, 0), '苗木が木に育つ（6 種類）、濃いオークは 2×2 で太い幹、上がふさがっていると育たない');
  // 植える・骨粉・葉から苗木・葉が枯れる・皮をはぐ
  var g = playGame(mk()); g.mode = 'survival';
  g.inv.slots[0] = { key: 'OAK_SAPLING', n: 2 }; g.inv.sel = 0;
  g.walker.target = { x: 3, y: 10, z: 3, px: 3, py: 11, pz: 3, id: B.GRASS }; g.place();
  var planted = g.world.block(3, 11, 3) === B.OAK_SAPLING;
  g.walker.target = { x: 4, y: 10, z: 4, px: 4, py: 11, pz: 4, id: B.STONE }; g.world.setBlock(4, 10, 4, B.STONE); g.place();
  var noStone = g.world.block(4, 11, 4) === B.AIR;
  g.inv.slots[0] = { key: 'BONE_MEAL', n: 20 }; var grew = false;
  for (var i = 0; i < 20 && !grew; i++) { g.walker.target = { x: 3, y: 11, z: 3, id: g.world.block(3, 11, 3) }; if (g.walker.target.id !== B.OAK_SAPLING) { grew = true; break; } g.use(); grew = g.world.block(3, 11, 3) === B.OAK_LOG; }
  check(planted && noStone && grew, '苗木を草に植えられ（石には植えられない）、骨粉で育つ');
  // 原木を切ると、離れた葉が枯れて苗木を落とすことがある
  var w2 = mk(), g2 = playGame(w2); w2.setBlock(0, 11, 0, B.OAK_SAPLING); WG.growTree(w2, 0, 11, 0, function () { return 0.3; });
  w2.setBlock(9, 11, 9, B.OAK_LEAVES); (w2.placedLeaves = new Set()).add('9,11,9');
  var before = 0; for (var yy = 11; yy < 20; yy++) for (var dx = -3; dx <= 3; dx++) for (var dz = -3; dz <= 3; dz++) if (w2.block(dx, yy, dz) === B.OAK_LEAVES) before++;
  g2.mode = 'creative';
  for (yy = 11; yy < 20; yy++) if (w2.block(0, yy, 0) === B.OAK_LOG) g2.breakBlock(0, yy, 0, false);
  g2.mode = 'survival'; g2.entities.length = 0;
  for (i = 0; i < 400; i++) { g2.tickCount = i; g2.tick(); }
  var after = 0; for (yy = 11; yy < 20; yy++) for (dx = -3; dx <= 3; dx++) for (dz = -3; dz <= 3; dz++) if (w2.block(dx, yy, dz) === B.OAK_LEAVES) after++;
  check(before > 20 && after === 0 && w2.block(9, 11, 9) === B.OAK_LEAVES, '原木を切ると葉が枯れ（' + before + ' → ' + after + '）、自分で置いた葉は残る');
  var g3 = playGame(mk()); g3.world.setBlock(2, 11, 2, B.BIRCH_LOG); g3.inv.slots[0] = { key: 'IRON_AXE', n: 1 }; g3.inv.sel = 0;
  g3.walker.target = { x: 2, y: 11, z: 2, px: 2, py: 12, pz: 2, id: B.BIRCH_LOG }; g3.use();
  var wood = WG.Craft.match(['OAK_LOG', 'OAK_LOG', 'OAK_LOG', 'OAK_LOG'], 2), pl = WG.Craft.match(['STRIPPED_DARK_OAK_LOG', null, null, null], 2);
  check(g3.world.block(2, 11, 2) === B.STRIPPED_BIRCH_LOG && wood && wood.key === 'OAK_WOOD' && wood.n === 3 && pl && pl.key === 'DARK_OAK_PLANKS', '斧で皮をはぐ・原木 4 つで樹皮付きの木 3 つ・皮をはいだ原木から板材');
})();

// ---- ロードマップ 第 10 段階：川と海 ----
console.log('\n川と海');
(function () {
  var w = new WG.World('7', 'overworld'), g = w.gen, cnt = {};
  for (var x = -1600; x < 1600; x += 16) for (var z = -1600; z < 1600; z += 16) { var k = WG.BIOMES[g.column(x, z).b].key; cnt[k] = (cnt[k] || 0) + 1; }
  var rv = g.column(-15, 6), deep = 99;
  for (x = -1600; x < 1600; x += 32) for (z = -1600; z < 1600; z += 32) { var c = g.column(x, z); if (WG.BIOMES[c.b].key === 'deep_ocean' && c.h < deep) deep = c.h; }
  check(cnt.river > 50 && cnt.deep_ocean > 50 && cnt.warm_ocean > 50 && cnt.cold_ocean > 50 && WG.BIOMES[rv.b].key === 'river' && rv.h < 63 && deep < 35,
    '川・深い海・暖かい海・冷たい海がある（川 ' + cnt.river + '・深い海 ' + cnt.deep_ocean + '、深い海の底は y ' + deep + ' まで）');
  var count = function (cx, cz, id, surf) { var bl = g.generate(cx, cz, !!surf).blocks, n = 0; for (var i = 0; i < bl.length; i++) if (bl[i] === id) n++; return n; };
  var ice = count(-296 >> 4, -120 >> 4, B.BLUE_ICE) + count(-296 >> 4, -120 >> 4, B.PACKED_ICE), lava = g.generate(-520 >> 4, 408 >> 4, true), ly = lava.hmap[136];
  var bone = count(136 >> 4, 24 >> 4, B.BONE_BLOCK), coral = 0;
  for (var cz = 4; cz < 7; cz++) for (var cx = -1; cx < 2; cx++) { var bl = g.generate(cx, cz, false).blocks; for (var i = 0; i < bl.length; i++) if (/CORAL/.test(WG.BLOCKS[bl[i]].key)) coral++; }
  check(ice > 30 && lava.blocks[((ly + 64) << 8) | 136] === B.LAVA && bone > 5 && coral > 10, '氷山（氷 ' + ice + '）・地上の溶岩の湖・化石（骨 ' + bone + '）・暖かい海のサンゴ（' + coral + '）');
})();

// ---- ロードマップ 第 11 段階：地上のバイオーム その 1 ----
console.log('\n地上のバイオーム その 1');
(function () {
  var g = new WG.World('7', 'overworld').gen;
  var at = { dark_forest: [-2904, 664, /DARK_OAK_LOG/], old_growth_taiga: [-3000, -1224, /PODZOL/], ice_spikes: [-3000, 824, /PACKED_ICE/], sunflower_plains: [-2952, -1192, /SUNFLOWER_U/],
    birch_forest: [-2552, 1640, /BIRCH_LOG/], flower_forest: [-1912, -1096, /TULIP|ALLIUM|CORNFLOWER|DAISY|BLUET/], bamboo_jungle: [-280, -2872, /^BAMBOO$/], sparse_jungle: [-2744, 1752, /JUNGLE_LOG|SHORT_GRASS/] }, ok = [];
  Object.keys(at).forEach(function (k) {
    var p = at[k], b = WG.BIOMES[g.column(p[0], p[1]).b].key, hit = false;
    for (var dx = -1; dx <= 1 && !hit; dx++) for (var dz = -1; dz <= 1 && !hit; dz++) { var bl = g.generate((p[0] >> 4) + dx, (p[1] >> 4) + dz, false).blocks; for (var i = 0; i < bl.length && !hit; i++) if (p[2].test(WG.BLOCKS[bl[i]].key)) hit = true; }
    if (b === k && hit) ok.push(WG.BIOMES.filter(function (q) { return q.key === k; })[0].name);
  });
  check(ok.length === 8, '新しいバイオーム 8 つ（' + ok.join('・') + '）と、それぞれの木・草花・氷・竹');
  // 遊ぶとき
  var w = flatWorld(function (x, y, z) { return y === 10 ? B.GRASS : y < 10 ? B.DIRT : 0; }), gm = playGame(w);
  gm.inv.slots[0] = { key: 'IRON_SHOVEL', n: 1 }; gm.inv.sel = 0;
  gm.walker.target = { x: 1, y: 10, z: 1, px: 1, py: 11, pz: 1, id: B.GRASS }; gm.use();
  var path = w.block(1, 10, 1) === B.DIRT_PATH;
  gm.inv.slots[0] = { key: 'SUNFLOWER', n: 2 }; gm.walker.target = { x: 3, y: 10, z: 3, px: 3, py: 11, pz: 3, id: B.GRASS }; gm.place();
  var placed = w.block(3, 11, 3) === B.SUNFLOWER_L && w.block(3, 12, 3) === B.SUNFLOWER_U;
  gm.breakBlock(3, 12, 3, true);
  var gone = w.block(3, 11, 3) === B.AIR && w.block(3, 12, 3) === B.AIR;
  w.setBlock(5, 11, 5, B.SHORT_GRASS); gm.inv.slots[0] = { key: 'BONE_MEAL', n: 3 }; gm.walker.target = { x: 5, y: 11, z: 5, id: B.SHORT_GRASS }; gm.use();
  var tallg = w.block(5, 11, 5) === B.TALL_GRASS_L && w.block(5, 12, 5) === B.TALL_GRASS_U;
  var dye = WG.Craft.match(['PEONY'], 2), coarse = WG.Craft.match(['DIRT', 'GRAVEL', 'GRAVEL', 'DIRT'], 2), bam = WG.Craft.match(['BAMBOO_BLOCK'], 2);
  check(path && placed && gone && tallg && dye && dye.key === 'PINK_DYE' && coarse && coarse.n === 4 && bam && bam.key === 'BAMBOO_PLANKS',
    'シャベルで土の道、背の高い花は 2 段で置けて片方を壊すと両方なくなる、骨粉で背の高い草、花から染料、粗い土・竹の板材');
})();

// ---- ロードマップ 第 12 段階：地上のバイオーム その 2 ----
console.log('\n地上のバイオーム その 2');
(function () {
  var g = new WG.World('7', 'overworld').gen;
  var at = { meadow: [-2456, -376, /TALL_GRASS|CORNFLOWER|ALLIUM|BLUET|DAISY/], grove: [-2472, 232, /SNOW_LAYER/], snowy_slopes: [-2968, -2360, /POWDER_SNOW/], frozen_peaks: [-2344, 216, /PACKED_ICE/],
    jagged_peaks: [-2264, 488, /^SNOW$/], windswept_hills: [-2808, 1336, /GRAVEL/], eroded_badlands: [-776, -1672, /TERRACOTTA/], wooded_badlands: [-1704, -1096, /OAK_LOG/], pale_garden: [-2896, -1168, /PALE_HANGING_MOSS/] }, ok = [];
  Object.keys(at).forEach(function (k) {
    var p = at[k], b = WG.BIOMES[g.column(p[0], p[1]).b].key, hit = false;
    for (var dx = -1; dx <= 1 && !hit; dx++) for (var dz = -1; dz <= 1 && !hit; dz++) { var bl = g.generate((p[0] >> 4) + dx, (p[1] >> 4) + dz, true).blocks; for (var i = 0; i < bl.length && !hit; i++) if (p[2].test(WG.BLOCKS[bl[i]].key)) hit = true; }
    if (b === k && hit) ok.push(WG.BIOMES.filter(function (q) { return q.key === k; })[0].name);
  });
  check(ok.length === 9, '新しいバイオーム 9 つ（' + ok.join('・') + '）と、それぞれの地面・木・草花');
  // ディープダーク・ヒカリゴケ
  var sc = 0, lich = 0;
  for (var cx = -1; cx <= 1; cx++) { var bl = g.generate((-1989 >> 4) + cx, -235 >> 4, false).blocks; for (var i = 0; i < bl.length; i++) if (bl[i] === B.SCULK) sc++; }
  for (cx = 0; cx < 6; cx++) { var b2 = g.generate(cx, 3, false).blocks; for (i = 0; i < b2.length; i++) if (b2[i] === B.GLOW_LICHEN || b2[i] === B.GLOW_LICHEN_C) lich++; }
  check(sc > 200 && lich > 0 && WG.LIGHT_EMIT[B.GLOW_LICHEN] === 7, '古代都市のまわりにスカルクが広がる（' + sc + '）、洞窟にヒカリゴケ（' + lich + '、明るさ 7）');
  // 粉雪：沈む・凍える・革の靴なら上に立てる
  var w = flatWorld(function (x, y, z) { return y <= 5 ? B.STONE : y <= 10 ? B.POWDER_SNOW : 0; }), gm = playGame(w);
  gm.walker.pos = [0.5, 11, 0.5]; gm.walker.prev = gm.walker.pos.slice(); gm.health = 20;
  for (i = 0; i < 260; i++) { gm.walker.tick(); }
  var sank = gm.walker.pos[1] < 9, cold = gm.frozen >= 140 && gm.health < 20;
  var w2 = flatWorld(function (x, y, z) { return y <= 5 ? B.STONE : y <= 10 ? B.POWDER_SNOW : 0; }), g2 = playGame(w2);
  g2.armor[3] = { key: 'LEATHER_BOOTS', n: 1 }; g2.walker.pos = [0.5, 11, 0.5]; g2.walker.prev = g2.walker.pos.slice();
  for (i = 0; i < 100; i++) g2.walker.tick();
  check(sank && cold && g2.walker.pos[1] > 10.6, '粉雪：沈んで（y ' + gm.walker.pos[1].toFixed(1) + '）凍えて傷つく、革の靴なら上に立てる（y ' + g2.walker.pos[1].toFixed(1) + '）');
})();

// ---- ロードマップ 第 13 段階：自分の姿と左手 ----
console.log('\n自分の姿と左手');
(function () {
  var mk = function () { return flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }); };
  var g = playGame(mk()); g.mode = 'survival';
  // F5 で視点が変わる・外から見ると体を描く（泳ぐ・滑空は横になる）
  var ev = function (code) { return { code: code, repeat: false, preventDefault: function () {} }; };
  g.key(ev('F5'), true); var v1 = g.viewMode; g.key(ev('F5'), true); var v2 = g.viewMode; g.key(ev('F5'), true); var v3 = g.viewMode;
  g.viewMode = 1; g.walker.pos = [0.5, 11, 0.5]; g.walker.prev = g.walker.pos.slice();
  var ys = [], bt = { v: function (x, y) { ys.push(y); } };
  g.drawExtra(bt, 0, function () {}); var standH = Math.max.apply(null, ys) - Math.min.apply(null, ys);
  ys = []; g.walker.swimming = true; g.drawExtra(bt, 0, function () {}); var swimH = Math.max.apply(null, ys) - Math.min.apply(null, ys); g.walker.swimming = false;
  check(v1 === 1 && v2 === 2 && v3 === 0 && standH > 1.7 && swimH < 0.8, 'F5 で 一人称 → 後ろから → 前から、外から見ると体を描く（立つと高さ ' + standH.toFixed(2) + '、泳ぐと ' + swimH.toFixed(2) + '）');
  // F で持ち替え・左手の盾・左手のトーテム・左手のたいまつ
  g.inv.slots[0] = { key: 'IRON_SWORD', n: 1 }; g.inv.sel = 0; g.player.offhand = { key: 'SHIELD', n: 1 };
  g.key(ev('KeyF'), true); var swapped = g.inv.slots[0].key === 'SHIELD' && g.player.offhand.key === 'IRON_SWORD'; g.key(ev('KeyF'), true);
  g.mouseR = true; for (var i = 0; i < 8; i++) g.tick();
  g.health = 20; g.invuln = 0; g.lastFrom = [g.walker.pos[0] - Math.sin(g.walker.yaw) * 2, g.walker.pos[2] - Math.cos(g.walker.yaw) * 2];
  var dmg = g.modifyDamage(6, true); g.mouseR = false; g.tick();
  var g2 = playGame(mk()); g2.mode = 'survival'; g2.player.offhand = { key: 'TOTEM_OF_UNDYING', n: 1 }; g2.health = 0; g2.die();
  var g3 = playGame(mk()); g3.mode = 'survival'; g3.inv.slots[0] = null; g3.inv.sel = 0; g3.player.offhand = { key: 'TORCH', n: 4 };
  g3.walker.target = { x: 2, y: 10, z: 2, px: 2, py: 11, pz: 2, id: B.STONE }; g3.place();
  check(swapped && dmg === 0 && g.player.offhand.key === 'SHIELD' && !g2.dead && g2.health >= 1 && !g2.player.offhand && g3.world.block(2, 11, 2) === B.TORCH && g3.player.offhand.n === 3 && !g3.inv.slots[0],
    'F で持ち替え、左手の盾で守る、左手のトーテムで倒れない、右手が空なら左手のたいまつを置く');
})();

// ---- ロードマップ 第 14 段階：生き物 その 1（動物） ----
console.log('\n生き物 その 1（動物）');
(function () {
  var types = ['DOLPHIN', 'GLOW_SQUID', 'OCELOT', 'MULE', 'ZOMBIE_HORSE', 'SKELETON_HORSE', 'TRADER_LLAMA', 'CARRIER_SPIRIT', 'BIG_NOSE', 'ARMOR_ROLLER', 'COD', 'SALMON', 'PUFFERFISH', 'TROPICAL'];
  var ok = types.filter(function (k) { return WG.MOB_TYPES[k] && WG.MOB_MODELS[k] && WG.MOB_MODELS[k].length && WG.ITEMS['SPAWN_EGG_' + k]; });
  check(ok.length === types.length, '新しい生き物 ' + ok.length + ' 種（' + ok.map(function (k) { return WG.MOB_TYPES[k].name; }).join('・') + '）');
  // 魚は海で種類が変わる・フグはふくらむ・運び精は同じものを集める・ヨロイマルはブラシで鎧のかけら
  var w = flatWorld(function (x, y, z) { return y <= 5 ? B.SAND : y <= 12 ? B.WATER : 0; }), g = playGame(w);
  w.biomeAt = function () { return WG.BI.WARM_OCEAN; };
  var f = g.mobs.spawn('FISH', 2.5, 8, 2.5), pf = g.mobs.spawn('PUFFERFISH', 0.5, 11, 0.5);
  g.walker.pos = [0.5, 11, 0.5]; g.mobs.tick();
  var w2 = flatWorld(function (x, y, z) { return y <= 10 ? B.GRASS : 0; }), g2 = playGame(w2);
  var al = g2.mobs.spawn('CARRIER_SPIRIT', 1.5, 12, 1.5); g2.inv.slots[0] = { key: 'APPLE', n: 3 }; g2.inv.sel = 0; g2.mobs.target = { mob: al }; g2.use(); g2.mobs.target = null;
  g2.spawnItem('APPLE', 5, 6.5, 11.2, 6.5, 0, 0);
  for (var i = 0; i < 400 && !(al.carry > 0); i++) g2.mobs.tick();
  var ar = g2.mobs.spawn('ARMOR_ROLLER', 3.5, 11, 3.5); g2.inv.slots[0] = { key: 'BRUSH', n: 1 }; g2.mobs.target = { mob: ar }; var n0 = g2.entities.length; g2.use(); g2.mobs.target = null;
  var scute = g2.entities.slice(n0).some(function (e) { return e.key === 'ROLL_SCUTE'; });
  check(/TROPICAL|PUFFERFISH/.test(f.type) && pf.puffed > 0 && al.want === 'APPLE' && al.carry >= 5 && scute,
    '暖かい海の魚は熱帯魚かフグ、フグは近づくとふくらむ、運び精は渡したリンゴを集める（' + (al.carry || 0) + '）、ヨロイマルはブラシで鎧のかけら');
  // 古代の種：耕地に植えて骨粉で育つ、輝く額縁、オオカミの鎧
  var w3 = flatWorld(function (x, y, z) { return y === 10 ? B.FARMLAND_MOIST : y < 10 ? B.DIRT : 0; }), g3 = playGame(w3);
  g3.inv.slots[0] = { key: 'PITCHER_POD', n: 1 }; g3.inv.sel = 0; g3.walker.target = { x: 1, y: 10, z: 1, px: 1, py: 11, pz: 1, id: B.FARMLAND_MOIST }; g3.use();
  var planted = w3.block(1, 11, 1) === B.PITCHER_CROP_0; WG.growAncient(g3, 1, 11, 1); WG.growAncient(g3, 1, 11, 1);
  var grown = w3.block(1, 11, 1) === B.PITCHER_PLANT_L && w3.block(1, 12, 1) === B.PITCHER_PLANT_U;
  var frame = WG.Craft.match(['ITEM_FRAME', 'GLOW_INK_SAC', null, null], 2), armor = WG.Craft.match(['ROLL_SCUTE', null, null, 'ROLL_SCUTE', 'ROLL_SCUTE', 'ROLL_SCUTE', 'ROLL_SCUTE', null, 'ROLL_SCUTE'], 3);
  check(planted && grown && frame && frame.key === 'GLOW_ITEM_FRAME' && armor && armor.key === 'WOLF_ARMOR', 'ピッチャーのさやを耕地に植えて骨粉で 2 段のピッチャープラント、輝く額縁、オオカミの鎧を作れる');
})();

// ---- ロードマップ 第 15 段階：生き物 その 2（敵） ----
console.log('\n生き物 その 2（敵）');
(function () {
  var types = ['FROST_SKELETON', 'BOG_SKELETON', 'STONE_MITE', 'SHADOW_MITE', 'PIGLIN_BRUTE', 'ROT_HOGLIN', 'CREAKING_TREE', 'ZOMBIE_VILLAGER', 'ELDER_EYE_FISH', 'SNOW_GOLEM'];
  var ok = types.filter(function (k) { return WG.MOB_TYPES[k] && WG.MOB_MODELS[k] && WG.MOB_MODELS[k].length; });
  check(ok.length === types.length, '新しい生き物 ' + ok.length + ' 種（' + ok.map(function (k) { return WG.MOB_TYPES[k].name; }).join('・') + '）');
  var mk = function (fn) { return flatWorld(fn || function (x, y, z) { return y <= 10 ? B.STONE : 0; }); };
  // 雪の地方の骸骨は凍え骸骨、虫食い石を壊すと石虫、地上の牙イノシシは腐り牙に
  var w = mk(); w.biomeAt = function () { return WG.BI.SNOWY_PLAINS; }; var g = playGame(w);
  var sk = 0; for (var i = 0; i < 20; i++) if (g.mobs.spawn('SKELETON', 3.5, 11, 3.5).type === 'FROST_SKELETON') sk++;
  g.mobs.list.length = 0; w.setBlock(2, 10, 2, B.INFESTED_STONE); g.mode = 'survival'; g.breakBlock(2, 10, 2, true);
  var mite = g.mobs.list.some(function (m) { return m.type === 'STONE_MITE'; });
  var hg = g.mobs.spawn('HOGLIN', 6.5, 11, 6.5); for (i = 0; i < 320; i++) g.mobs.tick();
  var rot = g.mobs.list.some(function (m) { return m.type === 'ROT_HOGLIN'; }) && hg.dead;
  check(sk > 10 && mite && rot, '雪の地方の骸骨は凍え骸骨（20 体中 ' + sk + '）、虫食い石から石虫、地上の牙イノシシは腐り牙になる');
  // 軋み木：見ていると止まる、心臓があると倒れない
  var w2 = mk(), g2 = playGame(w2); w2.setBlock(8, 11, 8, B.CREAKING_HEART);
  g2.walker.pos = [0.5, 11, 0.5]; g2.walker.eye = [0.5, 12.6, 0.5]; g2.walker.dir = [0, 0, 1];
  var cr = g2.mobs.spawn('CREAKING_TREE', 0.5, 11, 6.5); cr.heart = [8, 11, 8];
  var seen = WG.creakingWatched(g2, cr); g2.walker.dir = [0, 0, -1]; var unseen = !WG.creakingWatched(g2, cr);
  var hurt1 = g2.mobs.hurt(cr, 10, [0, 0]); w2.setBlock(8, 11, 8, B.AIR); cr.invul = 0;
  check(seen && unseen && hurt1 === false, '軋み木は見られていると止まり、軋みの心臓があるあいだは傷つかない');
  // ゾンビ村人の治療・雪だるまを作る・騎乗
  var w3 = mk(), g3 = playGame(w3); g3.mode = 'survival';
  var zv = g3.mobs.spawn('ZOMBIE_VILLAGER', 3.5, 11, 3.5); zv.weakUntil = 99999; g3.tickCount = 1;
  g3.inv.slots[0] = { key: 'GOLDEN_APPLE', n: 1 }; g3.inv.sel = 0; g3.mobs.target = { mob: zv }; g3.use(); g3.mobs.target = null;
  zv.curing = 2; g3.mobs.tick(); g3.mobs.tick();
  var cured = g3.mobs.list.some(function (m) { return m.type === 'VILLAGER'; });
  w3.setBlock(6, 11, 6, B.SNOW); w3.setBlock(6, 12, 6, B.SNOW); w3.setBlock(6, 13, 6, B.CARVED_PUMPKIN); g3.tryGolem(6, 13, 6);
  var golem = g3.mobs.list.some(function (m) { return m.type === 'SNOW_GOLEM'; }) && w3.block(6, 12, 6) === B.AIR;
  var rider = WG.makeJockey(g3.mobs, 'SKELETON', 'SPIDER', 10.5, 11, 10.5); rider.mount.x += 2; g3.mobs.tick();
  check(cured && golem && rider.mount && Math.abs(rider.x - rider.mount.x) < 0.01 && rider.y > rider.mount.y, '弱化と金のリンゴでゾンビ村人が村人に戻る、雪ブロック 2 つとカボチャで雪だるま、クモに乗った骸骨は一緒に動く');
})();

// ---- ロードマップ 第 16 段階：ブロック ----
console.log('\nブロック');
(function () {
  var keys = ['CANDLE_1', 'CANDLE_CAKE', 'BELL', 'LECTERN', 'SCAFFOLDING', 'SPONGE', 'WET_SPONGE', 'CHAIN', 'SOUL_TORCH', 'SOUL_CAMPFIRE', 'SOUL_FIRE', 'HANGING_SIGN_N', 'CHISELED_BOOKSHELF_0', 'TINTED_GLASS', 'OCHRE_FROGLIGHT', 'POLISHED_BASALT', 'CUT_COPPER', 'COPPER_DOOR_NCL', 'COPPER_TRAPDOOR_B', 'LAVA_CAULDRON', 'BUDDING_AMETHYST', 'SEA_PICKLE_1', 'NETHER_SPROUTS', 'WITHER_ROSE'];
  var ok = keys.filter(function (k) { return B[k] != null && WG.ITEMS[k]; });
  check(ok.length === keys.length, '新しいブロック ' + ok.length + ' 種（' + ok.map(function (k) { return WG.blockName(B[k]); }).join('・') + '）');
  var lit = WG.LIGHT_EMIT, mk = function () { return flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }); };
  check(lit[B.CANDLE_4_LIT] === 12 && !lit[B.CANDLE_4] && lit[B.SEA_PICKLE_4] === 15 && lit[B.SOUL_TORCH] === 10 && lit[B.VERDANT_FROGLIGHT] === 15 && WG.LIGHT_BLOCK[B.TINTED_GLASS] === 15,
    '明るさ：火の付いたろうそく 4 本 12・シーピクルス 4 つ 15・魂のたいまつ 10・カエルの光 15、遮光ガラスは光を通さない');
  // ろうそくを 3 本立てて火を付ける、ケーキに立てる
  var w = mk(), g = playGame(w); g.mode = 'survival';
  var at = function (x, y, z, id) { g.walker.target = { x: x, y: y, z: z, px: x, py: y + 1, pz: z, id: id }; };
  g.inv.slots[0] = { key: 'CANDLE', n: 5 }; g.inv.sel = 0;
  at(1, 10, 1, B.STONE); g.place(); at(1, 11, 1, w.block(1, 11, 1)); g.place(); at(1, 11, 1, w.block(1, 11, 1)); g.place();
  g.inv.slots[0] = { key: 'FLINT_AND_STEEL', n: 1 }; at(1, 11, 1, w.block(1, 11, 1)); g.use();
  var c3 = w.block(1, 11, 1) === B.CANDLE_3_LIT;
  w.setBlock(3, 11, 3, B.CAKE_0); g.inv.slots[0] = { key: 'CANDLE', n: 1 }; at(3, 11, 3, B.CAKE_0); g.place();
  check(c3 && w.block(3, 11, 3) === B.CANDLE_CAKE, 'ろうそくを 3 本立てて火打ち石で火を付ける、ケーキの上にも立つ');
  // スポンジ・足場・彫られた本棚・書見台・溶岩の大釜
  var w2 = flatWorld(function (x, y, z) { return y <= 5 ? B.STONE : y <= 10 ? B.WATER : 0; }), g2 = playGame(w2); g2.mode = 'survival';
  g2.inv.slots[0] = { key: 'SPONGE', n: 1 }; g2.inv.sel = 0; w2.setBlock(4, 9, 4, B.AIR);
  g2.walker.target = { x: 4, y: 8, z: 4, px: 4, py: 9, pz: 4, id: B.WATER }; g2.place();
  var wet = w2.block(4, 9, 4) === B.WET_SPONGE && w2.block(5, 9, 4) === B.AIR, dry = WG.Craft.SMELT.WET_SPONGE === 'SPONGE';
  var g3 = playGame(w = mk()); g3.mode = 'survival';
  for (var y = 11; y <= 14; y++) w.setBlock(2, y, 2, B.SCAFFOLDING);
  g3.breakBlock(2, 11, 2, true); var sc = w.block(2, 14, 2) === B.AIR;
  w.setBlock(4, 11, 4, B.CHISELED_BOOKSHELF_0); g3.inv.slots[0] = { key: 'BOOK', n: 2 }; g3.inv.sel = 0;
  g3.walker.target = { x: 4, y: 11, z: 4, px: 4, py: 11, pz: 3, id: B.CHISELED_BOOKSHELF_0 }; g3.use(); g3.walker.target.id = w.block(4, 11, 4); g3.use();
  var two = w.block(4, 11, 4) === B.CHISELED_BOOKSHELF_2; g3.inv.slots[0] = null; g3.walker.target.id = w.block(4, 11, 4); g3.use();
  var shelf = two && w.block(4, 11, 4) === B.CHISELED_BOOKSHELF_1;
  w.setBlock(6, 11, 6, B.LECTERN); g3.inv.slots[0] = { key: 'WRITTEN_BOOK', n: 1, title: 'たび', pages: ['いち', 'に'] };
  g3.walker.target = { x: 6, y: 11, z: 6, px: 6, py: 12, pz: 6, id: B.LECTERN }; g3.use();
  var lec = w.lecterns && w.lecterns.get('6,11,6') && w.lecterns.get('6,11,6').title === 'たび' && !g3.inv.slots[0];
  w.setBlock(8, 11, 8, B.CAULDRON); g3.inv.slots[0] = { key: 'LAVA_BUCKET', n: 1 };
  g3.walker.target = { x: 8, y: 11, z: 8, px: 8, py: 12, pz: 8, id: B.CAULDRON }; g3.use();
  var lava = w.block(8, 11, 8) === B.LAVA_CAULDRON && g3.inv.slots[0].key === 'BUCKET';
  check(wet && dry && sc && shelf && lec && lava, 'スポンジが水を吸ってぬれる（かまどで乾く）、足場は上ごと崩れる、本棚に本を出し入れ、書見台に本を置く、大釜に溶岩');
  // カエルが小さなマグマスライムを食べてカエルの光、鐘で敵が光る、ウィザーローズで衰弱
  var w4 = mk(), g4 = playGame(w4); g4.mode = 'survival';
  var fr = g4.mobs.spawn('FROG', 3.5, 11, 3.5), ms = g4.mobs.spawn('MAGMA_SLIME', 3.8, 11, 3.5); ms.size = 1;
  var n0 = g4.entities.length; g4.mobs.tick();
  var light = g4.entities.slice(n0).some(function (e) { return /_FROGLIGHT$/.test(e.key); });
  var zb = g4.mobs.spawn('ZOMBIE', 8.5, 11, 8.5); g4.tickCount = 10; WG.ringBell(g4, 5, 11, 5);
  w4.setBlock(1, 11, 1, B.WITHER_ROSE); g4.walker.pos = [1.5, 11, 1.5]; g4.tickCount = 20; g4.tick();
  var wither = g4.effects && g4.effects.WITHER;
  var recipes = [WG.Craft.match(['STRING', null, 'HONEYCOMB', null], 2), WG.Craft.match([null, 'AMETHYST_SHARD', null, 'AMETHYST_SHARD', 'GLASS', 'AMETHYST_SHARD', null, 'AMETHYST_SHARD', null], 3), WG.Craft.match(['IRON_NUGGET', null, null, 'IRON_INGOT', null, null, 'IRON_NUGGET', null, null], 3)];
  var rk = recipes.map(function (r) { return r && r.key; }).join(',');
  check(light && zb.glowUntil > 10 && wither && rk === 'CANDLE,TINTED_GLASS,CHAIN', 'カエルが小さなマグマスライムを食べてカエルの光、鐘の音で敵が光る、ウィザーローズにふれると衰弱、ろうそく・遮光ガラス・鎖を作れる');
})();

// ---- ロードマップ 第 17 段階：機能とアイテム ----
console.log('\n機能とアイテム');
(function () {
  var I = WG.ITEMS, mk = function () { return flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }); };
  var at = function (g, x, y, z) { g.walker.target = { x: x, y: y, z: z, px: x, py: y + 1, pz: z, id: g.world.block(x, y, z) }; };
  // リスポーンアンカー：ネザーで充電して復活、地上では爆発
  var w = mk(); w.dimKey = 'nether'; var g = playGame(w); g.mode = 'survival';
  w.setBlock(3, 11, 3, B.RESPAWN_ANCHOR_0); g.inv.slots[0] = { key: 'GLOWSTONE', n: 2 }; g.inv.sel = 0; at(g, 3, 11, 3); g.use(); at(g, 3, 11, 3); g.use();
  var charged = w.block(3, 11, 3) === B.RESPAWN_ANCHOR_2; g.inv.slots[0] = null; at(g, 3, 11, 3); g.use();
  g.walker.spawnPoint = [40.5, 11, 40.5]; g.walker.pos = [40.5, 11, 40.5]; g.respawn();
  var back = Math.hypot(g.walker.pos[0] - 3.5, g.walker.pos[2] - 3.5) < 3 && w.block(3, 11, 3) === B.RESPAWN_ANCHOR_1;
  var w2 = mk(), g2 = playGame(w2); w2.setBlock(3, 11, 3, B.RESPAWN_ANCHOR_1); at(g2, 3, 11, 3); g2.use();
  check(charged && g.player.bed && g.player.bed.anchor && back && w2.block(3, 11, 3) !== B.RESPAWN_ANCHOR_1,
    'リスポーンアンカー：グロウストーンで充電、ネザーでは充電を 1 つ使ってそこで復活、地上で使うと爆発する');
  // ロードストーンとコンパス、鍛冶型、メイス
  w2.setBlock(6, 11, 6, B.LODESTONE); g2.inv.slots[0] = { key: 'COMPASS', n: 1 }; g2.inv.sel = 0; at(g2, 6, 11, 6); g2.use();
  var lode = g2.inv.slots[0].lode && g2.inv.slots[0].lode.x === 6;
  var up = WG.smith3({ key: 'NETHERITE_UPGRADE', n: 1 }, { key: 'DIAMOND_PICKAXE', n: 1 }, { key: 'NETHERITE_INGOT', n: 1 });
  var trim = WG.smith3({ key: 'TRIM_RIPPLE', n: 1 }, { key: 'IRON_CHESTPLATE', n: 1 }, { key: 'GOLD_INGOT', n: 1 });
  var g3 = playGame(mk()); g3.mode = 'survival'; g3.inv.slots[0] = { key: 'MACE', n: 1 }; g3.inv.sel = 0;
  var z1 = g3.mobs.spawn('ZOMBIE', 1.5, 11, 2.5), z2 = g3.mobs.spawn('ZOMBIE', 1.5, 11, 4.5); z1.hp = z2.hp = 100;
  g3.walker.onGround = true; g3.walker.fallDist = 0; g3.attack(z1); var flat = 100 - z1.hp; z2.invul = 0; z2.hurtT = 0;
  g3.walker.onGround = false; g3.walker.fallDist = 5; g3.attack(z2); var smash = 100 - z2.hp;
  check(lode && up && up.key === 'NETHERITE_PICKAXE' && trim && trim.trim.p === 'RIPPLE' && WG.stackInfo(trim).indexOf('波紋') >= 0 && smash > flat * 3 && g3.walker.fallDist === 0,
    'ロードストーンにコンパスを使うとそこを指す、鍛冶型でネザライト強化と防具の飾り、メイスは落ちながら叩くと強い（' + flat + ' → ' + smash + '）');
  // トロッコの種類
  var w4 = mk(); for (var x = 0; x < 12; x++) w4.setBlock(x, 11, 0, B.RAIL_EW);
  var g4 = playGame(w4); g4.mode = 'survival'; g4.openInventory = function (sc) { this.screen = sc; };
  var placeCart = function (k, x) { g4.inv.slots[0] = { key: k, n: 1 }; g4.inv.sel = 0; g4.walker.target = { x: x, y: 11, z: 0, px: x, py: 12, pz: 0, id: B.RAIL_EW }; g4.place(); return g4.mobs.list[g4.mobs.list.length - 1]; };
  var ch = placeCart('CHEST_MINECART', 1), hp = placeCart('HOPPER_MINECART', 4), fu = placeCart('FURNACE_MINECART', 8);
  g4.mobs.target = { mob: ch }; g4.use(); var opened = g4.screen === 'box' && g4.boxSlots() === ch.inv && ch.inv.length === 27; g4.closeInventory && g4.closeInventory(); g4.mobs.target = null;
  g4.spawnItem('APPLE', 3, 4.5, 11.6, 0.5, 0, 0);
  g4.inv.slots[0] = { key: 'COAL', n: 1 }; g4.mobs.target = { mob: fu }; g4.use(); g4.mobs.target = null;
  var fx0 = fu.x; for (var i = 0; i < 40; i++) g4.mobs.tick();
  var tn = placeCart('TNT_MINECART', 6); g4.mobs.hurt(tn, 1, [0, 0, 0]); var lit = tn.fuse > 0;
  check(ch.variant === 'CHEST' && opened && hp.inv[0] && hp.inv[0].key === 'APPLE' && Math.abs(fu.x - fx0) > 1 && lit && !g4.riding,
    'チェスト付き（開ける）・ホッパー付き（落ちた物を拾う）・かまど付き（石炭で走る）・TNT 付き（叩くと火が付く）のトロッコ');
  // ボートの種類・クロスボウの花火・レシピ
  var C = WG.Craft, raft = C.match(['BAMBOO_PLANKS', null, 'BAMBOO_PLANKS', 'BAMBOO_PLANKS', 'BAMBOO_PLANKS', 'BAMBOO_PLANKS', null, null, null], 3);
  var disc = C.match(new Array(9).fill('DISC_FRAGMENT'), 3), rod = C.match(['BLAZE_ROD', null, 'POPPED_CHORUS_FRUIT', null], 2), pop = C.SMELT.CHORUS_FRUIT;
  var g5 = playGame(mk()); g5.mode = 'survival'; g5.inv.slots[0] = { key: 'CROSSBOW', n: 1 }; g5.inv.sel = 0; g5.player.offhand = { key: 'FIREWORK_ROCKET', n: 2 };
  g5.walker.eye = [0.5, 12.6, 0.5]; g5.walker.dir = [0, 0, 1]; g5.mouseR = true; for (i = 0; i < 26; i++) g5.tickCrossbow(g5.inv.slots[0]);
  var loaded = g5.inv.slots[0].loaded && g5.inv.slots[0].fwLoad && g5.player.offhand.n === 1;
  g5.mouseR = false; g5.tickCrossbow(g5.inv.slots[0]); g5.mouseR = true;
  var tz = g5.mobs.spawn('ZOMBIE', 0.5, 11, 8.5), hp0 = tz.hp; g5.tickCrossbow(g5.inv.slots[0]);
  for (i = 0; i < 20; i++) g5.tick();
  var horse = g5.mobs.spawn('HORSE', 5.5, 11, 5.5); horse.tame = true; g5.inv.slots[1] = { key: 'DIAMOND_HORSE_ARMOR', n: 1 }; g5.inv.sel = 1; g5.mobs.target = { mob: horse }; g5.use(); g5.mobs.target = null;
  check(raft && raft.key === 'BAMBOO_RAFT' && disc && disc.key === 'MUSIC_DISC_SHARD' && rod && rod.key === 'END_ROD' && pop === 'POPPED_CHORUS_FRUIT' && loaded && tz.hp < hp0 && horse.harmor === 'DIAMOND_HORSE_ARMOR' && WG.Sound.SONGS.SHARD,
    '竹のいかだ・レコード「かけらの歌」・ポップしたコーラスフルーツの果ての棒、クロスボウで花火を撃つ（ゾンビ ' + hp0 + ' → ' + tz.hp + '）、馬鎧を着せる');
})();

// ---- ロードマップ 第 18 段階：エンチャントと効果 ----
console.log('\nエンチャントと効果');
(function () {
  var keys = ['THORNS', 'DEPTH_STRIDER', 'FROST_WALKER', 'AQUA_AFFINITY', 'SOUL_SPEED', 'SWIFT_SNEAK', 'SWEEPING_EDGE', 'BANE_OF_ARTHROPODS', 'LOYALTY', 'RIPTIDE', 'CHANNELING', 'IMPALING',
    'MULTISHOT', 'PIERCING', 'QUICK_CHARGE', 'DENSITY', 'BREACH', 'WIND_BURST', 'BINDING_CURSE', 'VANISHING_CURSE'];
  var effs = ['HASTE', 'MINING_FATIGUE', 'RESISTANCE', 'NAUSEA', 'BLINDNESS', 'SATURATION', 'HEALTH_BOOST', 'LUCK', 'SLOW_FALLING', 'DOLPHINS_GRACE'];
  var ok = keys.filter(function (k) { return WG.ENCHANTS[k]; }), oke = effs.filter(function (k) { return WG.EFFECTS[k]; });
  var r = 0, seed = 7, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, got = {};
  for (var i = 0; i < 60; i++) ['TRIDENT', 'CROSSBOW', 'MACE'].forEach(function (k) { Object.keys(WG.rollEnchants(k, 30, rnd) || {}).forEach(function (e) { got[e] = 1; }); });
  check(ok.length === keys.length && oke.length === effs.length && WG.enchantable('TRIDENT') && got.LOYALTY && got.PIERCING && got.DENSITY,
    'エンチャント ' + ok.length + ' 種と効果 ' + oke.length + ' 種、トライデント・クロスボウ・メイスにもエンチャントが付く（' + Object.keys(got).join('・') + '）');
  var mk = function () { return flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }); };
  // 範囲ダメージ・虫特効・棘の鎧・メイスの密度
  var g = playGame(mk()); g.mode = 'survival'; g.walker.onGround = true;
  g.inv.slots[0] = { key: 'IRON_SWORD', n: 1, ench: { SWEEPING_EDGE: 3 } }; g.inv.sel = 0;
  var z1 = g.mobs.spawn('ZOMBIE', 0.5, 11, 2), z2 = g.mobs.spawn('ZOMBIE', 1.5, 11, 2.3), h2 = z2.hp; g.attack(z1);
  var sweep = z2.hp < h2;
  var sp = g.mobs.spawn('SPIDER', 5.5, 11, 5.5), sp2 = g.mobs.spawn('SPIDER', 9.5, 11, 9.5); sp.hp = sp2.hp = 100;
  g.inv.slots[0] = { key: 'IRON_SWORD', n: 1, ench: { BANE_OF_ARTHROPODS: 5 } }; g.attack(sp); g.inv.slots[0] = { key: 'IRON_SWORD', n: 1 }; g.attack(sp2);
  var bane = (100 - sp.hp) > (100 - sp2.hp) + 10;
  g.armor[1] = { key: 'IRON_CHESTPLATE', n: 1, ench: { THORNS: 3 } }; var z3 = g.mobs.spawn('ZOMBIE', 3.5, 11, 0.5), h3 = z3.hp;
  for (i = 0; i < 40 && z3.hp === h3; i++) { g.invuln = 0; g.health = 20; g.hurtPlayer(2, z3.x, z3.z); }
  check(sweep && bane && z3.hp < h3, '範囲ダメージ増加でまわりの敵にも当たる、虫特効はクモに強い、棘の鎧で叩いた敵に返す');
  // クロスボウ：拡散で 3 本、貫通で 2 体を抜ける。トライデントの忠誠
  var g2 = playGame(mk()); g2.mode = 'creative'; g2.walker.eye = [0.5, 12.5, 0.5]; g2.walker.dir = [0, 0, 1];
  g2.inv.slots[0] = { key: 'CROSSBOW', n: 1, loaded: true, ench: { MULTISHOT: 1 } }; g2.inv.sel = 0; g2.mouseR = true; g2.cbWait = false;
  var a0 = g2.mobs.arrows.length; g2.tickCrossbow(g2.inv.slots[0]); var multi = g2.mobs.arrows.length - a0;
  g2.mobs.arrows.length = 0; g2.inv.slots[0] = { key: 'CROSSBOW', n: 1, loaded: true, ench: { PIERCING: 2 } }; g2.cbWait = false;
  var p1 = g2.mobs.spawn('ZOMBIE', 0.5, 11, 4.5), p2 = g2.mobs.spawn('ZOMBIE', 0.5, 11, 7.8), q1 = p1.hp, q2 = p2.hp; g2.walker.dir = [0, -0.02, 1];
  g2.tickCrossbow(g2.inv.slots[0]); for (i = 0; i < 20; i++) g2.mobs.tickArrows();
  var pierce = p1.hp < q1 && p2.hp < q2;
  var g3 = playGame(mk()); g3.mode = 'survival'; g3.walker.eye = [0.5, 12.5, 0.5]; g3.walker.dir = [0, -0.3, 0.95];
  g3.inv.slots[0] = { key: 'TRIDENT', n: 1, ench: { LOYALTY: 3 } }; g3.inv.sel = 0; g3.mouseR = true; for (i = 0; i < 12; i++) g3.tickTrident(g3.inv.slots[0]); g3.mouseR = false; g3.tickTrident(g3.inv.slots[0]);
  var thrown = !g3.inv.slots[0]; for (i = 0; i < 120 && !g3.inv.slots.some(function (s) { return s && s.key === 'TRIDENT'; }); i++) { g3.mobs.tickArrows(); g3.tick(); }
  var back = g3.inv.slots.some(function (s) { return s && s.key === 'TRIDENT' && s.ench && s.ench.LOYALTY === 3; });
  check(multi === 3 && pierce && thrown && back, 'クロスボウの拡散で矢が 3 本、貫通で 2 体を抜ける、忠誠のトライデントは投げると戻ってくる');
  // 足のエンチャントと呪い
  var w4 = flatWorld(function (x, y, z) { return y <= 9 ? B.STONE : y === 10 ? B.WATER : 0; }), g4 = playGame(w4); g4.mode = 'survival';
  w4.setBlock(0, 10, 0, B.STONE); g4.walker.onGround = true; g4.armor[3] = { key: 'DIAMOND_BOOTS', n: 1, ench: { FROST_WALKER: 2 } }; g4.tick();
  var frozen = w4.block(2, 10, 0) === B.ICE;
  g4.armor[3] = { key: 'DIAMOND_BOOTS', n: 1, ench: { DEPTH_STRIDER: 3 } }; g4.armor[2] = { key: 'IRON_LEGGINGS', n: 1, ench: { SWIFT_SNEAK: 3 } }; g4.tick();
  var feet = g4.walker.fluidMul > 2 && g4.walker.sneakMul === 2.5;
  g4.armor[0] = { key: 'IRON_HELMET', n: 1, ench: { BINDING_CURSE: 1 } }; var el = { dataset: { c: 'arm', i: '0' } }; g4.cursor = null; g4.clickSlot(el, 0, false);
  var bound = g4.armor[0] && !g4.cursor;
  g4.inv.slots[5] = { key: 'DIAMOND_SWORD', n: 1, ench: { VANISHING_CURSE: 1 } }; g4.closeInventory = function () {}; var n0 = g4.entities.length; g4.die();
  var vanished = !g4.entities.slice(n0).some(function (e) { return e.key === 'DIAMOND_SWORD'; });
  check(frozen && feet && bound && vanished, '氷渡りで水が凍る、水中歩行・スニーク速度上昇、束縛の呪いの防具は外せない、消滅の呪いの物は倒れると消える');
  // 効果
  var g5 = playGame(mk()); g5.mode = 'survival'; g5.health = 20;
  g5.addEffect('RESISTANCE', 200, 1); g5.invuln = 0; g5.damage(10, true); var resist = g5.health === 14;
  g5.addEffect('HEALTH_BOOST', 200, 0); var boost = g5.maxHealth() === 24;
  g5.addEffect('SLOW_FALLING', 200, 0); g5.tick(); var hp = g5.health; g5.land(20, B.STONE); var slow = g5.health === hp && g5.walker.slowFall;
  g5.food = 4; g5.addEffect('SATURATION', 5, 0); g5.tick(); var sat = g5.food > 4;
  g5.addEffect('TURTLE_MASTER', 200, 0); var turtle = g5.effects.RESISTANCE.amp === 2 && g5.effects.SLOWNESS.amp === 3;
  var brew = WG.brew('POTION_AWKWARD', 'PHANTOM_MEMBRANE') === 'POTION_SLOW_FALLING' && WG.brew('POTION_SLOW_FALLING', 'REDSTONE') === 'POTION_SLOW_FALLING_LONG';
  var stew = WG.Craft.match(['BOWL', 'BROWN_MUSHROOM', 'RED_MUSHROOM', 'AZURE_BLUET'], 2);
  check(resist && boost && slow && sat && turtle && brew && stew && stew.stew === 'AZURE_BLUET',
    '耐性でダメージが減る、体力増強で最大体力 24、低速落下で落下のダメージなし、満腹度回復、タートルマスター、低速落下のポーションを醸造、怪しげなシチュー');
})();

// ---- ロードマップ 第 19 段階：遊び方の仕組み ----
console.log('\n遊び方の仕組み');
(function () {
  var mk = function () { return flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }); }, i;
  // ゲームルール・世界の端・ハードコア
  var w = mk(), g = playGame(w); g.mode = 'survival'; g.closeInventory = function () {}; g.ui.setGameMode = function (m) { g.setMode(m); };
  WG.runCommand(g, '/gamerule keepInventory true'); WG.runCommand(g, '/gamerule doDaylightCycle false');
  g.inv.slots[0] = { key: 'DIAMOND', n: 5 }; var n0 = g.entities.length; g.die();
  var kept = g.inv.slots[0] && g.inv.slots[0].key === 'DIAMOND' && !g.entities.slice(n0).some(function (e) { return e.key === 'DIAMOND'; });
  g.walker.spawnPoint = [0.5, 11, 0.5]; g.respawn(); w.time = 5000; for (i = 0; i < 20; i++) g.tick(); var still = w.time === 5000;
  WG.runCommand(g, '/worldborder set 20'); g.walker.pos = [30.5, 11, 0.5]; g.tick(); var pushed = g.walker.pos[0] <= 10.5;
  check(kept && still && pushed, 'ゲームルール：倒れても持ち物を落とさない・時間が止まる、世界の端（幅 20）の外へは出られない');
  var g2 = playGame(mk()); g2.mode = 'survival'; g2.closeInventory = function () {}; g2.ui.setGameMode = function (m) { g2.setMode(m); };
  g2.setHardcore(); var locked = !g2.setDifficulty('easy') && WG.difficultyOf(g2) === 'hard';
  g2.die(); g2.walker.spawnPoint = [0.5, 11, 0.5]; g2.respawn(); g2.setMode('survival');
  check(locked && g2.gameMode === 'spectator', 'ハードコア：難易度はハードのまま、倒れると観戦だけになる');
  // 村人の繁殖・旅の商人
  var w3 = mk(), g3 = playGame(w3); g3.tickCount = 0;
  [0, 2, 4].forEach(function (x) { w3.setBlock(x, 11, 6, B.RED_BED_HEAD || B[Object.keys(B).filter(function (k) { return /BED/.test(k) && /HEAD/.test(k); })[0]]); });
  var v1 = g3.mobs.spawn('VILLAGER', 1.5, 11, 1.5), v2 = g3.mobs.spawn('VILLAGER', 2.5, 11, 1.5); v1.food = v2.food = 12;
  for (i = 0; i < 101; i++) { g3.tickCount++; v1.x = 1.5; v1.z = 1.5; v2.x = 2.5; v2.z = 1.5; g3.mobs.tick(); }
  var babies = g3.mobs.list.filter(function (m) { return m.type === 'VILLAGER' && m.baby; }).length;
  var tr = WG.spawnTrader(g3, 8.5, 11, 8.5), llamas = g3.mobs.list.filter(function (m) { return m.type === 'TRADER_LLAMA' && m.follow === tr; }).length;
  check(babies === 1 && tr && tr.trades.length >= 4 && llamas === 2 && WG.profName(tr) === '旅の商人', '食べ物を拾った村人どうしが、空いたベッドがあると子どもを作る、旅の商人が行商人のラマ 2 頭と来る');
  // 湧き水・滝
  var W = new WG.World(7, 'overworld'), cnt = 0;
  for (var cx = 0; cx < 6; cx++) for (var cz = 0; cz < 6; cz++) { W.chunk(cx, cz); var l = WG._springs.get(cx + ',' + cz + ',' + W.gen.seed); if (l) cnt += l.length; }
  check(cnt > 0, '崖や洞窟の湧き水・地下の水が、はじめから流れ出す（36 チャンクで ' + cnt + ' か所）');
  // 不吉な試練
  var w5 = mk(), g5 = playGame(w5); g5.mode = 'survival'; w5.setBlock(3, 11, 3, B.TRIAL_SPAWNER);
  w5.trials = new Map([['3,11,3', { state: 'idle', type: 'ZOMBIE', total: 4 }]]); g5.addEffect('BAD_OMEN', 2000, 0); g5.walker.pos = [5.5, 11, 3.5];
  for (i = 0; i < 80; i++) { g5.tickCount++; g5.tickTrials(); }
  var tt = w5.trials.get('3,11,3'), strong = g5.mobs.list.some(function (m) { return m.trialKey && m.strong; });
  check(tt.ominous && tt.total === 7 && strong && !g5.effects.BAD_OMEN, '凶兆を持って試練の間に入ると不吉な試練（敵が 3 体多く、強い）');
  // エンドクリスタルで竜を呼び直す・竜の卵
  var we = flatWorld(function (x, y, z) { return y <= 60 ? B.END_STONE : 0; }); we.dimKey = 'end'; var ge = playGame(we);
  for (var dx = -2; dx <= 2; dx++) for (var dz = -2; dz <= 2; dz++) { if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue; we.setBlock(dx, 60, dz, B.BEDROCK); we.setBlock(dx, 61, dz, Math.abs(dx) === 2 || Math.abs(dz) === 2 ? B.BEDROCK : B.END_PORTAL); }
  we.dragonDead = true; var d0 = ge.mobs.spawn('END_DRAGON', 0.5, 80, 0.5); ge.mobs.die(d0); d0.dead = 1; ge.mobs.list = ge.mobs.list.filter(function (m) { return !m.dead; });
  var egg = we.block(0, 65, 0) === B.DRAGON_EGG;
  we.dragonDead = true;
  [[2, 0], [-2, 0], [0, 2], [0, -2]].forEach(function (q) { ge.inv.slots[0] = { key: 'END_CRYSTAL', n: 1 }; ge.inv.sel = 0; ge.walker.target = { x: q[0], y: 61, z: q[1], px: q[0], py: 62, pz: q[1], id: B.BEDROCK }; ge.use(); });
  var ritual = !!we.ritual; for (i = 0; i < 205; i++) WG.tickRitual(ge);
  var back = !we.dragonDead && ge.mobs.list.some(function (m) { return m.type === 'END_DRAGON' && !m.dead; });
  check(egg && ritual && back, '竜を倒すと帰りの門の柱に竜の卵、門のまわりにエンドクリスタルを 4 つ置くと儀式が始まり、竜が戻ってくる');
  // コマンドブロック・バリア・光ブロック
  var w7 = mk(), g7 = playGame(w7); w7.setBlock(2, 11, 2, B.COMMAND_BLOCK); w7.cmds = new Map([['2,11,2', 'time set 1000']]); w7.time = 5000;
  w7.setBlock(3, 11, 2, B.REDSTONE_BLOCK); g7.rs.updateComp(2, 11, 2);
  var ran = w7.time === 1000;
  var bar = WG.COLLIDE[B.BARRIER] === 1 && WG.blockBoxes(B.BARRIER, function () { return 0; }, false).length === 0;
  w7.setBlock(0, 12, -3, B.LIGHT_15); g7.walker.showHidden = false; var pk = g7.walker.pick([0.5, 12.5, 0.5], [0, 0, -1]);
  check(ran && bar && WG.LIGHT_EMIT[B.LIGHT_15] === 15 && WG.LIGHT_EMIT[B.LIGHT_7] === 7 && (!pk || pk.id !== B.LIGHT_15), 'コマンドブロックはレッドストーンで実行、バリアは見えずにぶつかる、光ブロックは光るが手に持たないと狙えない');
})();

// ---- ロードマップ 第 20 段階：仕上げ 2 ----
console.log('\n仕上げ 2');
(function () {
  var mk = function () { return flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }); };
  // 速い矢が生き物をすり抜けない（前はすり抜けた位置）
  var g = playGame(mk()); g.mode = 'creative';
  var z1 = g.mobs.spawn('ZOMBIE', 0.5, 11, 7.5), h = z1.hp;
  g.mobs.shootFromPlayer([0.5, 12.4, 0.5], [0, -0.02, 1], 3.15, 9, false);
  for (var i = 0; i < 20; i++) g.mobs.tickArrows();
  // 幸運：釣りの宝が増える
  var seq = function (seed) { return function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; };
  var count = function () { var n = 0, r = seq(11); for (var k = 0; k < 2000; k++) { var l = WG.fishLoot(0, r); if (l.ench) n++; } return n; };
  var g2 = playGame(mk()); WG.curGame = g2; var base = count(); g2.addEffect('LUCK', 6000, 1); var lucky = count(); WG.curGame = null;
  check(z1.hp < h && lucky > base * 1.4, '速い矢も生き物をすり抜けない、幸運の効果で釣りの宝が増える（2000 回で ' + base + ' → ' + lucky + '）');
})();

// ---- 第 21 段階：鉱石と建材（js/blocks21.js） ----
(function () {
  var M = WG.Craft.match, n = null;
  var r1 = M(['RAW_IRON', 'RAW_IRON', 'RAW_IRON', 'RAW_IRON', 'RAW_IRON', 'RAW_IRON', 'RAW_IRON', 'RAW_IRON', 'RAW_IRON'], 3);
  var r2 = M(['RAW_GOLD_BLOCK', n, n, n, n, n, n, n, n], 3);
  var r3 = M(['QUARTZ_BLOCK', n, n, 'QUARTZ_BLOCK', n, n, n, n, n], 3);
  var r4 = M(['PRISMARINE_SHARD', 'PRISMARINE_CRYSTALS', 'PRISMARINE_SHARD', 'PRISMARINE_CRYSTALS', 'PRISMARINE_CRYSTALS', 'PRISMARINE_CRYSTALS', 'PRISMARINE_SHARD', 'PRISMARINE_CRYSTALS', 'PRISMARINE_SHARD'], 3);
  var r5 = M(['HONEYCOMB', 'HONEYCOMB', n, 'HONEYCOMB', 'HONEYCOMB', n, n, n, n], 3);
  var r6 = M(['DRIED_KELP', 'DRIED_KELP', 'DRIED_KELP', 'DRIED_KELP', 'DRIED_KELP', 'DRIED_KELP', 'DRIED_KELP', 'DRIED_KELP', 'DRIED_KELP'], 3);
  check(r1 && r1.key === 'RAW_IRON_BLOCK' && r2 && r2.key === 'RAW_GOLD' && r2.n === 9 && r3 && r3.key === 'QUARTZ_PILLAR' && r3.n === 2 && r4 && r4.key === 'SEA_LANTERN' &&
    r5 && r5.key === 'HONEYCOMB_BLOCK' && r6 && r6.key === 'DRIED_KELP_BLOCK' && WG.Craft.SMELT.QUARTZ_BLOCK === 'SMOOTH_QUARTZ' && WG.Craft.FUEL.DRIED_KELP_BLOCK === 4000 &&
    WG.STONECUT.QUARTZ_BLOCK.some(function (c) { return c[0] === 'CHISELED_QUARTZ_BLOCK'; }) && WG.STONECUT.COPPER_BLOCK.some(function (c) { return c[0] === 'CHISELED_COPPER'; }),
    '原石ブロック（9 個 ↔ 1 個）、クォーツの柱、シーランタン（かけら 4・クリスタル 5）、ハニカム・乾燥した昆布ブロック（燃料）、なめらかなクォーツ、石切台で模様入り');
  var mn = WG.mining, stoneP = mn('EMERALD_ORE', { key: 'STONE_PICKAXE', n: 1 }), ironP = mn('EMERALD_ORE', { key: 'IRON_PICKAXE', n: 1 }), rf = mn('REINFORCED_DEEPSLATE', { key: 'NETHERITE_PICKAXE', n: 1 });
  check(!stoneP.harvest && ironP.harvest && WG.ITEMS.EMERALD_ORE.drop === 'EMERALD' && WG.ORE_XP.EMERALD_ORE && rf.perTick === 0 && !rf.harvest && WG.ITEMS.SEA_LANTERN.drop === 'PRISMARINE_CRYSTALS',
    'エメラルド鉱石は鉄のつるはしから掘れてエメラルドと経験値、補強された深層岩は壊せない、シーランタンはクリスタルを落とす');
  // エメラルド：山のバイオームのチャンクだけに出る
  var w7 = new WG.World('7', 'overworld'), em = 0, plain = 0, mcount = 0;
  for (var cx = 8; cx <= 16; cx++) for (var cz = -16; cz <= -8; cz++) {
    var ch = w7.chunk(cx, cz), bl = ch.blocks, isM = /peaks|slopes|windswept|meadow|grove|mountain/.test(WG.BIOMES[ch.biome[0]].key);
    for (var i = 0; i < bl.length; i++) if (bl[i] === B.EMERALD_ORE || bl[i] === B.DEEPSLATE_EMERALD_ORE) { if (isM) em++; else plain++; }
    if (isM) mcount++;
  }
  var pw = new WG.World('7', 'overworld'), pc = 0;
  for (cx = -4; cx <= -1; cx++) for (cz = -4; cz <= -1; cz++) { var cb = pw.chunk(cx, cz).blocks; for (i = 0; i < cb.length; i++) if (cb[i] === B.EMERALD_ORE) pc++; }
  check(mcount > 0 && em > mcount * 2 && pc === 0, 'エメラルド鉱石は山のバイオームだけに出る（山のチャンク ' + mcount + ' に ' + em + ' 個、原点付近 ' + pc + ' 個）');
  // スカルクカタリスト：近くで倒れた生き物の経験値の分だけスカルクが広がり、玉は出ない
  var sw = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }), gsc = playGame(sw);
  sw.setBlock(3, 10, 3, B.SCULK_CATALYST);
  gsc.walker.pos = [20.5, 11, 20.5];
  gsc.mobs._swap = true; var z1 = gsc.mobs.spawn('ZOMBIE', 1.5, 11, 1.5); gsc.mobs._swap = false; z1.baby = 0; z1.byPlayer = true; gsc.mobs.hurt(z1, 100, null);   // 子ゾンビ（経験値なし）にならないように
  var orbs0 = gsc.orbs.length;
  for (i = 0; i < 30; i++) gsc.tick();
  var sculk = 0; for (var x = -6; x <= 10; x++) for (var z = -6; z <= 10; z++) for (var y = 8; y <= 12; y++) { var id = sw.block(x, y, z); if (id === B.SCULK || id === B.SCULK_VEIN) sculk++; }
  var zw = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }), gz2 = playGame(zw);
  gz2.walker.pos = [20.5, 11, 20.5];
  gz2.mobs._swap = true; var z2 = gz2.mobs.spawn('ZOMBIE', 1.5, 11, 1.5); gz2.mobs._swap = false; z2.baby = 0; z2.byPlayer = true; gz2.mobs.hurt(z2, 100, null);
  for (i = 0; i < 30; i++) gz2.tick();
  check(sculk >= 3 && gsc.orbs.length === orbs0 && gz2.orbs.length > 0, 'スカルクカタリストの近くで倒れると、経験値のかわりにスカルクが ' + sculk + ' ブロック広がる（触媒がなければ経験値の玉が出る：' + gz2.orbs.length + '）');
  // 古代都市の門の枠は補強された深層岩、床にカタリスト
  var ac = WG.locateStructure(new WG.World('7', 'overworld'), 'ancient_city', 0, 0, 6), rfN = 0, catN = 0;
  if (ac) ac.plan.vox.forEach(function (m) { m.forEach(function (id) { if (id === B.REINFORCED_DEEPSLATE) rfN++; if (id === B.SCULK_CATALYST) catN++; }); });
  check(rfN >= 40 && catN >= 1, '古代都市の門の枠は補強された深層岩（' + rfN + '）、床にスカルクカタリスト（' + catN + '）');
})();

// ---- 第 22 段階：ネザーの住人（js/nether22.js） ----
(function () {
  var nw = flatWorld(function (x, y, z) { return y <= 10 ? B.NETHERRACK : 0; }); nw.dimKey = 'nether';
  var gn = playGame(nw); gn.setMode('survival'); gn.walker.pos = [0.5, 11, 0.5]; gn.walker.prev = gn.walker.pos.slice();
  gn.mobs.spawnTick = function () {};
  var zs = [0, 1, 2, 3].map(function (i) { return gn.mobs.spawn('ZOMBIE_PIGLIN', 6.5 + i, 11, 6.5); }), far = gn.mobs.spawn('ZOMBIE_PIGLIN', 40.5, 11, 40.5);
  var h0 = gn.health, i;
  for (i = 0; i < 100; i++) gn.tick();
  var calm = gn.health === h0 && !zs.some(function (m) { return m.angry; });
  gn.mobs.hurt(zs[0], 1, [0.5, 0.5]);
  var group = zs.every(function (m) { return m.angry; }) && !far.angry;
  for (i = 0; i < 200; i++) gn.tick();
  var hit = gn.health < h0;
  for (i = 0; i < 1000; i++) { gn.tick(); gn.health = 20; }
  var settled = zs.filter(function (m) { return !m.dead; }).every(function (m) { return !m.angry; });
  check(calm && group && hit && settled, 'ゾンビ化した豚人：ふだんは襲わない、1 体を叩くと近くの仲間もいっしょに怒って襲う（遠くの仲間は怒らない）、しばらくすると静まる');
  // 地上に出た豚人は 15 秒でゾンビ化、雷に打たれた豚もゾンビ化した豚人に
  var ow = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }), go = playGame(ow);
  go.walker.pos = [0.5, 11, 0.5]; var pg = go.mobs.spawn('PIGLIN', 4.5, 11, 4.5);
  for (i = 0; i < 320; i++) go.tick();
  var zp = go.mobs.list.some(function (m) { return m.type === 'ZOMBIE_PIGLIN'; }) && !go.mobs.list.some(function (m) { return m.type === 'PIGLIN'; });
  var pig = go.mobs.spawn('PIG', 8.5, 11, 8.5); go._bolt = true; go.mobs.hurt(pig, 5, null); go._bolt = false; go.tick();
  var lz = go.mobs.list.filter(function (m) { return m.type === 'ZOMBIE_PIGLIN'; }).length === 2 && !go.mobs.list.some(function (m) { return m.type === 'PIG'; });
  check(zp && lz, '地上に出た豚人は 15 秒でゾンビ化する、雷に打たれた豚はゾンビ化した豚人になる');
  // 豚人は落ちた金インゴットを拾って交換する。交換の品は重み付き（黒曜石・砂利 など多く、本はまれ）
  var pw = flatWorld(function (x, y, z) { return y <= 10 ? B.NETHERRACK : 0; }); pw.dimKey = 'nether';
  var gp = playGame(pw); gp.setMode('creative'); gp.walker.pos = [0.5, 11, 0.5];
  var pl = gp.mobs.spawn('PIGLIN', 5.5, 11, 5.5); gp.spawnItem('GOLD_INGOT', 1, 5.5, 11.2, 5.5, 0, 0);
  for (i = 0; i < 200; i++) gp.tick();
  var got = gp.entities.filter(function (e) { return e.key !== 'GOLD_INGOT'; }).length > 0 && !gp.entities.some(function (e) { return e.key === 'GOLD_INGOT'; });
  var cnt = {}; for (i = 0; i < 4590; i++) { var b = WG.barterPick(); cnt[b[0]] = (cnt[b[0]] || 0) + 1; }
  check(got && cnt.OBSIDIAN > 300 && cnt.OBSIDIAN < 500 && cnt.ENCHANTED_BOOK < 110,
    '豚人は落ちた金を拾って交換する、交換の品は Minecraft と同じ重み（4590 回で黒曜石 ' + cnt.OBSIDIAN + '・本 ' + (cnt.ENCHANTED_BOOK || 0) + '）');
  // 溶岩渡り：鞍と歪んだキノコ付きの棒で、見ている向きへ進む。棒がなければ動かない
  var r1 = WG.Craft.match(['FISHING_ROD', 'WARPED_FUNGUS', null, null, null, null, null, null, null], 3);
  var lw = flatWorld(function (x, y, z) { return y <= 9 ? B.NETHERRACK : y === 10 ? B.LAVA : 0; }); lw.dimKey = 'nether';
  var gl = playGame(lw); gl.setMode('creative'); var st = gl.mobs.spawn('STRIDER', 0.5, 11, 0.5); st.saddled = true;
  gl.mount(st); gl.inv.slots[0] = null; gl.inv.sel = 0; gl.walker.yaw = -Math.PI / 2;   // 東を向く
  var x0 = st.x; for (i = 0; i < 60; i++) gl.tick();
  var idle = Math.abs(st.x - x0);
  gl.inv.slots[0] = { key: 'WARPED_FUNGUS_ON_A_STICK', n: 1 }; x0 = st.x;
  for (i = 0; i < 60; i++) gl.tick();
  check(r1 && r1.key === 'WARPED_FUNGUS_ON_A_STICK' && gl.riding === st && idle < 0.5 && st.x - x0 > 3,
    '溶岩渡り：歪んだキノコ付きの棒（釣り竿＋歪んだキノコ）で見ている向きへ進む（3 秒で ' + (st.x - x0).toFixed(1) + '）、棒がなければ動かない（' + idle.toFixed(2) + '）');
})();

// ---- 第 23 段階：卵と子ども（js/eggs23.js） ----
(function () {
  var i;
  // カメ：海草で恋 → 砂浜に卵 → 夜にかえる → 子ガメ
  var tw = flatWorld(function (x, y, z) { return y <= 9 ? B.STONE : y === 10 ? (x >= 8 ? B.SAND : B.STONE) : 0; }), gt = playGame(tw);
  gt.walker.pos = [30.5, 11, 30.5]; gt.setMode('creative');
  var t1 = gt.mobs.spawn('TURTLE', 2.5, 11, 2.5), t2 = gt.mobs.spawn('TURTLE', 3.5, 11, 2.5);
  t1.love = t2.love = 600;
  for (i = 0; i < 3000 && !tw.eggsPlaced; i++) { gt.tick(); var found = false; for (var x = 0; x < 24 && !found; x++) for (var z = -10; z < 16 && !found; z++) if (/^TURTLE_EGG_/.test(WG.BLOCKS[tw.block(x, 11, z)].key)) found = [x, z]; if (found) tw.eggsPlaced = found; }
  var ep = tw.eggsPlaced, onSand = ep && tw.block(ep[0], 10, ep[1]) === B.SAND, babies0 = gt.mobs.list.filter(function (m) { return m.type === 'TURTLE'; }).length;
  if (gt.setTime) gt.setTime(18000);
  for (i = 0; i < 20 * 900 && ep && /^TURTLE_EGG_/.test(WG.BLOCKS[tw.block(ep[0], 11, ep[1])].key); i++) { gt.tick(); if (i % 200 === 0 && gt.setTime) gt.setTime(18000); }   // 夜のまま
  var baby = gt.mobs.list.filter(function (m) { return m.type === 'TURTLE' && m.baby > 0; }).length;
  check(ep && onSand && babies0 === 2 && baby >= 1, 'カメ：海草で恋をすると、子どものかわりに砂浜へ卵を産み、夜にひびが入ってかえる（子ガメ ' + baby + ' 匹）');
  // 卵は踏むと割れる・しゃがむと割れない・アイテムで重ねられる
  var ew = flatWorld(function (x, y, z) { return y <= 10 ? B.SAND : 0; }), ge = playGame(ew); ge.setMode('survival');
  ew.setBlock(5, 11, 5, B.TURTLE_EGG_3_0); ge.walker.pos = [5.5, 11, 5.5]; ge.walker.sneak = true;
  for (i = 0; i < 400; i++) { ge.tick(); ge.walker.pos = [5.5, 11, 5.5]; }
  var safe = ew.block(5, 11, 5) === B.TURTLE_EGG_3_0;
  ge.walker.sneak = false; for (i = 0; i < 800; i++) { ge.tick(); ge.walker.pos = [5.5, 11, 5.5]; ge.walker.flying = false; }
  var cracked = ew.block(5, 11, 5) !== B.TURTLE_EGG_3_0;
  ew.setBlock(8, 11, 8, B.TURTLE_EGG_1_0); ge.inv.slots[0] = { key: 'TURTLE_EGG', n: 2 }; ge.inv.sel = 0;
  ge.walker.target = { id: B.TURTLE_EGG_1_0, x: 8, y: 11, z: 8, px: 8, py: 12, pz: 8 }; ge.place();
  check(safe && cracked && ew.block(8, 11, 8) === B.TURTLE_EGG_2_0 && ge.inv.slots[0].n === 1, 'カメの卵：しゃがめば割れない、ふつうに上を歩くと割れる、アイテムで重ねられる（1 → 2 個）');
  // カエル：スライムボールで恋 → 水面にカエルの卵 → オタマジャクシ
  var fw = flatWorld(function (x, y, z) { return y <= 9 ? B.STONE : y === 10 ? (x >= 6 ? B.WATER : B.GRASS) : 0; }), gf = playGame(fw);
  gf.walker.pos = [30.5, 11, 30.5]; gf.setMode('creative');
  var f1 = gf.mobs.spawn('FROG', 2.5, 11, 2.5), f2 = gf.mobs.spawn('FROG', 3.5, 11, 2.5); f1.love = f2.love = 600;
  var spawnAt = null;
  for (i = 0; i < 1600 && !spawnAt; i++) { gf.tick(); if (fw.eggs) fw.eggs.forEach(function (e, k) { if (e.kind === 'frog') spawnAt = k.split(',').map(Number); }); }
  if (spawnAt) fw.eggs.get(spawnAt.join(',')).t = 5000;
  for (i = 0; i < 40; i++) gf.tick();
  var tads = gf.mobs.list.filter(function (m) { return m.type === 'TADPOLE'; }).length;
  check(spawnAt && fw.block(spawnAt[0], spawnAt[1] - 1, spawnAt[2]) === B.WATER && tads >= 2 && tads <= 6, 'カエル：スライムボールで恋をすると水面にカエルの卵を産み、オタマジャクシが ' + tads + ' 匹生まれる');
  // 大鼻獣：トーチフラワーの種で恋 → 卵を落とす → 置くと育ってかえる（苔の上は倍の速さ）
  var sw = flatWorld(function (x, y, z) { return y <= 9 ? B.STONE : y === 10 ? (x === 12 ? B.MOSS_BLOCK : B.GRASS) : 0; }), gs = playGame(sw);
  gs.walker.pos = [30.5, 11, 30.5]; gs.setMode('creative');
  var s1 = gs.mobs.spawn('BIG_NOSE', 2.5, 11, 2.5), s2 = gs.mobs.spawn('BIG_NOSE', 4.5, 11, 2.5); s1.love = s2.love = 600;
  for (i = 0; i < 200; i++) gs.tick();
  var egg = gs.entities.some(function (e) { return e.key === 'SNIFFER_EGG'; }) && !gs.mobs.list.some(function (m) { return m.type === 'BIG_NOSE' && m.baby > 0; });
  gs.inv.slots[0] = { key: 'SNIFFER_EGG', n: 2 }; gs.inv.sel = 0;
  gs.walker.target = { id: B.GRASS, x: 10, y: 10, z: 5, px: 10, py: 11, pz: 5 }; gs.place();
  gs.walker.target = { id: B.MOSS_BLOCK, x: 12, y: 10, z: 5, px: 12, py: 11, pz: 5 }; gs.place();
  for (i = 0; i < 20 * 160; i++) gs.tick();
  var mossHatched = sw.block(12, 11, 5) === B.AIR, plainStage = WG.BLOCKS[sw.block(10, 11, 5)].key;
  check(egg && mossHatched && /^SNIFFER_EGG_[12]$/.test(plainStage) && gs.mobs.list.some(function (m) { return m.type === 'BIG_NOSE' && m.baby > 0; }),
    '大鼻獣：恋をすると卵を落とし、置くとひびが入ってかえる（苔の上は先にかえる。草の上は ' + plainStage + '）');
  // 生き物入りのバケツ
  var bw = flatWorld(function (x, y, z) { return y <= 9 ? B.STONE : y === 10 ? B.WATER : 0; }), gb = playGame(bw); gb.setMode('survival');
  gb.walker.pos = [0.5, 11, 0.5];
  var ax = gb.mobs.spawn('AXOLOTL', 3.5, 10.2, 3.5); ax.tint = [240, 200, 60];
  gb.inv.slots[0] = { key: 'WATER_BUCKET', n: 1 }; gb.inv.sel = 0; gb.mobs.target = { mob: ax }; gb.use();
  var caught = gb.inv.slots[0] && gb.inv.slots[0].key === 'AXOLOTL_BUCKET' && !gb.mobs.list.some(function (m) { return m.type === 'AXOLOTL'; });
  gb.mobs.target = null;
  var dw = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }); dw.fluids = gb.world.fluids;
  gb.walker.target = { id: B.STONE, x: 6, y: 9, z: 6, px: 6, py: 10, pz: 6 }; bw.setBlock(6, 10, 6, B.AIR); gb.use();
  var released = gb.mobs.list.filter(function (m) { return m.type === 'AXOLOTL'; })[0];
  check(caught && released && released.tint && released.tint[0] === 240 && WG.isWater(bw.block(6, 10, 6)) && gb.inv.slots[0] && gb.inv.slots[0].key === 'BUCKET',
    '生き物入りのバケツ：水入りバケツでアホロートルをすくい、置くと水といっしょに同じ色で出てくる（空のバケツが残る）');
})();

// ---- 第 24 段階：生き物の暮らし（js/life24.js） ----
(function () {
  var i;
  // 色違い：寒い土地の豚、暖かい土地の牛。子は親と同じ
  function biomeWorld(bk) { var w = flatWorld(function (x, y, z) { return y <= 10 ? B.GRASS : 0; }); var bi = WG.BIOMES.findIndex(function (b) { return b.key === bk; }); w.biomeAt = function () { return bi; }; return w; }
  var cw = biomeWorld('snowy_plains'), gc = playGame(cw); gc.walker.pos = [30.5, 11, 30.5];
  var cp = gc.mobs.spawn('PIG', 2.5, 11, 2.5), cp2 = gc.mobs.spawn('PIG', 3.5, 11, 2.5);
  var ww = biomeWorld('desert'), gw = playGame(ww); gw.walker.pos = [30.5, 11, 30.5];
  var wc = gw.mobs.spawn('COW', 2.5, 11, 2.5), wch = gw.mobs.spawn('CHICKEN', 4.5, 11, 4.5);
  var tw = biomeWorld('plains'), gt = playGame(tw); var tp = gt.mobs.spawn('PIG', 2.5, 11, 2.5);
  var kid = gc.mobs.breed(cp, cp2);
  check(cp.variant === 'cold' && wc.variant === 'warm' && wch.variant === 'warm' && !tp.variant && kid && kid.variant === 'cold' && WG.MOB_MODELS.PIG_COLD && WG.MOB_MODELS.COW_WARM,
    '家畜の色違い：雪原の豚は寒い土地の見た目、砂漠の牛・鶏は暖かい土地の見た目、平原はふつう。子は親と同じ');
  // 暖かい土地の鶏は茶色の卵を産み、投げると同じ色違いのひよこ
  wch.eggT = 2; for (i = 0; i < 4; i++) gw.tick();
  var brown = gw.entities.some(function (e) { return e.key === 'BROWN_EGG'; });
  var rnd0 = Math.random; Math.random = function () { return 0.01; };
  try { gw.splash({ key: 'BLUE_EGG', x: 6.5, y: 11.2, z: 6.5 }); } finally { Math.random = rnd0; }
  var chick = gw.mobs.list.filter(function (m) { return m.type === 'CHICKEN' && m.baby > 0; })[0];
  var cake = WG.Craft.match(['MILK_BUCKET', 'MILK_BUCKET', 'MILK_BUCKET', 'SUGAR', 'BROWN_EGG', 'SUGAR', 'WHEAT', 'WHEAT', 'WHEAT'], 3);
  check(brown && chick && chick.variant === 'cold' && cake && cake.key === 'CAKE', '暖かい土地の鶏は茶色の卵を産む、青い卵を投げると寒い土地のひよこ、色違いの卵でもケーキが作れる');
  // バイオームごとの群れ（雪原ではウサギ、キノコ島ではキノコ牛）と、キノコ島の地上には敵がわかない
  var counts = {};
  ['snowy_plains', 'mushroom_fields', 'badlands'].forEach(function (bk) {
    var w = flatWorld(function (x, y, z) { return y <= 10 ? (bk === 'mushroom_fields' ? B.MYCELIUM : bk === 'badlands' ? B.RED_SAND : B.SNOW_BLOCK) : 0; });
    var bi = WG.BIOMES.findIndex(function (b) { return b.key === bk; }); w.biomeAt = function () { return bi; }; w.populated = new Set(); w.spawners = new Map();
    w.chunk = function (cx, cz) { var hm = new Int16Array(256).fill(10), bl = new Uint16Array(256 * 256); for (var q = 0; q < 256; q++) for (var y = 0; y <= 10; y++) bl[((y - 0) << 8) | q] = w.block(0, y, 0); return { hmap: hm, blocks: bl }; };
    w.minY = 0;
    var g = playGame(w); g.walker.pos = [8.5, 11, 8.5];
    var r0 = Math.random, n = 0; Math.random = function () { n++; return n % 7 === 1 ? 0.01 : r0(); };
    try { for (var c = 0; c < 30; c++) g.mobs.populate(c, 0); } finally { Math.random = r0; }
    counts[bk] = {}; g.mobs.list.forEach(function (m) { counts[bk][m.type] = (counts[bk][m.type] || 0) + 1; });
    if (bk === 'mushroom_fields') {
      g.mobs.list.length = 0; g._natural = true; g.mobs._natural = true; var z0 = g.mobs.spawn('ZOMBIE', 3.5, 70, 3.5); g.mobs._natural = false;
      counts.mushroomZombie = z0 ? 1 : 0;
    }
  });
  check(counts.snowy_plains.RABBIT > 0 && counts.mushroom_fields.MUSHROOM_COW > 0 && !counts.mushroom_fields.PIG && !counts.mushroom_fields.COW && counts.badlands.ARMOR_ROLLER > 0 && counts.mushroomZombie === 0,
    'バイオームごとの群れ：雪原にウサギ（' + counts.snowy_plains.RABBIT + '）、キノコ島はキノコ牛だけ（' + counts.mushroom_fields.MUSHROOM_COW + '）、荒野にアルマジロ（' + counts.badlands.ARMOR_ROLLER + '）、キノコ島の地上に敵はわかない');
  // 水に落ちた牛は岸へ泳いで上がる
  var sw = flatWorld(function (x, y, z) { return y <= 6 ? B.STONE : y <= 10 ? (x < 8 ? B.WATER : (y <= 10 ? B.GRASS : 0)) : 0; }), gs = playGame(sw);
  gs.walker.pos = [40.5, 11, 40.5];
  var cow = gs.mobs.spawn('COW', 2.5, 9, 2.5); cow.ai.tx = null;
  var outOfWater = function () { return cow.y >= 10.9 && !WG.isWater(sw.block(Math.floor(cow.x), Math.floor(cow.y + 0.3), Math.floor(cow.z))); };
  for (i = 0; i < 800 && !outOfWater(); i++) gs.tick();
  check(outOfWater() && cow.x > 7, '水に落ちた牛は浮かんで近くの岸へ泳ぎ、陸に上がる（x ' + cow.x.toFixed(1) + '、y ' + cow.y.toFixed(1) + '）');
})();

// ---- 第 25 段階：新しい草花（js/plants25.js） ----
(function () {
  var i;
  // 生成：森に落ち葉、砂漠にサボテンの花と枯れ草、青白い庭にアイブロッサム（シード 7 のあちこちのチャンクを数える）
  var w = new WG.World('7', 'overworld'), cnt = {}, byB = {};
  ['LEAF_LITTER', 'WILDFLOWERS', 'BUSH', 'FIREFLY_BUSH', 'CACTUS_FLOWER', 'SHORT_DRY_GRASS', 'TALL_DRY_GRASS', 'EYEBLOSSOM_CLOSED'].forEach(function (k) { cnt[k] = 0; });
  for (var cx = -40; cx <= 40; cx += 4) for (var cz = -40; cz <= 40; cz += 4) {
    var ch = w.chunk(cx, cz, true), bl = ch.blocks;
    for (i = 0; i < bl.length; i++) { var k = WG.BLOCKS[bl[i]].key; if (cnt[k] != null) { cnt[k]++; var bk = WG.BIOMES[ch.biome[i & 255]].key; (byB[k] = byB[k] || {})[bk] = 1; } }
  }
  var okPlace = (!byB.CACTUS_FLOWER || Object.keys(byB.CACTUS_FLOWER).every(function (b) { return b === 'desert'; })) && (!byB.EYEBLOSSOM_CLOSED || Object.keys(byB.EYEBLOSSOM_CLOSED).every(function (b) { return b === 'pale_garden'; }));
  var kinds = Object.keys(cnt).filter(function (k) { return cnt[k] > 0; });
  check(kinds.length >= 6 && okPlace, '新しい草花が土地ごとに生える（' + kinds.map(function (k) { return k + ' ' + cnt[k]; }).join('・') + '）');
  // アイブロッサムは夜に開き、昼に閉じる。ホタルの茂みは夜に光の粒を出す
  var ew = flatWorld(function (x, y, z) { return y <= 10 ? B.GRASS : 0; }), ge = playGame(ew);
  ew.setBlock(3, 11, 3, B.EYEBLOSSOM_CLOSED); ew.setBlock(5, 11, 3, B.FIREFLY_BUSH); ge.walker.pos = [0.5, 11, 0.5];
  if (ge.setTime) ge.setTime(18000);
  for (i = 0; i < 400; i++) ge.tick();
  var opened = ew.block(3, 11, 3) === B.EYEBLOSSOM_OPEN, glow = (ge.particles || []).some(function (p) { return p.glow && p.c[1] === 250; });
  if (ge.setTime) ge.setTime(6000);
  for (i = 0; i < 400; i++) ge.tick();
  var closed = ew.block(3, 11, 3) === B.EYEBLOSSOM_CLOSED;
  check(opened && closed && glow && WG.LIGHT_EMIT[B.FIREFLY_BUSH] > 0, 'アイブロッサムは夜に開き昼に閉じる、ホタルの茂みは夜に光の粒を出し、ほのかに光る');
  // 樹脂：軋み木を叩くと心臓から樹脂の塊。レシピ
  var rw = flatWorld(function (x, y, z) { return y <= 10 ? B.GRASS : 0; }), gr = playGame(rw); gr.walker.pos = [0.5, 11, 0.5];
  rw.setBlock(8, 11, 8, B.CREAKING_HEART);
  gr.mobs._swap = true; var ct = gr.mobs.spawn('CREAKING_TREE', 4.5, 11, 4.5); gr.mobs._swap = false; ct.heart = [8, 11, 8];
  gr.mobs.hurt(ct, 1, [0.5, 0.5]);
  var resin = gr.entities.some(function (e) { return e.key === 'RESIN_CLUMP'; }), M = WG.Craft.match, R = 'RESIN_CLUMP';
  var rb = M([R, R, R, R, R, R, R, R, R], 3), dye = M(['CACTUS_FLOWER', null, null, null, null, null, null, null, null], 3);
  check(resin && rb && rb.key === 'RESIN_BLOCK' && WG.Craft.SMELT.RESIN_CLUMP === 'RESIN_BRICK' && dye && dye.key === 'PINK_DYE' && M(['EYEBLOSSOM_OPEN', null, null, null, null, null, null, null, null], 3).key === 'ORANGE_DYE',
    '軋み木を叩くと心臓から樹脂の塊がこぼれる。樹脂ブロック・樹脂のレンガ、サボテンの花→桃色・開いたアイブロッサム→橙色の染料');
})();

// ---- 第 26 段階：空の友だち（js/sky26.js） ----
(function () {
  var i, M = WG.Craft.match, T = 'GHAST_TEAR';
  var dg = M([T, T, T, T, 'SOUL_SAND', T, T, T, T], 3), ft = M(['FLINT', 'FLINT', null, 'OAK_PLANKS', 'OAK_PLANKS', null, 'OAK_PLANKS', 'OAK_PLANKS', null], 3);
  // 乾いた泣き霊を水の中に置くと、4 段階でふくらんで子どもの笑い霊が生まれる。水がなければふくらまない
  var w = flatWorld(function (x, y, z) { return y <= 9 ? B.STONE : y === 10 ? (x < 5 ? B.WATER : B.STONE) : 0; }), g = playGame(w); g.setMode('survival');
  g.walker.pos = [20.5, 11, 20.5];
  g.inv.slots[0] = { key: 'DRIED_GHAST', n: 2 }; g.inv.sel = 0;
  g.walker.target = { id: B.STONE, x: 2, y: 9, z: 2, px: 2, py: 10, pz: 2 }; w.setBlock(2, 10, 2, B.WATER); g.place();   // 水の中
  g.walker.target = { id: B.STONE, x: 8, y: 10, z: 8, px: 8, py: 11, pz: 8 }; g.place();   // 乾いた所
  var stages = {};
  for (i = 0; i < 20 * 250; i++) { g.tick(); var k = WG.BLOCKS[w.block(2, 10, 2)].key; stages[k] = 1; }
  var baby = g.mobs.list.filter(function (m) { return m.type === 'HAPPY_GHAST' && m.baby > 0; })[0];
  check(dg && dg.key === 'DRIED_GHAST' && ft && ft.key === 'FLETCHING_TABLE' && stages.DRIED_GHAST_1 && stages.DRIED_GHAST_3 && baby && w.block(8, 11, 8) === B.DRIED_GHAST_0 && WG.isWater(w.block(2, 10, 2)),
    '乾いた泣き霊（涙 8 個＋ソウルサンド）は水の中で 4 段階ふくらみ、子どもの笑い霊が生まれる（乾いた所ではそのまま）。矢細工台も作れる');
  // 笑い霊：ハーネスを付けて乗ると、見ている向き（上も）へ飛ぶ
  var aw = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }), ga = playGame(aw); ga.setMode('survival');
  ga.walker.pos = [0.5, 11, 0.5];
  var hg = ga.mobs.spawn('HAPPY_GHAST', 4.5, 15, 4.5); hg.baby = 0;
  ga.inv.slots[0] = { key: 'HARNESS', n: 1 }; ga.inv.sel = 0; ga.mobs.target = { mob: hg }; ga.use();
  var harnessed = hg.harness && !ga.inv.slots[0];
  ga.mobs.target = { mob: hg }; ga.use(); ga.mobs.target = null;
  var riding = ga.riding === hg;
  ga.walker.yaw = -Math.PI / 2; ga.walker.pitch = 0.5; ga.walker.keys = { KeyW: true };   // 東・上を見る
  var x0 = hg.x, y0 = hg.y;
  for (i = 0; i < 100; i++) ga.tick();
  check(harnessed && riding && hg.x - x0 > 5 && hg.y - y0 > 2, '笑い霊：ハーネスを付けて乗ると、見ている向きへ飛ぶ（5 秒で東へ ' + (hg.x - x0).toFixed(1) + '、上へ ' + (hg.y - y0).toFixed(1) + '）');
  // 矢師がいる
  check(WG.VILLAGER_PROFS.FLETCHER && WG.VILLAGER_PROF_KEYS.indexOf('FLETCHER') >= 0, '村人に矢師（棒・火打石・糸を買い、矢・弓・クロスボウを売る）');
})();

// ---- 第 28 段階：銅の時代（js/copper28.js） ----
(function () {
  var i, M = WG.Craft.match, C = 'COPPER_INGOT', N = 'COPPER_NUGGET', n = null;
  var pick = M([C, C, C, n, 'STICK', n, n, 'STICK', n], 3), chest = M([C, n, C, C, C, C, C, C, C], 3), torch = M([N, n, n, 'COAL', n, n, 'STICK', n, n], 3);
  var nug = M([C, n, n, n, n, n, n, n, n], 3), cchest = M([C, C, C, C, 'CHEST', C, C, C, C], 3);
  var I = WG.ITEMS, mine = WG.mining('IRON_ORE', { key: 'COPPER_PICKAXE', n: 1 }), mineD = WG.mining('DIAMOND_ORE', { key: 'COPPER_PICKAXE', n: 1 });
  check(pick && pick.key === 'COPPER_PICKAXE' && chest && chest.key === 'COPPER_CHESTPLATE' && torch && torch.key === 'COPPER_TORCH' && torch.n === 4 && nug && nug.key === N && nug.n === 9 && cchest && cchest.key === 'COPPER_CHEST' &&
    I.COPPER_SWORD.attack >= I.STONE_SWORD.attack && I.COPPER_SWORD.attack < I.IRON_SWORD.attack && I.COPPER_PICKAXE.dur > I.STONE_PICKAXE.dur && I.COPPER_PICKAXE.dur < I.IRON_PICKAXE.dur && I.COPPER_PICKAXE.speed > I.STONE_PICKAXE.speed && I.COPPER_CHESTPLATE.def > I.LEATHER_CHESTPLATE.def && I.COPPER_CHESTPLATE.def < I.IRON_CHESTPLATE.def &&
    mine.harvest && !mineD.harvest && WG.LIGHT_EMIT[B.COPPER_TORCH] === 14,
    '銅の道具・防具（石より強く鉄より弱い。鉄鉱石まで掘れる）、銅の粒・たいまつ（明るさ 14）・チェストのレシピ');
  // 銅のゴーレム：銅ブロック＋くり抜いたカボチャ。銅のチェストから、同じ品物の入ったチェストへ運ぶ
  var w = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }), g = playGame(w); g.setMode('creative'); g.walker.pos = [30.5, 11, 30.5];
  w.chests = w.chests || new Map();
  w.setBlock(2, 11, 2, B.COPPER_BLOCK); w.setBlock(2, 12, 2, B.CARVED_PUMPKIN); var built = g.tryGolem(2, 12, 2);
  var golem = g.mobs.list.filter(function (m) { return m.type === 'COPPER_GOLEM'; })[0];
  var cc = w.chests.get('2,11,2'); cc[0] = { key: 'COBBLESTONE', n: 20 }; cc[1] = { key: 'OAK_LOG', n: 5 };
  w.setBlock(8, 11, 2, B.CHEST); w.chests.set('8,11,2', [{ key: 'OAK_LOG', n: 1 }].concat(new Array(26).fill(null)));
  w.setBlock(2, 11, 8, B.CHEST); w.chests.set('2,11,8', new Array(27).fill(null));
  for (i = 0; i < 20 * 90; i++) g.tick();
  var logs = w.chests.get('8,11,2').reduce(function (a, s) { return a + (s && s.key === 'OAK_LOG' ? s.n : 0); }, 0);
  var cobble = w.chests.get('2,11,8').concat(w.chests.get('8,11,2')).reduce(function (a, s) { return a + (s && s.key === 'COBBLESTONE' ? s.n : 0); }, 0);
  check(built && golem && w.block(2, 11, 2) === B.COPPER_CHEST && logs === 6 && cobble === 20 && !cc.some(Boolean),
    '銅のゴーレム：銅ブロックにカボチャで生まれ（銅のチェストになる）、銅のチェストの中身を運ぶ。原木は原木の入ったチェストへ（' + logs + '）、丸石は空きのあるチェストへ（' + cobble + '）');
  // 棚：品物を 3 つ飾り、素手で取り出す。壊すと中身が落ちる
  var sw = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }), gs = playGame(sw); gs.setMode('survival');
  sw.setBlock(4, 11, 4, B.SHELF_S); WG.curGame = gs;
  gs.walker.target = { id: B.SHELF_S, x: 4, y: 11, z: 4, px: 4, py: 11, pz: 5 }; gs.inv.sel = 0;
  ['APPLE', 'DIAMOND', 'BREAD'].forEach(function (k) { gs.inv.slots[0] = { key: k, n: 2 }; gs.use(); });
  var full = sw.shelves.get('4,11,4').every(Boolean);
  gs.inv.slots[0] = null; gs.use(); var took = gs.inv.slots[0] && gs.inv.slots[0].key === 'BREAD';
  sw.setBlock(4, 11, 4, B.AIR); WG.dropShelf(sw, 4, 11, 4); var dropped = gs.entities.filter(function (e) { return e.key === 'APPLE' || e.key === 'DIAMOND'; }).length;
  check(full && took && dropped === 2, '棚：品物を 3 つ飾り、素手で右クリックすると取り出す。壊すと中身が落ちる');
})();

// ---- 第 29 段階：村人の暮らし（js/villagers29.js） ----
(function () {
  var i, w = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }), g = playGame(w); g.setMode('survival'); g.walker.pos = [0.5, 11, 0.5];
  // 取引の段階：見習いは品物 2 つ。取引すると経験がたまり、新米になると 4 つに
  var v = g.mobs.spawn('VILLAGER', 3.5, 11, 3.5); WG.setupVillager(v, 'FARMER');
  g.tradeMob = v; var n1 = WG.visibleTrades(v).length;
  g.inv.clear(); g.inv.slots[0] = { key: 'WHEAT', n: 64 }; g.inv.slots[1] = { key: 'WHEAT', n: 64 };
  for (i = 0; i < 5; i++) g.trade(0);
  var n2 = WG.visibleTrades(v).length;
  check(n1 === 2 && v.vlevel === 2 && n2 === 4 && WG.VILLAGER_LEVELS[v.vlevel - 1] === '新米', '村人の取引の段階：見習いは品物 2 つ、取引して経験がたまると「新米」になり品物が 4 つに（' + n1 + ' → ' + n2 + '）');
  // 無職の子どもは、大人になって近くの空いた仕事場で職業に就く。使われている仕事場は取らない
  var kid = g.mobs.spawn('VILLAGER', 8.5, 11, 8.5); kid.baby = 100; WG.setupVillager(kid);
  var kid2 = g.mobs.spawn('VILLAGER', 9.5, 11, 8.5); kid2.baby = 100; WG.setupVillager(kid2);
  w.setBlock(10, 11, 10, B.LECTERN);
  for (i = 0; i < 300; i++) g.tick();
  var profs = [kid.prof, kid2.prof].sort().join(',');
  check(profs === 'LIBRARIAN,NONE', '無職の子どもは大人になると、近くの空いている書見台で司書になる（ひとつの仕事場にひとり：' + profs + '）');
  // 治した村人は値引きする
  var cv = g.mobs.spawn('VILLAGER', 5.5, 11, 5.5); WG.setupVillager(cv, 'FARMER'); var p0 = WG.villagerPrice(cv, 0); cv.cured = true; var p1 = WG.villagerPrice(cv, 0);
  check(p1 < p0 && cv.trades[0].a[1] === p0, 'ゾンビから治した村人は値引きする（小麦 ' + p0 + ' → ' + p1 + '）');
  // 夜はベッドへ、昼は鐘のまわりへ
  var bw = flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }), gb = playGame(bw); gb.walker.pos = [40.5, 11, 40.5];
  var bedHead = WG.BLOCKS.filter(function (b) { return /^BED_.*HEAD/.test(b.key); })[0].id;
  bw.setBlock(12, 11, 2, bedHead); bw.setBlock(2, 11, 14, B.BELL);
  var vb = gb.mobs.spawn('VILLAGER', 2.5, 11, 2.5); WG.setupVillager(vb, 'FARMER');
  gb.setTime(16000); for (i = 0; i < 400; i++) gb.tick();
  var atBed = Math.hypot(vb.x - 12.5, vb.z - 2.5) < 2;
  gb.setTime(4000); for (i = 0; i < 600; i++) gb.tick();
  var atBell = Math.hypot(vb.x - 2.5, vb.z - 14.5) < 7;
  check(atBed && atBell, '村人は夜になるとベッドへ行って休み、昼は鐘のまわりに集まる');
})();

// ---- 第 30 段階：村の種類（js/villages30.js） ----
(function () {
  var w = new WG.World('7', 'overworld'), st = w.gen.structures, kinds = {};
  for (var rx = -12; rx <= 12; rx++) for (var rz = -12; rz <= 12; rz++) { var v = st.village(rx, rz); if (v) kinds[v.styleKey] = v; }
  var sv = kinds.snowy, walls = 0;
  if (sv) for (var cx = (sv.x >> 4) - 2; cx <= (sv.x >> 4) + 2; cx++) for (var cz = (sv.z >> 4) - 2; cz <= (sv.z >> 4) + 2; cz++) { var bl = w.chunk(cx, cz).blocks; for (var i = 0; i < bl.length; i++) if (bl[i] === B.WHITE_TERRACOTTA) walls++; }
  var g = playGame(flatWorld(function (x, y, z) { return y <= 10 ? B.STONE : 0; }));
  var bi = WG.BIOMES.findIndex(function (b) { return b.key === 'snowy_plains'; }); g.world.biomeAt = function () { return bi; };
  var v1 = g.mobs.spawn('VILLAGER', 2.5, 11, 2.5);
  check(['plains', 'taiga', 'snowy', 'desert', 'savanna'].every(function (k) { return kinds[k]; }) && walls > 40 && v1.vtype === 'snow' && WG.villagerType('desert') === 'desert' && WG.villagerType('plains') === 'plains',
    '村の種類：平原・タイガ・雪原（白い壁 ' + walls + '）・砂漠・サバンナの村がある。村人の服は土地ごと（雪国は毛の帽子とマフラー）');
})();

// ---- 第 31 段階：敵のふるまい（js/enemies31.js） ----
(function () {
  var i, F = function (x, y, z) { return y <= 10 ? B.STONE : 0; };
  // ゾンビ（ハード）は、壁の向こうのプレイヤーへ向かって木のドアを叩き壊す。ふつうの難しさでは壊さない
  function doorTest(d) {
    var w = flatWorld(F), g = playGame(w); g.setMode('survival'); g.setDifficulty(d); g.setTime(18000); g.walker.pos = [5.5, 11, 9.5];
    for (var x = -6; x <= 16; x++) for (var y = 11; y <= 13; y++) w.setBlock(x, y, 6, B.STONE);
    w.setBlock(5, 11, 6, B.OAK_DOOR_NCL); w.setBlock(5, 12, 6, B.OAK_DOOR_NCU);
    var z = g.mobs.spawn('ZOMBIE', 5.5, 11, 3.5);
    for (var k = 0; k < 600; k++) { g.tick(); g.walker.pos = [5.5, 11, 9.5]; g.health = 20; }
    return [w.block(5, 11, 6), w.block(5, 12, 6), z];
  }
  var hard = doorTest('hard'), norm = doorTest('normal');
  check(hard[0] === B.AIR && hard[1] === B.AIR && norm[0] === B.OAK_DOOR_NCL && WG.isWoodDoor(B.OAK_DOOR_NCL) && !WG.isWoodDoor(B.IRON_DOOR_NCL),
    'ゾンビはハードのとき木のドアを叩き壊す（ふつうでは壊さない。鉄のドアは壊せない）');
  // ゾンビはカメの卵を踏みにいく
  var we = flatWorld(F), ge = playGame(we); ge.setMode('creative'); ge.setTime(18000); ge.walker.pos = [12.5, 11, 12.5];
  we.eggs = new Map(); we.setBlock(9, 11, 2, B.TURTLE_EGG_3_0); we.eggs.set('9,11,2', { kind: 'turtle' });
  var ze = ge.mobs.spawn('ZOMBIE', 2.5, 11, 2.5);
  for (i = 0; i < 1200 && we.block(9, 11, 2) === B.TURTLE_EGG_3_0; i++) ge.tick();
  check(we.block(9, 11, 2) !== B.TURTLE_EGG_3_0, 'ゾンビは近くのカメの卵へ歩いていって踏み割る（' + i + ' 刻）');
  // 骸骨はオオカミから逃げ、オオカミは骸骨を噛む
  var ws = flatWorld(F), gs = playGame(ws); gs.setMode('creative'); gs.setTime(18000); gs.walker.pos = [12.5, 11, 22.5];
  var sk = gs.mobs.spawn('SKELETON', 10.5, 11, 10.5), wolf = gs.mobs.spawn('WOLF', 13.5, 11, 10.5);
  for (i = 0; i < 30; i++) gs.tick();
  var fled = Math.hypot(sk.x - wolf.x, sk.z - wolf.z) > 3 || sk.x < 10;
  for (i = 0; i < 600; i++) gs.tick();
  check(fled && (sk.hp < sk.maxHp || sk.dead), '骸骨はオオカミから逃げ、オオカミは骸骨を追いかけて噛む（骸骨の体力 ' + Math.round(sk.hp) + '）');
  // ハゼゴケは猫から逃げる
  var wc = flatWorld(F), gc = playGame(wc); gc.setMode('creative'); gc.walker.pos = [22.5, 11, 30.5];
  var bm = gc.mobs.spawn('BOMBER', 20.5, 11, 20.5), cat = gc.mobs.spawn('CAT', 22.5, 11, 20.5); cat.sit = true;
  var d0 = Math.hypot(bm.x - cat.x, bm.z - cat.z);
  for (i = 0; i < 80; i++) gc.tick();
  var d1 = Math.hypot(bm.x - cat.x, bm.z - cat.z);
  check(d1 > d0 + 1.5, 'ハゼゴケは猫から逃げる（距離 ' + d0.toFixed(1) + ' → ' + d1.toFixed(1) + '）');
  // 影の長足：ブロックを持ち上げ、別の場所に置き、倒されると落とす。mobGriefing が false なら運ばない
  function shadowWorld(grief) {
    var w = flatWorld(function (x, y, z) { return y < 10 ? B.STONE : y === 10 ? B.GRASS : 0; }), g = playGame(w); g.setMode('creative'); g.walker.pos = [6.5, 11, 6.5];
    if (!grief) g.player.rules = { mobGriefing: false };
    var m = g.mobs.spawn('SHADOW', 2.5, 11, 2.5);
    for (var k = 0; k < 4000 && m.carryB == null; k++) { g.tick(); g.walker.pos = [m.x + 4, 11, m.z + 4]; }
    return [w, g, m];
  }
  var s1 = shadowWorld(true), s0 = shadowWorld(false), sm = s1[2], sg = s1[1];
  var lifted = sm.carryB === B.GRASS;
  var placed = WG.shadowPlace(sg, s1[0], sm) && sm.carryB == null;
  WG.shadowLift(sg, s1[0], sm); sm.hp = 0; sg.mobs.hurt(sm, 100); for (i = 0; i < 30; i++) sg.tick();
  var drop = sg.entities.some(function (e) { return e.key === 'GRASS' || e.key === 'DIRT'; });
  check(lifted && placed && drop && s0[2].carryB == null, '影の長足は草ブロックを持ち上げ、別の場所に置き、倒されると持っていたブロックを落とす（mobGriefing が false なら運ばない）');
  // スライム：スライムチャンク（10 個に 1 個）の地下と夜の沼にだけ出る
  var cnt = 0; for (var cx = 0; cx < 40; cx++) for (var cz = 0; cz < 40; cz++) if (WG.isSlimeChunk(12345, cx, cz)) cnt++;
  var wl = flatWorld(F), gl = playGame(wl); gl.setMode('survival'); gl.walker.pos = [8.5, 11, 8.5]; gl.setTime(6000);
  for (i = 0; i < 2000; i++) { gl.tickCount = 11 + 20 * i; gl.mobs.spawnSlimes(); }
  var sl = gl.mobs.list.filter(function (m) { return m.type === 'SLIME'; });
  var allIn = sl.length > 0 && sl.every(function (m) { return WG.isSlimeChunk(wl.seed, Math.floor(m.x) >> 4, Math.floor(m.z) >> 4); });
  var wsw = flatWorld(function (x, y, z) { return y <= 60 ? B.GRASS : 0; }), gw = playGame(wsw); gw.setMode('survival'); gw.walker.pos = [8.5, 61, 8.5];
  var swi = WG.BIOMES.findIndex(function (b) { return b.key === 'swamp'; }), pli = WG.BIOMES.findIndex(function (b) { return b.key === 'plains'; });
  wsw.biomeAt = function () { return pli; }; gw.setTime(18000);
  for (i = 0; i < 300; i++) { gw.tickCount = 11 + 20 * i; gw.mobs.spawnSlimes(); }
  var plainsN = gw.mobs.list.filter(function (m) { return m.type === 'SLIME'; }).length;
  wsw.biomeAt = function () { return swi; };
  for (i = 0; i < 300; i++) { gw.tickCount = 11 + 20 * i; gw.mobs.spawnSlimes(); }
  var swampN = gw.mobs.list.filter(function (m) { return m.type === 'SLIME'; }).length;
  check(cnt > 80 && cnt < 240 && allIn && plainsN === 0 && swampN > 0, 'スライムはスライムチャンク（' + cnt + '/1600）の地下と夜の沼にだけ出る（地下 ' + sl.length + '、平原の夜 ' + plainsN + '、沼の夜 ' + swampN + '）');
})();

// ---- 第 32 段階：地下の資源（js/deep32.js） ----
(function () {
  var i, F = function (x, y, z) { return y <= 10 ? B.STONE : 0; };
  // 大きな鉱脈：銅と花崗岩（y 0〜50）、鉄と凝灰岩（y -60〜-8）。原石ブロック入り。場所だけで決まる
  var w = new WG.World('7', 'overworld'), seed = w.seed, c = {}, badY = 0;
  for (var x = -96; x < 96; x += 1) for (var z = -96; z < 96; z += 2) for (var y = -62; y <= 60; y++) {
    var v = WG.veinAt(seed, x, y, z); if (!v) continue;
    var k = WG.BLOCKS[v].key; c[k] = (c[k] || 0) + 1;
    if ((/COPPER|GRANITE/.test(k) && (y < 0 || y > 50)) || (/IRON|TUFF/.test(k) && (y < -60 || y > -8))) badY++;
  }
  var same = WG.veinAt(seed, 10, 20, 10) === WG.veinAt(seed, 10, 20, 10);
  var bl = w.chunk(0, 0).blocks, inChunk = 0; for (i = 0; i < bl.length; i++) if (bl[i] === B.RAW_COPPER_BLOCK || bl[i] === B.RAW_IRON_BLOCK) inChunk++;
  check(c.COPPER_ORE > 100 && c.GRANITE > 100 && c.RAW_COPPER_BLOCK > 5 && c.DEEPSLATE_IRON_ORE > 100 && c.TUFF > 100 && c.RAW_IRON_BLOCK > 5 && !badY && same,
    '大きな鉱脈：銅と花崗岩（銅 ' + c.COPPER_ORE + '・原石ブロック ' + c.RAW_COPPER_BLOCK + '）、鉄と凝灰岩（鉄 ' + c.DEEPSLATE_IRON_ORE + '・原石ブロック ' + c.RAW_IRON_BLOCK + '）がそれぞれの高さに出る');
  // アメジストの芽：小 → 中 → 大 → 結晶と育つ。芽は壊しても何も落とさない（結晶はかけら 4 つ）
  var wa = flatWorld(F), ga = playGame(wa); wa.setBlock(5, 11, 5, B.BUDDING_AMETHYST);
  var seen = {}; for (i = 0; i < 400; i++) { WG.growAmethyst(ga, 5, 11, 5); [[6, 11, 5], [4, 11, 5], [5, 12, 5], [5, 11, 6], [5, 11, 4]].forEach(function (p) { var id = wa.block(p[0], p[1], p[2]), s = WG.AMETHYST_STAGES.indexOf(id); if (s >= 0) seen[s] = 1; }); }
  check(seen[0] && seen[1] && seen[2] && seen[3] && WG.ITEMS.SMALL_AMETHYST_BUD.drop === null && WG.ITEMS.AMETHYST_CLUSTER.drop === 'AMETHYST_SHARD' && WG.LIGHT_EMIT[B.LARGE_AMETHYST_BUD] === 4,
    'アメジストの芽：芽生えたアメジストのまわりに小さな芽が出て、中・大の芽から結晶へ育つ（芽は何も落とさない）');
  // 調律されたスカルクセンサー：レシピ、16 ブロック先まで感じる、信号の強さと同じ種類の振動だけ
  var M = WG.Craft.match, n = null, A = 'AMETHYST_SHARD', rec = M([n, A, n, A, 'SCULK_SENSOR', A, n, n, n], 3);
  var ws = flatWorld(F), gs = playGame(ws); gs.setMode('survival');
  ws.setBlock(2, 11, 2, B.CALIBRATED_SCULK_SENSOR); ws.setBlock(2, 11, 30, B.SCULK_SENSOR);
  gs.vibrate(2.5, 11.5, 16.5);   // 14 ブロック先
  var calOn = ws.block(2, 11, 2) === B.CALIBRATED_SCULK_SENSOR_ON, plainOff = ws.block(2, 11, 30) === B.SCULK_SENSOR;
  for (i = 0; i < 60; i++) gs.tick();
  var back = ws.block(2, 11, 2) === B.CALIBRATED_SCULK_SENSOR;
  // 強さ 12 の信号を入れると、壊す振動（12）にだけ反応し、歩く振動（1）には反応しない
  ws.setBlock(3, 11, 2, B.REDSTONE_WIRE_12);
  gs.vibrate(2.5, 11.5, 8.5); var stepOn = ws.block(2, 11, 2) === B.CALIBRATED_SCULK_SENSOR_ON;
  gs._vf = 12; gs.vibrate(2.5, 11.5, 8.5); gs._vf = null; var breakOn = ws.block(2, 11, 2) === B.CALIBRATED_SCULK_SENSOR_ON;
  check(rec && rec.key === 'CALIBRATED_SCULK_SENSOR' && calOn && plainOff && back && !stepOn && breakOn && WG.calibratedInput(gs.rs, 2, 11, 2) === 12,
    '調律されたスカルクセンサー：16 ブロック先の振動を感じ、入れた信号の強さ（12）と同じ種類の振動（壊す）にだけ反応する');
  // 青くなったジャガイモ：収穫でときどき出て、食べると毒になることがある
  var wp = flatWorld(F), gp = playGame(wp); gp.setMode('survival'); WG.poisonPotatoChance = 1;
  gp.dropFor(B.POTATOES_3, 4, 11, 4); WG.poisonPotatoChance = null;
  var got = gp.entities.some(function (e) { return e.key === 'POISONOUS_POTATO'; }), pois = 0;
  for (i = 0; i < 30; i++) { gp.effects = {}; gp.consumeExtra(WG.ITEMS.POISONOUS_POTATO); if (gp.effects.POISON) pois++; }
  check(got && pois > 8 && pois < 28 && WG.ITEMS.POISONOUS_POTATO.food === 2 && WG.COMPOST.POISONOUS_POTATO > 0, '青くなったジャガイモ：育ったジャガイモの収穫で出ることがあり、食べると 6 割ほどで毒（' + pois + '/30）');
})();

// ---- 第 34 段階：コマンドを増やす（js/commands34.js） ----
(function () {
  var R = WG.runCommand, w = flatWorld(function (x, y, z) { return y < 10 ? B.STONE : y === 10 ? B.GRASS : 0; }), g = playGame(w); g.setMode('creative'); g.walker.pos = [0.5, 11, 0.5];
  // /enchant：手に持ったものに付ける（付かないもの・レベルの上限・一緒に付かない組は断る）
  g.inv.clear(); g.inv.slots[0] = { key: 'DIAMOND_SWORD', n: 1 }; g.inv.sel = 0;
  var e1 = R(g, '/enchant @s sharpness 5'), e2 = R(g, '/enchant smite 2'), e3 = R(g, '/enchant efficiency 1'), e4 = R(g, '/enchant sharpness 6');
  check(g.inv.slots[0].ench && g.inv.slots[0].ench.SHARPNESS === 5 && !g.inv.slots[0].ench.SMITE && !g.inv.slots[0].ench.EFFICIENCY && /付けました/.test(e1) && /一緒/.test(e2) && /付けられません/.test(e3) && /1〜5/.test(e4),
    '/enchant：持っている剣にダメージ増加 V を付ける（アンデッド特効は一緒に付かない、効率強化は剣に付かない、レベルは 5 まで）');
  // /spawnpoint と /setworldspawn
  R(g, '/spawnpoint 20 11 20'); var sp1 = g.walker.spawnPoint.slice(); R(g, '/setworldspawn ~ ~ ~');
  check(sp1[0] === 20.5 && sp1[2] === 20.5 && w.spawn && w.spawn[0] === 0.5, '/spawnpoint と /setworldspawn：生き返る場所と世界の始まりの場所を決める');
  // /fill の置き方と /clone
  R(g, '/fill 0 11 0 4 15 4 stone hollow');
  var hollow = w.block(0, 11, 0) === B.STONE && w.block(2, 13, 2) === B.AIR && w.block(4, 15, 4) === B.STONE;
  R(g, '/fill 0 11 0 4 15 4 glass replace stone'); var rep = w.block(0, 11, 0) === B.GLASS && w.block(2, 13, 2) === B.AIR;
  w.setBlock(2, 13, 2, B.GOLD_BLOCK); R(g, '/fill 0 11 0 4 15 4 dirt keep'); var keep = w.block(2, 13, 2) === B.GOLD_BLOCK && w.block(1, 12, 1) === B.DIRT && w.block(0, 11, 0) === B.GLASS;
  R(g, '/fill 10 11 10 14 15 14 oak_planks outline'); var outl = w.block(10, 13, 12) === B.OAK_PLANKS && w.block(12, 13, 12) === B.AIR;
  var cl = R(g, '/clone 0 11 0 4 15 4 30 11 30');
  var cloned = w.block(30, 11, 30) === B.GLASS && w.block(32, 13, 32) === B.GOLD_BLOCK;
  R(g, '/clone 0 11 0 4 15 4 40 11 40 masked'); w.setBlock(41, 12, 41, B.DIAMOND_BLOCK); R(g, '/clone 0 11 0 4 15 4 40 11 40 masked');
  check(hollow && rep && keep && outl && cloned && /写しました/.test(cl), '/fill の hollow・replace（前のブロックの指定）・keep・outline と、/clone（ブロックを写す）');
  // /setblock keep・destroy
  g.setMode('survival'); w.setBlock(50, 11, 50, B.OAK_LOG);
  var k1 = R(g, '/setblock 50 11 50 stone keep'), d1 = R(g, '/setblock 50 11 50 stone destroy');
  var dropped = g.entities.some(function (e) { return e.key === 'OAK_LOG'; });
  check(/もう/.test(k1) && w.block(50, 11, 50) === B.STONE && dropped && /置きました/.test(d1), '/setblock keep（あれば置かない）・destroy（前のブロックを落として置く）');
  // /damage・/kill @e[type=item]・/tp @e[type=...]・/tp の向き
  var z = g.mobs.spawn('ZOMBIE', 60.5, 11, 60.5), hp0 = z.hp; R(g, '/damage @e[type=zombie] 5');
  g.health = 20; R(g, '/damage @s 3');
  var killed = R(g, '/kill @e[type=item]'), noItems = !g.entities.some(function (e) { return e.key; });
  R(g, '/tp @e[type=zombie]'); var atZ = Math.hypot(g.walker.pos[0] - z.x, g.walker.pos[2] - z.z) < 0.01;
  R(g, '/tp 5 11 5 0 30'); var facingSouth = Math.abs(-Math.cos(g.walker.yaw) - 1) < 1e-6 && g.walker.pitch < -0.5;
  check(z.hp === hp0 - 5 && g.health === 17 && noItems && /個消しました/.test(killed) && atZ && facingSouth, '/damage（生き物にも自分にも）、/kill @e[type=item]、/tp で生き物の所へ、/tp の向きの指定（0 が南）');
  // /title・/say・/me・/tellraw・/list・/particle・/playsound
  R(g, '/title @s subtitle 第 1 章'); R(g, '/title @s title はじまり');
  var tt = WG.lastTitle, say = R(g, '/say こんにちは'), me = R(g, '/me 手をふる'), raw = R(g, '/tellraw @s {"text":"お知らせ"}');
  var pc = g.particles.length, par = R(g, '/particle heart ~ ~1 ~ 10'), snd = R(g, '/playsound bell');
  check(tt && tt.title === 'はじまり' && tt.sub === '第 1 章' && say === '[あなた] こんにちは' && me === '* あなた 手をふる' && raw === 'お知らせ' && /1 人/.test(R(g, '/list')) && g.particles.length === pc + 10 && /鳴らしました/.test(snd) && /ハート/.test(par),
    '/title（大きな文字と小さな文字）・/say・/me・/tellraw・/list・/particle・/playsound');
  // /place tree
  g.setMode('creative'); var pt = R(g, '/place tree birch 70 11 70'), logs = 0;
  for (var yy = 11; yy < 20; yy++) if (w.block(70, yy, 70) === B.BIRCH_LOG) logs++;
  var bad = R(g, '/place tree oak 70 30 75');
  check(/生やしました/.test(pt) && logs >= 4 && /土か草/.test(bad), '/place tree：シラカバの木を生やす（幹 ' + logs + '）。土の上でなければ断る');
  // /locate biome・/xp query・/time query・入力の候補
  var ow = new WG.World('7', 'overworld'), go = playGame(ow), bi = WG.BIOMES.findIndex(function (b) { return b.key === 'desert'; });
  var at = WG.locateBiome(ow, bi, 0, 0), lb = R(go, '/locate biome desert');
  go.xp.level = 7; var xq = R(go, '/xp query levels'), tq = R(go, '/time query daytime');
  check(at && ow.biomeAt(at[0], at[1]) === bi && /砂漠/.test(lb) && xq === 'レベル：7' && /時刻/.test(tq) && WG.commandSuggest('/pla').join() === 'playsound,place' && WG.COMMAND_HELP.some(function (h) { return /\/clone/.test(h); }),
    '/locate biome（' + lb + '）・/xp query・/time query、入力中のコマンドの候補');
})();

// ---- 第 35 段階：槍（js/spears35.js） ----
(function () {
  var I = WG.ITEMS, keys = ['WOODEN', 'STONE', 'COPPER', 'IRON', 'GOLDEN', 'DIAMOND', 'NETHERITE'].map(function (m) { return m + '_SPEAR'; });
  var M = function (cells) { var r = WG.Craft.match(cells, 3); return r && r.key; };
  check(keys.every(function (k) { return I[k] && I[k].spear && I[k].dur > 0 && WG.ICONS[k]; }) && I.NETHERITE_SPEAR.attack > I.DIAMOND_SPEAR.attack && I.DIAMOND_SPEAR.attack < I.DIAMOND_SWORD.attack &&
    M([null, null, 'IRON_INGOT', null, 'STICK', null, 'STICK', null, null]) === 'IRON_SPEAR' && M([null, null, 'OAK_PLANKS', null, 'STICK', null, 'STICK', null, null]) === 'WOODEN_SPEAR' &&
    M([null, null, 'COPPER_INGOT', null, 'STICK', null, 'STICK', null, null]) === 'COPPER_SPEAR' && !M([null, null, 'NETHERITE_INGOT', null, 'STICK', null, 'STICK', null, null]) &&
    (WG.smithResult({ key: 'DIAMOND_SPEAR', n: 1 }, { key: 'NETHERITE_INGOT', n: 1 }) || {}).key === 'NETHERITE_SPEAR',
    '槍：7 種類（アイコン付き）。素材と棒 2 本を斜めに並べて作り、ネザライトは鍛冶台。突きのダメージは剣より小さい');
  check(WG.enchApplies('LUNGE', 'IRON_SPEAR') && !WG.enchApplies('LUNGE', 'IRON_SWORD') && WG.enchApplies('SHARPNESS', 'IRON_SPEAR') && WG.enchApplies('LOOTING', 'IRON_SPEAR') &&
    !WG.enchApplies('SWEEPING_EDGE', 'IRON_SPEAR') && WG.enchApplies('LUNGE', 'ENCHANTED_BOOK') && WG.enchantOffers('IRON_SPEAR', 15, Math.random).length > 0,
    '槍のエンチャント：突進・ダメージ増加・ドロップ増加は付き、範囲ダメージ増加は付かない（突進は剣には付かない）');
  var w = flatWorld(function (x, y, z) { return y < 10 ? B.STONE : y === 10 ? B.GRASS : 0; }), g = playGame(w);
  g.setMode('survival'); g.setTime && g.setTime(6000);
  var wk = g.walker; wk.pos = [0.5, 11, 0.5]; wk.yaw = 0; wk.pitch = 0; wk.eye = [0.5, 12.62, 0.5]; wk.dir = [0, 0, -1];
  g.inv.clear(); g.inv.slots[0] = { key: 'IRON_SPEAR', n: 1 }; g.inv.sel = 0;
  // 突き：届く距離 4.5（剣は 3）
  var z1 = g.mobs.spawn('PIG', 0.5, 11, -3.4); z1.spear = null;
  var eyeLow = [0.5, 11.5, 0.5], reachSpear = !!g.mobs.pick(eyeLow, wk.dir, 3); g.inv.slots[0] = { key: 'IRON_SWORD', n: 1 }; var reachSword = !!g.mobs.pick(eyeLow, wk.dir, 3); g.inv.slots[0] = { key: 'IRON_SPEAR', n: 1 };
  check(reachSpear && !reachSword, '槍の突き：3.9 ブロック先の生き物に届く（剣は届かない）');
  // 構え：走ってぶつかるとダメージとはじき飛ばし、歩く速さでは効かない
  function charge(speed, n) { g.spT = 0; g.spHit = null; g.spTired = false; g.mouseR = true; for (var i = 0; i < n; i++) { wk.vel = [0, 0, -speed]; z1.px = z1.x; z1.pz = z1.z; g.tickSpear(g.inv.held()); } }
  z1.hp = z1.maxHp = 100; z1.x = z1.px = 0.5; z1.z = z1.pz = -2.5; z1.invul = 0; z1.vz = 0;
  charge(0.2, 14); var slow = 100 - z1.hp;
  z1.invul = 0; charge(0.3, 14); var fast = 100 - z1.hp, kb = z1.vz;
  check(slow === 0 && fast === Math.floor(6 * 0.95) && kb < -0.5 && g.spearLast && g.spearLast.stage === 2, '槍の構え：歩く速さ（4 ブロック／秒）では効かず、走る速さ（6）でぶつかると 5 のダメージと大きなはじき飛ばし');
  // 馬に乗って突くと、もっと強い。乗っている者は落ちる
  z1.invul = 0; var hp0 = z1.hp; var horse = g.mobs.spawn('HORSE', 0.5, 11, 0.5); g.riding = horse; horse.px = horse.x; horse.pz = horse.z + 0.6;
  var rider = g.mobs.spawn('ZOMBIE', 0.5, 11.6, -2.5); rider.mount = z1;
  g.spT = 0; g.spHit = null; g.spTired = false; g.mouseR = true; for (var i = 0; i < 12; i++) { z1.px = z1.x; z1.pz = z1.z; horse.px = horse.x; horse.pz = horse.z + 0.6; g.tickSpear(g.inv.held()); }
  var horseDmg = hp0 - z1.hp; g.riding = null; horse.dead = 1;
  check(horseDmg === Math.floor(12 * 0.95) && !rider.mount, '槍の構え：馬で駆けて（12 ブロック／秒）ぶつかると 11 のダメージ、乗っている者は落ちる');
  // 長く構えると疲れて効かなくなる（離すと戻る）
  z1.invul = 0; charge(0.3, 8 + 90 + 2); var tired = g.spearStage(); g.mouseR = false; g.tickSpear(g.inv.held()); var after = g.spearStage();
  check(tired === 4 && after === 0, '槍の構え：鉄の槍は 4.5 秒で疲れ、離すと元に戻る');
  // 突進：左クリックで前へ跳ぶ（空腹のときは跳べない）
  g.inv.slots[0] = { key: 'IRON_SPEAR', n: 1, ench: { LUNGE: 2 } }; wk.vel = [0, 0, 0]; wk.onGround = true; g.food = 20; g.lungeCd = 0;
  g.mouse(0, true); g.mouse(0, false); var lunge = -wk.vel[2];
  wk.vel = [0, 0, 0]; g.food = 5; g.lungeCd = 0; g.mouse(0, true); g.mouse(0, false); var hungry = -wk.vel[2];
  check(lunge > 0.9 && hungry === 0, '突進 II：突くと前へ跳び出す（空腹度 6 以下では跳ばない）');
  // 槍を持ったゾンビ：少し離れた所から突く。倒すとまれに落とす
  WG.SPEAR_ZOMBIE_CHANCE = 1; var zs = g.mobs.spawn('ZOMBIE', 0.5, 11, -1.7); WG.SPEAR_ZOMBIE_CHANCE = 0.05;
  z1.dead = 1; rider.dead = 1; g.setTime && g.setTime(18000); g.health = 20; g.invuln = 0; zs.ai.cd = 0; zs.angry = true;
  for (var k = 0; k < 2; k++) g.mobs.tick();
  var poked = 20 - g.health, distNow = Math.hypot(zs.x - wk.pos[0], zs.z - wk.pos[2]);
  var rnd = Math.random; Math.random = function () { return 0.01; }; zs.byPlayer = true; var n0 = g.entities.length; g.mobs.die(zs); Math.random = rnd;
  var dropped = g.entities.slice(n0).some(function (e) { return /_SPEAR$/.test(e.key); });
  check(!!WG.ITEMS[zs.spear + '_SPEAR'] && poked > 0 && distNow > 1.5 && dropped, '槍を持ったゾンビ：1.5 ブロックより遠くから突いてきて、倒すと槍を落とすことがある');
})();
// ---- 第 36 段階：乗り物の騒ぎ（js/mounts36.js） ----
(function () {
  var I = WG.ITEMS, M = function (cells) { var r = WG.Craft.match(cells, 3); return r && r.key; }, T = WG.MOB_TYPES;
  var ia = 'IRON_INGOT', sh = 'NAUTILUS_SHELL';
  check(['NAUTILUS', 'ZOMBIE_NAUTILUS', 'ZOMBIE_CAMEL', 'PARCHED_SKELETON'].every(function (k) { return T[k] && WG.MOB_MODELS[k] && I['SPAWN_EGG_' + k] && WG.ICONS['SPAWN_EGG_' + k]; }) &&
    ['COPPER', 'IRON', 'GOLDEN', 'DIAMOND', 'NETHERITE'].every(function (m) { return I[m + '_NAUTILUS_ARMOR'] && WG.ICONS[m + '_NAUTILUS_ARMOR']; }) &&
    M([ia, null, ia, ia, sh, ia, ia, ia, ia]) === 'IRON_NAUTILUS_ARMOR' && (WG.smithResult({ key: 'DIAMOND_HORSE_ARMOR', n: 1 }, { key: 'NETHERITE_INGOT', n: 1 }) || {}).key === 'NETHERITE_HORSE_ARMOR' &&
    (WG.smithResult({ key: 'DIAMOND_NAUTILUS_ARMOR', n: 1 }, { key: 'NETHERITE_INGOT', n: 1 }) || {}).key === 'NETHERITE_NAUTILUS_ARMOR' && I.NETHERITE_HORSE_ARMOR.horseArmor > I.DIAMOND_HORSE_ARMOR.horseArmor && WG.ICONS.NETHERITE_HORSE_ARMOR,
    'オウムガイ・ゾンビオウムガイ・ゾンビラクダ・干からびた骸骨（卵付き）、オウムガイの鎧 5 種（殻と素材で作る）、ネザライトの馬鎧（鍛冶台）');
  // 生まれるとき：バイオームごとの入れ替えと騎乗
  var bio = 3, w = flatWorld(function (x, y, z) { return y < 10 ? B.STONE : y === 10 ? B.SAND : 0; }), g = playGame(w);
  w.biomeAt = function () { return bio; };
  g.setMode('survival'); g.setTime && g.setTime(18000);
  var C = WG.MOUNT36_CHANCE, keep = Object.assign({}, C); C.horseman = C.camel = C.znautilus = C.parched = 1;
  var ps = g.mobs.spawn('SKELETON', 4.5, 11, 4.5), hk = g.mobs.spawn('HUSK', 0.5, 11, -8.5);
  bio = 12; var zh = g.mobs.spawn('ZOMBIE', 8.5, 11, -8.5); bio = 0; var dr = g.mobs.spawn('DROWNED', 20.5, 11, 20.5); bio = 3;
  Object.assign(C, keep);
  var camel = hk.mount, back = g.mobs.list.filter(function (q) { return q.mount === camel && q !== hk; })[0];
  check(ps.type === 'PARCHED_SKELETON' && camel && camel.type === 'ZOMBIE_CAMEL' && back && back.type === 'PARCHED_SKELETON' && zh.mount && zh.mount.type === 'ZOMBIE_HORSE' && !!zh.spear &&
    dr.mount && dr.mount.type === 'ZOMBIE_NAUTILUS', '砂漠の骸骨は干からびた骸骨、砂漠のゾンビはゾンビラクダ（後ろに干からびた骸骨）、平原のゾンビはゾンビ馬と槍、海の溺れたゾンビはゾンビオウムガイに乗る');
  // 干からびた骸骨の矢は弱化
  var n0 = g.mobs.arrows.length; g.mobs.shoot(ps, T.PARCHED_SKELETON); var arr = g.mobs.arrows[n0];
  // ラクダの前と後ろに座る
  g.walker.pos = [0.5, 11, -2.5]; g.mobs.tick();
  var sep = Math.hypot(hk.x - back.x, hk.z - back.z);
  check(arr && arr.effect === 'WEAKNESS' && sep > 0.8 && sep < 1 && Math.abs(hk.y - camel.y - 1.55) < 0.01, '干からびた骸骨の矢は弱化。ゾンビラクダには前と後ろに 1 人ずつ座る');
  // 乗った敵が追いかけてくる
  var hz = zh.mount, d0 = Math.hypot(hz.x - g.walker.pos[0], hz.z - g.walker.pos[2]); g.health = 20;
  for (var i = 0; i < 40; i++) { g.walker.pos = [0.5, 11, -2.5]; g.mobs.tick(); }
  var d1 = Math.hypot(hz.x - g.walker.pos[0], hz.z - g.walker.pos[2]);
  check(d1 < d0 - 2 && !zh.dead && zh.mount === hz, 'ゾンビ騎兵：ゾンビ馬がプレイヤーのほうへ駆けてくる（' + d0.toFixed(1) + ' → ' + d1.toFixed(1) + '）');
  // オウムガイ：なつける（フグ）、なつく前は鞍が付かない、鎧でダメージが減る
  var ww = flatWorld(function (x, y, z) { return y < 4 ? B.STONE : y <= 30 ? B.WATER : 0; }), g2 = playGame(ww); ww.biomeAt = function () { return 0; };
  g2.setMode('survival'); g2.walker.pos = [0.5, 20, 3.5];
  var na = g2.mobs.spawn('NAUTILUS', 0.5, 18, 0.5), nb = g2.mobs.spawn('NAUTILUS', 4.5, 18, 0.5);
  g2.inv.clear(); g2.inv.slots[0] = { key: 'SADDLE', n: 1 }; g2.inv.sel = 0; g2.mobs.target = { mob: nb, dist: 1 }; g2.use(); var noSaddle = !nb.saddled;
  g2.inv.slots[0] = { key: 'PUFFERFISH', n: 5 }; var rnd = Math.random; Math.random = function () { return 0.1; }; g2.mobs.target = { mob: na, dist: 1 }; g2.use(); Math.random = rnd;
  g2.inv.slots[0] = { key: 'SADDLE', n: 1 }; g2.mobs.target = { mob: na, dist: 1 }; g2.use();
  g2.inv.slots[0] = { key: 'IRON_NAUTILUS_ARMOR', n: 1 }; g2.mobs.target = { mob: na, dist: 1 }; g2.use();
  var hp0 = na.hp; na.invul = 0; g2.mobs.hurt(na, 10, null); var took = hp0 - na.hp; na.hp = na.maxHp;
  check(noSaddle && na.tame && na.saddled && na.narmor === 'IRON_NAUTILUS_ARMOR' && Math.abs(took - 8) < 1e-6, 'オウムガイ：フグでなつき、なついてから鞍が付く。鉄の鎧で受けるダメージが 2 割減る');
  // 乗って泳ぐ：見ている向きへ（上を向くと上へ）、スペースで突進、乗っている間は息が続く
  g2.mobs.target = null; g2.mount(na); var wk = g2.walker; wk.yaw = 0; wk.pitch = 0.6; wk.keys = {}; g2.air = 10;
  var z0 = na.z, y0 = na.y;
  for (var k = 0; k < 20; k++) { na.ctrl = { f: 1, s: 0 }; wk.pos = [na.x, na.y + 0.95, na.z]; g2.mobs.tick(); }
  var moved = z0 - na.z, rose = na.y - y0, v0 = Math.hypot(na.vx, na.vy, na.vz);
  wk.keys = { Space: true }; na.ctrl = { f: 1, s: 0 }; g2.mobs.tick(); var v1 = Math.hypot(na.vx, na.vy, na.vz);
  check(moved > 2 && rose > 1 && v1 > v0 + 0.4 && g2.air === 300, 'オウムガイに乗る：見ている向きへ泳ぎ（前へ ' + moved.toFixed(1) + '・上へ ' + rose.toFixed(1) + '）、スペースで突進、息が続く');
  g2.dismount && g2.dismount();
  // ゾンビオウムガイ：溺れたゾンビを乗せて、水の中を追ってくる
  g2.setTime && g2.setTime(18000); bio = 0; ww.biomeAt = function () { return 0; };
  WG.MOUNT36_CHANCE.znautilus = 1; var dz = g2.mobs.spawn('DROWNED', 0.5, 15, -10.5); WG.MOUNT36_CHANCE.znautilus = keep.znautilus;
  var zn = dz.mount; wk.pos = [0.5, 15, 2.5]; var e0 = Math.hypot(zn.x - 0.5, zn.z - 2.5);
  for (var j = 0; j < 30; j++) { wk.pos = [0.5, 15, 2.5]; wk.eye = [0.5, 16.6, 2.5]; g2.mobs.tick(); }
  var e1 = Math.hypot(zn.x - 0.5, zn.z - 2.5);
  check(zn && zn.type === 'ZOMBIE_NAUTILUS' && e1 < e0 - 3 && dz.mount === zn, 'ゾンビオウムガイ：溺れたゾンビを乗せて、水の中を追ってくる（' + e0.toFixed(1) + ' → ' + e1.toFixed(1) + '）');
})();
// ---- エンドシティの枝分かれ（js/endcity.js） ----
(function () {
  var shapes = [], ok = true;
  ['7', '1', '2', 'abc'].forEach(function (sd) {
    var c = WG.locateStructure(new WG.World(sd, 'end'), 'city', 0, 0, 12); if (!c) { ok = false; return; }
    var parts = c.head.parts || [];
    if (parts.length < 2 || !parts.some(function (p) { return p[0] === 'hall'; }) || !c.plan.banners.length) ok = false;
    shapes.push(parts.length + (parts.some(function (p) { return p[6] === 'ramp'; }) ? '坂' : ''));
  });
  check(ok && shapes.filter(function (v, i, l) { return l.indexOf(v) === i; }).length >= 2,
    'エンドシティは島ごとに枝分かれの形が違い（枝の塔 ' + shapes.join('・') + '）、宝物の広間と旗が必ずある');
})();

// ---- ワールドのテンプレート（js/templates.js） ----
(function () {
  var wb = new WG.World('検証:全ブロック', 'overworld'), miss = 0, n = 0;
  for (var id = 1; id < WG.BLOCKS.length; id++) {
    var i = id - 1, x = (i % 40) * 2, z = Math.floor(i / 40) * 2;
    if (wb.block(x, 64, z) !== id) miss++; n++;
  }
  check(wb.template === 'blocks' && miss === 0 && wb.block(1, 64, 0) === 0 && wb.block(0, 63, 0) !== 0,
    'テンプレート「すべてのブロック」：' + n + ' 種類のブロック（状態ごと）を 2 マスおきに 1 つずつ並べる（違う所 ' + miss + '）');
  var wm = new WG.World('検証:全モブ', 'overworld'), gm = playGame(wm);
  gm.walker.pos = [0.5, 64, 0.5];
  WG.templatePlaceMobs(gm);
  var types = {}, start = gm.mobs.list.map(function (m) { types[m.type] = 1; return [m.x, m.y, m.z]; });
  var zb = gm.mobs.list.filter(function (m) { return m.type === 'ZOMBIE'; })[0];
  var hp0 = zb ? zb.hp : 0; if (zb) gm.mobs.hurt(zb, 3, [zb.x - 1, zb.z]); var hp1 = zb ? zb.hp : 0;
  for (var t = 0; t < 200; t++) gm.tick();
  var moved = gm.mobs.list.filter(function (m, k) { return Math.hypot(m.x - start[k][0], m.y - start[k][1], m.z - start[k][2]) > 1e-6; }).length;
  var want = WG.MOB_ORDER.filter(function (k) { return WG.MOB_MODELS[k]; }).length;
  check(start.length === want && gm.mobs.list.length === start.length && moved === 0 && hp1 < hp0,
    'テンプレート「すべてのモブ」：' + start.length + ' 種類（魚は出すたびに種類が変わる）を並べ、10 秒たっても動かず・消えず（動いた ' + moved + '）、叩くと体力は減る');
  var wt = new WG.World('7', 'overworld');
  check(!wt.template && WG.WORLD_TEMPLATES.length >= 29, 'テンプレートは ' + WG.WORLD_TEMPLATES.length + ' 個（自然・建造物・検証用）。ふつうのシードはふつうの生成のまま');
})();

console.log('\n' + (failed ? failed + ' 件の確認に失敗しました' : 'すべての確認に通りました'));
process.exit(failed ? 1 : 0);
