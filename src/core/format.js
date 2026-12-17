/*
 * CM 01/02 saved-game reader (port of the Delphi CMDatabase component by Michael Nygreen).
 *
 * File layout
 *   int32  compressed flag (4 = RLE-compressed)
 *   int32  (ignored)
 *   int32  block count
 *   block[count]  { int32 position, int32 size, char[260] name }   (268 bytes each)
 *
 * Every block is addressed by its *raw* file position. When the file is compressed the data of a
 * block is decoded from that position with a tiny RLE scheme:
 *     byte <= 128 : literal byte
 *     byte  > 128 : run of (byte - 128) copies of the following byte
 * `size` is the size of the block after decompression.
 */
'use strict';

// ---------------------------------------------------------------- record schemas (packed, little endian)
const T = {
  i32: { size: 4 }, u16: { size: 2 }, u8: { size: 1 }, i8: { size: 1 },
  f64: { size: 8 }, bool: { size: 1 }, ptr: { size: 4 }, date: { size: 8 },
};
const str = (n) => ({ str: n, size: n });
const bytes = (n) => ({ bytes: n, size: n });
const ptrs = (n) => ({ ptrs: n, size: 4 * n });

const SHORT = 26, STANDARD = 51;
/** the Bosman Edition schema version whose record layout CM Scout reads */
const SCHEMA_VERSION = 1;

