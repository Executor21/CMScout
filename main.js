'use strict';
const { app, BrowserWindow, Menu, dialog, ipcMain, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const { readDatabaseFolder } = require('./dbfolder');
const EL = require('./src/renderer/lang_el.js');

let win = null;
let theme = 'light';
let lang = 'en';
let menuState = {};
const T = (s) => (lang === 'el' && EL.text[s]) || s;
const BG = { light: '#ffffff', dark: '#121826' };
const settingsFile = () => path.join(app.getPath('userData'), 'settings.json');

function readSettings() {
  try { return JSON.parse(fs.readFileSync(settingsFile(), 'utf8')); } catch (e) { return {}; }
}
function writeSettings(obj) {
  try { fs.mkdirSync(path.dirname(settingsFile()), { recursive: true }); fs.writeFileSync(settingsFile(), JSON.stringify(obj, null, 2)); } catch (e) { /* ignore */ }
}

const send = (action) => { if (win && !win.isDestroyed()) win.webContents.send('menu', action); };

function buildMenu() {
  const template = [
    { label: T('&File'), submenu: [
      { id: 'open', label: T('&Open Saved Game…'), accelerator: 'CmdOrCtrl+O', click: () => send('open') },
      { id: 'opendb', label: T('Open &Database Folder…'), accelerator: 'CmdOrCtrl+D', click: () => send('openDatabase') },
      { id: 'save', label: T('&Save…'), accelerator: 'CmdOrCtrl+S', enabled: false, click: () => send('save') },
      { type: 'separator' },
      { label: T('E&xit'), click: () => app.quit() },
    ] },
    { label: T('&Options'), submenu: [
      { id: 'prefs', label: T('&Preferences…'), click: () => send('preferences') },
      { id: 'roles', label: T('&Role Rating Settings…'), click: () => send('roleSettings') },
      { type: 'separator' },
      { id: 'themeLight', label: T('&Light Theme'), type: 'radio', checked: theme === 'light', click: () => send('themeLight') },
      { id: 'themeDark', label: T('&Dark Theme'), type: 'radio', checked: theme === 'dark', click: () => send('themeDark') },
      { type: 'separator' },
      { label: T('&Language'), submenu: [
        { id: 'langEn', label: 'English', type: 'radio', checked: lang === 'en', click: () => send('langEn') },
        { id: 'langEl', label: 'Ελληνικά', type: 'radio', checked: lang === 'el', click: () => send('langEl') },
      ] },
    ] },
    { label: T('&Search'), submenu: [
      { id: 'psearch', label: T('&Player Search…'), accelerator: 'CmdOrCtrl+F', enabled: false, click: () => send('playerSearch') },
      { id: 'tsearch', label: T('&Team Search…'), accelerator: 'CmdOrCtrl+T', enabled: false, click: () => send('teamSearch') },
      { type: 'separator' },
      { id: 'shortlist', label: T('&Shortlist'), accelerator: 'CmdOrCtrl+L', enabled: false, click: () => send('shortlist') },
      { id: 'compare', label: T('&Compare Ticked Players…'), accelerator: 'CmdOrCtrl+K', enabled: false, click: () => send('compare') },
    ] },
    { label: T('&Help'), submenu: [
      { label: T('&About CM Scout'), click: () => send('about') },
    ] },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
  setMenuState(menuState);
}

function createWindow() {
  const s = readSettings();
  theme = s.theme === 'dark' ? 'dark' : 'light';
  lang = s.lang === 'el' ? 'el' : 'en';
  const b = s.bounds || {};
  win = new BrowserWindow({
    width: b.width || 1110, height: b.height || 760, x: b.x, y: b.y, minWidth: 700, minHeight: 450,
    title: 'CM Scout', backgroundColor: BG[theme],
    icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  if (s.maximized) win.maximize();
  buildMenu();
  win.loadFile(path.join(__dirname, 'src', 'renderer', 'index.html'));
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
  const saveBounds = () => {
    const cur = readSettings();
    cur.maximized = win.isMaximized();
    if (!win.isMaximized() && !win.isMinimized()) cur.bounds = win.getBounds();
    writeSettings(cur);
  };
  win.on('close', saveBounds);
  win.on('closed', () => { win = null; });
}

// ---------------------------------------------------------------- IPC
ipcMain.handle('theme', (_e, t) => {
  theme = t === 'dark' ? 'dark' : 'light';
  if (win && !win.isDestroyed()) win.setBackgroundColor(BG[theme]);
  const menu = Menu.getApplicationMenu(), it = menu && menu.getMenuItemById(theme === 'dark' ? 'themeDark' : 'themeLight');
  if (it) it.checked = true;
});
ipcMain.handle('app:info', () => ({ version: app.getVersion() }));
ipcMain.handle('settings:get', () => readSettings());
ipcMain.handle('settings:set', (_e, patch) => { const cur = { ...readSettings(), ...patch }; writeSettings(cur); return cur; });

function setMenuState(st) {
  menuState = st || {};
  const menu = Menu.getApplicationMenu();
  if (!menu) return;
  const set = (id, en) => { const it = menu.getMenuItemById(id); if (it) it.enabled = en; };
  set('save', !!st.hasResults); set('psearch', !!st.hasDb); set('tsearch', !!st.hasDb); set('shortlist', !!st.hasDb); set('compare', !!st.canCompare);
}
ipcMain.handle('state', (_e, st) => setMenuState(st));
ipcMain.handle('lang', (_e, l) => { const v = l === 'el' ? 'el' : 'en'; if (v !== lang) { lang = v; buildMenu(); } });

ipcMain.handle('open-save', async (_e, initialDir) => {
  const r = await dialog.showOpenDialog(win, {
    title: T('Open a Saved Game'), defaultPath: initialDir || undefined, properties: ['openFile'],
    filters: [{ name: T('CM 01/02 saved games (*.sav)'), extensions: ['sav'] }, { name: T('All files (*.*)'), extensions: ['*'] }],
  });
  if (r.canceled || !r.filePaths.length) return null;
  const file = r.filePaths[0];
  try {
    return { path: file, name: path.basename(file), dir: path.dirname(file), data: fs.readFileSync(file) };
  } catch (e) {
    return { error: e.message, path: file };
  }
});

// A database: the .dat files of a folder (Data, or a folder of Bosman's Databases) and its profile (cm0102-core):
// its name, the season and the year its dates are for (ages as at a new game), and which game can play it.
ipcMain.handle('open-database', async (_e, initialDir) => {
  const r = await dialog.showOpenDialog(win, {
    title: T('Open a Database Folder (the folder with index.dat)'), defaultPath: initialDir || undefined, properties: ['openDirectory'],
  });
  if (r.canceled || !r.filePaths.length) return null;
  const dir = r.filePaths[0];
  return readDatabaseFolder(dir);
});

ipcMain.handle('save-dialog', async (_e, { dir, name }) => {
  const base = name || 'scoutlist.pls';
  const r = await dialog.showSaveDialog(win, {
    title: T('Save a Scout List'), defaultPath: dir ? path.join(dir, base) : base,
    filters: [{ name: T('CM 01/02 scout list (*.pls)'), extensions: ['pls'] }, { name: T('Comma separated values (*.csv)'), extensions: ['csv'] },
      { name: T('Text file (*.txt)'), extensions: ['txt'] }],
  });
  return r.canceled ? null : r.filePath;
});

ipcMain.handle('write-file', (_e, { file, data, encoding }) => {
  try {
    fs.writeFileSync(file, typeof data === 'string' ? Buffer.from(data, encoding || 'latin1') : Buffer.from(data));
    return { ok: true };
  } catch (e) { return { ok: false, error: e.message }; }
});

ipcMain.handle('choose-dir', async (_e, initial) => {
  const r = await dialog.showOpenDialog(win, { properties: ['openDirectory'], defaultPath: initial || undefined });
  return r.canceled ? null : r.filePaths[0];
});


app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
