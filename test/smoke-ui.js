// Electron UI smoke test: xvfb-run node_modules/.bin/electron --no-sandbox test/smoke-ui.js  (SAV=/path/to/save.sav)
const { app, BrowserWindow, ipcMain } = require('electron');
const fs = require('fs'), path = require('path');
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const win = new BrowserWindow({ width: 1300, height: 760, show: true, webPreferences: { preload: path.join(__dirname, '..', 'preload.js'), sandbox: true } });
  win.webContents.on('console-message', (_e, lvl, msg) => console.log('[renderer]', msg));
  let saved = {};
  ipcMain.handle('settings:get', () => saved);
  ipcMain.handle('settings:set', (_e, p) => { saved = { ...saved, ...p }; return saved; }); ipcMain.handle('message', () => true); ipcMain.handle('state', () => {}); ipcMain.handle('theme', () => {}); ipcMain.handle('lang', () => {});
  await win.loadFile(path.join(__dirname, '..', 'src', 'renderer', 'index.html'));
  const b64 = fs.readFileSync(process.env.SAV || '/tmp/test.sav').toString('base64');
  const js = (s) => win.webContents.executeJavaScript(s);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const mouse = (type, x, y) => win.webContents.sendInputEvent({ type, x, y, button: 'left', clickCount: 1 });
  await js(`(async()=>{const b=Uint8Array.from(atob('${b64}'),c=>c.charCodeAt(0)); await __cmTest.loadBytes('Test Save', b); await __cmTest.runPlayerSearch();})()`);
  await wait(800);
  const headers = () => js(`[...document.querySelectorAll('.hcell')].map(x=>x.textContent).join(' | ')`);
  const rect = (i) => js(`(()=>{const r=document.querySelectorAll('.hcell')[${i}].getBoundingClientRect();return {x:Math.round(r.left),w:Math.round(r.width),y:Math.round(r.top+r.height/2)}})()`);
  console.log('BEFORE', await headers());
  // drag the 3rd column ("Club") in front of the 1st
  const a = await rect(2), b = await rect(0);
  mouse('mouseMove', a.x + 20, a.y); mouse('mouseDown', a.x + 20, a.y);
  for (let k = 1; k <= 12; k++) { mouse('mouseMove', a.x + 20 - Math.round(k * (a.x - b.x) / 12), a.y); await wait(15); }
  fs.writeFileSync('/tmp/d1.png', (await win.webContents.capturePage()).toPNG());
  mouse('mouseUp', b.x + 8, a.y); await wait(200);
  console.log('AFTER DRAG', await headers());
  console.log('SAVED COLS', JSON.stringify(saved.columns.map((c) => c.id)));
  // plain click sorts
  const last = await js(`document.querySelectorAll('.hcell').length-1`); const r = await rect(last);
  mouse('mouseDown', r.x + 20, r.y); mouse('mouseUp', r.x + 20, r.y); await wait(300);
  console.log('SORTED', await js(`[...document.querySelectorAll('.row')].slice(0,3).map(r=>r.textContent).join(' // ')`));
  fs.writeFileSync('/tmp/d2.png', (await win.webContents.capturePage()).toPNG());
  await js(`__cmTest.showPlayerSearch()`); await wait(300);
  console.log('SEARCH ROWS', await js(`[...document.querySelectorAll('dialog .lbl')].map(x=>x.textContent).filter(t=>/Rating/.test(t)).join(' | ')`));
  fs.writeFileSync('/tmp/d3.png', (await win.webContents.capturePage()).toPNG());
  app.quit();
});
