'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const core = require('../src/core');
const { build } = require('./synth');
const { pls, columns: C, search, cm } = core;

core.scout.setDecimalSeparator(',');
const toU8 = (b) => new Uint8Array(b.buffer, b.byteOffset, b.byteLength);

for (const compressed of [false, true]) {
  test(`load synthetic save (compressed=${compressed})`, async () => {
    const db = await core.loadDatabase(toU8(build({ compressed })), { yieldUI: false });
    assert.equal(db.compressed, compressed);
    assert.equal(db.nations.length, 3);
    assert.equal(db.staff.length, 3);
    assert.equal(cm.cmDateToString(db.gameDate), '21.7.2001');
    const s1 = db.staff[1];
    assert.equal(s1.Player.CurrentAbility, 190);
    assert.equal(s1.Contract.Wage, 4001);
    assert.equal(s1.ClubJob.ShortName, 'Leeds');
    assert.equal(db.clubs[0].Squad[1], s1);
    assert.equal(db.clubs[0].Squad[2], null);
    assert.equal(C.getText(C.NAME, db.staff[0], db.gameDate), 'Lennon, Aaron');
    assert.equal(C.getText(C.NAME, s1, db.gameDate), 'Ronaldo');
    assert.equal(C.getText(C.AGE, db.staff[0], db.gameDate), '22');
    assert.match(C.getText(C.SCOUT, s1, db.gameDate), /^\d+,\d\d % \(A\)$/);
    assert.equal(C.getText(C.POSITION, db.staff[2].Player ? db.staff[2] : null, db.gameDate), 'GK');
  });
}

test('RLE decoder handles runs crossing record boundaries', async () => {
  const { rle } = require('../src/core/../../test/synth');
  const { BlockReader } = core;
  const raw = Buffer.concat([Buffer.alloc(300, 7), Buffer.from([1, 2, 3, 200, 200, 0, 0, 0])]);
  const enc = rle(raw);
  const rd = new BlockReader(toU8(enc), true, 0);
  const out = Buffer.concat([rd.read(100), rd.read(150), rd.read(raw.length - 250)]);
  assert.deepEqual(out, raw);
});

test('search filters', async () => {
  const db = await core.loadDatabase(toU8(build({ compressed: true })), { yieldUI: false });
  const run = async (mut) => { const c = search.defaultCriteria(); mut(c); return (await search.searchPlayers(db, c)).map((s) => s.ID); };
  assert.deepEqual(await run(() => {}), [0, 1, 2]);
  assert.deepEqual(await run((c) => { c.pos.attacker = true; }), [0, 1]);
  assert.deepEqual(await run((c) => { c.pos.goalkeeper = true; }), [2]);
  assert.deepEqual(await run((c) => { c.ability = [180, 200]; }), [1]);
  assert.deepEqual(await run((c) => { c.nation = 2; }), [2]);
  assert.deepEqual(await run((c) => { c.euNational = true; }), [0, 2]);
  assert.deepEqual(await run((c) => { c.name = 'lenn'; }), [0]);
  assert.deepEqual(await run((c) => { c.age = [24, 0]; }), [1, 2].filter((i) => i !== 2 || true).slice(0, 2).filter((i) => cm.cmAge(db.gameDate, db.staff[i].DateOfBirth) >= 24));
  assert.deepEqual(await run((c) => { c.value = [10000000, 0]; }), [1]);
  assert.deepEqual(await run((c) => { c.division = 0; }), [0, 1]);
  assert.deepEqual(await run((c) => { c.attrs.Acceleration = [11, 20]; }), []);
  assert.deepEqual(await run((c) => { c.squadStatus = 2; }), [0, 1, 2]);   // 0x20 -> "Important First Team Player"
  assert.deepEqual(await run((c) => { c.contractType = 5; }), [0, 1, 2]);    // type 2 = Full Time Contract
});

test('scout rating weights add up to 100 % for perfect players', () => {
  const p = {}; for (const k of Object.keys(require('../src/core/scoutWeights'))) void k;
  const W = require('../src/core/scoutWeights');
  for (const [key, def] of Object.entries(W)) {
    const staff = { Player: { CurrentAbility: 200 } };
    for (const t of def.terms) {
      const tgt = ['Adaptability', 'Ambition', 'Determination', 'Loyality', 'Pressure', 'Professionalism', 'Sportsmanship', 'Temperament'].includes(t.f) ? staff : staff.Player;
      if (t.f !== 'CurrentAbility') tgt[t.f] = t.inv ? 1 : 20;
    }
    const sum = def.terms.reduce((a, t) => a + (((t.inv ? 21 - (staff.Player[t.f] ?? staff[t.f]) : (staff.Player[t.f] ?? staff[t.f] ?? 200)) / t.den) * t.w), 0);
    assert.ok(Math.abs((sum / def.total) * 100 - 100) < 1e-9, key);
  }
});

// ------------------------------------------------------------------ PLS
function fakePlayers(n) {
  return Array.from({ length: n }, (_, i) => ({ ID: 1000 + i, FirstName: { ID: i }, SecondName: { ID: i + 1 }, CommonName: { ID: i + 2 },
    DateOfBirth: { day: 100 + i, year: 1980, leap: i % 2 } }));
}

test('original writer layout', () => {
  const buf = pls.writeOriginal(fakePlayers(3));
  assert.equal(buf.length, 3 * 45 + 0x22d);
  assert.equal(Buffer.from(buf.subarray(6, 21)).toString(), 'CM Scout Search');
  assert.equal(new DataView(buf.buffer).getInt32(0x16f, true), 3);
  assert.equal(buf[0x173 + 44], 0xff);
});

