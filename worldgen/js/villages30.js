// 村の種類（ロードマップ 第 30 段階）
// 村の家の作りは js/features.js の STYLES（平原・タイガ・サバンナ・砂漠に、雪原を加えた。草地・ヒマワリ平原・巨大なタイガ・樹氷にも村ができる）。
// ここでは村人の服を土地ごとに変える：雪国（毛の帽子と青いマフラー）・砂漠（赤い頭巾と黄色の帯）・サバンナ（橙のマフラー）・
// タイガ（茶色の毛皮の帽子）・沼（葉の帽子）・ジャングル（葉の髪飾りと花）。平原はそのまま
(function (G) {
  'use strict';
  var WG = G.WG = G.WG || {};
  var Mobs = WG.Mobs, MODELS = WG.MOB_MODELS;
  if (!Mobs || !MODELS || !MODELS.VILLAGER) return;
  function hex(c) { return [parseInt(c.substr(1, 2), 16), parseInt(c.substr(3, 2), 16), parseInt(c.substr(5, 2), 16)]; }
  function wear(type, parts) { return parts.map(function (p) { return { o: p[0], s: p[1], c: hex(p[2]), sw: null, only: function (m) { return m.vtype === type; } }; }); }
  var OUTFITS = []
    .concat(wear('snow', [[[-4.5, 32, -4.5], [9, 3, 9], '#eef0f2'], [[-4.6, 22.5, -3.6], [9.2, 2, 7.2], '#3a6aa8'], [[2.5, 20.5, 3.4], [2, 2.5, 0.4], '#3a6aa8']]))
    .concat(wear('desert', [[[-4.4, 31, -4.4], [8.8, 1.6, 8.8], '#c84a3a'], [[-4.6, 10, -3.6], [9.2, 1.5, 7.2], '#e8b840']]))
    .concat(wear('savanna', [[[-4.6, 22.5, -3.6], [9.2, 2, 7.2], '#d8742a'], [[-4.3, 32.5, -4.3], [8.6, 1, 8.6], '#e8c040']]))
    .concat(wear('taiga', [[[-4.6, 32, -4.6], [9.2, 3.2, 9.2], '#6a4a30'], [[-4.8, 28, -2], [0.6, 4, 4], '#6a4a30'], [[4.2, 28, -2], [0.6, 4, 4], '#6a4a30']]))
    .concat(wear('swamp', [[[-5.5, 33.5, -5.5], [11, 1, 11], '#4a7a3a'], [[-2, 34.5, -2], [4, 2, 4], '#3a6a2a']]))
    .concat(wear('jungle', [[[-4.3, 33, -4.3], [8.6, 1.6, 8.6], '#3a8a3a'], [[2.2, 34.2, 2.2], [1.6, 1.6, 1.6], '#e84a5a'], [[-3.8, 34.2, -1], [1.2, 2.5, 1.2], '#4a9a3a']]));
  MODELS.VILLAGER = MODELS.VILLAGER.concat(OUTFITS);
  var VTYPE = [[/snowy|ice|frozen|grove|slopes|peaks/, 'snow'], [/desert/, 'desert'], [/savanna|badlands/, 'savanna'], [/taiga/, 'taiga'], [/swamp|mangrove/, 'swamp'], [/jungle|bamboo/, 'jungle']];
  WG.villagerType = function (bk) { for (var i = 0; i < VTYPE.length; i++) if (VTYPE[i][0].test(bk)) return VTYPE[i][1]; return 'plains'; };
  var spawn = Mobs.prototype.spawn;
  Mobs.prototype.spawn = function (type, x, y, z) {
    var m = spawn.apply(this, arguments), wd = this.world;
    if (m && type === 'VILLAGER' && m.vtype == null && wd.dimKey === 'overworld' && wd.biomeAt) m.vtype = WG.villagerType(WG.BIOMES[wd.biomeAt(Math.floor(x), Math.floor(z))].key);
    return m;
  };
})(typeof window !== 'undefined' ? window : globalThis);
