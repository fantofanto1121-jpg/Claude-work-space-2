// 署名付き更新の検証。Electron に依存しない部分だけを置く。
const { createHash, verify, createPublicKey } = require('node:crypto'), zlib = require('node:zlib'), fs = require('node:fs'), path = require('node:path');
const parts = v => { const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(v); if (!m) throw new Error('版の表記が正しくありません'); return m.slice(1).map(Number); };
exports.newer = (a, b) => { const x = parts(a), y = parts(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };
exports.readManifest = (box, publicKey) => {
  const key = createPublicKey({ key: Buffer.from(publicKey, 'base64'), format: 'der', type: 'spki' });
  if (typeof box?.manifest !== 'string' || !verify(null, Buffer.from(box.manifest), key, Buffer.from(String(box.sig), 'base64'))) throw new Error('署名が正しくありません');
  const m = JSON.parse(box.manifest); parts(m.version); if (!/^bundle-[\d.]+\.json\.gz$/.test(m.file) || !/^[0-9a-f]{64}$/.test(m.sha256)) throw new Error('更新の情報が正しくありません'); return m;
};
exports.checkBundle = (m, buf) => { if (createHash('sha256').update(buf).digest('hex') !== m.sha256) throw new Error('更新の中身が署名と合いません'); return JSON.parse(zlib.gunzipSync(buf, { maxOutputLength: 1e8 })); };
exports.extract = (files, dir) => {
  fs.rmSync(dir, { recursive: true, force: true });
  for (const [n, b] of Object.entries(files)) { if (!/^(app|ui)\/[\w./-]+$|^package\.json$/.test(n) || n.split('/').includes('..')) throw new Error('更新に想定外のファイルがあります'); const f = path.join(dir, n); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, Buffer.from(b, 'base64')); }
};
exports.fits = (m, pkg, electron) => JSON.stringify(m.deps) === JSON.stringify(pkg.dependencies) && Number(m.electron) <= Number(electron.split('.')[0]);
