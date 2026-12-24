// 4.2: in-match attributes (core/inmatch.js) and national teams read from a saved game or a database folder.
//   CMSCOUT_TEST_SAVES=<folder with "AEK 2001-07-21.sav">   CMSCOUT_TEST_DATA=<a Data folder>
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const IM = require('../lib/cm0102-core/dist/src/scout/inmatch');
const F = require('../src/core/format');
const { columns: C } = require('../src/core');
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);

test('ability dependent rules', () => {
  // CA 100 -> 130: v = (2 raw + 130) / 10, no bonus below 150
  near(IM.dependent('Positioning', 0, 100), 13);
  near(IM.dependent('Tackling', -10, 100), 11);
  near(IM.dependent('Anticipation', 5, 100), (14 + 0.23) / 2 + 5);
  near(IM.dependent('Movement', 5, 100, { age: 30 }), (14 + 0.13) * 0.65 + 7);
  near(IM.dependent('Movement', 20, 100, { age: 37 }), ((2 * 15 + 130) / 10 + 0.13) * 0.65 + 7);   // over 36: x 0.75
  near(IM.dependent('Movement', 20, 100, { age: 25, defensiveMidfielder: 20 }), ((2 * 17 + 130) / 10 + 0.13) * 0.65 + 7);   // x 0.85
  near(IM.dependent('Vision', 20, 70), (2 * 17.5 + 115) / 10);   // Creativity above 10 is cut for a low ability
  near(IM.dependent('Vision', 20, 100), (2 * 18.5 + 130) / 10);
  // CA 200 -> 180: the bonus above the threshold
  near(IM.dependent('Finishing', 20, 200), 16 + Math.pow(22 - 16, 1.25));
  near(IM.dependent('Heading', 0, 200), 18 + 0 * 1);          // 18 is not above 18
  near(IM.dependent('Passing', 10, 200), 18 + Math.pow(2, 1.25));
  assert.equal(IM.dependent('Handling', -100, 20), 0);         // never below 0
});

test('attributes that do not depend on the ability', () => {
  near(IM.independent('Stamina', 20), 20.25);
  near(IM.independent('PlayerPace', 15), 10.2);
  near(IM.independent('PlayerPace', 20), 12 + Math.pow(20 * 2 / 3 + 0.2 - 12, 1.25));
  near(IM.independent('Strength', 10), 5.2);
  near(IM.independent('Aggression', 10), 5);
  near(IM.independent('FreeKicks', 10), 5.9);
  near(IM.independent('Flair', 7), 7);
});

const SAVES = process.env.CMSCOUT_TEST_SAVES || '/mnt/project-files/Saves';
const SAVE = path.join(SAVES, 'AEK 2001-07-21.sav');
test('a saved game: stored bytes kept, in-match columns, national teams', { skip: fs.existsSync(SAVE) ? false : 'no save' }, async () => {
  const b = fs.readFileSync(SAVE);
  const db = await F.loadDatabase(new Uint8Array(b.buffer, b.byteOffset, b.byteLength), { yieldUI: false });
  const pl = db.staff.filter((s) => s.Player);
  assert.ok(pl.every((s) => s.Player.raw && s.Player.raw.length === 18));
  const s = pl.find((x) => x.Player.CurrentAbility > 150);
  const col = C.IM_BASE + IM.FIELDS.indexOf('Positioning');
  const v = C.inMatch(col, s, db.gameDate);
  near(v, IM.dependent('Positioning', s.Player.raw[F.RELATIVE.indexOf('Positioning')], s.Player.CurrentAbility));
  assert.match(C.getText(col, s, db.gameDate), /^\d+\.\d$/);
  assert.equal(C.defs[col][0], 'In-match Positioning');
  // 213 senior sides then 213 Under 21 sides
  assert.equal(db.nationalTeams.length, 2 * db.nations.length);
  assert.deepEqual([db.nationalTeams[0].kind, db.nationalTeams[213].kind], ['Senior', 'U21']);
  assert.equal(db.nationalTeams[213].Name, 'Afghanistan U21');
  assert.equal(db.nationalTeams[0].Nation, db.nations[0]);
  const eng = db.nationalTeams.find((t) => t.Name === 'England');
  assert.ok(eng.Manager, 'a manager is set');
  const called = eng.Staff.filter((x) => x.Player);
  assert.ok(called.length > 5);
  assert.ok(called.every((x) => x.NationalTeam === eng && x.NationalJob === eng.Nation));
  const u21 = db.nationalTeams.filter((t) => t.kind === 'U21').flatMap((t) => t.Staff.filter((x) => x.Player));
  assert.ok(u21.length > 50 && u21.every((x) => C.getInt(C.AGE, x, db.gameDate) <= 23));
});

