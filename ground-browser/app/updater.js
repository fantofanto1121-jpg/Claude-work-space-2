// 新しい版の確認と受け取り。入れ替えは次の起動時。
const fs = require('node:fs'), path = require('node:path'), U = require('./update-core'), { get } = require('./net');
const boot = global.groundBoot, st = { version: boot.version, state: boot.conf.publicKey ? 'idle' : 'nokey', fellBack: boot.fellBack };
exports.state = st;
exports.check = async mode => {
  if (!boot.conf.publicKey) return st; const L = 'Ground本体の更新の確認';
  try {
    const feed = process.env.GROUND_FEED || boot.conf.feed, box = await (await get(`${feed}/latest.json`, L)).json(), m = U.readManifest(box, boot.conf.publicKey), top = boot.state.top || boot.version;
    st.checked = Date.now();
    if (U.newer(top, m.version)) throw new Error('前より古い版が配られています。更新を断りました');
    if (!U.newer(m.version, boot.version)) { st.state = 'latest'; return st; }
    Object.assign(st, { next: m.version, notes: String(m.notes || '').slice(0, 1000) });
    if (st.state === 'ready' && st.next === m.version) return st;
    if (boot.state.bad === m.version) { st.state = 'bad'; return st; }
    if (!U.fits(m, boot.builtin, process.versions.electron)) { st.state = 'manual'; return st; }
    if (mode !== 'install') { st.state = 'found'; return st; }
    const b = Buffer.from(await (await get(`${feed}/${m.file}`, L)).arrayBuffer()); U.checkBundle(m, b); fs.mkdirSync(boot.dir, { recursive: true });
    fs.writeFileSync(path.join(boot.dir, m.file), b); fs.writeFileSync(path.join(boot.dir, 'latest.json.tmp'), JSON.stringify(box)); fs.renameSync(path.join(boot.dir, 'latest.json.tmp'), path.join(boot.dir, 'latest.json'));
    boot.state.top = m.version; boot.saveState();
    st.state = 'ready'; return st;
  } catch (e) { st.state = 'fail'; st.err = e.status === 404 ? '配布元にまだ版が置かれていません' : e.message; return st; }
};
