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
test('同期: 金庫を別の端末で使い、追加と削除がそろう', async () => {
  const sa = mem(), sb = mem(), a = new Vault({ argon2id, store: sa }), b = new Vault({ argon2id, store: sb }); await a.setup(PW); await a.add([{ url: 'https://one.example', user: 'u', pass: 'himitsu-1' }, { url: 'https://two.example', user: 'u', pass: '2' }]);
  const box = await a.share(); assert(!JSON.stringify(box).includes('himitsu') && !JSON.stringify(box).includes('one.example')); await assert.rejects(b.join(box, 'chigau-password'), /wrong/); assert.equal((await b.status()).exists, false);
  await b.join(box, PW); assert.equal((await b.list()).length, 2); await b.add({ url: 'https://three.example', pass: '3' }); await b.remove((await b.list())[0].id);
  a.lock(); assert.equal(await a.absorb(await b.share()), true); assert.equal(await a.absorb(await b.share()), false); await a.unlock(PW); assert.deepEqual((await a.list()).map(i => i.url), ['https://two.example', 'https://three.example']);
  await b.absorb(await a.share()); assert.equal((await b.list()).length, 2); // 消したものは戻らない
});
test('同期: 別々の金庫をひとつにする、壊れた包みを断る', async () => {
  const a = new Vault({ argon2id, store: mem() }), b = new Vault({ argon2id, store: mem() }); await a.setup(PW); await a.add([{ url: 'https://same.example', user: 'x', pass: '1' }]); await b.setup('betsu-no-kagi-99'); await b.add([{ url: 'https://same.example', user: 'x', pass: '1' }, { url: 'https://mine.example', user: 'y', pass: '9' }]);
  const box = await a.share(); assert.equal(await b.absorb(box), false); b.lock(); await assert.rejects(b.join(box, PW), /locked/); await b.unlock('betsu-no-kagi-99'); await b.join(box, PW);
  const l = await b.list(); assert.equal(l.length, 2); assert.equal(await b.reveal(l.find(i => i.user === 'y').id), '9'); b.lock(); await b.unlock(PW);
  await assert.rejects(a.join({ ...box, items: 'x' }, PW), /missing/); const [r] = await Promise.all([b.add({ url: 'https://p.example', pass: 'p' }), b.absorb(box), b.add({ url: 'https://q.example', pass: 'q' })]); assert.equal((await b.list()).length, 4);
});
test('同期: 復旧で変えたマスターパスワードも伝わる', async () => {
  const a = new Vault({ argon2id, store: mem() }), b = new Vault({ argon2id, store: mem() }), code = await a.setup(PW); await b.join(await a.share(), PW); await new Promise(r => setTimeout(r, 5)); a.lock(); await a.recover(code, 'atarashii-kagi-1'); await b.absorb(await a.share()); b.lock(); await assert.rejects(b.unlock(PW), /wrong/); await b.unlock('atarashii-kagi-1');
});
test('点検: 使い回しと弱いものを見つけ、パスワードは返さない', async () => {
  const v = new Vault({ argon2id, store: mem() }); await v.setup(PW); await assert.doesNotReject(v.audit());
  await v.add([['a', 'Tq7-wmzL2x.Rk9'], ['b', 'Tq7-wmzL2x.Rk9'], ['c', 'x9!Fk'], ['d', 'mypassword!77'], ['e', 'hdkeuvnwoxz'], ['library', 'Library-2031!z'], ['ok', 'u7.Wd-pQm3_Zs8vN']].map(([h, pass]) => ({ title: h, url: `https://${h}.example`, user: 'u', pass })));
  const r = await v.audit(), by = Object.fromEntries(r.list.map(x => [x.title, [x.same, x.weak]])); assert.equal(r.all, 7);
  assert.deepEqual(by, { a: [1, ''], b: [1, ''], c: [0, 'short'], d: [0, 'guess'], e: [0, 'plain'], library: [0, 'guess'] }); assert(!JSON.stringify(r).includes('Tq7'));
  v.lock(); await assert.rejects(v.audit(), /locked/);
});
