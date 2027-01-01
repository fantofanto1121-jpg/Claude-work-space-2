const { test } = require('node:test'), assert = require('node:assert/strict'); global.document = {}; global.Daily = require('../ui/js/daily.js').Daily; global.Koyomi = require('../ui/js/koyomi.js').Koyomi; const { Cal, Sketch } = require('../ui/js/cal.js'); delete global.document;
test('祝日: 2026年と2027年', () => {
  assert.deepEqual(Object.keys(Cal.holidays(2026)).sort().map(k => k.slice(5)), ['01-01', '01-12', '02-11', '02-23', '03-20', '04-29', '05-03', '05-04', '05-05', '05-06', '07-20', '08-11', '09-21', '09-22', '09-23', '10-12', '11-03', '11-23']); assert.equal(Cal.holidays(2026)['2026-05-06'], '振替休日'); assert.equal(Cal.holidays(2026)['2026-09-22'], '国民の休日');
  assert.deepEqual(Object.keys(Cal.holidays(2027)).sort().map(k => k.slice(5)), ['01-01', '01-11', '02-11', '02-23', '03-21', '03-22', '04-29', '05-03', '05-04', '05-05', '07-19', '08-11', '09-20', '09-23', '10-11', '11-03', '11-23']); assert.deepEqual(Cal.holidays(2019), {});
});
test('手書き: 線の形と、消すときの当たり', () => {
  const s = { t: 'b', c: 1, w: 1, p: [100, 100, 300, 100, 500, 120] }; assert.match(Sketch.shape(s), /^<path d="M[^N]*Z"/); assert.doesNotMatch(Sketch.shape({ ...s, t: 'p' }), /NaN|undefined/); assert.match(Sketch.shape({ ...s, p: [5, 5] }), /circle/); assert.ok(Sketch.near(s, 200, 110, 16)); assert.ok(!Sketch.near(s, 200, 180, 16));
  const my = Daily.fresh(); let i = 0; const b = { draws: [{ t: 5, st: [s, { t: 'b', c: 99, w: 0, p: [1, 1] }, { t: 'p', c: 0, w: 0, p: ['<b>', 1] }] }, { t: 6, st: [] }] }; assert.equal(Daily.merge(my, b, () => 'n' + i++), 1); assert.deepEqual(my.draws[0].st, [s]); assert.equal(Daily.merge(my, b, () => 'x'), 0);
});
