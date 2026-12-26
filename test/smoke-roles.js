// Electron smoke test for the role rating UI: xvfb-run node_modules/.bin/electron --no-sandbox test/smoke-roles.js
const { app, BrowserWindow, ipcMain } = require('electron');
const fs = require('fs'), path = require('path');
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const win = new BrowserWindow({ width: 1100, height: 760, show: true, webPreferences: { preload: path.join(__dirname, '..', 'preload.js'), sandbox: true } });
  win.webContents.on('console-message', (_e, lvl, msg) => console.log('[renderer]', msg));
  ipcMain.handle('settings:get', () => ({}));
  ipcMain.handle('settings:set', (_e, p) => p); ipcMain.handle('message', () => true); ipcMain.handle('state', () => {}); ipcMain.handle('theme', () => {}); ipcMain.handle('lang', () => {});
  await win.loadFile(path.join(__dirname, '..', 'src', 'renderer', 'index.html'));
  const b64 = fs.readFileSync(process.env.SAV || '/tmp/test.sav').toString('base64');
  const js = (s) => win.webContents.executeJavaScript(s);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  await js(`(async()=>{const b=Uint8Array.from(atob('${b64}'),c=>c.charCodeAt(0)); await __cmTest.loadBytes('Test Save', b); await __cmTest.runPlayerSearch();})()`);
  await wait(400);
  console.log('HEADERS', await js(`[...document.querySelectorAll('.hcell')].map(x=>x.textContent).join(' | ')`));
  console.log('FIRSTROW', await js(`[...document.querySelector('.row').children].map(x=>x.textContent).join(' | ')`));
  await js(`document.querySelectorAll('.hcell')[document.querySelectorAll('.hcell').length-1].click()`);
  await wait(200);
  fs.writeFileSync('/tmp/r1.png', (await win.webContents.capturePage()).toPNG());
  await js(`__cmTest.showPlayer(__cmTest.state.rows[0])`); await wait(200);
  await js(`[...document.querySelectorAll('.ptab')].find(t=>t.textContent==='Report').click()`); await wait(200);
  fs.writeFileSync('/tmp/r2.png', (await win.webContents.capturePage()).toPNG());
  await js(`document.querySelector('dialog').close(); __cmTest.showRoleSettings()`); await wait(300);
  await js(`[...document.querySelectorAll('.tab')].find(t=>t.textContent==='Striker').click()`); await wait(200);
  fs.writeFileSync('/tmp/r3.png', (await win.webContents.capturePage()).toPNG());
  app.quit();
});
