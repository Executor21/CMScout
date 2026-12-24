/*
 * CM Scout's model of a saved game or a database, read through the shared library cm0102-core (4.1.0 on).
 *
 * cm0102-core (lib/cm0102-core, the compiled library) reads the save container, the RLE parts, the records by the
 * field names of the Bosman Edition schema.json, the contracts, the game date and the 1-20 rating rule. This file
 * only turns those tables into the records the rest of CM Scout uses (the names of the Delphi CMDatabase component
 * by Michael Nygreen: Name, ShortName, CurrentAbility, ...), so columns, searches and lists are unchanged.
 *
 * A database (a Data folder of 20 .dat files) loads the same way: its staff are the 157-byte staff_file form (SI
 * data) or the 110-byte form (Update Team databases), its ratings are already 1-20, and it has no contracts. Ages are
 * those of a new game: the dates of the data are for the database profile's year (2001 for nearly every database).
 *
 * SCHEMAS below is CM Scout's view of each record (names and the original packed offsets); test/synth.js builds
 * synthetic saves from it.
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
const SCHEMA_VERSION = 1;   // schema.json version that cm0102-core reads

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

// ---------------------------------------------------------------- the shared library
const core = require('../../lib/cm0102-core/dist/src');
const SCHEMA_JSON = require('../../lib/cm0102-core/schema/schema.json');
let schemaCache = null;
/** schema.json of CM 01/02 Bosman Edition 0.8.10 (the copy that comes with cm0102-core) */
function schema() { return schemaCache || (schemaCache = core.loadSchema(SCHEMA_JSON)); }

/** The text at `start`, at most `len` bytes, up to the first 0 byte (Windows-1252, as the game's files) */
function decodeCString(u8, start, len) { return core.decodeText(u8, start, len); }

/** Windows-1252 bytes of a text (for CSV / TXT files that Excel and the game's tools read); unknown letters become '?' */
function encodeWindows1252(s) {
  const out = [];
  for (const ch of s) { let b; try { b = core.encodeTextBytes(ch); } catch (e) { b = [0x3f]; } out.push(b.length === 1 ? b[0] : 0x3f); }
  return Uint8Array.from(out);
}

// ---------------------------------------------------------------- attribute conversion
// The save stores 18 attributes as s8 bytes relative to the player's own current ability; cm0102-core's playerRating
// gives what the game shows (schema.json tables.player.save.ratings: cm0102.exe 0x538bc0, 0x543540, 0x544380):
//   x = 10 + 0.05 * (2 * raw + a),  rating = trunc(clamp((x + 0.1 x^2) / 3 + 0.5, 1, 20))
// a is the current ability, or a tenth of it for Crossing, Dribbling, Finishing, Marking, Movement, Vision when the
// Goalkeeper rating is 20, and for Handling, Reflexes when it is below 15 (confirmed on the game's screen).
const PLAYER_FIELDS = {
  ID: 'id', SquadNumber: 'unknown_04', CurrentAbility: 'current_ability', PotentialAbility: 'potential_ability',
  HomeReputation: 'home_reputation', CurrentReputation: 'current_reputation', WorldReputation: 'world_reputation',
  Goalkeeper: 'goalkeeper', Sweeper: 'sweeper', Defender: 'defender', DefensiveMidfielder: 'defensive_midfielder',
  Midfielder: 'midfielder', AttackingMidfielder: 'attacking_midfielder', Attacker: 'attacker', WingBack: 'wing_back',
  RightSide: 'right_side', LeftSide: 'left_side', Central: 'centre', FreeRole: 'free_role',
  Acceleration: 'acceleration', Aggression: 'aggression', Agility: 'agility', Anticipation: 'anticipation', Balance: 'balance',
  Bravery: 'bravery', Consistency: 'consistency', Corners: 'corners', Crossing: 'crossing', Decisions: 'decisions',
  Dirtiness: 'dirtiness', Dribbling: 'dribbling', Finishing: 'finishing', Flair: 'flair', FreeKicks: 'free_kicks',
  Handling: 'handling', Heading: 'heading', ImportantMatches: 'important_matches', InjuryProneness: 'injury_proneness',
  Jumping: 'jumping', Leadership: 'leadership', LeftFoot: 'left_foot', LongShots: 'long_shots', Marking: 'marking',
  Movement: 'movement', NaturalFitness: 'natural_fitness', OneOnOnes: 'one_on_ones', PlayerPace: 'pace', Passing: 'passing',
  Penalties: 'penalties', Positioning: 'positioning', Reflexes: 'reflexes', RightFoot: 'right_foot', Stamina: 'stamina',
  Strength: 'strength', Tackling: 'tackling', Teamwork: 'teamwork', Technique: 'technique', ThrowIns: 'throw_ins',
  Versatility: 'versatility', Vision: 'vision', WorkRate: 'work_rate', PlayerMorale: 'unknown_45',
};
const RELATIVE = core.relativeFields(schema()).map((c) => Object.keys(PLAYER_FIELDS).find((k) => PLAYER_FIELDS[k] === c));
require('../../lib/cm0102-core/dist/src/scout/inmatch').setRelative(RELATIVE);

