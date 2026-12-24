'use strict';
// 4.1.0: CM Scout opens a database folder through cm0102-core.
//   CMSCOUT_TEST_DATA=<a Data folder>   (default: the project's Championship Manager 01-02/Data, when it is there)
//   CMSCOUT_TEST_DBS=<folder>           every database under it (e.g. the 69 databases of the project's zips)
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const core = require('../src/core');
const node = require('../lib/cm0102-core/dist/src/node');
const { columns: C } = core;

const DATA = process.env.CMSCOUT_TEST_DATA || '/mnt/project-files/Full Games Installation Folder/Championship Manager 01-02/Data';
const read = (dir) => {
  const files = {};
  for (const f of fs.readdirSync(dir)) if (/\.dat$/i.test(f)) { const b = fs.readFileSync(path.join(dir, f)); files[f] = new Uint8Array(b.buffer, b.byteOffset, b.byteLength); }
  return files;
};

test('the 3.9.68 database loads: players, clubs, ages of a new game, no contracts', { skip: fs.existsSync(DATA) ? false : 'no Data folder' }, async () => {
  const p = node.databaseProfile(DATA);
  assert.equal(p.known.name, '3.9.68');
  const db = await core.loadDatabase({ files: read(DATA), dataYear: p.dataYear }, { yieldUI: false });
  assert.equal(db.kind, 'database');
  assert.equal(db.contracts.length, 0);
  assert.ok(db.players.length > 50000 && db.staff.length > 150000);
  const zz = db.staff.find((s) => s.Player && C.getText(C.NAME, s, db.gameDate) === 'Zidane, Zinedine');
  assert.ok(zz);
  assert.equal(zz.ClubJob.ShortName, 'Real Madrid');
  assert.equal(C.getText(C.AGE, zz, db.gameDate), '29');
  assert.equal(zz.Player.Passing, 20);            // the database holds 1-20 values: no conversion
  assert.equal(C.getText(C.POSITION, zz, db.gameDate), 'AM C');
});

const DBS = process.env.CMSCOUT_TEST_DBS;
test('a 2026/27 database shows the dates of 2026 (moved as the game moves them), ages unchanged', { skip: DBS && fs.existsSync(path.join(DBS, 'Bosman Databases', 'October 2026')) ? false : 'needs CMSCOUT_TEST_DBS with Bosman Databases/October 2026' }, async () => {
  const dir = path.join(DBS, 'Bosman Databases', 'October 2026');
  const p = node.databaseProfile(dir);
  assert.deepEqual([p.season.year, p.dataYear], [2026, 2001]);
  const files = read(dir);
  const a = await core.loadDatabase({ files, dataYear: 2001 }, { yieldUI: false });
  const b = await core.loadDatabase({ files, dataYear: 2001, seasonYear: 2026 }, { yieldUI: false });
  const i = a.staff.findIndex((s) => s.Player && s.DateOfBirth.year > 1950);
  assert.equal(b.staff[i].DateOfBirth.year, a.staff[i].DateOfBirth.year + 25);
  assert.equal(C.getText(C.AGE, b.staff[i], b.gameDate), C.getText(C.AGE, a.staff[i], a.gameDate));
});

test('every database under CMSCOUT_TEST_DBS loads', { skip: DBS ? false : 'set CMSCOUT_TEST_DBS' }, async () => {
  for (const dir of node.findDatabases(DBS)) {
    const p = node.databaseProfile(dir, undefined, { exes: true });
    const db = await core.loadDatabase({ files: read(dir), dataYear: p.dataYear, seasonYear: p.season.year }, { yieldUI: false });
    assert.ok(db.staff.length > 0, dir);
    assert.equal(db.gameDate.year, p.season.year);
    for (const s of db.staff) if (s.Player) { C.getText(C.NAME, s, db.gameDate); C.getText(C.AGE, s, db.gameDate); C.getText(C.POSITION, s, db.gameDate); }
  }
});

test('the player search finds the players with a random potential (-1, -2)', { skip: fs.existsSync(DATA) ? false : 'no Data folder' }, async () => {
  const p = node.databaseProfile(DATA), S = core.search;
  const db = await core.loadDatabase({ files: read(DATA), dataYear: p.dataYear }, { yieldUI: false });
  const people = db.staff.filter((s) => s.Player), random = people.filter((s) => s.Player.PotentialAbility < 0);
  assert.ok(random.length > 100);
  const find = async (potential) => (await S.searchPlayers(db, { ...S.defaultCriteria(), ability: [0, 200], potential }, { yieldUI: false }));
  const all = await find(S.defaultCriteria().potential);
  assert.equal(all.filter((s) => s.Player.PotentialAbility < 0).length, random.length);
  assert.equal((await find([-2, -1])).length, random.length);
  assert.equal((await find([-2, -2])).length, random.filter((s) => s.Player.PotentialAbility === -2).length);
  assert.ok((await find([1, 200])).every((s) => s.Player.PotentialAbility > 0));
});
