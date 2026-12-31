const test = require('node:test'), assert = require('node:assert/strict'), { lines, compare } = require('../app/watch'), { convert } = require('../ui/js/calc');
const P = x => `<!doctype html><title>t</title><script>var a="<p>x</p>"</script><h1>お知らせ &amp; 案内</h1><!-- <p>隠し</p> --><p title="a>b">在庫は<b>残り${x}点</b>です</p><p>12:30:05</p><p>3分前</p>`;
test('見張り: 文字だけを比べ、時刻やスクリプトの違いは無視する', () => {
  assert.deepEqual(lines(P(3)), ['お知らせ & 案内', '在庫は残り3点です']); const a = compare(P(3), null); assert.deepEqual(a.added, []);
  assert.deepEqual(compare(P(3).replace('12:30:05', '18:00:00').replace('"<p>', '"y<p>'), a.marks).added, []); const b = compare(P(2), a.marks); assert.deepEqual(b.added, ['在庫は残り2点です']); assert.equal(b.gone, 1);
  const t = Date.now(); lines('<script'.repeat(3e5)); lines('<'.repeat(1e6)); lines('<a "'.repeat(2e5)); lines('<script>'.repeat(3e5)); assert.ok(Date.now() - t < 3000);
});
test('単位の換算', () => {
  for (const [s, v, u] of [['10km', 6.2137, 'マイル'], ['3坪', 9.9174, 'm2'], ['72F', 22.222, '°C'], ['20℃', 68, '°F'], ['5 mile km', 8.0467, 'km'], ['180cmをフィート', 5.9055, 'フィート'], ['2合', 360.78, 'mL'], ['100 mph', 160.93, 'km/h']]) assert.deepEqual(convert(s), { v, u }, s);
  for (const s of ['10', 'km', '10kg m', '5 people', '東京 10km', '10km km', '3d', '2026年']) assert.equal(convert(s), null, s);
});
