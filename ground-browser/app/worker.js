// 重い一覧の読み込みを別スレッドで行い、画面を止めない
const { parentPort, workerData: { kind, texts, resources } } = require('node:worker_threads'), { createHash } = require('node:crypto');
if (kind === 'ads') {
  const { FiltersEngine } = require('@ghostery/adblocker');
  const e = FiltersEngine.parse(texts.join('\n'), { enableHtmlFiltering: false });
  if (resources) e.updateResources(resources, createHash('sha256').update(resources).digest('hex'));
  const f = e.getFilters();
  parentPort.postMessage({ data: e.serialize(), count: f.networkFilters.length + f.cosmeticFilters.length });
} else {
  const { hashes } = require('./danger'); const a = hashes(texts.join('\n'));
  parentPort.postMessage({ data: new Uint8Array(a.buffer), count: a.length });
}
