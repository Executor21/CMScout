/*
 * Compare Players (CM Scout 4.9): 2 to 5 players side by side.
 *
 * groups(players, db) gives the lines of the window: [{ title, rows: [{ label, cells: [{ text, best, dim }], data }] }],
 * one cell for each player, in the order of the players. `best` marks the best value of a line. A line has no best when
 *   - the line is not something to be good at (age, value, contract ...),
 *   - all the players have the same value,
 *   - a value is not known: in a database 0 means that the game makes the number at a new game, and a potential of -1 or
 *     -2 is a random one, so nobody can say who is better.
 */
'use strict';
const C = require('./columns');
const F = require('../../lib/cm0102-core/dist/src/scout/cmfunctions');
const S = require('../../lib/cm0102-core/dist/src/scout/scout');
const RR = require('../../lib/cm0102-core/dist/src/scout/roleRating');
const IM = require('../../lib/cm0102-core/dist/src/scout/inmatch');

const MIN = 2, MAX = 5;

// [label, field, on the staff record, lower is better]
const ATTRIBUTES = [
  ['Acceleration', 'Acceleration'], ['Aggression', 'Aggression'], ['Agility', 'Agility'], ['Anticipation', 'Anticipation'], ['Balance', 'Balance'],
  ['Bravery', 'Bravery'], ['Creativity', 'Vision'], ['Crossing', 'Crossing'], ['Decisions', 'Decisions'], ['Determination', 'Determination', true],
  ['Dribbling', 'Dribbling'], ['Finishing', 'Finishing'], ['Flair', 'Flair'], ['Handling', 'Handling'], ['Heading', 'Heading'], ['Influence', 'Leadership'],
  ['Jumping', 'Jumping'], ['Long Shots', 'LongShots'], ['Marking', 'Marking'], ['Off The Ball', 'Movement'], ['Pace', 'PlayerPace'], ['Passing', 'Passing'],
  ['Positioning', 'Positioning'], ['Reflexes', 'Reflexes'], ['Set Pieces', 'FreeKicks'], ['Stamina', 'Stamina'], ['Strength', 'Strength'],
  ['Tackling', 'Tackling'], ['Teamwork', 'Teamwork'], ['Technique', 'Technique'], ['Work Rate', 'WorkRate'], ['Left Foot', 'LeftFoot'], ['Right Foot', 'RightFoot'],
];
const HIDDEN = [
  ['Adaptability', 'Adaptability', true], ['Ambition', 'Ambition', true], ['Consistency', 'Consistency'], ['Corners', 'Corners'], ['Dirtiness', 'Dirtiness', false, true],
  ['Important Matches', 'ImportantMatches'], ['Injury Proneness', 'InjuryProneness', false, true], ['Loyalty', 'Loyality', true], ['Natural Fitness', 'NaturalFitness'],
  ['One On Ones', 'OneOnOnes'], ['Penalties', 'Penalties'], ['Pressure', 'Pressure', true], ['Professionalism', 'Professionalism', true],
  ['Sportsmanship', 'Sportsmanship', true], ['Temperament', 'Temperament', true], ['Throw Ins', 'ThrowIns'], ['Versatility', 'Versatility'],
];
const SCOUT_RATINGS = [['Goalkeeper', 'GKScout'], ['Defender', 'DScout'], ['Defensive Midfielder', 'DMScout'], ['Midfielder', 'MScout'],
  ['Attacking Midfielder', 'AMScout'], ['Wing', 'WScout'], ['Attacker', 'AScout']];

/** One line. cells: [{ text, value, dim }]; value null = not known, undefined = known but out of the comparison (a role he does not play) */
function line(label, cells, lower) {
  const rated = cells.filter((c) => c.value !== undefined).map((c) => c.value);
  let best = null;
  if (rated.length > 1 && !rated.includes(null)) {
    const hi = Math.max(...rated), lo = Math.min(...rated);
    if (hi !== lo) best = lower ? lo : hi;
  }
  return { label, cells: cells.map((c) => ({ text: c.text, best: best !== null && c.value === best, dim: !!c.dim })) };
}

