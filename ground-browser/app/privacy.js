// サイトに何を教えるかの判断。サイトごとの設定が全体の設定より優先する
const DEFAULT = { geolocation: 'ask', camera: 'ask', mic: 'ask', notifications: 'ask', clipboard: 'ask', midi: 'ask', referrer: 'allow', device: 'allow', cookie3: 'deny', keep: 'allow' };
const ASKS = ['geolocation', 'camera', 'mic', 'notifications', 'clipboard', 'midi'];
const hostOf = u => { try { return new URL(u).host; } catch { return ''; } };
const val = (o, k) => o && Object.hasOwn(o, k) && ['ask', 'allow', 'deny'].includes(o[k]) ? o[k] : null;
class Privacy {
  constructor() { this.all = {}; this.site = {}; this.place = null; this.once = new Map(); }
  set(c) {
    if (c.all && typeof c.all === 'object') this.all = c.all; if (c.site && typeof c.site === 'object') this.site = c.site;
    const p = c.place; this.place = p && Number.isFinite(p.lat) && Number.isFinite(p.lon) && Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180 ? { lat: p.lat, lon: p.lon } : null;
  }
  own(host, kind) { return Object.hasOwn(this.site, host) ? val(this.site[host], kind) : null; }
  decide(part, host, kind) {
    const own = this.own(host, kind), all = val(this.all, kind) || DEFAULT[kind] || 'deny', ask = ASKS.includes(kind);
    if (own === 'deny') return 'deny';
    if (ask && this.once.get([part, host, kind].join('|')) === true) return 'allow';
    // 「記録しない」では、ふだんの許可を引き継がない
    if (own) return ask && part === 'private' && own === 'allow' ? (all === 'deny' ? 'deny' : 'ask') : own;
    return ask && all === 'allow' ? 'ask' : all; // どのサイトにも無条件で許す設定は受け付けない
  }
  allowOnce(part, host, kinds) { for (const k of kinds) this.once.set([part, host, k].join('|'), true); }
  forget(host, kind) { for (const k of [...this.once.keys()]) { const [, h, x] = k.split('|'); if (h === host && (!kind || x === kind)) this.once.delete(k); } }
}
// Electron の権限名を、画面に出す種類へ直す
const kindsOf = (perm, types) => perm === 'media' ? [...(!types?.length || types.includes('video') ? ['camera'] : []), ...(!types?.length || types.includes('audio') ? ['mic'] : [])] : { geolocation: ['geolocation'], notifications: ['notifications'], 'clipboard-read': ['clipboard'], midi: ['midi'], midiSysex: ['midi'] }[perm] || null;
// 端末の見分けに使われる値を、よくある値にそろえる
const MASK = `(() => { const set = (o, k, v) => { try { Object.defineProperty(o, k, { get: () => v, configurable: true, enumerable: true }); } catch {} }, N = Navigator.prototype, langs = Object.freeze([navigator.language]);
  set(N, 'hardwareConcurrency', 8); if ('deviceMemory' in N) set(N, 'deviceMemory', 8); set(N, 'languages', langs); if ('connection' in N) set(N, 'connection', undefined); try { delete N.getBattery; } catch {}
  for (const G of [globalThis.WebGLRenderingContext, globalThis.WebGL2RenderingContext]) if (G) { const f = G.prototype.getParameter; G.prototype.getParameter = function getParameter(p) { return p === 37445 ? 'Google Inc.' : p === 37446 ? 'ANGLE' : f.call(this, p); }; } })();0`;
module.exports = { Privacy, kindsOf, hostOf, MASK, DEFAULT, ASKS };
