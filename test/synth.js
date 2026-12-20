/* Builds a tiny synthetic CM 01/02 saved game (optionally RLE compressed) for tests. */
'use strict';
const { COMPILED, SIZES } = require('../src/core/format');

function writeRecord(recName, values) {
  const size = SIZES[recName];
  const buf = Buffer.alloc(size);
  for (const f of COMPILED[recName]) {
    if (f.offset + f.def.size > size) break;
    const v = values[f.name];
    if (v === undefined) continue;
    const d = f.def, o = f.offset;
    if (d.str !== undefined) buf.write(v, o, d.str - 1, 'latin1');
    else if (d.ptrs !== undefined) v.forEach((x, i) => buf.writeInt32LE(x, o + 4 * i));
    else switch (d.kind) {
      case 'i32': case 'ptr': buf.writeInt32LE(v, o); break;
      case 'u16': buf.writeUInt16LE(v, o); break;
      case 'u8': buf.writeUInt8(v, o); break;
      case 'i8': buf.writeInt8(v, o); break;
      case 'bool': buf.writeUInt8(v ? 1 : 0, o); break;
      case 'f64': buf.writeDoubleLE(v, o); break;
      case 'date': buf.writeUInt16LE(v.day, o); buf.writeUInt16LE(v.year, o + 2); buf.writeInt32LE(v.leap || 0, o + 4); break;
      default: throw new Error(d.kind);
    }
  }
  return buf;
}

/** RLE encoder matching the decoder: literal bytes <=128, runs as (128+n, value) with n in 1..127 */
function rle(buf) {
  const out = [];
  let i = 0;
  while (i < buf.length) {
    let run = 1;
    while (i + run < buf.length && buf[i + run] === buf[i] && run < 127) run++;
    if (run >= 3 || buf[i] > 128) { out.push(128 + run, buf[i]); i += run; }
    else { out.push(buf[i]); i++; }
  }
  return Buffer.from(out);
}