const SCHEMAS = {
  nation: [
    ['ID', 'i32'], ['Name', str(STANDARD)], ['GenderName', str(1)], ['ShortName', str(SHORT)],
    ['GenderShortName', str(1)], ['ThreeLetterName', str(4)], ['Nationality', str(SHORT)],
    ['Continent', 'i32'], ['Region', 'u8'], ['ActualRegion', 'u8'], ['FirstLanguage', 'u8'],
    ['SecondLanguage', 'u8'], ['ThirdLanguage', 'u8'], ['Capital', 'i32'], ['StateOfDevelopment', 'u8'],
    ['GroupMembership', 'u8'], ['NationalStadium', 'i32'], ['GameImportance', 'u8'], ['LeagueStandard', 'u8'],
    ['NumberClubs', 'u16'], ['NumberStaff', 'i32'], ['UpdateDay', 'u16'], ['Reputation', 'u16'],
    ['ForeColour1', 'i32'], ['BackColour1', 'i32'], ['ForeColour2', 'i32'], ['BackColour2', 'i32'],
    ['ForeColour3', 'i32'], ['BackColour3', 'i32'],
    ['FIFACoefficient', 'f64'], ['FIFACoefficient91', 'f64'], ['FIFACoefficient92', 'f64'],
    ['FIFACoefficient93', 'f64'], ['FIFACoefficient94', 'f64'], ['FIFACoefficient95', 'f64'],
    ['FIFACoefficient96', 'f64'], ['UEFACoefficient91', 'f64'], ['UEFACoefficient92', 'f64'],
    ['UEFACoefficient93', 'f64'], ['UEFACoefficient94', 'f64'], ['UEFACoefficient95', 'f64'],
    ['UEFACoefficient96', 'f64'],
    ['Rival1', 'ptr'], ['Rival2', 'ptr'], ['Rival3', 'ptr'],
    ['LeagueSelected', 'u8'], ['ShortlistOffset', 'i32'], ['GamesPlayed', 'u8'],
  ],
  division: [
    ['ID', 'i32'], ['Name', str(STANDARD)], ['GenderName', str(1)], ['ShortName', str(SHORT)],
    ['GenderShortName', str(1)], ['ThreeLetterName', str(4)], ['Scope', 'u8'], ['Selected', 'u8'],
    ['Continent', 'i32'], ['Nation', 'ptr'], ['ForeColour', 'i32'], ['BackColour', 'i32'], ['Reputation', 'u16'],
  ],
  club: [
    ['ID', 'i32'], ['Name', str(STANDARD)], ['GenderName', str(1)], ['ShortName', str(SHORT)],
    ['ShortGenderName', str(1)], ['Nation', 'ptr'], ['Division', 'ptr'], ['LastDivision', 'ptr'],
    ['LastPosition', 'u8'], ['ReserveDivision', 'ptr'], ['ProfessionalStatus', 'u8'], ['Cash', 'i32'],
    ['Stadium', 'i32'], ['OwnStadium', 'u8'], ['ReserveStadium', 'i32'], ['MatchDay', 'u8'],
    ['Attendance', 'i32'], ['MinAttendance', 'i32'], ['MaxAttendance', 'i32'], ['Training', 'u8'],
    ['Reputation', 'u16'], ['PLC', 'u8'],
    ['ForeColour1', 'i32'], ['BackColour1', 'i32'], ['ForeColour2', 'i32'], ['BackColour2', 'i32'],
    ['ForeColour3', 'i32'], ['BackColour3', 'i32'],
    ['FavStaff1', 'ptr'], ['FavStaff2', 'ptr'], ['FavStaff3', 'ptr'],
    ['DisStaff1', 'ptr'], ['DisStaff2', 'ptr'], ['DisStaff3', 'ptr'],
    ['Rival1', 'ptr'], ['Rival2', 'ptr'], ['Rival3', 'ptr'],
    ['Chairman', 'ptr'], ['Directors', ptrs(3)], ['Manager', 'ptr'], ['AssistantManager', 'ptr'],
    ['Squad', ptrs(50)], ['Coaches', ptrs(5)], ['Scouts', ptrs(7)], ['Physios', ptrs(3)],
    ['EuroFlag', 'i32'], ['EuroSeeding', 'u8'], ['TeamSelected', ptrs(20)],
    ['TacticTraining', ptrs(4)], ['TacticSelected', 'i32'], ['HasLinkedClub', 'u8'],
  ],
  name: [['Name', str(STANDARD)], ['ID', 'i32'], ['Nation', 'ptr'], ['Count', 'u8']],
  // The in-memory Delphi record is longer (Scouted/GKScout/...); only the first 70 bytes come from the file.
  player: [
    ['ID', 'i32'], ['SquadNumber', 'u8'], ['CurrentAbility', 'u16'], ['PotentialAbility', 'u16'],
    ['HomeReputation', 'u16'], ['CurrentReputation', 'u16'], ['WorldReputation', 'u16'],
    ...['Goalkeeper', 'Sweeper', 'Defender', 'DefensiveMidfielder', 'Midfielder', 'AttackingMidfielder',
      'Attacker', 'WingBack', 'RightSide', 'LeftSide', 'Central', 'FreeRole'].map((n) => [n, 'i8']),
    ...['Acceleration', 'Aggression', 'Agility', 'Anticipation', 'Balance', 'Bravery', 'Consistency',
      'Corners', 'Crossing', 'Decisions', 'Dirtiness', 'Dribbling', 'Finishing', 'Flair', 'FreeKicks',
      'Handling', 'Heading', 'ImportantMatches', 'InjuryProneness', 'Jumping', 'Leadership', 'LeftFoot',
      'LongShots', 'Marking', 'Movement', 'NaturalFitness', 'OneOnOnes', 'PlayerPace', 'Passing',
      'Penalties', 'Positioning', 'Reflexes', 'RightFoot', 'Stamina', 'Strength', 'Tackling', 'Teamwork',
      'Technique', 'ThrowIns', 'Versatility', 'Vision', 'WorkRate'].map((n) => [n, 'i8']),
    ['PlayerMorale', 'u8'],
  ],
  nonplayer: [
    ['ID', 'i32'], ['CurrentAbility', 'u16'], ['PotentialAbility', 'u16'], ['HomeReputation', 'u16'],
    ['CurrentReputation', 'u16'], ['WorldReputation', 'u16'],
    ...['Attacking', 'Business', 'Coaching', 'CoachingGks', 'CoachingTechnique', 'Directness', 'Discipline',
      'FreeRoles', 'Interference', 'Judgement', 'JudgingPotential', 'ManHandling', 'Marking', 'Motivating',
      'Offside', 'Patience', 'Physiotherapy', 'Pressing', 'Resources', 'Tactics', 'Youngsters'].map((n) => [n, 'u8']),
    ...['Goalkeeper', 'Sweeper', 'Defender', 'DefensiveMidfielder', 'Midfielder', 'AttackingMidfielder',
      'Attacker', 'WingBack'].map((n) => [n, 'i32']),
    ['Formation', 'u8'],
  ],
  // The in-memory record has two extra pointers (Contract, LoanContract) after the 110 bytes of file data.
  staff: [
    ['ID', 'i32'], ['FirstName', 'ptr'], ['SecondName', 'ptr'], ['CommonName', 'ptr'],
    ['DateOfBirth', 'date'], ['YearOfBirth', 'u16'], ['Nation', 'ptr'], ['SecondNation', 'ptr'],
    ['IntApps', 'u8'], ['IntGoals', 'u8'], ['NationalJob', 'ptr'], ['JobForNation', 'u8'],
    ['DateJoinedNation', 'date'], ['DateExpiresNation', 'date'], ['ClubJob', 'ptr'], ['JobForClub', 'u8'],
    ['DateJoinedClub', 'date'], ['DateExpiresClub', 'date'], ['Wage', 'i32'], ['Value', 'i32'],
    ['Adaptability', 'u8'], ['Ambition', 'u8'], ['Determination', 'u8'], ['Loyality', 'u8'],
    ['Pressure', 'u8'], ['Professionalism', 'u8'], ['Sportsmanship', 'u8'], ['Temperament', 'u8'],
    ['PlayingSquad', 'u8'], ['Classification', 'u8'], ['ClubValuation', 'u8'],
    ['Player', 'ptr'], ['StaffPreferences', 'i32'], ['NonPlayer', 'ptr'], ['SquadSelectedFor', 'u8'],
  ],
  contract: [
    ['ID', 'i32'], ['Club', 'ptr'], ['Unknown1', bytes(4)], ['Wage', 'i32'], ['GoalBonus', 'i32'],
    ['AssistBonus', 'i32'], ['CleanSheetBonus', 'i32'], ['NonPromotionRC', 'u8'], ['MinimumFeeRC', 'u8'],
    ['NonPlayingRC', 'u8'], ['RelegationRC', 'u8'], ['ManagerJobRC', 'u8'], ['ReleaseFee', 'i32'],
    ['DateStarted', 'date'], ['ContractExpires', 'date'], ['ContractType', 'u8'], ['Unknown2', bytes(19)],
    ['LeavingOnBosman', 'bool'], ['TransferArrangedFor', 'ptr'], ['TransferStatus', 'u8'], ['SquadStatus', 'u8'],
  ],
};

