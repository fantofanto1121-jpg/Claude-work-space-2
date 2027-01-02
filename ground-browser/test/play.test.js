const { test } = require('node:test'), assert = require('node:assert/strict'); const { Due, Puzzle } = require('../ui/js/play.js');
test('期限: 表し方と並び', () => {
  const n = '2026-12-31'; assert.deepEqual(['2026-12-28', n, '2027-01-01', '2027-01-07', '2027-02-03'].map(d => Due.label(d, n)), ['3日過ぎ', 'きょう', 'あした', 'あと7日', '2027年2月3日']);
  assert.deepEqual(Due.sort([{ s: 'a' }, { s: 'b', d: '2027-02-01' }, { s: 'c' }, { s: 'd', d: '2027-01-01' }]).map(x => x.s).join(''), 'dbac'); assert.equal(Due.ok('2027-02-30'), false); assert.equal(Due.ok('1970-01-01'), true); assert.equal(Due.ok(null), false);
});
test('パズル: 混ぜても必ず解ける形で、列ごと動く', () => {
  assert.deepEqual(Puzzle.slide([0, 1, 2, 3, 4, 5, 6, 7, 8], 3, 6), [0, 1, 2, 3, 4, 5, 8, 6, 7]); assert.deepEqual(Puzzle.slide([0, 1, 2, 3, 4, 5, 6, 7, 8], 3, 2), [0, 1, 8, 3, 4, 2, 6, 7, 5]); assert.equal(Puzzle.slide([0, 1, 2, 3, 4, 5, 6, 7, 8], 3, 4), null); assert.equal(Puzzle.slide([0, 1, 2, 3, 4, 5, 6, 7, 8], 3, 8), null);
  for (const n of [3, 4]) for (let t = 0; t < 60; t++) { const c = Puzzle.mix(n); assert.equal(new Set(c).size, n * n); assert.ok(!Puzzle.done(c)); let inv = 0; const a = c.filter(x => x < n * n - 1); for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[i] > a[j]) inv++; const row = n - (c.indexOf(n * n - 1) / n | 0); assert.equal(n % 2 ? inv % 2 : (inv + row) % 2, n % 2 ? 0 : 1); }
});
test('くり返し: 次の日へ送る', () => {
  const t = (x, now) => { const m = Due.tick(x, now); return [x.d, x.done, !!m]; };
  assert.deepEqual(t({ d: '2026-12-31', r: 'w', done: false }, '2027-01-15'), ['2027-01-21', false, true]); assert.deepEqual(t({ d: '2027-01-02', r: 'd', done: false }, '2027-01-02'), ['2027-01-03', false, true]);
  const m = { d: '2027-01-31', r: 'm', rd: 31, done: false }; assert.deepEqual(t(m, '2027-01-31')[0], '2027-02-28'); assert.deepEqual(t(m, '2027-02-28')[0], '2027-03-31'); assert.deepEqual(t({ d: '2026-12-15', r: 'm', done: false }, '2026-12-10')[0], '2027-01-15');
  assert.deepEqual(t({ d: '2027-01-02', done: false }, '2027-01-02'), ['2027-01-02', true, false]); assert.deepEqual(Due.keep({ d: '2027-01-02', r: 'x', rd: 5 }), { d: '2027-01-02' }); assert.deepEqual(Due.keep({ r: 'w' }), {});
});
