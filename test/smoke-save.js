// Electron smoke test: Save on the Shortlist tab writes only the shortlisted players; the shortlist is NOT kept after a restart.
const { app, BrowserWindow, ipcMain } = require('electron');
const fs = require('fs'), path = require('path');
app.disableHardwareAcceleration();
let settings = JSON.parse(process.env.SETTINGS || '{}');
const out = process.env.OUT || '/tmp/short.pls';
app.whenReady().then(async () => {
  const win = new BrowserWindow({ width: 900, height: 500, show: true, webPreferences: { preload: path.join(__dirname, '..', 'preload.js'), sandbox: true } });
  ipcMain.handle('settings:get', () => settings);
  ipcMain.handle('settings:set', (_e, p) => (settings = { ...settings, ...p }));
  ipcMain.handle('message', () => true); ipcMain.handle('state', () => {}); ipcMain.handle('theme', () => {}); ipcMain.handle('lang', () => {});
  let dlgOpts = null;
  ipcMain.handle('save-dialog', (_e, o) => { dlgOpts = o; return out; });
  ipcMain.handle('write-file', (_e, { file, data }) => { fs.writeFileSync(file, Buffer.from(data)); return { ok: true }; });
  await win.loadFile(path.join(__dirname, '..', 'src', 'renderer', 'index.html'));
  const js = (s) => win.webContents.executeJavaScript(s);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const b64 = fs.readFileSync('/tmp/test.sav').toString('base64');
  const T = '__cmTest';
  await js(`(async()=>{const b=Uint8Array.from(atob('${b64}'),c=>c.charCodeAt(0)); await ${T}.loadBytes('Test Save', b);})()`);
  await wait(200);
  if (process.env.ADD) {
    await js(`${T}.runPlayerSearch()`); await wait(300);
    await js(`${T}.addToShortlist(${T}.state.db.staff[1])`);
    await js(`${T}.showShortlist()`); await wait(100);
    await js(`document.getElementById('tbSave').click()`); await wait(300);
    console.log('dialog opts', JSON.stringify(dlgOpts));
  } else {
    console.log('shortlist rows after restart (expected 0):', await js(`${T}.showShortlist(), document.querySelectorAll('.row').length`));
  }
  console.log('SETTINGS has shortlist key:', 'shortlist' in settings);

  app.quit();
});