const SIZES = {
  block: 268, nation: 290, division: 107, club: 581, name: 60,
  player: 70, nonplayer: 68, staff: 110, contract: 80,
};

// Compile each schema into [name, kind, offset, extra] and verify the packed size.
const COMPILED = {};
for (const [rec, fields] of Object.entries(SCHEMAS)) {
  let off = 0;
  COMPILED[rec] = fields.map(([name, t]) => {
    const def = typeof t === 'string' ? { ...T[t], kind: t } : t;
    const f = { name, offset: off, def };
    off += def.size;
    return f;
  });
  const expected = SIZES[rec];
  if (off !== expected) throw new Error(`Schema ${rec}: packed size ${off} != expected ${expected}`);
}

// ---------------------------------------------------------------- low level helpers
// The game's text is Windows-1252, one byte a letter (Bosman Edition schema.json "text_encoding"): 0x8A Š, 0x9A š,
// 0x8E Ž, 0x9E ž, 0x92 ’ ... Up to 4.0.3 CM Scout read it as Latin-1, so those letters showed as control characters.
// The five bytes Windows-1252 leaves undefined stay themselves, so every byte maps to one character and back.
const W1252_HIGH = [
  0x20ac, 0x81, 0x201a, 0x192, 0x201e, 0x2026, 0x2020, 0x2021, 0x2c6, 0x2030, 0x160, 0x2039, 0x152, 0x8d, 0x17d, 0x8f,
  0x90, 0x2018, 0x2019, 0x201c, 0x201d, 0x2022, 0x2013, 0x2014, 0x2dc, 0x2122, 0x161, 0x203a, 0x153, 0x9d, 0x17e, 0x178,
];
const BYTE_CHAR = Array.from({ length: 256 }, (_, b) => String.fromCharCode(b >= 0x80 && b < 0xa0 ? W1252_HIGH[b - 0x80] : b));
const CHAR_BYTE = new Map(BYTE_CHAR.map((c, b) => [c, b]));

