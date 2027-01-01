const { test } = require('node:test'), assert = require('node:assert/strict'); global.Daily = require('../ui/js/daily.js').Daily;
const { Shelf } = require('../ui/js/shelf.js');
test('お金: 月のまとめは収入を分けて数える', () => {
  const l = [['2026-12-31', 0, 500], ['2027-01-01', 0, 1200], ['2027-01-31', 2, 300], ['2027-01-31', 6, 9000]].map(([k, c, v]) => ({ k, c, v, s: '' })), r = Shelf.sum(l, '2027-01');
  assert.deepEqual([r.out, r.inn, r.by[0], r.days.length, r.days[0], r.days[30]], [1500, 9000, 1200, 31, 1200, 300]); assert.equal(Shelf.sum([], '2028-02').days.length, 29);
  assert.deepEqual([Shelf.num('１，２００円'), Shelf.num('3 500')], [1200, 3500]); assert.ok(Number.isNaN(Shelf.num('abc')));
});
test('前の版の記録にも、新しい入れ物を足して控えを戻せる', () => {
  const my = { part: 'diary', diary: {}, habits: [], clocks: [], timer: null }; let i = 0; const b = { books: [{ t: '海', st: 1, n: 100, p: 999, end: 'x' }, { t: '' }, null], money: [{ k: '2027-01-01', c: 0, v: 100, s: 'パン' }, { k: '2027-01-01', c: 0, v: 100, s: 'パン' }, { k: 'x', c: 0, v: 1 }, { k: '2027-01-01', c: 9, v: 1 }, { k: '2027-01-01', c: 0, v: -5 }], budget: 30000 };
  Daily.merge(my, b, () => 'n' + i++); assert.deepEqual([my.books.length, my.books[0].p, my.books[0].end, my.money.length, my.budget], [1, 100, '', 2, 30000]);
  assert.equal(Daily.merge(my, b, () => 'x'), 0); assert.deepEqual(my.decks, []);
});