/** The 1-20 rating the game shows for a relative attribute byte `raw` (s8) with ability term `a` */
function ratingFromRaw(raw, a) { return core.ratingFromRaw(schema(), raw > 127 ? raw - 256 : raw, a); }
/** true when field k (CM Scout's name) uses a tenth of the current ability for a player with this Goalkeeper rating */
function isScaled(k, goalkeeper) { return core.isScaled(schema(), PLAYER_FIELDS[k] || k, goalkeeper); }
/** Turns the relative bytes of a player record (as the save holds them) into the 1-20 ratings the game shows */
function playerConvert(p) {
  const ctx = { currentAbility: p.CurrentAbility, goalkeeper: p.Goalkeeper };
  // the relative bytes are what the match engine works from (see inmatch.js): keep them next to the shown ratings
  p.raw = Int8Array.from(RELATIVE, (k) => (p[k] > 127 ? p[k] - 256 : p[k]) | 0);
  for (const k of RELATIVE) {
    if (p[k] === undefined) continue;
    p[k] = core.playerRating(schema(), PLAYER_FIELDS[k], p[k] > 127 ? p[k] - 256 : p[k], ctx);
  }
}

// ---------------------------------------------------------------- CM Scout records from the library's tables
// Each entry: CM Scout's field -> the schema.json field (name, or [name, element]); CM Scout's type then shapes the
// value as CM Scout always read it (u8 / u16 unsigned, i8 signed, one-letter texts, dates with an unsigned day).
const u8v = (v) => v & 0xff, u16v = (v) => v & 0xffff, i8v = (v) => (v << 24) >> 24;
const chr = (v) => (v ? core.decodeText(Uint8Array.of(v), 0, 1) : '');
const asDate = (d) => (d ? { day: d.day & 0xffff, year: d.year, leap: d.leap | 0 } : { day: 0, year: 0, leap: 0 });
/** an i32 kept in four u8 bytes of the schema (still unknown there) */
const i32of = (b) => (b[0] | (b[1] << 8) | (b[2] << 16) | (b[3] << 24));