function decodeCString(u8, start, len) {
  let end = start;
  const max = start + len;
  while (end < max && u8[end] !== 0) end++;
  let s = '';
  for (let i = start; i < end; i++) s += BYTE_CHAR[u8[i]];
  return s;
}

/** Windows-1252 bytes of a text (for CSV / TXT files that Excel and the game's tools read); unknown letters become '?' */
function encodeWindows1252(s) {
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) { const b = CHAR_BYTE.get(s[i]); out[i] = b === undefined ? 0x3f : b; }
  return out;
}

/** Decoder that mimics TCMCompressedFileStream for one sequential read run. */
class BlockReader {
  constructor(u8, compressed, position) {
    this.u8 = u8;
    this.compressed = compressed;
    this.pos = position;      // raw position
    this.runLeft = 0;         // bytes left in the current run
    this.runValue = 0;
  }
  /** Reads `count` decoded bytes into a new Uint8Array. */
  read(count) {
    const out = new Uint8Array(count);
    if (!this.compressed) {
      out.set(this.u8.subarray(this.pos, this.pos + count));
      this.pos += count;
      return out;
    }
    let n = 0;
    const u8 = this.u8;
    while (n < count) {
      if (this.runLeft > 0) {
        const take = Math.min(this.runLeft, count - n);
        out.fill(this.runValue, n, n + take);
        n += take;
        this.runLeft -= take;
        continue;
      }
      if (this.pos >= u8.length) throw new Error('Unexpected end of file while decompressing');
      const b = u8[this.pos++];
      if (b <= 128) {
        out[n++] = b;
      } else {
        this.runLeft = b - 128;
        this.runValue = u8[this.pos++];
      }
    }
    return out;
  }
  skip(count) { this.read(count); }
}

function readRecord(compiled, u8, base, size) {
  const dv = new DataView(u8.buffer, u8.byteOffset + base, size);
  const rec = {};
  for (const f of compiled) {
    const d = f.def, o = f.offset;
    if (o + d.size > size) break; // field lives only in memory in the Delphi version
    if (d.str !== undefined) rec[f.name] = decodeCString(u8, base + o, d.str);
    else if (d.bytes !== undefined) rec[f.name] = u8.slice(base + o, base + o + d.bytes);
    else if (d.ptrs !== undefined) {
      const arr = new Array(d.ptrs);
      for (let i = 0; i < d.ptrs; i++) arr[i] = dv.getInt32(o + 4 * i, true);
      rec[f.name] = arr;
    } else {
      switch (d.kind) {
        case 'i32': case 'ptr': rec[f.name] = dv.getInt32(o, true); break;
        case 'u16': rec[f.name] = dv.getUint16(o, true); break;
        case 'u8': rec[f.name] = dv.getUint8(o); break;
        case 'i8': rec[f.name] = dv.getInt8(o); break;
        case 'bool': rec[f.name] = dv.getUint8(o) !== 0; break;
        case 'f64': rec[f.name] = dv.getFloat64(o, true); break;
        case 'date': rec[f.name] = { day: dv.getUint16(o, true), year: dv.getUint16(o + 2, true), leap: dv.getInt32(o + 4, true) }; break;
        default: throw new Error('bad kind ' + d.kind);
      }
    }
  }
  return rec;
}

