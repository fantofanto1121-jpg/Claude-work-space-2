// 閲覧ページ側で働く小さな部品。広告の枠を隠し、広告を出す仕掛けを無効にする。
// ページからはこの部品も ipc も見えない（contextIsolation とサンドボックスの中）。
const { ipcRenderer, webFrame } = require('electron');
if (/^https?:$/.test(location.protocol)) {
  const r = ipcRenderer.sendSync('ground-page', 'start');
  if (r) {
    if (r.mask) webFrame.executeJavaScript(r.mask).catch(() => {});
    // 1本ずつ閉じた範囲で動かす。同じ名前の部品を持つ別の版が混ざるため、そのまま流すと上書きし合ってページごと止まる（YouTubeで発生）
    for (const s of r.scripts) webFrame.executeJavaScript(`(() => {${s}\n})();0`).catch(() => {});
    const seen = new Set(); let t;
    const scan = () => {
      t = 0; const out = { classes: [], ids: [], hrefs: [] };
      const add = (k, v) => { const id = k + v; if (v && v.length < 300 && !seen.has(id) && seen.size < 40000) { seen.add(id); out[k].push(v); } };
      for (const e of document.querySelectorAll('[class],[id],a[href]')) { if (e.id) add('ids', e.id); for (const c of e.classList) add('classes', c); if (e.localName === 'a') add('hrefs', e.getAttribute('href')); }
      if (out.classes.length || out.ids.length || out.hrefs.length) ipcRenderer.send('ground-page-dom', out);
    };
    const soon = () => { t ||= setTimeout(scan, 250); };
    addEventListener('DOMContentLoaded', () => { scan(); new MutationObserver(soon).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'id'] }); });
  }
}
