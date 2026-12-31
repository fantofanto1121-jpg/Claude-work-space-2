// 自分で置く同期サーバー。暗号文だけを預かる。使い方: PORT=8787 DATA=./sync-data node tools/sync-server.js
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), { createHash, timingSafeEqual } = require('node:crypto');
const DATA = path.resolve(process.env.DATA || './sync-data'), MAX = 2e6, DEVICES = 20, sha = s => createHash('sha256').update(s).digest();
fs.mkdirSync(DATA, { recursive: true });
http.createServer((q, r) => {
  const end = (c, b = '') => { r.writeHead(c, { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'content-type': Buffer.isBuffer(b) ? 'application/octet-stream' : 'application/json' }); r.end(b); };
  const m = /^\/v1\/([0-9a-f]{32})(?:\/([0-9a-f]{16}))?$/.exec(q.url), tok = /^Bearer ([0-9a-f]{64})$/.exec(q.headers.authorization || '')?.[1];
  if (!m) return end(404); if (!tok) return end(401);
  const dir = path.join(DATA, m[1]), auth = path.join(dir, 'auth'), file = m[2] && path.join(dir, m[2] + '.bin'), known = fs.existsSync(auth);
  if (known && !timingSafeEqual(fs.readFileSync(auth), sha(tok))) return end(403);
  const names = () => known ? fs.readdirSync(dir).filter(n => n.endsWith('.bin')).map(n => n.slice(0, -4)) : [];
  if (q.method === 'GET') { if (!file) return end(200, JSON.stringify(names())); return fs.existsSync(file) ? end(200, fs.readFileSync(file)) : end(404); }
  if (q.method === 'DELETE' && file) { if (known) fs.rmSync(file, { force: true }); return end(204); }
  if (q.method !== 'PUT' || !file) return end(405);
  if (!fs.existsSync(file) && names().length >= DEVICES) return end(409);
  const parts = []; let n = 0; q.on('data', b => { n += b.length; if (n > MAX) { end(413); q.destroy(); } else parts.push(b); });
  q.on('end', () => { if (n > MAX) return; if (!known) { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(auth, sha(tok), { flag: fs.existsSync(auth) ? 'r+' : 'wx' }); } fs.writeFileSync(file + '.tmp', Buffer.concat(parts)); fs.renameSync(file + '.tmp', file); end(204); });
}).listen(+process.env.PORT || 8787, process.env.HOST || '127.0.0.1', function () { console.log('同期サーバー', this.address()); });
