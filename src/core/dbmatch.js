/*
 * Finding the players of a database in a new game made from it (CM Scout 4.2.1).
 *
 * A saved game does not keep the numbers of the database: it holds only the people the new game loaded (the chosen
 * leagues) in a new order, and its name tables are shifted too. A .pls scout list points at players by those numbers,
 * so a list made from a database cannot be written with the database's own numbers. Instead the players are found in
 * the saved game by their name, nation and birth date: the database holds a real birth date for the real players (the
 * day of the year), and only an age for the generated ones (the game makes the date at the new game).
 */
'use strict';
const F = require('../../lib/cm0102-core/dist/src/scout/cmfunctions');

const norm = (s) => (s ? s.Name.toLowerCase() : '');
const key = (s) => `${norm(s.FirstName)}|${norm(s.SecondName)}|${norm(s.CommonName)}`;

/** the database holds a real birth date (a year, not the placeholder year 1900 of a generated player) */
const hasRealDob = (s) => s.DateOfBirth.year >= 1901;

/** does saved-game player t agree with database player s on nation and birth date (day) or age? */
function agrees(s, t, dbDate, saveDate) {
  if (s.Nation !== null && t.Nation !== null && s.Nation.Name !== t.Nation.Name) return false;
  if (hasRealDob(s)) return s.DateOfBirth.day === t.DateOfBirth.day;
  const dbAge = s.YearOfBirth < 1901 ? s.YearOfBirth : F.cmAge(dbDate, s.DateOfBirth);
  return Math.abs(dbAge - F.cmAge(saveDate, t.DateOfBirth)) <= 1;
}

/**
 * @param {object[]} rows staff records of the opened database (players)
 * @param {object} dbDate game date of the database db
 * @param {object} target a loaded saved game (loadDatabase of a .sav)
 * @returns {{found: object[], pairs: object[][], missing: number, ambiguous: number}} the players of the saved game, in the order of rows
 */
function matchToSave(rows, dbDate, target) {
  const index = new Map();
  for (const t of target.staff) {
    if (!t.Player) continue;
    const k = key(t);
    const l = index.get(k);
    if (l) l.push(t); else index.set(k, [t]);
  }
  const found = [], pairs = []; let missing = 0, ambiguous = 0;
  for (const s of rows) {
    const c = (index.get(key(s)) || []).filter((t) => agrees(s, t, dbDate, target.gameDate));
    if (c.length === 1) { found.push(c[0]); pairs.push([s, c[0]]); }
    else if (c.length === 0) missing++;
    else ambiguous++;
  }
  return { found, pairs, missing, ambiguous };
}

module.exports = { matchToSave };
