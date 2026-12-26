// Electron smoke test of Open Database Folder (4.1.0):
//   xvfb-run node_modules/.bin/electron --no-sandbox test/smoke-db.js <database folder> [out.png]
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path'), fs = require('fs');
const { readDatabaseFolder } = require('../dbfolder');
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const win = new BrowserWindow({ width: 1300, height: 760, show: true, webPreferences: { preload: path.join(__dirname, '..', 'preload.js'), sandbox: true } });
  win.webContents.on('console-message', (_e, lvl, msg) => console.log('[renderer]', msg));
  let saved = {};
  ipcMain.handle('settings:get', () => saved);
  ipcMain.handle('settings:set', (_e, p) => { saved = { ...saved, ...p }; return saved; }); ipcMain.handle('state', () => {}); ipcMain.handle('theme', () => {}); ipcMain.handle('lang', () => {});
  const dir = process.argv[process.argv.length - 2].endsWith('.png') ? process.argv[process.argv.length - 3] : process.argv[process.argv.length - 2];
  ipcMain.handle('open-database', () => readDatabaseFolder(process.env.DB));
  await win.loadFile(path.join(__dirname, '..', 'src', 'renderer', 'index.html'));
  const js = (s) => win.webContents.executeJavaScript(s);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  js(`__cmTest.openDatabase()`);
  for (let i = 0; i < 60 && !(await js(`!!document.querySelector('dialog .dlgText')`)); i++) await wait(500);
  console.log('MESSAGE', await js(`document.querySelector('dialog .dlgText').textContent`));
  fs.writeFileSync(process.env.OUT1 || '/tmp/db1.png', (await win.webContents.capturePage()).toPNG());
  await js(`document.querySelector('dialog').close()`); await wait(200);
  await js(`__cmTest.runPlayerSearch()`); await wait(1500);
  console.log('STATUS', await js(`[...document.querySelectorAll('.panel')].map(x=>x.textContent).join(' | ')`));
  console.log('ROWS', await js(`[...document.querySelectorAll('.row')].slice(0,3).map(r=>r.textContent).join(' // ')`));
  fs.writeFileSync(process.env.OUT2 || '/tmp/db2.png', (await win.webContents.capturePage()).toPNG());
  void dir;
  app.quit();
});
