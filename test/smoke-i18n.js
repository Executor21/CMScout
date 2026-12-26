// Window test of the two languages (4.9). It starts the real main.js, opens every window in Greek and lists the words that stayed English:
//   SAV=<save.sav> [DB=<database folder>] [OUT=<folder for pictures>] xvfb-run -a node_modules/.bin/electron --no-sandbox test/smoke-i18n.js
const { app, BrowserWindow, Menu, dialog } = require('electron');
const fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert');
app.disableHardwareAcceleration();
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'cmscout-')));
const out = process.env.OUT || os.tmpdir();
require('../main.js');
// words that are the same in both languages, and names
const SAME = /^(OK|CM Scout|Executor21|github\.com\S*|© 2026 Executor21|N\/A|\.\.\.|[^a-z]*|[A-Z/]+ [A-Z]+|[\d.,]+ % \([A-Z]+\))$/;
app.whenReady().then(async () => {
  try {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    await wait(1500);
    const win = BrowserWindow.getAllWindows()[0], js = (s) => win.webContents.executeJavaScript(s);
    const bad = [];
    win.webContents.on('console-message', (_e, lvl, msg) => { if (lvl > 1) bad.push('[renderer] ' + msg); });
    const shot = async (n) => { await wait(250); fs.writeFileSync(path.join(out, n + '.png'), (await win.webContents.capturePage()).toPNG()); };
    const menu = (id) => Menu.getApplicationMenu().getMenuItemById(id);
    const english = async (where) => {
      await wait(150);
      const list = await js(`(()=>{const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),r=[];let n;while(n=w.nextNode()){const p=n.parentElement;if(!p||p.closest('script,style,.notr'))continue;r.push(n.nodeValue.trim())}
        document.querySelectorAll('[title]').forEach(e=>{if(!e.closest('.notr'))r.push(e.title.trim())});return [...new Set(r)]})()`);
      for (const t of list) if (/[a-z]{3}/i.test(t) && !/[\u0370-\u03ff]/.test(t) && !SAME.test(t)) bad.push(`${where}: ${t}`);
    };
    const close = () => js(`document.querySelectorAll('dialog').forEach(d=>d.close())`);
    assert.equal(Menu.getApplicationMenu().items[0].label, '&File');                    // English at the first start
    assert.equal(await js(`document.getElementById('tbOpen').title`), 'Open A Saved Game (Ctrl+O)');
    dialog.showOpenDialog = async (_w, o) => ({ canceled: false, filePaths: [o.properties[0] === 'openFile' ? process.env.SAV : process.env.DB] });
    menu('open').click(); await wait(4000);
    await js(`__cmTest.runPlayerSearch()`); await wait(500);
    // the role column stays wider after Greek, so a scroll bar may hide the last rows: all the texts outside them and the first 25
    const page = () => js(`(()=>{const b=document.body.cloneNode(true);[...b.querySelectorAll('.row')].slice(25).forEach(r=>r.remove());b.querySelectorAll('script').forEach(x=>x.remove());return b.textContent})()`);
    const before = await page();
    menu('langEl').click(); await wait(400);
    assert.equal(Menu.getApplicationMenu().items[0].label, '&Αρχείο');
    assert.equal(menu('psearch').enabled, true); assert.equal(menu('compare').enabled, false); assert.equal(menu('langEl').checked, true);
    await js(`(()=>{const s=__cmTest.state;s.cols.push({id:15,width:150},{id:62,width:150},{id:70,width:150})})()`); await js(`__cmTest.applyLang('el')`);
    await shot('el-1-list'); await english('list');
    const cells = await js(`[...document.querySelectorAll('.row')].slice(0,30).map(r=>[...r.querySelectorAll('.cell')].slice(-4).map(c=>c.textContent)).flat()`);
    for (const c of cells) if (/[a-z]{3}/i.test(c)) bad.push('cell: ' + c);
    await js(`(()=>{const t=__cmTest,p=t.state.db.staff.filter(s=>s&&s.Player).sort((a,b)=>b.Player.CurrentAbility-a.Player.CurrentAbility);for(let i=0;i<5;i++)t.toggleTick(p[i]);window.__p=p})()`);
    await english('ticked'); await js(`__cmTest.toggleTick(__p[9])`); await english('sixth');
    await js(`__cmTest.showCompare()`); await shot('el-2-compare'); await english('compare'); await close();
    await js(`__cmTest.showPlayerSearch()`);
    for (let i = 0; i < 5; i++) { await js(`document.querySelectorAll('dialog .tab')[${i}].click()`); await shot('el-3-search-' + i); }
    await english('search'); await close();
    await js(`__cmTest.showPlayer(__p[1])`);
    for (let i = 0; i < 6; i++) { await js(`document.querySelectorAll('dialog .ptab')[${i}].click()`); await shot('el-4-player-' + i); }
    await english('player'); await close();
    // the windows of many players: contracts, loans, clauses and bonuses of all kinds
    for (let i = 0; i < 3000; i += 25) { await js(`__cmTest.showPlayer(__p[${i}])`); await js('1'); if (i % 500 === 0) await english('player ' + i); else { const l = await js(`[...document.querySelectorAll('dialog .iv:not(.notr) div, dialog .ppanel.pos, dialog .ppanel.mid')].map(x=>x.textContent)`); for (const t of l) if (/[a-z]{3}/i.test(t) && !/[\u0370-\u03ff]/.test(t)) bad.push('player: ' + t); } await close(); }
    await js(`__cmTest.showTeamSearch()`); await js(`(()=>{const k=document.querySelector('dialog select');k.value='nat';k.dispatchEvent(new Event('change'))})()`); await shot('el-5-team'); await english('team'); await close();
    await js(`__cmTest.showPreferences()`); await shot('el-6-preferences'); await english('preferences'); await close();
    await js(`__cmTest.showRoleSettings()`); await shot('el-7-roles'); await english('roles'); await close();
    await js(`__cmTest.showAbout()`); await wait(150); await shot('el-8-about'); await english('about'); await close();
    await js(`void __cmTest.state.cols.splice(-3)`); await js(`__cmTest.addToShortlist(__p[0])`); await js(`__cmTest.showShortlist()`); await english('shortlist'); await js(`__cmTest.closeShortlist()`);
    // back to English: the page is as it was, also the search window that was open in Greek
    await js(`__cmTest.untickAll()`); menu('langEn').click(); await wait(400); await js(`__cmTest.runPlayerSearch()`); await wait(400);
    assert.equal(await page(), before);
    await js(`__cmTest.showPlayerSearch()`); assert.ok(!/[\u0370-\u03ff]/.test(await js(`document.querySelector('dialog').innerText`))); await close();
    if (process.env.DB) {
      menu('langEl').click(); await wait(200); menu('opendb').click();
      for (let i = 0; i < 80 && !(await js(`!!document.querySelector('dialog .dlgText')`)); i++) await wait(250);
      await shot('el-9-database'); const l = await js(`document.querySelector('dialog .dlgText').innerText.split('\\n')`); for (const t of l) if (t && !/[\u0370-\u03ff]/.test(t)) bad.push('database: ' + t); await close();
    }
    assert.equal(JSON.parse(fs.readFileSync(path.join(app.getPath('userData'), 'settings.json'), 'utf8')).lang, process.env.DB ? 'el' : 'en');
    console.log(bad.length ? 'ENGLISH LEFT\n' + [...new Set(bad)].join('\n') : 'OK'); app.exit(bad.length ? 1 : 0);
  } catch (e) { console.log('FAILED', e.stack); app.exit(1); }
});
