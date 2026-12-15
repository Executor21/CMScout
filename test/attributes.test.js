// Attribute 1-20 conversion (4.0.2): checked against the game screen by the user on two saves.
// The raw s8 bytes below come from those saves, so these tests run without them. With CMSCOUT_TEST_SAVES set to a folder
// that holds "AEK 2001-07-25.sav" and "aa.sav", the same players are also read from the real files.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const { playerConvert, ratingFromRaw, isScaled, loadDatabase } = require('../src/core/format');

const FIELDS = { crossing: 'Crossing', dribbling: 'Dribbling', finishing: 'Finishing', handling: 'Handling', marking: 'Marking',
  movement: 'Movement', one_on_ones: 'OneOnOnes', reflexes: 'Reflexes', throw_ins: 'ThrowIns', vision: 'Vision' };
const player = (o) => { const p = { ID: o.ID, CurrentAbility: o.CurrentAbility, Goalkeeper: o.Goalkeeper };
  for (const [k, K] of Object.entries(FIELDS)) p[K] = o[k]; return p; };

// AEK 2001-07-25.sav, outfield players: Reflexes on the game screen 3 / 5 / 1 (CM Scout 4.0.1 showed 4 / 6 / 2)
const AEK = [
  ['Mauricio Wright', { ID: 3973, CurrentAbility: 139, Goalkeeper: 0, crossing: -60, dribbling: -43, finishing: -52, handling: -120, marking: 22, movement: -45, one_on_ones: -14, reflexes: -46, throw_ins: -55, vision: -33 }, 3],
  ['Ilija Ivic', { ID: 11835, CurrentAbility: 110, Goalkeeper: 0, crossing: -38, dribbling: -13, finishing: -13, handling: -120, marking: -46, movement: 2, one_on_ones: -6, reflexes: -18, throw_ins: 19, vision: -63 }, 5],
  ['Michalis Kapsis', { ID: 16114, CurrentAbility: 85, Goalkeeper: 0, crossing: -64, dribbling: -48, finishing: -74, handling: -120, marking: -28, movement: -51, one_on_ones: 0, reflexes: -73, throw_ins: 54, vision: -51 }, 1],
];
// aa.sav, outfield players: Reflexes on the game screen 2 / 1 / 2
const AA = [
  ['Emanuel Ruiz', { ID: 290, CurrentAbility: 130, Goalkeeper: 1, crossing: -16, dribbling: 4, finishing: -41, handling: -120, marking: -68, movement: -21, one_on_ones: 4, reflexes: -57, throw_ins: -36, vision: -36 }, 2],
  ['Michalis Kassapis', { ID: 1439, CurrentAbility: 100, Goalkeeper: 1, crossing: -30, dribbling: -40, finishing: -70, handling: -120, marking: -50, movement: -40, one_on_ones: -20, reflexes: -72, throw_ins: 55, vision: -50 }, 1],
  ['Dimitris Nalitzis', { ID: 1730, CurrentAbility: 115, Goalkeeper: 1, crossing: -61, dribbling: -31, finishing: -6, handling: -120, marking: -75, movement: -11, one_on_ones: -11, reflexes: -58, throw_ins: -11, vision: -26 }, 2],
];
// aa.sav, goalkeepers (Goalkeeper 20): outfield attributes use CA/10, as on the game screen
const KEEPERS = [
  ['Oliver Kahn', { ID: 216, CurrentAbility: 190, Goalkeeper: 20, crossing: -75, dribbling: -90, finishing: -22, handling: 0, marking: -75, movement: -34, one_on_ones: -2, reflexes: 0, throw_ins: -37, vision: -90 },
    { Handling: 19, Reflexes: 19, OneOnOnes: 19, ThrowIns: 14, Crossing: 2, Dribbling: 1, Finishing: 5, Marking: 2, Movement: 4, Vision: 1 }],
  ['Fabien Barthez', { ID: 766, CurrentAbility: 175, Goalkeeper: 20, crossing: -62, dribbling: -33, finishing: -23, handling: 4, marking: -18, movement: -33, one_on_ones: -9, reflexes: -5, throw_ins: -33, vision: -28 },
    { Handling: 19, Reflexes: 17, OneOnOnes: 17, ThrowIns: 13, Crossing: 2, Dribbling: 4, Finishing: 5, Marking: 6, Movement: 4, Vision: 5 }],
  ['Jerzy Dudek', { ID: 904, CurrentAbility: 175, Goalkeeper: 20, crossing: -77, dribbling: -39, finishing: -16, handling: -4, marking: -31, movement: -21, one_on_ones: -16, reflexes: 3, throw_ins: -12, vision: -26 },
    { Handling: 17, Reflexes: 18, OneOnOnes: 16, ThrowIns: 16, Crossing: 1, Dribbling: 4, Finishing: 6, Marking: 5, Movement: 5, Vision: 5 }],
];

test('outfield Reflexes match the game screen (AEK 2001-07-25.sav, aa.sav)', () => {
  for (const [name, raw, reflexes] of [...AEK, ...AA]) {
    const p = player(raw); playerConvert(p);
    assert.equal(p.Reflexes, reflexes, name);
  }
});

test('goalkeeper attributes match the game screen (aa.sav: Kahn, Barthez, Dudek)', () => {
  for (const [name, raw, want] of KEEPERS) {
    const p = player(raw); playerConvert(p);
    for (const [k, v] of Object.entries(want)) assert.equal(p[k], v, `${name} ${k}`);
  }
});

test('scaling rule: CA/10 for outfield-type fields at GK 20, for Handling/Reflexes below GK 15; never for One On Ones / Throw Ins', () => {
  for (const k of ['Crossing', 'Dribbling', 'Finishing', 'Marking', 'Movement', 'Vision']) {
    assert.ok(isScaled(k, 20)); assert.ok(!isScaled(k, 19)); assert.ok(!isScaled(k, 15)); assert.ok(!isScaled(k, 1));
  }
  for (const k of ['Handling', 'Reflexes']) {
    assert.ok(isScaled(k, 14)); assert.ok(isScaled(k, 0)); assert.ok(!isScaled(k, 15)); assert.ok(!isScaled(k, 20));
  }
  for (const k of ['OneOnOnes', 'ThrowIns', 'Passing', 'Anticipation']) for (const gk of [0, 14, 15, 19, 20]) assert.ok(!isScaled(k, gk), k);
  // a goalkeeper rated 15-19 shows every field with the full CA
  const p = { CurrentAbility: 150, Goalkeeper: 17, Crossing: -40, Reflexes: -40 }; playerConvert(p);
  assert.equal(p.Crossing, ratingFromRaw(-40, 150)); assert.equal(p.Reflexes, ratingFromRaw(-40, 150));
});

const dir = process.env.CMSCOUT_TEST_SAVES;
for (const [file, list] of [['AEK 2001-07-25.sav', AEK], ['aa.sav', [...AA, ...KEEPERS]]]) {
  const f = dir && path.join(dir, file);
  test(`real save: ${file}`, { skip: !(f && fs.existsSync(f)) && 'CMSCOUT_TEST_SAVES not set' }, async () => {
    const db = await loadDatabase(new Uint8Array(fs.readFileSync(f)), { yieldUI: false });
    for (const [name, raw, want] of list) {
      const p = db.players.find((x) => x.ID === raw.ID);
      assert.ok(p, name);
      const exp = typeof want === 'number' ? { Reflexes: want } : want;
      for (const [k, v] of Object.entries(exp)) assert.equal(p[k], v, `${name} ${k}`);
    }
  });
}
