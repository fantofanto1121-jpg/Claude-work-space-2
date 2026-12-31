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
    // 書き込みを1つずつ順に行い、同期と追加が重なっても片方が消えないようにする
    serial(f) { const r = (this.q || Promise.resolve()).then(f); this.q = r.catch(() => {}); return r; }
    async status() { const d = await this.store.load(); return { exists: !!d, unlocked: !!this.key, count: d ? d.items.length : 0 }; }
    async kek(pw, salt, dev) {
      dev ||= await this.store.loadKey(); if (!dev) throw new Error('no-device-key');
      const a = await this.argon2id({ ...ARGON, password: pw.normalize('NFKC'), salt, outputType: 'binary' });
      const ikm = new Uint8Array(a.length + dev.length); ikm.set(a); ikm.set(dev, a.length);
      const k = await hkdf(ikm, salt, 'ground/kek/v1'); a.fill(0); ikm.fill(0); return k;
    }
    async wrap(d, pw) { const salt = rand(16); d.ht = Date.now(); d.salt = b64(salt); d.main = await seal(await this.kek(pw, salt), this.key, 'vault-key/v1'); }
    async setup(pw) {
      if (await this.store.load()) throw new Error('exists');
      if (pw.length < 10) throw new Error('short');
      await this.store.saveKey(rand(16)); this.key = rand(32);
      const d = { v: 1, vid: C.randomUUID(), items: [], dead: {} }, code = newCode(), rs = rand(16);
      await this.wrap(d, pw);
      d.rsalt = b64(rs); d.recovery = await seal(await hkdf(te.encode(normCode(code)), rs, 'ground/recovery/v1'), this.key, 'recovery/v1');
      await this.store.save(d); return code;
    }
    async unlock(pw) {
      const d = await this.store.load(); const k = await this.kek(pw, un64(d.salt));
      try { this.key = await open(k, d.main, 'vault-key/v1'); } catch { throw new Error('wrong'); }
    }
    recover(code, pw) { return this.serial(() => this._recover(code, pw)); }
    async _recover(code, pw) {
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
    add(list) { return this.serial(() => this._add(list)); }
    async _add(list) {
      this.need(); const d = await this.store.load();
      for (const x of [].concat(list)) d.items.push(await this.encItem({ title: String(x.title || x.url || ''), url: String(x.url || ''), user: String(x.user || ''), pass: String(x.pass || '') }, C.randomUUID()));
      await this.store.save(d); return d.items.length;
    }
    remove(id) { return this.serial(async () => { this.need(); const d = await this.store.load(); d.items = d.items.filter(i => i.id !== id); (d.dead ||= {})[id] = Date.now(); await this.store.save(d); }); }

    /* 端末間の同期。金庫鍵で暗号化したままの項目を渡すので、施錠中でも動く。
       開くには「同期コード（この包み全体の暗号）」と「マスターパスワード」の両方が要る。 */
    share() { return this.serial(async () => {
      const d = await this.store.load(), dev = await this.store.loadKey(); if (!d || !dev) return null;
      if (!d.vid) { d.vid = C.randomUUID(); d.ht ||= 1; d.dead ||= {}; await this.store.save(d); }
      return { v: 1, vid: d.vid, ht: d.ht || 1, salt: d.salt, main: d.main, rsalt: d.rsalt, recovery: d.recovery, items: d.items, dead: d.dead || {}, dev: b64(dev) };
    }); }
    static valid(r) { const box = x => x && typeof x.iv === 'string' && typeof x.ct === 'string'; return !!r && r.v === 1 && typeof r.vid === 'string' && Number.isFinite(r.ht) && typeof r.salt === 'string' && typeof r.rsalt === 'string' && box(r.main) && box(r.recovery) && typeof r.dev === 'string' && Array.isArray(r.items) && r.items.every(i => typeof i?.id === 'string' && Number.isInteger(i.ver) && box(i.key) && box(i.meta) && box(i.pass)) && !!r.dead && typeof r.dead === 'object'; }
    // 同じ金庫どうしをまとめる。項目は作ったら変わらないので、追加と削除だけを合わせればよい
    absorb(r) { return this.serial(async () => {
      const d = await this.store.load(); if (!d || !Vault.valid(r) || d.vid !== r.vid) return false; const was = JSON.stringify(d);
      d.dead = { ...r.dead, ...d.dead }; const have = new Set(d.items.map(i => i.id));
      for (const i of r.items) if (!have.has(i.id)) { have.add(i.id); d.items.push(i); }
      d.items = d.items.filter(i => !Object.hasOwn(d.dead, i.id));
      if (r.ht > (d.ht || 1) && r.ht <= Date.now() + 864e5) { Object.assign(d, { ht: r.ht, salt: r.salt, main: r.main, rsalt: r.rsalt, recovery: r.recovery }); await this.store.saveKey(un64(r.dev)); }
      if (JSON.stringify(d) === was) return false; await this.store.save(d); return true;
    }); }
    // 別の端末の金庫をこの端末でも使う。手元に別の金庫があれば、中身を移してひとつにする
    join(r, pw) { return this.serial(async () => {
      if (!Vault.valid(r)) throw new Error('missing'); const mine = await this.store.load(), dev = un64(r.dev); let moved = [];
      if (mine?.items.length) for (const i of await this.list()) moved.push({ ...i, pass: await this.reveal(i.id) });
      let key; const k = await this.kek(pw, un64(r.salt), dev); try { key = await open(k, r.main, 'vault-key/v1'); } catch { throw new Error('wrong'); }
      const d = { v: 1, vid: r.vid, ht: r.ht, salt: r.salt, main: r.main, rsalt: r.rsalt, recovery: r.recovery, items: r.items.filter(i => !Object.hasOwn(r.dead, i.id)), dead: { ...r.dead } }, old = this.key;
      try {
        this.key = key; const has = new Set((await this.list(d)).map(i => i.url + '\n' + i.user));
        const same = new Set(); for (const i of await this.list(d)) same.add(i.url + '\n' + i.user + '\n' + await this.reveal(i.id, d));
        for (const m of moved) if (!has.has(m.url + '\n' + m.user) || !same.has(m.url + '\n' + m.user + '\n' + m.pass)) d.items.push(await this.encItem(m, C.randomUUID()));
        await this.store.backup?.(); await this.store.save(d); await this.store.saveKey(dev); await this.store.done?.();
      } catch (e) { this.key = old; throw e; }
      return moved.length;
    }); }
    // 一覧ではパスワードを復号しない
    async list(d) {
      this.need(); d ||= await this.store.load(); const out = [];
      for (const it of d.items) try { const a = `${it.id}/${it.ver}`, ik = await open(this.need(), it.key, a + '/key'); out.push({ id: it.id, ...JSON.parse(td.decode(await open(ik, it.meta, a + '/meta'))) }); ik.fill(0); } catch (e) { if (!this.key) throw new Error('locked'); } // 壊れた1件のために全体を開けなくしない
      return out;
    }
    async reveal(id, d) {
      d ||= await this.store.load(); const it = d.items.find(i => i.id === id); if (!it) throw new Error('missing');
      const a = `${it.id}/${it.ver}`, ik = await open(this.need(), it.key, a + '/key'), p = td.decode(await open(ik, it.pass, a + '/pass')); ik.fill(0); return p;
    }
    // 正式なアドレスが完全に一致し、HTTPSのときだけ候補にする
    // 使い回しと弱いものを端末の中だけで調べる。パスワード自体は返さない
    async audit() {
      const l = await this.list(), by = new Map(), out = []; for (const i of l) { const p = await this.reveal(i.id); (by.get(p) || by.set(p, []).get(p)).push(i); }
      for (const [p, g] of by) for (const i of g) {
        const low = p.toLowerCase(), kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter(r => r.test(p)).length, site = String(i.url).replace(/^https?:\/\/(www\.)?/, '').split('.')[0], user = String(i.user || '').split('@')[0].toLowerCase();
        const weak = p.length < 10 ? 'short' : /^(.)\1+$|0123|1234|abcd|qwer|asdf|zxcv|passw|admin|letmein|iloveyou/.test(low) || (user.length >= 4 && low.includes(user)) || (site.length >= 4 && low.includes(site.toLowerCase())) ? 'guess' : kinds < 2 && p.length < 16 ? 'plain' : '';
        if (g.length > 1 || weak) out.push({ id: i.id, title: i.title, url: i.url, user: i.user, same: g.length - 1, weak });
      }
      return { all: l.length, list: out.sort((a, b) => (b.same > 0) + !!b.weak - (a.same > 0) - !!a.weak || b.same - a.same) };
    }
    async candidates(pageUrl) { let o; try { const u = new URL(pageUrl); if (u.protocol !== 'https:') return []; o = u.origin; } catch { return []; } return (await this.list()).filter(i => originOf(i.url) === o); }
  }
  root.GroundVault = { Vault, originOf };
  if (typeof module !== 'undefined') module.exports = root.GroundVault;
})(typeof window !== 'undefined' ? window : globalThis);