// ---------------------------------------------------------------- attribute conversion (PlayerConvert)
// Attribute "decryption": the save file stores 18 attributes as s8 bytes relative to the player's OWN current ability.
// The game shows them with one formula (cm0102.exe 0x538bc0, 0x543540, 0x544380; Bosman schema.json tables.player.save.ratings):
//   x = 10 + 0.05 * (2 * raw + a),  rating = trunc(clamp((x + 0.1 x^2) / 3 + 0.5, 1, 20))
// a is the current ability, or a tenth of it for some fields:
//   Crossing, Dribbling, Finishing, Marking, Movement, Vision  when the Goalkeeper position rating is 20
//   Handling, Reflexes                                         when the Goalkeeper position rating is below 15
// Everything else (One On Ones and Throw Ins too) always uses the full current ability.
// CM Scout 2.00 - 4.0.1 used CA/12 instead of CA/10, switched at Goalkeeper >= 15 instead of == 20 / < 15, and also scaled
// One On Ones and Throw Ins; that put ~2 % of the shown values (mostly Reflexes of outfield players) one point off.
const RELATIVE = ['Anticipation', 'Crossing', 'Decisions', 'Dribbling', 'Finishing', 'Handling', 'Heading', 'LongShots',
  'Marking', 'Movement', 'OneOnOnes', 'Passing', 'Penalties', 'Positioning', 'Reflexes', 'Tackling', 'ThrowIns', 'Vision'];
const SCALED_WHEN_GK20 = new Set(['Crossing', 'Dribbling', 'Finishing', 'Marking', 'Movement', 'Vision']);
const SCALED_WHEN_GK_BELOW15 = new Set(['Handling', 'Reflexes']);

/** The 1-20 rating the game shows for a relative attribute byte `raw` (s8) with ability term `a`. */
function ratingFromRaw(raw, a) {
  if (raw > 127) raw -= 256;
  const x = 10 + 0.05 * (2 * raw + a);
  const v = (x + 0.1 * x * x) / 3 + 0.5;
  return Math.trunc(Math.min(20, Math.max(1, v)));
}

/** true when field k uses a tenth of the current ability for a player with this Goalkeeper rating */
function isScaled(k, goalkeeper) {
  return (goalkeeper === 20 && SCALED_WHEN_GK20.has(k)) || (goalkeeper < 15 && SCALED_WHEN_GK_BELOW15.has(k));
}

function playerConvert(p) {
  const ca = p.CurrentAbility;
  for (const k of RELATIVE) {
    if (p[k] === undefined) continue;
    p[k] = ratingFromRaw(p[k], isScaled(k, p.Goalkeeper) ? ca * 0.1 : ca);
  }
}

// ---------------------------------------------------------------- database loader
const tick = () => new Promise((r) => setTimeout(r, 0));

/**
 * Loads a saved game.
 * @param {Uint8Array} u8 raw file contents
 * @param {{onStatus?:(s:string)=>void, onProgress?:(p:number)=>void}} [cb]
 */