/** @param {object[]} players staff records with a Player  @param {object} db the open saved game or database  @param {{money?:(n:number)=>string}} [o] */
function groups(players, db, o = {}) {
  const gd = db.gameDate, isSave = db.kind === 'save';
  const money = o.money || String;
  for (const s of players) if (!s.Player.scouted) S.scoutPlayer(s);
  const text = (label, get) => line(label, players.map((s) => ({ text: get(s) })));
  const number = (label, get, lower) => line(label, players.map((s) => { const v = get(s); return { text: String(v), value: v > 0 ? v : null }; }), lower);
  const col = (id) => (s) => C.getText(id, s, gd);
  const attrs = (list) => list.map(([label, f, onStaff, lower]) => number(label, (s) => (onStaff ? s[f] : s.Player[f]), lower));

  const general = [
    text('Position', (s) => F.fullPosition(s.Player)),
    { ...text('Nation', col(C.NATION)), data: true },   // data of the game: not a word to translate
    text('Age', (s) => `${F.cmAge(gd, s.DateOfBirth)} (${F.cmDateToString(s.DateOfBirth)})`),
    text('Caps / Goals', (s) => `${s.IntApps} / ${s.IntGoals}`),
  ];
  if (isSave) {
    general.push(
      text('Value', (s) => (s.Contract ? money(s.Value) : '-')),
      text('Wage Per Week', (s) => (s.Contract ? money(s.Contract.Wage) : '-')),
      text('Contract Expires', (s) => (s.Contract ? F.cmDateToString(s.Contract.ContractExpires) : '-')),
      text('Transfer Status', (s) => (s.Contract && F.transferStatusToStr(s.Contract.TransferStatus)) || '-'),
      text('Squad Status', (s) => (s.Contract && F.squadStatusToStr(s.Contract.SquadStatus)) || '-'));
  }
  const ability = [
    number('Current Ability', (s) => s.Player.CurrentAbility),
    number('Potential Ability', (s) => s.Player.PotentialAbility),
    line('Scout Rating', players.map((s) => ({ text: S.scoutRating(s), value: S.scoutRatingDbl(s) }))),
    line('Best Role Rating', players.map((s) => ({ text: RR.bestText(s) || '-', value: RR.bestValue(s) }))),
    number('Home Reputation', (s) => s.Player.HomeReputation),
    number('Current Reputation', (s) => s.Player.CurrentReputation),
    number('World Reputation', (s) => s.Player.WorldReputation),
  ];
  const out = [{ title: 'General', rows: general }, { title: 'Ability', rows: ability }, { title: 'Attributes', rows: attrs(ATTRIBUTES) },
    { title: 'Hidden Attributes', rows: attrs(HIDDEN) },
    // a role he does not play is shown grey, as in the player window, and is not compared
    { title: 'Role Ratings', rows: RR.ROLES.map(([, name], i) => line(name.replace('.M', '. M'), players.map((s) => {
      const r = RR.compute(s);
      return { text: RR.fmt(r.ratings[i]), value: r.eligible[i] ? r.ratings[i] : undefined, dim: !r.eligible[i] };
    }))) },
    { title: 'Scout Ratings', rows: SCOUT_RATINGS.map(([label, f]) => line(label, players.map((s) => ({ text: `${S.fixed2(s.Player[f])} %`, value: Math.round(s.Player[f] * 100) })))) }];
  // the values of the match engine need the stored bytes, which only a saved game has
  if (isSave) {
    out.push({ title: 'In-Match Values', rows: IM.FIELDS.map((f) => line(IM.LABELS[f], players.map((s) => {
      const v = IM.value(s.Player, f, F.cmAge(gd, s.DateOfBirth));
      return { text: IM.fmt(v), value: v === null ? null : Math.round(v * 10) };
    }))) });
  }
  return out;
}

module.exports = { MIN, MAX, groups, line };
