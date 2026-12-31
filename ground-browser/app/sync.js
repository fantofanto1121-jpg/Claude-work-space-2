// 端末間の同期。端末の中で暗号化してから外に出すので、置き場所からは中身が読めない。
//   同期コード(160bit) --HKDF--> 組の名前 / 暗号鍵 / 合言葉
// 端末ごとに自分のファイルだけを書き、ほかの端末のファイルは読むだけ。書き込みがぶつからない。
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib'), { hkdfSync, randomBytes, createCipheriv, createDecipheriv } = require('node:crypto');
const A = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
exports.newCode = () => [...randomBytes(32)].map(b => A[b & 31]).join('').match(/.{4}/g).join('-');
const norm = s => String(s).toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, '');
exports.keys = code => { const c = norm(code); if (c.length !== 32 || [...c].some(x => !A.includes(x))) throw new Error('同期コードは32文字です。もう一度確かめてください'); const d = (n, l) => Buffer.from(hkdfSync('sha256', c, 'ground/sync/v1', n, l)); return { group: d('group', 16).toString('hex'), key: d('key', 32), token: d('token', 32).toString('hex') }; };
exports.seal = (k, dev, obj) => { const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', k.key, iv); c.setAAD(Buffer.from(`${k.group}/${dev}`)); return Buffer.concat([Buffer.from('GS1'), iv, c.update(zlib.gzipSync(JSON.stringify(obj))), c.final(), c.getAuthTag()]); };
exports.open = (k, dev, b) => { if (b.subarray(0, 3).toString() !== 'GS1') throw new Error('format'); const c = createDecipheriv('aes-256-gcm', k.key, b.subarray(3, 15)); c.setAAD(Buffer.from(`${k.group}/${dev}`)); c.setAuthTag(b.subarray(-16)); return JSON.parse(zlib.gunzipSync(Buffer.concat([c.update(b.subarray(15, -16)), c.final()]), { maxOutputLength: 5e7 })); };

const folder = (dir, k) => { const re = new RegExp(`^ground-${k.group.slice(0, 12)}-([0-9a-f]{16})\\.bin$`), f = d => path.join(dir, `ground-${k.group.slice(0, 12)}-${d}.bin`); return {
  put: async (d, b) => { fs.writeFileSync(f(d) + '.tmp', b); fs.renameSync(f(d) + '.tmp', f(d)); },
  all: async () => fs.readdirSync(dir).map(n => re.exec(n)?.[1]).filter(Boolean).map(d => [d, fs.readFileSync(f(d))]),
  del: async d => fs.rmSync(f(d), { force: true }) }; };
const server = (base, k, get) => { const u = p => new URL(`v1/${k.group}${p}`, base.endsWith('/') ? base : base + '/').href, headers = { authorization: 'Bearer ' + k.token }, L = '端末間の同期（暗号文のみ）'; return {
  put: async (d, b) => { await get(u('/' + d), L, { method: 'PUT', headers, body: b }); },
  all: async () => Promise.all((await (await get(u(''), L, { headers })).json()).filter(d => /^[0-9a-f]{16}$/.test(d)).map(async d => [d, Buffer.from(await (await get(u('/' + d), L, { headers })).arrayBuffer())])),
  del: async d => { await get(u('/' + d), L, { method: 'DELETE', headers }); } }; };
exports.create = ({ load, save, get, isLocal }) => {
  const at = c => { const k = exports.keys(c.code); return [k, c.mode === 'folder' ? folder(c.target, k) : server(c.target, k, get)]; };
  return {
    status: () => { const c = load(); return c ? { on: true, mode: c.mode, target: c.target, name: c.name } : { on: false }; },
    code: () => load()?.code,
    async start({ mode, target, name, code }) {
      if (mode === 'folder') { if (!target || !fs.statSync(target, { throwIfNoEntry: false })?.isDirectory()) throw new Error('フォルダーを選んでください'); }
      else { let u; try { u = new URL(target); } catch { throw new Error('サーバーのアドレスを確かめてください'); } if (u.protocol !== 'https:' && !(u.protocol === 'http:' && isLocal(u.hostname))) throw new Error('https で始まるアドレスにしてください'); mode = 'server'; }
      const c = { mode, target, name: String(name || '').slice(0, 30) || '名前のない端末', code: code || exports.newCode(), dev: randomBytes(8).toString('hex') };
      const [, t] = at(c), others = await t.all(); if (code && !others.length) throw new Error('このコードの端末が見つかりません。置き場所とコードを確かめてください');
      save(c); return c.code;
    },
    async run(body) {
      const c = load(); if (!c) return null; const [k, t] = at(c), out = []; let broken = 0;
      for (const [d, b] of await t.all()) if (d !== c.dev) try { out.push({ dev: d, ...exports.open(k, d, b) }); } catch { broken++; }
      if (body) await t.put(c.dev, exports.seal(k, c.dev, { ...body, name: c.name, at: Date.now() }));
      return { others: out, broken };
    },
    async stop() { const c = load(); if (!c) return; const [, t] = at(c); try { await t.del(c.dev); } catch {} save(null); },
  };
};
