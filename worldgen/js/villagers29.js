// 村人の暮らし（ロードマップ 第 29 段階）
// ・取引の段階：見習い → 新米 → 一人前 → 熟練 → 達人。取引するたびに村人に経験がたまり、段階が上がると品物が増える（品物 2 つずつ）
// ・無職の村人（村で生まれた子ども）は、近くの空いている仕事場で職業に就く：
//   書見台 → 司書、堆肥箱 → 農民、鍛冶台 → 道具鍛冶、溶鉱炉 → 防具鍛冶、燻製器 → 肉屋、醸造台 → 聖職者、矢細工台 → 矢師
// ・夜は近くのベッドへ行って休み、昼（朝 8 時〜夕方 4 時）は鐘のまわりに集まる
// ・ゾンビ村人から治した村人は、助けてくれた人に値引きする（値段が 4 割ほどに）
(function (G) {
  'use strict';
  var WG = G.WG = G.WG || {};
  var B = WG.B, Game = WG.Game, Mobs = WG.Mobs, PROFS = WG.VILLAGER_PROFS;
  if (!Game || !Mobs || !PROFS) return;
  var LEVELS = ['見習い', '新米', '一人前', '熟練', '達人'], NEED = [0, 10, 70, 150, 250], XP = [2, 5, 10, 15, 20];
  WG.VILLAGER_LEVELS = LEVELS;
  PROFS.NONE = ['無職', '#7a5a3a', '#a8865e', []];
  var JOBS = {}; [['LECTERN', 'LIBRARIAN'], ['SMITHING_TABLE', 'TOOLSMITH'], ['BLAST_FURNACE', 'ARMORER'], ['BLAST_FURNACE_LIT', 'ARMORER'], ['SMOKER', 'BUTCHER'], ['SMOKER_LIT', 'BUTCHER'],
    ['BREWING_STAND', 'CLERIC'], ['FLETCHING_TABLE', 'FLETCHER']].forEach(function (p) { if (B[p[0]] != null) JOBS[B[p[0]]] = p[1]; });
  for (var c = 0; c <= 8; c++) if (B['COMPOSTER_' + c] != null) JOBS[B['COMPOSTER_' + c]] = 'FARMER';
  WG.JOB_BLOCKS = JOBS;
  function k3(x, y, z) { return x + ',' + y + ',' + z; }
  function levelOf(m) { return m.vlevel || 1; }
  function tradeLv(i) { return Math.min(5, 1 + (i >> 1)); }   // 品物 2 つずつ段階が上がる

  // 無職の子ども・段階のはじめ
  var setup = WG.setupVillager;
  WG.setupVillager = function (m, prof) {
    if (!prof && m.baby > 0) { m.prof = 'NONE'; m.trades = []; m.vlevel = 1; m.vxp = 0; return; }
    setup.apply(this, arguments);
    m.vlevel = m.vlevel || 1; m.vxp = m.vxp || 0;
  };

  // ---------------- 取引の画面：今の段階までの品物だけ、値引きつき ----------------
  function visible(m) { var out = []; (m.trades || []).forEach(function (t, i) { if (tradeLv(i) <= levelOf(m)) out.push(i); }); return out; }
  function withDiscount(m, fn) {
    if (!m.cured) return fn();
    var saved = m.trades.map(function (t) { return t.a[1]; });
    m.trades.forEach(function (t) { t.a = [t.a[0], Math.max(1, Math.round(t.a[1] * 0.4))]; });
    try { return fn(); } finally { m.trades.forEach(function (t, i) { t.a = [t.a[0], saved[i]]; }); }
  }
  WG.visibleTrades = visible;
  WG.villagerPrice = function (m, i) { return withDiscount(m, function () { return m.trades[i].a[1]; }); };
  var render = Game.prototype.renderTrade;
  Game.prototype.renderTrade = function () {
    var m = this.tradeMob; if (!m || !m.trades) return render.apply(this, arguments);
    if (m.prof === 'NONE') return '<div class="note">無職の村人：近くに仕事場（書見台・堆肥箱・鍛冶台 など）があると、職業に就いて取引できるようになります</div>';
    var real = m.trades, vis = visible(m), self = this, lv = levelOf(m);
    var html = withDiscount(m, function () { m.trades = vis.map(function (i) { return real[i]; }); try { return render.apply(self, []); } finally { m.trades = real; } });
    var next = lv < 5 ? '（次の段階まで ' + Math.max(0, NEED[lv] - (m.vxp || 0)) + '）' : '';
    return html.replace('<div class="note">' + WG.profName(m) + '：', '<div class="note">' + WG.profName(m) + '・' + LEVELS[lv - 1] + next + (m.cured ? '・値引き中' : '') + '：');
  };
  var trade = Game.prototype.trade;
  Game.prototype.trade = function (i) {
    var m = this.tradeMob; if (!m || !m.trades || m.prof === 'NONE') return false;
    var vis = visible(m), ri = vis[i]; if (ri == null) return false;
    var self = this, ok = withDiscount(m, function () { return trade.call(self, ri); });
    if (ok) {
      var lv = levelOf(m); m.vxp = (m.vxp || 0) + XP[tradeLv(ri) - 1];
      while (lv < 5 && m.vxp >= NEED[lv]) {
        lv++; m.vlevel = lv;
        if (this.puff) this.puff(m.x, m.y + 1.8, m.z, [90, 220, 90], 14, 0.6);
        if (this.ui && this.ui.toast) this.ui.toast(WG.profName(m) + 'が「' + LEVELS[lv - 1] + '」になった（品物が増えた）');
      }
    }
    return ok;
  };

  // ---------------- 毎刻：仕事場・ベッド・鐘、治した村人の印 ----------------
  function findNear(wd, m, R, Ry, test) {
    var bx = Math.floor(m.x), by = Math.floor(m.y), bz = Math.floor(m.z), best = null, bd = 1e9;
    for (var dy = -Ry; dy <= Ry; dy++) for (var dz = -R; dz <= R; dz++) for (var dx = -R; dx <= R; dx++) {
      var id = wd.block(bx + dx, by + dy, bz + dz);
      if (!test(id, bx + dx, by + dy, bz + dz)) continue;
      var d = dx * dx + dz * dz + dy * dy; if (d < bd) { bd = d; best = [bx + dx, by + dy, bz + dz]; }
    }
    return best;
  }
  var isBedHead = {}; WG.BLOCKS.forEach(function (b) { if (/^BED_.*HEAD/.test(b.key)) isBedHead[b.id] = 1; });
  var tick = Mobs.prototype.tick;
  Mobs.prototype.tick = function () {
    var g = this.game, wd = this.world, t = g.tickCount || 0, self = this;
    // 治りかけのゾンビ村人の場所（治った村人に印を付けるため）
    var curing = this.list.filter(function (m) { return m.type === 'ZOMBIE_VILLAGER' && m.curing === 1; }).map(function (m) { return [m.x, m.y, m.z]; });
    var r = tick.apply(this, arguments);
    if (curing.length) this.list.forEach(function (m) { if (m.type === 'VILLAGER' && !m.cured && curing.some(function (p) { return Math.hypot(p[0] - m.x, p[2] - m.z) < 0.5; })) m.cured = true; });
    if (t % 40 !== 17) return r;
    var claimed = {}; this.list.forEach(function (m) { if (m.job) claimed[m.job] = 1; });
    this.list.forEach(function (m) {
      if (m.type !== 'VILLAGER' || m.dead) return;
      if (m.prof === 'NONE' && !(m.baby > 0)) {
        var js = findNear(wd, m, 8, 2, function (id, x, y, z) { return JOBS[id] && !claimed[k3(x, y, z)]; });
        if (js) {
          var prof = JOBS[wd.block(js[0], js[1], js[2])]; WG.setupVillager(m, prof); m.job = k3(js[0], js[1], js[2]); claimed[m.job] = 1;
          if (g.puff) g.puff(m.x, m.y + 1.8, m.z, [90, 220, 90], 10, 0.5);
        }
      }
    });
    return r;
  };
  // 夜はベッド、昼は鐘のまわり（ほかにすることがないとき）
  var special = Mobs.prototype.special;
  Mobs.prototype.special = function (m, T, dist) {
    if (m.type !== 'VILLAGER' || m.baby > 0 || m.trading || m.leash || (m.ai && m.ai.panic > 0)) return special.apply(this, arguments);
    var g = this.game, wd = this.world, t = g.tickCount || 0, hour = ((wd.time || 0) / 1000 + 6) % 24;   // 時計と同じ（0 が朝 6 時）
    var night = hour >= 20 || hour < 6, meet = hour >= 8 && hour < 16;
    if (night) {
      if (!m.bed || t % 200 === m.age % 200) m.bed = findNear(wd, m, 16, 3, function (id) { return isBedHead[id]; });
      if (m.bed) {
        var bd = Math.hypot(m.bed[0] + 0.5 - m.x, m.bed[2] + 0.5 - m.z);
        if (bd < 1.6) { m.vx *= 0.5; m.vz *= 0.5; m.resting = true; return 'done'; }
        return { want: [m.bed[0] + 0.5, m.bed[2] + 0.5], speed: T.speed, chase: true };
      }
    } else m.resting = false;
    if (meet) {
      if (!m.bell || t % 200 === m.age % 200) m.bell = findNear(wd, m, 24, 4, function (id) { return id === B.BELL; });
      if (m.bell) {
        var d = Math.hypot(m.bell[0] + 0.5 - m.x, m.bell[2] + 0.5 - m.z);
        if (d > 6) return { want: [m.bell[0] + 0.5 + (m.age % 5) - 2, m.bell[2] + 0.5 + ((m.age >> 3) % 5) - 2], speed: T.speed, chase: true };
      }
    }
    return special.apply(this, arguments);
  };
})(typeof window !== 'undefined' ? window : globalThis);
