'use strict';
// 4.9: Compare Players - which value is the best of a line, and the lines for a saved game and for a database.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const core = require('../src/core');
const { readDatabaseFolder } = require('../dbfolder');
const { columns: C, compare: CMP } = core;

const cells = (...v) => v.map((x) => ({ text: String(x), value: x }));
const best = (l) => l.cells.map((c) => c.best);

test('best value: highest, lowest when lower is better, ties, equal and unknown values', () => {
  assert.deepEqual(best(CMP.line('a', cells(10, 15, 12))), [false, true, false]);
  assert.deepEqual(best(CMP.line('a', cells(10, 15, 12), true)), [true, false, false]);
  assert.deepEqual(best(CMP.line('a', cells(15, 15, 12))), [true, true, false]);
  assert.deepEqual(best(CMP.line('a', cells(9, 9))), [false, false]);
  assert.deepEqual(best(CMP.line('a', cells(9, null, 3))), [false, false, false]);        // one is not known: nobody is best
  assert.deepEqual(best(CMP.line('a', cells(9, undefined, 3))), [true, false, false]);    // one is out of the comparison
  assert.deepEqual(best(CMP.line('a', cells(9, undefined))), [false, false]);
  assert.deepEqual(best(CMP.line('a', [{ text: 'x' }, { text: 'y' }])), [false, false]);
});

const row = (groups, title, label) => groups.find((g) => g.title === title).rows.find((r) => r.label === label);
const byName = (db, n) => db.staff.find((s) => s && s.Player && C.getText(C.NAME, s, db.gameDate) === n);

const DATA = process.env.CMSCOUT_TEST_DATA || '/mnt/project-files/Full Games Installation Folder/Championship Manager 01-02/Data';
test('database: random numbers have no best, no contract and no in-match lines', { skip: fs.existsSync(DATA) ? false : 'no Data folder' }, async () => {
  const r = readDatabaseFolder(DATA);
  const files = Object.fromEntries(Object.entries(r.files).map(([k, v]) => [k, new Uint8Array(v)]));
  const db = await core.loadDatabase({ files, dataYear: r.profile.dataYear, seasonYear: r.profile.season.year }, { yieldUI: false });
  const zz = byName(db, 'Zidane, Zinedine');
  const random = db.staff.find((s) => s.Player && s.Player.PotentialAbility === -2 && s.Player.CurrentAbility > 0);
  const g = CMP.groups([random, zz], db);
  assert.ok(g.every((x) => x.rows.every((l) => l.cells.length === 2)));
  assert.deepEqual(row(g, 'Ability', 'Potential Ability').cells.map((c) => [c.text, c.best]), [['-2', false], [String(zz.Player.PotentialAbility), false]]);
  assert.deepEqual(best(row(g, 'Ability', 'Current Ability')), [false, true]);
  assert.ok(!g.some((x) => x.title === 'In-Match Values'));
  assert.equal(row(g, 'General', 'Value'), undefined);
});

const SAVES = process.env.CMSCOUT_TEST_SAVES;
const SAV = SAVES && path.join(SAVES, '0102.sav');
test('saved game: every number is the one of the lists, five players, lowest Dirtiness is best', { skip: SAV && fs.existsSync(SAV) ? false : 'needs CMSCOUT_TEST_SAVES with 0102.sav' }, async () => {
  const db = await core.loadDatabase(new Uint8Array(fs.readFileSync(SAV)), { yieldUI: false });
  const list = db.staff.filter((s) => s && s.Player).sort((a, b) => b.Player.CurrentAbility - a.Player.CurrentAbility).slice(0, CMP.MAX);
  const g = CMP.groups(list, db);
  // every line whose name is also a column of the lists shows the same text as the column
  let same = 0;
  for (const x of g) for (const l of x.rows) {
    const name = x.title === 'In-Match Values' ? `In-match ${l.label}` : l.label;
    const col = C.defs.findIndex((d) => d && d[0].toLowerCase() === name.toLowerCase());
    if (col < 0 || ['Role Ratings', 'Scout Ratings', 'General'].includes(x.title)) continue;
    assert.deepEqual(l.cells.map((c) => c.text), list.map((s) => C.getText(col, s, db.gameDate)), name);
    same++;
  }
  assert.ok(same > 60, `${same} lines compared with columns`);
  const dirt = row(g, 'Hidden Attributes', 'Dirtiness').cells;
  const low = Math.min(...list.map((s) => s.Player.Dirtiness));
  assert.deepEqual(dirt.map((c) => c.best), list.map((s) => s.Player.Dirtiness === low));
  assert.equal(g.length, 7);
});