const NATION = {
  ID: 'id', Name: 'name', GenderName: ['unknown_037', chr], ShortName: 'second_name', GenderShortName: ['unknown_052', chr],
  ThreeLetterName: 'code', Nationality: 'nationality', Continent: 'continent', Region: 'sub_region', ActualRegion: 'region',
  FirstLanguage: 'language_1', SecondLanguage: 'language_2', ThirdLanguage: 'language_3', Capital: 'city',
  StateOfDevelopment: 'state_of_development', GroupMembership: 'eu_membership', NationalStadium: 'stadium',
  GameImportance: 'game_importance', LeagueStandard: 'league_standard', NumberClubs: 'number_of_clubs',
  NumberStaff: 'number_of_staff', UpdateDay: ['unknown_08c', (a) => a[0] | (a[1] << 8)], Reputation: 'reputation',
  ForeColour1: ['colours', 0], BackColour1: ['colours', 1], ForeColour2: ['colours', 2], BackColour2: ['colours', 3],
  ForeColour3: ['colours', 4], BackColour3: ['colours', 5], FIFACoefficient: 'fifa_ranking_points',
  FIFACoefficient91: ['fifa_points_past', 0], FIFACoefficient92: ['fifa_points_past', 1], FIFACoefficient93: ['fifa_points_past', 2],
  FIFACoefficient94: ['fifa_points_past', 3], FIFACoefficient95: ['fifa_points_past', 4], FIFACoefficient96: 'fifa_points_this_year',
  UEFACoefficient91: ['uefa_coefficients', 0], UEFACoefficient92: ['uefa_coefficients', 1], UEFACoefficient93: ['uefa_coefficients', 2],
  UEFACoefficient94: ['uefa_coefficients', 3], UEFACoefficient95: ['uefa_coefficients', 4], UEFACoefficient96: ['uefa_coefficients', 5],
  Rival1: ['rivals', 0], Rival2: ['rivals', 1], Rival3: ['rivals', 2], LeagueSelected: 'league_flags',
  ShortlistOffset: ['unknown_11d_4', i32of], GamesPlayed: 'fifa_matches_this_year',
};
const DIVISION = {
  ID: 'id', Name: 'name', GenderName: ['unknown_37', chr], ShortName: 'short_name', GenderShortName: ['unknown_52', chr],
  ThreeLetterName: [['b53', 'unknown_54'], (a, b) => core.decodeText(Uint8Array.of(a, ...b), 0, 4)],
  Scope: 'b57', Selected: 'b58', Continent: 'continent', Nation: 'nation', ForeColour: ['colours', 0], BackColour: ['colours', 1],
  Reputation: 'level',
};
const CLUB = {
  ID: 'id', Name: 'name', GenderName: ['unknown_037', chr], ShortName: 'short_name', ShortGenderName: ['unknown_052', chr],
  Nation: 'nation', Division: 'division', LastDivision: 'last_division', LastPosition: 'unknown_05f', ReserveDivision: 'comp_060',
  ProfessionalStatus: ['unknown_064', 0], Cash: ['unknown_064', (a) => i32of(a.slice(1))], Stadium: 'stadium',
  OwnStadium: 'unknown_06d', ReserveStadium: 'stadium_06e', MatchDay: 'unknown_072', Attendance: 'unknown_073',
  MinAttendance: 'unknown_077', MaxAttendance: 'unknown_07b', Training: 'unknown_07f', Reputation: 'reputation', PLC: 'unknown_082',
  ForeColour1: ['colours', 0], BackColour1: ['colours', 1], ForeColour2: ['colours', 2], BackColour2: ['colours', 3],
  ForeColour3: ['colours', 4], BackColour3: ['colours', 5],
  FavStaff1: ['staff_09b', 0], FavStaff2: ['staff_09b', 1], FavStaff3: ['staff_09b', 2],
  DisStaff1: ['staff_09b', 3], DisStaff2: ['staff_09b', 4], DisStaff3: ['staff_09b', 5],
  Rival1: ['clubs_0b3', 0], Rival2: ['clubs_0b3', 1], Rival3: ['clubs_0b3', 2],
  Chairman: 'chairman', Directors: 'directors', Manager: 'manager', AssistantManager: 'assistant', Squad: 'squad',
  Coaches: 'coaches', Scouts: 'scouts', Physios: 'physios', EuroFlag: 'unknown_1db', EuroSeeding: 'unknown_1df', TeamSelected: 'team',
  TacticTraining: ['unknown_230', (a) => [0, 1, 2, 3].map((i) => i32of(a.slice(4 * i)))],
  TacticSelected: ['unknown_230', (a) => i32of(a.slice(16))], HasLinkedClub: 'in_league',
};
const NAME = { Name: 'name', ID: 'id', Nation: 'nation_id', Count: 'count' };
const NONPLAYER = {
  ID: 'id', CurrentAbility: 'current_ability', PotentialAbility: 'potential_ability', HomeReputation: 'home_reputation',
  CurrentReputation: 'current_reputation', WorldReputation: 'world_reputation',
  ...Object.fromEntries(['Attacking', 'Business', 'Coaching', 'CoachingGks', 'CoachingTechnique', 'Directness', 'Discipline',
    'FreeRoles', 'Interference', 'Judgement', 'JudgingPotential', 'ManHandling', 'Marking', 'Motivating', 'Offside', 'Patience',
    'Physiotherapy', 'Pressing', 'Resources', 'Tactics', 'Youngsters'].map((n, i) => [n, ['unknown_0e', i]])),
  ...Object.fromEntries(['Goalkeeper', 'Sweeper', 'Defender', 'DefensiveMidfielder', 'Midfielder', 'AttackingMidfielder',
    'Attacker', 'WingBack'].map((n, i) => [n, ['staff', i]])),
  Formation: 'unknown_43',
};
const STAFF = {
  ID: 'id', FirstName: 'first_name', SecondName: 'second_name', CommonName: 'common_name', DateOfBirth: 'born', YearOfBirth: 'age',
  Nation: 'nation', SecondNation: 'nation2', IntApps: 'b22', IntGoals: 'b23', NationalJob: 'national_club', JobForNation: 'national_job',
  DateJoinedNation: 'd29', DateExpiresNation: 'd31', ClubJob: 'club', JobForClub: 'club_job', DateJoinedClub: 'date_joined',
  DateExpiresClub: 'contract_end', Wage: 'wage', Value: 'value', Adaptability: 'adaptability', Ambition: 'ambition',
  Determination: 'determination', Loyality: 'loyalty', Pressure: 'pressure', Professionalism: 'professionalism',
  Sportsmanship: 'sportsmanship', Temperament: 'temperament', PlayingSquad: 'b5e', Classification: 'b5f', ClubValuation: 'b60',
  Player: 'player', StaffPreferences: 'prefs', NonPlayer: 'non_player', SquadSelectedFor: 'b6d',
};
const CONTRACT = {
  ID: 'staff', Club: 'club', Unknown1: ['signing_on_fee', (v) => Uint8Array.of(v & 0xff, (v >> 8) & 0xff, (v >> 16) & 0xff, (v >>> 24) & 0xff)],
  Wage: 'wage', GoalBonus: 'goal_bonus', AssistBonus: 'assist_bonus', CleanSheetBonus: 'clean_sheet_bonus',
  NonPromotionRC: 'clause_non_promotion', MinimumFeeRC: 'clause_minimum_fee', NonPlayingRC: 'clause_non_playing',
  RelegationRC: 'clause_relegation', ManagerJobRC: 'clause_manager_job', ReleaseFee: 'release_clause_fee',
  DateStarted: 'start_date', ContractExpires: 'end_date', ContractType: 'type_and_flags', Unknown2: 54,
  LeavingOnBosman: ['leaving_on_free', (v) => v !== 0], TransferArrangedFor: 'unknown_4a', TransferStatus: 'transfer_status',
  SquadStatus: 'squad_status_and_fluency',
};

