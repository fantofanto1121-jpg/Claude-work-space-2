const { test } = require('node:test'), assert = require('node:assert/strict'), { Daily } = require('../ui/js/daily.js');
test('続けること: 月をまたぐ連続、きょうがまだの日、途切れ', () => {
  const d = ['2026-12-28', '2026-12-30', '2026-12-31', '2027-01-01']; assert.equal(Daily.streak(d, '2027-01-01'), 3); assert.equal(Daily.streak(d, '2027-01-02'), 3); assert.equal(Daily.streak(d, '2027-01-03'), 0); assert.equal(Daily.streak([], '2027-01-01'), 0);
});
test('今夜の月: 知られた新月と満月に合う', () => { // 2024年4月8日は日食（新月）、2025年3月14日と9月7日は月食（満月）
  const n = Daily.moon(Date.UTC(2024, 3, 8, 18, 21)); assert(Math.min(n.age, 29.53 - n.age) < .8, n.age); for (const t of [Date.UTC(2025, 2, 14, 6, 55), Date.UTC(2025, 8, 7, 18, 9)]) assert(Math.abs(Daily.moon(t).age - 14.77) < .8, Daily.moon(t).age);
});
test('毎日の控え: 形の違うものを除き、いまの記録は書き換えない', () => {
  const my = { diary: { '2026-12-31': { m: 1, s: '元' } }, habits: [{ id: 'a', s: '散歩', d: ['2026-12-31'] }], clocks: ['Europe/London'] }; let i = 0;
  const n = Daily.merge(my, { diary: { '2026-12-31': { m: 4, s: '別' }, '2026-02-30': { m: 1 }, '2026-12-30': { m: 0, s: 5 }, __proto__x: { m: 1 }, '2026-12-29': { m: 9 } }, habits: [{ s: '散歩', d: ['2026-12-30', 'x'] }, { s: '', d: [] }, { s: '読書' }], clocks: ['Nowhere/X', 'Asia/Tokyo', 'constructor'] }, () => 'n' + i++);
  assert.equal(n, 4); assert.equal(my.diary['2026-12-31'].s, '元'); assert.deepEqual(my.diary['2026-12-30'], { m: 0, s: '' }); assert.deepEqual(my.habits[0].d, ['2026-12-30', '2026-12-31']); assert.deepEqual(my.clocks, ['Europe/London', 'Asia/Tokyo']); assert.equal(Daily.merge(my, null, () => ''), 0);
});
