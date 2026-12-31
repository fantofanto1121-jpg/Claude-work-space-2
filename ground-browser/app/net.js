// グラウンド自身の通信はすべてここを通す。何のための接続かを「保護の記録」に出す。
const { net } = require('electron');
const why = new Map();
exports.why = why;
exports.get = async (url, label, opt = {}) => {
  why.set(new URL(url).hostname, label);
  const r = await net.fetch(url, { credentials: 'omit', cache: 'no-cache', ...opt, signal: AbortSignal.timeout(opt.timeout || 60000) });
  if (!r.ok) throw Object.assign(new Error('http ' + r.status), { status: r.status });
  return r;
};