async function loadDatabase(u8, cb = {}) {
  const status = cb.onStatus || (() => {});
  const progress = cb.onProgress || (() => {});
  const yieldUI = cb.yieldUI !== false;
  const step = async (label) => { status(label); progress(0); if (yieldUI) await tick(); };

  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  // header version: 1 and 3 store the parts as they are, 2 and 4 compress them (Bosman Edition schema.json save.*_versions)
  const version = dv.getInt32(0, true);
  if (![1, 2, 3, 4].includes(version)) throw new Error(`Not a valid CM 01/02 saved game (version ${version})`);
  const compressed = version === 2 || version === 4;
  const blockCount = dv.getInt32(8, true);
  if (blockCount <= 0 || blockCount > 10000) throw new Error('Not a valid CM 01/02 saved game (bad block count)');

  await step('Loading Blocks');
  const blocks = [];
  for (let j = 0; j < blockCount; j++) {
    const base = 12 + j * SIZES.block;
    if (base + SIZES.block > u8.length) throw new Error('Truncated block table');
    blocks.push({
      position: dv.getInt32(base, true),
      size: dv.getInt32(base + 4, true),
      name: decodeCString(u8, base + 8, 260),
    });
  }
  const find = (name) => {
    const b = blocks.find((x) => x.name === name);
    if (!b) throw new Error(`Block ${name} not found in saved game`);
    return b;
  };

  // Bosman Edition (0.8.4 on) writes bosman_schema.dat: its schema_version (+8) changes only when the layout of the
  // records changes. CM Scout reads the layout of version 1; with another version the values may be read wrong.
  let schemaWarning = null;
  const sb = blocks.find((x) => x.name === 'bosman_schema.dat');
  if (sb && sb.size >= 12) {
    const sv = new DataView(new BlockReader(u8, compressed, sb.position).read(12).buffer).getUint32(8, true);
    if (sv !== SCHEMA_VERSION) schemaWarning = `This saved game was written by a CM 01/02 Bosman Edition with schema version ${sv}; CM Scout reads version ${SCHEMA_VERSION}. The records may have changed, so some values shown may be wrong.`;
  }

  // game date lives behind 3944 bytes of general.dat
  const gen = find('general.dat');
  const gr = new BlockReader(u8, compressed, gen.position);
  gr.skip(3944);
  const gd = gr.read(8);
  const gdv = new DataView(gd.buffer);
  const gameDate = { day: gdv.getUint16(0, true), year: gdv.getUint16(2, true), leap: gdv.getInt32(4, true) };

  const readAll = async (blockName, rec, label, post) => {
    await step(label);
    const b = find(blockName);
    const size = SIZES[rec];
    const count = Math.floor(b.size / size);
    const rd = new BlockReader(u8, compressed, b.position);
    const list = new Array(count);
    const comp = COMPILED[rec];
    let lastPct = -1;
    for (let j = 0; j < count; j++) {
      const raw = rd.read(size);
      const r = readRecord(comp, raw, 0, size);
      if (post) post(r, j);
      list[j] = r;
      const pct = Math.round((j / Math.max(count - 1, 1)) * 100);
      if (pct !== lastPct) {
        lastPct = pct; progress(pct);
        if (yieldUI && pct % 10 === 0) await tick();
      }
    }
    return list;
  };

  const ref = (idx, list) => (idx >= 0 && idx < list.length ? list[idx] : null);

  const nations = await readAll('nation.dat', 'nation', 'Loading Nations');
  for (const n of nations) { n.Rival1 = ref(n.Rival1, nations); n.Rival2 = ref(n.Rival2, nations); n.Rival3 = ref(n.Rival3, nations); }

  const divisions = await readAll('club_comp.dat', 'division', 'Loading Divisions');
  for (const d of divisions) d.Nation = ref(d.Nation, nations);

  const clubs = await readAll('club.dat', 'club', 'Loading Clubs');
  for (const c of clubs) {
    c.Nation = ref(c.Nation, nations);
    c.Division = ref(c.Division, divisions);
    c.LastDivision = ref(c.LastDivision, divisions);
    c.ReserveDivision = ref(c.ReserveDivision, divisions);
  }
  for (const c of clubs) { c.Rival1 = ref(c.Rival1, clubs); c.Rival2 = ref(c.Rival2, clubs); c.Rival3 = ref(c.Rival3, clubs); }

  const firstNames = await readAll('first_names.dat', 'name', 'Loading First Names');
  const secondNames = await readAll('second_names.dat', 'name', 'Loading Second Names');
  const commonNames = await readAll('common_names.dat', 'name', 'Loading Common Names');
  for (const list of [firstNames, secondNames, commonNames]) for (const n of list) n.Nation = ref(n.Nation, nations);

  const players = await readAll('player.dat', 'player', 'Loading Players', (p) => { p.scouted = false; });
  for (const p of players) playerConvert(p);
  const nonPlayers = await readAll('nonplayer.dat', 'nonplayer', 'Loading Non Players');

  const staff = await readAll('staff.dat', 'staff', 'Loading Staff', (s, j) => {
    s.index = j;
    s.Contract = null;
    s.LoanContract = null;
  });
  for (const s of staff) {
    s.FirstName = ref(s.FirstName, firstNames);
    s.SecondName = ref(s.SecondName, secondNames);
    s.CommonName = ref(s.CommonName, commonNames);
    s.Nation = ref(s.Nation, nations);
    s.SecondNation = ref(s.SecondNation, nations);
    s.NationalJob = ref(s.NationalJob, nations);
    s.ClubJob = ref(s.ClubJob, clubs);
    s.Player = ref(s.Player, players);
    s.NonPlayer = ref(s.NonPlayer, nonPlayers);
  }
  const STAFF_REFS = ['FavStaff1', 'FavStaff2', 'FavStaff3', 'DisStaff1', 'DisStaff2', 'DisStaff3', 'Chairman', 'Manager', 'AssistantManager'];
  const STAFF_ARRAYS = ['Directors', 'Squad', 'Coaches', 'Scouts', 'Physios', 'TeamSelected'];
  for (const c of clubs) {
    for (const k of STAFF_REFS) c[k] = ref(c[k], staff);
    for (const k of STAFF_ARRAYS) c[k] = c[k].map((i) => ref(i, staff));
  }

  // contracts: 2 ints, then `pre` records of 21 bytes, the count of real contracts may be overridden
  await step('Loading Contracts');
  const cb2 = find('contract.dat');
  const crd = new BlockReader(u8, compressed, cb2.position);
  const hdr = new DataView(crd.read(8).buffer);
  const preCount = hdr.getInt32(0, true);
  let contractCount = hdr.getInt32(4, true);
  let lastPre = null;
  for (let j = 0; j < preCount; j++) lastPre = crd.read(21);
  if (preCount > 0) contractCount = new DataView(lastPre.buffer, lastPre.byteOffset).getInt32(17, true);

  const contracts = [];
  const ccomp = COMPILED.contract;
  for (let j = 0; j < contractCount; j++) {
    const c = readRecord(ccomp, crd.read(SIZES.contract), 0, SIZES.contract);
    c.Club = ref(c.Club, clubs);
    c.TransferArrangedFor = ref(c.TransferArrangedFor, clubs);
    contracts.push(c);
    const st = c.ID >= 0 && c.ID < staff.length ? staff[c.ID] : null;
    if (st) {
      if (st.Contract === null) st.Contract = c;
      else if (st.Contract.Club === st.ClubJob) { st.LoanContract = st.Contract; st.Contract = c; }
      else st.LoanContract = c;
    }
    if (j % 2000 === 0) { progress(Math.round((j / Math.max(contractCount - 1, 1)) * 100)); if (yieldUI) await tick(); }
  }

  progress(100);
  return { compressed, version, schemaWarning, gameDate, blocks, nations, divisions, clubs, firstNames, secondNames, commonNames, players, nonPlayers, staff, contracts };
}

module.exports = { SCHEMA_VERSION, loadDatabase, BlockReader, SCHEMAS, COMPILED, SIZES, readRecord, playerConvert, ratingFromRaw, isScaled, decodeCString, encodeWindows1252 };