test('applyFix reproduces the embedded constants of CMScout_PLSFixer32.exe', () => {
  const exePath = '/mnt/user-data/uploads/CMScout_PLSFixer32.exe';
  if (!fs.existsSync(exePath)) return; // optional
  const d = fs.readFileSync(exePath);
  const off = 0x4362a3 - 0x436000 + 0x35400;
  const constant = d.subarray(off, off + 186);
  const fixed = pls.applyFix(pls.writeOriginal(fakePlayers(5)), { keepFlag: false });
  assert.deepEqual(Buffer.from(fixed.subarray(fixed.length - 186)), Buffer.from(constant));
});

test('applyFix: documented byte changes', () => {
  const raw = pls.writeOriginal(fakePlayers(4), { interested: false });
  const fx = pls.applyFix(raw, { keepFlag: true });
  assert.equal(fx.length, raw.length);
  assert.deepEqual([...fx.subarray(0, 6)], [0x9e, 0x4a, 0x02, 0x00, 0x01, 0x01]);
  assert.ok(fx.subarray(6, 6 + 0x165).every((b) => b === 0));
  assert.deepEqual([...fx.subarray(0x167 + 4, 0x16f)], [0xfa, 0, 0, 0]);
  for (let i = 0; i < 4; i++) {
    const o = 0x173 + i * 45;
    assert.deepEqual([...fx.subarray(o, o + 24)], [...raw.subarray(o, o + 24)]);         // ids + DOB untouched
    assert.deepEqual([...fx.subarray(o + 24, o + 28)], [0xcd, 0x00, 0xd1, 0x07]);
    assert.ok(fx.subarray(o + 28, o + 44).every((b) => b === 0));
    assert.equal(fx[o + 44], 0xff);
  }
  const tail = fx.length - 186;
  assert.equal(fx[tail + 170], 0);
  // keepFlag keeps the original trailer (non-interested bytes A8 AA)
  assert.deepEqual([...fx.subarray(tail + 5, tail + 7)], [0xa8, 0xaa]);
  // default mode forces the "interested" trailer
  const def = pls.applyFix(raw);
  assert.deepEqual([...def.subarray(def.length - 186 + 5, def.length - 186 + 7)], [0x28, 0xab]);
});

test('applyFix error handling mirrors the exe', () => {
  assert.throws(() => pls.applyFix(new Uint8Array(10)), /File too small/);
  const raw = pls.writeOriginal(fakePlayers(2));
  const bad = Uint8Array.from(raw); bad[0] = 0;
  assert.throws(() => pls.applyFix(bad), /wrong signature/);
  assert.throws(() => pls.applyFix(raw.subarray(0, raw.length - 1).length >= 0x22d ? raw.slice(0, raw.length - 1) : raw), /Unexpected file size/);
  const neg = Uint8Array.from(raw); new DataView(neg.buffer).setUint32(0x16f, 0x80000000, true);
  assert.throws(() => pls.applyFix(neg), /Invalid player count/);
});

test('writeList = original + fix; legacy mode available', () => {
  const pl = fakePlayers(3);
  assert.deepEqual(pls.writeList(pl, { interested: true }), pls.applyFix(pls.writeOriginal(pl, { interested: true }), { keepFlag: true }));
  assert.deepEqual(pls.writeList(pl, { fixForCm0102: false }), pls.writeOriginal(pl));
});

test('writers', () => {
  const cols = [{ id: 1, caption: 'Name' }, { id: 2, caption: 'Age' }];
  const get = (id, s) => String(s[id]);
  const rows = [{ 1: 'Ann', 2: 20 }, { 1: 'Bobby', 2: 5 }];
  assert.equal(core.writers.writeCsv(rows, cols, get), 'Name;Age\r\nAnn;20\r\nBobby;5\r\n');
  const txt = core.writers.writeTxt(rows, cols, get).split('\r\n');
  assert.equal(txt[2], 'Name  | Age |');
  assert.equal(txt[4], 'Ann   | 20  |');
  assert.equal(txt[5], 'Bobby | 5   |');
});

test('text is Windows-1252 (4.0.4): Š š Ž ž ’ read right, and every byte writes back to itself', () => {
  const { decodeCString, encodeWindows1252 } = require('../src/core/format');
  assert.equal(decodeCString(Uint8Array.from([0x8a, 0x75, 0x70, 0x75, 0x74, 0]), 0, 6), 'Šuput');
  assert.equal(decodeCString(Uint8Array.from([0x4f, 0x92, 0x42]), 0, 3), 'O’B');
  const all = Uint8Array.from({ length: 255 }, (_, i) => i + 1);
  assert.deepEqual(encodeWindows1252(decodeCString(all, 0, 255)), all);
  assert.deepEqual(encodeWindows1252('Č'), Uint8Array.from([0x3f]));
});

test('header versions (4.0.5): 2 and 4 are compressed, 1 and 3 stored, others refused', async () => {
  const c = Buffer.from(build({ compressed: true })); c.writeInt32LE(2, 0);
  const d = await core.loadDatabase(new Uint8Array(c), { yieldUI: false });
  assert.equal(d.compressed, true); assert.equal(d.schemaWarning, null);
  const u = Buffer.from(build({ compressed: false })); u.writeInt32LE(1, 0);
  assert.equal((await core.loadDatabase(new Uint8Array(u), { yieldUI: false })).compressed, false);
  u.writeInt32LE(7, 0);
  await assert.rejects(core.loadDatabase(new Uint8Array(u), { yieldUI: false }), /version 7/);
});
