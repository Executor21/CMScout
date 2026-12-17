"use strict";
var CM = (() => {
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __commonJS = (cb, mod) => function __require() {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  };

  // src/core/format.js
  var require_format = __commonJS({
    "src/core/format.js"(exports, module) {
      "use strict";
      var T = {
        i32: { size: 4 },
        u16: { size: 2 },
        u8: { size: 1 },
        i8: { size: 1 },
        f64: { size: 8 },
        bool: { size: 1 },
        ptr: { size: 4 },
        date: { size: 8 }
      };
      var str = (n) => ({ str: n, size: n });
      var bytes = (n) => ({ bytes: n, size: n });
      var ptrs = (n) => ({ ptrs: n, size: 4 * n });
      var SHORT = 26;
      var STANDARD = 51;
      var SCHEMA_VERSION = 1;
      var SCHEMAS = {
        nation: [
          ["ID", "i32"],
          ["Name", str(STANDARD)],
          ["GenderName", str(1)],
          ["ShortName", str(SHORT)],
          ["GenderShortName", str(1)],
          ["ThreeLetterName", str(4)],
          ["Nationality", str(SHORT)],
          ["Continent", "i32"],
          ["Region", "u8"],
          ["ActualRegion", "u8"],
          ["FirstLanguage", "u8"],
          ["SecondLanguage", "u8"],
          ["ThirdLanguage", "u8"],
          ["Capital", "i32"],
          ["StateOfDevelopment", "u8"],
          ["GroupMembership", "u8"],
          ["NationalStadium", "i32"],
          ["GameImportance", "u8"],
          ["LeagueStandard", "u8"],
          ["NumberClubs", "u16"],
          ["NumberStaff", "i32"],
          ["UpdateDay", "u16"],
          ["Reputation", "u16"],
          ["ForeColour1", "i32"],
          ["BackColour1", "i32"],
          ["ForeColour2", "i32"],
          ["BackColour2", "i32"],
          ["ForeColour3", "i32"],
          ["BackColour3", "i32"],
          ["FIFACoefficient", "f64"],
          ["FIFACoefficient91", "f64"],
          ["FIFACoefficient92", "f64"],
          ["FIFACoefficient93", "f64"],
          ["FIFACoefficient94", "f64"],
          ["FIFACoefficient95", "f64"],
          ["FIFACoefficient96", "f64"],
          ["UEFACoefficient91", "f64"],
          ["UEFACoefficient92", "f64"],
          ["UEFACoefficient93", "f64"],
          ["UEFACoefficient94", "f64"],
          ["UEFACoefficient95", "f64"],
          ["UEFACoefficient96", "f64"],
          ["Rival1", "ptr"],
          ["Rival2", "ptr"],
          ["Rival3", "ptr"],
          ["LeagueSelected", "u8"],
          ["ShortlistOffset", "i32"],
          ["GamesPlayed", "u8"]
        ],
        division: [
          ["ID", "i32"],
          ["Name", str(STANDARD)],
          ["GenderName", str(1)],
          ["ShortName", str(SHORT)],
          ["GenderShortName", str(1)],
          ["ThreeLetterName", str(4)],
          ["Scope", "u8"],
          ["Selected", "u8"],
          ["Continent", "i32"],
          ["Nation", "ptr"],
          ["ForeColour", "i32"],
          ["BackColour", "i32"],
          ["Reputation", "u16"]
        ],
        club: [
          ["ID", "i32"],
          ["Name", str(STANDARD)],
          ["GenderName", str(1)],
          ["ShortName", str(SHORT)],
          ["ShortGenderName", str(1)],
          ["Nation", "ptr"],
          ["Division", "ptr"],
          ["LastDivision", "ptr"],
          ["LastPosition", "u8"],
          ["ReserveDivision", "ptr"],
          ["ProfessionalStatus", "u8"],
          ["Cash", "i32"],
          ["Stadium", "i32"],
          ["OwnStadium", "u8"],
          ["ReserveStadium", "i32"],
          ["MatchDay", "u8"],
          ["Attendance", "i32"],
          ["MinAttendance", "i32"],
          ["MaxAttendance", "i32"],
          ["Training", "u8"],
          ["Reputation", "u16"],
          ["PLC", "u8"],
          ["ForeColour1", "i32"],
          ["BackColour1", "i32"],
          ["ForeColour2", "i32"],
          ["BackColour2", "i32"],
          ["ForeColour3", "i32"],
          ["BackColour3", "i32"],
          ["FavStaff1", "ptr"],
          ["FavStaff2", "ptr"],
          ["FavStaff3", "ptr"],
          ["DisStaff1", "ptr"],
          ["DisStaff2", "ptr"],
          ["DisStaff3", "ptr"],
          ["Rival1", "ptr"],
          ["Rival2", "ptr"],
          ["Rival3", "ptr"],
          ["Chairman", "ptr"],
          ["Directors", ptrs(3)],
          ["Manager", "ptr"],
          ["AssistantManager", "ptr"],
          ["Squad", ptrs(50)],
          ["Coaches", ptrs(5)],
          ["Scouts", ptrs(7)],
          ["Physios", ptrs(3)],
          ["EuroFlag", "i32"],
          ["EuroSeeding", "u8"],
          ["TeamSelected", ptrs(20)],
          ["TacticTraining", ptrs(4)],
          ["TacticSelected", "i32"],
          ["HasLinkedClub", "u8"]
        ],
        name: [["Name", str(STANDARD)], ["ID", "i32"], ["Nation", "ptr"], ["Count", "u8"]],
        // The in-memory Delphi record is longer (Scouted/GKScout/...); only the first 70 bytes come from the file.
        player: [
          ["ID", "i32"],
          ["SquadNumber", "u8"],
          ["CurrentAbility", "u16"],
          ["PotentialAbility", "u16"],
          ["HomeReputation", "u16"],
          ["CurrentReputation", "u16"],
          ["WorldReputation", "u16"],
          ...[
            "Goalkeeper",
            "Sweeper",
            "Defender",
            "DefensiveMidfielder",
            "Midfielder",
            "AttackingMidfielder",
            "Attacker",
            "WingBack",
            "RightSide",
            "LeftSide",
            "Central",
            "FreeRole"
          ].map((n) => [n, "i8"]),
          ...[
            "Acceleration",
            "Aggression",
            "Agility",
            "Anticipation",
            "Balance",
            "Bravery",
            "Consistency",
            "Corners",
            "Crossing",
            "Decisions",
            "Dirtiness",
            "Dribbling",
            "Finishing",
            "Flair",
            "FreeKicks",
            "Handling",
            "Heading",
            "ImportantMatches",
            "InjuryProneness",
            "Jumping",
            "Leadership",
            "LeftFoot",
            "LongShots",
            "Marking",
            "Movement",
            "NaturalFitness",
            "OneOnOnes",
            "PlayerPace",
            "Passing",
            "Penalties",
            "Positioning",
            "Reflexes",
            "RightFoot",
            "Stamina",
            "Strength",
            "Tackling",
            "Teamwork",
            "Technique",
            "ThrowIns",
            "Versatility",
            "Vision",
            "WorkRate"
          ].map((n) => [n, "i8"]),
          ["PlayerMorale", "u8"]
        ],
        nonplayer: [
          ["ID", "i32"],
          ["CurrentAbility", "u16"],
          ["PotentialAbility", "u16"],
          ["HomeReputation", "u16"],
          ["CurrentReputation", "u16"],
          ["WorldReputation", "u16"],
          ...[
            "Attacking",
            "Business",
            "Coaching",
            "CoachingGks",
            "CoachingTechnique",
            "Directness",
            "Discipline",
            "FreeRoles",
            "Interference",
            "Judgement",
            "JudgingPotential",
            "ManHandling",
            "Marking",
            "Motivating",
            "Offside",
            "Patience",
            "Physiotherapy",
            "Pressing",
            "Resources",
            "Tactics",
            "Youngsters"
          ].map((n) => [n, "u8"]),
          ...[
            "Goalkeeper",
            "Sweeper",
            "Defender",
            "DefensiveMidfielder",
            "Midfielder",
            "AttackingMidfielder",
            "Attacker",
            "WingBack"
          ].map((n) => [n, "i32"]),
          ["Formation", "u8"]
        ],
        // The in-memory record has two extra pointers (Contract, LoanContract) after the 110 bytes of file data.
        staff: [
          ["ID", "i32"],
          ["FirstName", "ptr"],
          ["SecondName", "ptr"],
          ["CommonName", "ptr"],
          ["DateOfBirth", "date"],
          ["YearOfBirth", "u16"],
          ["Nation", "ptr"],
          ["SecondNation", "ptr"],
          ["IntApps", "u8"],
          ["IntGoals", "u8"],
          ["NationalJob", "ptr"],
          ["JobForNation", "u8"],
          ["DateJoinedNation", "date"],
          ["DateExpiresNation", "date"],
          ["ClubJob", "ptr"],
          ["JobForClub", "u8"],
          ["DateJoinedClub", "date"],
          ["DateExpiresClub", "date"],
          ["Wage", "i32"],
          ["Value", "i32"],
          ["Adaptability", "u8"],
          ["Ambition", "u8"],
          ["Determination", "u8"],
          ["Loyality", "u8"],
          ["Pressure", "u8"],
          ["Professionalism", "u8"],
          ["Sportsmanship", "u8"],
          ["Temperament", "u8"],
          ["PlayingSquad", "u8"],
          ["Classification", "u8"],
          ["ClubValuation", "u8"],
          ["Player", "ptr"],
          ["StaffPreferences", "i32"],
          ["NonPlayer", "ptr"],
          ["SquadSelectedFor", "u8"]
        ],
        contract: [
          ["ID", "i32"],
          ["Club", "ptr"],
          ["Unknown1", bytes(4)],
          ["Wage", "i32"],
          ["GoalBonus", "i32"],
          ["AssistBonus", "i32"],
          ["CleanSheetBonus", "i32"],
          ["NonPromotionRC", "u8"],
          ["MinimumFeeRC", "u8"],
          ["NonPlayingRC", "u8"],
          ["RelegationRC", "u8"],
          ["ManagerJobRC", "u8"],
          ["ReleaseFee", "i32"],
          ["DateStarted", "date"],
          ["ContractExpires", "date"],
          ["ContractType", "u8"],
          ["Unknown2", bytes(19)],
          ["LeavingOnBosman", "bool"],
          ["TransferArrangedFor", "ptr"],
          ["TransferStatus", "u8"],
          ["SquadStatus", "u8"]
        ]
      };
      var SIZES = {
        block: 268,
        nation: 290,
        division: 107,
        club: 581,
        name: 60,
        player: 70,
        nonplayer: 68,
        staff: 110,
        contract: 80
      };
      var COMPILED = {};
      for (const [rec, fields] of Object.entries(SCHEMAS)) {
        let off = 0;
        COMPILED[rec] = fields.map(([name, t]) => {
          const def = typeof t === "string" ? { ...T[t], kind: t } : t;
          const f = { name, offset: off, def };
          off += def.size;
          return f;
        });
        const expected = SIZES[rec];
        if (off !== expected) throw new Error(`Schema ${rec}: packed size ${off} != expected ${expected}`);
      }
      var W1252_HIGH = [
        8364,
        129,
        8218,
        402,
        8222,
        8230,
        8224,
        8225,
        710,
        8240,
        352,
        8249,
        338,
        141,
        381,
        143,
        144,
        8216,
        8217,
        8220,
        8221,
        8226,
        8211,
        8212,
        732,
        8482,
        353,
        8250,
        339,
        157,
        382,
        376
      ];
      var BYTE_CHAR = Array.from({ length: 256 }, (_, b) => String.fromCharCode(b >= 128 && b < 160 ? W1252_HIGH[b - 128] : b));
      var CHAR_BYTE = new Map(BYTE_CHAR.map((c, b) => [c, b]));
      function decodeCString(u8, start, len) {
        let end = start;
        const max = start + len;
        while (end < max && u8[end] !== 0) end++;
        let s = "";
        for (let i = start; i < end; i++) s += BYTE_CHAR[u8[i]];
        return s;
      }
      function encodeWindows1252(s) {
        const out = new Uint8Array(s.length);
        for (let i = 0; i < s.length; i++) {
          const b = CHAR_BYTE.get(s[i]);
          out[i] = b === void 0 ? 63 : b;
        }
        return out;
      }
      var BlockReader = class {
        constructor(u8, compressed, position) {
          this.u8 = u8;
          this.compressed = compressed;
          this.pos = position;
          this.runLeft = 0;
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
            if (this.pos >= u8.length) throw new Error("Unexpected end of file while decompressing");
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
        skip(count) {
          this.read(count);
        }
      };
      function readRecord(compiled, u8, base, size) {
        const dv = new DataView(u8.buffer, u8.byteOffset + base, size);
        const rec = {};
        for (const f of compiled) {
          const d = f.def, o = f.offset;
          if (o + d.size > size) break;
          if (d.str !== void 0) rec[f.name] = decodeCString(u8, base + o, d.str);
          else if (d.bytes !== void 0) rec[f.name] = u8.slice(base + o, base + o + d.bytes);
          else if (d.ptrs !== void 0) {
            const arr = new Array(d.ptrs);
            for (let i = 0; i < d.ptrs; i++) arr[i] = dv.getInt32(o + 4 * i, true);
            rec[f.name] = arr;
          } else {
            switch (d.kind) {
              case "i32":
              case "ptr":
                rec[f.name] = dv.getInt32(o, true);
                break;
              case "u16":
                rec[f.name] = dv.getUint16(o, true);
                break;
              case "u8":
                rec[f.name] = dv.getUint8(o);
                break;
              case "i8":
                rec[f.name] = dv.getInt8(o);
                break;
              case "bool":
                rec[f.name] = dv.getUint8(o) !== 0;
                break;
              case "f64":
                rec[f.name] = dv.getFloat64(o, true);
                break;
              case "date":
                rec[f.name] = { day: dv.getUint16(o, true), year: dv.getUint16(o + 2, true), leap: dv.getInt32(o + 4, true) };
                break;
              default:
                throw new Error("bad kind " + d.kind);
            }
          }
        }
        return rec;
      }
      var RELATIVE = [
        "Anticipation",
        "Crossing",
        "Decisions",
        "Dribbling",
        "Finishing",
        "Handling",
        "Heading",
        "LongShots",
        "Marking",
        "Movement",
        "OneOnOnes",
        "Passing",
        "Penalties",
        "Positioning",
        "Reflexes",
        "Tackling",
        "ThrowIns",
        "Vision"
      ];
      var SCALED_WHEN_GK20 = /* @__PURE__ */ new Set(["Crossing", "Dribbling", "Finishing", "Marking", "Movement", "Vision"]);
      var SCALED_WHEN_GK_BELOW15 = /* @__PURE__ */ new Set(["Handling", "Reflexes"]);
      function ratingFromRaw(raw, a) {
        if (raw > 127) raw -= 256;
        const x = 10 + 0.05 * (2 * raw + a);
        const v = (x + 0.1 * x * x) / 3 + 0.5;
        return Math.trunc(Math.min(20, Math.max(1, v)));
      }
      function isScaled(k, goalkeeper) {
        return goalkeeper === 20 && SCALED_WHEN_GK20.has(k) || goalkeeper < 15 && SCALED_WHEN_GK_BELOW15.has(k);
      }
      function playerConvert(p) {
        const ca = p.CurrentAbility;
        for (const k of RELATIVE) {
          if (p[k] === void 0) continue;
          p[k] = ratingFromRaw(p[k], isScaled(k, p.Goalkeeper) ? ca * 0.1 : ca);
        }
      }
      var tick = () => new Promise((r) => setTimeout(r, 0));
      async function loadDatabase(u8, cb = {}) {
        const status = cb.onStatus || (() => {
        });
        const progress = cb.onProgress || (() => {
        });
        const yieldUI = cb.yieldUI !== false;
        const step = async (label) => {
          status(label);
          progress(0);
          if (yieldUI) await tick();
        };
        const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
        const version = dv.getInt32(0, true);
        if (![1, 2, 3, 4].includes(version)) throw new Error(`Not a valid CM 01/02 saved game (version ${version})`);
        const compressed = version === 2 || version === 4;
        const blockCount = dv.getInt32(8, true);
        if (blockCount <= 0 || blockCount > 1e4) throw new Error("Not a valid CM 01/02 saved game (bad block count)");
        await step("Loading Blocks");
        const blocks = [];
        for (let j = 0; j < blockCount; j++) {
          const base = 12 + j * SIZES.block;
          if (base + SIZES.block > u8.length) throw new Error("Truncated block table");
          blocks.push({
            position: dv.getInt32(base, true),
            size: dv.getInt32(base + 4, true),
            name: decodeCString(u8, base + 8, 260)
          });
        }
        const find = (name) => {
          const b = blocks.find((x) => x.name === name);
          if (!b) throw new Error(`Block ${name} not found in saved game`);
          return b;
        };
        let schemaWarning = null;
        const sb = blocks.find((x) => x.name === "bosman_schema.dat");
        if (sb && sb.size >= 12) {
          const sv = new DataView(new BlockReader(u8, compressed, sb.position).read(12).buffer).getUint32(8, true);
          if (sv !== SCHEMA_VERSION) schemaWarning = `This saved game was written by a CM 01/02 Bosman Edition with schema version ${sv}; CM Scout reads version ${SCHEMA_VERSION}. The records may have changed, so some values shown may be wrong.`;
        }
        const gen = find("general.dat");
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
            const pct = Math.round(j / Math.max(count - 1, 1) * 100);
            if (pct !== lastPct) {
              lastPct = pct;
              progress(pct);
              if (yieldUI && pct % 10 === 0) await tick();
            }
          }
          return list;
        };
        const ref = (idx, list) => idx >= 0 && idx < list.length ? list[idx] : null;
        const nations = await readAll("nation.dat", "nation", "Loading Nations");
        for (const n of nations) {
          n.Rival1 = ref(n.Rival1, nations);
          n.Rival2 = ref(n.Rival2, nations);
          n.Rival3 = ref(n.Rival3, nations);
        }
        const divisions = await readAll("club_comp.dat", "division", "Loading Divisions");
        for (const d of divisions) d.Nation = ref(d.Nation, nations);
        const clubs = await readAll("club.dat", "club", "Loading Clubs");
        for (const c of clubs) {
          c.Nation = ref(c.Nation, nations);
          c.Division = ref(c.Division, divisions);
          c.LastDivision = ref(c.LastDivision, divisions);
          c.ReserveDivision = ref(c.ReserveDivision, divisions);
        }
        for (const c of clubs) {
          c.Rival1 = ref(c.Rival1, clubs);
          c.Rival2 = ref(c.Rival2, clubs);
          c.Rival3 = ref(c.Rival3, clubs);
        }
        const firstNames = await readAll("first_names.dat", "name", "Loading First Names");
        const secondNames = await readAll("second_names.dat", "name", "Loading Second Names");
        const commonNames = await readAll("common_names.dat", "name", "Loading Common Names");
        for (const list of [firstNames, secondNames, commonNames]) for (const n of list) n.Nation = ref(n.Nation, nations);
        const players = await readAll("player.dat", "player", "Loading Players", (p) => {
          p.scouted = false;
        });
        for (const p of players) playerConvert(p);
        const nonPlayers = await readAll("nonplayer.dat", "nonplayer", "Loading Non Players");
        const staff = await readAll("staff.dat", "staff", "Loading Staff", (s, j) => {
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
        const STAFF_REFS = ["FavStaff1", "FavStaff2", "FavStaff3", "DisStaff1", "DisStaff2", "DisStaff3", "Chairman", "Manager", "AssistantManager"];
        const STAFF_ARRAYS = ["Directors", "Squad", "Coaches", "Scouts", "Physios", "TeamSelected"];
        for (const c of clubs) {
          for (const k of STAFF_REFS) c[k] = ref(c[k], staff);
          for (const k of STAFF_ARRAYS) c[k] = c[k].map((i) => ref(i, staff));
        }
        await step("Loading Contracts");
        const cb2 = find("contract.dat");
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
            else if (st.Contract.Club === st.ClubJob) {
              st.LoanContract = st.Contract;
              st.Contract = c;
            } else st.LoanContract = c;
          }
          if (j % 2e3 === 0) {
            progress(Math.round(j / Math.max(contractCount - 1, 1) * 100));
            if (yieldUI) await tick();
          }
        }
        progress(100);
        return { compressed, version, schemaWarning, gameDate, blocks, nations, divisions, clubs, firstNames, secondNames, commonNames, players, nonPlayers, staff, contracts };
      }
      module.exports = { SCHEMA_VERSION, loadDatabase, BlockReader, SCHEMAS, COMPILED, SIZES, readRecord, playerConvert, ratingFromRaw, isScaled, decodeCString, encodeWindows1252 };
    }
  });

  // src/core/cmfunctions.js
  var require_cmfunctions = __commonJS({
    "src/core/cmfunctions.js"(exports, module) {
      "use strict";
      var DELPHI_EPOCH = Date.UTC(1899, 11, 30);
      function cmDateToString(d) {
        let days = 2 + d.day;
        if (d.leap === 1) days -= 1;
        const dt = new Date(DELPHI_EPOCH + days * 864e5);
        return `${dt.getUTCDate()}.${dt.getUTCMonth() + 1}.${d.year}`;
      }
      function cmAge(today, born) {
        let r = today.year - born.year & 255;
        if (today.day < born.day) r = r - 1 & 255;
        return r;
      }
      function shortPosition(p) {
        let r = "";
        const add = (s) => {
          r = r ? `${r}/${s}` : s;
        };
        if (p.Goalkeeper > 14) r = "GK";
        if (p.Sweeper > 14) add("SW");
        if (p.Defender > 14) add("D");
        if (p.DefensiveMidfielder > 14) add("DM");
        if (p.Midfielder > 14 && p.DefensiveMidfielder <= 14 && p.AttackingMidfielder <= 14) add("M");
        if (p.AttackingMidfielder > 14 && p.DefensiveMidfielder <= 14 && (p.Attacker <= 14 || p.Attacker > 14 && p.Midfielder > 14) || p.WingBack > 14 && p.DefensiveMidfielder <= 14 && (p.Attacker <= 14 || p.Attacker > 14 && p.Midfielder > 14)) add("AM");
        if (p.Attacker > 14) {
          if (p.AttackingMidfielder > 14 || p.LeftSide > 14 || p.RightSide > 14 || p.FreeRole > 14) add("F");
          else add("S");
        }
        if (p.Goalkeeper < 15) {
          let sites = "";
          if (p.RightSide > 14) sites = "R";
          if (p.LeftSide > 14) sites += "L";
          if (p.Central > 14) sites += "C";
          r = `${r} ${sites}`;
        }
        return r;
      }
      function fullPosition(p) {
        let r = "";
        const add = (s) => {
          r = r ? `${r}/${s}` : s;
        };
        if (p.Goalkeeper > 14) r = "Goalkeeper";
        if (p.Sweeper > 14) add("Sweeper");
        if (p.Defender > 14) add("Defender");
        if (p.DefensiveMidfielder > 14) add("Defensive Midfielder");
        if (p.Midfielder > 14 && p.DefensiveMidfielder <= 14 && p.AttackingMidfielder <= 14) add("Midfielder");
        if (p.AttackingMidfielder > 14 && p.DefensiveMidfielder <= 14 && (p.Attacker <= 14 || p.Attacker > 14 && p.Midfielder > 14) || p.WingBack > 14 && p.DefensiveMidfielder <= 14 && (p.Attacker <= 14 || p.Attacker > 14 && p.Midfielder > 14)) add("Attacking Midfielder");
        if (p.Attacker > 14) {
          if (p.AttackingMidfielder > 14 || p.LeftSide > 14 || p.RightSide > 14 || p.FreeRole > 14) add("Forward");
          else add("Striker");
        }
        if (p.Goalkeeper < 15) {
          const sides = [];
          if (p.RightSide > 14) sides.push("Right");
          if (p.LeftSide > 14) sides.push("Left");
          if (p.Central > 14) sides.push("Central");
          r += ` (${sides.join("/")})`;
        }
        return r;
      }
      function contractTypeToStr(t) {
        const part = (t & 128) !== 0;
        const base = t & 63;
        const prefix = part ? "Part Time" : "Full Time";
        if (base === 0) return "Invalid";
        if (base === 1) return `${prefix} Monthly Contract`;
        if (base === 2) return `${prefix} Contract`;
        if (base === 3 || base === 4) return "N/A";
        if (base === 5) return `${prefix} Trial Contract`;
        if (base === 6 || base === 7) return `${prefix} Loan Contract`;
        return `${prefix} Contract`;
      }
      function transferStatusToStr(s) {
        if ((s & 1) === 1) return "Transfer listed by club";
        if ((s & 8) === 8) return "Transfer listed by request";
        if ((s & 2) === 2) return "Listed for loan";
        return "Unknown";
      }
      var SQUAD_MASKS = [240, 224, 208, 192, 176, 160, 144, 128, 112];
      var SQUAD_SHORT = [
        "Uncertain",
        "Indispensable To The Club",
        "Important First Team Player",
        "Used In A Squad Rotation System",
        "Backup For The First Team",
        "Hot Prospect For The Future",
        "Decent Young Player",
        "Not Needed By The Club",
        "On Trial"
      ];
      var SQUAD_LONG = [
        "Uncertain",
        "This player is indispensable to the club",
        "This player is important first team player",
        "This player is used in a squad rotation system",
        "This player is backup for the first team",
        "This player is hot prospect for the future",
        "This player is decent young player",
        "This player is not needed by the club",
        "This player is on trial"
      ];
      function squadStatusIndex(s) {
        for (let i = 0; i < SQUAD_MASKS.length; i++) if ((s & SQUAD_MASKS[i]) === 0) return i;
        return -1;
      }
      var squadStatusToStr = (s) => {
        const i = squadStatusIndex(s);
        return i < 0 ? "" : SQUAD_SHORT[i];
      };
      var squadStatusToLongStr = (s) => {
        const i = squadStatusIndex(s);
        return i < 0 ? "" : SQUAD_LONG[i];
      };
      function transferStatusIndex(s) {
        if ((s & 1) === 1) return 0;
        if ((s & 8) === 8) return 1;
        if ((s & 2) === 2) return 2;
        return -1;
      }
      module.exports = {
        cmDateToString,
        cmAge,
        shortPosition,
        fullPosition,
        contractTypeToStr,
        transferStatusToStr,
        squadStatusToStr,
        squadStatusToLongStr,
        squadStatusIndex,
        transferStatusIndex,
        SQUAD_SHORT
      };
    }
  });

  // src/core/scoutWeights.js
  var require_scoutWeights = __commonJS({
    "src/core/scoutWeights.js"(exports, module) {
      "use strict";
      module.exports = {
        "GK": {
          "terms": [
            {
              "f": "Adaptability",
              "inv": false,
              "den": 20,
              "w": 3
            },
            {
              "f": "Ambition",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "Determination",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "Loyality",
              "inv": false,
              "den": 20,
              "w": 4
            },
            {
              "f": "Pressure",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "Professionalism",
              "inv": false,
              "den": 20,
              "w": 3
            },
            {
              "f": "Sportsmanship",
              "inv": false,
              "den": 20,
              "w": 2
            },
            {
              "f": "Temperament",
              "inv": false,
              "den": 20,
              "w": 1
            },
            {
              "f": "CurrentAbility",
              "inv": false,
              "den": 200,
              "w": 25
            },
            {
              "f": "Acceleration",
              "inv": false,
              "den": 20,
              "w": 4
            },
            {
              "f": "Aggression",
              "inv": false,
              "den": 20,
              "w": 3
            },
            {
              "f": "Agility",
              "inv": false,
              "den": 20,
              "w": 12
            },
            {
              "f": "Anticipation",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "Balance",
              "inv": false,
              "den": 20,
              "w": 8
            },
            {
              "f": "Bravery",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "Consistency",
              "inv": false,
              "den": 20,
              "w": 7
            },
            {
              "f": "Decisions",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "Handling",
              "inv": false,
              "den": 20,
              "w": 20
            },
            {
              "f": "Heading",
              "inv": false,
              "den": 20,
              "w": 1
            },
            {
              "f": "ImportantMatches",
              "inv": false,
              "den": 20,
              "w": 4
            },
            {
              "f": "InjuryProneness",
              "inv": true,
              "den": 20,
              "w": 3
            },
            {
              "f": "Jumping",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "Leadership",
              "inv": false,
              "den": 20,
              "w": 8
            },
            {
              "f": "LeftFoot",
              "inv": false,
              "den": 20,
              "w": 3
            },
            {
              "f": "NaturalFitness",
              "inv": false,
              "den": 20,
              "w": 3
            },
            {
              "f": "OneOnOnes",
              "inv": false,
              "den": 20,
              "w": 8
            },
            {
              "f": "Passing",
              "inv": false,
              "den": 20,
              "w": 1
            },
            {
              "f": "Positioning",
              "inv": false,
              "den": 20,
              "w": 20
            },
            {
              "f": "Reflexes",
              "inv": false,
              "den": 20,
              "w": 20
            },
            {
              "f": "RightFoot",
              "inv": false,
              "den": 20,
              "w": 3
            },
            {
              "f": "Stamina",
              "inv": false,
              "den": 20,
              "w": 1
            },
            {
              "f": "Strength",
              "inv": false,
              "den": 20,
              "w": 4
            },
            {
              "f": "Tackling",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "Teamwork",
              "inv": false,
              "den": 20,
              "w": 4
            }
          ],
          "total": 222
        },
        "D": {
          "terms": [
            {
              "f": "Adaptability",
              "inv": false,
              "den": 20,
              "w": 3
            },
            {
              "f": "Ambition",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "Determination",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "Loyality",
              "inv": false,
              "den": 20,
              "w": 4
            },
            {
              "f": "Pressure",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "Professionalism",
              "inv": false,
              "den": 20,
              "w": 3
            },
            {
              "f": "Sportsmanship",
              "inv": false,
              "den": 20,
              "w": 2
            },
            {
              "f": "Temperament",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "CurrentAbility",
              "inv": false,
              "den": 200,
              "w": 25
            },
            {
              "f": "Acceleration",
              "inv": false,
              "den": 20,
              "w": 9
            },
            {
              "f": "Aggression",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "Anticipation",
              "inv": false,
              "den": 20,
              "w": 10
            },
            {
              "f": "Balance",
              "inv": false,
              "den": 20,
              "w": 2
            },
            {
              "f": "Bravery",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "Consistency",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "Crossing",
              "inv": false,
              "den": 20,
              "w": 4
            },
            {
              "f": "Decisions",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "Dirtiness",
              "inv": true,
              "den": 20,
              "w": 4
            },
            {
              "f": "Heading",
              "inv": false,
              "den": 20,
              "w": 9
            },
            {
              "f": "ImportantMatches",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "InjuryProneness",
              "inv": true,
              "den": 20,
              "w": 4
            },
            {
              "f": "Jumping",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "Leadership",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "LeftFoot",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "Marking",
              "inv": false,
              "den": 20,
              "w": 20
            },
            {
              "f": "NaturalFitness",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "PlayerPace",
              "inv": false,
              "den": 20,
              "w": 10
            },
            {
              "f": "Passing",
              "inv": false,
              "den": 20,
              "w": 7
            },
            {
              "f": "Positioning",
              "inv": false,
              "den": 20,
              "w": 20
            },
            {
              "f": "RightFoot",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "Stamina",
              "inv": false,
              "den": 20,
              "w": 7
            },
            {
              "f": "Strength",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "Tackling",
              "inv": false,
              "den": 20,
              "w": 20
            },
            {
              "f": "Teamwork",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "Versatility",
              "inv": false,
              "den": 20,
              "w": 3
            },
            {
              "f": "WorkRate",
              "inv": false,
              "den": 20,
              "w": 6
            }
          ],
          "total": 261
        },
        "DM": {
          "terms": [
            {
              "f": "Adaptability",
              "inv": false,
              "den": 20,
              "w": 3
            },
            {
              "f": "Ambition",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "Determination",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "Loyality",
              "inv": false,
              "den": 20,
              "w": 4
            },
            {
              "f": "Pressure",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "Professionalism",
              "inv": false,
              "den": 20,
              "w": 3
            },
            {
              "f": "Sportsmanship",
              "inv": false,
              "den": 20,
              "w": 2
            },
            {
              "f": "Temperament",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "CurrentAbility",
              "inv": false,
              "den": 200,
              "w": 25
            },
            {
              "f": "Acceleration",
              "inv": false,
              "den": 20,
              "w": 4
            },
            {
              "f": "Aggression",
              "inv": false,
              "den": 20,
              "w": 8
            },
            {
              "f": "Anticipation",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "Balance",
              "inv": false,
              "den": 20,
              "w": 2
            },
            {
              "f": "Bravery",
              "inv": false,
              "den": 20,
              "w": 7
            },
            {
              "f": "Consistency",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "Crossing",
              "inv": false,
              "den": 20,
              "w": 2
            },
            {
              "f": "Decisions",
              "inv": false,
              "den": 20,
              "w": 9
            },
            {
              "f": "Dirtiness",
              "inv": true,
              "den": 20,
              "w": 4
            },
            {
              "f": "Heading",
              "inv": false,
              "den": 20,
              "w": 8
            },
            {
              "f": "ImportantMatches",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "InjuryProneness",
              "inv": true,
              "den": 20,
              "w": 4
            },
            {
              "f": "Jumping",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "Leadership",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "LeftFoot",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "Marking",
              "inv": false,
              "den": 20,
              "w": 8
            },
            {
              "f": "NaturalFitness",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "PlayerPace",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "Passing",
              "inv": false,
              "den": 20,
              "w": 12
            },
            {
              "f": "Positioning",
              "inv": false,
              "den": 20,
              "w": 18
            },
            {
              "f": "RightFoot",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "Stamina",
              "inv": false,
              "den": 20,
              "w": 7
            },
            {
              "f": "Strength",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "Tackling",
              "inv": false,
              "den": 20,
              "w": 13
            },
            {
              "f": "Teamwork",
              "inv": false,
              "den": 20,
              "w": 11
            },
            {
              "f": "Versatility",
              "inv": false,
              "den": 20,
              "w": 4
            },
            {
              "f": "WorkRate",
              "inv": false,
              "den": 20,
              "w": 15
            }
          ],
          "total": 251
        },
        "M": {
          "terms": [
            {
              "f": "Adaptability",
              "inv": false,
              "den": 20,
              "w": 3
            },
            {
              "f": "Ambition",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "Determination",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "Loyality",
              "inv": false,
              "den": 20,
              "w": 4
            },
            {
              "f": "Pressure",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "Professionalism",
              "inv": false,
              "den": 20,
              "w": 3
            },
            {
              "f": "Sportsmanship",
              "inv": false,
              "den": 20,
              "w": 2
            },
            {
              "f": "Temperament",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "CurrentAbility",
              "inv": false,
              "den": 200,
              "w": 25
            },
            {
              "f": "Acceleration",
              "inv": false,
              "den": 20,
              "w": 7
            },
            {
              "f": "Aggression",
              "inv": false,
              "den": 20,
              "w": 3
            },
            {
              "f": "Anticipation",
              "inv": false,
              "den": 20,
              "w": 8
            },
            {
              "f": "Balance",
              "inv": false,
              "den": 20,
              "w": 2
            },
            {
              "f": "Bravery",
              "inv": false,
              "den": 20,
              "w": 3
            },
            {
              "f": "Consistency",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "Crossing",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "Decisions",
              "inv": false,
              "den": 20,
              "w": 7
            },
            {
              "f": "Dirtiness",
              "inv": true,
              "den": 20,
              "w": 2
            },
            {
              "f": "Dribbling",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "Finishing",
              "inv": false,
              "den": 20,
              "w": 2
            },
            {
              "f": "Flair",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "Heading",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "ImportantMatches",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "InjuryProneness",
              "inv": true,
              "den": 20,
              "w": 4
            },
            {
              "f": "Jumping",
              "inv": false,
              "den": 20,
              "w": 3
            },
            {
              "f": "Leadership",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "LeftFoot",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "Marking",
              "inv": false,
              "den": 20,
              "w": 7
            },
            {
              "f": "Movement",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "NaturalFitness",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "PlayerPace",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "Passing",
              "inv": false,
              "den": 20,
              "w": 18
            },
            {
              "f": "Positioning",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "RightFoot",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "Stamina",
              "inv": false,
              "den": 20,
              "w": 7
            },
            {
              "f": "Strength",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "Tackling",
              "inv": false,
              "den": 20,
              "w": 4
            },
            {
              "f": "Teamwork",
              "inv": false,
              "den": 20,
              "w": 10
            },
            {
              "f": "Technique",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "Versatility",
              "inv": false,
              "den": 20,
              "w": 3
            },
            {
              "f": "Vision",
              "inv": false,
              "den": 20,
              "w": 12
            },
            {
              "f": "WorkRate",
              "inv": false,
              "den": 20,
              "w": 15
            }
          ],
          "total": 258
        },
        "AM": {
          "terms": [
            {
              "f": "Adaptability",
              "inv": false,
              "den": 20,
              "w": 3
            },
            {
              "f": "Ambition",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "Determination",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "Loyality",
              "inv": false,
              "den": 20,
              "w": 4
            },
            {
              "f": "Pressure",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "Professionalism",
              "inv": false,
              "den": 20,
              "w": 3
            },
            {
              "f": "Sportsmanship",
              "inv": false,
              "den": 20,
              "w": 2
            },
            {
              "f": "Temperament",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "CurrentAbility",
              "inv": false,
              "den": 200,
              "w": 25
            },
            {
              "f": "Acceleration",
              "inv": false,
              "den": 20,
              "w": 7
            },
            {
              "f": "Aggression",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "Anticipation",
              "inv": false,
              "den": 20,
              "w": 8
            },
            {
              "f": "Balance",
              "inv": false,
              "den": 20,
              "w": 2
            },
            {
              "f": "Bravery",
              "inv": false,
              "den": 20,
              "w": 3
            },
            {
              "f": "Consistency",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "Crossing",
              "inv": false,
              "den": 20,
              "w": 7
            },
            {
              "f": "Decisions",
              "inv": false,
              "den": 20,
              "w": 9
            },
            {
              "f": "Dirtiness",
              "inv": true,
              "den": 20,
              "w": 1
            },
            {
              "f": "Dribbling",
              "inv": false,
              "den": 20,
              "w": 15
            },
            {
              "f": "Finishing",
              "inv": false,
              "den": 20,
              "w": 10
            },
            {
              "f": "Flair",
              "inv": false,
              "den": 20,
              "w": 7
            },
            {
              "f": "Heading",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "ImportantMatches",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "InjuryProneness",
              "inv": true,
              "den": 20,
              "w": 4
            },
            {
              "f": "Jumping",
              "inv": false,
              "den": 20,
              "w": 3
            },
            {
              "f": "Leadership",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "LeftFoot",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "LongShots",
              "inv": false,
              "den": 20,
              "w": 11
            },
            {
              "f": "Movement",
              "inv": false,
              "den": 20,
              "w": 10
            },
            {
              "f": "NaturalFitness",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "PlayerPace",
              "inv": false,
              "den": 20,
              "w": 9
            },
            {
              "f": "Passing",
              "inv": false,
              "den": 20,
              "w": 15
            },
            {
              "f": "RightFoot",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "Stamina",
              "inv": false,
              "den": 20,
              "w": 11
            },
            {
              "f": "Strength",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "Teamwork",
              "inv": false,
              "den": 20,
              "w": 10
            },
            {
              "f": "Technique",
              "inv": false,
              "den": 20,
              "w": 7
            },
            {
              "f": "Versatility",
              "inv": false,
              "den": 20,
              "w": 3
            },
            {
              "f": "Vision",
              "inv": false,
              "den": 20,
              "w": 15
            },
            {
              "f": "WorkRate",
              "inv": false,
              "den": 20,
              "w": 2
            }
          ],
          "total": 276
        },
        "W": {
          "terms": [
            {
              "f": "Adaptability",
              "inv": false,
              "den": 20,
              "w": 3
            },
            {
              "f": "Ambition",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "Determination",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "Loyality",
              "inv": false,
              "den": 20,
              "w": 4
            },
            {
              "f": "Pressure",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "Professionalism",
              "inv": false,
              "den": 20,
              "w": 3
            },
            {
              "f": "Sportsmanship",
              "inv": false,
              "den": 20,
              "w": 2
            },
            {
              "f": "Temperament",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "CurrentAbility",
              "inv": false,
              "den": 200,
              "w": 25
            },
            {
              "f": "Acceleration",
              "inv": false,
              "den": 20,
              "w": 12
            },
            {
              "f": "Aggression",
              "inv": false,
              "den": 20,
              "w": 7
            },
            {
              "f": "Anticipation",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "Balance",
              "inv": false,
              "den": 20,
              "w": 2
            },
            {
              "f": "Bravery",
              "inv": false,
              "den": 20,
              "w": 3
            },
            {
              "f": "Consistency",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "Crossing",
              "inv": false,
              "den": 20,
              "w": 15
            },
            {
              "f": "Decisions",
              "inv": false,
              "den": 20,
              "w": 10
            },
            {
              "f": "Dirtiness",
              "inv": true,
              "den": 20,
              "w": 1
            },
            {
              "f": "Dribbling",
              "inv": false,
              "den": 20,
              "w": 20
            },
            {
              "f": "Finishing",
              "inv": false,
              "den": 20,
              "w": 7
            },
            {
              "f": "Flair",
              "inv": false,
              "den": 20,
              "w": 10
            },
            {
              "f": "Heading",
              "inv": false,
              "den": 20,
              "w": 8
            },
            {
              "f": "ImportantMatches",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "InjuryProneness",
              "inv": true,
              "den": 20,
              "w": 4
            },
            {
              "f": "Jumping",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "Leadership",
              "inv": false,
              "den": 20,
              "w": 3
            },
            {
              "f": "LeftFoot",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "Movement",
              "inv": false,
              "den": 20,
              "w": 13
            },
            {
              "f": "NaturalFitness",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "PlayerPace",
              "inv": false,
              "den": 20,
              "w": 9
            },
            {
              "f": "Passing",
              "inv": false,
              "den": 20,
              "w": 10
            },
            {
              "f": "RightFoot",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "Stamina",
              "inv": false,
              "den": 20,
              "w": 11
            },
            {
              "f": "Strength",
              "inv": false,
              "den": 20,
              "w": 8
            },
            {
              "f": "Teamwork",
              "inv": false,
              "den": 20,
              "w": 7
            },
            {
              "f": "Technique",
              "inv": false,
              "den": 20,
              "w": 9
            },
            {
              "f": "Versatility",
              "inv": false,
              "den": 20,
              "w": 3
            },
            {
              "f": "Vision",
              "inv": false,
              "den": 20,
              "w": 15
            },
            {
              "f": "WorkRate",
              "inv": false,
              "den": 20,
              "w": 10
            }
          ],
          "total": 295
        },
        "A": {
          "terms": [
            {
              "f": "Adaptability",
              "inv": false,
              "den": 20,
              "w": 3
            },
            {
              "f": "Ambition",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "Determination",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "Loyality",
              "inv": false,
              "den": 20,
              "w": 4
            },
            {
              "f": "Pressure",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "Professionalism",
              "inv": false,
              "den": 20,
              "w": 3
            },
            {
              "f": "Sportsmanship",
              "inv": false,
              "den": 20,
              "w": 2
            },
            {
              "f": "Temperament",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "CurrentAbility",
              "inv": false,
              "den": 200,
              "w": 25
            },
            {
              "f": "Acceleration",
              "inv": false,
              "den": 20,
              "w": 14
            },
            {
              "f": "Aggression",
              "inv": false,
              "den": 20,
              "w": 7
            },
            {
              "f": "Anticipation",
              "inv": false,
              "den": 20,
              "w": 15
            },
            {
              "f": "Balance",
              "inv": false,
              "den": 20,
              "w": 2
            },
            {
              "f": "Bravery",
              "inv": false,
              "den": 20,
              "w": 3
            },
            {
              "f": "Consistency",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "Decisions",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "Dribbling",
              "inv": false,
              "den": 20,
              "w": 8
            },
            {
              "f": "Finishing",
              "inv": false,
              "den": 20,
              "w": 20
            },
            {
              "f": "Flair",
              "inv": false,
              "den": 20,
              "w": 9
            },
            {
              "f": "Heading",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "ImportantMatches",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "InjuryProneness",
              "inv": true,
              "den": 20,
              "w": 4
            },
            {
              "f": "Jumping",
              "inv": false,
              "den": 20,
              "w": 3
            },
            {
              "f": "Leadership",
              "inv": false,
              "den": 20,
              "w": 1
            },
            {
              "f": "LeftFoot",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "LongShots",
              "inv": false,
              "den": 20,
              "w": 7
            },
            {
              "f": "Movement",
              "inv": false,
              "den": 20,
              "w": 10
            },
            {
              "f": "NaturalFitness",
              "inv": false,
              "den": 20,
              "w": 4
            },
            {
              "f": "PlayerPace",
              "inv": false,
              "den": 20,
              "w": 13
            },
            {
              "f": "Passing",
              "inv": false,
              "den": 20,
              "w": 10
            },
            {
              "f": "RightFoot",
              "inv": false,
              "den": 20,
              "w": 5
            },
            {
              "f": "Stamina",
              "inv": false,
              "den": 20,
              "w": 7
            },
            {
              "f": "Strength",
              "inv": false,
              "den": 20,
              "w": 6
            },
            {
              "f": "Teamwork",
              "inv": false,
              "den": 20,
              "w": 2
            },
            {
              "f": "Technique",
              "inv": false,
              "den": 20,
              "w": 4
            },
            {
              "f": "Versatility",
              "inv": false,
              "den": 20,
              "w": 3
            },
            {
              "f": "Vision",
              "inv": false,
              "den": 20,
              "w": 3
            },
            {
              "f": "WorkRate",
              "inv": false,
              "den": 20,
              "w": 2
            }
          ],
          "total": 247
        }
      };
    }
  });

  // src/core/scout.js
  var require_scout = __commonJS({
    "src/core/scout.js"(exports, module) {
      "use strict";
      var W = require_scoutWeights();
      var STAFF_FIELDS = /* @__PURE__ */ new Set([
        "Adaptability",
        "Ambition",
        "Determination",
        "Loyality",
        "Pressure",
        "Professionalism",
        "Sportsmanship",
        "Temperament"
      ]);
      function rate(staff, key) {
        const def = W[key];
        const p = staff.Player;
        let sum = 0;
        for (const t of def.terms) {
          let v;
          if (t.f === "CurrentAbility") v = p.CurrentAbility;
          else v = STAFF_FIELDS.has(t.f) ? staff[t.f] : p[t.f];
          sum += (t.inv ? 21 - v : v) / t.den * t.w;
        }
        return sum / def.total * 100;
      }
      function scoutPlayer(staff) {
        const p = staff.Player;
        p.GKScout = rate(staff, "GK");
        p.DScout = rate(staff, "D");
        p.DMScout = rate(staff, "DM");
        p.MScout = rate(staff, "M");
        p.AMScout = rate(staff, "AM");
        p.WScout = rate(staff, "W");
        p.AScout = rate(staff, "A");
        p.scouted = true;
      }
      function bestRating(staff) {
        const p = staff.Player;
        if (!p.scouted) scoutPlayer(staff);
        let value = 0, label = "?";
        const consider = (cond, v, l) => {
          if (cond && v > value) {
            value = v;
            label = l;
          }
        };
        consider(p.Goalkeeper >= 15, p.GKScout, "G");
        consider(p.Defender >= 15 || p.Sweeper >= 15, p.DScout, "D");
        consider(p.DefensiveMidfielder >= 15, p.DMScout, "DM");
        consider(p.Midfielder >= 15, p.MScout, "M");
        consider(p.AttackingMidfielder >= 15, p.AMScout, "AM");
        consider((p.Midfielder >= 15 || p.AttackingMidfielder >= 15 || p.WingBack >= 15) && (p.LeftSide >= 15 || p.RightSide >= 15), p.WScout, "W");
        consider(p.Attacker >= 15, p.AScout, "A");
        return { value, label };
      }
      var scoutRatingDbl = (staff) => bestRating(staff).value;
      var decimalSeparator = null;
      function getDecimalSeparator() {
        if (decimalSeparator === null) {
          try {
            decimalSeparator = new Intl.NumberFormat().format(1.5).charAt(1) || ".";
          } catch (e) {
            decimalSeparator = ".";
          }
        }
        return decimalSeparator;
      }
      function setDecimalSeparator(s) {
        decimalSeparator = s;
      }
      var fixed2 = (v) => v.toFixed(2).replace(".", getDecimalSeparator());
      function scoutRating(staff) {
        const { value, label } = bestRating(staff);
        return `${fixed2(value)} % (${label})`;
      }
      module.exports = { scoutPlayer, bestRating, scoutRatingDbl, scoutRating, fixed2, setDecimalSeparator };
    }
  });

  // src/core/roleRating.js
  var require_roleRating = __commonJS({
    "src/core/roleRating.js"(exports, module) {
      "use strict";
      var ROLES = [
        ["GK", "Goalkeeper", "Goalkeeper"],
        ["D", "Defender", "Defender"],
        ["WB", "Wing Back", "Wing Back"],
        ["DM", "Def.Midfielder", "D.Midfielder"],
        ["M", "Midfielder", "Midfielder"],
        ["W", "Winger", "Winger"],
        ["AM", "Att.Midfielder", "A.Midfielder"],
        ["F", "Forward", "Forward"],
        ["S", "Striker", "Striker"]
      ];
      var ATTRS = [["Adaptability", "Adaptability", 1], ["Ambition", "Ambition", 1], ["Determination", "Determination", 1], ["Loyalty", "Loyality", 1], ["Pressure", "Pressure", 1], ["Professionalism", "Professionalism", 1], ["Sportsmanship", "Sportsmanship", 1], ["Temperament", "Temperament", 1], ["Acceleration", "Acceleration", 0], ["Aggression", "Aggression", 0], ["Agility", "Agility", 0], ["Anticipation", "Anticipation", 0], ["Balance", "Balance", 0], ["Bravery", "Bravery", 0], ["Consistency", "Consistency", 0], ["Corners", "Corners", 0], ["Crossing", "Crossing", 0], ["Decisions", "Decisions", 0], ["Dirtiness", "Dirtiness", 0], ["Dribbling", "Dribbling", 0], ["Finishing", "Finishing", 0], ["Flair", "Flair", 0], ["Free Kicks", "FreeKicks", 0], ["Handling", "Handling", 0], ["Heading", "Heading", 0], ["Important Matches", "ImportantMatches", 0], ["Injury Proneness", "InjuryProneness", 0], ["Jumping", "Jumping", 0], ["Leadership", "Leadership", 0], ["Long Shots", "LongShots", 0], ["Marking", "Marking", 0], ["Movement", "Movement", 0], ["Natural Fitness", "NaturalFitness", 0], ["One on Ones", "OneOnOnes", 0], ["Pace", "PlayerPace", 0], ["Passing", "Passing", 0], ["Penalties", "Penalties", 0], ["Positioning", "Positioning", 0], ["Reflexes", "Reflexes", 0], ["Stamina", "Stamina", 0], ["Strength", "Strength", 0], ["Tackling", "Tackling", 0], ["Teamwork", "Teamwork", 0], ["Technique", "Technique", 0], ["Throw-Ins", "ThrowIns", 0], ["Versatility", "Versatility", 0], ["Vision", "Vision", 0], ["Work Rate", "WorkRate", 0]];
      var DEFAULT_LIMIT = 12;
      var DEFAULT_WEIGHTS = { "GK": [0, 3, 3, 0, 5, 1, 1, 1, 3, 0, 5, 5, 3, 4, 5, 0, 0, 5, 0, 0, 0, 0, 0, 6, 0, 0, 1, 5, 0, 0, 0, 0, 0, 5, 3, 1, 0, 6, 6, 0, 4, 1, 3, 0, 0, 0, 0, 0, 0, 0], "D": [0, 3, 3, 0, 5, 1, 1, 1, 4, 0, 4, 5, 5, 4, 5, 0, 1, 5, 0, 1, 1, 0, 0, 0, 5, 3, 1, 5, 0, 1, 6, 1, 2, 0, 4, 2, 0, 6, 0, 4, 5, 6, 5, 1, 0, 0, 1, 3, 3, 3], "WB": [0, 3, 3, 0, 3, 1, 1, 1, 6, 0, 5, 4, 3, 3, 4, 0, 4, 4, 0, 3, 1, 0, 0, 0, 3, 3, 1, 3, 0, 1, 4, 2, 2, 0, 6, 3, 0, 4, 0, 4, 4, 4, 4, 2, 0, 0, 3, 4, 1, 3], "DM": [0, 3, 3, 0, 4, 1, 1, 1, 4, 0, 4, 5, 5, 5, 5, 0, 3, 5, 0, 3, 3, 0, 0, 0, 4, 3, 1, 4, 0, 3, 6, 3, 3, 0, 4, 4, 0, 6, 0, 5, 5, 6, 5, 3, 0, 0, 4, 5, 3, 3], "M": [0, 3, 3, 0, 4, 1, 1, 1, 4, 0, 4, 5, 4, 3, 5, 0, 3, 5, 0, 3, 3, 3, 0, 0, 3, 3, 1, 3, 0, 4, 3, 4, 2, 0, 3, 6, 0, 4, 0, 5, 3, 4, 6, 5, 0, 0, 5, 6, 3, 3], "W": [0, 3, 3, 0, 3, 1, 1, 1, 6, 0, 4, 4, 4, 3, 4, 0, 6, 4, 0, 4, 4, 3, 0, 0, 3, 3, 1, 3, 0, 4, 3, 4, 2, 0, 6, 5, 0, 3, 0, 4, 3, 3, 5, 4, 0, 0, 5, 4, 3, 5], "AM": [0, 3, 3, 0, 4, 1, 1, 1, 4, 0, 5, 5, 4, 3, 5, 0, 3, 5, 0, 5, 4, 4, 0, 0, 3, 3, 1, 3, 0, 5, 3, 4, 1, 0, 4, 6, 0, 3, 0, 3, 3, 3, 5, 5, 0, 0, 6, 4, 4, 4], "F": [0, 3, 3, 0, 5, 1, 1, 1, 6, 0, 5, 4, 5, 4, 4, 0, 3, 4, 0, 5, 6, 5, 0, 0, 4, 3, 1, 4, 0, 4, 1, 5, 1, 0, 6, 4, 0, 1, 0, 3, 3, 1, 4, 5, 0, 0, 4, 3, 4, 4], "S": [0, 3, 3, 0, 5, 1, 1, 1, 4, 0, 4, 4, 5, 4, 4, 0, 3, 4, 0, 5, 6, 5, 0, 0, 6, 3, 1, 6, 0, 3, 1, 5, 1, 0, 4, 3, 0, 1, 0, 3, 4, 1, 3, 4, 0, 0, 3, 3, 4, 4] };
      var clone = (o) => JSON.parse(JSON.stringify(o));
      var cfg = { limit: DEFAULT_LIMIT, weights: clone(DEFAULT_WEIGHTS) };
      var version = 1;
      function normalize(s) {
        const out = { limit: DEFAULT_LIMIT, weights: clone(DEFAULT_WEIGHTS) };
        if (s && typeof s === "object") {
          const l = parseInt(s.limit, 10);
          if (l >= 1 && l <= 20) out.limit = l;
          if (s.weights) for (const [k] of ROLES) {
            const w = s.weights[k];
            if (Array.isArray(w) && w.length === 50 && w.every((x) => Number.isInteger(x) && x >= 0 && x <= 6)) out.weights[k] = w.slice();
          }
        }
        return out;
      }
      function setSettings(s) {
        cfg = normalize(s);
        version++;
      }
      function getSettings() {
        return clone(cfg);
      }
      function defaults() {
        return { limit: DEFAULT_LIMIT, weights: clone(DEFAULT_WEIGHTS) };
      }
      var gv = (staff, a) => a[2] ? staff[a[1]] : staff.Player[a[1]];
      function feetSwapped(p) {
        const right = p.RightSide >= 15, left = p.LeftSide >= 15;
        if (right && !left) return false;
        if (right && left) return p.LeftFoot > p.RightFoot;
        return true;
      }
      function eligibleRoles(p) {
        const P = [p.Goalkeeper, p.Sweeper, p.Defender, p.DefensiveMidfielder, p.Midfielder, p.AttackingMidfielder, p.Attacker, p.WingBack].map((v) => v > 14);
        const S = [p.RightSide, p.LeftSide, p.Central].map((v) => v > 14);
        return [
          P[0],
          (P[1] || P[2]) && S[2],
          P[7] || (P[1] || P[2] || P[3]) && (S[0] || S[1]),
          (P[3] || P[4]) && S[2],
          P[4] && S[2],
          (P[4] || P[5]) && (S[0] || S[1]),
          (P[4] || P[5]) && S[2],
          P[6],
          P[6]
        ];
      }
      function compute(staff) {
        const p = staff.Player;
        if (p._rr && p._rrv === version) return p._rr;
        const vals = new Array(48);
        for (let i = 0; i < 48; i++) vals[i] = gv(staff, ATTRS[i]);
        vals[18] = 21 - vals[18];
        vals[26] = 21 - vals[26];
        const L = p.LeftFoot, R = p.RightFoot;
        const swap = feetSwapped(p);
        const ratings = [];
        for (let r = 0; r < ROLES.length; r++) {
          const w = cfg.weights[ROLES[r][0]];
          let sum = 0, tw = 0, crit = 0, fail = 0;
          for (let i = 0; i < 48; i++) {
            const wi = w[i];
            sum += vals[i] * wi;
            tw += wi;
            if (wi === 6) {
              crit++;
              if (vals[i] < cfg.limit) fail++;
            }
          }
          const fl = swap ? R : L, fr = swap ? L : R;
          sum += fl * w[48] + fr * w[49];
          tw += w[48] + w[49];
          if (w[48] === 6) {
            crit++;
            if (fl < cfg.limit) fail++;
          }
          if (w[49] === 6) {
            crit++;
            if (fr < cfg.limit) fail++;
          }
          let v = tw ? sum / tw * 0.05 : 0;
          if (crit) v *= ((crit - fail) / crit + 1) * 0.5;
          ratings.push(Math.floor(v * 1e4 + 0.5) / 100);
        }
        const eligible = eligibleRoles(p);
        let best = -1, bestValue2 = 0;
        for (let r = 0; r < ROLES.length; r++) if (eligible[r] && (best < 0 || ratings[r] > bestValue2)) {
          best = r;
          bestValue2 = ratings[r];
        }
        p._rr = { ratings, eligible, best, bestValue: bestValue2 };
        p._rrv = version;
        return p._rr;
      }
      var bestValue = (staff) => compute(staff).bestValue;
      var sep = ".";
      var setDecimalSeparator = (s) => {
        sep = s;
      };
      var fmt = (v) => v.toFixed(2).replace(".", sep);
      function bestText(staff) {
        const c = compute(staff);
        return c.best < 0 ? "" : `${fmt(c.bestValue)} (${ROLES[c.best][2]})`;
      }
      module.exports = { ROLES, ATTRS, DEFAULT_LIMIT, DEFAULT_WEIGHTS, setSettings, getSettings, defaults, normalize, compute, bestValue, bestText, fmt, setDecimalSeparator, eligibleRoles };
    }
  });

  // src/core/columnDefs.js
  var require_columnDefs = __commonJS({
    "src/core/columnDefs.js"(exports, module) {
      "use strict";
      module.exports = [["Ability", 0, 60], ["Acceleration", 0, 75], ["Adaptability", 0, 69], ["Age", 0, 40], ["Aggression", 0, 68], ["Agility", 0, 45], ["Ambition", 0, 55], ["Anticipation", 0, 70], ["Balance", 0, 55], ["Bravery", 0, 55], ["Caps", 0, 40], ["Club", 1, 110], ["Club Rep", 0, 65], ["Consistency", 0, 70], ["Contract Exp", 2, 77], ["Contract Type", 1, 100], ["Corners", 0, 55], ["Creativity", 0, 60], ["Crossing", 0, 55], ["Current Rep", 0, 70], ["Date Of Birth", 2, 78], ["Decisions", 0, 65], ["Determination", 0, 80], ["Dirtiness", 0, 55], ["Dribbling", 0, 58], ["Finishing", 0, 60], ["Flair", 0, 40], ["Handling", 0, 58], ["Heading", 0, 60], ["Home Rep", 0, 70], ["Imp Matches", 0, 75], ["Influence", 0, 60], ["Injury Prone", 0, 72], ["Int Goals", 0, 60], ["Jumping", 0, 55], ["Left Foot", 0, 58], ["Long Shots", 0, 70], ["Loyality", 0, 60], ["Manager Job Rel", 0, 95], ["Marking", 0, 60], ["Min Fee Rel", 0, 75], ["Name", 1, 120], ["Nat Fitness", 0, 70], ["Nation", 1, 100], ["Non Play Rel", 0, 77], ["Non Promotion Rel", 0, 105], ["Off The Ball", 0, 70], ["One On Ones", 0, 80], ["Pace", 0, 45], ["Passing", 0, 55], ["Penalties", 0, 60], ["Position", 1, 65], ["Positioning", 0, 70], ["Pot Ability", 0, 62], ["Pressure", 0, 58], ["Professionalism", 0, 90], ["Reflexes", 0, 55], ["Relegation Rel", 0, 85], ["Right Foot", 0, 67], ["Scout Rating", 3, 80], ["Set Pieces", 0, 70], ["Sportsmanship", 0, 85], ["Squad Status", 1, 100], ["Stamina", 0, 55], ["Strength", 0, 55], ["Tackling", 0, 55], ["Teamwork", 0, 65], ["Technique", 0, 65], ["Temperament", 0, 80], ["Throw Ins", 0, 60], ["Transfer Status", 1, 100], ["Value", 0, 65], ["Versatility", 0, 60], ["Wage", 0, 65], ["Work Rate", 0, 70], ["World Rep", 0, 70]];
    }
  });

  // src/core/columns.js
  var require_columns = __commonJS({
    "src/core/columns.js"(exports, module) {
      "use strict";
      var baseDefs = require_columnDefs();
      var RR = require_roleRating();
      var BEST_ROLE = baseDefs.length;
      var defs = [...baseDefs, ["Best Role Rating", 4, 125]];
      var F = require_cmfunctions();
      var S = require_scout();
      var NAME = 41;
      var NATION = 43;
      var CLUB = 11;
      var POSITION = 51;
      var ABILITY = 0;
      var POT_ABILITY = 53;
      var AGE = 3;
      var VALUE = 71;
      var SCOUT = 59;
      var DOB = 20;
      var INITIAL_COLUMNS = [NAME, NATION, CLUB, POSITION, DOB, ABILITY, POT_ABILITY, AGE, VALUE, SCOUT, BEST_ROLE];
      var DEFAULT_COLUMNS = [41, 43, 11, 51, 0, 53, 3, 71, 59];
      var PLAYER_INT = {
        0: "CurrentAbility",
        53: "PotentialAbility",
        29: "HomeReputation",
        19: "CurrentReputation",
        75: "WorldReputation",
        1: "Acceleration",
        4: "Aggression",
        5: "Agility",
        7: "Anticipation",
        8: "Balance",
        9: "Bravery",
        13: "Consistency",
        16: "Corners",
        18: "Crossing",
        21: "Decisions",
        23: "Dirtiness",
        24: "Dribbling",
        25: "Finishing",
        26: "Flair",
        60: "FreeKicks",
        27: "Handling",
        28: "Heading",
        30: "ImportantMatches",
        32: "InjuryProneness",
        34: "Jumping",
        31: "Leadership",
        35: "LeftFoot",
        36: "LongShots",
        39: "Marking",
        46: "Movement",
        42: "NaturalFitness",
        47: "OneOnOnes",
        48: "PlayerPace",
        49: "Passing",
        50: "Penalties",
        52: "Positioning",
        56: "Reflexes",
        58: "RightFoot",
        63: "Stamina",
        64: "Strength",
        65: "Tackling",
        66: "Teamwork",
        67: "Technique",
        69: "ThrowIns",
        72: "Versatility",
        17: "Vision",
        74: "WorkRate"
      };
      var STAFF_INT = {
        73: "Wage",
        10: "IntApps",
        33: "IntGoals",
        71: "Value",
        2: "Adaptability",
        6: "Ambition",
        22: "Determination",
        37: "Loyality",
        54: "Pressure",
        55: "Professionalism",
        61: "Sportsmanship",
        68: "Temperament"
      };
      var RELEASE = { 40: "MinimumFeeRC", 44: "NonPlayingRC", 45: "NonPromotionRC", 57: "RelegationRC", 38: "ManagerJobRC" };
      function getInt(col, s, gameDate) {
        if (col === 12) return s.ClubJob ? s.ClubJob.Reputation : 0;
        if (PLAYER_INT[col]) return s.Player[PLAYER_INT[col]];
        if (STAFF_INT[col]) return s[STAFF_INT[col]];
        if (RELEASE[col]) return s.Contract && s.Contract[RELEASE[col]] > 0 ? s.Contract.ReleaseFee : 0;
        if (col === AGE) return F.cmAge(gameDate, s.DateOfBirth);
        return 0;
      }
      function nameText(s) {
        if (s.CommonName && s.CommonName.Name !== "") return s.CommonName.Name;
        return `${s.SecondName ? s.SecondName.Name : ""}, ${s.FirstName ? s.FirstName.Name : ""}`;
      }
      function getText(col, s, gameDate) {
        switch (col) {
          case 11:
            return s.ClubJob ? s.ClubJob.ShortName : "";
          case 12:
            return String(s.ClubJob ? s.ClubJob.Reputation : 0);
          case 43: {
            if (!s.Nation) return "";
            return s.SecondNation ? `${s.Nation.ShortName}/${s.SecondNation.ShortName}` : s.Nation.ShortName;
          }
          case 51:
            return F.shortPosition(s.Player);
          case 14:
            return s.ClubJob ? F.cmDateToString(s.DateExpiresClub) : "";
          case 15:
            return s.Contract ? F.contractTypeToStr(s.Contract.ContractType) : "";
          case 70:
            return s.Contract ? F.transferStatusToStr(s.Contract.TransferStatus) : "";
          case 62:
            return s.Contract ? F.squadStatusToStr(s.Contract.SquadStatus) : "";
          case 41:
            return nameText(s);
          case 20:
            return F.cmDateToString(s.DateOfBirth);
          case 59:
            return S.scoutRating(s);
          case BEST_ROLE:
            return RR.bestText(s);
          default:
            return String(getInt(col, s, gameDate));
        }
      }
      var compareText = (a, b) => {
        const x = a.toLowerCase(), y = b.toLowerCase();
        return x < y ? -1 : x > y ? 1 : 0;
      };
      function compare(col, a, b, gameDate) {
        const tag = defs[col][1];
        switch (tag) {
          case 0: {
            const x = getInt(col, a, gameDate), y = getInt(col, b, gameDate);
            return x < y ? 1 : x === y ? 0 : -1;
          }
          case 1:
            return compareText(getText(col, a, gameDate), getText(col, b, gameDate));
          case 2: {
            const dateOf = (s) => {
              if (col === 14) return s.ClubJob ? s.DateExpiresClub : { day: 0, year: 0 };
              return s.DateOfBirth;
            };
            const x = dateOf(a), y = dateOf(b);
            if (x.year !== y.year) return x.year < y.year ? -1 : 1;
            return x.day === y.day ? 0 : x.day < y.day ? -1 : 1;
          }
          case 3: {
            const x = S.scoutRatingDbl(a), y = S.scoutRatingDbl(b);
            return x === y ? 0 : x > y ? -1 : 1;
          }
          case 4: {
            const x = RR.bestValue(a), y = RR.bestValue(b);
            return x === y ? 0 : x > y ? -1 : 1;
          }
          default:
            return 0;
        }
      }
      module.exports = {
        defs,
        getInt,
        getText,
        compare,
        nameText,
        NAME,
        NATION,
        CLUB,
        POSITION,
        ABILITY,
        POT_ABILITY,
        AGE,
        VALUE,
        SCOUT,
        DOB,
        BEST_ROLE,
        INITIAL_COLUMNS,
        DEFAULT_COLUMNS
      };
    }
  });

  // src/core/search.js
  var require_search = __commonJS({
    "src/core/search.js"(exports, module) {
      "use strict";
      var F = require_cmfunctions();
      var S = require_scout();
      var RR = require_roleRating();
      var ATTRIBUTES = [
        // Attributes 1, left column
        ["Acceleration", "Acceleration", "p", "Acceleration", 1],
        ["Adaptability", "Adaptability", "s", "Adaptability", 1],
        ["Aggression", "Aggression", "p", "Aggression", 1],
        ["Agility", "Agility", "p", "Agility", 1],
        ["Ambition", "Ambition", "s", "Ambition", 1],
        ["Anticipation", "Anticipation", "p", "Anticipation", 1],
        ["Balance", "Balance", "p", "Balance", 1],
        ["Bravery", "Bravery", "p", "Bravery", 1],
        ["Consistency", "Consistency", "p", "Consistency", 1],
        ["Corners", "Corners", "p", "Corners", 1],
        ["Creativity", "Creativity", "p", "Vision", 1],
        ["Crossing", "Crossing", "p", "Crossing", 1],
        // Attributes 1, right column
        ["Decisions", "Decisions", "p", "Decisions", 1],
        ["Determination", "Determination", "s", "Determination", 1],
        ["Dirtiness", "Dirtiness", "p", "Dirtiness", 1],
        ["Dribbling", "Dribbling", "p", "Dribbling", 1],
        ["Finishing", "Finishing", "p", "Finishing", 1],
        ["Flair", "Flair", "p", "Flair", 1],
        ["Handling", "Handling", "p", "Handling", 1],
        ["Heading", "Heading", "p", "Heading", 1],
        ["Influence", "Influence", "p", "Leadership", 1],
        ["ImportantMatches", "Important Matches", "p", "ImportantMatches", 1],
        ["InjuryProneness", "Injury Proneness", "p", "InjuryProneness", 1],
        ["Jumping", "Jumping", "p", "Jumping", 1],
        // Attributes 2, left column
        ["LongShots", "Long Shots", "p", "LongShots", 2],
        ["Loyalty", "Loyalty", "s", "Loyality", 2],
        ["Marking", "Marking", "p", "Marking", 2],
        ["NaturalFitness", "Natural Fitness", "p", "NaturalFitness", 2],
        ["OffTheBall", "Off The Ball", "p", "Movement", 2],
        ["OneOnOnes", "One On Ones", "p", "OneOnOnes", 2],
        ["Pace", "Pace", "p", "PlayerPace", 2],
        ["Passing", "Passing", "p", "Passing", 2],
        ["Penalties", "Penalties", "p", "Penalties", 2],
        ["Positioning", "Positioning", "p", "Positioning", 2],
        ["Pressure", "Pressure", "s", "Pressure", 2],
        ["Professionalism", "Professionalism", "s", "Professionalism", 2],
        // Attributes 2, right column
        ["Reflexes", "Reflexes", "p", "Reflexes", 2],
        ["SetPieces", "Set Pieces", "p", "FreeKicks", 2],
        ["Sportsmanship", "Sportsmanship", "s", "Sportsmanship", 2],
        ["Stamina", "Stamina", "p", "Stamina", 2],
        ["Strength", "Strength", "p", "Strength", 2],
        ["Tackling", "Tackling", "p", "Tackling", 2],
        ["Teamwork", "Teamwork", "p", "Teamwork", 2],
        ["Technique", "Technique", "p", "Technique", 2],
        ["Temperament", "Temperament", "s", "Temperament", 2],
        ["ThrowIns", "Throw Ins", "p", "ThrowIns", 2],
        ["Versatility", "Versatility", "p", "Versatility", 2],
        ["WorkRate", "Work Rate", "p", "WorkRate", 2]
      ];
      var CONTRACT_OPTIONS = ["Free Transfer", "Expired", "Expiring", "Unprotected"];
      var TRANSFER_STATUS_OPTIONS = ["Transfer Listed By Club", "Transfer Listed By Request", "Listed For Loan"];
      var SQUAD_STATUS_OPTIONS = F.SQUAD_SHORT;
      var CONTRACT_TYPE_OPTIONS = [
        "Part Time Monthly Contract",
        "Part Time Contract",
        "Part Time Trial Contract",
        "Part Time Loan Contract",
        "Full Time Monthly Contract",
        "Full Time Contract",
        "Full Time Trial Contract",
        "Full Time Loan Contract"
      ];
      function defaultCriteria() {
        const attrs = {};
        for (const a of ATTRIBUTES) attrs[a[0]] = [0, 20];
        return {
          name: "",
          age: [0, 0],
          nation: -1,
          euNational: false,
          based: -1,
          division: -1,
          pos: {
            goalkeeper: false,
            defender: false,
            midfielder: false,
            attacker: false,
            sweeper: false,
            defensiveMidfielder: false,
            attackingMidfielder: false,
            wingBack: false,
            freeRole: false,
            leftSide: false,
            central: false,
            rightSide: false
          },
          ability: [0, 200],
          potential: [0, 200],
          scoutRating: [0, 100],
          bestRole: [0, 100],
          roles: RR.ROLES.map(() => [0, 100]),
          homeRep: [0, 1e4],
          currentRep: [0, 1e4],
          worldRep: [0, 1e4],
          clubRep: [0, 1e4],
          contract: -1,
          bosman: false,
          notTransferArranged: false,
          nonPromotion: { on: false, active: false },
          relegation: { on: false, active: false },
          nonPlaying: { on: false, active: false },
          minimumFee: false,
          releaseFee: [0, 0],
          transferStatus: -1,
          squadStatus: -1,
          contractType: -1,
          value: [0, 0],
          wage: [0, 0],
          attrs
        };
      }
      var POS_FIELDS = {
        goalkeeper: "Goalkeeper",
        defender: "Defender",
        midfielder: "Midfielder",
        attacker: "Attacker",
        sweeper: "Sweeper",
        defensiveMidfielder: "DefensiveMidfielder",
        attackingMidfielder: "AttackingMidfielder",
        wingBack: "WingBack",
        freeRole: "FreeRole",
        leftSide: "LeftSide",
        central: "Central",
        rightSide: "RightSide"
      };
      function buildPredicates(c, db) {
        const preds = [];
        const gd = db.gameDate;
        const nations = db.nations, divisions = db.divisions;
        const upper = (max) => max > 0 ? max : Infinity;
        if (c.name) {
          const needle = c.name.toLowerCase();
          preds.push((s) => s.CommonName && s.CommonName.Name.toLowerCase().includes(needle) || s.FirstName && s.SecondName && `${s.FirstName.Name} ${s.SecondName.Name}`.toLowerCase().includes(needle));
        }
        if (c.age[0] > 0 || c.age[1] > 0) {
          const [mn, mx] = [c.age[0], upper(c.age[1])];
          preds.push((s) => {
            const a = F.cmAge(gd, s.DateOfBirth);
            return a >= mn && a <= mx;
          });
        }
        if (c.nation > -1) {
          const n = nations[c.nation];
          preds.push((s) => s.Nation === n || s.SecondNation === n);
        }
        if (c.euNational) preds.push((s) => s.Nation && s.Nation.GroupMembership === 2 || s.SecondNation && s.SecondNation.GroupMembership === 2);
        if (c.based > -1) {
          const n = nations[c.based];
          preds.push((s) => s.ClubJob === null ? s.Nation === n || s.SecondNation === n : s.ClubJob.Nation === n);
        }
        if (c.division > -1) {
          const d = divisions[c.division];
          preds.push((s) => s.ClubJob !== null && s.ClubJob.Division === d);
        }
        for (const [k, field] of Object.entries(POS_FIELDS)) if (c.pos[k]) preds.push((s) => s.Player[field] >= 15);
        const range = (arr, defMin, defMax, get) => {
          if (arr[0] > defMin || arr[1] < defMax) preds.push((s) => {
            const v = get(s);
            return v >= arr[0] && v <= arr[1];
          });
        };
        range(c.ability, 0, 200, (s) => s.Player.CurrentAbility);
        range(c.potential, 0, 200, (s) => s.Player.PotentialAbility);
        range(c.scoutRating, 0, 100, (s) => S.scoutRatingDbl(s));
        range(c.bestRole || [0, 100], 0, 100, (s) => Math.floor(RR.bestValue(s)));
        RR.ROLES.forEach((_, i) => range(c.roles && c.roles[i] || [0, 100], 0, 100, (s) => Math.floor(RR.compute(s).ratings[i])));
        range(c.homeRep, 0, 1e4, (s) => s.Player.HomeReputation);
        range(c.currentRep, 0, 1e4, (s) => s.Player.CurrentReputation);
        range(c.worldRep, 0, 1e4, (s) => s.Player.WorldReputation);
        if (c.clubRep[0] > 0 || c.clubRep[1] < 1e4)
          preds.push((s) => s.ClubJob !== null && s.ClubJob.Reputation >= c.clubRep[0] && s.ClubJob.Reputation <= c.clubRep[1]);
        if (c.contract > -1) {
          switch (c.contract) {
            case 0:
              preds.push((s) => s.ClubJob === null);
              break;
            case 1:
              preds.push((s) => {
                const k = s.Contract;
                if (!k) return false;
                if (k.ContractExpires.year > gd.year) return false;
                return !(k.ContractExpires.year === gd.year && k.ContractExpires.day > gd.day);
              });
              break;
            case 2:
              preds.push((s) => {
                const k = s.Contract;
                if (!k) return false;
                if (k.ContractExpires.year > gd.year + 1) return false;
                return !(k.ContractExpires.year === gd.year + 1 && k.ContractExpires.day > gd.day);
              });
              break;
            case 3:
              preds.push((s) => {
                const k = s.Contract;
                if (!k) return false;
                if (k.DateStarted.year < 2001) return false;
                if (k.DateStarted.year === 2001 && k.DateStarted.day < 244) return false;
                const years = F.cmAge(k.DateStarted, s.DateOfBirth) >= 28 ? 2 : 3;
                if (k.DateStarted.year + years > gd.year) return false;
                return !(k.DateStarted.year + years === gd.year && k.DateStarted.day > gd.day);
              });
              break;
            default:
              break;
          }
        }
        if (c.bosman) preds.push((s) => s.Contract !== null && s.Contract.LeavingOnBosman);
        if (c.notTransferArranged) preds.push((s) => s.Contract !== null && s.Contract.TransferArrangedFor === null);
        const clause = (opt, field) => {
          if (!opt.on) return;
          preds.push((s) => s.Contract !== null && (opt.active ? s.Contract[field] === 2 : s.Contract[field] >= 1));
        };
        clause(c.nonPromotion, "NonPromotionRC");
        clause(c.relegation, "RelegationRC");
        clause(c.nonPlaying, "NonPlayingRC");
        if (c.minimumFee) preds.push((s) => s.Contract !== null && s.Contract.MinimumFeeRC >= 1);
        if (c.releaseFee[0] > 0 || c.releaseFee[1] > 0) {
          const [mn, mx] = [c.releaseFee[0], upper(c.releaseFee[1])];
          preds.push((s) => s.Contract !== null && s.Contract.ReleaseFee >= mn && s.Contract.ReleaseFee <= mx);
        }
        if (c.transferStatus > -1) preds.push((s) => s.Contract !== null && F.transferStatusIndex(s.Contract.TransferStatus) === c.transferStatus);
        if (c.squadStatus > -1) preds.push((s) => s.Contract !== null && F.squadStatusIndex(s.Contract.SquadStatus) === c.squadStatus);
        if (c.contractType > -1) {
          const allowed = [
            [129, 193],
            [130, 194],
            [133, 197],
            [134, 135, 198, 199],
            [1, 65],
            [2, 66],
            [5, 69],
            [6, 7, 70, 71]
          ][c.contractType];
          preds.push((s) => s.Contract !== null && allowed.includes(s.Contract.ContractType));
        }
        if (c.value[0] > 0 || c.value[1] > 0) {
          const [mn, mx] = [c.value[0], upper(c.value[1])];
          preds.push((s) => s.Value >= mn && s.Value <= mx);
        }
        if (c.wage[0] > 0 || c.wage[1] > 0) {
          const [mn, mx] = [c.wage[0], upper(c.wage[1])];
          preds.push((s) => s.Contract !== null && s.Contract.Wage >= mn && s.Contract.Wage <= mx);
        }
        for (const [key, , rec, field] of ATTRIBUTES) {
          const [mn, mx] = c.attrs[key];
          if (mn > 0 || mx < 20) preds.push(rec === "p" ? (s) => s.Player[field] >= mn && s.Player[field] <= mx : (s) => s[field] >= mn && s[field] <= mx);
        }
        return preds;
      }
      async function searchPlayers(db, criteria, { onStatus, onProgress, yieldUI } = {}) {
        const preds = buildPredicates(criteria, db);
        const tick = () => new Promise((r) => setTimeout(r, 0));
        if (onStatus) onStatus("Checking Players");
        const out = [];
        const total = db.staff.length;
        for (let i = 0; i < total; i++) {
          const s = db.staff[i];
          if (s.Player === null) continue;
          let ok = true;
          for (let p = 0; p < preds.length; p++) if (!preds[p](s)) {
            ok = false;
            break;
          }
          if (ok) out.push(s);
          if (i % 4e3 === 0) {
            if (onProgress) onProgress(Math.trunc((i + 1) / total * 100));
            if (yieldUI) await tick();
          }
        }
        if (onProgress) onProgress(100);
        return out;
      }
      module.exports = {
        ATTRIBUTES,
        CONTRACT_OPTIONS,
        TRANSFER_STATUS_OPTIONS,
        SQUAD_STATUS_OPTIONS,
        CONTRACT_TYPE_OPTIONS,
        defaultCriteria,
        buildPredicates,
        searchPlayers
      };
    }
  });

  // src/core/plsTrailer.js
  var require_plsTrailer = __commonJS({
    "src/core/plsTrailer.js"(exports, module) {
      "use strict";
      module.exports = {
        END: "8100141484a8aa4410000000000000000000800000000000ffffffffff01ffffffffff0005010101010101010101010101010101010101010101010101010101010101011414141414141414141414141414141414141414141414141414141414141400000101010101010101010101011414141414141414141414140000000000000000000000000000000000000000000000000000000000000000000000008100000004000000ffff00000000010001fffffffff2fffff2",
        INTERESTED: "810014148428ab4410000000000000000000800000000000ffffffffff01ffffffffff0005010101010101010101010101010101010101010101010101010101010101011414141414141414141414141414141414141414141414141414141414141400000101010101010101010101011414141414141414141414140000000000000000000000000000000000000000000000000000000000000000000000008100000004000000ffff00000000010001fffffffff2fffff2"
      };
    }
  });

  // src/core/pls.js
  var require_pls = __commonJS({
    "src/core/pls.js"(exports, module) {
      "use strict";
      var HEADER_SIZE = 371;
      var RECORD_SIZE = 45;
      var TRAILER_SIZE = 186;
      var FIXED_OVERHEAD = HEADER_SIZE + TRAILER_SIZE;
      var COUNT_OFFSET = 367;
      var SIGNATURE = [158, 74, 2, 0];
      var hex = (s) => Uint8Array.from(s.match(/../g).map((h) => parseInt(h, 16)));
      var TRAILERS = require_plsTrailer();
      var TRAILER_END = hex(TRAILERS.END);
      var TRAILER_INTERESTED = hex(TRAILERS.INTERESTED);
      var ascii = (s) => Array.from(s, (c) => c.charCodeAt(0));
      function writeOriginal(players, { interested = false } = {}) {
        const n = players.length;
        const out = new Uint8Array(HEADER_SIZE + n * RECORD_SIZE + TRAILER_SIZE);
        const dv = new DataView(out.buffer);
        out.set([158, 74, 2, 0, 1, 4], 0);
        out.set(ascii("CM Scout Search"), 6);
        out.set(ascii("Michael Nygreen"), 6 + 15 + 86);
        out.set([126, 104, 0, 0, 250, 0, 0, 0], 6 + 15 + 86 + 15 + 237);
        dv.setInt32(COUNT_OFFSET, n, true);
        let o = HEADER_SIZE;
        for (const s of players) {
          dv.setInt32(o, s.FirstName ? s.FirstName.ID : -1, true);
          dv.setInt32(o + 4, s.SecondName ? s.SecondName.ID : -1, true);
          dv.setInt32(o + 8, s.CommonName ? s.CommonName.ID : -1, true);
          dv.setInt32(o + 12, s.ID, true);
          dv.setUint16(o + 16, s.DateOfBirth.day, true);
          dv.setUint16(o + 18, s.DateOfBirth.year, true);
          dv.setInt32(o + 20, s.DateOfBirth.leap, true);
          out[o + 44] = 255;
          o += RECORD_SIZE;
        }
        out.set(interested ? TRAILER_INTERESTED : TRAILER_END, out.length - TRAILER_SIZE);
        return out;
      }
      function applyFix(input, { keepFlag = false } = {}) {
        if (input.length < FIXED_OVERHEAD) throw new Error("File too small");
        for (let i = 0; i < 4; i++) if (input[i] !== SIGNATURE[i]) throw new Error("Not a CM scout list (wrong signature)");
        const dvIn = new DataView(input.buffer, input.byteOffset, input.byteLength);
        const count = dvIn.getUint32(COUNT_OFFSET, true);
        if (count >= 2147483648) throw new Error("Invalid player count");
        if (input.length !== count * RECORD_SIZE + FIXED_OVERHEAD) throw new Error("Unexpected file size");
        const out = Uint8Array.from(input);
        out[4] = 1;
        out[5] = 1;
        out.fill(0, 6, 6 + 357);
        for (let i = 0; i < count; i++) {
          const o = HEADER_SIZE + i * RECORD_SIZE + 24;
          out[o] = 205;
          out[o + 1] = 0;
          out[o + 2] = 209;
          out[o + 3] = 7;
          out.fill(0, o + 4, o + 20);
        }
        const tail = out.length - TRAILER_SIZE;
        if (!keepFlag) {
          out.set(TRAILER_INTERESTED, tail);
        }
        out[tail + 170] = 0;
        return out;
      }
      function writeList(players, { interested = false, fixForCm0102 = true } = {}) {
        const raw = writeOriginal(players, { interested });
        return fixForCm0102 ? applyFix(raw, { keepFlag: true }) : raw;
      }
      module.exports = { writeOriginal, applyFix, writeList, TRAILER_END, TRAILER_INTERESTED, HEADER_SIZE, RECORD_SIZE, TRAILER_SIZE };
    }
  });

  // src/core/writers.js
  var require_writers = __commonJS({
    "src/core/writers.js"(exports, module) {
      "use strict";
      function writeCsv(players, columns, getText) {
        const lines = [columns.map((c) => c.caption).join(";")];
        for (const s of players) lines.push(columns.map((c) => getText(c.id, s)).join(";"));
        return lines.join("\r\n") + "\r\n";
      }
      function writeTxt(players, columns, getText) {
        const rows = players.map((s) => columns.map((c) => getText(c.id, s)));
        const sizes = columns.map((c, i) => {
          let m = c.caption.length;
          for (const r of rows) if (r[i].length > m) m = r[i].length;
          return m + 1;
        });
        const cell = (i, text) => (i === 0 ? "" : "| ") + text + " ".repeat(sizes[i] - text.length);
        const out = ["***This list was automatically written by CM Scout***", ""];
        out.push(columns.map((c, i) => cell(i, c.caption)).join("") + "|");
        out.push(sizes.map((sz, i) => (i === 0 ? "" : "| ") + " ".repeat(sz)).join("") + "|");
        for (const r of rows) out.push(r.map((t, i) => cell(i, t)).join("") + "|");
        return out.join("\r\n") + "\r\n";
      }
      module.exports = { writeCsv, writeTxt };
    }
  });

  // src/core/index.js
  var require_index = __commonJS({
    "src/core/index.js"(exports, module) {
      module.exports = {
        ...require_format(),
        cm: require_cmfunctions(),
        scout: require_scout(),
        roles: require_roleRating(),
        columns: require_columns(),
        search: require_search(),
        pls: require_pls(),
        writers: require_writers()
      };
    }
  });
  return require_index();
})();
