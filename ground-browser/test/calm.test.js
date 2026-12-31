const { test } = require('node:test'), assert = require('node:assert/strict'), { Days } = require('../ui/js/calm.js');
const now = new Date(2026, 11, 31, 23, 30), n = (date, yearly = false) => Days.left({ date, yearly }, now).n;
test('日付: 残りと経過、毎年、うるう日', () => {
  assert.equal(n('2027-01-01'), 1); assert.equal(n('2026-12-31'), 0); assert.equal(n('2026-12-01'), -30);
  assert.equal(n('1990-12-31', true), 0); assert.equal(n('1990-12-30', true), 364); assert.equal(n('2000-02-29', true), 60);
});
test('日付: 形の違うものは入れず、同じものは重ねない', () => {
  const have = [{ id: 'a', name: '旅行', date: '2027-01-12', yearly: false }]; let i = 0;
  assert.equal(Days.merge(have, [{ name: '旅行', date: '2027-01-12' }, { name: 'x', date: '2027-02-30' }, { name: '', date: '2027-01-01' }, { name: 5, date: '2027-01-01' }, { name: '誕生日', date: '2001-04-02', yearly: true }, null], () => 'n' + i++), 1);
  assert.deepEqual(have[1], { id: 'n0', name: '誕生日', date: '2001-04-02', yearly: true }); assert.equal(Days.merge(have, 'x', () => ''), 0);
});
