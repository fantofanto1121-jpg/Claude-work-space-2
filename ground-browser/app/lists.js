// 遮断と危険サイトの一覧。1日1回だけ取りに行き、失敗したら前回の一覧を使い続ける。
const fs = require('node:fs'), path = require('node:path'), { Worker } = require('node:worker_threads'), { createHash } = require('node:crypto');
const { FiltersEngine, ENGINE_VERSION } = require('@ghostery/adblocker'), { get } = require('./net'), danger = require('./danger');
const G = 'https://raw.githubusercontent.com/ghostery/adblocker/master/packages/adblocker/assets', DAY = 864e5;
const year = new Date().getFullYear();
const ADS = [`${G}/easylist/easylist.txt`, `${G}/easylist/easyprivacy.txt`, `${G}/peter-lowe/serverlist.txt`,
  ...['badware', 'filters', ...Array.from({ length: year - 2019 }, (_, i) => 'filters-' + (2020 + i)), 'privacy', 'quick-fixes', 'resource-abuse', 'unbreak'].map(n => `${G}/ublock-origin/${n}.txt`),
  'https://raw.githubusercontent.com/AdguardTeam/FiltersRegistry/master/filters/filter_7_Japanese/filter.txt'];
const RES = `${G}/ublock-origin/resources.json`;
const PHISH = [['https://phish.co.za/latest/phishing-domains-ACTIVE.txt', 'https://raw.githubusercontent.com/Phishing-Database/checksums/refs/heads/master/phishing-domains-ACTIVE.txt.sha256'], ['https://raw.githubusercontent.com/Ultimate-Hosts-Blacklist/Phishing.Database/master/domains.list']];

let dir, onState; const st = { ads: { count: 0, at: 0, state: 'none' }, danger: { count: 0, at: 0, state: 'none' } };
exports.engine = null; exports.bad = null; exports.state = st;
const file = n => path.join(dir, n);
const run = data => new Promise((ok, ng) => { const w = new Worker(path.join(__dirname, 'worker.js'), { workerData: data }); w.once('message', ok); w.once('error', ng); w.once('exit', c => c && ng(new Error('worker ' + c))); });
const store = (n, d) => { fs.writeFileSync(file(n) + '.tmp', d); fs.renameSync(file(n) + '.tmp', file(n)); };
const saveMeta = () => store('meta.json', JSON.stringify({ v: ENGINE_VERSION, ads: st.ads, danger: st.danger }));
const useBad = b => { exports.bad = new BigUint64Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength - b.byteLength % 8)); };

exports.init = (d, cb) => {
  dir = d; onState = cb; fs.mkdirSync(dir, { recursive: true });
  let m = {}; try { m = JSON.parse(fs.readFileSync(file('meta.json'))); } catch {}
  try { if (m.v === ENGINE_VERSION) { exports.engine = FiltersEngine.deserialize(new Uint8Array(fs.readFileSync(file('ads.bin')))); st.ads = { ...m.ads, state: 'ok' }; } } catch {}
  try { useBad(fs.readFileSync(file('danger.bin'))); st.danger = { ...m.danger, state: 'ok' }; } catch {}
};
async function ads() {
  const label = '広告・追跡の一覧の更新', got = await Promise.allSettled(ADS.map(async u => (await get(u, label)).text())), texts = got.filter(x => x.status === 'fulfilled').map(x => x.value);
  if (got[0].status !== 'fulfilled' || texts.length < ADS.length * .6) throw new Error('一覧を取得できませんでした');
  const r = await run({ kind: 'ads', texts, resources: await (await get(RES, label)).text() });
  if (r.count < 20000) throw new Error('一覧が不完全です');
  store('ads.bin', r.data); exports.engine = FiltersEngine.deserialize(r.data); return r.count;
}
async function phish() {
  let err;
  for (const [u, sum] of PHISH) try {
    const b = Buffer.from(await (await get(u, '危険サイトの一覧の更新', { timeout: 120000 })).arrayBuffer());
    if (sum) { const want = (await (await get(sum, '危険サイトの一覧の更新')).text()).match(/[0-9a-f]{64}/i)?.[0]; if (want?.toLowerCase() !== createHash('sha256').update(b).digest('hex')) throw new Error('検査値が合いません'); }
    const r = await run({ kind: 'danger', texts: [b.toString('utf8')] }); if (r.count < 1000) throw new Error('一覧が不完全です');
    store('danger.bin', r.data); useBad(r.data); return r.count;
  } catch (e) { err = e; }
  throw err;
}
let busy;
exports.refresh = (force = false) => busy ||= (async () => {
  for (const [k, f] of [['ads', ads], ['danger', phish]]) {
    if (!force && Date.now() - st[k].at < DAY) continue;
    const old = st[k]; st[k] = { ...old, state: 'load' }; onState(st);
    try { st[k] = { count: await f(), at: Date.now(), state: 'ok' }; } catch (e) { st[k] = { ...old, state: 'fail', err: e.message }; }
    saveMeta(); onState(st);
  }
  return st;
})().finally(() => { busy = null; });
exports.check = url => danger.check(url, exports.bad);