const DATA = process.env.CMSCOUT_TEST_DATA || '/mnt/project-files/Full Games Installation Folder/CM 01-02 Bosman Edition/game/Data';
test('a database folder: national sides from nat_club.dat, no in-match values', { skip: fs.existsSync(DATA) ? false : 'no Data folder' }, async () => {
  const files = {};
  for (const f of fs.readdirSync(DATA)) if (/\.dat$/i.test(f)) { const b = fs.readFileSync(path.join(DATA, f)); files[f] = new Uint8Array(b.buffer, b.byteOffset, b.byteLength); }
  const db = await F.loadDatabase({ files }, { yieldUI: false });
  assert.equal(db.nationalTeams.length, 426);
  assert.equal(db.clubs.length, 13214);
  const eng = db.nationalTeams.find((t) => t.Name === 'England');
  assert.equal(eng.Nation.Name, 'England');
  assert.ok(eng.Staff.length > 0 && eng.Staff.every((x) => x.NationalTeam === eng));
  const s = db.staff.find((x) => x.Player);
  const dep = C.IM_BASE + IM.FIELDS.indexOf('Positioning');
  assert.equal(C.getText(dep, s, db.gameDate), '-');                 // needs the stored bytes of a saved game
  assert.match(C.getText(C.IM_BASE, s, db.gameDate), /^\d+\.\d$/);    // Acceleration works from the shown number
  // sort tag 5 puts unknown values last without throwing
  assert.equal(C.compare(dep, s, s, db.gameDate), 0);
});

// 4.2.1: players of a database found in a new game by name, nation and birth date (for a .pls list)
const ORIG = '/mnt/project-files/Full Games Installation Folder/Championship Manager 01-02/Data';
test('database players are found in a saved game made from it', { skip: fs.existsSync(ORIG) && fs.existsSync(path.join(SAVES, 'Original.sav')) ? false : 'needs the original Data and Original.sav' }, async () => {
  const files = {};
  for (const f of fs.readdirSync(ORIG)) if (/\.dat$/i.test(f)) { const b = fs.readFileSync(path.join(ORIG, f)); files[f] = new Uint8Array(b.buffer, b.byteOffset, b.byteLength); }
  const db = await F.loadDatabase({ files, dataYear: 2001, seasonYear: 2001 }, { yieldUI: false });
  const b = fs.readFileSync(path.join(SAVES, 'Original.sav'));
  const sv = await F.loadDatabase(new Uint8Array(b.buffer, b.byteOffset, b.byteLength), { yieldUI: false });
  const m = require('../src/core/dbmatch').matchToSave(db.staff.filter((s) => s.Player), db.gameDate, sv);
  assert.ok(m.found.length > 2500 && m.ambiguous === 0);
  const sameClub = m.pairs.filter(([s, t]) => (s.ClubJob && t.ClubJob ? s.ClubJob.Name === t.ClubJob.Name : s.ClubJob === t.ClubJob)).length;
  assert.ok(sameClub / m.pairs.length > 0.99, `same club ${sameClub} of ${m.pairs.length}`);
  assert.ok(m.pairs.every(([s, t]) => !s.Nation || !t.Nation || s.Nation.Name === t.Nation.Name));
  // the ids differ: that is why the database's own numbers cannot go in a .pls
  assert.ok(m.pairs.every(([s, t]) => t.ID < sv.staff.length) && m.pairs.some(([s, t]) => s.ID !== t.ID));
});