function build({ compressed }) {
  const D = (day, year) => ({ day, year, leap: 0 });
  const nations = [
    { ID: 0, Name: 'England', ShortName: 'England', Nationality: 'English', GroupMembership: 2, Rival1: -1, Rival2: -1, Rival3: -1 },
    { ID: 1, Name: 'Brazil', ShortName: 'Brazil', Nationality: 'Brazilian', GroupMembership: 0, Rival1: -1, Rival2: -1, Rival3: -1 },
    { ID: 2, Name: 'Greece', ShortName: 'Greece', Nationality: 'Greek', GroupMembership: 2, Rival1: -1, Rival2: -1, Rival3: -1 },
  ];
  const divisions = [{ ID: 0, Name: 'English Premier', ShortName: 'Premier', Nation: 0 }];
  const clubs = [
    { ID: 0, Name: 'Leeds United', ShortName: 'Leeds', Nation: 0, Division: 0, LastDivision: -1, ReserveDivision: -1, Reputation: 8000,
      Rival1: -1, Rival2: -1, Rival3: -1, Squad: [0, 1, ...Array(48).fill(-1)] },
    { ID: 1, Name: 'Iraklis', ShortName: 'Iraklis', Nation: 2, Division: -1, LastDivision: -1, ReserveDivision: -1, Reputation: 3000,
      Rival1: -1, Rival2: -1, Rival3: -1, Squad: [2, ...Array(49).fill(-1)] },
  ];
  const firstNames = [{ Name: 'Aaron', ID: 0, Nation: 0 }, { Name: 'Giorgos', ID: 1, Nation: 2 }, { Name: 'Ronaldo', ID: 2, Nation: 1 }];
  const secondNames = [{ Name: 'Lennon', ID: 0, Nation: 0 }, { Name: 'Papadopoulos', ID: 1, Nation: 2 }, { Name: 'Nazario', ID: 2, Nation: 1 }];
  const commonNames = [{ Name: '', ID: 0, Nation: 0 }, { Name: 'Ronaldo', ID: 1, Nation: 1 }];
  const mkPlayer = (id, over) => ({ ID: id, CurrentAbility: 150, PotentialAbility: 160, HomeReputation: 100, CurrentReputation: 100, WorldReputation: 100,
    Goalkeeper: 1, Sweeper: 1, Defender: 1, DefensiveMidfielder: 1, Midfielder: 1, AttackingMidfielder: 1, Attacker: 1, WingBack: 1,
    RightSide: 1, LeftSide: 1, Central: 1, FreeRole: 1, Acceleration: 10, Aggression: 10, Agility: 10, Anticipation: 10, Balance: 10, Bravery: 10,
    Consistency: 10, Corners: 10, Crossing: 10, Decisions: 10, Dirtiness: 10, Dribbling: 10, Finishing: 10, Flair: 10, FreeKicks: 10, Handling: 10,
    Heading: 10, ImportantMatches: 10, InjuryProneness: 10, Jumping: 10, Leadership: 10, LeftFoot: 10, LongShots: 10, Marking: 10, Movement: 10,
    NaturalFitness: 10, OneOnOnes: 10, PlayerPace: 10, Passing: 10, Penalties: 10, Positioning: 10, Reflexes: 10, RightFoot: 10, Stamina: 10,
    Strength: 10, Tackling: 10, Teamwork: 10, Technique: 10, ThrowIns: 10, Versatility: 10, Vision: 10, WorkRate: 10, PlayerMorale: 50, ...over });
  const players = [
    mkPlayer(0, { Attacker: 18, RightSide: 18, CurrentAbility: 150 }),
    mkPlayer(1, { Attacker: 19, Central: 19, CurrentAbility: 190, PotentialAbility: 195 }),
    mkPlayer(2, { Goalkeeper: 19, CurrentAbility: 120, PotentialAbility: 130 }),
  ];
  const mkStaff = (id, f, s, c, nat, club, dob, extra = {}) => ({ ID: id, FirstName: f, SecondName: s, CommonName: c, DateOfBirth: dob, Nation: nat, SecondNation: -1,
    NationalJob: -1, ClubJob: club, Wage: 5000, Value: 1000000, Adaptability: 12, Ambition: 12, Determination: 12, Loyality: 12, Pressure: 12,
    Professionalism: 12, Sportsmanship: 12, Temperament: 12, Player: id, NonPlayer: -1, DateExpiresClub: D(100, 2004), ...extra });
  const staff = [
    mkStaff(0, 0, 0, 0, 0, 0, D(100, 1979)),
    mkStaff(1, 2, 2, 1, 1, 0, D(40, 1976), { Value: 50000000 }),
    mkStaff(2, 1, 1, 0, 2, 1, D(250, 1980), { IntApps: 12, IntGoals: 3 }),
  ];
  const contracts = staff.map((s, i) => ({ ID: i, Club: s.ClubJob, Wage: 4000 + i, GoalBonus: -1, AssistBonus: -1, CleanSheetBonus: -1,
    ReleaseFee: 0, DateStarted: D(10, 2001), ContractExpires: D(100, 2004), ContractType: 2, TransferArrangedFor: -1, TransferStatus: 0, SquadStatus: 0x20 }));

  const blocks = [];
  const add = (name, buf) => blocks.push({ name, buf });
  const gen = Buffer.alloc(3944 + 8);
  gen.writeUInt16LE(201, 3944); gen.writeUInt16LE(2001, 3946);   // game date 21.7.2001-ish
  add('general.dat', gen);
  add('nation.dat', Buffer.concat(nations.map((r) => writeRecord('nation', r))));
  add('club_comp.dat', Buffer.concat(divisions.map((r) => writeRecord('division', r))));
  add('club.dat', Buffer.concat(clubs.map((r) => writeRecord('club', r))));
  add('first_names.dat', Buffer.concat(firstNames.map((r) => writeRecord('name', r))));
  add('second_names.dat', Buffer.concat(secondNames.map((r) => writeRecord('name', r))));
  add('common_names.dat', Buffer.concat(commonNames.map((r) => writeRecord('name', r))));
  add('player.dat', Buffer.concat(players.map((r) => writeRecord('player', r))));
  add('nonplayer.dat', Buffer.alloc(0));
  // the national sides' parts, empty (a real save always has them)
  add('nation_comp.dat', Buffer.alloc(0));
  add('nat_club.dat', Buffer.alloc(0));
  add('staff.dat', Buffer.concat(staff.map((r) => writeRecord('staff', r))));
  const cHead = Buffer.alloc(8); cHead.writeInt32LE(0, 0); cHead.writeInt32LE(contracts.length, 4);
  // then the sections after the contracts, empty: decision dates (u32 count), current decision (u32), offers and held
  // offers (u16 counts)
  add('contract.dat', Buffer.concat([cHead, ...contracts.map((r) => writeRecord('contract', r)), Buffer.alloc(12)]));

  // the game's header: 12 bytes and room for 1000 part entries (268,012 bytes), as every real save has
  const hdr = Buffer.alloc(12 + 1000 * SIZES.block);
  hdr.writeInt32LE(compressed ? 4 : 3, 0); hdr.writeInt32LE(blocks.length, 8);
  let pos = hdr.length;
  const payloads = [];
  blocks.forEach((b, i) => {
    const data = compressed ? rle(b.buf) : b.buf;
    const o = 12 + i * SIZES.block;
    hdr.writeInt32LE(pos, o); hdr.writeInt32LE(b.buf.length, o + 4); hdr.write(b.name, o + 8, 'latin1');
    payloads.push(data); pos += data.length;
  });
  return Buffer.concat([hdr, ...payloads, Buffer.alloc(64)]);
}

module.exports = { build, rle, writeRecord };
