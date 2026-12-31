// 画面UIだけに読み込まれる。閲覧ページには渡らない。
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('groundHost', {
  platform: process.platform,
  call: (name, ...args) => ipcRenderer.invoke('ground', name, ...args),
  on: cb => { ipcRenderer.on('ground', (_e, type, data) => cb(type, data)); },
});