/**
 * A reader of CM Scout records of one record kind from a library table. Fields the table does not have (the database
 * form of staff has no prefs) read as 0 or empty, as a zero-filled record would.
 */
function recordReader(table, rec, map) {
  const fields = COMPILED[rec];
  const getters = fields.map((f) => {
    const d = f.def, how = map[f.name];
    let get;
    if (typeof how === 'number') {
      const n = d.bytes; get = (r) => table.rowBytes(r).slice(how, how + n);
    } else if (how !== undefined) {
      const [names, arg] = Array.isArray(how) ? how : [how, undefined];
      const list = Array.isArray(names) ? names : [names];
      if (list.every((n) => table.hasField(n))) {
        if (typeof arg === 'number') get = (r) => table.get(r, list[0], arg);
        else if (typeof arg === 'function') get = (r) => arg(...list.map((n) => table.get(r, n)));
        else get = (r) => table.get(r, list[0]);
      }
    }
    // shape the value as CM Scout's type
    let shape = (v) => v;
    if (d.str !== undefined) shape = (v) => (v === undefined ? '' : v);
    else if (d.ptrs !== undefined) shape = (v) => (Array.isArray(v) ? v : new Array(d.ptrs).fill(-1));
    else if (d.bytes !== undefined) shape = (v) => v || new Uint8Array(d.bytes);
    else if (d.kind === 'u8') shape = (v) => u8v(v || 0);
    else if (d.kind === 'u16') shape = f.name === 'PotentialAbility' ? (v) => (u16v(v || 0) << 16) >> 16 : (v) => u16v(v || 0);
    else if (d.kind === 'i8') shape = (v) => i8v(v || 0);
    else if (d.kind === 'date') shape = asDate;
    else if (d.kind === 'bool') shape = (v) => !!v;
    else shape = (v) => (v === undefined ? 0 : v);
    return [f.name, get, shape];
  });
  return (row) => {
    const o = {};
    for (const [name, get, shape] of getters) o[name] = shape(get ? get(row) : undefined);
    return o;
  };
}

