'use strict';
// A database for CM Scout (main process): the .dat files of a folder (Data, or a folder of Bosman's Databases) and
// its profile from cm0102-core: its name, the season and the year its dates are for (ages as at a new game), and
// which game can play it.
const fs = require('fs');
const path = require('path');

function readDatabaseFolder(dir) {
  try {
    const node = require('./lib/cm0102-core/dist/src/node');
    if (!fs.readdirSync(dir).some((f) => f.toLowerCase() === 'index.dat')) {
      const inside = node.findDatabases(dir, 2);
      return { error: inside.length ? `This folder holds no index.dat. Databases found inside it:\n${inside.slice(0, 8).map((d) => path.relative(dir, d)).join('\n')}` : 'This folder holds no index.dat, so it is not a CM 01/02 database.', path: dir };
    }
    const p = node.databaseProfile(dir);
    const files = {};
    for (const f of fs.readdirSync(dir)) if (/\.dat$/i.test(f)) files[f] = fs.readFileSync(path.join(dir, f));
    const profile = {
      name: p.name, known: p.known, season: p.season, dataYear: p.dataYear, staffForm: p.staffForm,
      exe: p.exe ? { file: path.basename(p.exe.file), kind: p.exe.info.kind, startYear: p.exe.info.startYear } : null,
      games: p.games,
    };
    return { path: dir, name: path.basename(dir), dir: path.dirname(dir), files, profile };
  } catch (e) {
    return { error: e.message, path: dir };
  }
}

module.exports = { readDatabaseFolder };
