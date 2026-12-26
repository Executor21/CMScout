// Electron smoke test: node_modules/.bin/electron test/smoke-main.js (under xvfb)
const { app, BrowserWindow } = require('electron');
const fs = require('fs'), path = require('path');
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const win = new BrowserWindow({ width: 1100, height: 700, show: true, webPreferences: { preload: path.join(__dirname, '..', 'preload.js'), sandbox: true } });
  win.webContents.on('console-message', (_e, lvl, msg) => console.log('[renderer]', msg));
  const { ipcMain } = require('electron');
  for (const ch of ['settings:get']) ipcMain.handle(ch, () => ({}));
  ipcMain.handle('settings:set', (_e, p) => p); ipcMain.handle('message', () => true); ipcMain.handle('state', () => {}); ipcMain.handle('theme', () => {}); ipcMain.handle('lang', () => {});
  await win.loadFile(path.join(__dirname, '..', 'src', 'renderer', 'index.html'));
  const b64 = fs.readFileSync(process.env.SAV || '/tmp/test.sav').toString('base64');
  const js = (s) => win.webContents.executeJavaScript(s);
  await js(`(async()=>{const b=Uint8Array.from(atob('${b64}'),c=>c.charCodeAt(0)); await __cmTest.loadBytes('Test Save', b); await __cmTest.runPlayerSearch();})()`);
  await new Promise((r) => setTimeout(r, 400));
  console.log('ROWS', await js(`document.querySelectorAll('.row').length`), 'STATUS', await js(`document.getElementById('stMidText').textContent+' | '+document.getElementById('stRight').textContent`));
  fs.writeFileSync('/tmp/shot1.png', (await win.webContents.capturePage()).toPNG());
  await js(`__cmTest.showPlayer(__cmTest.state.rows[1])`);
  await new Promise((r) => setTimeout(r, 300));
  fs.writeFileSync('/tmp/shot2.png', (await win.webContents.capturePage()).toPNG());
  await js(`document.querySelector('dialog').close(); __cmTest.showPlayerSearch()`);
  await new Promise((r) => setTimeout(r, 300));
  fs.writeFileSync('/tmp/shot3.png', (await win.webContents.capturePage()).toPNG());
  app.quit();
});