// ---------------------------------------------------------------- loader
const tick = () => new Promise((r) => setTimeout(r, 0));

/** The game's age rule at a new game: the dates of the data are for `year`, and the game counts ages on day 194 */
function newGameDate(year) { return { day: 194, year, leap: 0 }; }

/**
 * Loads a saved game (bytes of a .sav) or a database ({ files: { 'staff.dat': bytes, ... }, dataYear, seasonYear }).
 * dataYear: the year the dates of the data are for; seasonYear: the season a new game on it starts (dates move by the
 * difference, as the game moves them).
 * @param {Uint8Array | {files: Record<string, Uint8Array>, dataYear?: number, seasonYear?: number}} input
 * @param {{onStatus?:(s:string)=>void, onProgress?:(p:number)=>void, yieldUI?:boolean}} [cb]
 */
async function loadDatabase(input, cb = {}) {
  const status = cb.onStatus || (() => {});
  const progress = cb.onProgress || (() => {});
  const yieldUI = cb.yieldUI !== false;
  const step = async (label) => { status(label); progress(0); if (yieldUI) await tick(); };
  const sch = schema();

  let src, kind, gameDate, dataYear = null, shift = 0, schemaWarning = null, compressed = false, version = 0, blocks = [], game = null;
  await step('Loading Blocks');
  if (input instanceof Uint8Array) {
    let save;
    try {
      save = core.SaveGame.open(input, sch, { otherSchemaVersion: 'allow' });
    } catch (e) {
      throw new Error(`Not a valid CM 01/02 saved game (${e.message})`);
    }
    if (save.schemaMismatch) schemaWarning = `This saved game was written by a CM 01/02 Bosman Edition with schema version ${save.savedSchemaVersion}; CM Scout reads version ${sch.schema_version}. The records may have changed, so some values shown may be wrong.`;
    for (const n of ['general.dat', 'nation.dat', 'club_comp.dat', 'club.dat', 'player.dat', 'staff.dat', 'contract.dat'])
      if (!save.container.has(n)) throw new Error(`Block ${n} not found in saved game`);
    src = save; kind = 'save'; gameDate = save.gameDate; compressed = save.container.compressed; version = save.container.version;
    blocks = save.container.realParts().map((p) => ({ name: p.name, size: p.size }));
    game = save.isBosman ? 'bosman' : 'original';
  } else {
    const files = new Map(Object.entries(input.files || {}).map(([k, v]) => [k.toLowerCase(), v]));
    try {
      src = new core.Database({ read: (n) => files.get(n.toLowerCase()) || null }, sch);
    } catch (e) {
      throw new Error(`Not a CM 01/02 database (${e.message})`);
    }
    const bad = src.check();
    if (bad.length) throw new Error(`The database files do not agree with index.dat: ${bad[0].file ? bad[0].file + ': ' : ''}${bad[0].message}`);
    kind = 'database';
    // the game moves the dates of the data to the season at a new game (Bosman, and CM0102Patcher's start year): CM
    // Scout shows them moved too, so a 2026/27 database shows real birth dates and the ages of that season
    dataYear = input.dataYear || 2001;
    shift = (input.seasonYear || dataYear) - dataYear;
    gameDate = newGameDate(dataYear + shift);
  }

  // club and club_comp hold the national sides (nat_club.dat, nation_comp.dat) after the clubs: CM Scout lists clubs only
  // part: 'all' (default), 'first' (the first file: clubs, divisions) or 'rest' (the files after it: the national sides)
  const readAll = async (tableName, rec, map, label, post, part = 'all') => {
    await step(label);
    const t = src.table(tableName);
    const read = recordReader(t, rec, map);
    const from = part === 'rest' ? t.parts[0].rows : 0;
    const to = part === 'first' ? t.parts[0].rows : t.length;
    const n = to - from;
    const list = new Array(n);
    let lastPct = -1;
    for (let j = 0; j < n; j++) {
      const r = read(from + j);
      if (post) post(r, j);
      list[j] = r;
      const pct = Math.round((j / Math.max(n - 1, 1)) * 100);
      if (pct !== lastPct) {
        lastPct = pct; progress(pct);
        if (yieldUI && pct % 10 === 0) await tick();
      }
    }
    return list;
  };

  const ref = (idx, list) => (idx >= 0 && idx < list.length ? list[idx] : null);

  const nations = await readAll('nation', 'nation', NATION, 'Loading Nations');
  for (const n of nations) { n.Rival1 = ref(n.Rival1, nations); n.Rival2 = ref(n.Rival2, nations); n.Rival3 = ref(n.Rival3, nations); }

  const divisions = await readAll('club_comp', 'division', DIVISION, 'Loading Divisions', null, 'first');
  for (const d of divisions) d.Nation = ref(d.Nation, nations);

  const clubs = await readAll('club', 'club', CLUB, 'Loading Clubs', null, 'first');
  // the national sides: the rows after the clubs (nat_club.dat of a database), the senior side of every nation and then
  // its Under 21 side (the same order of nations); staff.national_club indexes the club table, so they start at clubs.length
  const nationalTeams = await readAll('club', 'club', CLUB, 'Loading National Teams', null, 'rest');
  nationalTeams.forEach((t, j) => {
    t.index = j; t.kind = j < nations.length ? 'Senior' : 'U21';
    t.Nation = ref(t.Nation, nations);
    if (t.kind === 'U21') { t.Name += ' U21'; t.ShortName += ' U21'; }
    t.Staff = [];
  });
  for (const c of clubs) {
    c.Nation = ref(c.Nation, nations);
    c.Division = ref(c.Division, divisions);
    c.LastDivision = ref(c.LastDivision, divisions);
    c.ReserveDivision = ref(c.ReserveDivision, divisions);
  }
  for (const c of clubs) { c.Rival1 = ref(c.Rival1, clubs); c.Rival2 = ref(c.Rival2, clubs); c.Rival3 = ref(c.Rival3, clubs); }

  const firstNames = await readAll('first_name', 'name', NAME, 'Loading First Names');
  const secondNames = await readAll('second_name', 'name', NAME, 'Loading Second Names');
  const commonNames = await readAll('common_name', 'name', NAME, 'Loading Common Names');
  for (const list of [firstNames, secondNames, commonNames]) for (const n of list) n.Nation = ref(n.Nation, nations);

  // in a save 18 ratings are relative bytes (s8); a database holds the 1-20 values themselves
  const players = await readAll('player', 'player', PLAYER_MAP, 'Loading Players', (p) => { p.scouted = false; });
  if (kind === 'save') for (const p of players) playerConvert(p);
  const nonPlayers = await readAll('non_player', 'nonplayer', NONPLAYER, 'Loading Non Players');

  const moveDate = (d) => { if (d.year >= 1901) d.year += shift; };
  const staff = await readAll('staff', 'staff', STAFF, 'Loading Staff', (s, j) => {
    if (shift) {
      for (const k of ['DateOfBirth', 'DateJoinedNation', 'DateExpiresNation', 'DateJoinedClub', 'DateExpiresClub']) moveDate(s[k]);
      if (s.YearOfBirth >= 1901) s.YearOfBirth += shift;
    }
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
    // national_club is a row of the club table: a national side, whose nation is the one the job is for
    const nt = s.NationalJob >= clubs.length ? ref(s.NationalJob - clubs.length, nationalTeams) : null;
    s.NationalTeam = nt;
    s.NationalJob = nt ? nt.Nation : null;
    if (nt) nt.Staff.push(s);
    s.ClubJob = ref(s.ClubJob, clubs);
    s.Player = ref(s.Player, players);
    s.NonPlayer = ref(s.NonPlayer, nonPlayers);
  }
  const STAFF_REFS = ['FavStaff1', 'FavStaff2', 'FavStaff3', 'DisStaff1', 'DisStaff2', 'DisStaff3', 'Chairman', 'Manager', 'AssistantManager'];
  const STAFF_ARRAYS = ['Directors', 'Squad', 'Coaches', 'Scouts', 'Physios', 'TeamSelected'];
  for (const c of [...clubs, ...nationalTeams]) {
    for (const k of STAFF_REFS) c[k] = ref(c[k], staff);
    for (const k of STAFF_ARRAYS) c[k] = c[k].map((i) => ref(i, staff));
  }

  // contracts (contract.dat of a save, read through its sections by the library); a database has none
  await step('Loading Contracts');
  const contracts = [];
  if (kind === 'save') {
    const ct = src.contracts();
    const read = recordReader(ct, 'contract', CONTRACT);
    for (let j = 0; j < ct.length; j++) {
      const c = read(j);
      c.Club = ref(c.Club, clubs);
      c.TransferArrangedFor = ref(c.TransferArrangedFor, clubs);
      contracts.push(c);
      const st = c.ID >= 0 && c.ID < staff.length ? staff[c.ID] : null;
      if (st) {
        if (st.Contract === null) st.Contract = c;
        else if (st.Contract.Club === st.ClubJob) { st.LoanContract = st.Contract; st.Contract = c; }
        else st.LoanContract = c;
      }
      if (j % 2000 === 0) { progress(Math.round((j / Math.max(ct.length - 1, 1)) * 100)); if (yieldUI) await tick(); }
    }
  }

  progress(100);
  return { kind, game, dataYear, dateShift: shift, compressed, version, schemaWarning, gameDate, blocks, nations, divisions, clubs, nationalTeams, firstNames, secondNames, commonNames, players, nonPlayers, staff, contracts };
}
const PLAYER_MAP = PLAYER_FIELDS;

module.exports = {
  SCHEMA_VERSION, loadDatabase, SCHEMAS, COMPILED, SIZES, playerConvert, ratingFromRaw, isScaled, decodeCString, encodeWindows1252,
  newGameDate, schema, core, RELATIVE,
};
