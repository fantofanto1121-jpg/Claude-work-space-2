// 拡張機能。選んだフォルダーの写しを取り、権限を見せて許可を得てから読み込む。
const fs = require('node:fs'), path = require('node:path'), { randomUUID } = require('node:crypto'), { BrowserWindow, dialog, session } = require('electron');
let root, list = []; const pend = new Map(), sessions = new Map(), windows = new Set();
const PERM = { tabs: '開いているタブの名前とアドレスを読む', history: '閲覧履歴を読み書きする', bookmarks: 'ブックマークを読み書きする', cookies: 'Cookie（ログイン状態）を読み書きする', webRequest: '通信の内容を見る', webRequestBlocking: '通信を止める、書き換える', declarativeNetRequest: '通信を規則に沿って止める', downloads: 'ダウンロードを操作する', clipboardRead: 'クリップボードを読む', geolocation: '現在地を知る', nativeMessaging: 'パソコン内の別のソフトとやり取りする', management: 'ほかの拡張機能を操作する', proxy: '通信の経路を変える', debugger: 'ページの中身をすべて操作する', scripting: '許可したサイトでスクリプトを動かす', privacy: 'プライバシーの設定を変える' };
const QUIET = ['storage', 'activeTab', 'contextMenus', 'alarms', 'unlimitedStorage', 'notifications', 'idle', 'offscreen', 'sidePanel', 'declarativeContent', 'favicon', 'fontSettings', 'tts', 'commands', 'webNavigation'];
const LIMITED = ['history', 'bookmarks', 'cookies', 'downloads', 'declarativeNetRequest', 'nativeMessaging', 'proxy', 'debugger', 'privacy', 'notifications', 'contextMenus', 'sidePanel', 'offscreen'];
const save = () => { fs.writeFileSync(path.join(root, 'list.json.tmp'), JSON.stringify(list), { mode: 0o600 }); fs.renameSync(path.join(root, 'list.json.tmp'), path.join(root, 'list.json')); };
const dirOf = x => path.join(root, x.uid);
function read(dir) {
  let m; try { m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8').replace(/^\ufeff/, '')); } catch { throw new Error('manifest.json のあるフォルダーを選んでください'); }
  if (![2, 3].includes(m.manifest_version) || !m.name || !m.version) throw new Error('対応していない形式の拡張機能です');
  let msg = {}; try { if (/^[\w-]+$/.test(m.default_locale)) for (const l of [m.default_locale, 'ja']) try { Object.assign(msg, JSON.parse(fs.readFileSync(path.join(dir, '_locales', l, 'messages.json'), 'utf8').replace(/^\ufeff/, ''))); } catch {} } catch {}
  const tr = s => String(s || '').replace(/__MSG_(\w+)__/g, (_, k) => Object.entries(msg).find(([n]) => n.toLowerCase() === k.toLowerCase())?.[1].message || k);
  const all = [...(m.permissions || []), ...(m.optional_permissions || [])].filter(x => typeof x === 'string'), isHost = x => x === '<all_urls>' || x.includes('://');
  const hosts = [...new Set([...all.filter(isHost), ...(m.host_permissions || []), ...(m.content_scripts || []).flatMap(c => c.matches || [])])], perms = all.filter(x => !isHost(x));
  const wide = hosts.some(h => h === '<all_urls>' || /^[^:]+:\/\/\*\//.test(h));
  return { name: tr(m.name).slice(0, 80), version: String(m.version), about: tr(m.description).slice(0, 200), mv: m.manifest_version, keys: [...perms, ...hosts].sort(),
    says: [...(wide ? ['すべてのサイトの内容を読み、書き換える'] : hosts.length ? [`次のサイトの内容を読み、書き換える: ${hosts.slice(0, 6).join('、')}${hosts.length > 6 ? ' など' : ''}`] : []), ...perms.filter(p => !QUIET.includes(p)).map(p => PERM[p] || `「${p}」を使う`)],
    limited: perms.filter(p => LIMITED.includes(p)), popup: (m.action || m.browser_action || m.page_action)?.default_popup || '', options: m.options_ui?.page || m.options_page || '' };
}
async function apply(x, s) { try { const e = await s.extensions.loadExtension(dirOf(x)); x.id = e.id; delete x.err; } catch (e) { x.err = e.message.slice(0, 200); } }
exports.init = d => { root = d; fs.mkdirSync(root, { recursive: true }); try { list = JSON.parse(fs.readFileSync(path.join(root, 'list.json'))); } catch {} };
exports.attach = async (part, s) => { if (part === 'private') return; sessions.set(part, s); for (const x of list) if (x.on) await apply(x, s); }; // 「記録しない」では動かさない
exports.api = {
  'ext.list': () => list,
  async 'ext.pick'(win, dir) {
    dir ||= (await dialog.showOpenDialog(win, { title: '拡張機能のフォルダーを選ぶ', properties: ['openDirectory'] })).filePaths[0]; if (!dir) return null;
    const m = read(dir), old = list.find(x => x.name === m.name), token = randomUUID(); pend.set(token, dir);
    return { token, ...m, update: !!old, added: old ? m.keys.filter(k => !old.keys.includes(k)) : [] };
  },
  async 'ext.add'(_w, token) {
    const src = pend.get(token); if (!src) throw new Error('missing'); pend.delete(token);
    const x = { uid: randomUUID(), on: true }; fs.cpSync(src, dirOf(x), { recursive: true, filter: f => !/[\\/](\.git|node_modules)([\\/]|$)/.test(f.slice(src.length)) && !fs.lstatSync(f).isSymbolicLink() });
    Object.assign(x, read(dirOf(x))); const old = list.find(y => y.name === x.name); if (old) await exports.api['ext.remove'](_w, old.uid);
    list.push(x); for (const s of sessions.values()) await apply(x, s); save(); return x;
  },
  async 'ext.toggle'(_w, uid) { const x = list.find(y => y.uid === uid); if (!x) return; x.on = !x.on; for (const s of sessions.values()) x.on ? await apply(x, s) : x.id && s.extensions.removeExtension(x.id); save(); },
  async 'ext.remove'(_w, uid) { const x = list.find(y => y.uid === uid); if (!x) return; for (const s of sessions.values()) if (x.id && s.extensions.getExtension(x.id)) s.extensions.removeExtension(x.id); list = list.filter(y => y !== x); save(); fs.rmSync(dirOf(x), { recursive: true, force: true }); },
  async 'ext.open'(win, uid, part, page) {
    const x = list.find(y => y.uid === uid), s = sessions.get(part); if (!x?.on || !x.id || !s || !['popup', 'options'].includes(page) || !x[page]) return false;
    const url = new URL(x[page], `chrome-extension://${x.id}/`); if (url.host !== x.id) return false;
    const [bx, by] = win.getPosition(), [bw] = win.getSize(), pop = page === 'popup';
    const w = new BrowserWindow({ parent: win, title: x.name, width: pop ? 400 : 860, height: pop ? 580 : 680, ...(pop ? { x: bx + bw - 430, y: by + 110 } : {}), autoHideMenuBar: true, webPreferences: { session: s, sandbox: true, contextIsolation: true, spellcheck: false } });
    windows.add(w); w.on('closed', () => windows.delete(w)); w.removeMenu(); await w.loadURL(url.href); return true;
  },
};
