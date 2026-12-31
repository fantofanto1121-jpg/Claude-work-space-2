const test = require('node:test'), assert = require('node:assert/strict'), { Privacy, kindsOf } = require('../app/privacy');
const S = 'persist:space-work';
test('教える情報: サイトの設定が全体より優先する', () => {
  const p = new Privacy(); assert.equal(p.decide(S, 'a.example', 'geolocation'), 'ask'); assert.equal(p.decide(S, 'a.example', 'cookie3'), 'deny');
  p.set({ all: { geolocation: 'deny', referrer: 'deny' }, site: { 'a.example': { geolocation: 'allow', referrer: 'allow' } } });
  assert.equal(p.decide(S, 'a.example', 'geolocation'), 'allow'); assert.equal(p.decide(S, 'b.example', 'geolocation'), 'deny'); assert.equal(p.decide(S, 'sub.a.example', 'geolocation'), 'deny'); assert.equal(p.decide(S, 'a.example', 'referrer'), 'allow');
});
test('教える情報: 今回だけの許可、断る設定、記録しないスペース', () => {
  const p = new Privacy(); p.allowOnce(S, 'a.example', ['camera']); assert.equal(p.decide(S, 'a.example', 'camera'), 'allow'); assert.equal(p.decide(S, 'a.example', 'mic'), 'ask'); assert.equal(p.decide('persist:space-hobby', 'a.example', 'camera'), 'ask');
  p.set({ site: { 'a.example': { camera: 'deny' } } }); assert.equal(p.decide(S, 'a.example', 'camera'), 'deny'); p.set({ site: {} }); p.forget('a.example', 'camera'); assert.equal(p.decide(S, 'a.example', 'camera'), 'ask');
  p.set({ site: { 'b.example': { mic: 'allow' } } }); assert.equal(p.decide('private', 'b.example', 'mic'), 'ask'); assert.equal(p.decide(S, 'b.example', 'mic'), 'allow');
});
test('教える情報: おかしな値では許さない', () => {
  const p = new Privacy(); p.set({ all: { geolocation: 'allow', camera: 'yes' }, site: JSON.parse('{"__proto__":{"camera":"allow"},"c.example":{"camera":1}}'), place: { lat: 999, lon: 0 } });
  assert.equal(p.decide(S, 'z.example', 'geolocation'), 'ask'); assert.equal(p.decide(S, 'c.example', 'camera'), 'ask'); assert.equal(p.decide(S, 'z.example', 'unknown'), 'deny'); assert.equal(p.decide(S, 'toString', 'camera'), 'ask'); assert.equal(p.place, null);
  assert.deepEqual(kindsOf('media', ['audio']), ['mic']); assert.deepEqual(kindsOf('media', []), ['camera', 'mic']); assert.equal(kindsOf('usb'), null);
});
