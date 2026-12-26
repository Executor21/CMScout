'use strict';
// 4.9: every text of the program has its Greek text (what the windows show is checked by test/smoke-i18n.js)
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const EL = require('../src/renderer/lang_el.js');
const { columns: C, roles, search: S, inmatch: IM, cm } = require('../src/core');

const low = new Map(Object.entries(EL.text).map(([k, v]) => [k.toLowerCase(), v]));
function tr(s) {
  const t = low.get(s.toLowerCase()); if (t !== undefined) return t;
  for (const [re, to] of EL.patterns) { const m = re.exec(s); if (m) return typeof to === 'function' ? to(...m.slice(1).map((x) => (x === undefined ? '' : x)), tr) : to.replace(/\$(\d)/g, (_, n) => m[n] ?? ''); }
  return null;
}
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const missing = (list) => [...new Set(list)].filter((x) => x && (tr(x) === null || /undefined|\$\d/.test(tr(x))));

test('menu and file windows', () => {
  const said = [...read('main.js').matchAll(/T\('([^']+)'\)/g)].map((m) => m[1]);
  assert.ok(said.length > 25);
  assert.deepEqual(said.filter((x) => EL.text[x] === undefined), []);
});

test('columns, roles, choices of the search, contracts and positions', () => {
  const positions = [];
  for (let i = 0; i < 256; i++) for (const side of [0, 1, 2, 4, 7]) {
    const v = (b) => (i & b ? 20 : 1);
    positions.push(cm.fullPosition({ Goalkeeper: 1, Sweeper: v(1), Defender: v(2), DefensiveMidfielder: v(4), Midfielder: v(8), AttackingMidfielder: v(16), Attacker: v(32), WingBack: v(64), FreeRole: v(128), RightSide: side & 1 ? 20 : 1, LeftSide: side & 2 ? 20 : 1, Central: side & 4 ? 20 : 1 }));
  }
  assert.deepEqual(missing(positions.filter((x) => /[A-Za-z]/.test(x)).map((x) => x.trim())), []);
  assert.deepEqual(missing([...C.defs.map((d) => d[0]), ...roles.ROLES.flatMap((r) => [r[1], `81.50 (${r[2]})`]), ...roles.ATTRS.map((a) => a[0]), ...IM.FIELDS.map((f) => IM.LABELS[f] + ':'),
    ...S.CONTRACT_OPTIONS, ...S.TRANSFER_STATUS_OPTIONS, ...S.SQUAD_STATUS_OPTIONS, ...S.CONTRACT_TYPE_OPTIONS, ...S.ATTRIBUTES.map((a) => a[1] + ':')]), []);
  const all = [];
  for (let i = 0; i < 256; i++) all.push(cm.contractTypeToStr(i), cm.transferStatusToStr(i), cm.squadStatusToStr(i), cm.squadStatusToLongStr(i));
  assert.deepEqual(missing(all.filter((x) => x !== 'N/A')), []);
});

test('messages with names and numbers in them', () => {
  const list = ['1 Players Found.', '3208 Players Found.', '1 Player In Shortlist.', '4 Players In Shortlist.', 'Shortlist (3)', 'Compare (2)', 'Compare 5 Players', '2 ticked: Kahn, Oliver · Raúl', 'Version 4.9', 'Milan, Reputation: 9000', 'Italy, Reputation: 9000, Manager: Trapattoni, Giovanni',
    'Born 1.6.1970 (Age 31). German.', 'Born 1.6.1970 (Age 31). German (1 cap).', 'Born 1.6.1970 (Age 31). French (75 caps/19 goals).', '£48,000 per week', 'No (At least 3 years since start of contract)', 'On loan from Milan until 30.6.2002', '£500 Goal Bonus', '£500 Clean Sheet Bonus', 'Minimum Fee Release Clause (£5,000)', 'Manager Job Release Clause (£5)', 'Leaving the club under the Bosman ruling on 30.6.2002',
    'Could not read the file: x', 'Could not write the file: x', 'Could not open the database: This folder holds no index.dat, so it is not a CM 01/02 database.', 'Could not open the database: This folder holds no index.dat. Databases found inside it:', 'Not a valid CM 01/02 saved game (x)', 'Not a CM 01/02 database (x)', 'Block a.dat not found in saved game',
    'None of the 5 players is in that saved game, so no list was written.', '4 of 5 players written, for the saved game a.sav.', '1 players are not in that game (leagues not loaded) or could not be told apart, and are left out.', 'This saved game was written by a CM 01/02 Bosman Edition with schema version 2; CM Scout reads version 1. The records may have changed, so some values shown may be wrong.',
    'Database 2001/02.', 'Database 2001/02 \u2014 Bosman Edition knows it as \u201c3.9.68\u201d.', 'CM 01/02 Bosman Edition: can play it, with notes.', 'Championship Manager 01/02: cannot play it as it is.'];
  for (const d of ['.', ' (the data holds the dates of 2001; the game moves them by 25 years, and so does CM Scout).']) list.push(`Dates and ages are those of a new game in 2026/27${d} A database has no contracts, and its ratings are the values the database holds (1-20; 0 = left to the game).`);
  assert.deepEqual(missing(list), []);
  // the notes of a database profile, taken from the library itself with its values filled in
  const src = read('lib/cm0102-core/dist/src/profiles.js');
  const notes = [...src.matchAll(/level: "(?:warn|no)", text: `((?:[^`\\]|\\.)*)`/g)].map((m) => '• ' + m[1].replace(/\$\{((?:[^{}]|\{[^}]*\})*)\}/g, (_, e) => (/season|Text/.test(e) ? '1998/99' : /Year/.test(e) ? '1998' : /length/.test(e) ? '3' : /baseName/.test(e) ? 'my cm.exe' : '"X"')));
  assert.ok(notes.length >= 9, String(notes.length));
  assert.deepEqual(missing(notes), []);
});
