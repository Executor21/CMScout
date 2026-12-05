'use strict';
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  getSettings: () => ipcRenderer.invoke('settings:get'),
  setSettings: (patch) => ipcRenderer.invoke('settings:set', patch),
  setState: (st) => ipcRenderer.invoke('state', st),
  openSave: (dir) => ipcRenderer.invoke('open-save', dir),
  saveDialog: (opts) => ipcRenderer.invoke('save-dialog', opts),
  writeFile: (opts) => ipcRenderer.invoke('write-file', opts),
  chooseDir: (initial) => ipcRenderer.invoke('choose-dir', initial),
  message: (opts) => ipcRenderer.invoke('message', opts),
  onMenu: (cb) => ipcRenderer.on('menu', (_e, action) => cb(action)),
  locale: () => navigator.language,
});
