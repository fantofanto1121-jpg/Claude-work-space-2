const test = require('node:test'), assert = require('node:assert');
const { argon2id } = require('hash-wasm'), { Vault } = require('../ui/js/vault-core.js');
const mem = () => { let d = null, k = null; return { load: async () => d && JSON.parse(d), save: async x => { d = JSON.stringify(x); }, loadKey: async () => k, saveKey: async x => { k = x; }, raw: () => d, swap: f => { const o = JSON.parse(d); f(o); d = JSON.stringify(o); }, dropKey: () => { k = null; } }; };
const PW = 'correct horse 電池';

test('作成、施錠、解錠、誤ったパスワード', async () => {
  const s = mem(), v = new Vault({ argon2id, store: s }); await v.setup(PW);
  await v.add({ title: '図書館', url: 'https://lib.example/login', user: 'me', pass: 'himitsu-123' });
  for (const w of ['図書館', 'lib.example', 'himitsu']) assert(!s.raw().includes(w), w + ' が平文で残っている');
  v.lock(); await assert.rejects(v.list(), /locked/); await assert.rejects(v.unlock('wrong password'), /wrong/);
  await v.unlock(PW); const [i] = await v.list(); assert.equal(i.user, 'me'); assert(!('pass' in i)); assert.equal(await v.reveal(i.id), 'himitsu-123');
});
test('復旧コードで開き直し、新しいパスワードにできる', async () => {
  const s = mem(), v = new Vault({ argon2id, store: s }), code = await v.setup(PW); await v.add({ url: 'https://a.example', pass: 'p' });
  v.lock(); s.dropKey(); await assert.rejects(v.recover('0000-0000', 'another-pass-1'), /wrong/);
  await v.recover(code.toLowerCase(), 'another-pass-1'); v.lock(); await assert.rejects(v.unlock(PW), /wrong/); await v.unlock('another-pass-1'); assert.equal((await v.list()).length, 1);
});
test('候補は正式なアドレスの完全一致とHTTPSだけ', async () => {
  const v = new Vault({ argon2id, store: mem() }); await v.setup(PW); await v.add([{ url: 'https://bank.example/login', pass: 'p' }, { url: 'http://old.example', pass: 'q' }]);
  const n = async u => (await v.candidates(u)).length;
  assert.equal(await n('https://bank.example/other'), 1);
  for (const u of ['http://bank.example/', 'https://bank.example.evil.test/', 'https://www.bank.example/', 'https://bank.example:8443/', 'https://old.example/', 'about:blank']) assert.equal(await n(u), 0, u);
});
test('項目のすり替えを検出する', async () => {
  const s = mem(), v = new Vault({ argon2id, store: s }); await v.setup(PW); await v.add([{ url: 'https://a.example', pass: '1' }, { url: 'https://b.example', pass: '2' }]);
  s.swap(d => { const [a, b] = d.items; [a.pass, b.pass] = [b.pass, a.pass]; }); await assert.rejects(v.reveal((await v.list())[0].id));
});
