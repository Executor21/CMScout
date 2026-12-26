'use strict';
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  info: () => ipcRenderer.invoke('app:info'),
  getSettings: () => ipcRenderer.invoke('settings:get'),
  setSettings: (patch) => ipcRenderer.invoke('settings:set', patch),
  setTheme: (t) => ipcRenderer.invoke('theme', t),
  setLang: (l) => ipcRenderer.invoke('lang', l),
  setState: (st) => ipcRenderer.invoke('state', st),
  openSave: (dir) => ipcRenderer.invoke('open-save', dir),
  openDatabase: (dir) => ipcRenderer.invoke('open-database', dir),
  saveDialog: (opts) => ipcRenderer.invoke('save-dialog', opts),
  writeFile: (opts) => ipcRenderer.invoke('write-file', opts),
  chooseDir: (initial) => ipcRenderer.invoke('choose-dir', initial),
  onMenu: (cb) => ipcRenderer.on('menu', (_e, action) => cb(action)),
  locale: () => navigator.language,
});
