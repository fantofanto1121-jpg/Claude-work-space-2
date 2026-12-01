// エンドシティ（作り直し）：外側の島に建つ、プルプァの街
// ・土台：エンドストーンレンガの台と階段のすそ。入口の館（2 階建て）から本塔が立ち上がる
// ・本塔：5 ブロックの階を 3〜4 段重ね、頂上に広い「冠の部屋」と尖塔。中ははしごで登る
// ・枝：本塔の途中から橋を渡した、浮かぶ塔 2 本（東は宝物の広間とバルコニー、西は見張りの塔）。浮いた塔の下はとがった逆さの屋根
// ・空の船：本塔の横に浮かぶ。竜の頭の舳先、帆柱と帆、見張り台、船尾の船室（額縁にエリトラ、チェスト、醸造台）
// ・飾り：軒の逆さ階段、屋上の胸壁、角の柱とエンドロッドの灯り、色ガラスの窓、紫のじゅうたん
// 部屋の場所は島ごとに少し変わる（塔の階の数、枝の高さ）。船はいつも街の北に浮かぶ
(function (G) {
  'use strict';
  var WG = G.WG = G.WG || {};
  var B = WG.B, S = WG.StructAPI;
  if (!S || !B) return;
  var CITY = S.SPECS.filter(function (s) { return s.key === 'ec'; })[0];
  if (!CITY) return;
  function dn(x, z) { return x > 0 ? 'E' : x < 0 ? 'W' : z > 0 ? 'S' : 'N'; }

  // 街が広がる範囲（チャンクに書くときに、この範囲にかかるチャンクで作る）
  var head0 = CITY.head, SPAN = 50;
  CITY.reach = SPAN + 8;
  CITY.head = function (gen, rx, rz) {
    var h = head0(gen, rx, rz);
    if (!h) return null;
    h.x0 = h.x - SPAN; h.x1 = h.x + SPAN; h.z0 = h.z - SPAN; h.z1 = h.z + SPAN;
    return h;
  };

  CITY.build = function (gen, h) {
    var P = new S.Plan(0, 255, 'city'), R = S.rng(WG.hash(gen.seed, h.x, 77, h.z, 913));
    P.banners = [];
    var bx = h.x, bz = h.z, yb = h.y;
    var PU = B.PURPUR_BLOCK, PIL = B.PURPUR_PILLAR, SL = B.PURPUR_SLAB, SLT = B.PURPUR_SLAB_TOP, E = B.END_STONE_BRICKS;
    var GL = B.MAGENTA_STAINED_GLASS, GP = B.PURPLE_STAINED_GLASS, ROD = B.END_ROD, AIR = B.AIR;
    var CARPET = B.MAGENTA_CARPET || AIR, GLAZE = B.MAGENTA_GLAZED_TERRACOTTA || E, WOOL = B.MAGENTA_WOOL || PU;
    // 階段：dx, dz は「高い側」の向き。top で逆さ
    function st(dx, dz, top) { return B['PURPUR_STAIRS_' + dn(dx, dz) + (top ? '_T' : '')]; }
    function est(dx, dz) { return B['END_STONE_BRICK_STAIRS_' + dn(dx, dz)]; }
    function set(x, y, z, id) { P.set(x, y, z, id); }

    // 部屋：中心 (cx, cz)、床の高さ y0、半分の幅 r、高さ hh（床から天井まで）
    function room(cx, y0, cz, r, hh, o) {
      o = o || {};
      for (var x = cx - r; x <= cx + r; x++) for (var z = cz - r; z <= cz + r; z++) for (var y = y0; y <= y0 + hh; y++) {
        var ax = Math.abs(x - cx), az = Math.abs(z - cz), edge = ax === r || az === r, corner = ax === r && az === r, id;
        if (y === y0) id = o.noFloor ? null : edge ? PU : (ax === r - 1 || az === r - 1) ? E : PU;
        else if (y === y0 + hh) id = o.noCeil ? null : PU;
        else if (corner) id = PIL;
        else if (edge) {
          var along = ax === r ? az : ax, k = y - y0;
          id = along <= r - 2 && along % 2 === 0 && k >= 2 && k <= hh - 2 ? (o.glass || GL) : PU;
        } else id = AIR;
        if (id != null) set(x, y, z, id);
      }
      (o.doors || []).forEach(function (d) { for (var y = y0 + 1; y <= y0 + 2; y++) set(cx + d[0] * r, y, cz + d[1] * r, AIR); });
      if (!o.dark) set(cx, y0 + hh - 1, cz, ROD);   // 天井から下がる灯り
    }
    // 屋根の飾り：天井 yc の外側に逆さ階段の軒、縁に半ブロックの胸壁、角に柱とエンドロッド、真ん中に尖塔
    function cap(cx, yc, cz, r, spire) {
      var q = r + 1, t;
      for (t = -q; t <= q; t++) {
        set(cx + t, yc, cz - q, st(0, 1, true)); set(cx + t, yc, cz + q, st(0, -1, true));
        set(cx - q, yc, cz + t, st(1, 0, true)); set(cx + q, yc, cz + t, st(-1, 0, true));
      }
      [[-q, -q], [q, -q], [-q, q], [q, q]].forEach(function (c) { set(cx + c[0], yc, cz + c[1], PU); });
      for (t = -r + 1; t <= r - 1; t++) if ((t + r) % 2 === 1) {
        set(cx + t, yc + 1, cz - r, SL); set(cx + t, yc + 1, cz + r, SL); set(cx - r, yc + 1, cz + t, SL); set(cx + r, yc + 1, cz + t, SL);
      }
      [[-r, -r], [r, -r], [-r, r], [r, r]].forEach(function (c) { set(cx + c[0], yc + 1, cz + c[1], PIL); set(cx + c[0], yc + 2, cz + c[1], ROD); });
      if (spire) {
        for (var y = yc + 1; y <= yc + spire; y++) set(cx, y, cz, PIL);
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { set(cx + d[0], yc + 1, cz + d[1], st(-d[0], -d[1], false)); set(cx + d[0], yc + spire - 1, cz + d[1], SL); });
        set(cx, yc + spire + 1, cz, ROD);
      }
    }
    // 浮いた床の下：逆さのとがった屋根（内側 skip より内は触らない）
    function under(cx, y0, cz, r, skip) {
      skip = skip == null ? -1 : skip;
      for (var k = 1; k < r; k++) {
        var q = r - k;
        if (q <= skip) break;
        for (var x = cx - q; x <= cx + q; x++) for (var z = cz - q; z <= cz + q; z++) {
          var ax = Math.abs(x - cx), az = Math.abs(z - cz);
          if (ax <= skip && az <= skip) continue;
          var id = PU;
          if (ax === q && az < q) id = st(x > cx ? -1 : 1, 0, true);
          else if (az === q && ax < q) id = st(0, z > cz ? -1 : 1, true);
          set(x, y0 - k, z, id);
        }
      }
      if (skip < 0) { set(cx, y0 - r, cz, PIL); set(cx, y0 - r - 1, cz, ROD); }
    }
    // 塔：半分の幅 3 の部屋を floors 段。北東の角の内側にはしご（床を抜けて続く）。扉は壁の真ん中に、あとから開ける
    function tower(cx, y0, cz, floors) {
      for (var i = 0; i < floors; i++) {
        room(cx, y0 + i * 5, cz, 3, 5, { glass: i % 2 ? GP : GL });
        var r = R();   // 階ごとの小物
        if (r < 0.22) P.chest(cx - 2, y0 + i * 5 + 1, cz + 2, 'end_city');
        else if (r < 0.4) set(cx - 2, y0 + i * 5 + 1, cz + 2, B.BREWING_STAND || PU);
        else if (r < 0.6) for (var t2 = -1; t2 <= 1; t2++) set(cx + t2, y0 + i * 5 + 1, cz + 1, CARPET);
      }
      ladder(cx + 2, y0 + 1, cz - 2, y0 + floors * 5);
      return y0 + floors * 5;
    }
    function ladder(x, y0, z, y1) { for (var y = y0; y <= y1; y++) set(x, y, z, B.LADDER_W); }
    function door(cx, y, cz, r, d) { for (var k = 1; k <= 2; k++) set(cx + d[0] * r, y + k, cz + d[1] * r, AIR); }
    // 壁の外に掛ける旗（紫の地に、黒い縁と白い四角の紋章）
    function banner(x, y, z, d) { set(x, y, z, B['WALL_BANNER_' + dn(d[0], d[1])]); P.banners.push([x, y, z, { color: 'MAGENTA', layers: [{ p: 'border', c: 'PURPLE' }, { p: 'stripe_center', c: 'BLACK' }, { p: 'square', c: 'WHITE' }] }]); }
    // 上り坂の橋：最初の rise マスは階段で 1 段ずつ上がる
    function rampBridge(x, y, z, dx, dz, len, rise) {
      var px = -dz, pz = dx;
      for (var a = 0; a < len; a++) {
        var X = x + dx * a, Z = z + dz * a, yy = y + Math.min(a, rise), up = a < rise;
        for (var c = -1; c <= 1; c++) {
          set(X + px * c, yy, Z + pz * c, up ? st(dx, dz, false) : (c === 0 ? E : PU));
          if (up) set(X + px * c, yy - 1, Z + pz * c, PU);
          for (var k = 1; k <= 3; k++) set(X + px * c, yy + k, Z + pz * c, AIR);
        }
        [-2, 2].forEach(function (c) {
          set(X + px * c, yy, Z + pz * c, PU); if (up) set(X + px * c, yy - 1, Z + pz * c, PU);
          set(X + px * c, yy - (up ? 2 : 1), Z + pz * c, st(-px * Math.sign(c), -pz * Math.sign(c), true));
          if (a % 4 === 1) { set(X + px * c, yy + 1, Z + pz * c, PIL); set(X + px * c, yy + 2, Z + pz * c, ROD); } else set(X + px * c, yy + 1, Z + pz * c, SL);
        });
      }
    }
    // 場所の取り合い：建てた物の箱を覚えて、重なる所には建てない
    var used = [];
    function fits(b, skip) {
      if (b[0] < bx - SPAN + 2 || b[3] > bx + SPAN - 2 || b[2] < bz - SPAN + 2 || b[5] > bz + SPAN - 2 || b[4] > 250) return false;
      return !used.some(function (o) {
        if (skip && skip.indexOf(o) >= 0) return false; return b[0] <= o[3] + 1 && b[3] >= o[0] - 1 && b[1] <= o[4] + 1 && b[4] >= o[1] - 1 && b[2] <= o[5] + 1 && b[5] >= o[2] - 1; });
    }
    function box(cx, y0, cz, r, y1) { return [cx - r, y0, cz - r, cx + r, y1, cz + r]; }
    // 橋：(x, y, z) から向き (dx, dz) へ len。3 マスの通り道、半ブロックの手すり、下に逆さ階段、5 マスごとに灯りの柱
    function bridge(x, y, z, dx, dz, len) {
      var px = -dz, pz = dx;
      for (var a = 0; a < len; a++) {
        var X = x + dx * a, Z = z + dz * a;
        for (var c = -1; c <= 1; c++) { set(X + px * c, y, Z + pz * c, c === 0 ? E : PU); for (var k = 1; k <= 3; k++) set(X + px * c, y + k, Z + pz * c, AIR); }
        [-2, 2].forEach(function (c) {
          set(X + px * c, y, Z + pz * c, PU);
          set(X + px * c, y - 1, Z + pz * c, st(-px * Math.sign(c), -pz * Math.sign(c), true));
          if (a % 5 === 2) { set(X + px * c, y + 1, Z + pz * c, PIL); set(X + px * c, y + 2, Z + pz * c, ROD); }
          else set(X + px * c, y + 1, Z + pz * c, SL);
        });
      }
    }

    // ---------------- 土台と入口の館 ----------------
    var x, z, y, t;
    for (x = bx - 8; x <= bx + 8; x++) for (z = bz - 8; z <= bz + 8; z++) {
      set(x, yb - 1, z, (Math.abs(x - bx) + Math.abs(z - bz)) % 4 === 0 ? PU : E);
      if ((x - bx) % 2 === 0 && (z - bz) % 2 === 0) P.found(x, yb - 2, z, E);
    }
    for (t = -9; t <= 9; t++) {
      set(bx + t, yb - 1, bz - 9, est(0, 1)); set(bx + t, yb - 1, bz + 9, est(0, -1));
      set(bx - 9, yb - 1, bz + t, est(1, 0)); set(bx + 9, yb - 1, bz + t, est(-1, 0));
      P.found(bx + t, yb - 2, bz - 9, E); P.found(bx + t, yb - 2, bz + 9, E); P.found(bx - 9, yb - 2, bz + t, E); P.found(bx + 9, yb - 2, bz + t, E);
    }
    [[-9, -9], [9, -9], [-9, 9], [9, 9]].forEach(function (c) { set(bx + c[0], yb - 1, bz + c[1], E); set(bx + c[0], yb, bz + c[1], PIL); set(bx + c[0], yb + 1, bz + c[1], ROD); });
    room(bx, yb, bz, 5, 6, { doors: [[0, -1]] });
    room(bx, yb + 6, bz, 5, 5, { glass: GP });
    // 入口のひさしと、両脇の灯り
    for (t = -2; t <= 2; t++) set(bx + t, yb + 4, bz - 6, st(0, 1, true));
    set(bx - 2, yb + 1, bz - 6, PIL); set(bx - 2, yb + 2, bz - 6, PIL); set(bx - 2, yb + 3, bz - 6, ROD);
    set(bx + 2, yb + 1, bz - 6, PIL); set(bx + 2, yb + 2, bz - 6, PIL); set(bx + 2, yb + 3, bz - 6, ROD);
    // 館の中の柱とはしご（本塔のはしごと同じ列）
    for (y = yb + 1; y <= yb + 11; y++) set(bx + 3, y, bz - 2, PIL);
    ladder(bx + 2, yb + 1, bz - 2, yb + 11);
    set(bx - 3, yb + 1, bz + 3, B.BREWING_STAND || PU);
    P.chest(bx - 4, yb + 1, bz + 4, 'end_city');
    cap(bx, yb + 11, bz, 5, 0);

    // ---------------- 本塔 ----------------
    var nf = 3 + (R() < 0.5 ? 1 : 0), y0 = yb + 11;
    var ytop = tower(bx, y0, bz, nf);
    crown(bx, ytop, bz, 5, 7, true);
    var sideList = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    // 船の場所を先にとっておく（街の北に浮かぶ）
    var shipZ = bz - 30, shipY = Math.max(ytop - 4, yb + 18);
    used.push([bx - 14, shipY - 3, shipZ - 6, bx + 14, shipY + 21, shipZ + 6]);
    var trunk = [[bx - 10, yb - 2, bz - 10, bx + 10, yb + 12, bz + 10], [bx - 3, yb + 12, bz - 3, bx + 3, ytop - 4, bz + 3], [bx - 8, ytop - 3, bz - 8, bx + 8, ytop + 15, bz + 8]];
    trunk.forEach(function (b) { used.push(b); });

    // 冠の部屋：広い部屋、まわりのバルコニー、張り出しの下の逆さ階段、屋根と尖塔
    function crown(cx, y, cz, r, spire, rich) {
      room(cx, y, cz, r, 6, { glass: GP });
      [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(function (d) { door(cx, y, cz, r, d); });
      under(cx, y, cz, r + 2, 3);
      for (var t = -(r + 1); t <= r + 1; t++) [[t, -(r + 1)], [t, r + 1], [-(r + 1), t], [r + 1, t]].forEach(function (c) {
        set(cx + c[0], y, cz + c[1], PU); set(cx + c[0], y + 1, cz + c[1], Math.abs(t) % 3 === 0 ? PIL : SL);
      });
      ladder(cx + 2, y, cz - 2, y);
      for (t = -(r - 1); t <= r - 1; t++) set(cx + t, y + 1, cz + 2, t % 2 ? CARPET : AIR);
      if (rich) P.chest(cx - r + 1, y + 1, cz + r - 1, 'end_city');
      cap(cx, y + 6, cz, r, spire);
      P.mob('SHELL_GUARD', cx + 0.5, y + 7, cz + 2.5);
    }
    // 宝物の広間（いちばん奥の塔の上）
    var halls = 0;
    function hall(cx, y, cz) {
      halls++;
      room(cx, y, cz, 6, 7, {});
      [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(function (d) { door(cx, y, cz, 6, d); });
      under(cx, y, cz, 8, 3);
      for (var t = -7; t <= 7; t++) [[t, -7], [t, 7], [-7, t], [7, t]].forEach(function (c) {
        set(cx + c[0], y, cz + c[1], PU); set(cx + c[0], y + 1, cz + c[1], Math.abs(t) === 7 || t === 0 ? PIL : SL);
        if (Math.abs(t) === 7) set(cx + c[0], y + 2, cz + c[1], ROD);
      });
      ladder(cx + 2, y, cz - 2, y);
      for (var x2 = cx - 1; x2 <= cx; x2++) for (var z2 = cz - 1; z2 <= cz; z2++) set(x2, y, z2, GLAZE);
      for (t = -3; t <= 3; t++) { set(cx + t, y + 1, cz - 3, CARPET); set(cx + t, y + 1, cz + 3, CARPET); }
      P.chest(cx - 4, y + 1, cz - 4, 'end_city'); P.chest(cx + 4, y + 1, cz + 4, 'end_city'); P.chest(cx - 4, y + 1, cz + 4, 'end_city');
      set(cx + 4, y + 1, cz - 4, B.BREWING_STAND || PU); set(cx + 5, y + 1, cz, B.BREWING_STAND || PU);
      [[-5, -5], [5, -5], [-5, 5], [5, 5]].forEach(function (c) { set(cx + c[0], y + 6, cz + c[1], ROD); });
      cap(cx, y + 7, cz, 6, 6);
      P.mob('SHELL_GUARD', cx + 0.5, y + 1, cz + 5.5); P.mob('SHELL_GUARD', cx - 6.5, y + 1, cz + 0.5); P.mob('SHELL_GUARD', cx + 7.5, y + 1, cz - 3.5);
    }
    // 見張り台：屋根のない台に手すりと灯り
    function lookout(cx, y, cz) {
      for (var x2 = cx - 4; x2 <= cx + 4; x2++) for (var z2 = cz - 4; z2 <= cz + 4; z2++) {
        var e = Math.abs(x2 - cx) === 4 || Math.abs(z2 - cz) === 4, cn = Math.abs(x2 - cx) === 4 && Math.abs(z2 - cz) === 4;
        set(x2, y, z2, (Math.abs(x2 - cx) + Math.abs(z2 - cz)) % 3 === 0 ? E : PU);
        set(x2, y + 1, z2, cn ? PIL : e ? SL : AIR);
        if (cn) { set(x2, y + 2, z2, PIL); set(x2, y + 3, z2, ROD); }
      }
      under(cx, y, cz, 6, 3);
      ladder(cx + 2, y, cz - 2, y);
      set(cx, y + 1, cz, PIL); set(cx, y + 2, cz, PIL); set(cx, y + 3, cz, ROD);
      P.mob('SHELL_GUARD', cx - 2.5, y + 1, cz + 2.5);
    }
    // 枝：塔 (cx, cz) の床 y から向き d へ橋を渡し、浮かぶ塔を建てる。depth が深いほど小さく
    var towers = 1;
    function branch(cx, y, cz, d, depth, home) {
      if (towers >= 7) return false;
      var ramp = R() < 0.45, rise = ramp ? 4 + Math.floor(R() * 2) * 2 : 0, len = (ramp ? 10 : 8) + Math.floor(R() * 4);
      var nx = cx + d[0] * (3 + 1 + len + 3), nz = cz + d[1] * (3 + 1 + len + 3), ny = y + rise;
      var floors = depth === 0 ? 1 + Math.floor(R() * 3) : 1 + Math.floor(R() * 2), ty = ny + floors * 5;
      var kind = halls === 0 && (depth > 0 || R() < 0.5) ? 'hall' : R() < 0.5 ? 'crown' : 'lookout';
      var topR = kind === 'hall' ? 8 : kind === 'crown' ? 6 : 5, topH = kind === 'hall' ? 15 : kind === 'crown' ? 16 : 4;
      var bb = [Math.min(cx + d[0] * 4, nx) - (d[0] ? 0 : 2), y - 2, Math.min(cz + d[1] * 4, nz) - (d[1] ? 0 : 2), Math.max(cx + d[0] * 4, nx) + (d[0] ? 0 : 2), ny + 4, Math.max(cz + d[1] * 4, nz) + (d[1] ? 0 : 2)];
      var tb = box(nx, ny - 6, nz, topR, ty + topH);
      // 橋の箱は出発する塔の壁から少し離して調べる（自分の塔と重なってしまうため）
      var bb2 = bb.slice(); if (d[0] > 0) bb2[0] += 2; if (d[0] < 0) bb2[3] -= 2; if (d[1] > 0) bb2[2] += 2; if (d[1] < 0) bb2[5] -= 2;
      if (!fits(tb) || !fits(bb2, home)) return false;
      used.push(tb); used.push(bb2);
      towers++; (h.parts = h.parts || []).push([kind, nx - bx, ny - yb, nz - bz, depth, floors, ramp ? 'ramp' : 'flat']);
      door(cx, y, cz, 3, d);
      if (ramp) rampBridge(cx + d[0] * 4, y, cz + d[1] * 4, d[0], d[1], len, rise); else bridge(cx + d[0] * 4, y, cz + d[1] * 4, d[0], d[1], len);
      tower(nx, ny, nz, floors);
      door(nx, ny, nz, 3, [-d[0], -d[1]]);
      under(nx, ny, nz, 4);
      for (var x2 = nx - 4; x2 <= nx + 4; x2++) for (var z2 = nz - 4; z2 <= nz + 4; z2++) if (Math.abs(x2 - nx) === 4 || Math.abs(z2 - nz) === 4) set(x2, ny, z2, PU);
      // 外壁の旗（扉のない面）
      sideList.forEach(function (s2) {
        if ((s2[0] === -d[0] && s2[1] === -d[1]) || R() < 0.4) return;
        banner(nx + s2[0] * 4, ny + Math.min(floors, 2) * 5 - 1, nz + s2[1] * 4, s2);
      });
      if (kind === 'hall') hall(nx, ty, nz); else if (kind === 'crown') crown(nx, ty, nz, 4, 8, R() < 0.5); else lookout(nx, ty, nz);
      // さらに枝分かれ（来た向きの反対以外へ）
      if (depth < 2) {
        var order = sideList.filter(function (s2) { return !(s2[0] === -d[0] && s2[1] === -d[1]); }).sort(function () { return R() - 0.5; });
        for (var f = 0; f < floors && f < 2; f++) {
          if (R() < 0.55) for (var k = 0; k < order.length; k++) if (branch(nx, ny + f * 5, nz, order[k], depth + 1, [tb])) { order.splice(k, 1); break; }
        }
      }
      return true;
    }
    // 本塔の各階から、ばらばらの向きへ枝を出す（少なくとも 2 本）
    var tries = sideList.slice().sort(function () { return R() - 0.5; }), made = 0;
    for (var fl = 1; fl < nf; fl++) {
      for (var k2 = 0; k2 < tries.length; k2++) {
        if (made >= 2 && R() < 0.5) break;
        if (branch(bx, y0 + fl * 5, bz, tries[k2], 0, trunk)) { made++; tries.push(tries.splice(k2, 1)[0]); break; }
      }
    }
    if (!halls) for (var k3 = 0; k3 < 4 && !halls; k3++) branch(bx, y0 + 5, bz, sideList[k3], 1, trunk);
    // 本塔と館の旗
    [[1, 0], [-1, 0], [0, 1]].forEach(function (d) { banner(bx + d[0] * 6, yb + 9, bz + d[1] * 6, d); });
    P.mob('SHELL_GUARD', bx - 1.5, y0 + 6, bz + 1.5);

    // ---------------- 帰りのゲートウェイ（土台の角） ----------------
    set(bx - 7, yb - 1, bz + 7, B.BEDROCK); set(bx - 7, yb, bz + 7, B.END_GATEWAY);
    h.gate = [bx + 0.5, yb, bz - 8.5];

    // ---------------- 空の船 ----------------
    // 船首は +x。船体は 3 段で下ほど細く、底に黒曜石の竜骨。甲板に手すりと灯り、帆柱と帆、見張り台、船尾に 2 段の船室
    var sz = shipZ, sx = bx - 12, ys = shipY, L = 24;
    function half(a) { return a <= 2 ? 3 : a <= 16 ? 4 : Math.max(0, Math.round(4 - (a - 16) * 0.62)); }
    for (var a = 0; a < L; a++) {
      var w = half(a);
      for (var lay = 0; lay < 4; lay++) {
        var ww = w - (3 - lay), yy = ys + lay;   // lay 3 が甲板
        if (ww < 0) continue;
        for (var c = -ww; c <= ww; c++) {
          var edge = Math.abs(c) === ww, id = PU;
          if (lay < 3 && edge && ww > 0) id = st(0, -Math.sign(c), true);
          if (lay === 3) id = edge ? PU : (c === 0 ? E : PU);
          set(sx + a, yy, sz + c, id);
        }
      }
      if (a >= 3 && a <= 18) set(sx + a, ys - 1, sz, B.OBSIDIAN);
      // 甲板の手すり
      if (w > 0 && a > 6) { set(sx + a, ys + 4, sz - w, a % 4 === 0 ? PIL : SL); set(sx + a, ys + 4, sz + w, a % 4 === 0 ? PIL : SL); if (a % 4 === 0) { set(sx + a, ys + 5, sz - w, ROD); set(sx + a, ys + 5, sz + w, ROD); } }
    }
    set(sx + L, ys + 3, sz, PU); set(sx + L, ys + 4, sz, B.DRAGON_HEAD || ROD);   // 舳先の竜の頭
    // 帆柱・帆桁・帆・見張り台
    var mx = sx + 11;
    for (y = ys + 4; y <= ys + 18; y++) set(mx, y, sz, PIL);
    for (c = -4; c <= 4; c++) { set(mx, ys + 15, sz + c, SL); set(mx, ys + 8, sz + c, SLT); }
    for (y = ys + 9; y <= ys + 14; y++) for (c = -3; c <= 3; c++) set(mx + 1, y, sz + c, Math.abs(c) === 3 && (y === ys + 9 || y === ys + 14) ? AIR : WOOL);
    for (x = mx - 1; x <= mx + 1; x++) for (z = sz - 1; z <= sz + 1; z++) { set(x, ys + 17, z, x === mx && z === sz ? PIL : PU); if (x !== mx || z !== sz) set(x, ys + 18, z, SL); }
    set(mx, ys + 19, sz, ROD);
    // 前の小さな帆柱
    for (y = ys + 4; y <= ys + 11; y++) set(sx + 18, y, sz, PIL);
    for (c = -2; c <= 2; c++) { set(sx + 18, ys + 10, sz + c, SL); for (y = ys + 6; y <= ys + 9; y++) set(sx + 19, y, sz + c, WOOL); }
    set(sx + 18, ys + 12, sz, ROD);
    // 船尾の船室（2 段）
    for (a = 0; a <= 6; a++) for (c = -3; c <= 3; c++) for (y = ys + 4; y <= ys + 11; y++) {
      var wl = a === 0 || a === 6 || Math.abs(c) === 3, fl = y === ys + 8, rf = y === ys + 11, id2 = AIR;
      if (rf) id2 = PU;
      else if (fl) id2 = PU;
      else if (wl) {
        var corner2 = Math.abs(c) === 3 && (a === 0 || a === 6), win = (y === ys + 6 || y === ys + 10) && (Math.abs(c) === 3 ? (a === 2 || a === 4) : c % 2 === 0);
        id2 = corner2 ? PIL : win ? GP : PU;
      }
      set(sx + a, y, sz + c, id2);
    }
    for (y = ys + 4; y <= ys + 10; y++) set(sx + 1, y, sz, B.LADDER_E);   // 船尾の壁のはしごで上の段へ
    set(sx + 6, ys + 4, sz, AIR); set(sx + 6, ys + 5, sz, AIR);   // 甲板への戸口
    set(sx + 6, ys + 9, sz, AIR); set(sx + 6, ys + 10, sz, AIR);  // 上の段からバルコニーへ
    for (c = -3; c <= 3; c++) { set(sx + 7, ys + 8, sz + c, SLT); set(sx + 7, ys + 9, sz + c, c % 2 ? SL : AIR); }
    for (c = -4; c <= 4; c++) { set(sx - 1, ys + 11, sz + c, st(1, 0, true)); set(sx + 7, ys + 11, sz + c, st(-1, 0, true)); }
    for (a = -1; a <= 7; a++) { set(sx + a, ys + 11, sz - 4, st(0, 1, true)); set(sx + a, ys + 11, sz + 4, st(0, -1, true)); }
    for (a = 0; a <= 6; a += 2) for (c = -3; c <= 3; c += 6) set(sx + a, ys + 12, sz + c, SL);
    set(sx, ys + 12, sz - 3, ROD); set(sx, ys + 12, sz + 3, ROD); set(sx + 6, ys + 12, sz - 3, ROD); set(sx + 6, ys + 12, sz + 3, ROD);
    set(sx + 3, ys + 7, sz, ROD); set(sx + 3, ys + 10, sz, ROD);
    // 船室の中：額縁のエリトラ、チェスト、醸造台、じゅうたん
    set(sx + 5, ys + 10, sz, B.ITEM_FRAME_W); P.frames.push([sx + 5, ys + 10, sz, { key: 'ELYTRA', n: 1 }]);
    for (y = ys + 9; y <= ys + 10; y++) set(sx + 6, y, sz, PU);   // 額縁を掛ける壁（上の段の戸口は横に）
    set(sx + 6, ys + 9, sz + 1, AIR); set(sx + 6, ys + 10, sz + 1, AIR);
    P.chest(sx + 2, ys + 4, sz - 2, 'end_city'); P.chest(sx + 2, ys + 4, sz + 2, 'end_city');
    set(sx + 4, ys + 4, sz - 2, B.BREWING_STAND || PU); set(sx + 4, ys + 4, sz + 2, B.BREWING_STAND || PU);
    for (a = 2; a <= 5; a++) set(sx + a, ys + 4, sz, CARPET);
    P.mob('SHELL_GUARD', sx + 14.5, ys + 4, sz + 1.5); P.mob('SHELL_GUARD', sx + 20.5, ys + 4, sz - 0.5); P.mob('SHELL_GUARD', sx + 3.5, ys + 9, sz - 1.5);
    banner(sx + 3, ys + 7, sz - 4, [0, -1]); banner(sx + 3, ys + 7, sz + 4, [0, 1]);
    h.ship = [sx, ys, sz];
    return P;
  };

  // ---------------- 初めて読み込んだチャンクに旗の模様を置く ----------------
  var Mobs = WG.Mobs, Game = WG.Game;
  if (Mobs) {
    var populate = Mobs.prototype.populate;
    Mobs.prototype.populate = function (cx, cz) {
      var wd = this.world, first = !(wd.populated && wd.populated.has(cx + ',' + cz));
      var r = populate.apply(this, arguments);
      if (first && wd.gen && wd.dimKey === 'end') WG.structuresNear(wd, cx << 4, cz << 4).forEach(function (p) {
        (p.banners || []).forEach(function (b) {
          if (!p.inChunk(b[0], b[2], cx, cz)) return;
          if (!wd.banners) wd.banners = new Map();
          wd.banners.set(b[0] + ',' + b[1] + ',' + b[2], { color: b[3].color, layers: b[3].layers.slice() });
        });
      });
      return r;
    };
  }
  // ---------------- 宝：ダイヤと鉄の道具・防具にはエンチャント（Minecraft と同じく、街の宝は強い） ----------------
  if (Game && WG.rollEnchants) {
    var chestAt = Game.prototype.chestAt;
    Game.prototype.chestAt = function (x, y, z) {
      var wd = this.world, key = x + ',' + y + ',' + z, fresh = wd.chests && !wd.chests.has(key);
      var c = chestAt.apply(this, arguments);
      if (!fresh || wd.dimKey !== 'end' || !c) return c;
      var isCity = WG.structuresNear(wd, x, z).some(function (p) { return p.loot && p.loot[key] === 'end_city'; });
      if (!isCity) return c;
      var rnd = S.rng(WG.hash(wd.seed || 0, x, y, z, 401));
      c.forEach(function (s) {
        if (s && /^(DIAMOND|IRON)_(SWORD|PICKAXE|SHOVEL|AXE|HELMET|CHESTPLATE|LEGGINGS|BOOTS)$/.test(s.key)) {
          var e = WG.rollEnchants(s.key, 20 + Math.floor(rnd() * 20), rnd, false);
          if (e && Object.keys(e).length) s.ench = e;
        }
      });
      return c;
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
