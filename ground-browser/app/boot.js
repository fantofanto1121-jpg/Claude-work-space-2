// 起動口。検証済みの更新があればそれを、なければ手元の版を動かす。
const { app } = require('electron'), fs = require('node:fs'), path = require('node:path'), U = require('./update-core');
app.setName('Ground'); if (process.env.GROUND_DATA) app.setPath('userData', process.env.GROUND_DATA);
if (!app.requestSingleInstanceLock()) { console.log('Groundはすでに開いています。開いている窓を前に出しました。'); app.exit(0); }
const root = path.join(__dirname, '..'), pkg = require('../package.json'), conf = require('./update.json'), dir = path.join(app.getPath('userData'), 'updates'), file = n => path.join(dir, n);
const read = n => { try { return JSON.parse(fs.readFileSync(file(n))); } catch { return null; } };
const boot = { dir, conf, builtin: pkg, version: pkg.version, state: read('state.json') || {}, ok() {}, saveState() { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(file('state.json'), JSON.stringify(boot.state)); } };
let main = path.join(__dirname, 'main.js');
try {
  const box = read('latest.json');
  if (box && conf.publicKey) {
    const m = U.readManifest(box, conf.publicKey), s = boot.state;
    if (U.newer(m.version, pkg.version) && U.fits(m, pkg, process.versions.electron) && s.bad !== m.version) {
      if (s.trying === m.version && s.tries >= 2) { s.bad = m.version; delete s.trying; boot.saveState(); boot.fellBack = m.version; } // 2回続けて起動に失敗したら元の版へ戻す
      else {
        U.extract(U.checkBundle(m, fs.readFileSync(file(m.file))), file('run')); s.tries = s.trying === m.version ? s.tries + 1 : 1; s.trying = m.version; boot.saveState();
        process.env.NODE_PATH = path.join(root, 'node_modules'); require('node:module').Module._initPaths();
        boot.version = m.version; boot.ok = () => { if (s.trying) { delete s.trying; s.tries = 0; boot.saveState(); } }; main = path.join(file('run'), 'app/main.js');
      }
    }
  }
} catch (e) { console.error('更新を使わず起動します:', e.message); }
global.groundBoot = boot; require(main);
