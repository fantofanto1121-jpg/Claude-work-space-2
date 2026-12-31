// 金庫の本体。計画書5章の鍵の階層をそのまま実装する。
//   マスターパスワード --Argon2id--+
//                                  +--HKDF--> KEK --> 金庫鍵 --> 項目鍵 --> 中身
//   端末の秘密鍵(128bit) ----------+
// 画面からも Electron の本体からも使えるよう、保存先と Argon2id は外から渡す。
(function (root) {
  const C = globalThis.crypto, te = new TextEncoder(), td = new TextDecoder();
  const rand = n => C.getRandomValues(new Uint8Array(n));
  const b64 = u => { let s = ''; for (const b of u) s += String.fromCharCode(b); return btoa(s); };
  const un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const ARGON = { memorySize: 65536, iterations: 3, parallelism: 1, hashLength: 32 }; // 64MiB / 3 / 1
  const aes = raw => C.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
  async function seal(raw, data, aad) {
    const iv = rand(12), k = await aes(raw);
    return { iv: b64(iv), ct: b64(new Uint8Array(await C.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: te.encode(aad) }, k, data))) };
  }
  async function open(raw, box, aad) {
    return new Uint8Array(await C.subtle.decrypt({ name: 'AES-GCM', iv: un64(box.iv), additionalData: te.encode(aad) }, await aes(raw), un64(box.ct)));
  }
  async function hkdf(ikm, salt, info) {
    const k = await C.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
    return new Uint8Array(await C.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info: te.encode(info) }, k, 256));
  }
  // 復旧コード: 読み違えやすい文字(I L O U)を除いた32文字、160bit
  const ALPHA = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  const newCode = () => [...rand(32)].map(b => ALPHA[b & 31]).join('').match(/.{4}/g).join('-');
  const normCode = s => s.toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, '');
  const originOf = u => { try { const x = new URL(/^[a-z]+:\/\//i.test(u) ? u : 'https://' + u); return x.protocol === 'https:' ? x.origin : null; } catch { return null; } };

  class Vault {
    // store: { load(), save(obj), loadKey(), saveKey(Uint8Array) }
    constructor({ argon2id, store }) { this.argon2id = argon2id; this.store = store; this.key = null; }
    async status() { const d = await this.store.load(); return { exists: !!d, unlocked: !!this.key, count: d ? d.items.length : 0 }; }
    async kek(pw, salt) {
      const dev = await this.store.loadKey(); if (!dev) throw new Error('no-device-key');
      const a = await this.argon2id({ ...ARGON, password: pw.normalize('NFKC'), salt, outputType: 'binary' });
      const ikm = new Uint8Array(a.length + dev.length); ikm.set(a); ikm.set(dev, a.length);
      const k = await hkdf(ikm, salt, 'ground/kek/v1'); a.fill(0); ikm.fill(0); return k;
    }
    async wrap(d, pw) { const salt = rand(16); d.salt = b64(salt); d.main = await seal(await this.kek(pw, salt), this.key, 'vault-key/v1'); }
    async setup(pw) {
      if (await this.store.load()) throw new Error('exists');
      if (pw.length < 10) throw new Error('short');
      await this.store.saveKey(rand(16)); this.key = rand(32);
      const d = { v: 1, items: [] }, code = newCode(), rs = rand(16);
      await this.wrap(d, pw);
      d.rsalt = b64(rs); d.recovery = await seal(await hkdf(te.encode(normCode(code)), rs, 'ground/recovery/v1'), this.key, 'recovery/v1');
      await this.store.save(d); return code;
    }
    async unlock(pw) {
      const d = await this.store.load(); const k = await this.kek(pw, un64(d.salt));
      try { this.key = await open(k, d.main, 'vault-key/v1'); } catch { throw new Error('wrong'); }
    }
    async recover(code, pw) {
      if (pw.length < 10) throw new Error('short');
      const d = await this.store.load(); let key;
      try { key = await open(await hkdf(te.encode(normCode(code)), un64(d.rsalt), 'ground/recovery/v1'), d.recovery, 'recovery/v1'); } catch { throw new Error('wrong'); }
      this.key = key; if (!await this.store.loadKey()) await this.store.saveKey(rand(16));
      await this.wrap(d, pw); await this.store.save(d);
    }
    lock() { this.key?.fill(0); this.key = null; }
    need() { if (!this.key) throw new Error('locked'); return this.key; }
    async encItem({ title, url, user, pass }, id) {
      const ver = 1, ik = rand(32), a = `${id}/${ver}`;
      const it = { id, ver, key: await seal(this.need(), ik, a + '/key'), meta: await seal(ik, te.encode(JSON.stringify({ title, url, user })), a + '/meta'), pass: await seal(ik, te.encode(pass), a + '/pass') };
      ik.fill(0); return it;
    }
    async add(list) {
      this.need(); const d = await this.store.load();
      for (const x of [].concat(list)) d.items.push(await this.encItem({ title: String(x.title || x.url || ''), url: String(x.url || ''), user: String(x.user || ''), pass: String(x.pass || '') }, C.randomUUID()));
      await this.store.save(d); return d.items.length;
    }
    async remove(id) { this.need(); const d = await this.store.load(); d.items = d.items.filter(i => i.id !== id); await this.store.save(d); }
    // 一覧ではパスワードを復号しない
    async list() {
      const d = await this.store.load(), out = [];
      for (const it of d.items) { const a = `${it.id}/${it.ver}`, ik = await open(this.need(), it.key, a + '/key'); out.push({ id: it.id, ...JSON.parse(td.decode(await open(ik, it.meta, a + '/meta'))) }); ik.fill(0); }
      return out;
    }
    async reveal(id) {
      const d = await this.store.load(), it = d.items.find(i => i.id === id); if (!it) throw new Error('missing');
      const a = `${it.id}/${it.ver}`, ik = await open(this.need(), it.key, a + '/key'), p = td.decode(await open(ik, it.pass, a + '/pass')); ik.fill(0); return p;
    }
    // 正式なアドレスが完全に一致し、HTTPSのときだけ候補にする
    async candidates(pageUrl) { let o; try { const u = new URL(pageUrl); if (u.protocol !== 'https:') return []; o = u.origin; } catch { return []; } return (await this.list()).filter(i => originOf(i.url) === o); }
  }
  root.GroundVault = { Vault, originOf };
  if (typeof module !== 'undefined') module.exports = root.GroundVault;
})(typeof window !== 'undefined' ? window : globalThis);
