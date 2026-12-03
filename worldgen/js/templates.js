// ワールドのテンプレート（試運転・確認用）
// ・自然と建造物：シード 7 の中の決まった場所へ、クリエイティブ（地下や水中はスペクテイター）で飛んでいく。
//   場所は tools/find_templates.js で探したもの（生成が変わったら、もう一度探して PLACES を貼り直す）
// ・検証用の平らなワールド：シードの文字で見分ける（セーブ・ロードでもそのまま戻る）
//   「検証:全ブロック」… すべてのブロックのすべての状態（向き・段階・点灯など、ブロックの番号ごと）を 1 つずつ並べる
//   「検証:全モブ」……… すべての生き物を並べ、その場から動かないように止めておく（叩けば体力は減る）
(function (G) {
  'use strict';
  var WG = G.WG = G.WG || {};
  var B = WG.B, BI = WG.BI;
  var SEED = '7', BLOCK_SEED = '検証:全ブロック', MOB_SEED = '検証:全モブ';

  // [id, 名前, 区分, 次元, x, z, y（なければ地表）, 見方]  見方：above = 斜め上から見下ろす、peak = 頂上に立つ、inside = 中に入る（スペクテイター）
  var PLACES = [
    ['mountain', '山（とがった峰）', 'nature', 'overworld', 192, -180, 233, 'peak'],
    ['river', '川', 'nature', 'overworld', -8, 0, 62, 'above'],
    ['ocean', '海（深い海）', 'nature', 'overworld', 42, 204, 62, 'above'],
    ['village', '村（タイガ）', 'nature', 'overworld', -171, -344, null, 'above'],
    ['village_plains', '村（平原）', 'nature', 'overworld', 178, -406, null, 'above'],
    ['village_snowy', '村（雪原）', 'nature', 'overworld', 363, -694, null, 'above'],
    ['village_desert', '村（砂漠）', 'nature', 'overworld', 591, 403, null, 'above'],
    ['village_savanna', '村（サバンナ）', 'nature', 'overworld', 1098, 2182, null, 'above'],
    ['trail_ruins', '遺跡（道の遺跡）', 'nature', 'overworld', 350, -92, 71, 'above'],
    ['desert_pyramid', '砂漠のピラミッド', 'struct', 'overworld', 244, 33, 67, 'above'],
    ['jungle', 'ジャングルの寺院', 'struct', 'overworld', 667, -808, 67, 'above'],
    ['swamp_hut', '沼の小屋', 'struct', 'overworld', 433, 35, 63, 'above'],
    ['igloo', 'イグルー', 'struct', 'overworld', -225, -210, 66, 'above'],
    ['outpost', '前哨基地', 'struct', 'overworld', 269, 495, 71, 'above'],
    ['mansion', '森の洋館', 'struct', 'overworld', 1248, -1309, 66, 'above'],
    ['ruined_portal', '廃ポータル', 'struct', 'overworld', -17, -38, 73, 'above'],
    ['desert_well', '砂漠の井戸', 'struct', 'overworld', 1002, 1326, 68, 'above'],
    ['ship', '難破船', 'struct', 'overworld', -22, 141, 49, 'inside'],
    ['ocean_ruin', '海底遺跡', 'struct', 'overworld', -73, 78, 52, 'inside'],
    ['monument', '海底神殿', 'struct', 'overworld', 143, -1044, 39, 'inside'],
    ['buried_treasure', '埋もれた宝', 'struct', 'overworld', 202, 310, 61, 'inside'],
    ['stronghold', '要塞', 'struct', 'overworld', 355, 161, -4, 'inside'],
    ['trial_chambers', '試練の間', 'struct', 'overworld', 221, -138, -30, 'inside'],
    ['ancient_city', '古代都市', 'struct', 'overworld', -251, 982, -50, 'inside'],
    ['fortress', 'ネザー要塞', 'struct', 'nether', 134, 140, 68, 'inside'],
    ['bastion', 'ピグリンの砦', 'struct', 'nether', 140, -133, 49, 'inside'],
    ['city', 'エンドシティ', 'struct', 'end', -290, 561, 82, 'far']
  ];
  var LIST = PLACES.map(function (p) { return { id: p[0], name: p[1], group: p[2], seed: SEED, dim: p[3], x: p[4], z: p[5], y: p[6], view: p[7] }; });
  LIST.push({ id: 'all_blocks', name: 'すべてのブロック（平ら）', group: 'test', seed: BLOCK_SEED, dim: 'overworld', x: -4, z: -4, y: 66, view: 'grid' });
  LIST.push({ id: 'all_mobs', name: 'すべてのモブ（止めて並べる）', group: 'test', seed: MOB_SEED, dim: 'overworld', x: -4, z: -4, y: 66, view: 'grid' });
  WG.WORLD_TEMPLATES = LIST;
  WG.TEMPLATE_GROUPS = { nature: '自然', struct: '建造物', test: '検証用' };

  // テンプレートを開いた直後の立ち位置・向き・ゲームモード
  WG.templatePose = function (t, wd) {
    var y = t.y;
    if (y == null && wd && wd.gen && wd.gen.column) y = wd.gen.column(t.x, t.z).h + 1;
    if (y == null) y = 80;
    if (t.view === 'peak') return { mode: 'creative', pos: [t.x + 0.5, y + 8, t.z + 0.5], yaw: 0, pitch: -0.35, fly: true };
    if (t.view === 'inside') return { mode: 'spectator', pos: [t.x + 0.5, y + 1.6, t.z + 0.5], yaw: 0, pitch: -0.1, fly: true };
    if (t.view === 'grid') return { mode: 'creative', pos: [t.x + 0.5, y, t.z + 0.5], yaw: -Math.PI * 0.75, pitch: -0.3, fly: true };
    if (t.view === 'far') return { mode: 'creative', pos: [t.x + 0.5, y + 46, t.z + 79.5], yaw: 0, pitch: -0.3, fly: true };
    return { mode: 'creative', pos: [t.x + 0.5, y + 26, t.z + 34.5], yaw: 0, pitch: -0.55, fly: true };
  };

  // ---------------- 検証用の平らなワールド ----------------
  var FLOOR = 63;   // 床のいちばん上の高さ。ブロックや生き物はその上（y 64）に置く
  var COLS = 40;    // 全ブロック：1 列に 40 個（2 マスおき）
  var BLOCK_IDS = null;
  function blockIds() {
    if (!BLOCK_IDS) { BLOCK_IDS = []; for (var i = 1; i < WG.BLOCKS.length; i++) BLOCK_IDS.push(i); }
    return BLOCK_IDS;
  }
  // 全ブロックのワールドで (x, z) に置くブロック（なければ 0）。x, z は 0 から 2 マスおき
  function gridBlock(x, z) {
    if (x < 0 || z < 0 || (x & 1) || (z & 1)) return 0;
    var cx = x >> 1, cz = z >> 1;
    if (cx >= COLS) return 0;
    var ids = blockIds(), i = cz * COLS + cx;
    return i < ids.length ? ids[i] : 0;
  }
  WG.templateBlockAt = function (x, z) { return gridBlock(x, z); };
  WG.templateBlockSize = function () { return [COLS * 2, Math.ceil(blockIds().length / COLS) * 2]; };

  function FlatGen(base, kind) {
    var g = Object.create(base);
    g.kind = kind;
    g.supportsSurfaceOnly = false;
    g.column = function () { return { h: FLOOR, b: BI.PLAINS }; };
    g.generate = function (cx, cz) {
      var H = this.dimHeight, minY = this.dimMinY, blocks = new Uint16Array(H << 8), biome = new Uint8Array(256), hmap = new Int16Array(256);
      var floor = kind === 'blocks' ? (B.SMOOTH_STONE || B.STONE) : B.GRASS, x0 = cx << 4, z0 = cz << 4;
      for (var i = 0; i < 256; i++) {
        biome[i] = BI.PLAINS; hmap[i] = FLOOR;
        var wx = x0 + (i & 15), wz = z0 + (i >> 4);
        for (var y = minY; y <= FLOOR; y++) {
          var id = y === minY ? B.BEDROCK : y === FLOOR ? floor : y >= FLOOR - 3 ? (kind === 'blocks' ? B.STONE : B.DIRT) : B.STONE;
          blocks[((y - minY) << 8) | i] = id;
        }
        if (kind === 'blocks') {
          var bid = gridBlock(wx, wz);
          if (bid) blocks[((FLOOR + 1 - minY) << 8) | i] = bid;
          // 並べた範囲の外周に、目印の線
          var sz = WG.templateBlockSize();
          if ((wx === -2 || wx === sz[0]) && wz >= -2 && wz <= sz[1] || (wz === -2 || wz === sz[1]) && wx >= -2 && wx <= sz[0]) blocks[((FLOOR - minY) << 8) | i] = B.GOLD_BLOCK || floor;
        }
      }
      return { blocks: blocks, biome: biome, hmap: hmap };
    };
    return g;
  }
  WG.TEMPLATE_SEEDS = {}; WG.TEMPLATE_SEEDS[BLOCK_SEED] = 'blocks'; WG.TEMPLATE_SEEDS[MOB_SEED] = 'mobs';

  // World を包んで、検証用のシードなら平らな生成にする
  var World0 = WG.World;
  function World(seedText, dimKey) {
    World0.call(this, seedText, dimKey);
    var kind = WG.TEMPLATE_SEEDS[String(seedText)];
    if (kind && dimKey === 'overworld') {
      this.template = kind;
      this.gen = FlatGen(this.gen, kind);
      this.gen.dimHeight = this.height; this.gen.dimMinY = this.minY;
    }
  }
  World.prototype = World0.prototype;
  Object.keys(World0).forEach(function (k) { World[k] = World0[k]; });
  WG.World = World;

  // ---------------- 止めた生き物 ----------------
  // pinned の生き物は考えず・動かず・消えず・燃えない。叩くと体力は減り、0 になれば倒れる
  var Mobs = WG.Mobs, TYPES = WG.MOB_TYPES;
  if (Mobs) {
    var tick = Mobs.prototype.tick;
    Mobs.prototype.tick = function () {
      var pinned = [], free = [], self = this;
      this.list.forEach(function (m) { (m.pinned ? pinned : free).push(m); });
      if (!pinned.length) return tick.apply(this, arguments);
      this.list.length = 0; Array.prototype.push.apply(this.list, free);
      tick.apply(this, arguments);
      pinned.forEach(function (m) {
        m.px = m.x = m.pin[0]; m.py = m.y = m.pin[1]; m.pz = m.z = m.pin[2]; m.pyaw = m.yaw = m.pin[3];
        m.pwalk = m.walk; m.vx = m.vy = m.vz = 0; m.fire = 0; m.age++;
        if (m.hurt > 0) m.hurt--;
        if (m.invul > 0) m.invul--;
        if (m.dead) { if (++m.dead > 20) { self.die(m); return; } }
        self.list.push(m);
      });
    };
    // 検証用のワールドでは、生き物が自然にわかない
    ['spawnTick', 'spawnAmbient', 'spawnNether', 'populate'].forEach(function (k) {
      var f = Mobs.prototype[k];
      if (f) Mobs.prototype[k] = function () { if (this.world && this.world.template) return; return f.apply(this, arguments); };
    });
  }

  // 全モブ：種類ごとの大きさに合わせて区画をとり、横 64 ブロックで折り返して並べる。みんな南（+z）を向く
  function mobLayout() {
    var out = [], x = 0, z = 0, rowD = 0, W = 64;
    (WG.MOB_ORDER || []).forEach(function (k) {
      var T = TYPES[k]; if (!T || !(WG.MOB_MODELS || {})[k]) return;
      var s = Math.max(3, Math.ceil((T.w || 1) * (T.scale || 1)) + 2);
      if (k === 'END_DRAGON') s = 22;
      if (x + s > W) { x = 0; z += rowD + 1; rowD = 0; }
      out.push({ type: k, x: x + s / 2, z: z + s / 2 });
      x += s; rowD = Math.max(rowD, s);
    });
    return out;
  }
  WG.templateMobLayout = mobLayout;
  function placeMobs(game) {
    var wd = game.world, mobs = game.mobs;
    if (!mobs || wd.template !== 'mobs' || wd.mobsPlaced) return;
    if (mobs.list.some(function (m) { return m.pinned; })) { wd.mobsPlaced = true; return; }
    mobs._swap = true;   // 騎乗（クモに骸骨・鶏に子ゾンビ）や、ゾンビ村人への入れかえをしない
    try {
    mobLayout().forEach(function (p) {
      var m = mobs.spawn(p.type, p.x, FLOOR + 1, p.z);
      if (!m) return;
      m.pinned = true; m.pin = [m.x, m.y, m.z, 0]; m.yaw = m.pyaw = 0;
      m.baby = 0; m.angry = false;
    });
    } finally { mobs._swap = false; }
    wd.mobsPlaced = true;
  }
  var Game = WG.Game;
  if (Game) {
    var start = Game.prototype.start;
    Game.prototype.start = function () {
      var r = start.apply(this, arguments);
      placeMobs(this);
      return r;
    };
  }
  WG.templatePlaceMobs = placeMobs;
})(typeof window !== 'undefined' ? window : globalThis);
