// テンプレートの場所を探す（シード 7）。結果は js/templates.js の PLACES に貼る
// 使い方: node tools/find_templates.js
'use strict';
var WG = require('./load.js'), SEED = '7';
var ow = new WG.World(SEED, 'overworld'), BI = WG.BI;
function nearestBiome(ids, step, R, extra) {
  var best = null;
  for (var r = 0; r <= R; r += step) for (var a = 0; a < Math.max(1, r * 6 / step); a++) {
    var t = a / Math.max(1, r * 6 / step) * Math.PI * 2, x = Math.round(Math.cos(t) * r), z = Math.round(Math.sin(t) * r);
    var c = ow.gen.column(x, z);
    if (ids.indexOf(c.b) >= 0 && (!extra || extra(x, z, c))) return { x: x, z: z, h: c.h };
  }
  return best;
}
var out = {};
// 山：原点から 1500 ブロック以内でいちばん高い所
var top = null;
for (var x = -1500; x <= 1500; x += 12) for (var z = -1500; z <= 1500; z += 12) { var c = ow.gen.column(x, z); if (!top || c.h > top.h) top = { x: x, z: z, h: c.h }; }
out.mountain = { dim: 'overworld', x: top.x, z: top.z, y: top.h + 1, note: 'biome ' + WG.BIOMES[ow.gen.column(top.x, top.z).b].name };
// 川：川のバイオームで、両岸が見えるところ
var rv = nearestBiome([BI.RIVER], 8, 2000, function (x, z, c) { return c.h < 63; });
out.river = { dim: 'overworld', x: rv.x, z: rv.z, y: 70 };
// 海：深い海
var oc = nearestBiome([BI.DEEP_OCEAN, BI.OCEAN, BI.WARM_OCEAN, BI.COLD_OCEAN], 16, 3000, function (x, z, c) { return c.h < 45; });
out.ocean = { dim: 'overworld', x: oc.x, z: oc.z, y: 70 };
// 村
var st = ow.gen.structures, bv = null;
for (var rx = -8; rx <= 8; rx++) for (var rz = -8; rz <= 8; rz++) { var v = st.village(rx, rz); if (v && (!bv || Math.hypot(v.x, v.z) < Math.hypot(bv.x, bv.z))) bv = v; }
out.village = { dim: 'overworld', x: bv.x, z: bv.z };
// 砂漠のピラミッド
var bt = null;
for (rx = -10; rx <= 10; rx++) for (rz = -10; rz <= 10; rz++) { var tp = st.temple(rx, rz); if (tp && (!bt || Math.hypot(tp.x, tp.z) < Math.hypot(bt.x, bt.z))) bt = tp; }
if (bt) out.desert_pyramid = { dim: 'overworld', x: bt.x, z: bt.z, y: bt.y };
var KINDS = { stronghold: 'overworld', monument: 'overworld', jungle: 'overworld', ship: 'overworld', mansion: 'overworld', outpost: 'overworld', ruined_portal: 'overworld', igloo: 'overworld',
  ocean_ruin: 'overworld', swamp_hut: 'overworld', ancient_city: 'overworld', buried_treasure: 'overworld', trail_ruins: 'overworld', desert_well: 'overworld', trial_chambers: 'overworld',
  fortress: 'nether', bastion: 'nether', city: 'end' };
var worlds = { overworld: ow, nether: new WG.World(SEED, 'nether'), end: new WG.World(SEED, 'end') };
Object.keys(KINDS).forEach(function (k) {
  var r = null, n;
  for (n = 4; n <= 24 && !r; n += 6) r = WG.locateStructure(worlds[KINDS[k]], k, 0, 0, n);
  out[k] = r ? { dim: KINDS[k], x: r.x, z: r.z, y: r.y } : null;
});
console.log(JSON.stringify(out, null, 1));
