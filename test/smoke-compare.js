// Electron window test of Compare Players (4.9):
//   SAV=<save.sav> [DB=<database folder>] [OUT=<folder for pictures>] xvfb-run -a node_modules/.bin/electron --no-sandbox test/smoke-compare.js
const { app, BrowserWindow, ipcMain } = require('electron');
const fs = require('fs'), path = require('path'), assert = require('assert');
const { readDatabaseFolder } = require('../dbfolder');
app.disableHardwareAcceleration();
const out = process.env.OUT || '/tmp';
app.whenReady().then(async () => {
  try {
    const win = new BrowserWindow({ width: 1110, height: 760, show: true, webPreferences: { preload: path.join(__dirname, '..', 'preload.js'), sandbox: true } });
    win.webContents.on('console-message', (_e, lvl, msg) => { if (lvl > 1) console.log('[renderer]', msg); });
    let saved = {}, st = {};
    ipcMain.handle('settings:get', () => saved); ipcMain.handle('settings:set', (_e, p) => { saved = { ...saved, ...p }; return saved; });
    ipcMain.handle('state', (_e, s) => { st = s; }); ipcMain.handle('theme', () => {}); ipcMain.handle('lang', () => {}); ipcMain.handle('app:info', () => ({ version: '4.9.0' }));
    ipcMain.handle('open-database', () => readDatabaseFolder(process.env.DB));
    await win.loadFile(path.join(__dirname, '..', 'src', 'renderer', 'index.html'));
    const js = (s) => win.webContents.executeJavaScript(s);
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const shot = async (n) => { await wait(250); fs.writeFileSync(path.join(out, n + '.png'), (await win.webContents.capturePage()).toPNG()); };
    const click = async (sel, i = 0, modifiers = []) => {
      const p = await js(`(()=>{const r=document.querySelectorAll('${sel}')[${i}].getBoundingClientRect();return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)}})()`);
      for (const type of ['mouseMove', 'mouseDown', 'mouseUp']) win.webContents.sendInputEvent({ type, ...p, button: 'left', clickCount: 1, modifiers });
      await wait(120);
    };
    const key = async (keyCode) => { win.webContents.sendInputEvent({ type: 'keyDown', keyCode }); if (keyCode === 'Space') win.webContents.sendInputEvent({ type: 'char', keyCode: ' ' }); win.webContents.sendInputEvent({ type: 'keyUp', keyCode }); await wait(120); };
    const ticked = () => js(`__cmTest.state.ticked.length`);
    const boxes = () => js(`[...document.querySelectorAll('.tick input')].map(b=>b.checked?1:0).join('').slice(0,8)`);

    assert.equal(await js(`document.getElementById('tickbar').hidden`), true);
    const b64 = fs.readFileSync(process.env.SAV).toString('base64');
    await js(`(async()=>{const b=Uint8Array.from(atob('${b64}'),c=>c.charCodeAt(0)); await __cmTest.loadBytes('Test.sav', b); await __cmTest.runPlayerSearch();})()`);
    await click('.hcell', 5);                                   // sort by ability
    await shot('1-list');
    await click('.tick input', 0); assert.equal(await boxes(), '10000000');
    assert.equal(await js(`document.getElementById('btCompare').disabled`), true); assert.equal(!!st.canCompare, false);
    await click('.row .cell', 11 * 2 + 1, ['control']); assert.equal(await boxes(), '10100000');
    assert.equal(st.canCompare, true);
    await key('Down'); await key('Space'); assert.equal(await boxes(), '10110000');
    await click('.tick input', 1); await click('.tick input', 5); assert.equal(await ticked(), 5);
    await click('.tick input', 6); assert.equal(await ticked(), 5); assert.equal(await boxes(), '11110100');
    assert.match(await js(`document.getElementById('tickInfo').textContent`), /up to 5/);
    await shot('2-ticked');
    await js(`__cmTest.runPlayerSearch()`); await wait(300); assert.equal(await ticked(), 5);   // another search keeps the ticks
    await click('#btCompare');
    assert.equal(await js(`document.querySelectorAll('.cmpName').length`), 5);
    await shot('3-compare');
    await js(`document.querySelector('.cmpHost').scrollTop=900`); await shot('4-compare-lower');
    await click('.cmpBtns .btn', 0); assert.equal(await js(`document.querySelectorAll('dialog.playerDlg').length`), 1); await shot('5-details');
    await js(`document.querySelector('dialog.playerDlg').close()`);
    await click('.cmpBtns .btn', 1); assert.equal(await js(`document.querySelectorAll('.cmpName').length`), 4);
    assert.equal(await js(`document.querySelector('.cmpDlg .dlgTitle').textContent`), 'Compare 4 Players');
    await js(`__cmTest.applyTheme('dark')`); await js(`document.querySelector('.cmpHost').scrollTop=0`); await shot('6-compare-dark');
    for (let i = 0; i < 3; i++) await click('.cmpBtns .btn', 1);
    assert.equal(await js(`document.querySelectorAll('dialog').length`), 0); assert.equal(await ticked(), 1);
    await click('#btUntick'); assert.equal(await ticked(), 0); await shot('7-list-dark');
    // columns can still be moved and made wider with the tick column in front of them
    const w = await js(`(()=>{const h=document.querySelectorAll('.hcell')[0];return h.offsetWidth})()`);
    const g = await js(`(()=>{const r=document.querySelectorAll('.hcell .grip')[0].getBoundingClientRect();return {x:Math.round(r.left+2),y:Math.round(r.top+8)}})()`);
    win.webContents.sendInputEvent({ type: 'mouseDown', ...g, button: 'left', clickCount: 1 }); win.webContents.sendInputEvent({ type: 'mouseMove', x: g.x + 30, y: g.y, button: 'left' }); await wait(80);
    win.webContents.sendInputEvent({ type: 'mouseUp', x: g.x + 30, y: g.y, button: 'left', clickCount: 1 }); await wait(120);
    assert.equal(await js(`document.querySelectorAll('.hcell')[0].offsetWidth`), w + 30);
    await js(`__cmTest.applyTheme('light')`); await js(`__cmTest.showAbout()`); await wait(150);
    assert.match(await js(`document.querySelector('dialog a').href`), /CM-Scout$/); await js(`document.querySelector('dialog').close()`);
    if (process.env.DB) {
      await click('.tick input', 0); await click('.tick input', 1);
      js(`__cmTest.openDatabase()`);
      for (let i = 0; i < 80 && !(await js(`!!document.querySelector('dialog .dlgText')`)); i++) await wait(250);
      assert.equal(await ticked(), 0);                          // another file clears the ticks
      await js(`document.querySelector('dialog').close()`); await js(`__cmTest.runPlayerSearch()`); await wait(1000);
      for (const i of [0, 1, 2]) await click('.tick input', i);
      await click('#btCompare'); await shot('8-compare-database');
    }
    console.log('OK'); app.exit(0);
  } catch (e) { console.log('FAILED', e.stack); app.exit(1); }
});
