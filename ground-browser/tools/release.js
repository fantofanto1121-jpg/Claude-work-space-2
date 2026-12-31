// 更新を作って署名する。使い方: npm run release -- 0.3.0 "変わったこと"
// 秘密鍵は初回に ~/.ground-release-key.pem へ作る。リポジトリには入れない。なくすと更新を配れなくなる。
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), zlib = require('node:zlib'), { generateKeyPairSync, createPrivateKey, createPublicKey, sign, createHash } = require('node:crypto');
const root = process.env.GROUND_ROOT || path.join(__dirname, '..'), at = (...p) => path.join(root, ...p), keyFile = process.env.GROUND_KEY || path.join(os.homedir(), '.ground-release-key.pem');
const { newer } = require('../app/update-core'), [version, notes = ''] = process.argv.slice(2), pkg = JSON.parse(fs.readFileSync(at('package.json'))), conf = JSON.parse(fs.readFileSync(at('app/update.json')));
if (!version || !newer(version, pkg.version)) { console.error(`今の版 ${pkg.version} より新しい番号を指定してください。例: npm run release -- 0.9.0 "直したこと"`); process.exit(1); }
if (!fs.existsSync(keyFile)) { if (conf.publicKey) { console.error(`秘密鍵が ${keyFile} にありません。`); process.exit(1); } fs.writeFileSync(keyFile, generateKeyPairSync('ed25519').privateKey.export({ type: 'pkcs8', format: 'pem' }), { mode: 0o600, flag: 'wx' }); console.log(`署名用の秘密鍵を作りました: ${keyFile}\n安全な場所に控えを取り、人に渡さないでください。`); }
const key = createPrivateKey(fs.readFileSync(keyFile)), pub = createPublicKey(key).export({ type: 'spki', format: 'der' }).toString('base64');
if (conf.publicKey && conf.publicKey !== pub) { console.error('秘密鍵が、配布済みの公開鍵と合いません。'); process.exit(1); }
conf.publicKey = pub; fs.writeFileSync(at('app/update.json'), JSON.stringify(conf, null, 2) + '\n'); pkg.version = version; fs.writeFileSync(at('package.json'), JSON.stringify(pkg, null, 2) + '\n');
const files = { 'package.json': fs.readFileSync(at('package.json')).toString('base64') };
for (const d of ['app', 'ui']) for (const f of fs.readdirSync(at(d), { recursive: true, withFileTypes: true })) if (f.isFile()) { const p = path.join(f.parentPath, f.name); files[path.relative(root, p).split(path.sep).join('/')] = fs.readFileSync(p).toString('base64'); }
const b = zlib.gzipSync(JSON.stringify(files), { level: 9 }), file = `bundle-${version}.json.gz`, manifest = JSON.stringify({ version, file, sha256: createHash('sha256').update(b).digest('hex'), electron: parseInt(pkg.devDependencies.electron.replace(/\D*/, '')), deps: pkg.dependencies, notes });
fs.mkdirSync(at('release'), { recursive: true }); for (const f of fs.readdirSync(at('release'))) if (/^bundle-.*\.gz$/.test(f)) fs.rmSync(at('release', f));
fs.writeFileSync(at('release', file), b); fs.writeFileSync(at('release/latest.json'), JSON.stringify({ manifest, sig: sign(null, Buffer.from(manifest), key).toString('base64') }, null, 2) + '\n');
console.log(`release/ に ${version} を作りました。コミットして既定のブランチに送ると配られます。`);
