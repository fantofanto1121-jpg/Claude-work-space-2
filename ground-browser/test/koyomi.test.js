const { test } = require('node:test'), assert = require('node:assert/strict'); const { Koyomi } = require('../ui/js/koyomi.js');
test('二十四節気: 国立天文台の暦と同じ日になる', () => {
  for (const [k, n] of [['2024-02-04', '立春'], ['2025-02-03', '立春'], ['2025-02-02', '大寒'], ['2024-03-20', '春分'], ['2024-06-21', '夏至'], ['2024-09-22', '秋分'], ['2025-09-23', '秋分'], ['2024-12-21', '冬至'], ['2025-12-22', '冬至'], ['2025-12-21', '大雪'], ['2021-02-03', '立春']]) { const o = Koyomi.of(k); assert.equal(Koyomi.name(o.i), n, k); if (n !== '大寒' && n !== '大雪') assert.equal(o.from, k); }
  for (let i = 0, t = Date.parse('2026-01-01'), was = -1; i < 800; i++, t += 864e5) { const k = new Date(t).toISOString().slice(0, 10), o = Koyomi.of(k); assert.ok(o.from <= k && k < o.to, k + JSON.stringify(o)); assert.ok(was < 0 || o.i === was || o.i === (was + 1) % 24, k); was = o.i; }
});
