const { test } = require('node:test'), assert = require('node:assert/strict'); global.Daily = require('../ui/js/daily.js').Daily;
const { Cards } = require('../ui/js/cards.js');
test('単語帳: 覚えるほど間があき、まちがえたら最初に戻る', () => {
  const c = { b: 0, due: '2026-12-31' }, a = (ok, d) => { Cards.answer(c, ok, d, Daily.shift); return [c.b, c.due]; };
  assert.deepEqual(a(true, '2026-12-31'), [1, '2027-01-01']); assert.deepEqual(a(true, '2027-01-01'), [2, '2027-01-04']); for (let i = 0; i < 9; i++) a(true, '2027-01-04'); assert.deepEqual([c.b, c.due], [5, '2027-02-08']); assert.deepEqual(a(false, '2027-02-08'), [0, '2027-02-08']);
  assert.equal(Cards.due({ c: [c, { due: '2027-03-01' }] }, '2027-02-08').length, 1);
});
test('単語帳: まとめて入れる行の読み方', () => assert.deepEqual(Cards.parse('apple, りんご\n\nriver\t川\n意味のない行\n鎌倉幕府：1185年, 諸説あり\r\n , x'), [{ q: 'apple', a: 'りんご' }, { q: 'river', a: '川' }, { q: '鎌倉幕府', a: '1185年, 諸説あり' }]));
test('単語帳の控え: 同じ札は重ねない', () => {
  const my = { ...Daily.fresh(), decks: [{ id: 'd', name: '英語', c: [{ id: 'x', q: 'sea', a: '海', b: 3, due: '2027-01-09' }] }] }; let i = 0;
  Daily.merge(my, { decks: [{ name: '英語', c: [{ q: 'sea', a: '海', b: 0 }, { q: 'sky', a: '空', b: 99, due: 'x' }, { q: 5, a: 'x' }] }, { name: '歴史', c: 'x' }, null] }, () => 'n' + i++);
  assert.equal(my.decks[0].c.length, 2); assert.equal(my.decks[0].c[0].b, 3); assert.equal(my.decks[0].c[1].b, 0); assert.deepEqual(my.decks[1].c, []);
});
