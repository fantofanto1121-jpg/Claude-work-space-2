// 槍（ロードマップ 第 35 段階）
// ・7 種類の槍（木・石・銅・鉄・金・ダイヤモンド・ネザライト）。素材 1 つと棒 2 本を斜めに並べて作る（ネザライトは鍛冶台）
// ・突き（左クリック）：届く距離が 4.5 ブロックと長い。ダメージは剣より小さい
// ・構え（右クリックを押し続ける）：少し待つと穂先が前を向き、走ったり乗り物で駆けたりしたまま相手にぶつかると、
//   自分と相手の速さの差に応じたダメージ（素材ごとの倍率）。構えて間もないうちは相手を大きくはじき飛ばし、
//   乗っている者を落とす。長く構えると疲れて、いったん離すまで効かない
// ・エンチャント「突進」（I〜III）：突くと前へ跳び出す（空腹が 7 以上のとき。満腹度を使う）
// ・ゾンビと砂漠のゾンビは、ときどき槍を持って現れ、少し離れた所から突いてくる（倒すとまれに落とす）
(function (G) {
  'use strict';
  var WG = G.WG = G.WG || {};
  var B = WG.B, ITEMS = WG.ITEMS, Craft = WG.Craft, Game = WG.Game, Mobs = WG.Mobs, TYPES = WG.MOB_TYPES, MODELS = WG.MOB_MODELS, ENCHANTS = WG.ENCHANTS;
  if (!Game || !Mobs) return;
  function lv(s, k) { return WG.enchLevel ? WG.enchLevel(s, k) : 0; }

  // ---------------- 槍の種類 ----------------
  // [素材, 名前, 材料, 耐久, 突きのダメージ, 構えの倍率, 構えが効く長さ（刻み）, 色]
  var MATS = [
    ['WOODEN', '木', 'PLANKS', 59, 1, 0.7, 100, '#a5824f'], ['STONE', '石', 'COBBLES', 131, 2, 0.82, 95, '#8c8c8a'],
    ['COPPER', '銅', 'COPPER_INGOT', 190, 2, 0.82, 95, '#c4714f'], ['IRON', '鉄', 'IRON_INGOT', 250, 3, 0.95, 90, '#dcdcda'],
    ['GOLDEN', '金', 'GOLD_INGOT', 32, 1, 0.7, 100, '#e8c540'], ['DIAMOND', 'ダイヤモンド', 'DIAMOND', 1561, 4, 1.075, 80, '#62c9c0'],
    ['NETHERITE', 'ネザライト', 'NETHERITE_INGOT', 2031, 5, 1.2, 75, '#4a4246']];
  WG.SPEAR_MATS = MATS;
  MATS.forEach(function (m) {
    var key = m[0] + '_SPEAR';
    ITEMS[key] = { key: key, name: m[1] + 'の槍', block: -1, max: 1, shape: 'stick', color: m[7], spear: true, dur: m[3], attack: m[4], charge: m[5], hold: m[6], mat: m[2] };
    if (m[0] !== 'NETHERITE') Craft.SHAPED.push([['  M', ' S ', 'S  '], { M: m[2], S: 'STICK' }, key, 1]);
  });
  Craft.FUEL.WOODEN_SPEAR = 200;
  if (ITEMS.IRON_NUGGET) Craft.SMELT.IRON_SPEAR = 'IRON_NUGGET';
  Craft.SMELT.GOLDEN_SPEAR = 'GOLD_NUGGET';
  if (ITEMS.COPPER_NUGGET) Craft.SMELT.COPPER_SPEAR = 'COPPER_NUGGET';
  WG.isSpear = function (s) { return !!(s && ITEMS[s.key] && ITEMS[s.key].spear); };

  // ---------------- エンチャント「突進」 ----------------
  ENCHANTS.LUNGE = { key: 'LUNGE', name: '突進', max: 3, on: 'spear', weight: 5, min: 5, step: 8, treasure: false, curse: false };
  // 槍は剣と同じ「武器」の仲間（ダメージ増加・アンデッド特効・ノックバック・火属性・ドロップ増加など）。範囲ダメージ増加だけは付かない
  var enchCategory = WG.enchCategory;
  WG.enchCategory = function (key) { return ITEMS[key] && ITEMS[key].spear ? 'weapon' : enchCategory ? enchCategory(key) : null; };

  // ---------------- 突き：届く距離 4.5 ----------------
  var pick = Mobs.prototype.pick;
  Mobs.prototype.pick = function (eye, dir, reach) {
    var g = this.game;
    if (g && g.mode !== 'creative' && reach === 3 && g.inv && WG.isSpear(g.inv.held())) reach = 4.5;
    return pick.call(this, eye, dir, reach);
  };
  // 突進：左クリックで前へ跳び出す
  var mouse = Game.prototype.mouse;
  Game.prototype.mouse = function (button, down) {
    var r = mouse.apply(this, arguments);
    if (button === 0 && down && !this.dead && !this.invOpen) this.spearLunge();
    return r;
  };
  Game.prototype.spearLunge = function () {
    var held = this.inv.held(), n = WG.isSpear(held) ? lv(held, 'LUNGE') : 0, w = this.walker;
    if (!n || this.riding || this.gliding || (this.lungeCd || 0) > 0) return false;
    if (this.mode === 'survival' && this.food <= 6) return false;
    if (w.inWater || (w.headInWater)) return false;
    var fx = -Math.sin(w.yaw), fz = -Math.cos(w.yaw), sp = 0.45 + 0.28 * n;
    w.vel[0] += fx * sp; w.vel[2] += fz * sp; if (w.onGround) w.vel[1] = Math.max(w.vel[1], 0.18);
    this.lungeCd = 12;
    if (this.mode === 'survival') this.exhaust = (this.exhaust || 0) + 4 * n / 4;
    for (var i = 0; i < 8; i++) this.particles.push({ x: w.pos[0] - fx * 0.3 + (Math.random() - 0.5) * 0.6, y: w.pos[1] + 0.1 + Math.random() * 0.3, z: w.pos[2] - fz * 0.3 + (Math.random() - 0.5) * 0.6, vx: -fx * 0.05, vy: 0.02, vz: -fz * 0.05, life: 10, c: [222, 226, 230] });
    if (WG.Sound) WG.Sound.play('step', w.pos[0], w.pos[1], w.pos[2]);
    return true;
  };

  // ---------------- 構え：右クリックを押し続ける ----------------
  var READY = 8;
  var tickBow = Game.prototype.tickBow;
  Game.prototype.tickBow = function () {
    if (this.lungeCd > 0) this.lungeCd--;
    var held = this.inv.held();
    if (WG.isSpear(held)) return this.tickSpear(held);
    if (this.spT) this.spearReset();
    return tickBow.call(this);
  };
  Game.prototype.spearReset = function () { this.spT = 0; this.spHit = null; this.spTired = false; this.spearUI(); };
  // 構えの段階：0 なし、1 準備中、2 突撃（はじき飛ばし・落馬）、3 ダメージだけ、4 疲れた
  Game.prototype.spearStage = function () {
    var held = this.inv.held(), it = held && ITEMS[held.key], t = this.spT || 0;
    if (!t || !it || !it.spear) return 0;
    if (this.spTired) return 4;
    if (t < READY) return 1;
    if (t < READY + it.hold * 0.5) return 2;
    if (t < READY + it.hold) return 3;
    return 4;
  };
  // 自分の速さ（乗っているときは乗り物の速さ）。1 刻みあたりのブロック数
  Game.prototype.spearVel = function () {
    var r = this.riding, w = this.walker;
    if (r) return [r.x - (r.px == null ? r.x : r.px), r.z - (r.pz == null ? r.z : r.pz)];
    return [w.vel[0], w.vel[2]];
  };
  Game.prototype.tickSpear = function (held) {
    var w = this.walker, it = ITEMS[held.key], g = this;
    if (!this.mouseR || this.invOpen || this.dead) { if (this.spT) this.spearReset(); return; }
    this.spT = (this.spT || 0) + 1;
    var st = this.spearStage();
    if (st === 4) this.spTired = true;
    this.spearUI();
    if (st < 2 || st === 4 || !w.eye) return;
    var dir = w.dir, hl = Math.hypot(dir[0], dir[2]) || 1, hx = dir[0] / hl, hz = dir[2] / hl, pv = this.spearVel();
    var hits = this.spHit || (this.spHit = []);
    this.mobs.list.forEach(function (m) {
      if (m.dead || m === g.riding || hits.indexOf(m) >= 0) return;
      var T = TYPES[m.type];
      if (!T || T.vehicle || (m.tame && m.owner)) return;
      // 穂先の前（視線に沿って 4.5 ブロック以内、横に 0.9 以内）にいるか
      var mh = (T.h || 1) * (T.scale || 1), cx = m.x - w.eye[0], cy = m.y + mh / 2 - w.eye[1], cz = m.z - w.eye[2];
      var along = cx * dir[0] + cy * dir[1] + cz * dir[2];
      if (along < 0.3 || along > 4.5) return;
      var px = cx - dir[0] * along, pz = cz - dir[2] * along, side = Math.hypot(px, pz), rad = (T.w || 0.6) * (T.scale || 1) / 2 + 0.45;
      var ry = w.eye[1] + dir[1] * along;   // 穂先の高さ（低い動物にも、少し上を向いていても当たる）
      if (side > rad || ry < m.y - 0.3 || ry > m.y + mh + 0.9) return;
      // 速さの差（自分の向きに沿って。ブロック／秒）
      var rel = ((pv[0] - (m.x - m.px)) * hx + (pv[1] - (m.z - m.pz)) * hz) * 20;
      if (rel < 4.6) return;
      var dmg = g.attackBonus ? g.attackBonus(Math.floor(rel * it.charge), m, held) : Math.floor(rel * it.charge);
      var knock = st === 2 ? 0.5 + rel * 0.06 : 0.3;
      m.byPlayer = true;
      if (g.mobs.hurt(m, dmg, [w.pos[0] - hx, w.pos[2] - hz, knock])) {
        hits.push(m);
        if (st === 2) {
          // 乗っている者を落とす（乗っている者を突いても、乗り物を突いても）
          g.mobs.list.forEach(function (q) { if (q.mount === m && !q.dead) { q.mount = null; q.vy = 0.35; q.vx += hx * 0.3; q.vz += hz * 0.3; } });
          if (m.mount) { m.mount = null; m.vy = 0.4; }
        }
        if (g.mode === 'survival') g.wearTool(1);
        for (var i = 0; i < 10; i++) g.particles.push({ x: m.x + (Math.random() - 0.5) * 0.6, y: m.y + mh * 0.6 + (Math.random() - 0.5) * 0.5, z: m.z + (Math.random() - 0.5) * 0.6, vx: (Math.random() - 0.5) * 0.15, vy: Math.random() * 0.12, vz: (Math.random() - 0.5) * 0.15, life: 9 + (Math.random() * 6 | 0), c: [246, 236, 200], glow: true });
        if (WG.Sound) WG.Sound.play('hit', m.x, m.y, m.z);
        g.spearLast = { type: m.type, dmg: dmg, rel: rel, stage: st };
      }
    });
  };

  // 構えの印（照準の下の細い棒）：準備中は伸び、突撃は白、ダメージだけは薄い灰、疲れたら赤茶
  Game.prototype.spearUI = function () {
    if (typeof document === 'undefined' || !document.body) return;
    var el = this._spEl;
    if (!el) {
      el = this._spEl = document.createElement('div');
      el.id = 'spearBar';
      el.style.cssText = 'position:absolute;left:50%;top:calc(50% + 14px);width:22px;height:3px;margin-left:-11px;pointer-events:none;display:none;background:rgba(0,0,0,0.45);border-radius:1px;z-index:5';
      var f = document.createElement('div'); f.style.cssText = 'height:100%;width:0;border-radius:1px'; el.appendChild(f);
      var host = document.querySelector('main') || document.body; host.appendChild(el);
    }
    var st = this.spearStage(), held = this.inv.held(), it = held && ITEMS[held.key], fill = el.firstChild;
    if (!st) { el.style.display = 'none'; return; }
    el.style.display = 'block';
    var t = this.spT || 0, p = st === 1 ? t / READY : st === 4 ? 1 : Math.max(0, 1 - (t - READY) / it.hold);
    fill.style.width = Math.round(Math.max(0.08, p) * 100) + '%';
    fill.style.background = st === 1 ? '#a8a8a8' : st === 2 ? '#f2f0ea' : st === 3 ? '#bdb8ae' : '#8a4a3a';
  };

  // ---------------- 槍を持ったゾンビ ----------------
  var ZS = { ZOMBIE: 1, HUSK: 1 };
  var PICK = ['WOODEN', 'WOODEN', 'STONE', 'STONE', 'COPPER', 'IRON', 'GOLDEN'];
  function hex(c) { return [parseInt(c.substr(1, 2), 16), parseInt(c.substr(3, 2), 16), parseInt(c.substr(5, 2), 16)]; }
  // 右腕（x -8〜-4、前へ伸ばした腕）に沿って握る。腕と同じ軸で回す
  function spearParts() {
    var piv = [0, 22, 0], has = function (m) { return !!m.spear; }, out = [];
    out.push({ o: [-6.5, -6, -0.5], s: [1, 26, 1], c: hex('#6b4a25'), sw: 'A', piv: piv, only: has });
    out.push({ o: [-6.7, 9, -0.7], s: [1.4, 2.5, 1.4], c: hex('#94582c'), sw: 'A', piv: piv, only: has });
    MATS.forEach(function (mt) {
      var on = function (m) { return m.spear === mt[0]; }, c = hex(mt[7]);
      out.push({ o: [-7, -9, -0.5], s: [2, 3, 1], c: c, sw: 'A', piv: piv, only: on });
      out.push({ o: [-6.75, -11.5, -0.4], s: [1.5, 2.5, 0.8], c: c, sw: 'A', piv: piv, only: on });
      out.push({ o: [-6.4, -13, -0.3], s: [0.8, 1.5, 0.6], c: [Math.min(255, c[0] + 30), Math.min(255, c[1] + 30), Math.min(255, c[2] + 30)], sw: 'A', piv: piv, only: on });
    });
    return out;
  }
  Object.keys(ZS).forEach(function (k) { if (MODELS[k]) MODELS[k] = MODELS[k].concat(spearParts()); });
  WG.SPEAR_ZOMBIE_CHANCE = 0.05;
  var spawn = Mobs.prototype.spawn;
  Mobs.prototype.spawn = function (type) {
    var m = spawn.apply(this, arguments);
    if (m && ZS[type] && !m.spear && Math.random() < WG.SPEAR_ZOMBIE_CHANCE) m.spear = PICK[Math.floor(Math.random() * PICK.length)];
    return m;
  };
  // 槍のゾンビは、少し離れた所（2.8 ブロック以内）から突く
  var special = Mobs.prototype.special;
  Mobs.prototype.special = function (m, T2, dist, dx, dy, dz) {
    if (m.spear && ZS[m.type] && !m.dead) {
      var g = this.game, it = ITEMS[m.spear + '_SPEAR'];
      if (g && g.mode === 'survival' && !g.dead && dist < 2.8 && dist > 1.1 && Math.abs(dy) < 1.6 && !(m.ai.cd > 0) && (m.angry || TYPES[m.type].hostile)) {
        g.hurtPlayer(3 + (it ? it.attack : 1), m.x, m.z); m.ai.cd = 22; m.ai.swing = 8;
      }
    }
    return special.apply(this, arguments);
  };
  var die = Mobs.prototype.die;
  Mobs.prototype.die = function (m) {
    if (m && m.spear && m.byPlayer && this.game && this.game.spawnItem) {
      var g = this.game, loot = g.inv && g.inv.held() ? lv(g.inv.held(), 'LOOTING') : 0;
      if (Math.random() < 0.085 + 0.01 * loot) {
        var key = m.spear + '_SPEAR', it = ITEMS[key];
        g.spawnItem(key, 1, m.x, m.y + 0.6, m.z, 0.1, 10, Math.floor(it.dur * (0.25 + Math.random() * 0.6)));
      }
    }
    return die.apply(this, arguments);
  };
})(typeof window !== 'undefined' ? window : globalThis);
