"use strict";
var CM = (() => {
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __commonJS = (cb, mod) => function __require() {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  };

  // lib/cm0102-core/dist/src/errors.js
  var require_errors = __commonJS({
    "lib/cm0102-core/dist/src/errors.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.CMError = void 0;
      var CMError = class extends Error {
        constructor(message, code = "cm") {
          super(message);
          this.code = code;
          this.name = "CMError";
        }
      };
      exports.CMError = CMError;
    }
  });

  // lib/cm0102-core/dist/src/text.js
  var require_text = __commonJS({
    "lib/cm0102-core/dist/src/text.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.decodeText = decodeText;
      exports.canEncodeText = canEncodeText;
      exports.encodeTextBytes = encodeTextBytes;
      exports.writeText = writeText;
      var errors_1 = require_errors();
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
      function tables(map) {
        const dec = [];
        for (let b = 0; b < 256; b++)
          dec.push(String.fromCharCode(b));
        for (const [b, cp] of map)
          dec[b] = String.fromCodePoint(cp);
        const enc = /* @__PURE__ */ new Map();
        dec.forEach((ch, b) => enc.set(ch.codePointAt(0), b));
        return { dec, enc };
      }
      var TABLES = {
        "windows-1252": tables(W1252_HIGH.map((cp, i) => [128 + i, cp]))
      };
      function decodeText(bytes, offset = 0, size = bytes.length - offset, encoding = "windows-1252") {
        const dec = TABLES[encoding].dec;
        let s = "";
        const end = Math.min(offset + size, bytes.length);
        for (let i = offset; i < end; i++) {
          const b = bytes[i];
          if (b === 0)
            break;
          s += dec[b];
        }
        return s;
      }
      function canEncodeText(s, encoding = "windows-1252") {
        const enc = TABLES[encoding].enc;
        for (const ch of s)
          if (!enc.has(ch.codePointAt(0)))
            return false;
        return true;
      }
      function encodeTextBytes(s, encoding = "windows-1252") {
        const enc = TABLES[encoding].enc;
        const out = [];
        for (const ch of s) {
          const b = enc.get(ch.codePointAt(0));
          if (b === void 0)
            throw new errors_1.CMError(`"${s}" holds a character the game cannot show ("${ch}")`, "text_char");
          if (b === 0)
            throw new errors_1.CMError(`"${s}" holds a 0 character`, "text_char");
          out.push(b);
        }
        return Uint8Array.from(out);
      }
      function writeText(bytes, offset, size, s, opts = {}) {
        const b = encodeTextBytes(s, opts.encoding);
        const max = opts.fill ? size : size - 1;
        if (b.length > max)
          throw new errors_1.CMError(`"${s}" is too long: at most ${max} characters`, "text_long");
        bytes.fill(0, offset, offset + size);
        bytes.set(b, offset);
      }
    }
  });

  // lib/cm0102-core/dist/src/schema.js
  var require_schema = __commonJS({
    "lib/cm0102-core/dist/src/schema.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.SUPPORTED_SCHEMA_VERSIONS = void 0;
      exports.scalarSize = scalarSize;
      exports.loadSchema = loadSchema;
      exports.recordLayout = recordLayout;
      exports.ratingRule = ratingRule;
      var errors_1 = require_errors();
      exports.SUPPORTED_SCHEMA_VERSIONS = [1];
      var SCALAR_SIZE = { s8: 1, u8: 1, s16: 2, u16: 2, s32: 4, u32: 4, s64: 8, f32: 4, f64: 8 };
      function scalarSize(t) {
        return SCALAR_SIZE[t];
      }
      function loadSchema(json) {
        const s = typeof json === "string" ? JSON.parse(json) : json;
        if (!s || typeof s !== "object" || typeof s.schema_version !== "number" || !s.records || !s.tables || !s.save || !s.database)
          throw new errors_1.CMError("this is not a schema.json of CM 01/02 Bosman Edition", "schema_bad");
        if (!exports.SUPPORTED_SCHEMA_VERSIONS.includes(s.schema_version))
          throw new errors_1.CMError(`schema.json has schema version ${s.schema_version}; this library reads version ${exports.SUPPORTED_SCHEMA_VERSIONS.join(", ")}`, "schema_version");
        if (s.byte_order !== "little")
          throw new errors_1.CMError("schema.json: byte order is not little endian", "schema_bad");
        return s;
      }
      var STAFF_OVERLAY = [
        { name: "year_of_birth", offset: 24, type: "s16" },
        // schema.json calls it "age": it holds the YEAR of birth in a database (0 or 1900 = generated person)
        { name: "caps", offset: 34, type: "u8" },
        { name: "goals", offset: 35, type: "u8" }
      ];
      var OVERLAYS = {
        staff: [...STAFF_OVERLAY, { name: "squad_type", offset: 94, type: "u8" }, { name: "class", offset: 95, type: "u8" }, { name: "valuation", offset: 96, type: "u8" }],
        staff_file: STAFF_OVERLAY,
        player: [{ name: "squad_number", offset: 4, type: "s8" }],
        non_player: [
          { name: "attacking", offset: 14, type: "u8" },
          { name: "business", offset: 15, type: "u8" },
          { name: "coaching", offset: 16, type: "u8" },
          { name: "coaching_gks", offset: 17, type: "u8" },
          { name: "coaching_technique", offset: 18, type: "u8" },
          { name: "directness", offset: 19, type: "u8" },
          { name: "discipline", offset: 20, type: "u8" },
          { name: "free_roles", offset: 21, type: "u8" },
          { name: "interference", offset: 22, type: "u8" },
          { name: "judgement", offset: 23, type: "u8" },
          { name: "judging_potential", offset: 24, type: "u8" },
          { name: "man_handling", offset: 25, type: "u8" },
          { name: "marking_np", offset: 26, type: "u8" },
          { name: "motivating", offset: 27, type: "u8" },
          { name: "offside", offset: 28, type: "u8" },
          { name: "patience", offset: 29, type: "u8" },
          { name: "physiotherapy", offset: 30, type: "u8" },
          { name: "pressing", offset: 31, type: "u8" },
          { name: "resources", offset: 32, type: "u8" },
          { name: "tactics", offset: 33, type: "u8" },
          { name: "youngsters", offset: 34, type: "u8" },
          { name: "formation_preferred", offset: 67, type: "s8" }
        ],
        club: [
          { name: "last_position", offset: 95, type: "s8" },
          { name: "professional_status", offset: 100, type: "s8" },
          { name: "cash", offset: 101, type: "s32" },
          { name: "attendance", offset: 115, type: "s32" },
          { name: "min_attendance", offset: 119, type: "s32" },
          { name: "max_attendance", offset: 123, type: "s32" },
          { name: "training", offset: 127, type: "s8" },
          { name: "plc", offset: 130, type: "s8" }
        ]
      };
      var TYPE_SIZE = { s8: 1, u8: 1, s16: 2, u16: 2, s32: 4, u32: 4 };
      function applyOverlay(layout, rname) {
        const list = OVERLAYS[rname];
        if (!list)
          return layout;
        const fields = layout.fields.slice();
        const byName = new Map(layout.byName);
        for (const o of list) {
          const size = o.size ?? TYPE_SIZE[o.type];
          const end = o.offset + size * (o.count ?? 1);
          const over = fields.filter((f) => f.offset < end && f.offset + f.size * f.count > o.offset);
          if (!over.length)
            continue;
          const lo = Math.min(...over.map((f) => f.offset)), hi = Math.max(...over.map((f) => f.offset + f.size * f.count));
          const nf = { name: o.name, offset: o.offset, type: o.type, size, count: o.count ?? 1 };
          if (lo < o.offset || hi > end) {
            const f0 = over[0];
            if (over.length !== 1 || f0.count === 1 || f0.size !== size)
              continue;
          }
          const at = fields.indexOf(over[0]);
          const sameByte = over.length === 1 && over[0].offset === o.offset && over[0].size * over[0].count === size * (o.count ?? 1);
          const keep = !sameByte && over.length === 1 && over[0].count > 1;
          if (keep) {
            const a = over[0];
            const idx = (o.offset - a.offset) / a.size;
            const pieces = [];
            if (idx > 0)
              pieces.push({ ...a, name: a.name + "_a" + idx, count: idx });
            pieces.push(nf);
            if (idx + 1 < a.count)
              pieces.push({ ...a, name: a.name + "_b" + idx, offset: o.offset + size, count: a.count - idx - 1 });
            fields.splice(at, 1, ...pieces);
            for (const q of pieces)
              byName.set(q.name, q);
            byName.set(a.name, a);
          } else {
            fields.splice(at, over.length, nf);
          }
          for (const f of over)
            if (!byName.has(f.name) || byName.get(f.name) !== f)
              byName.set(f.name, f);
          byName.set(o.name, nf);
        }
        fields.sort((a, b) => a.offset - b.offset);
        return { ...layout, fields, byName };
      }
      var layoutCache = /* @__PURE__ */ new WeakMap();
      function recordLayout(schema, name, opts = {}) {
        const named = opts.named !== false;
        const dbNames = named && opts.dbNames === true;
        let cache = layoutCache.get(schema);
        if (!cache) {
          cache = /* @__PURE__ */ new Map();
          layoutCache.set(schema, cache);
        }
        const ck = (named ? name : name + "\0base") + (dbNames ? "\0db" : "");
        const hit = cache.get(ck);
        if (hit)
          return hit;
        const compile = (rname) => {
          const rec = schema.records[rname] ?? schema.save.own_parts[rname];
          if (!rec || typeof rec !== "object" || !Array.isArray(rec.fields))
            throw new errors_1.CMError(`schema.json has no record "${rname}"`, "schema_record");
          const fields = rec.fields.map((f) => {
            const one = f.type === "text" ? f.size : f.size / f.count;
            if (!Number.isInteger(one) || one <= 0 || f.offset + f.size > rec.size)
              throw new errors_1.CMError(`schema.json: field ${rname}.${f.name} does not fit its record`, "schema_bad");
            return { name: f.name, offset: f.offset, type: f.type, size: one, count: f.type === "text" ? 1 : f.count, target: f.target };
          });
          return { name, size: rec.size, fields, byName: new Map(fields.map((f) => [f.name, f])) };
        };
        let layout = compile(name);
        const list = named ? schema.named_records?.[name] : void 0;
        if (list && list.length) {
          const base = layout;
          const n = compile(list[list.length - 1]);
          if (n.size === base.size) {
            const byName = new Map(n.byName);
            for (const f of base.fields)
              if (!byName.has(f.name))
                byName.set(f.name, f);
            layout = { name, size: n.size, fields: n.fields, byName, namedAs: list[list.length - 1] };
          }
        }
        if (dbNames)
          layout = applyOverlay(layout, name);
        cache.set(ck, layout);
        return layout;
      }
      function ratingRule(schema) {
        return schema.tables.player?.save?.ratings ?? null;
      }
    }
  });

  // lib/cm0102-core/dist/src/table.js
  var require_table = __commonJS({
    "lib/cm0102-core/dist/src/table.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.Table = void 0;
      exports.readValue = readValue;
      exports.writeValue = writeValue;
      var errors_1 = require_errors();
      var text_1 = require_text();
      var Table = class {
        constructor(name, layout, parts) {
          this.name = name;
          this.layout = layout;
          this.parts = parts;
          this.starts = [];
          this.encoding = "windows-1252";
          let n = 0;
          for (const p of parts) {
            if (p.offset + p.rows * layout.size > p.bytes.length)
              throw new errors_1.CMError(`${p.name}: ${p.rows} rows of ${layout.name} do not fit`, "table_size");
            this.starts.push(n);
            n += p.rows;
          }
          this.length = n;
        }
        field(name) {
          const f = this.layout.byName.get(name);
          if (!f)
            throw new errors_1.CMError(`${this.layout.name} has no field "${name}"`, "field");
          return f;
        }
        hasField(name) {
          return this.layout.byName.has(name);
        }
        /** The part, and the byte offset in it, of a row */
        locate(row) {
          if (!Number.isInteger(row) || row < 0 || row >= this.length)
            throw new errors_1.CMError(`${this.name}: no row ${row} (rows 0 to ${this.length - 1})`, "row");
          let k = this.parts.length - 1;
          while (this.starts[k] > row)
            k--;
          const part = this.parts[k];
          return { part, at: part.offset + (row - this.starts[k]) * this.layout.size };
        }
        /** The bytes of a row (a view: writing it changes the table without marking it; use setBytes) */
        rowBytes(row) {
          const { part, at } = this.locate(row);
          return part.bytes.subarray(at, at + this.layout.size);
        }
        setRowBytes(row, bytes) {
          if (bytes.length !== this.layout.size)
            throw new errors_1.CMError(`a ${this.layout.name} row is ${this.layout.size} bytes`, "row_size");
          const { part, at } = this.locate(row);
          part.bytes.set(bytes, at);
          part.onChange?.();
        }
        /** The value of a field. A field of count > 1 gives an array, unless `index` names one element. */
        get(row, name, index) {
          const f = this.field(name);
          const { part, at } = this.locate(row);
          if (f.count > 1 && index === void 0) {
            const out = [];
            for (let i2 = 0; i2 < f.count; i2++)
              out.push(readValue(part.bytes, at + f.offset + i2 * f.size, f, this.encoding));
            return out;
          }
          const i = index ?? 0;
          if (!(i >= 0 && i < f.count))
            throw new errors_1.CMError(`${this.layout.name}.${name} has no element ${i}`, "field");
          return readValue(part.bytes, at + f.offset + i * f.size, f, this.encoding);
        }
        /** Writes a field (one element with `index`, or all elements from an array). Checks the range of the type. */
        set(row, name, value, index) {
          const f = this.field(name);
          const { part, at } = this.locate(row);
          if (f.count > 1 && index === void 0) {
            if (!Array.isArray(value) || value.length !== f.count)
              throw new errors_1.CMError(`${this.layout.name}.${name} takes ${f.count} values`, "value");
            value.forEach((v, i) => writeValue(part.bytes, at + f.offset + i * f.size, f, v, this.encoding));
          } else {
            const i = index ?? 0;
            if (!(i >= 0 && i < f.count))
              throw new errors_1.CMError(`${this.layout.name}.${name} has no element ${i}`, "field");
            writeValue(part.bytes, at + f.offset + i * f.size, f, value, this.encoding);
          }
          part.onChange?.();
        }
        /** The row as an object of all its fields */
        read(row) {
          const o = {};
          for (const f of this.layout.fields)
            o[f.name] = this.get(row, f.name);
          return o;
        }
        /** A link field followed to a row of `target`: the row, or -1 for no record / a value past the target table
         *  (schema.json: an app reads such values as no record and leaves them as they are). */
        link(row, name, target, index) {
          const v = this.get(row, name, index);
          const n = typeof target === "number" ? target : target.length;
          return v >= 0 && v < n ? v : -1;
        }
        *rows() {
          for (let i = 0; i < this.length; i++)
            yield i;
        }
      };
      exports.Table = Table;
      function dv(b) {
        return new DataView(b.buffer, b.byteOffset, b.byteLength);
      }
      function readValue(b, o, f, enc = "windows-1252") {
        const d = dv(b);
        switch (f.type) {
          case "s8":
            return d.getInt8(o);
          case "u8":
            return d.getUint8(o);
          case "s16":
            return d.getInt16(o, true);
          case "u16":
            return d.getUint16(o, true);
          case "s32":
          case "link":
            return d.getInt32(o, true);
          case "u32":
            return d.getUint32(o, true);
          case "s64":
            return d.getBigInt64(o, true);
          case "f32":
            return d.getFloat32(o, true);
          case "f64":
            return d.getFloat64(o, true);
          case "text":
            return (0, text_1.decodeText)(b, o, f.size, enc);
          case "date":
            return { day: d.getInt16(o, true), year: d.getUint16(o + 2, true), leap: d.getUint32(o + 4, true) };
        }
      }
      var RANGE = {
        s8: [-128, 127],
        u8: [0, 255],
        s16: [-32768, 32767],
        u16: [0, 65535],
        s32: [-2147483648, 2147483647],
        u32: [0, 4294967295],
        link: [-2147483648, 2147483647]
      };
      function writeValue(b, o, f, v, enc = "windows-1252") {
        const d = dv(b);
        const r = RANGE[f.type];
        if (r) {
          if (typeof v !== "number" || !Number.isInteger(v) || v < r[0] || v > r[1])
            throw new errors_1.CMError(`${f.name}: ${v} is not a whole number from ${r[0]} to ${r[1]}`, "value");
        }
        switch (f.type) {
          case "s8":
            d.setInt8(o, v);
            return;
          case "u8":
            d.setUint8(o, v);
            return;
          case "s16":
            d.setInt16(o, v, true);
            return;
          case "u16":
            d.setUint16(o, v, true);
            return;
          case "s32":
          case "link":
            d.setInt32(o, v, true);
            return;
          case "u32":
            d.setUint32(o, v, true);
            return;
          case "s64":
            d.setBigInt64(o, BigInt(v), true);
            return;
          case "f32":
            d.setFloat32(o, Number(v), true);
            return;
          case "f64":
            d.setFloat64(o, Number(v), true);
            return;
          case "text":
            (0, text_1.writeText)(b, o, f.size, String(v), { encoding: enc });
            return;
          case "date": {
            const x = v;
            if (!x || ![x.day, x.year, x.leap].every(Number.isInteger))
              throw new errors_1.CMError(`${f.name}: not a date`, "value");
            d.setInt16(o, x.day, true);
            d.setUint16(o + 2, x.year, true);
            d.setUint32(o + 4, x.leap, true);
            return;
          }
        }
      }
    }
  });

  // lib/cm0102-core/dist/src/rle.js
  var require_rle = __commonJS({
    "lib/cm0102-core/dist/src/rle.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.rleDecode = rleDecode;
      exports.rleEncode = rleEncode;
      var errors_1 = require_errors();
      function rleDecode(raw, size) {
        const out = new Uint8Array(size);
        let i = 0, n = 0;
        const len = raw.length;
        while (n < size) {
          if (i >= len)
            throw new errors_1.CMError(`a compressed part ends early (${n} of ${size} bytes)`, "rle_short");
          const b = raw[i++];
          if (b < 129)
            out[n++] = b;
          else {
            if (i >= len)
              throw new errors_1.CMError("a compressed part ends inside a run", "rle_short");
            const c = b - 128, v = raw[i++];
            if (n + c > size)
              throw new errors_1.CMError("a run passes the end of its part", "rle_bad");
            out.fill(v, n, n + c);
            n += c;
          }
        }
        return { data: out, used: i };
      }
      function rleEncode(data) {
        const out = new Uint8Array(data.length * 2 + 16);
        let o = 0, i = 0;
        const n = data.length;
        while (i < n) {
          const b = data[i];
          let j = i + 1;
          while (j < n && data[j] === b && j - i < 127)
            j++;
          const count = j - i;
          if (count < 2 && b < 129)
            out[o++] = b;
          else {
            out[o++] = count + 128;
            out[o++] = b;
          }
          i = j;
        }
        return out.slice(0, o);
      }
    }
  });

  // lib/cm0102-core/dist/src/container.js
  var require_container = __commonJS({
    "lib/cm0102-core/dist/src/container.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.SaveContainer = exports.NAME_SIZE = exports.MAX_PARTS = exports.ENTRY_SIZE = exports.ENTRIES_OFFSET = exports.HEADER_SIZE = void 0;
      var errors_1 = require_errors();
      var rle_1 = require_rle();
      var text_1 = require_text();
      exports.HEADER_SIZE = 268012;
      exports.ENTRIES_OFFSET = 12;
      exports.ENTRY_SIZE = 268;
      exports.MAX_PARTS = 1e3;
      exports.NAME_SIZE = 260;
      var MERGED_MARK = [66, 69, 80, 65, 82, 84, 83, 49];
      var SaveContainer = class {
        constructor(file) {
          this.list = [];
          if (file.length < exports.HEADER_SIZE)
            throw new errors_1.CMError("this file is too small to be a CM 01/02 saved game", "sav_bad");
          const d = new DataView(file.buffer, file.byteOffset, file.byteLength);
          this.version = d.getInt32(0, true);
          this.unknown = d.getInt32(4, true);
          const count = d.getInt32(8, true);
          if (![1, 2, 3, 4].includes(this.version) || count < 0 || count > exports.MAX_PARTS)
            throw new errors_1.CMError(`this is not a CM 01/02 saved game (version ${this.version}, ${count} parts)`, "sav_bad");
          this.originalCompressed = this.compressed;
          this.header = file.slice(0, exports.HEADER_SIZE);
          for (let k = 0; k < count; k++) {
            const e = exports.ENTRIES_OFFSET + k * exports.ENTRY_SIZE;
            const offset = d.getUint32(e, true), size = d.getUint32(e + 4, true);
            const name = (0, text_1.decodeText)(file, e + 8, exports.NAME_SIZE);
            if (offset < exports.HEADER_SIZE || offset > file.length)
              throw new errors_1.CMError(`part ${name}: its offset ${offset} lies outside the file`, "sav_bad");
            this.list.push({ index: k, name, size, offset, raw: new Uint8Array(0), data: null, changed: false, mergedIn: null });
          }
          const order = [...this.list].sort((a, b) => a.offset - b.offset);
          order.forEach((p, i) => {
            p.raw = file.subarray(p.offset, i + 1 < order.length ? order[i + 1].offset : file.length);
          });
          for (const p of this.list) {
            if (!this.compressed && p.raw.length < p.size)
              throw new errors_1.CMError(`part ${p.name} is cut short`, "sav_bad");
          }
          for (const p of [...this.list])
            if (p.name.toLowerCase().endsWith(".parts"))
              this.addVirtual(p);
        }
        get compressed() {
          return this.version === 2 || this.version === 4;
        }
        /** Store every part compressed (true) or as it is (false). Version 1 <-> 2, 3 <-> 4. */
        setCompressed(on) {
          if (on === this.compressed)
            return;
          for (const p of this.realParts())
            this.read(p.name);
          this.version = on ? this.version === 1 ? 2 : 4 : this.version === 2 ? 1 : 3;
        }
        /** The parts in the header's order, then the files of merged parts */
        get parts() {
          return this.list;
        }
        realParts() {
          return this.list.filter((p) => p.mergedIn === null);
        }
        find(name) {
          const n = name.toLowerCase();
          return this.list.find((p) => p.name.toLowerCase() === n) ?? null;
        }
        has(name) {
          return this.find(name) !== null;
        }
        need(name) {
          const p = this.find(name);
          if (!p)
            throw new errors_1.CMError(`the save has no part "${name}"`, "sav_part");
          return p;
        }
        /** The decoded bytes of a part (the same array each time: changing it and calling markChanged edits the part) */
        read(name) {
          const p = this.need(name);
          if (!p.data) {
            if (this.originalCompressed) {
              p.data = (0, rle_1.rleDecode)(p.raw, p.size).data;
            } else
              p.data = p.raw.slice(0, p.size);
          }
          return p.data;
        }
        markChanged(name) {
          const p = this.need(name);
          if (p.mergedIn)
            throw new errors_1.CMError(`${p.name} is a file inside ${p.mergedIn}; this library does not change those`, "sav_merged");
          if (!p.data)
            this.read(name);
          p.changed = true;
        }
        /** Replaces the bytes of a part (its size may change; the size of a table part must stay a whole number of rows) */
        write(name, data) {
          const p = this.need(name);
          if (p.mergedIn)
            throw new errors_1.CMError(`${p.name} is a file inside ${p.mergedIn}; this library does not change those`, "sav_merged");
          p.data = data;
          p.size = data.length;
          p.changed = true;
        }
        /** Adds a part after the others */
        add(name, data) {
          if (this.has(name))
            throw new errors_1.CMError(`the save already has a part "${name}"`, "sav_part");
          const real = this.realParts();
          if (real.length >= exports.MAX_PARTS)
            throw new errors_1.CMError("the save holds the most parts it can (1000)", "sav_full");
          if ((0, text_1.encodeTextBytes)(name).length >= exports.NAME_SIZE)
            throw new errors_1.CMError("a part name has at most 259 bytes", "sav_part");
          const p = { index: real.length, name, size: data.length, offset: -1, raw: new Uint8Array(0), data, changed: true, mergedIn: null };
          this.list.splice(real.length, 0, p);
          return p;
        }
        /** The bytes of the saved game */
        toBytes() {
          const real = this.realParts();
          const header = this.header.slice();
          const hd = new DataView(header.buffer);
          hd.setInt32(0, this.version, true);
          hd.setInt32(8, real.length, true);
          const recode = this.compressed !== this.originalCompressed;
          const blobs = [];
          let at = exports.HEADER_SIZE;
          const order = real.filter((p) => p.offset >= 0).sort((a, b) => a.offset - b.offset).concat(real.filter((p) => p.offset < 0));
          for (const p of order) {
            let raw;
            if (p.changed || recode) {
              const data = p.data ?? this.read(p.name);
              raw = this.compressed ? (0, rle_1.rleEncode)(data) : data;
            } else
              raw = p.raw;
            const e = exports.ENTRIES_OFFSET + p.index * exports.ENTRY_SIZE;
            if (p.offset < 0) {
              header.fill(0, e, e + exports.ENTRY_SIZE);
              header.set((0, text_1.encodeTextBytes)(p.name), e + 8);
            }
            hd.setUint32(e, at, true);
            hd.setUint32(e + 4, p.size, true);
            blobs.push(raw);
            at += raw.length;
          }
          const out = new Uint8Array(at);
          out.set(header, 0);
          let o = exports.HEADER_SIZE;
          for (const b of blobs) {
            out.set(b, o);
            o += b.length;
          }
          return out;
        }
        addVirtual(m) {
          const data = this.read(m.name);
          if (!MERGED_MARK.every((c, i) => data[i] === c))
            return;
          const d = new DataView(data.buffer, data.byteOffset, data.byteLength);
          const count = d.getUint32(8, true);
          let at = 12;
          for (let k = 0; k < count; k++) {
            if (at + 4 > data.length)
              throw new errors_1.CMError(`${m.name} is cut short`, "sav_bad");
            const n = d.getUint32(at, true);
            const name = (0, text_1.decodeText)(data, at + 4, n);
            const size = d.getUint32(at + 4 + n, true);
            at += 8 + n;
            if (at + size > data.length)
              throw new errors_1.CMError(`${m.name} is cut short`, "sav_bad");
            const bytes = data.slice(at, at + size);
            this.list.push({ index: -1, name, size, offset: -1, raw: bytes, data: bytes, changed: false, mergedIn: m.name });
            at += size;
          }
        }
      };
      exports.SaveContainer = SaveContainer;
    }
  });

  // lib/cm0102-core/dist/src/sections.js
  var require_sections = __commonJS({
    "lib/cm0102-core/dist/src/sections.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.parseSectionedPart = parseSectionedPart;
      exports.sectionTable = sectionTable;
      var errors_1 = require_errors();
      var schema_1 = require_schema();
      var table_1 = require_table();
      var table_2 = require_table();
      function scalar(bytes, at, t) {
        return (0, table_1.readValue)(bytes, at, { type: t, size: (0, schema_1.scalarSize)(t) });
      }
      function parseSectionedPart(schema, partName, bytes) {
        const def = schema.save.sectioned_parts?.[partName];
        if (!def)
          throw new errors_1.CMError(`schema.json does not describe the part ${partName}`, "schema_part");
        let at = 0;
        const need = (n, what) => {
          if (at + n > bytes.length)
            throw new errors_1.CMError(`${partName}: the part ends inside ${what} (byte ${at})`, "section_bad");
        };
        const fieldOf = (siblings, ref) => {
          const [sec, field] = ref.split(".");
          const s = siblings.find((x) => x.name === sec);
          if (!s || !s.layout || s.recordsOffset === void 0 || !s.rows)
            throw new errors_1.CMError(`${partName}: ${ref} is not before its use`, "section_bad");
          const f = s.layout.byName.get(field);
          if (!f)
            throw new errors_1.CMError(`${partName}: ${ref} is not a field`, "section_bad");
          return Number((0, table_1.readValue)(bytes, s.recordsOffset + f.offset, f));
        };
        const readList = (sections2) => {
          const out = [];
          for (const s of sections2) {
            const p = { name: s.name, offset: at, present: true };
            if (s.optional && at >= bytes.length) {
              p.present = false;
              out.push(p);
              continue;
            }
            if (s.if_field !== void 0 && fieldOf(out, s.if_field) < (s.if_at_least ?? 0)) {
              p.present = false;
              out.push(p);
              continue;
            }
            if (s.value) {
              need((0, schema_1.scalarSize)(s.value), s.name);
              p.value = scalar(bytes, at, s.value);
              at += (0, schema_1.scalarSize)(s.value);
            } else {
              let n;
              if (s.count) {
                need((0, schema_1.scalarSize)(s.count), s.name);
                p.value = scalar(bytes, at, s.count);
                n = Number(p.value);
                at += (0, schema_1.scalarSize)(s.count);
              } else if (s.rows !== void 0)
                n = s.rows;
              else if (s.count_field)
                n = fieldOf(out, s.count_field);
              else
                throw new errors_1.CMError(`${partName}: section ${s.name} has no count`, "section_bad");
              if (n < 0)
                throw new errors_1.CMError(`${partName}: section ${s.name} has the count ${n}`, "section_bad");
              if (s.group) {
                p.repeats = [];
                for (let k = 0; k < n; k++)
                  p.repeats.push(readList(s.group));
              } else if (s.record) {
                const L = (0, schema_1.recordLayout)(schema, s.record);
                need(n * L.size, s.name);
                p.layout = L;
                p.recordsOffset = at;
                p.rows = n;
                at += n * L.size;
              }
            }
            out.push(p);
          }
          return out;
        };
        const sections = readList(def.sections);
        if (at !== bytes.length)
          throw new errors_1.CMError(`${partName}: ${bytes.length - at} bytes after the last section`, "section_bad");
        return { name: partName, sections, end: at };
      }
      function sectionTable(part, bytes, section, onChange) {
        const s = typeof section === "string" ? part.sections.find((x) => x.name === section) : section;
        if (!s || !s.layout || s.recordsOffset === void 0 || s.rows === void 0)
          throw new errors_1.CMError(`${part.name}: no records in section ${String(typeof section === "string" ? section : section.name)}`, "section_bad");
        return new table_2.Table(`${part.name}:${s.name}`, s.layout, [{ name: part.name, bytes, offset: s.recordsOffset, rows: s.rows, onChange }]);
      }
    }
  });

  // lib/cm0102-core/dist/src/save.js
  var require_save = __commonJS({
    "lib/cm0102-core/dist/src/save.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.SaveGame = exports.GAME_DATE_OFFSET = void 0;
      var errors_1 = require_errors();
      var container_1 = require_container();
      var schema_1 = require_schema();
      var table_1 = require_table();
      var sections_1 = require_sections();
      var text_1 = require_text();
      exports.GAME_DATE_OFFSET = 3944;
      var SaveGame = class _SaveGame {
        constructor(container, schema, opts = {}) {
          this.schema = schema;
          this.problems = [];
          this.tables = /* @__PURE__ */ new Map();
          this.schemaMismatch = null;
          this.container = container;
          const mark = schema.save.schema_mark.part;
          if (container.has(mark)) {
            const L = (0, schema_1.recordLayout)(schema, mark);
            const b = container.read(mark);
            const f = L.byName.get(schema.save.schema_mark.field);
            const rel = L.byName.get("game_release");
            this.savedSchemaVersion = b.length >= f.offset + f.size ? Number((0, table_1.readValue)(b, f.offset, f)) : null;
            this.gameRelease = rel && b.length >= rel.offset + rel.size ? String((0, table_1.readValue)(b, rel.offset, rel)) : null;
            if (this.savedSchemaVersion !== null && this.savedSchemaVersion !== schema.schema_version) {
              const msg = `the save was written with schema version ${this.savedSchemaVersion}; the schema.json in use is version ${schema.schema_version}`;
              if (opts.otherSchemaVersion === "allow")
                this.schemaMismatch = msg;
              else
                throw new errors_1.CMError(`the save was written with schema version ${this.savedSchemaVersion}; the schema.json in use is version ${schema.schema_version}`, "schema_version");
            }
          } else {
            this.savedSchemaVersion = null;
            this.gameRelease = null;
          }
        }
        /** Opens a save. A Bosman save of another schema version is refused unless `otherSchemaVersion: "allow"` (read-only
         *  viewers that warn instead; then schemaMismatch says why values may be wrong). */
        static open(file, schema, opts = {}) {
          return new _SaveGame(new container_1.SaveContainer(file), schema, opts);
        }
        /** true for a Bosman Edition save (it has parts named bosman_*) */
        get isBosman() {
          return this.container.parts.some((p) => p.name.toLowerCase().startsWith("bosman_"));
        }
        /** true when Bosman Editor (or another app that marks its changes) has changed the save */
        get isEdited() {
          return this.container.has(this.schema.save.edited_part.part);
        }
        /** The names of the tables that this save holds */
        tableNames() {
          return Object.entries(this.schema.tables).filter(([, t]) => t.save && t.save.parts.every((p) => this.container.has(p))).map(([k]) => k);
        }
        /** A table of the save, by its schema.json name (player, staff, club, nation, ...) */
        table(name) {
          const hit = this.tables.get(name);
          if (hit)
            return hit;
          const def = this.schema.tables[name]?.save;
          if (!def)
            throw new errors_1.CMError(`schema.json has no save table "${name}"`, "table");
          let L = (0, schema_1.recordLayout)(this.schema, def.record);
          if (def.ratings) {
            const rel = new Set(def.ratings.fields.map((f) => f.name));
            const fields = L.fields.map((f) => rel.has(f.name) ? { ...f, type: def.ratings.type } : f);
            const byField = new Map(L.fields.map((f, i) => [f, fields[i]]));
            L = { ...L, name: L.name, fields, byName: new Map([...L.byName].map(([n, f]) => [n, byField.get(f) ?? f])) };
          }
          const parts = def.parts.map((pn) => {
            if (!this.container.has(pn))
              throw new errors_1.CMError(`the save has no part ${pn}`, "sav_part");
            const bytes = this.container.read(pn);
            const rows = Math.floor(bytes.length / L.size);
            if (rows * L.size !== bytes.length) {
              this.problems.push({ table: name, part: pn, message: `${pn} holds ${bytes.length} bytes, not a whole number of ${L.size}-byte rows` });
            }
            return { name: pn, bytes, offset: 0, rows, onChange: () => this.container.markChanged(pn) };
          });
          const t = new table_1.Table(name, L, parts);
          this.tables.set(name, t);
          return t;
        }
        /** The layout of a sectioned part (contract.dat, scout_manager.dat) */
        sectioned(partName) {
          return (0, sections_1.parseSectionedPart)(this.schema, partName, this.container.read(partName));
        }
        /** The contracts of contract.dat (record "contract"); edits change the part in place */
        contracts() {
          const hit = this.tables.get("contract.dat:contracts");
          if (hit)
            return hit;
          const p = this.sectioned("contract.dat");
          const t = (0, sections_1.sectionTable)(p, this.container.read("contract.dat"), "contracts", () => this.container.markChanged("contract.dat"));
          this.tables.set("contract.dat:contracts", t);
          return t;
        }
        /** The game's date (general.dat) */
        get gameDate() {
          const b = this.container.read("general.dat");
          return (0, table_1.readValue)(b, exports.GAME_DATE_OFFSET, { type: "date", size: 8 });
        }
        /**
         * Adds or updates bosman_edited.dat (schema.json save.edited_part), which tells the Bosman Edition game that an
         * app changed the save. Opt-in: an app decides whether it marks its saves.
         */
        markEdited(appRelease) {
          const name = this.schema.save.edited_part.part;
          const L = (0, schema_1.recordLayout)(this.schema, name);
          const old = this.container.find(name);
          const b = new Uint8Array(Math.max(L.size, old?.size ?? 0));
          let count = 0;
          if (old) {
            const prev = this.container.read(name);
            b.set(prev.subarray(0, b.length));
            const f = L.byName.get("edit_count");
            if (prev.length >= f.offset + 4)
              count = Number((0, table_1.readValue)(prev, f.offset, f));
          }
          const d = new DataView(b.buffer);
          const at = (n) => L.byName.get(n).offset;
          d.setUint32(at("part_version"), 1, true);
          d.setUint32(at("length"), b.length, true);
          (0, text_1.writeText)(b, at("app_release"), L.byName.get("app_release").size, appRelease);
          d.setUint32(at("edit_count"), count + 1, true);
          d.setUint32(at("schema_version"), this.schema.schema_version, true);
          if (old)
            this.container.write(name, b);
          else
            this.container.add(name, b);
        }
        /** The bytes of the save, with every change */
        toBytes() {
          return this.container.toBytes();
        }
      };
      exports.SaveGame = SaveGame;
    }
  });

  // lib/cm0102-core/dist/src/database.js
  var require_database = __commonJS({
    "lib/cm0102-core/dist/src/database.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.Database = void 0;
      var errors_1 = require_errors();
      var schema_1 = require_schema();
      var DB = { dbNames: true };
      var table_1 = require_table();
      var text_1 = require_text();
      var HEADER = 8;
      var ENTRY = 67;
      var EXTRA_TABLE_IDS = { 22: { table: "preferences", record: "preferences" } };
      var Database = class {
        constructor(source, schema) {
          this.source = source;
          this.schema = schema;
          this.entries = [];
          this.problems = [];
          this.files = /* @__PURE__ */ new Map();
          this.dirty = /* @__PURE__ */ new Set();
          this.tables = /* @__PURE__ */ new Map();
          this.layouts = /* @__PURE__ */ new Map();
          const idxName = schema.database.index_file;
          const idx = source.read(idxName);
          if (!idx)
            throw new errors_1.CMError(`${idxName} is not in the folder`, "db_index");
          if (idx.length < HEADER)
            throw new errors_1.CMError(`${idxName} is too small`, "db_index");
          let n = Math.floor((idx.length - HEADER) / ENTRY);
          if (idx.subarray(HEADER + n * ENTRY).some((b) => b !== 0)) {
            n = Math.min(n, schema.database.index_entries);
            this.problems.push({ file: idxName, message: `${idxName} holds ${idx.length - HEADER - n * ENTRY} bytes after its ${n} entries (left as they are)` });
          }
          const d = new DataView(idx.buffer, idx.byteOffset, idx.byteLength);
          this.reserveNationComps = d.getInt32(0, true);
          this.managerRows = d.getInt32(4, true);
          for (let i = 0; i < n; i++) {
            const e = HEADER + i * ENTRY;
            this.entries.push({
              pos: i,
              file: (0, text_1.decodeText)(idx, e, 51),
              tableId: d.getInt32(e + 51, true),
              count: d.getInt32(e + 55, true),
              offset: d.getInt32(e + 59, true),
              format: d.getInt32(e + 63, true)
            });
          }
          this.files.set(idxName.toLowerCase(), idx.slice());
        }
        /** The bytes of a file of the folder (read once; edits to tables change these bytes) */
        file(name) {
          const key = name.toLowerCase();
          const hit = this.files.get(key);
          if (hit)
            return hit;
          const b = this.source.read(name);
          if (!b)
            throw new errors_1.CMError(`${name} is not in the folder`, "db_file");
          const copy = b.slice();
          this.files.set(key, copy);
          return copy;
        }
        /** The entry for a table id: its table and record in schema.json */
        tableIdInfo(tableId) {
          const t = this.schema.database.table_ids.find((x2) => x2.table_id === tableId);
          if (t)
            return t;
          const x = EXTRA_TABLE_IDS[tableId];
          return x ? { ...x, formats: [] } : null;
        }
        /**
         * The layout of the records of an index entry. The entry's format picks the record: schema.json database_formats
         * (Bosman 0.8.10 on) names the record of a table id in a format that table_ids does not list for it (staff in
         * format 2, the Update Team databases: the 110-byte staff record with a preferences table, id 22). Without
         * database_formats (an older schema.json), or for a format it does not list, the staff layout is the one that ends
         * where the next table starts.
         */
        entryLayout(e) {
          const hit = this.layouts.get(e.pos);
          if (hit)
            return hit;
          const info = this.tableIdInfo(e.tableId);
          if (!info)
            throw new errors_1.CMError(`index.dat: table id ${e.tableId} is not in schema.json`, "db_table");
          let L = (0, schema_1.recordLayout)(this.schema, info.record, DB);
          const formats = this.schema.database_formats;
          const alt = formats?.find((x) => x.table_id === e.tableId && x.format === e.format);
          if (alt && !info.formats.includes(e.format))
            L = (0, schema_1.recordLayout)(this.schema, alt.record, DB);
          else if (info.table === "staff") {
            const save = (0, schema_1.recordLayout)(this.schema, this.schema.tables.staff.save.record, DB);
            const end = this.nextOffset(e);
            if (e.count > 0 && end !== null && e.offset + e.count * save.size === end && e.offset + e.count * L.size !== end)
              L = save;
          }
          this.layouts.set(e.pos, L);
          return L;
        }
        /** The form of the staff table: "file" (157-byte staff_file, format 1, the SI databases) or "save" (110-byte staff,
         *  format 2: Update Team databases and databases written from a save), or null without a staff table */
        get staffForm() {
          const e = this.entries.find((x) => x.tableId === 6);
          if (!e)
            return null;
          return this.entryLayout(e).size === (0, schema_1.recordLayout)(this.schema, "staff_file", DB).size ? "file" : "save";
        }
        /** the offset of the next table in the same file, or its size */
        nextOffset(e) {
          const later = this.entries.filter((x) => x.file.toLowerCase() === e.file.toLowerCase() && x.offset > e.offset && x.count > 0).map((x) => x.offset);
          if (later.length)
            return Math.min(...later);
          try {
            return this.file(e.file).length;
          } catch {
            return null;
          }
        }
        /** The names of the tables that this database holds */
        tableNames() {
          const out = [];
          for (const e of this.entries) {
            const info = this.tableIdInfo(e.tableId);
            if (info && !out.includes(info.table))
              out.push(info.table);
          }
          return out;
        }
        /** The entries of a table in row order */
        tableEntries(name) {
          const ids = this.schema.tables[name]?.database?.table_ids ?? Object.entries(EXTRA_TABLE_IDS).filter(([, v]) => v.table === name).map(([k]) => +k);
          const out = [];
          for (const id of ids) {
            const e = this.entries.find((x) => x.tableId === id);
            if (e)
              out.push(e);
          }
          return out;
        }
        /** A table of the database by its schema.json name (player, staff, club, nation, first_name, ...) */
        table(name) {
          const hit = this.tables.get(name);
          if (hit)
            return hit;
          const es = this.tableEntries(name);
          if (!es.length)
            throw new errors_1.CMError(`the database has no table "${name}"`, "db_table");
          const L = this.entryLayout(es[0]);
          const parts = es.map((e) => {
            if (this.entryLayout(e) !== L)
              throw new errors_1.CMError(`table ${name}: its files have different record layouts`, "db_table");
            let rows = e.count;
            if (e.tableId === 16 && this.reserveNationComps > 0)
              rows += this.reserveNationComps;
            const bytes = this.file(e.file);
            if (e.offset < 0 || e.offset + rows * L.size > bytes.length)
              throw new errors_1.CMError(`${e.file}: index.dat says ${rows} rows of ${L.size} bytes from byte ${e.offset}, the file has ${bytes.length} bytes`, "db_size");
            return { name: e.file, bytes, offset: e.offset, rows, onChange: () => this.dirty.add(e.file.toLowerCase()) };
          });
          const t = new table_1.Table(name, L, parts);
          this.tables.set(name, t);
          return t;
        }
        /** Checks that every file is there and holds what index.dat says (extra whole rows at the end are allowed) */
        check() {
          const out = [];
          for (const e of this.entries) {
            const info = this.tableIdInfo(e.tableId);
            let b;
            try {
              b = this.file(e.file);
            } catch {
              out.push({ file: e.file, message: "file missing" });
              continue;
            }
            if (!info || e.count <= 0)
              continue;
            const L = this.entryLayout(e);
            const need = e.offset + e.count * L.size;
            if (b.length < need)
              out.push({ file: e.file, table: info.table, message: `index.dat says ${e.count} x ${L.size} bytes from byte ${e.offset}; the file has ${b.length} bytes` });
          }
          return out;
        }
        /** The files changed since they were read, with their new bytes */
        changedFiles() {
          const out = /* @__PURE__ */ new Map();
          for (const k of this.dirty) {
            const e = this.entries.find((x) => x.file.toLowerCase() === k);
            out.set(e ? e.file : k, this.files.get(k));
          }
          return out;
        }
        /** Call after the changed files are written */
        clearChanged() {
          this.dirty.clear();
        }
      };
      exports.Database = Database;
    }
  });

  // lib/cm0102-core/dist/src/calc/dates.js
  var require_dates = __commonJS({
    "lib/cm0102-core/dist/src/calc/dates.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.isLeapYear = isLeapYear;
      exports.cmDateToYmd = cmDateToYmd;
      exports.ymdToCmDate = ymdToCmDate;
      exports.isValidYmd = isValidYmd;
      exports.isConsistentCmDate = isConsistentCmDate;
      exports.compareCmDates = compareCmDates;
      exports.formatCmDate = formatCmDate;
      exports.parseDate = parseDate;
      exports.ageOn = ageOn;
      var errors_1 = require_errors();
      function isLeapYear(y) {
        return y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
      }
      var MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
      function cmDateToYmd(d) {
        const leap = d.leap !== 0;
        let day = d.day;
        if (day < 0 || day > (leap ? 365 : 364))
          return null;
        for (let m = 0; m < 12; m++) {
          const n = MONTH_DAYS[m] + (m === 1 && leap ? 1 : 0);
          if (day < n)
            return { year: d.year, month: m + 1, day: day + 1 };
          day -= n;
        }
        return null;
      }
      function ymdToCmDate(year, month, day) {
        if (!isValidYmd(year, month, day))
          throw new errors_1.CMError(`${day}/${month}/${year} is not a date`, "date_bad");
        let doy = day - 1;
        for (let m = 0; m < month - 1; m++)
          doy += MONTH_DAYS[m] + (m === 1 && isLeapYear(year) ? 1 : 0);
        return { day: doy, year, leap: isLeapYear(year) ? 1 : 0 };
      }
      function isValidYmd(y, m, d) {
        if (![y, m, d].every(Number.isInteger) || y < 1 || y > 65535 || m < 1 || m > 12 || d < 1)
          return false;
        return d <= MONTH_DAYS[m - 1] + (m === 2 && isLeapYear(y) ? 1 : 0);
      }
      function isConsistentCmDate(d) {
        return d.leap !== 0 === isLeapYear(d.year) && d.day >= 0 && d.day <= (isLeapYear(d.year) ? 365 : 364);
      }
      function compareCmDates(a, b) {
        return a.year !== b.year ? Math.sign(a.year - b.year) : Math.sign(a.day - b.day);
      }
      function formatCmDate(d, order = "dmy", sep = "/") {
        const r = cmDateToYmd(d);
        if (!r)
          return "";
        const dd = String(r.day).padStart(2, "0"), mm = String(r.month).padStart(2, "0"), yy = String(r.year).padStart(4, "0");
        return order === "dmy" ? [dd, mm, yy].join(sep) : order === "mdy" ? [mm, dd, yy].join(sep) : [yy, mm, dd].join(sep);
      }
      function parseDate(text) {
        const s = String(text).trim();
        let m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
        if (m)
          return ymdToCmDate(+m[1], +m[2], +m[3]);
        m = /^(\d{1,2})[./-](\d{1,2})[./-](\d{2}|\d{4})$/.exec(s);
        if (m) {
          let y = +m[3];
          if (m[3].length === 2)
            y += y >= 69 ? 1900 : 2e3;
          return ymdToCmDate(y, +m[2], +m[1]);
        }
        throw new errors_1.CMError(`"${s}" is not a date (use DD/MM/YYYY)`, "date_bad");
      }
      function ageOn(born, today) {
        let age = today.year - born.year << 16 >> 16;
        if (born.day > today.day)
          age--;
        return age > 127 ? 127 : age;
      }
    }
  });

  // lib/cm0102-core/dist/src/calc/ratings.js
  var require_ratings = __commonJS({
    "lib/cm0102-core/dist/src/calc/ratings.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.relativeFields = relativeFields;
      exports.isRelativeField = isRelativeField;
      exports.isScaled = isScaled;
      exports.ratingFromRaw = ratingFromRaw;
      exports.abilityTerm = abilityTerm;
      exports.playerRating = playerRating;
      exports.rawForRating = rawForRating;
      exports.ratingRange = ratingRange;
      var schema_1 = require_schema();
      var errors_1 = require_errors();
      function rule(r) {
        const x = "schema_version" in r ? (0, schema_1.ratingRule)(r) : r;
        if (!x)
          throw new errors_1.CMError("schema.json has no rating rule", "schema_bad");
        return x;
      }
      function relativeFields(r) {
        return rule(r).fields.map((f) => f.name);
      }
      function isRelativeField(r, field) {
        return rule(r).fields.some((f) => f.name === field);
      }
      function isScaled(r, field, goalkeeper) {
        const f = rule(r).fields.find((x) => x.name === field);
        const w = f?.scaled_when;
        if (!w)
          return false;
        if (w.equals !== void 0 && goalkeeper === w.equals)
          return true;
        if (w.below !== void 0 && goalkeeper < w.below)
          return true;
        return false;
      }
      function ratingFromRaw(r, raw, a) {
        const R = rule(r);
        if (R.type === "s8" && raw > 127)
          raw -= 256;
        const x = R.base + R.scale * (R.raw_factor * raw + a);
        let v = (x + R.square * x * x) * R.times + R.add;
        v = Math.min(Math.max(v, R.min), R.max);
        return Math.trunc(v);
      }
      function abilityTerm(r, field, p) {
        return isScaled(r, field, p.goalkeeper) ? p.currentAbility * rule(r).scaled_ability : p.currentAbility;
      }
      function playerRating(r, field, raw, p) {
        if (!isRelativeField(r, field))
          return raw;
        return ratingFromRaw(r, raw, abilityTerm(r, field, p));
      }
      function rawForRating(r, field, rating, p) {
        if (!isRelativeField(r, field))
          return rating;
        const a = abilityTerm(r, field, p);
        let lo = null, hi = null;
        for (let raw = -128; raw <= 127; raw++) {
          if (ratingFromRaw(r, raw, a) === rating) {
            if (lo === null)
              lo = raw;
            hi = raw;
          }
        }
        return lo === null ? null : Math.round((lo + hi) / 2);
      }
      function ratingRange(r, field, p) {
        if (!isRelativeField(r, field))
          return [rule(r).min, rule(r).max];
        const a = abilityTerm(r, field, p);
        return [ratingFromRaw(r, -128, a), ratingFromRaw(r, 127, a)];
      }
    }
  });

  // lib/cm0102-core/dist/src/calc/positions.js
  var require_positions = __commonJS({
    "lib/cm0102-core/dist/src/calc/positions.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.NATURAL = exports.POSITION_FIELDS = void 0;
      exports.shortPosition = shortPosition;
      exports.fullPosition = fullPosition;
      exports.positionRatingsOf = positionRatingsOf;
      exports.POSITION_FIELDS = [
        "goalkeeper",
        "sweeper",
        "defender",
        "defensive_midfielder",
        "midfielder",
        "attacking_midfielder",
        "attacker",
        "wing_back",
        "right_side",
        "left_side",
        "centre",
        "free_role"
      ];
      exports.NATURAL = 15;
      function parts(p, long) {
        const ok = (v) => v >= exports.NATURAL;
        const out = [];
        if (ok(p.goalkeeper))
          out.push(long ? "Goalkeeper" : "GK");
        if (ok(p.sweeper))
          out.push(long ? "Sweeper" : "SW");
        if (ok(p.defender))
          out.push(long ? "Defender" : "D");
        if (ok(p.defensive_midfielder))
          out.push(long ? "Defensive Midfielder" : "DM");
        if (ok(p.midfielder) && !ok(p.defensive_midfielder) && !ok(p.attacking_midfielder))
          out.push(long ? "Midfielder" : "M");
        const amRule = !ok(p.defensive_midfielder) && (!ok(p.attacker) || ok(p.midfielder));
        if (ok(p.attacking_midfielder) && amRule || ok(p.wing_back) && amRule)
          out.push(long ? "Attacking Midfielder" : "AM");
        if (ok(p.attacker)) {
          const fwd = ok(p.attacking_midfielder) || ok(p.left_side) || ok(p.right_side) || ok(p.free_role);
          out.push(fwd ? long ? "Forward" : "F" : long ? "Striker" : "S");
        }
        return out;
      }
      function shortPosition(p) {
        let r = parts(p, false).join("/");
        if (p.goalkeeper < exports.NATURAL) {
          let sides = "";
          if (p.right_side >= exports.NATURAL)
            sides += "R";
          if (p.left_side >= exports.NATURAL)
            sides += "L";
          if (p.centre >= exports.NATURAL)
            sides += "C";
          r = `${r} ${sides}`;
        }
        return r;
      }
      function fullPosition(p) {
        let r = parts(p, true).join("/");
        if (p.goalkeeper < exports.NATURAL) {
          const s = [];
          if (p.right_side >= exports.NATURAL)
            s.push("Right");
          if (p.left_side >= exports.NATURAL)
            s.push("Left");
          if (p.centre >= exports.NATURAL)
            s.push("Central");
          r += ` (${s.join("/")})`;
        }
        return r;
      }
      function positionRatingsOf(get) {
        const o = {};
        for (const f of exports.POSITION_FIELDS)
          o[f] = get(f);
        return o;
      }
    }
  });

  // lib/cm0102-core/dist/src/calc/contracts.js
  var require_contracts = __commonJS({
    "lib/cm0102-core/dist/src/calc/contracts.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.SQUAD_STATUS_TEXT = void 0;
      exports.contractTypeText = contractTypeText;
      exports.transferStatus = transferStatus;
      exports.squadStatusIndex = squadStatusIndex;
      function contractTypeText(t) {
        const prefix = (t & 128) !== 0 ? "Part Time" : "Full Time";
        const base = t & 63;
        if (base === 0)
          return "Invalid";
        if (base === 1)
          return `${prefix} Monthly Contract`;
        if (base === 3 || base === 4)
          return "N/A";
        if (base === 5)
          return `${prefix} Trial Contract`;
        if (base === 6 || base === 7)
          return `${prefix} Loan Contract`;
        return `${prefix} Contract`;
      }
      function transferStatus(s) {
        if (s & 1)
          return "listed_by_club";
        if (s & 8)
          return "listed_by_request";
        if (s & 2)
          return "listed_for_loan";
        return null;
      }
      exports.SQUAD_STATUS_TEXT = [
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
      var SQUAD_MASKS = [240, 224, 208, 192, 176, 160, 144, 128, 112];
      function squadStatusIndex(s) {
        for (let i = 0; i < SQUAD_MASKS.length; i++)
          if ((s & SQUAD_MASKS[i]) === 0)
            return i;
        return -1;
      }
    }
  });

  // lib/cm0102-core/dist/src/calc/people.js
  var require_people = __commonJS({
    "lib/cm0102-core/dist/src/calc/people.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.staffName = staffName;
      exports.playerRowOf = playerRowOf;
      exports.staffAge = staffAge;
      exports.ratingContext = ratingContext;
      var dates_1 = require_dates();
      function staffName(t, staffRow, order = "first second") {
        const staff = t.table("staff");
        const nameOf = (field, table) => {
          const nt = t.table(table);
          const r = staff.link(staffRow, field, nt);
          return r < 0 ? "" : nt.get(r, "name");
        };
        const common = nameOf("common_name", "common_name");
        if (common)
          return common;
        const first = nameOf("first_name", "first_name"), second = nameOf("second_name", "second_name");
        if (order === "second, first")
          return first && second ? `${second}, ${first}` : second || first;
        return `${first} ${second}`.trim();
      }
      function playerRowOf(t, staffRow) {
        return t.table("staff").link(staffRow, "player", t.table("player"));
      }
      function staffAge(t, staffRow, today) {
        return (0, dates_1.ageOn)(t.table("staff").get(staffRow, "born"), today);
      }
      function ratingContext(players, playerRow) {
        return { currentAbility: players.get(playerRow, "current_ability"), goalkeeper: players.get(playerRow, "goalkeeper") };
      }
    }
  });

  // lib/cm0102-core/dist/src/sha256.js
  var require_sha256 = __commonJS({
    "lib/cm0102-core/dist/src/sha256.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.sha256Hex = sha256Hex;
      var K = new Uint32Array([
        1116352408,
        1899447441,
        3049323471,
        3921009573,
        961987163,
        1508970993,
        2453635748,
        2870763221,
        3624381080,
        310598401,
        607225278,
        1426881987,
        1925078388,
        2162078206,
        2614888103,
        3248222580,
        3835390401,
        4022224774,
        264347078,
        604807628,
        770255983,
        1249150122,
        1555081692,
        1996064986,
        2554220882,
        2821834349,
        2952996808,
        3210313671,
        3336571891,
        3584528711,
        113926993,
        338241895,
        666307205,
        773529912,
        1294757372,
        1396182291,
        1695183700,
        1986661051,
        2177026350,
        2456956037,
        2730485921,
        2820302411,
        3259730800,
        3345764771,
        3516065817,
        3600352804,
        4094571909,
        275423344,
        430227734,
        506948616,
        659060556,
        883997877,
        958139571,
        1322822218,
        1537002063,
        1747873779,
        1955562222,
        2024104815,
        2227730452,
        2361852424,
        2428436474,
        2756734187,
        3204031479,
        3329325298
      ]);
      function sha256Hex(data) {
        const h = new Uint32Array([1779033703, 3144134277, 1013904242, 2773480762, 1359893119, 2600822924, 528734635, 1541459225]);
        const len = data.length, blocks = Math.ceil((len + 9) / 64);
        const tail = new Uint8Array(128);
        const fullBlocks = Math.floor(len / 64);
        tail.set(data.subarray(fullBlocks * 64));
        tail[len - fullBlocks * 64] = 128;
        const tailBlocks = blocks - fullBlocks;
        const bits = len * 8;
        const tv = new DataView(tail.buffer);
        tv.setUint32(tailBlocks * 64 - 8, Math.floor(bits / 4294967296));
        tv.setUint32(tailBlocks * 64 - 4, bits >>> 0);
        const w = new Uint32Array(64);
        const dv = new DataView(data.buffer, data.byteOffset, data.byteLength);
        for (let b = 0; b < blocks; b++) {
          const fromData = b < fullBlocks;
          for (let i = 0; i < 16; i++)
            w[i] = fromData ? dv.getUint32(b * 64 + i * 4) : tv.getUint32((b - fullBlocks) * 64 + i * 4);
          for (let i = 16; i < 64; i++) {
            const a = w[i - 15], c = w[i - 2];
            const s0 = (a >>> 7 | a << 25) ^ (a >>> 18 | a << 14) ^ a >>> 3;
            const s1 = (c >>> 17 | c << 15) ^ (c >>> 19 | c << 13) ^ c >>> 10;
            w[i] = w[i - 16] + s0 + w[i - 7] + s1 >>> 0;
          }
          let A = h[0], B = h[1], C = h[2], D = h[3], E = h[4], F = h[5], G = h[6], H = h[7];
          for (let i = 0; i < 64; i++) {
            const S1 = (E >>> 6 | E << 26) ^ (E >>> 11 | E << 21) ^ (E >>> 25 | E << 7);
            const ch = E & F ^ ~E & G;
            const t1 = H + S1 + ch + K[i] + w[i] >>> 0;
            const S0 = (A >>> 2 | A << 30) ^ (A >>> 13 | A << 19) ^ (A >>> 22 | A << 10);
            const maj = A & B ^ A & C ^ B & C;
            const t2 = S0 + maj >>> 0;
            H = G;
            G = F;
            F = E;
            E = D + t1 >>> 0;
            D = C;
            C = B;
            B = A;
            A = t1 + t2 >>> 0;
          }
          h[0] += A;
          h[1] += B;
          h[2] += C;
          h[3] += D;
          h[4] += E;
          h[5] += F;
          h[6] += G;
          h[7] += H;
        }
        let out = "";
        for (const x of h)
          out += x.toString(16).padStart(8, "0");
        return out;
      }
    }
  });

  // lib/cm0102-core/dist/src/data/neededNames.js
  var require_neededNames = __commonJS({
    "lib/cm0102-core/dist/src/data/neededNames.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.NEEDED_NAME_TEXT = void 0;
      exports.NEEDED_NAME_TEXT = { "000f1e1ca955d518": "Saint Lucia", "007b9ee52a04a513": "Cultural Leonesa B", "00a41cdf9d8cd9bb": "Italian Serie C1/B Manager of the Year", "00b025b1e87b88f1": "FIJI", "00c94b6c88ca4c05": "Belgian First Division", "018fa96a44715c90": "WHITE", "01a389725d62b0e5": "welsh lower division", "01aa028bb4212190": "BELIZE", "02024afa3e85c415": "polish second division manager of the month", "021a65d50c5c4491": "irish league golden boot", "027192e1b1850703": "Scottish Second Division Young Player of Month", "0277ffaf6b435308": "Korean FA Cup", "02c845c7a9e656e7": "french first division team of the year", "02d5eda612a4d0e7": "Portuguese Second League Manager of the Year", "02e9e8ec912f67a2": "A Premier Division", "034a08bc63e7268a": "Arenas Getxo Bilbao", "03bdb39ec8cf58ce": "SG Wattenscheid 09 (A)", "04095b4c3a06972a": "NYNJ Metrostars", "042b5ea581649599": "Associa\xE7\xE3o Portuguesa de Desportos", "048e9dc2ddac1ca5": "Dutch Cup", "04a07f03eccea17f": "Hurac\xE1n de Corrientes", "04f47ea0d34eeff3": "Bosnia-Herzegovina", "04fc32c0ba3edefe": "irish premier division manager of the month", "0504bb0af6b4411a": "Polish League Cup", "051e0e4f828d72f5": "Finnish Premier Division Player of the Month", "052eb5ff8357f32f": "Deportivo de La Coru\xF1a B", "0576b83cb032c148": "Arminia Bielefeld", "0583b27acba9d962": "Japanese Top Goalscorer", "05b0c701a865281b": "Finnish First Division Team of the Week", "05c25d46856a7321": "Italian Cup", "05fe964ba88c7246": "Futebol Clube do Porto", "0600d82aa0bb568d": "Brazilian Bahia State Championship", "060b647977ea56ee": "TSV 1860 M\xFCnchen Amateure", "060ccabdf09c358d": "Brazilian Minas Gerais State Championship", "0613567f793839b2": "northern irish gold cup", "0657c37c95aceee8": "French Lower Division", "069737ab396bdda9": "Uni\xF3n de Santa F\xE9", "06dfd608ef23bb87": "French Second Division Player of the Year", "071dcb2f74ba5a38": "australian player of the year", "07afc72680b97f26": "1.FC Kaiserslautern", "07f891c976f2a92a": "Deportivo de La Coru\xF1a", "08134d7a6fb39b22": "HAITI", "086c1a7256ebf7d6": "MIDDLESBROUGH", "08c05fdca4c96e5f": "Irish Leinster Senior League", "08c447d8487cbaea": "russian second division - ural", "08c94c0524e6956e": "Swedish Premier Division", "08f8d12c6bfa008c": "turkish first division team of the year", "091b5fb4c46dc1de": "Argentine Third Division", "0929df269ba71779": "Commonwealth of Soviet States", "0985770531616961": "Irish Leinster Senior League Premier", "09bb1c913a969778": "Dutch First Division", "09d30fcb48cb7717": "russian second division - south", "0a1d3ead990ea406": "Portuguese Second League Team of the Week", "0ad6b337152f2987": "Spanish First Division Top Goalscorer", "0af9873948d235ed": "Sport Club Internacional", "0b030baff92a085b": "Polish First Division", "0b0ae886d22348de": "Belgian Manager of the Year", "0b20778065cb79d1": "croatian second division", "0b6fe4639ee7c763": "Italian Serie B Manager of the Year", "0b778819fc2789a0": "BELARUS", "0baa9dec791411ed": "Italian Serie C2/C", "0be0509afb7e61d3": "Asian Cup Winners Cup", "0c341736c12dd6a9": "AZERBAIJAN", "0c43decb73061e53": "South Korean Best 11 Of The Year", "0c474a68bcff4e66": "SAMOA", "0c48e39c202f5432": "South American Super Cup", "0c95d3cdf0e61386": "Fenerbah\xE7e SK", "0cf1a3f47553abc2": "FC Energie Cottbus Amateure", "0d350a501b3392be": "Portuguese Second Division Team of the Week", "0d3ab8f817376731": "Norwegian Second Division Group 1", "0dac877fc0924835": "welsh league cup", "0db25f2859aa90de": "belgian second division revelation of the year", "0dd063a6cd05be7d": "Brazilian Rio de Janeiro Best Player", "0e2606da45e1c268": "Belgian Third Division Team of the Week", "0e4383a8487fb6c0": "Italian Serie C2/A Manager of the Year", "0e707ce78ac6527f": "Brazilian Bahia Team of the Week", "0eb604f1965cad91": "Rayo Vallecano de Madrid B", "0ed38a31673287ae": "Tampa Bay Mutiny", "0f145697fcf4f795": "polish first division manager of the month", "0f555360392ab0b8": "Northern Irish Group B", "0f9ea5841e716cb4": "Burkina Faso", "0fc226118263e65d": "VANUATU", "0ffd0b7bae91e83c": "Western Samoa", "102f5b286d62cb40": "Swedish Cup", "1047250e623d6f70": "Brazilian Bahia Best Goalkeeper", "1047405f491e319e": "n. irish first division top goalscorer", "1060807c77939410": "U.D. San Pedro", "108e171fd18c7d01": "croatian second division a player of the year", "10cb64b0020f4b55": "Club Atl\xE9tico Pe\xF1arol", "1114861cdaa00315": "Swedish Forward of the Year", "11385736300adf3b": "Greek National A Division", "118633d81dfffefc": "Brazilian S\xE3o Paulo Best Player", "11f494a6f8cd534e": "Swedish Fans Player of the Year", "120676ad06bf533c": "Irish Group B", "123f66557d3d9851": "Japanese League 2", "124b0f0e635706e5": "Antigua & Barbuda", "12d7c24d30864b7f": "Yugoslavia", "12da906c11be05cf": "VfL Bochum", "13153509e5010639": "San Jose Clash", "13191f6adc61c37d": "Italian Serie A Top Goalscorer", "13291c08152247c4": "ZIMBABWE", "1366ad3415239832": "CAMEROON", "136c67657614311f": "JORDAN", "13804da24b7bb636": "Brazilian Central Top Goalscorer", "13c7b36510371330": "Brazilian Santa Catarina Top Goalscorer", "13ce552535c62a4d": "English Players Second Division Select", "13e29036232bbd5a": "Asian Super Cup", "13f84bf14d173018": "turkish 2. division group 4", "141a3d757ed4518b": "Czech Republic", "1448f85fb99121e4": "Scottish Second Division", "145264a21bbd95c0": "Belgrano de C\xF3rdoba", "1556e0c07b6e1274": "C.D. Castell\xF3n", "155da2c9d71d22b4": "Norwegian Goalkeeper of the Year", "15bbc394385d32b0": "Brazilian S\xE3o Paulo Best Goalkeeper", "15bc5d87cc42f414": "LATVIA", "15c6d611193988e4": "ARSENAL", "15eec398d1f477e5": "Italian Serie C1/A Team of the Year", "15f6bac54f107aa5": "VfL Bochum Amateure", "166d5fcef19d32fd": "European Super Cup", "16742dce1dd0ab12": "french second division team of the year", "16a26916075524cf": "VfL Wolfsburg Amateure", "16c474a7c07ee505": "welsh manager of the year", "16e640499ac240a5": "Colorado Rapids", "16e652819240702d": "irish premier division manager of the year", "17441fa5e74a2c18": "U.D. Salamanca B", "177d11ba7eb6aac9": "irish first division young player of the year", "17dc83e8d2c1f298": "English Second Division Player of the Month", "1807604a7b0a5eae": "Real Zaragoza", "18252a73cd8ee510": "Italian Serie C1/B Team of the Week", "188828c12cc65954": "Gremio Foot Ball Porto Alegre", "18afaebac2f76a9d": "Santos Futebol Clube", "18db7beb9403359c": "Japanese Yamazaki Nabisco Cup", "19d3522c25764369": "Finnish Lower Division", "19db4b5ebaf50463": "Italian Serie C2/A Team of the Week", "1a39adf0dd2d74e1": "Portuguese Premier Division Team of the Week", "1a5bdf757461ed80": "French Foreign Player of the Year", "1a615f9368723a44": "World Cup Oceania Qualifying Section", "1a8ee6c730a37af2": "LIBERIA", "1b660e35091d2d6e": "FIFA World Player of the Year", "1b7e43557e8d3026": "TAHITI", "1b8e08c3d8b90fb4": "San Mart\xEDn de Mendoza", "1b9bedd56bfc3e78": "Belgian Third Division A", "1bdf83d22bdc9b7b": "Japanese Winners Cup", "1bf0283a8976095d": "Turks and Caicos Islands", "1c0e233b17579f57": "English FA Trophy", "1c18bc2214f67ae1": "GEORGIA", "1c36f2caa91ce085": "irish premier division young player of the year", "1c438aa8cb197cc6": "UZBEKISTAN", "1c583b19501544cd": "South America", "1c5e9d9bb7c1b5a2": "English Conference Cup", "1c82713180d651ed": "German Regional Division North", "1c99a1b84d1f06be": "Netherlands Antilles", "1cb4470fda9f2094": "croatian a2/a division", "1ce870265677e5ff": "European Striker of the Year", "1d05e2a2390a3c00": "Real Sociedad C.F.", "1d15d97d4298bd78": "South American Copa Libertadores", "1d43cfed6bbe6dd9": "Norway", "1d4a7be51f4cbffa": "greek premier division", "1d5a04fbeace6278": "ARMENIA", "1d6596042c4a5b48": "French First Division", "1db264e054354295": "S.D. Beasa\xEDn", "1dbd4f216be0125e": "Clube de Regatas Vasco da Gama", "1dc76f544c9f61b1": "Danish Cup", "1dfe99f5f422b1aa": "irish league first division", "1e2fa4c5d0cf195c": "Valencia C.F. B", "1e4ef2dfbea576b9": "C.D. Aurrer\xE1 Vitoria", "1e6feec1e50ea4ec": "Elgoibar C.D.", "1ecd41c03ef78bd6": "CHELSEA", "1f73a018e9a6e20b": "Newcastle", "200ead17a88d8dd6": "croatian third division west", "20ad303bc4c9517e": "Hannover 96", "20ad73f0e241fe4f": "Gimnasia y Esgrima de La Plata", "20af0d4cc6d6ba66": "Portuguese Second Division B Central", "20d05e72ec713671": "welsh premier cup", "212acee337115ae2": "Brazilian Santa Catarina Best Player", "2190b91d4eb0dd05": "Valencia C.F.", "21a458faa79599cc": "VfB Stuttgart", "21bd3229a131a2cc": "Hong Kong", "21f16b3226d583e9": "Scottish League Challenge Cup", "21f4d47a7433fd9d": "French League Cup", "221b2cd24d65e4d6": "SC Freiburg Amateure", "2228bb74d2836083": "croatian first division", "2239eab230f68abb": "European Championship Qualifying", "2256dcc5df849f39": "C\xF3rdoba C.F. B", "22c264294a1d038f": "New Zealand", "22e5f278260df9fa": "Purple 4", "231109604615d6f4": "Brazilian Northeast Best Player", "237906407a3043ec": "Danish Second Division", "243801106c4d7b8f": "Finland", "24704ece1ae5f74f": "croatian second division a team of the week", "24a3c228c8e150ab": "Real Uni\xF3n de Ir\xFAn", "24d7f03d8dc3c366": "GOLD", "24dee2f012f3eeab": "Belgian First Division Team of the Week", "252bfebb3592ae0b": "Spanish First Division Team of the Week", "25593fdc569dd494": "Yellow 2", "25bf36a4bba43a03": "Italian Serie C1/A Team of the Week", "25c153c9f38826e7": "croatian third division south", "25db01aecc59703e": "Danish Premier Division Team of the Week", "260048fecac2c70e": "MACAU", "26253888888925bd": "Italian Serie A Team of the Year", "264a5b8eaa18327a": "Belgian Super Cup", "264c5e76e1159a38": "German Second Division Player of the Month", "265741ad48453575": "turkish 2. division category b g5", "2682ca879443dcda": "1.FC Saarbr\xFCcken Amateure", "269cb81df07a5143": "Dutch First Division Player of the Year", "26f482810c87f7e8": "australian nsl team of the week", "2744cd80f5a5c82f": "turkish football writers' association cup", "27a69a2f82ee98a7": "The Gambia", "27dc3bff11bc47b2": "Italian T.I.M. Cup", "27df1cd71e9bb846": "Portuguese Second League Top Goalscorer", "27f7c7e0c9d7cfa7": "Juventud Antoniana de Salta", "287e738aa8ceda36": "Brazilian Bahia Lower Division", "28a9661bb87e95ff": "australian player of the month", "28c41f95fea32510": "Brazilian Santa Catarina Best Goalkeeper", "28c74dbfa858b1b8": "Newcastle United", "28db7aec06ac3524": "West Germany", "28ddaf24fa678072": "russian premier division team of the week", "28ea3700d0cc0f5b": "Paran\xE1 Clube", "2919ebc328311096": "Almirante Brown de Arrecifes", "295099c764e64396": "Sweden", "2964d4752985417a": "Purple 2", "2995effe2f8397d4": "Clube Atl\xE9tico Mineiro", "29c44fda9ad12b6b": "australian nsl goalkeeper of the year", "2a200e0c356ae8b4": "LITHUANIA", "2a5d27f225bb2117": "Norwegian Second Division Group 6", "2a7a2be52baec4d8": "South Korean Most Assisted Player Of The Year", "2ab5b7555b34b5f9": "Hurac\xE1n", "2abb44b8d331f7c3": "Northern Ireland", "2b11d70aa2e83874": "Finnish Young Player of the Year", "2b6bf148e2c7bf55": "European Champions Cup", "2c44c6fe95e8e436": "FIFA Club World Championship", "2c598436e5575a57": "France", "2cb879bd7f0222c8": "German Second Division Manager of the Year", "2cd07dfd56cb4f6e": "turkish 2. division group 3", "2d0e5b1d3ce7ccec": "Universidad Catolica", "2d64e8354b75b953": "Italian Serie C1/A Top Goalscorer", "2d6b55c001385dc3": "English Players Player of the Year", "2ddef9529bc4dab3": "Brazilian Central Lower Division", "2de137ed67d52670": "Japanese Xerox Super Cup", "2dec26043f679fdd": "CHAD", "2e0a79cc152650bf": "Italian Serie C2/A", "2e4dd887991583c1": "irish first division manager of the month", "2e7710f01daba7f0": "Los Angeles Galaxy", "2e856a7921647168": "FC Energie Cottbus", "2e8a238d84ee730c": "MOZAMBIQUE", "2eeb64cf59505749": "Brazilian Central Best Goalkeeper", "2f32d51076a714e6": "Club Atl\xE9tico Osasuna", "2f6a23897212bc0d": "greek premier division top goalscorer", "2fb2f533e014433c": "BERMUDA", "2fc555793507735d": "Tolosa C.F.", "2fcc9256ec118662": "ARUBA", "2fd7350876826848": "Norwegian Premier Division", "2fd76d52483cb2d8": "Baskonia C.D.", "2fea34ecc50db780": "Norwegian Premier Division Team of the Week", "302d358fa45b1cdb": "CONCACAF Merconorte Cup", "304cc80ac437b2cd": "Brazilian South-Minas Regional Cup", "308f2121e4e5af1d": "English Conference Team of the Week", "309fb68f90105d34": "russian premier division", "30b4278da98e997b": "Dutch Super Cup", "30e5541d10738aa6": "Grey 1", "30fd162f707fbb52": "australian young player of the month", "31357244e1ebcf60": "Italian Serie A Manager of the Year", "315fe7ee18be5466": "turkish premier division team of the week", "31fb114943c2f651": "Portuguese Second Division Player of the Year", "3228d1288fca56e7": "Norwegian Attacker of the Year", "322ae5a4a57d42d2": "Solomon Islands", "328ad3123647919c": "Boca Juniors", "32a10680e11761fc": "C.D. Logro\xF1\xE9s", "32ad1aca2ef116a4": "TONGA", "32da813f4211d30d": "MLS All Stars West", "3310fde31c4dfc6d": "Italian Serie C2/B Top Goalscorer", "3383e4237141bb9f": "NIGERIA", "33f802e35a67c7f8": "English Charity Shield", "341cf9022a3e6469": "INDONESIA", "345b9ccd2854136c": "VfB Leipzig Amateure", "34b5c240197b1f2e": "Arminia Bielefeld Amateure", "34c83e333a1dfaba": "French Manager of the Year", "3562494677b9bd33": "MAURITIUS", "35f46b1bc2a8e2e2": "English Conference Manager of the Month", "35fea8a55cf37df8": "Northern Irish Group A", "362234c02fd606c4": "NIGER", "36c4f6186790e1cf": "turkish 2. division category b g1", "370261d3eb18c618": "The Philippines", "375dd150479fa3ff": "French Cup", "3781b102c6185f38": "English Third Division Young Player of the Month", "3790fb5d2494d7e6": "S.D. Compostela", "37bb005ba1e99a04": "French Most Unpopular Player of the Year", "37bd9e5f1cf1ec9f": "Portuguese Premier Division Top Goalscorer", "38004095ce6c24b4": "F.C. Barcelona", "3813e04618b42e0a": "English Third Division", "386ea39d27c47cf1": "Brazilian Northeast Team of the Week", "38983ee4984b3fec": "Irish Young Player Of The Year", "389afaa88be6e31b": "Crystal Palace", "389b6cdcd46d41e3": "Brown 2", "38e64378dcc97326": "SYRIA", "38f40c3ecec9975b": "croatian second division b", "39f72d195ed2cbb3": "C.D. Logro\xF1\xE9s B", "3a4dce49c69e7c77": "turkish lower division", "3a534ac42c2d806c": "Faroe Islands", "3a73954246460dde": "Argentina", "3a7b2f8377444a7a": "Swedish Player of the Year", "3a85650ae02e89b6": "Pays Basque", "3a9b7f4802c22f10": "French Champions Trophy", "3ac054c440581c47": "polish first division manager of the year", "3adf27c7d9055a06": "Belgian First Division Goalkeeper of the Year", "3b5f7a488f457a7e": "KENYA", "3b6e2df0b26ec8ae": "Santurtzi C.D.", "3be145ea60297705": "Instituto de C\xF3rdoba", "3c3bd7633ee6362e": "PALESTINE", "3c553109d8008da1": "n. irish player of the year", "3c7b92213e161985": "Dutch Premier Division Team of the Week", "3c9e5562b466ad00": "TAJIKISTAN", "3cb10ef3cda947d6": "turkish 2. division category b g2", "3d05935b8641a978": "Brazilian 3rd Division Top Goalscorer", "3d09a0d0e39fcc9f": "Brazilian Pernambuco Lower Division", "3dc437fbf2a850dd": "English First Division Manager of the Year", "3ddc189a5a49dc5c": "World Footballer of the Year", "3df4897a7599facd": "WREXHAM", "3e0574bb0b6c2179": "S.D. Amorebieta", "3e9198cc0616417b": "NY/NJ Metrostars", "3eeceb71042dec77": "MONTSERRAT", "3f0583c4e0ab88da": "Brazilian Goi\xE1s Top Goalscorer", "3f3dc693cf8c533f": "Japanese Rising Sun Cup", "3f5053b3ae70794b": "Africa", "3f7351456856a4ee": "GUINEA", "3f79192bce9c6ebc": "SSV Ulm 1846 Amateure", "3fc81a2348ee6614": "QATAR", "3fcb3c3ab03d79ab": "Hertha BSC (A)", "401ce9ad93f4cb49": "Brazilian Pernambuco State Championship", "404cc55e32e345a5": "Brazilian Paran\xE1 Team of the Week", "40624f89d071b2f6": "Scottish First Division Young Player of Month", "408c7c5887a0f390": "CANADA", "417aa0d6183f76d4": "French Second Division", "41b6e5df6c4b02c4": "1.FC N\xFCrnberg", "41db63ee7bb4ea6f": "Associa\xE7\xE3o Portugesa de Desportos", "4236eb7b24c03c99": "croatian third division east", "426755459acf749f": "TSV M\xFCnchen 1860", "42cf61d1c3a7866b": "Danish Second Division Team of the Week", "42dd4af3729ccdff": "Italian Serie A Goalkeeper of the Year", "430ca1e24932a888": "World Cup African Qualifying Section", "431debec82077bf2": "UGANDA", "435b7e8686f52aae": "Italian Serie B", "43693b51ed35fdf6": "Japanese Player of the Year", "436f6fed66e9b33e": "n. irish first division player of the year", "4382fa26f7af9d22": "French CFA - A", "440ae25287b26b94": "General Paz Juniors de C\xF3rdoba", "440edba63bdf4b76": "Asian Games Football Tournament", "441833bd49d10d34": "Dutch Johan Cruyff Schaal", "4432a200e87fc34b": "Club Cerro Porte\xF1o", "4451df5780fe1b2c": "KAZAKHSTAN", "449e6be955961724": "South Korean Player Of The Month", "44ada863af196b71": "MLS Goalkeeper of the Year", "44de3407e508fb90": "Brazilian Central Best Player", "450eaa9e8f3dd5dd": "English Premier Division Manager of the Year", "45423412736a7610": "MLS Rookie of the Year", "4558505e43ad9527": "VIETNAM", "45819d8b4f80770a": "San Miguel", "45a5b4c136d02982": "Italian Serie A Defender of the Year", "45b6683c2e180206": "Greek National B Division", "45dec3e4e154ef41": "Talleres de C\xF3rdoba", "465cbde15a9956aa": "Elche C.F.", "468be65758098198": "turkish premier division", "46b87ee9a4b0d06f": "Brazilian Paran\xE1 Top Goalscorer", "46c3030948b28697": "Glasgow Rangers", "46cb329bd0d38d20": "Asian Cup Winners' Cup", "472ec7c6d095ee9b": "Norwegian Third Division", "475daa2e5c74b2ac": "Italian Serie A Team of the Week", "476302a06f5123dd": "Hamburger SV", "4786f91218e014fb": "English Players Conference Select", "47abad41a60c5446": "FC Metz", "4805ab20ba6537c5": "french national goalkeeper of the year", "4819600695106f2d": "australian nsl u21 player of the year", "482e5e3eb25bca6d": "russian player of the year", "4839625482ad8576": "Greece", "4870f394c434bb14": "MLS Manager of the Year", "48a1b7dc93bad758": "MADAGASCAR", "48baf3069b00230a": "Brazilian Pernambuco Best Player", "48e0a7921f4b9652": "Brazilian Goi\xE1s Team of the Week", "496ba4105e4db677": "Portuguese Third Division", "49a162936ecab1a1": "C.D. Ourense B", "49b2ae1441b221dc": "turkish first division team of the week", "49b5d9218aea92e3": "TEMPERLEY", "49b892fc4b0df38f": "Extremadura C.F. B", "49e2b06592e53cb6": "Swansea City", "4a0c69c98d0488c1": "AS Monaco", "4a64db68986bdc78": "Irish First Division Team Of The Year", "4a724471c49ba697": "SENEGAL", "4a76bf2e34d62c4f": "Scottish Premier Division Player of the Month", "4aa7cd0f2d4811d9": "Italian Serie C2/C Manager of the Year", "4ac53897ac29ce8b": "ETHIOPIA", "4ae2d9ee2ca981b3": "Brazilian Minas Gerais Best Goalkeeper", "4ae636df886c24ed": "Scottish First Division Manager of the Month", "4af30a24d4f344eb": "Chacarita Juniors", "4b35a952670084d0": "Italian Serie C1/B Top Goalscorer", "4b3b9c6c6fd47984": "Dong Cup", "4b78863cd64cb79c": "Scottish Player of the Year", "4ba2268661ce2d6a": "Finnish First Division", "4bbb87fdeead918d": "Tennis Borussia (A)", "4c41603e60649c3a": "Cultural Leonesa", "4c448a406dcdf064": "Friendly", "4c66bc8a1fd4817b": "Italian Serie C1/B Player of the Year", "4c799454ccf37279": "Spain", "4c9c1836e3766e61": "FC Energie Cottbus II", "4cdb4fcebbed72a3": "BOTSWANA", "4cdcefc3f705dc1d": "Brazilian Paran\xE1 Best Player", "4d05bf3ea48da43b": "1.FC Kaiserslautern (A)", "4d322ef7aa54ecb1": "FIFA World Cup", "4d3825459428b055": "ANGUILLA", "4d3b06c3d9e75dd5": "Sevilla C.F.", "4dd67825a49b3ffb": "Recreativo de Huelva B", "4ded14c0835dbf36": "Finnish First Division Team of the Year", "4df9e015e9f55078": "Rot-Weiss Oberhausen", "4e04226f81c43f43": "Italian Serie C2/A Team of the Year", "4e09cc8484dc4cbf": "Danish Kvalifikationsr\xE6kken", "4e3a176bb3e74c1d": "Brazilian National Second Division", "4ecd7fb2ec333b1f": "Danish Kvalifikationsr\xE6kken Player of the Year", "4eff4b13f0de7e33": "Asian Champions Cup", "4f094fd66f34d104": "n. irish premier division manager of the year", "4f4e99e7379705a5": "South Korean Player Of The Year", "4fc160adcf968c2f": "ALDOSIVI", "4fe60f841f1aadde": "Italian Serie D", "4ff4c4c685fdc5a0": "Brazilian Northeast Top Goalscorer", "4ffd3db77c92960d": "Brazilian S\xE3o Paulo Team of the Week", "501efd408769a131": "Dutch First Division Team of the Week", "5020be707dc07ee7": "greek premier division team of the week", "503af01e461a5298": "VfB Leipzig II", "5046d70668487850": "French Player of the Year", "5062911484fa9c78": "UEFA Cup", "507d870a29710988": "F.C. Barcelona B", "508832225fd1ef12": "Cruzeiro Esporte Clube", "50b4d5d15e98938f": "CZECHOSLOVAKIA", "50c0152c2952082a": "China", "50d87c9554d4e697": "S.D. \xC9ibar B", "51070b7e70639429": "FC St. Pauli", "512963bb894c1f52": "Scottish Second Division Player of the Month", "51516dec7c2dffef": "Argentinian Premier Division Team of the Week", "51e2a46721d104d9": "SINGAPORE", "51e705e1e24b202b": "Cyan 1", "52118e19d4efe875": "MOROCCO", "52195775e5a0df00": "Italian Serie B Top Goalscorer", "5232506d9ffa154c": "UEFA European Champions League", "526518c3370f6fc1": "Japanese League 1 Team of the Week", "526e264d2a0e21b3": "Aston Villa", "528322cc14267dc9": "South Korean Goalkeeper Of The Month", "53362b80eaa1a701": "stuttgarter kickers ii", "5353da8c0385f19e": "U.D. Las Palmas", "53898a72f8d96154": "croatian super cup", "53946ba3c312793e": "INDEPENDIENTE", "53cd177ad0157f0a": "Eintracht Frankfurt", "53dafebc5552bc43": "NICARAGUA", "53f2dd02643a1715": "Dominican Republic", "53ffa1faacc95969": "Futebol Clube do Porto B", "5400b2d75b81035b": "Dutch First Division Top Goalscorer", "543207748b9d76ec": "Defensa y Justicia", "543308003bb4f0f8": "SG Wattenscheid 09 II", "5447262ddaa73606": "Scottish First Division Team of the Week", "54592cab08c0cacf": "Argentine Second Division", "54daa12d41d1cb76": "Portuguese Premier Division Most Man of the Match", "550836262aa3157f": "Brazilian Bahia Best Player", "550a43a7fed0b27d": "croatian cup", "556171ee2509e6ca": "Sport Lisboa e Benfica", "556e5577bec51577": "Grey 2", "55a119a7ff113034": "Papua New Guinea", "55eb4894feaac87c": "croatian second division a", "5605189498c550b7": "New England Revolution", "5614597e07dda386": "Galatasaray SK", "562017f663ea6e76": "MOLDOVA", "5641f1ce12ac55ed": "German Defender of the Year", "569fb57e27339d8e": "C.D. Hernani", "56e07143bc9a352f": "El Salvador", "56ecdecd2f15cb30": "Asian Cup", "56ef7c365acaeb7c": "TSV 1860 M\xFCnchen", "5717b8b619886c65": "Sport Lisboa e Benfica B", "572e7008996d03df": "MSV Duisburg Amateure", "5735b313f0a993c4": "Swedish Second Division West Svealand", "57500360340ca89f": "Scottish First Division Manager of the Year", "57cb37793d499fa3": "US Open Cup", "58289961b08e34bb": "DOMINICA", "5828f8e56eefd691": "northern ireland premier division", "58450f12ee2c8d1d": "German Regional Division West/Southwest", "5866ec4d079da25a": "Club Olimpia", "588ca2325f93b72d": "Real Oviedo C.F. B", "58ba6f977fb8e49f": "Gimnasia y Tiro de Salta", "5916942c871da33b": "Brazilian Minas Gerais Team of the Week", "5930b6e51da0f204": "Swedish Second Division", "59418444f7efc249": "R.C.D. Mallorca", "5969bf10e84befe3": "English First Division Player of the Month", "5976d17e9ba70dc2": "Portuguese Premier League Top Goalscorer", "5999628ea8576bf4": "Irish Leinster Senior Cup", "59a74b43009d5445": "Brazilian Pernambuco Team of the Week", "59ae856cd788d0f5": "Japan", "59bbd41b532a68d6": "Dutch Amstel Cup", "5a0f541e2fad3a1c": "French First Team of the Week", "5a21fbb6e6b94bad": "irish first division manager of the year", "5a220a3b55498c46": "russian first division team of the week", "5a27d8703e31f1c4": "Green 4", "5a381f836ae9e1ba": "HONDURAS", "5a39fd9f600e3a96": "Italian Serie C2/B Manager of the Year", "5aad1bcde25116fa": "Argentino de Rosario", "5ad67bb94d1520c3": "Cook Islands", "5b9f598b894b11a0": "World Cup Asian Qualifying Section", "5c86f5a8ea4a7368": "UKRAINE", "5c8f52ca28966103": "Brazil", "5cf2982e1b5fcd88": "German League Cup", "5d601ed179197512": "polish second division young player of the year", "5d880b1bd8d95649": "russian second division - east", "5d90a7297a60710f": "Brazilian Rio-S\xE3o Paulo Tournement", "5dcf64ffe898209d": "M\xE1laga C.F. B", "5df8ea72e3a5018e": "Spanish Second Division B4", "5e7047703c35b8ee": "Brazilian Goi\xE1s Best Player", "5f0bf3ff6b72ac09": "Denmark", "5f110ca0212ab148": "PENAROL", "5f211d4244df430c": "GUATEMALA", "5f2b4c8f93088a90": "Japanese Cup", "5f54f2d82d16e5bc": "MAURITANIA", "5f71dbb0048f1c59": "Bayer 04 Leverkusen U21", "5fb7371e2c375bb0": "Scottish First Division", "5fed603abaf6088e": "Brazilian Rio de Janeiro Lower Division", "5feeb60f78d8d222": "ANGOLA", "609202988ed03a00": "croatian third division north", "60d326ff9961fa48": "irish first division player of the year", "60de74e7bc5312e8": "Chinese Taipei", "610ff8d3daf26360": "Belgian Third Division Top Goalscorer", "6170897d87c026ad": "Dutch KPN-Telecompetition", "617249ef6f9bdbc9": "Italian Serie C2/A Top Goalscorer", "61c14f799768dbaf": "Brazilian 3rd Division Young Player of the Year", "61f9c9b8e19106d0": "Club Social y Deportivo Colo Colo", "6217c69339b6e85e": "Newell's Old Boys", "6217cb74687f3760": "Italian Serie A Player of the Year", "621b466b6c470917": "irish league bronze boot", "621daeac94aeebd5": "Real Club Celta de Vigo B", "6256210fc6841c64": "Brazilian North Lower Division", "6276ef6bc7ddec4e": "Godoy Cruz Antonio Tomba", "62b09943d6869aaf": "NAMIBIA", "6312a4e0ea717c2e": "Croatian first division player of the year", "631a76f9a0c4dac2": "oceania player of the year", "63b911d37593d484": "GUYANA", "63ed34e96c0ce303": "MLS All-Pro Team", "6418eedb91f086d3": "MLS Player of the Month", "6430b644f6dd3b9f": "Brazilian North Team of the Week", "6532f436f8a7045f": "french national team of the year", "6548b9b55b855b51": "Scottish Third Division Player of the Month", "655217b8d5bb9fde": "Japanese  Cup", "65995534ba39346a": "South American Footballer of the Year", "659adefecfe847b9": "M\xE1laga C.F.", "65b274b8e9b3734e": "Scottish First Division Player of the Month", "65c0f0d9e07fec86": "Cerro Porte\xF1o", "65f74bee091f8d9f": "Swedish Second Division East Gotaland", "6636b31811ee0bbf": "Portugal", "66d242f7e1fbf7a1": "VfB Stuttgart (A)", "66fd5533cf309eb1": "Villa Mitre de Bah\xEDa Blanca", "671ebb668268543f": "Brazilian Central State Championship", "672967a8d479eca2": "English Third Division Player of the Month", "673eb7f2afebd918": "Irish Super Cup", "6743ac51dec148e1": "turkish sports writers' association cup", "675e2fea8f21a7f5": "Portuguese Second League Team of the Year", "67625a7ff7001ad2": "Hurac\xE1n de Tres Arroyos", "67628e8cdeaa0be1": "Brazilian Santa Catarina Team of the Week", "67d7de393e30d430": "Bor. M'gladbach Amateure", "67e218f2bddbbf8b": "GABON", "67e936417114c533": "Italian Serie C2/B Player of the Year", "68131966af116539": "Real Betis Balompi\xE9 B", "6831ee1c568df223": "VfB Stuttgart Amateure", "684968565f3c9b10": "MSV Duisburg", "68790b751594856d": "n. irish first division manager of the year", "6881921dc83e80cb": "Brazilian 2nd Division Team of the Year", "688dd40ca37cb220": "polish second division player of the year", "68aad31a033f77c5": "greek foreign player of the year", "68f453c00d9c88ac": "LUXEMBOURG", "69049075bd3c5c3e": "US Virgin Islands", "692c3c6a45edbb57": "Botafogo Futebol Clube", "69670c2d5102272a": "1.FC Saarbr\xFCcken II", "696e0408339680eb": "German Midfielder of the Year", "69be7f6733061c4a": "Dutch Toto Division", "69c38464feae7977": "greek second division team of the week", "69da46b952fde0d9": "croatian second division b top goalscorer", "69ed84d6ee32975f": "Sporting Clube de Braga B", "6a146adb0ebd8134": "Hamburger SV Amateure", "6a4d33a3d3ac5fb6": "Italian Serie C2/B Team of the Year", "6a68b4e027edb5a7": "R.C.D. Espanyol B", "6a81029b2df3666d": "confederations cup", "6a9a10210588981d": "MALAYSIA", "6aad30a4b39c7708": "polish first division team of the week", "6abd4b77130f11bf": "Club Nacional de F\xFAtbol", "6b48ff6387b6d47f": "C.P. M\xE9rida", "6baade0e6ad44a50": "Wales", "6bbcee806009954c": "English Autoglass Trophy", "6bc7fd0e7ad6e472": "Finnish Second Division West", "6bf6dc44f62a2ca5": "Belgian Cup", "6bfdd138931ce91e": "Barakaldo C.F.", "6c1925d6560c7c47": "Saudi Arabia", "6c3279f32a911951": "Red 4", "6c358b4bdda1f59c": "San Mart\xEDn de San Juan", "6c7769af38d08e6e": "Scottish Third Division Manager of the Month", "6c7c7300999e934b": "Scottish Top Goalscorer", "6c9583c5d33cf658": "irish cup", "6cd0ce9341860360": "V\xE9lez Sarsfield", "6d27932a82ec033c": "italian c1 super cup", "6d36ce2c61b73755": "Belgian First Division Young Player of the Year", "6d5242353eddc8d1": "Bayer Leverkusen Amateure", "6d6b36e16c1b6c90": "Irish Munster Senior League", "6d95f3e2c2be1470": "Portuguese Premier League Player of the Year", "6da86aad275ce5c8": "English FA Cup", "6dc4d32a164d42c1": "Atl\xE9tico de Madrid B", "6df24c372c044a0f": "Reserve", "6e122c324ba8196a": "English Conference Player of the Month", "6e3018156d300acb": "turkish 2. division group 2", "6e40f7ef3500bb91": "SpVgg Unterhaching Amateure", "6eb88bb125852f19": "northern ireland first division", "6ee9eb9c6869f710": "English Vans Trophy", "6f3a4eedf20890e6": "Brazilian Minas Gerais Lower Division", "6f50f6915a413292": "South Korean Young Player Of The Year", "6f8ecf6dc478993e": "English Third Division Manager of the Month", "6f92f0167ad07335": "OLIMPIA", "700530bf6ed31b40": "TURKMENISTAN", "7057faa549c0a4d9": "Dutch Premier Division Golden Boot", "70686998231c74bd": "Brazilian 1st Division Team of the Year", "70c92e8fa5cc6231": "Italian Serie C2/C Player of the Year", "70d1efd23d01bd8a": "fsv mainz 05", "70dfea54663e8e2c": "Sierra Leone", "70ef838ec62b2fb8": "SLOVENIA", "71058b49593fa359": "Belgian First Division Player of the Year", "7112733729f24775": "Austria", "71128ac13b45e7a1": "sg hoechst", "711a0562894b5be9": "croatian second division south", "712178d6720e185b": "SG Wattenscheid 09 Amateure", "71338d2bed2ba05e": "Portuguese Second Division Team of the Year", "718fd5e45533831e": "MLS Scoring Champion", "719798f97ffd8354": "Football Tournament of the Olympic Games", "71a5d5ac4414e99f": "American MLS All-Stars", "71a9057c22ea0071": "Portuguese Premier Division", "71c4d741f010ce31": "ZAMBIA", "71c82167731af1bb": "Brazilian Rio de Janeiro Team of the Week", "722bacf17391318f": "Japanese Non-League", "7275a5863bab4fdc": "ESTONIA", "727b65795b2f86e2": "irish premier division player of the year", "72a1c6f3274a4fd8": "northern irish league lower division", "72e0a759461cb3c1": "C.D. Badajoz B", "72e78b384a17bf75": "SpVgg Unterhaching II", "72ee507c1709cd6b": "Bayer Leverkusen (A)", "7336a4ed193ded59": "Clube Sport Mar\xEDtimo", "7366aaa96f139afc": "Green 3", "7373b6be77cd59fb": "Dutch KPN Eredivisie", "738380d20b452d8f": "Japanese J-League 1", "73cb77f65b1b37d5": "Brazilian Rio de Janeiro State Championship", "73d6b1c36fc34ab9": "Borussia Dortmund", "73d907b0b4d1a318": "German Regional Division South", "740da1fa00e9782d": "San Mart\xEDn de Tucum\xE1n", "7416c528aae93ef0": "russian second division - central", "74592a8de1ab0be1": "turkish 2. division category b", "74947702044149ef": "TANZANIA", "74dbf56b06e5216a": "Belgian Second Division Player of the Year", "75139c3f93b7b566": "UEFA Champions League", "751b6aa51663f15a": "Argentinos Juniors", "7523fb304215d3f5": "Real Uni\xF3n de Ir\xFAn B", "752c86adf723e99f": "English Second Division Team of the Week", "75694b2029ffa53f": "European Footballer of the Year", "758b87519335b5c4": "Miami Fusion FC", "75a96d17cff8323a": "Korean League Cup", "762a16d6e407e2d8": "Extremadura C.F.", "76ad7747516ce6c1": "PLATENSE", "76e9bb31ba204bd8": "Swedish First Division North", "77173ace11f118f4": "ISRAEL", "77772ef44eec6bc8": "Aurrer\xE1 Ondarroa C.D.", "77ad52b0fb4b04db": "Brazilian Ga\xFAcho Team of the Week", "784cc02525c17fb8": "S\xE3o Tom\xE9 & Principe", "784f458735c0f06b": "English Players Young Player of the Year", "78f20cbb6f1da39c": "LIECHTENSTEIN", "791bbd7f9dff84df": "Swedish Premier Division Top Goalscorer", "7942e84ee77ffefd": "VENEZUELA", "798943ac8b8f5417": "Brazilian 3rd Division Team of the Year", "799c07022b761b62": "Chicago Fire", "79a6f1412e452d3d": "Tennis Borussia Berlin II", "79bdee352b8d97f5": "German Second Division Team of the Week", "79bf4b27b6cf645e": "C.D. Legan\xE9s", "79f9550e027130e3": "MALTA", "7a1de3309cef5e89": "LESOTHO", "7a27f415d5206239": "Scottish Third Division Young Player of Month", "7a742256174261d1": "African Footballer of the Year", "7a80542464c08d20": "South Africa", "7a96d3027d763a6c": "Tennis Borussia Amateure", "7ab7a2bc2918fab8": "French CFA", "7b0a22a8277ea5b7": "Brazilian Minas Gerais Top Goalscorer", "7b31ac7993274e16": "welsh cup", "7b46109d256a0902": "English Second Division", "7b5b252ff6ea9694": "Hernani C.D.", "7b7d9801869c40f7": "Hannover 96 Amateure", "7b822adb56806605": "n. irish premier division player of the year", "7ba3b02bbeedb5d7": "SSV Ulm 1846", "7bfdbfa0a10b9741": "C.D. Badajoz", "7c01110e54c4da77": "Gernika Club", "7c03e7dc96d7be11": "Norwegian Premier Division Player of the Month", "7c8159dd2e49a576": "EVERTON", "7ce5151b103ef02f": "Portuguese Premier League Most Man of the Match", "7d28ff3bd433e265": "SOMALIA", "7d6b68079d4614fd": "TOGO", "7d71874aeb2e5568": "Finnish Premier Division Team of the Week", "7d7f47164e869b8d": "R.C.D. Espanyol", "7da3e6407e8ecdb7": "Portuguese Premier League Team of the Week", "7da7fb567ca76259": "Norwegian Player of the Year", "7e0c5fc27e1fe7a2": "French Second Division Goalkeeper of the Year", "7e1f1b82b73c16ff": "Karlsruher SC II", "7e9858bb9072303b": "Copa America", "7ebfec63a86dcf65": "Dutch Premier Division", "7eebabe484ec2b96": "Italian Serie B Player of the Year", "7efd8d01f5cc8c4e": "Red 3", "7f11c18025fa0661": "Burkino Faso", "7f779e8e0860dc12": "Red 2", "7fb72f69ec76bb6f": "Borussia Mgladbach", "7ffa80130462057d": "Brazilian 1st Division Team of the Week", "80c31f000e8ea589": "Yellow 1", "80d7572f937f4799": "Spanish Second Division Team of the Week", "80f5d9514ea19637": "Swedish Midfielder of the Year", "816887bcd87e3d3c": "Portuguese Premier Division Player of the Year", "818d76d6586437a0": "IRAQ", "81b9a957a8594ab0": "Swedish Defender of the Year", "81c6b7287053209c": "Guarani Futebol Clube", "81d7ad67074ecf0b": "Deportivo Espa\xF1ol", "81e21e35ff0d538c": "Brazilian North State Championship", "81f7989d21382772": "South Korean Manager Of The Year", "820998a7d0c9e682": "C.D. Ourense", "82105113f346300f": "Brazilian Santa Catarina State Championship", "823eb70229b9791f": "FC Bayern M\xFCnchen Amateure", "825b4933014eb7b0": "All Boys", "82bd08546b69bd21": "northern irish charity shield", "82f2b7746abf0030": "northern ireland lower division", "831e4f1d6d77ed43": "North Korea", "8321852c3bf18e63": "C.D. Legan\xE9s B", "8339df17dc506160": "Real Sociedad C.F. B", "83a304c452b3bcfa": "South Korean Top Goal Scorer Of The Year", "83ca6ed107a56971": "Irish Group D", "83d157fd3f8fc3f7": "Gr\xEAmio Foot-Ball Porto-Alegrense", "84308789368f0cb0": "LAOS", "845ea1957c08f00c": "ZAIRE", "84d9e43d1228903f": "Clube de Regatas do Flamengo", "851914ac005fcdab": "Atl\xE9tico Rafaela", "8563790c5c4def25": "Finnish First Division Top Goalscorer", "856f08f94e331687": "ROMANIA", "857b63dcda48aea9": "R.C.D. Mallorca B", "858bf158bd28dfd9": "Deportivo Alav\xE9s B", "85e58bc83d7aca74": "Norwegian Second Division Group 7", "85e8b4499e5677a1": "SLOVAKIA", "863b64abd9a2cde4": "Real Sporting de Gij\xF3n", "86721bc335bb42c1": "Swedish Second Division South Gotaland", "8686b0542f9c0f6c": "Clube Atl\xE9tico Paranaense", "86b8cf537b6b7173": "San Lorenzo de Almagro", "86b8f3ef400285d0": "Univ.Catolica", "86bedc1447dfe46f": "VfL Wolfsburg", "86c9bc2ca0f85bcc": "Polish FA Cup", "86dd2a99785b2241": "australian nsl young player of the month", "875179fd2c6e63df": "Scottish Premier Division Manager of the Month", "875b95dc16962213": "Nueva Chicago", "87ffbf1dd5df697d": "Irish Premier Division", "8823100349a4dba6": "CONCACAF Champions Cup", "8846fb4fcd59198d": "English Second Division Manager of the Month", "8866862b99872e14": "China PR", "88b0a678b9b64389": "Irish Personality of the Year", "892d8325ccab217e": "River Plate", "8930d399db295e02": "CYPRUS", "8999d53b02b5b76e": "Inter-toto Cup", "89f209f0b087a288": "Spanish Second Division", "8a037231caeed11c": "australian nsl player of the month", "8a1d7d39a62ec2ea": "Brazilian Paran\xE1 State Championship", "8a272e76f87425d0": "English League Cup", "8a57a440886c5942": "LEBANON", "8a645039a5ea0f5a": "American A-League", "8addaf1ef12b133a": "Norwegian First Division", "8b7874e4df788794": "Central African Republic", "8b9b28baf5f711d6": "Holland", "8b9d55a065245c22": "Elgin City", "8bd90cc844aa5df8": "Real Madrid C.F. B", "8be2978e343799a3": "Mexico", "8bfb8a67fc8364f4": "German Goalkeeper of the Year", "8c1b9a759a1c4b18": "Racing Club de Santander B", "8c9eaf33c50a5695": "Purple 3", "8cd755a96615bac7": "Grey 3", "8cdb07528ec490af": "SC Freiburg", "8cdb254d44354e1c": "QUILMES", "8cdf33a21b652cac": "English Premier Division Player of the Month", "8cebf253cb6965b0": "Spanish Second Division Top Goalscorer", "8cf206ffba95ee57": "Belgian First Division Revelation of the Year", "8d13c593ce7c54a0": "Blue 4", "8d7d5397f8842b41": "Turkey", "8e07df26128d8a78": "BANGLADESH", "8e2364d773d8d6c9": "South American CONMEBOL Cup", "8e4051274574832a": "Scottish Premier Division", "8e5afa94476a1439": "Equatorial Guinea", "8e9f3fe372b3e236": "TUNISIA", "8ec3e799b5ffaaf7": "Irish Group A", "8ee3222a349cc218": "FC Schalke 04 (A)", "8ef9d999060f2ab8": "Brazilian 3rd Division Player of the Year", "8efd15bbe4a53186": "Sestao River Club", "8f69f161c13cab8f": "turkish 2. division category b g4", "8f9828da633b0008": "Italian Serie A Italian Player of the Year", "8fbfd9893247cd29": "Belgian Second Division", "8fc2070b705cdf6d": "Zalla U.C.", "901b4736f792151c": "Brazilian Paran\xE1 Lower Division", "9039a6098ff145a3": "Arminia Bielefeld II", "90a6d53df47e4097": "Russia", "90d693d30a3fa067": "Belgium", "90f8cccd6116075f": "Belgian Fourth Division  D", "9103b12d6a36c25b": "Orange 2", "91cbc675936cc5f2": "Blue 5", "92112f2feaa16011": "russian cup", "92150179d1b63ac8": "KYRGYZSTAN", "923960565f7ae25a": "Scottish Third Division Team of the Week", "9258b5b7a0238007": "Irish Senior Challenge Cup", "9266fc5ad06ee391": "SV Werder Bremen Amateure", "928e747cdaf46f93": "Olimpo de Bah\xEDa Blanca", "929bcc797dda6bb7": "Albacete Balompi\xE9", "92b7a82ab66f6c1f": "Portuguese Premier League Team of the Year", "9322b135e44a899f": "Recreativo de Huelva", "935106bdf8f5f5bf": "English Footballer of the Year", "9362b3d8bf86db80": "Scottish Young Player of the Year", "937aa06da838dc10": "MALI", "939b7ee5d7d539f7": "Scottish Premier Division Team of the Year", "939e97b9cdb02495": "OCEANIA", "93fd6bc8e81a42b0": "Karlsruher SC Amateure", "93ff074ca77b5f7e": "Italy", "942d5cf551f7661b": "Brazilian Central Team of the Week", "9444c6796cb9d1a8": "Italian Serie A Foreign Player of the Year", "947af15dd6cd6571": "Douglas Haig", "948ae2195351be98": "polish first division player of the year", "94a8ada6efae1ea0": "Italian Serie C2/A Player of the Year", "94e53e3fafb55954": "Brazilian Northeast State Championship", "94e7d2d36c75366d": "Portuguese Second League Most Man of the Match", "950662956e7592a1": "CUBA", "95623c3efe07dbaf": "San Pedro U.D.", "95a7f047494da32f": "finnish premier division manager of the month", "95c078ce7bc467e2": "Soviet Union", "95cdad8bfb9652ac": "Sri Lanka", "95e6456f5fec58ed": "German First Division Manager of the Year", "95ebc5ae50e92ca9": "Brazilian 2nd Division Player of the Year", "95f29b8276c59fcf": "French Under-23 Player of the Year", "961af34603c9abd2": "Asian Club Championship", "9625f85dc30e85f0": "Borussia Dortmund (A)", "962a5b97e2598137": "1.FC K\xF6ln", "965782f4cffdeccf": "Racing de C\xF3rdoba", "9658beaf44b29938": "Peterhead", "9668a48051d79ead": "Finnish Premier Division Team of the Year", "967cb7376c53efd2": "Italian Serie C1/A Player of the Year", "96abdb6afaa9e38d": "New Caledonia", "96d53f370af59b78": "Danish Premier Division Young Player of the Year", "96d5b5955c739906": "Merthyr Tydfil", "971a765cab391644": "South American Copa Mercosur", "971e010bc950dbb2": "australian goalkeeper of the year", "97f33e18546c0a43": "Danish Kvalifikationsr\xE6kken Young Player of Year", "981e5b3967260083": "United States", "9822518d1792f8c4": "Hertha BSC Amateure", "986deedab066175d": "Norwegian Second Division Group 8", "989f75a15af67f92": "Myanmar (Burma)", "98b8eb312d2d942e": "BJK Besiktas", "98d0b15e23158905": "Brazilian North Top Goalscorer", "98d0c25d25750505": "Cultural Durango", "99015ffb2491392b": "Fortuna D\xFCsseldorf", "990462eecb6970c8": "World Club Cup", "992d6f2b639dc884": "Irish Munster Senior Cup", "99396958d32bf0f3": "Borussia Dortmund Amateure", "9968cbb97e992e5e": "Swedish Second Division East Svealand", "997a6836447e59ef": "greek premier division manager of the year", "99a17aee6fe40efb": "Japanese J-League 1 Team of the Year", "99ea7957d8e41d34": "German Sweeper of the Year", "9a44b6dc16a51357": "World Cup European Qualifying Section", "9a86d551813d7a9b": "European Cup Winners Cup", "9abf077ed9e89637": "Spanish Lower Division", "9ac506560edb9211": "KUWAIT", "9adc5d32343a886d": "Norwegian Cup", "9ae17b08f29b3953": "Cipolletti de R\xEDo Negro", "9b5876c1a3b74b6d": "Spanish Manager of the Year", "9bb1bc6ec384d2ab": "Swedish First Division", "9c47819c4f505c39": "australian national soccer league", "9c945433c3102d71": "Brazilian Pernambuco Best Goalkeeper", "9cbbdd6cbd5335f5": "Poland", "9cbe0991a105fdaf": "Japanese J-League 2 Team of the Year", "9d683b2917a58694": "Bermeo Club", "9d76768bc75a2362": "Nacional Montevideo", "9d86afd95395f255": "C.P. M\xE9rida B", "9d9384d03fafb29b": "Polish Lower Division", "9db2b735d93e832f": "BANFIELD", "9e44a91f69c553dd": "BULGARIA", "9e457b891f397f46": "Spanish Cup", "9e861941ad8bf5bc": "LIVERPOOL", "9eac5339c7d897bf": "croatian second division a top goalscorer", "9eb1468ec5e5ea38": "Portuguese Super Cup", "9eb5c59d70089e53": "ICELAND", "9f09b38bfccef9c3": "Italian Serie C1/B", "9f4c72f1eb69d9fc": "SG Wattenscheid 09", "a084ee2fa63056cb": "S.D. \xC9ibar", "a0ef8e25ef8258aa": "Brazilian Rio de Janeiro Best Goalkeeper", "a0f70cbb7972bb0d": "Norwegian First Division Player of the Month", "a10648c4f1dc5409": "Japanese League 1", "a128a5f1892ff05a": "Dutch Goalkeeper of the Year", "a1316941685b7351": "greek player of the year", "a13206711750bbf9": "Dutch Young Player of the Year", "a1388bb695adfd77": "russian second division - volga", "a13eb88ddb95124f": "Swedish Lower Division", "a14b7cb6e9b787a2": "Athletic Club de Bilbao", "a1614206dd828d85": "Levante U.D.", "a167e1a401bf9afe": "Brazilian Rio de Janeiro Top Goalscorer", "a185055fc147c01a": "Danish Second Division Player of the Year", "a185f7cc07ca980e": "Deportivo Mor\xF3n", "a22390d614fac116": "Merconorte Cup", "a23061616678f32f": "BAHRAIN", "a23e9cdda7a3e0db": "NEPAL", "a265ae9dd9efad97": "croatian first division team of the week", "a27287dd91752317": "Dutch Manager of the Year", "a2e67febff4e8612": "Fenerbah\xE7e", "a36a5c681ef6ada4": "Belgian Fourth Division  C", "a378dab999dc817e": "Italian Serie B Team of the Week", "a3ce6a8d53c5607f": "Washington DC United", "a40849c7c30172f5": "Real Sporting de Gij\xF3n B", "a42c815f0f278e78": "English First Division Team of the Week", "a42eae842a52adb1": "Brazilian National Third Division", "a42f84c6609c9a2c": "English Players Premier Division Select", "a43bf11fc6248783": "English Second Division Young Player of the Month", "a4f3729f512e483e": "Japanese League 1 Team of the Year", "a51a559a47181edf": "Belgian First Division Top Goalscorer", "a51e254e8e6ecb83": "C.D. Tenerife", "a5238763b30fbba8": "Norwegian Second Division Group 2", "a5738e6518f13078": "Italian Serie A Young Player of the Year", "a57f795eff123d1d": "irish first division team of the week", "a5e925165d704c5b": "Hamburger SV (A)", "a667cea8f6514408": "Corporaci\xF3n de F\xFAtbol de la Universidad de Chile", "a67a41c8bc79d5da": "PINK", "a6d1a05966177964": "greek second division top goalscorer", "a6d24832381c2c41": "Brazilian Minas Gerais Best Player", "a762758526174323": "polish second division manager of the year", "a76bdbf4fb7e43a8": "Belgian Young Player of the Year", "a7b0278e4c33812d": "English First Division Manager of the Month", "a7e0bebe60f066c9": "Club Atl\xE9tico Osasuna B", "a7f587d90a515b66": "Spanish Super Cup", "a80b124527a64ef3": "Japanese J-League 1 Team of the Week", "a812999f02e801f6": "irish player of the month", "a8520863d1c65298": "Spanish Second Division B", "a8a8ae36e9f2e0c4": "n. irish premier division team of the week", "a91067a77b5f6d1d": "Brazilian Ga\xFAcho Lower Division", "a9357547f0560299": "Democratic Republic of Congo", "a93e6c6edd9ec61d": "Athletic Club de Bilbao B", "a9cffd701caad324": "Japanese Young Player of the Year", "aa0db396b7d5266b": "HUNGARY", "aa31667928a6fc38": "Norwegian Premier Division Manager of the Month", "aa396c9ca0507ca3": "Olympic Games", "aa4672882ef2d385": "Esporte Clube Juventude", "aa62ec570047cc25": "Brazilian Central Regional Cup", "aaa810db502eeb0e": "The Bahamas", "aac5abed2e24427c": "Norwegian Defender of the Year", "aaf698543d2fc9b1": "Real Murcia C.F.", "ab0b5752041df665": "Irish Premier Division Team Of The Year", "ab226f453b696427": "Real Valladolid B", "ab426a7b0d2a0aa8": "australian manager of the month", "ab5fcda87586b4e8": "Norwegian Midfielder of the Year", "ab789e900f3bb653": "turkish manager of the year", "abb491d05f36861d": "Ivory Coast", "abcf5fd9fc375a0b": "Esporte Clube Vit\xF3ria", "abe5cdcee6747af4": "Clube Sport Mar\xEDtimo B", "abf22485012c7040": "Associa\xE7\xE3o Atl\xE9tica Ponte Preta", "ac4d624c75637479": "English Conference", "ac4f5ba0d359e4cd": "sg hoechst ii", "ac720e9a9651ea44": "turkish 2. division category a", "ac776655a84bf199": "Finnish Second Division South", "acbddab8809bb9f2": "Spanish Second Division Goalkeeper of the Year", "aceed276f9383db9": "Japanese J-League 2", "ad1b2c6d60c33d44": "Italian Serie C2/B Team of the Week", "ad1d0a33d1475e29": "PAKISTAN", "ad60706bb97c6f34": "KAMPUCHEA", "ada6281363812d91": "croatian second division b player of the year", "ae11e295af24a512": "Scottish Second Division Team of the Year", "ae44ce9aa213c6b4": "Irish Ulster Senior League", "ae806c439effac10": "croatian a2/b division", "aedbcb9a3be18129": "Belgian Third Division Player of the Year", "af3cfe429b563f5b": "CONCACAF Cup Winners Cup", "af49035a06c4320b": "Rosario Central", "af7481d741d7428d": "Brazilian Northeast Regional Cup", "af74dba937270870": "Real Valladolid", "af7ad7eb7ee0665d": "Defensores de Belgrano", "b032051670787fed": "Brazilian Cup", "b0611844db1c32d8": "Brazilian Ga\xFAcho Best Player", "b081dccc87bab330": "Real Murcia C.F. B", "b08272e90bae2741": "Racing Club de Santander", "b0c4bd4d846a61b2": "German First Division Team of the Week", "b116c99a2c11258b": "EGYPT", "b11f203e8e6ce90d": "EUROPE", "b1360eaf70315a2e": "greek second division", "b15075df82317934": "Norwegian Second Division Group 5", "b1530397c9f9c69d": "greek cup", "b156dc86d8ed1ad5": "Finnish Goalkeeper of the Year", "b1601f694b9d336c": "Amber", "b16645952d45d269": "Japanese League 2 Team of the Year", "b1d0d896c8a2e8f8": "German Regional", "b2392e1748f28b97": "English First Division Young Player of the Month", "b27f500802e87dda": "croatian second division b team of the week", "b2c01c8a8a0d9a99": "Germany", "b32d4a3609247f25": "australian nsl young player of the year", "b368d05a0e4de859": "northern irish league premier division", "b41037665edbd8c3": "croatian second division north", "b426852daa7a9524": "welsh player of the year", "b436bc13f496a38a": "russian premier division team of the year", "b53ea702f75208f4": "Swedish First Division North Team of the Week", "b57e6c30643eaf6a": "RWANDA", "b596a4c772a84852": "Japanese J-League 2 Team of the Week", "b5cbdae8b42278b3": "Italian Serie C1/B Team of the Year", "b5cdfd62b2cf3cc6": "RW Oberhausen Amateure", "b5e19a9d616cb1d6": "Sporting Clube De Portugal", "b5ed41906b2a65b3": "SpVgg Unterhaching", "b5f9127c9b2cd94b": "Swedish Goalkeeper of the Year", "b636728d260b8ea5": "n. irish first division young player of the year", "b64ffd23fd8a8c0c": "Real Zaragoza B", "b6cd51adde53ef51": "Red 1", "b74d625cb3edd19b": "German Regional Division East", "b767860e241f855f": "Sporting Clube De Portugal B", "b77fa76f8b52ebc0": "French National", "b78f304e8cda8e2d": "Finnish Second Division East", "b7d177840ebb2217": "URUGUAY", "b7fa5d44b89640e7": "Brazilian Ga\xFAcho Best Goalkeeper", "b80bf4919df1ca9a": "Brazilian Champions Cup", "b842c5220805c201": "Danish First Division Young Player of the Year", "b8492d9a117206bd": "Brighton and Hove Albion", "b868316f49e24e00": "Swedish Second Division West Gotaland", "b8c0315c35c2639c": "Norwegian First Division Team of the Week", "b8c4892f00ec0f89": "australian manager of the year", "b93b9776163702f1": "Manchester United", "b96326ec587d1b82": "Brazilian 1st Division Top Goalscorer", "b968cfed328b2f2d": "Blue 3", "b9915a3afb80331b": "Portuguese Premier League", "b9aade37f226572c": "MALDIVES", "b9acd8a800a35976": "C.D. Tenerife B", "ba0cf2fa287d1b23": "russian premier division player of the month", "ba5e83d459aea3f1": "Brazilian S\xE3o Paulo Lower Division", "bad913d6a334bda7": "FC Schalke 04 Amateure", "baec12bf04860bba": "Los Andes", "bb63c6a4a2e437e2": "Scottish Second Division Manager of the Month", "bc36a6f3b1896fa5": "russian first division", "bc89af815409017b": "turkish fa cup", "bca7ef7eb5c74430": "irish presidents cup", "bcc32774745d351c": "finnish first division player of the month", "bd3a1e3b2bdc7cf6": "American Major League", "bd9034320e95c32e": "Portuguese Cup", "bda6c54d95bfea56": "FC Hansa Rostock", "bdace5e18c97b168": "Portuguese Second League Player of the Year", "bdb01781928c3f8d": "Brazilian Goi\xE1s State Championship", "be196d091fd0bfd8": "Cape Verde Islands", "be37800206371cd3": "Portuguese Second Division", "bf5fd368672c0578": "northern irish league cup", "bfc56f2e2ff3b06b": "German Second Division Top Goalscorer", "c006c7e3ab14d686": "Black", "c050717f6f8bd5c5": "German Striker of the Year", "c0517613a51719e7": "n. irish first division team of the week", "c0873d01e4bfa6a2": "Irish Group C", "c091ebb65f6451dc": "African Cup of Nations", "c0c7e8cc9b7dd61d": "turkish 2. division group 5", "c0ccaab65adfab6a": "Coritiba Football Club", "c0dff9a4c5a5737b": "Brazilian Northeast Lower Division", "c139e47c27ef5f12": "irish premier division team of the week", "c1484e9ea861e7c1": "French First Division Player of the Year", "c15a8c80e2d47a94": "Finnish Manager of the Year", "c169e3e809d93a79": "1.FC Kaiserslautern Amateure", "c1af934f95bdcecb": "FC Schalke 04", "c1c50a1bd47ce313": "Italian Serie C1/A Manager of the Year", "c1f3052eefe6dccb": "Argentinian Second Division Team of the Week", "c25da5108ded3cf5": "French Players Second Division Player of the Year", "c276baffb2fe4a9f": "russian first division player of the month", "c2d135641148589f": "welsh premier division", "c32f5de8269a9ace": "Switzerland", "c35449139fe6429c": "TIMOR", "c37fd898959ec428": "n. irish premier division manager of the month", "c38c752741fd260d": "Portuguese Second Division B South", "c3adb030a93d09c4": "Danish Second Division Young Player of Year", "c3befd1d6fbdc6f2": "C\xF3rdoba C.F.", "c42f580108029f09": "CHILE", "c441f075adb493b8": "S.D. Lemona", "c459cfc655115d1b": "Scottish Premier Division Team of the Week", "c49d3c6e422524cd": "Sport Club Corinthians Paulista", "c4ac3f52279eb175": "Atl\xE9tico Tucum\xE1n", "c4f0182b8101b8fd": "Purple 1", "c511e860ba762a6c": "Brazilian North Regional Cup", "c530a31057a538be": "greek second division manager of the year", "c580117bbe388d21": "Cardiff City", "c585f1decb986f7f": "Australia", "c5acd1beefee8e1d": "Portuguese Premier Division Team of the Year", "c627c35d4cd700b9": "1.FC K\xF6ln U23", "c68c0f77134ea7e2": "Sporting Clube de Braga", "c6d89f0754e7940a": "Spanish First Division Goalkeeper of the Year", "c6ee44dab0f986ed": "SSV Ulm 1846 II", "c72b2c6ebdc73157": "Bayern M\xFCnchen Amateure", "c733cbede3862790": "australian top goalscorer", "c74b9d2c5b3aa453": "Sao Tome & Principe", "c762ea66806ee5b3": "welsh top goalscorer", "c79d55cece3856cb": "Japanese League 2 Team of the Week", "c7e082dd6855f39e": "Argentine Metropolitan Zone", "c834921f418eaa74": "welsh team of the week", "c8708691e48c6f2c": "German First Division Top Goalscorer", "c886ed30307e471b": "northern irish league first division", "c88ece689f3e506d": "German Second Division", "c89beab41ec1d89b": "french national team of the week", "c91bd9c288c0a7c5": "COLOMBIA", "c94b56e02b7e9b04": "BENIN", "c975aaa4b0d7d5da": "Brazilian Northeast Best Goalkeeper", "c97e5d1a62ea4d70": "n. irish first division manager of the month", "c994f4ba8932784f": "Spanish Player of the Year", "c9cf8468d7fa4f61": "Arsenal de Sarand\xED", "ca08ecdaecb9bc0f": "Gimnasia y Esgrima de Jujuy", "ca31b28389d920de": "Estudiantes de La Plata", "ca4b0ef36537dac7": "Scottish League Cup", "ca4f94a39958e765": "Irish First Division", "ca9e651763255754": "TIGRE", "cae0fe4a77e3f0d0": "Club Deportivo Universidad Cat\xF3lica", "caf3d22107e02c69": "northern irish cup", "cb22d0cd4107d345": "French Players First Division Player of the Year", "cb38abd3fc6edf90": "Danish First Division Player of the Year", "cb86cdb8e3900a6c": "C.D. Castell\xF3n B", "cb88aa85382d26c8": "Finnish Premier Division", "cbdbda1916ca8b11": "Scottish Second Division Manager of the Year", "cc343c2e64329c65": "'B' International", "cc3d6b2176eba4a5": "YEMEN", "cc75d2d2d772d0ca": "Trinidad & Tobago", "ccce216a59d326e4": "United Arab Emirates", "cd111a88b18961c7": "Tottenham Hotspur", "cd12dcf7b9e2160f": "San Jose Earthquakes", "cd2685086ff52087": "Brazilian Pernambuco Top Goalscorer", "cd2cc487cf59eb80": "Spanish Second Division B1", "cd535cd72bfeadf3": "Central C\xF3rdoba de Rosario", "cd97981cba07699c": "Swedish Premier Division Team of the Week", "cdd7e95f518a1b05": "American USISL", "cdeafdf337d0a2d6": "Amurrio C.F.", "ce0109fd81b55e86": "FYR of Macedonia", "ce31173089eabf78": "Finnish First Division South", "ce3dbdce6e1713b7": "Levante U.D. B", "ce5c1aea19703f98": "turkish 2. division group 1", "ce7798e643c34c65": "croatian first division top goalscorer", "ce78ea39315133b7": "FC Bayern M\xFCnchen", "cea6e08605496fcf": "Scotland", "ceb26175300c9cff": "finnish first division manager of the month", "cf141f3e7d01fb51": "Finnish First Division North", "cf5ddb78429bf2b5": "Brazilian Goi\xE1s Best Goalkeeper", "cf9445e7a91da3c5": "St Vincent & The Grenadines", "cfac6be1507752bc": "English Second Division Manager of the Year", "d013af0e9b3fd1d1": "World Cup Dream Team", "d03fa910cffdc180": "Italian Serie C2/C Team of the Week", "d09aceda06a189bb": "English Third Division Manager of the Year", "d0b47690f2a45203": "German Player of the Year", "d0b909dae4e22cfe": "European Football Championship", "d104eeaede2fdf92": "Portuguese Second League", "d13284b698008363": "australian nsl manager of the year", "d1775cdbcf90d786": "PANAMA", "d18a48f6ba183bdb": "Ferro Carril Oeste", "d18f165a67f82a70": "Scottish Third Division Manager of the Year", "d1eb411e6eea80d5": "Fortuna D\xFCsseldorf ii", "d2263b3772d959f6": "SOUTHAMPTON", "d27c899eb5eb67ca": "BOLIVIA", "d299927fdea2d5a7": "THAILAND", "d2a571bef04fbd8b": "South American Recopa", "d2b10f156d917b07": "Atl\xE9tico de Madrid", "d2fac3ebba2db6b1": "Univ.de Chile", "d3009e66d11db01f": "Belgian Third Division B", "d31299d696c70839": "Danish First Division", "d32f1af4e8def961": "Korean Super Cup", "d34121a823909295": "Hertha BSC Berlin", "d38edc92a63ffb28": "Racing Club", "d397ee74ce3c7883": "Belgian Third Division", "d3981267be905293": "Japanese Administrative Division", "d3ecc5b7fe38ffd3": "ATLANTA", "d4328f17fc46dfde": "IRAN", "d444b6ae0f52bf92": "English Conference Manager of the Year", "d4d32997650bf1ce": "Swedish Second Division North", "d4d816fd78a633a8": "Borussia M'gladbach", "d4e8725d2a3e8926": "turkish player of the year", "d520d1d782684ac2": "San Marino", "d561f14e8f19688e": "croatian a1 division", "d56d0ff69b62792a": "ENGLAND", "d5b5bf5218f66e31": "russian first division team of the year", "d5c1aa3bf0d7ec31": "English Conference Young Player of the Month", "d5da7a00d096fe40": "Karlsruher SC (A)", "d5e2c094d0b38851": "Dutch Johan Cruijff Schaal", "d60c14455e9a2dac": "Italian Serie C2/B", "d643e5a22dccf89b": "Tennis Borussia Berlin", "d64465f9ce103a79": "European Goalkeeper of the Year", "d6520f5dcb7c8985": "Brazilian S\xE3o Paulo Top Goalscorer", "d680c1068a07df4b": "German First Division Player of the Month", "d686f5139097f063": "Brazilian Ga\xFAcho Top Goalscorer", "d6a1f3ad2e6c1ede": "Lan\xFAs", "d6ae353f2b1d6b35": "Oceania Club Championship", "d6e984237abff708": "French First Division Team of the Week", "d70f37fd61e5bd0f": "Asian Cup Qualifying", "d74f56233e602271": "Spanish Second Division B2", "d75522d98261d90c": "VfL Bochum (A)", "d803839c998926c3": "greek super cup", "d82b2ba887230bc5": "Univ. de Chile", "d831ab2bc3c83fec": "Finnish Cup", "d83d0388b282d66a": "South Korea", "d8503e7b4075511b": "Green 2", "d854169a7fa8233e": "ALGERIA", "d855ccdd54863119": "Clube de Regatas Flamengo", "d8705229b0623bef": "Argentine Premier Division", "d88cdb98a2a7f3ad": "Albacete Balompi\xE9 B", "d8a8f10079ff020e": "Karlsruher SC", "d91dbe00ac7a7e7b": "Brazilian 1st Division Young Player of the Year", "d98c7463d23e53ca": "English Players First Division Select", "d99507dad5a91314": "australian nsl manager of the month", "d9ed9c53821745eb": "Danish Player of the Year", "da7bbee4d36c1535": "Blue 2", "dafdd889459942fc": "Rot-Wei\xDF Oberhausen", "db03422a40118ff6": "australian nsl leading goalscorer", "db0e5fcda170209b": "Sevilla C.F. B", "db3921bcc2985201": "Finnish Second Division North", "db3fecd29a39f00b": "turkish 2. division category b g3", "db849bbf3e5c8127": "GALATASARAY", "dbb0507bdfcbc98b": "oceania nations cup", "dbd2bfb0fc5192bf": "polish second division team of the week", "dc06bab46bdcd39b": "Brazilian 1st Division Player of the Year", "dc3fa38bfb81f653": "Elche C.F. B", "dc99ce1b7ca01a5b": "french players national player of the year", "dca233c76ef35de0": "Polish Second Division", "dcacc5666aba7cbb": "Guinea-Bissau", "dcb28f3848a2d084": "french national player of the year", "dcdc0c780bb88091": "The Congo", "dce8998163174389": "Brown 1", "dcf1fe2c91d98353": "El Porvenir", "dd2ec82dced93213": "Belgian Fourth Division  A", "dd636b3ca70e791b": "Sociedade Esportiva Palmeiras", "ddfcfaaa93255316": "Brazilian 2nd Division Top Goalscorer", "de140bede4272a29": "Real Club Celta de Vigo", "de336c090560e101": "Belgian Fourth Division  B", "de5442f03860c03d": "Portuguese Second Division Most Man of the Match", "dee8247d1b1e6931": "Danish Premier Division Player of the Year", "deebe61bbc72a051": "stuttgarter kickers", "df1541694717553f": "greek second division player of the year", "df3a1b2f37ca9012": "British Virgin Islands", "df46a8ab83bedf62": "Finnish Player of the Year", "df6e985e4c02788b": "Portuguese Second Division Top Goalscorer", "df76f321fd04fc5e": "World Cup CONCACAF Qualifying Section", "dfa40098f709a5c2": "Japanese University League", "dfafe91b4df16ea5": "MLS All Stars East", "dfe6280efa5f5bef": "irish league cup", "dffbecd2aa29aff2": "fsv mainz 05 ii", "e01993322aed7a72": "TSV M\xFCnchen 1860 Amateure", "e019c55b469bdcd4": "greek lower division", "e0c67046a3c83fbd": "American Samoa", "e0eae764f2c00bfd": "GRENADA", "e116cdbf5a8fe4ac": "FC Hansa Rostock (A)", "e15b9917a3450a62": "Club de F\xFAtbol de la Universidad de Chile", "e1719015810f4089": "Italian Serie C2/C Top Goalscorer", "e19e4d1eb8849367": "J Cup", "e1acefb656872ca9": "U.D. Salamanca", "e1ba367aef91d23c": "U.D. Las Palmas B", "e2301e97796fee31": "Italian Super Cup", "e2b5367880a3bb5a": "Rayo Vallecano de Madrid", "e2c0a91bec867b94": "greek premier division player of the year", "e2e1e9220415ec1c": "russian second division - west", "e34755438b3b3b7f": "English Third Division Team of the Week", "e354d14faa304275": "Independiente Rivadavia de Mendoza", "e3868f0895c637fe": "World Cup South American Qualifying Section", "e387ce586b4a34cf": "ALMAGRO", "e410424d862ce13f": "Irish Connacht Senior League", "e4609606fac6cc2e": "SV Werder Bremen (A)", "e46e98b84eb37c36": "MALAWI", "e47a53d96fc8ec51": "Japanese Manager of the Year", "e4bb679d976e9824": "Orange 1", "e5087c6dfcb4ebec": "Brazilian Ga\xFAcho State Championship", "e51914dd7772fa3f": "Republic of Ireland", "e519d94c7b4d6836": "Swedish Rookie of the Year", "e520eb4ad177910f": "English Premier Division Young Player of the Month", "e521bf3948326dd8": "Scottish First Division Team of the Year", "e52535a78441b4d5": "Brazilian Paran\xE1 Best Goalkeeper", "e52eafd3fffec43c": "polish first division young player of the YEAR", "e5319149f81d5ee2": "Besiktas JK", "e54d15f5490bb238": "Belgian League Cup", "e58939d32b067e0a": "NY-NJ Metrostars", "e5d8d525100c7ac0": "German First Division", "e62a1686aab8cba3": "welsh manager of the month", "e62cc3d751656baf": "FC St. Pauli (A)", "e63c04df0009b1d4": "Real Oviedo C.F.", "e66a131f47b0829c": "Green 1", "e70e28f9a24483e1": "Real Madrid C.F.", "e72dbb612b1ad72a": "Eintracht Frankfurt (A)", "e7869a1b46a2efd0": "Danish First Division Team of the Week", "e7ca5badbba2b39f": "Japanese Super Cup", "e7d6fe948ea02422": "n. irish premier division young player of the year", "e83f024f9a1156e0": "ALBANIA", "e873c7dc65ab2dbf": "inter-american cup", "e883a76a30b245c2": "OMAN", "e88cabe293152499": "Scottish Third Division", "e8b0db6473f6f213": "Danish Premier Division", "e9076b7139e592fd": "FC St. Pauli Amateure", "e91447e2908e7c3a": "Oceania Champions Cup", "e92c0a5db3a850f6": "Blue 1", "e98209c524cad714": "European Midfielder of the Year", "e993659a9393585a": "DJIBOUTI", "e99fe6ec151c981e": "English First Division", "e9f63c69a39f12d4": "n. irish premier division top goalscorer", "e9fcb9f58ef46d7d": "Irish Group E", "ea1cab0c0b142924": "1.FC K\xF6ln Amateure", "ead29c1954fd89fd": "Belgian Golden Boot", "ead9a3558b1692a8": "Korean League", "eae33aebc5874253": "Cambodia", "eb007e38493ee1dc": "Norwegian First Division Manager of the Month", "eb20c9059172b66a": "Dutch Premier Division Top Goalscorer", "eb2230485d2da72f": "SUDAN", "eb336099939bbfe0": "a Lower Division", "eb38ff112e559bc3": "Scottish Premier Division Young Player of Month", "eb48bbf51c4c16dd": "European Defender of the Year", "eb6bdaa91796ad89": "English Players Third Division Select", "ec07f25808f8458e": "Brazilian National First Division", "ec8ac39a5a60e4fa": "Brazilian 2nd Division Young Player of the Year", "ec9c4dd8abc13d15": "East Germany", "ed13ad9a5761b234": "BURUNDI", "ed52ef63022c95b7": "irish league lower division", "ed6906c174ec4ef4": "Japanese Football League", "ed980f1ecaebe2b7": "Brazilian 2nd Division Team of the Week", "ed9aa36b03edf6e7": "World Cup Golden Boot", "ed9ba028abf9fa54": "Italian Serie B Team of the Year", "edc553290d5f9557": "Botafogo de Futebol e Regatas", "edd9e85d9abde6f3": "English Premier Division Team of the Week", "edf31e4f86e7b275": "French Most Popular Player of the Year", "ee139bd0fd941847": "ASIA", "ee52c49c688dfabc": "1.FC Saarbr\xFCcken", "ee54b1b1e9bc25ac": "Costa Rica", "ee72952f6607aa0c": "Col\xF3n de Santa F\xE9", "ee7be3c2c5ec6883": "English Premier Division Manager of the Month", "ee7c32abebd4d7ee": "polish super cup", "ef682a1aa191bce5": "Scottish Third Division Team of the Year", "ef84d9fb74491105": "Japanese Emperor's Cup", "ef9750b7f47423d3": "Portuguese Second Division B", "f0307f23f41fb7a1": "Intercontinental Cup", "f04ad4d28e19a211": "AFGHANISTAN", "f04cea96bdd21686": "Gimnasia y Esgrima de Concepci\xF3n del Uruguay", "f0561df6d26e34dd": "Brunei Darussalam", "f06916b35863b8dc": "French Second Division Team of the Week", "f0871dafaa9aad08": "SWAZILAND", "f0990dc8a0f70ffb": "SUNDERLAND", "f0bcfd15fdf3accc": "Brazilian North Best Goalkeeper", "f0cbf74532a8d0ec": "Sport Club do Recife", "f102283f558f7967": "Dutch Premier Division Player of the Year", "f15653abe34b7665": "SV Werder Bremen", "f17f6b658c4b6feb": "Croatia", "f191ab20a23b3c50": "Gr\xEAmio Foot Ball Porto-Alegrense", "f1ebd231a348712a": "BAHAMAS", "f1fb2e90822d2b2d": "Football Tournament of the Asian Games", "f1ff7a96af16084f": "Portuguese Premier League Manager of the Year", "f21ff2d51e16589e": "Dallas Burn", "f2488df067b3f5a5": "VfB Leipzig", "f2d265a6151b9904": "Brazilian 3rd Division Team of the Week", "f34e0d5a26a3569b": "Dutch First Division Golden Boot", "f382b0beecbbae97": "SURINAM", "f3bcb21e6ec47d37": "Brazilian Bahia Top Goalscorer", "f3fff2c4dee1844c": "C.P. M\xE9rida Promesas", "f40079e1e22fc5d9": "Belgian Second Division Team of the Week", "f45c8cbc670c054d": "North America", "f46d0dfd658c7f2f": "turkish premier division team of the year", "f47ead76d04107b8": "Estudiantes de Buenos Aires", "f4cb75e90ad07f8c": "ECUADOR", "f50b92b29527bc02": "Puerto Rico", "f52df2295b986f55": "Under 21 International", "f57147693006c950": "SEYCHELLES", "f5885b5927323e15": "BARBADOS", "f5d4ff17a0423e79": "Italian Serie A", "f64198b5be78bc4a": "Columbus Crew", "f694834609539c90": "croatian third division central", "f6ad940915bb2c12": "Scottish Premier Division Manager of the Year", "f6b323fdd9f99c63": "LIBYA", "f6c2aeb035be469b": "MLS Defender of the Year", "f6de4dab7fb82d28": "BV Borussia Dortmund", "f6e504a2b8a2eead": "Italian Serie C Cup", "f73199dcfaa9c9b6": "American D3-Pro League", "f759e368c3a648f2": "Kansas City Wizards", "f7cd2e0c189f1898": "Scottish Second Division Team of the Week", "f8019f392ead3d58": "C.D. Alav\xE9s", "f807c1ef7634ad42": "irish league premier division", "f820e53e94b7edc6": "Godoy Cruz de Mendoza", "f837dbc21c7ebafb": "Glasgow Celtic", "f8aaa72caf08156e": "French First Division Goalkeeper of the Year", "f8d170cc99acef10": "English Premier Division", "f92e65b384424532": "S.D. Compostela B", "f93ffc23e31b0523": "Scottish Cup", "f9b92de7e78594ce": "Brazilian Santa Catarina Lower Division", "f9ba49794bb301dd": "St Kitts & Nevis", "f9f2e4d7663efd44": "Brazilian S\xE3o Paulo State Championship", "fa189e1d1b874f6b": "australian nsl player of the year", "fa27e700926b5bbb": "PARAGUAY", "fa4552eb62ff17d8": "Argentine Interior Zone", "fad54916d2b099d6": "Northern Irish Group D", "fb2630e1d6697def": "Brazilian Goi\xE1s Lower Division", "fb54e9062429a937": "INDIA", "fb917abc01535b5c": "FC Hansa Rostock Amateure", "fbef8d3214e2a1e1": "German Cup", "fc2a412561c5240d": "Portuguese Second Division B North", "fc3d83ccc917fd87": "irish player of the year", "fc4e4c6cef426199": "Eintracht Frankfurt Amateure", "fc4f9c94394e55c0": "GHANA", "fc4fcdd3cf808bf4": "ANDORRA", "fc5544df9cadad0d": "Real Betis Balompi\xE9", "fc5a8beb5f8175df": "welsh young player of the year", "fc762c330c97c8f4": "Italian Serie C1/A", "fc7e6b3becac0033": "Green 5", "fce53d2708cd34de": "Northern Irish Group C", "fcfa6396e5154d05": "Finnish Premier Division Top Goalscorer", "fd1678c3224f123b": "S\xE3o Paulo Futebol Clube", "fd26a087ca744eed": "Cayman Islands", "fd4953e76f4337dc": "MYANMAR", "fd8711d30c801fa6": "TAIWAN", "fdab4826b4dafe8a": "Belgian Second Division Top Goalscorer", "fdc224c5d6886344": "PERU", "fdd4c74b987e6c3e": "Spanish Second Division B3", "fde651f600048683": "Spanish First Division", "fe434cbb6b10eafe": "Cyan 2", "fea0e3b5e8e59c6a": "Brazilian North Best Player", "ff000309863760a8": "Swedish First Division Team of the Week", "ff188a7f4d037e99": "Norwegian Second Division Group 3", "ff3c037a7e688dca": "Swedish Manager of the Year", "ff4441e3440f974c": "1.FC N\xFCrnberg Amateure", "ff63d149bd73429d": "JAMAICA", "ff7b215a44813ca4": "Norwegian Second Division Group 4", "ff817c9bed3e9d54": "Italian Serie C2/C Team of the Year", "ffd9c31333130d1f": "Bayer 04 Leverkusen" };
    }
  });

  // lib/cm0102-core/dist/src/names.js
  var require_names = __commonJS({
    "lib/cm0102-core/dist/src/names.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.neededNameHash = neededNameHash;
      exports.neededNameText = neededNameText;
      exports.neededNames = neededNames;
      exports.checkNeededNames = checkNeededNames;
      var text_1 = require_text();
      var sha256_1 = require_sha256();
      var neededNames_1 = require_neededNames();
      function neededNameHash(name) {
        const b = (0, text_1.encodeTextBytes)(name);
        for (let i = 0; i < b.length; i++)
          if (b[i] >= 65 && b[i] <= 90)
            b[i] += 32;
        return (0, sha256_1.sha256Hex)(b).slice(0, 16);
      }
      function neededNameText(hash) {
        return neededNames_1.NEEDED_NAME_TEXT[hash] ?? hash;
      }
      var cache = /* @__PURE__ */ new WeakMap();
      function neededNames(schema) {
        const hit = cache.get(schema);
        if (hit)
          return hit;
        const nn = schema.needed_names;
        const out = [];
        for (const [table, list] of Object.entries(nn?.tables ?? {}))
          for (const e of list)
            out.push({ table, key: e.key, hashes: e.names, names: e.names.map(neededNameText), why: e.why });
        cache.set(schema, out);
        return out;
      }
      function checkNeededNames(t, schema, opts = {}) {
        const why = opts.why ?? ["load"];
        const all = neededNames(schema);
        const have = /* @__PURE__ */ new Map();
        const hashesOf = (table) => {
          let s = have.get(table);
          if (s)
            return s;
          s = /* @__PURE__ */ new Set();
          let tb = null;
          try {
            tb = t.table(table);
          } catch {
            tb = null;
          }
          if (tb && tb.hasField("name")) {
            const skip = opts.skipRows?.[table];
            for (let r = 0; r < tb.length; r++)
              if (!skip || !skip(r))
                s.add(neededNameHash(tb.get(r, "name")));
          }
          have.set(table, s);
          return s;
        };
        const res = { checked: 0, missing: [], notLookedFor: [], renamed: [] };
        all.forEach((entry, i) => {
          if (!entry.why.some((w) => why.includes(w)))
            return;
          res.checked++;
          const rows = hashesOf(entry.table);
          const exe = opts.exeNames ? opts.exeNames[i] : null;
          if (exe && exe.length === 0) {
            res.notLookedFor.push(entry);
            return;
          }
          const lookedFor = exe ?? entry.names;
          const hashes = exe ? exe.map(neededNameHash) : entry.hashes;
          if (!hashes.some((h) => rows.has(h))) {
            res.missing.push({ entry, lookedFor });
            return;
          }
          if (exe && !exe.every((n) => entry.hashes.includes(neededNameHash(n))))
            res.renamed.push({ entry, lookedFor });
        });
        return res;
      }
    }
  });

  // lib/cm0102-core/dist/src/data/keysites.js
  var require_keysites = __commonJS({
    "lib/cm0102-core/dist/src/data/keysites.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.KEY_SITES = void 0;
      exports.KEY_SITES = { "'B' International": [2163388], "1.FC Kaiserslautern": [2184797], "1.FC Kaiserslautern (A)": [2184848], "1.FC Kaiserslautern Amateure": [2184826], "1.FC K\xF6ln": [2189630], "1.FC K\xF6ln Amateure": [2189657], "1.FC K\xF6ln U23": [2189679], "1.FC N\xFCrnberg": [2189772], "1.FC N\xFCrnberg Amateure": [2189799], "1.FC Saarbr\xFCcken": [2189951], "1.FC Saarbr\xFCcken Amateure": [2189978], "1.FC Saarbr\xFCcken II": [219e4], "A Lower Division": [2163010], "A Premier Division": [2161536], "AS Monaco": [2184067], "Afghanistan": [2152471], "Africa": [2113271, 2114192, 2192208], "African Cup of Nations": [2163577], "African Footballer of the Year": [2168415], "Albacete Balompi\xE9": [2187963, 5824380], "Albacete Balompi\xE9 B": [2187992], "Albania": [2152504], "Aldosivi": [2182912], "Algeria": [2152533], "All Boys": [2183275], "Almagro": [2183536], "Almirante Brown de Arrecifes": [2182796], "American A-League": [2159158], "American D3-Pro League": [2159209], "American MLS All-Stars": [2161246], "American Major League": [2159129], "American Samoa": [2158320], "American USISL": [2159187], "Amurrio C.F.": [2186488], "Andorra": [2152562], "Angola": [2152591, 2264619], "Anguilla": [2158455], "Antigua & Barbuda": [2152620], "Arenas Getxo Bilbao": [2186851], "Argentina": [946221, 2152649, 2207095, 2252547], "Argentine Interior Zone": [2161115], "Argentine Metropolitan Zone": [2161086], "Argentine Premier Division": [2160655], "Argentine Second Division": [2160684], "Argentine Third Division": [2161173], "Argentinian Premier Division Team of the Week": [2172324], "Argentinian Second Division Team of the Week": [2172353], "Argentino de Rosario": [2181027], "Argentinos Juniors": [2181201], "Armenia": [2152678, 2242239], "Arminia Bielefeld": [2189380], "Arminia Bielefeld Amateure": [2189407], "Arminia Bielefeld II": [2189429], "Arsenal": [2181578], "Arsenal de Sarand\xED": [2183391], "Aruba": [2152707], "Asia": [2113300, 2114225, 2192273], "Asian Champions Cup": [2160567], "Asian Club Championship": [2160589], "Asian Cup": [2163359], "Asian Cup Qualifying": [2163286], "Asian Cup Winners Cup": [2160611], "Asian Cup Winners' Cup": [2160633], "Asian Games Football Tournament": [2163337], "Asian Super Cup": [2163935], "Associa\xE7\xE3o Atl\xE9tica Ponte Preta": [167126, 2187447], "Associa\xE7\xE3o Portugesa de Desportos": [2187185], "Associa\xE7\xE3o Portuguesa de Desportos": [2187207], "Aston Villa": [2183772], "Athletic Club de Bilbao": [2181694, 5824228], "Athletic Club de Bilbao B": [2181839], "Atlanta": [2183565], "Atl\xE9tico Rafaela": [2182738], "Atl\xE9tico Tucum\xE1n": [2182825], "Atl\xE9tico de Madrid": [2181781, 5824388], "Atl\xE9tico de Madrid B": [2181810], "Aurrer\xE1 Ondarroa C.D.": [2186880], "Australia": [946442, 2152736], "Austria": [946664, 2152765], "Azerbaijan": [2152794], "BJK Besiktas": [2188863], "BV Borussia Dortmund": [2184979], "Bahamas": [2152845], "Bahrain": [2152867], "Banfield": [2183130], "Bangladesh": [2152896], "Barakaldo C.F.": [2186546], "Barbados": [2152925], "Baskonia C.D.": [2186909], "Bayer 04 Leverkusen": [2184870], "Bayer 04 Leverkusen U21": [2184943], "Bayer Leverkusen (A)": [2184921], "Bayer Leverkusen Amateure": [2184899], "Bayern M\xFCnchen Amateure": [2185153], "Belarus": [2152954], "Belgian Cup": [2162225], "Belgian First Division": [2159231], "Belgian First Division Goalkeeper of the Year": [2169314], "Belgian First Division Revelation of the Year": [2174556], "Belgian First Division Team of the Week": [2173778], "Belgian First Division Top Goalscorer": [2174505], "Belgian First Division Young Player of the Year": [2174534], "Belgian Fourth Division  A": [2163964], "Belgian Fourth Division  B": [2163993], "Belgian Fourth Division  C": [2164022], "Belgian Fourth Division  D": [2164051], "Belgian Golden Boot": [2169256], "Belgian League Cup": [2162254], "Belgian Manager of the Year": [2171476], "Belgian Second Division": [2159260], "Belgian Second Division Team of the Week": [2173807], "Belgian Second Division Top Goalscorer": [2174578], "Belgian Super Cup": [2162196], "Belgian Third Division": [2163803], "Belgian Third Division A": [2159289, 2163825], "Belgian Third Division B": [2159318], "Belgian Third Division Player of the Year": [2174636], "Belgian Third Division Team of the Week": [2174607], "Belgian Third Division Top Goalscorer": [2174665], "Belgian Young Player of the Year": [2172295], "Belgium": [946886, 947108, 2152983], "Belgrano de C\xF3rdoba": [2181549], "Belize": [2153012], "Benin": [2153041], "Bermeo Club": [2186604], "Bermuda": [2153070], "Besiktas JK": [2188885], "Black": [2111602], "Blue 1": [2112128], "Blue 2": [2112157], "Blue 3": [2112186], "Blue 4": [2112215], "Blue 5": [2112244], "Boca Juniors": [2181114], "Bolivia": [2153099], "Bor. M'gladbach Amateure": [2189745], "Borussia Dortmund": [2184961], "Borussia Dortmund (A)": [2185015], "Borussia Dortmund Amateure": [2184997], "Borussia M'gladbach": [2189701], "Borussia Mgladbach": [2189723], "Bosnia-Herzegovina": [2153128], "Botafogo Futebol Clube": [2187374], "Botafogo de Futebol e Regatas": [166516, 2187396], "Botswana": [2153157, 2196218], "Brazil": [947330, 2153186], "Brazilian 1st Division Player of the Year": [2178805], "Brazilian 1st Division Team of the Week": [2178893], "Brazilian 1st Division Team of the Year": [2178920], "Brazilian 1st Division Top Goalscorer": [2178947], "Brazilian 1st Division Young Player of the Year": [2178974], "Brazilian 2nd Division Player of the Year": [2179001], "Brazilian 2nd Division Team of the Week": [2179028], "Brazilian 2nd Division Team of the Year": [2179055], "Brazilian 2nd Division Top Goalscorer": [2179082], "Brazilian 2nd Division Young Player of the Year": [2179109], "Brazilian 3rd Division Player of the Year": [2179136], "Brazilian 3rd Division Team of the Week": [2179163], "Brazilian 3rd Division Team of the Year": [2179190], "Brazilian 3rd Division Top Goalscorer": [2179217], "Brazilian 3rd Division Young Player of the Year": [2179244], "Brazilian Bahia Best Goalkeeper": [2179271], "Brazilian Bahia Best Player": [2179298], "Brazilian Bahia Lower Division": [2167193], "Brazilian Bahia State Championship": [2167787], "Brazilian Bahia Team of the Week": [2179325], "Brazilian Bahia Top Goalscorer": [2179352], "Brazilian Central Best Goalkeeper": [2179379], "Brazilian Central Best Player": [2179406], "Brazilian Central Lower Division": [2167220], "Brazilian Central Regional Cup": [2167571], "Brazilian Central State Championship": [2167517], "Brazilian Central Team of the Week": [2179433], "Brazilian Central Top Goalscorer": [2179460], "Brazilian Champions Cup": [2167733], "Brazilian Cup": [2168057], "Brazilian Ga\xFAcho Best Goalkeeper": [2179487], "Brazilian Ga\xFAcho Best Player": [2179514], "Brazilian Ga\xFAcho Lower Division": [2167463], "Brazilian Ga\xFAcho State Championship": [2167841], "Brazilian Ga\xFAcho Team of the Week": [2179541], "Brazilian Ga\xFAcho Top Goalscorer": [2179568], "Brazilian Goi\xE1s Best Goalkeeper": [2179595], "Brazilian Goi\xE1s Best Player": [2179622], "Brazilian Goi\xE1s Lower Division": [2167382], "Brazilian Goi\xE1s State Championship": [2167706], "Brazilian Goi\xE1s Team of the Week": [2179649], "Brazilian Goi\xE1s Top Goalscorer": [2179676], "Brazilian Minas Gerais Best Goalkeeper": [2179703], "Brazilian Minas Gerais Best Player": [2179730], "Brazilian Minas Gerais Lower Division": [2167409], "Brazilian Minas Gerais State Championship": [2167922], "Brazilian Minas Gerais Team of the Week": [2179757], "Brazilian Minas Gerais Top Goalscorer": [2179784], "Brazilian National First Division": [2168084], "Brazilian National Second Division": [2168003], "Brazilian National Third Division": [2167652], "Brazilian North Best Goalkeeper": [2179811], "Brazilian North Best Player": [2179838], "Brazilian North Lower Division": [2167301], "Brazilian North Regional Cup": [2167625], "Brazilian North State Championship": [2167490], "Brazilian North Team of the Week": [2179865], "Brazilian North Top Goalscorer": [2179892], "Brazilian Northeast Best Goalkeeper": [2179919], "Brazilian Northeast Best Player": [2179946], "Brazilian Northeast Lower Division": [2167355], "Brazilian Northeast Regional Cup": [2167814], "Brazilian Northeast State Championship": [2167598], "Brazilian Northeast Team of the Week": [2179973], "Brazilian Northeast Top Goalscorer": [218e4], "Brazilian Paran\xE1 Best Goalkeeper": [2180027], "Brazilian Paran\xE1 Best Player": [2180054], "Brazilian Paran\xE1 Lower Division": [2167436], "Brazilian Paran\xE1 State Championship": [2167895], "Brazilian Paran\xE1 Team of the Week": [2180081], "Brazilian Paran\xE1 Top Goalscorer": [2180108], "Brazilian Pernambuco Best Goalkeeper": [2180135], "Brazilian Pernambuco Best Player": [2180162], "Brazilian Pernambuco Lower Division": [2167274], "Brazilian Pernambuco State Championship": [2167760], "Brazilian Pernambuco Team of the Week": [2180189], "Brazilian Pernambuco Top Goalscorer": [2180216], "Brazilian Rio de Janeiro Best Goalkeeper": [2180243], "Brazilian Rio de Janeiro Best Player": [2180270], "Brazilian Rio de Janeiro Lower Division": [2167328], "Brazilian Rio de Janeiro State Championship": [2167976], "Brazilian Rio de Janeiro Team of the Week": [2180297], "Brazilian Rio de Janeiro Top Goalscorer": [2180324], "Brazilian Rio-S\xE3o Paulo Tournement": [2167949], "Brazilian Santa Catarina Best Goalkeeper": [2180351], "Brazilian Santa Catarina Best Player": [2180378], "Brazilian Santa Catarina Lower Division": [2167247], "Brazilian Santa Catarina State Championship": [2167679], "Brazilian Santa Catarina Team of the Week": [2180405], "Brazilian Santa Catarina Top Goalscorer": [2180432], "Brazilian South-Minas Regional Cup": [2167868], "Brazilian S\xE3o Paulo Best Goalkeeper": [2180459], "Brazilian S\xE3o Paulo Best Player": [2180486], "Brazilian S\xE3o Paulo Lower Division": [2167544], "Brazilian S\xE3o Paulo State Championship": [2168030], "Brazilian S\xE3o Paulo Team of the Week": [2180513], "Brazilian S\xE3o Paulo Top Goalscorer": [2180540], "Brighton and Hove Albion": [2184038], "British Virgin Islands": [2158374], "Brown 1": [2112389], "Brown 2": [2112418], "Brunei Darussalam": [2153215], "Bulgaria": [2153244], "Burkina Faso": [2153295], "Burkino Faso": [2153273], "Burundi": [2153317], "C.D. Alav\xE9s": [2181723, 5824220], "C.D. Aurrer\xE1 Vitoria": [2186517], "C.D. Badajoz": [2188021, 2190343, 5824396], "C.D. Badajoz B": [2188050, 2190370], "C.D. Castell\xF3n": [2190289], "C.D. Castell\xF3n B": [2190316], "C.D. Hernani": [2186742], "C.D. Legan\xE9s": [2188079, 5824468], "C.D. Legan\xE9s B": [2188108], "C.D. Logro\xF1\xE9s": [2182274, 2190397], "C.D. Logro\xF1\xE9s B": [2182303, 2190424], "C.D. Ourense": [2190451], "C.D. Ourense B": [2190478], "C.D. Tenerife": [2188137, 5824340], "C.D. Tenerife B": [2188166], "CONCACAF Champions Cup": [2162589], "CONCACAF Cup Winners Cup": [2162618], "CONCACAF Merconorte Cup": [2161202], "Cambodia": [2155210], "Cameroon": [2153375], "Canada": [2153404], "Cape Verde Islands": [2153433], "Cardiff City": [2189009], "Cayman Islands": [2153462], "Central African Republic": [2153491], "Central C\xF3rdoba de Rosario": [2183217], "Cerro Porte\xF1o": [2184607], "Chacarita Juniors": [2183246], "Chad": [2153520], "Chelsea": [2183922], "Chicago Fire": [2187563], "Chile": [2153549], "China": [947552, 2153578, 2234426], "China PR": [2153600], "Chinese Taipei": [2157525], "Cipolletti de R\xEDo Negro": [2182941], "Club Atl\xE9tico Osasuna": [2182390, 5824300], "Club Atl\xE9tico Osasuna B": [2182419], "Club Atl\xE9tico Pe\xF1arol": [2184695], "Club Cerro Porte\xF1o": [2184629], "Club Deportivo Universidad Cat\xF3lica": [2184497], "Club Nacional de F\xFAtbol": [2184519], "Club Olimpia": [2184585], "Club Social y Deportivo Colo Colo": [2184336], "Club de F\xFAtbol de la Universidad de Chile": [2184431], "Clube Atl\xE9tico Mineiro": [165601, 2187229], "Clube Atl\xE9tico Paranaense": [159954, 167980, 2187418], "Clube Sport Mar\xEDtimo": [2186343], "Clube Sport Mar\xEDtimo B": [2186372], "Clube de Regatas Flamengo": [2184651, 2187287], "Clube de Regatas Vasco da Gama": [2184307, 2187258], "Clube de Regatas do Flamengo": [159896, 167919, 2184673], "Colombia": [2153622], "Colorado Rapids": [2187934], "Columbus Crew": [2187905], "Col\xF3n de Santa F\xE9": [2181317], "Commonwealth of Soviet States": [2153346], "Cook Islands": [2153680], "Copa America": [2163548], "Coritiba Football Club": [166028, 2187098], "Corporaci\xF3n de F\xFAtbol de la Universidad de Chile": [2184409], "Costa Rica": [2153709], "Croatia": [947774, 2153738], "Croatian first division player of the year": [2176487], "Cruzeiro Esporte Clube": [2184125], "Crystal Palace": [2181607], "Cuba": [2153767], "Cultural Durango": [2186793], "Cultural Leonesa": [2190559], "Cultural Leonesa B": [2190586], "Cyprus": [2153796], "Czech Republic": [947996, 2153825], "Czechoslovakia": [2153854], "C\xF3rdoba C.F.": [2190505, 5824412], "C\xF3rdoba C.F. B": [2190532], "Dallas Burn": [2187876], "Danish Cup": [2162283], "Danish First Division": [2159376], "Danish First Division Player of the Year": [2169459], "Danish First Division Team of the Week": [2173720], "Danish First Division Young Player of the Year": [2169488], "Danish Kvalifikationsr\xE6kken": [2159434], "Danish Kvalifikationsr\xE6kken Player of the Year": [2169517], "Danish Kvalifikationsr\xE6kken Young Player of Year": [2169575], "Danish Player of the Year": [2169372], "Danish Premier Division": [2159347], "Danish Premier Division Player of the Year": [2169401], "Danish Premier Division Team of the Week": [2173691], "Danish Premier Division Young Player of the Year": [2169430], "Danish Second Division": [2159405], "Danish Second Division Player of the Year": [2169546], "Danish Second Division Team of the Week": [2173749], "Danish Second Division Young Player of Year": [2169604], "Defensa y Justicia": [2183362], "Defensores de Belgrano": [2183449], "Democratic Republic of Congo": [2156676], "Denmark": [948218, 2153883], "Deportivo Alav\xE9s B": [2188268], "Deportivo Espa\xF1ol": [2183594], "Deportivo Mor\xF3n": [2183478], "Deportivo de La Coru\xF1a": [2182158, 5824260], "Deportivo de La Coru\xF1a B": [2182187], "Djibouti": [2153912], "Dominica": [2153941], "Dominican Republic": [2153970], "Dong Cup": [2162305], "Douglas Haig": [2182999], "Dutch Amstel Cup": [2162414], "Dutch Cup": [2162436], "Dutch First Division": [2158875], "Dutch First Division Golden Boot": [2170242], "Dutch First Division Player of the Year": [2170184], "Dutch First Division Team of the Week": [2173517], "Dutch First Division Top Goalscorer": [2170213], "Dutch Goalkeeper of the Year": [2170039], "Dutch Johan Cruijff Schaal": [2163650], "Dutch Johan Cruyff Schaal": [2163628], "Dutch KPN Eredivisie": [2158809], "Dutch KPN-Telecompetition": [2158787], "Dutch Manager of the Year": [2171815], "Dutch Premier Division": [2158831], "Dutch Premier Division Golden Boot": [2170155], "Dutch Premier Division Player of the Year": [2170097], "Dutch Premier Division Team of the Week": [2173488], "Dutch Premier Division Top Goalscorer": [2170126], "Dutch Super Cup": [2163606], "Dutch Toto Division": [2158853], "Dutch Young Player of the Year": [2170068], "East Germany": [2153999], "Ecuador": [2154028], "Egypt": [2154057], "Eintracht Frankfurt": [2185913], "Eintracht Frankfurt (A)": [2185964], "Eintracht Frankfurt Amateure": [2185942], "El Porvenir": [2183623], "El Salvador": [2154115], "Elche C.F.": [2190613, 5824436], "Elche C.F. B": [2190640], "Elgoibar C.D.": [2186691], "England": [2154144], "English Autoglass Trophy": [2162908], "English Charity Shield": [2162879], "English Conference": [2161333], "English Conference Cup": [2161391], "English Conference Manager of the Month": [2172803], "English Conference Manager of the Year": [2172861], "English Conference Player of the Month": [2172890], "English Conference Team of the Week": [2172919], "English Conference Young Player of the Month": [2172948], "English FA Cup": [2162821], "English FA Trophy": [2161362], "English First Division": [2159492], "English First Division Manager of the Month": [2171592], "English First Division Manager of the Year": [2171563], "English First Division Player of the Month": [2168647], "English First Division Team of the Week": [2168879], "English First Division Young Player of the Month": [2168763], "English Footballer of the Year": [2172774], "English League Cup": [2162850], "English Players Conference Select": [2172832], "English Players First Division Select": [2168531], "English Players Player of the Year": [2168444], "English Players Premier Division Select": [2168502], "English Players Second Division Select": [2168560], "English Players Third Division Select": [2168589], "English Players Young Player of the Year": [2168473], "English Premier Division": [2159463], "English Premier Division Manager of the Month": [2171534], "English Premier Division Manager of the Year": [2171505], "English Premier Division Player of the Month": [2168618], "English Premier Division Team of the Week": [2168850], "English Premier Division Young Player of the Month": [2168734], "English Second Division": [2159521], "English Second Division Manager of the Month": [2171650], "English Second Division Manager of the Year": [2171621], "English Second Division Player of the Month": [2168676], "English Second Division Team of the Week": [2168908], "English Second Division Young Player of the Month": [2168792], "English Third Division": [2159550], "English Third Division Manager of the Month": [2171708], "English Third Division Manager of the Year": [2171679], "English Third Division Player of the Month": [2168705], "English Third Division Team of the Week": [2168937], "English Third Division Young Player of the Month": [2168821], "English Vans Trophy": [2162930], "Equatorial Guinea": [2154173], "Esporte Clube Juventude": [165235, 2187476], "Esporte Clube Vit\xF3ria": [165055, 2187345], "Estonia": [2154202, 2244339], "Estudiantes de Buenos Aires": [2183507], "Estudiantes de La Plata": [2181404], "Ethiopia": [2154231], "Europe": [2113326, 2114251], "European Champions Cup": [2162058], "European Championship Qualifying": [2163257], "European Cup Winners Cup": [2162080], "European Defender of the Year": [2174723], "European Football Championship": [2163519], "European Footballer of the Year": [2168357], "European Goalkeeper of the Year": [2174694], "European Midfielder of the Year": [2174752], "European Striker of the Year": [2174781], "European Super Cup": [2162138], "Everton": [2183864], "Extremadura C.F.": [2188297, 5824444], "Extremadura C.F. B": [2188326], "F.C. Barcelona": [2181868, 5824236], "F.C. Barcelona B": [2181897], "FC Bayern M\xFCnchen": [2185033], "FC Bayern M\xFCnchen Amateure": [2185175], "FC Energie Cottbus": [2189451], "FC Energie Cottbus Amateure": [2189478], "FC Energie Cottbus II": [2189500], "FC Hansa Rostock": [2185986], "FC Hansa Rostock (A)": [2186037], "FC Hansa Rostock Amateure": [2186015], "FC Metz": [2184096], "FC Schalke 04": [2186059], "FC Schalke 04 (A)": [2186110], "FC Schalke 04 Amateure": [2186088], "FC St. Pauli": [2185197], "FC St. Pauli (A)": [2185248], "FC St. Pauli Amateure": [2185226], "FIFA Club World Championship": [2163730], "FIFA World Cup": [2163446], "FIFA World Player of the Year": [2168295], "FYR of Macedonia": [2154376], "Faroe Islands": [2154260], "Fenerbah\xE7e": [2188907], "Fenerbah\xE7e SK": [2188929], "Ferro Carril Oeste": [2181375], "Fiji": [2154289], "Finland": [948440, 2154318], "Finnish Cup": [2164080], "Finnish First Division": [2164225], "Finnish First Division North": [2164138], "Finnish First Division South": [2164167], "Finnish First Division Team of the Week": [2175762], "Finnish First Division Team of the Year": [2175733], "Finnish First Division Top Goalscorer": [2175704], "Finnish Goalkeeper of the Year": [2175530], "Finnish Lower Division": [2164196], "Finnish Manager of the Year": [2175559], "Finnish Player of the Year": [2175472], "Finnish Premier Division": [2164109], "Finnish Premier Division Player of the Month": [2175617], "Finnish Premier Division Team of the Week": [2175675], "Finnish Premier Division Team of the Year": [2175646], "Finnish Premier Division Top Goalscorer": [2175588], "Finnish Second Division East": [2164341], "Finnish Second Division North": [2164254], "Finnish Second Division South": [2164312], "Finnish Second Division West": [2164283], "Finnish Young Player of the Year": [2175501], "Football Tournament of the Asian Games": [2163315], "Football Tournament of the Olympic Games": [2163475], "Fortuna D\xFCsseldorf": [2190829], "Fortuna D\xFCsseldorf ii": [2190856], "France": [948662, 2154347], "French CFA": [2159666], "French CFA - A": [2159688], "French Champions Trophy": [2161420], "French Cup": [2162327], "French First Division": [2159579], "French First Division Goalkeeper of the Year": [2169836], "French First Division Player of the Year": [2169807], "French First Division Team of the Week": [2173604], "French First Team of the Week": [2173633], "French Foreign Player of the Year": [2169662], "French League Cup": [2162356], "French Lower Division": [2158551], "French Manager of the Year": [2171737], "French Most Popular Player of the Year": [2169720], "French Most Unpopular Player of the Year": [2169749], "French National": [2159637], "French Player of the Year": [2169633], "French Players First Division Player of the Year": [2169778], "French Players Second Division Player of the Year": [2169865], "French Second Division": [2159608], "French Second Division Goalkeeper of the Year": [2169923], "French Second Division Player of the Year": [2169894], "French Second Division Team of the Week": [2173662], "French Under-23 Player of the Year": [2169691], "Friendly": [2160889, 3435774, 3479505, 3608713, 3653768, 3654911, 3663764, 3664961, 3665318, 3666205, 3672904, 3906843, 3907583, 3908494, 3909405, 3910317, 3911237, 3912148, 3913051, 3913791, 3914729, 4172218], "Futebol Clube do Porto": [2186401], "Futebol Clube do Porto B": [2186430], "Gabon": [2154405], "Galatasaray": [2188819], "Galatasaray SK": [2188841], "General Paz Juniors de C\xF3rdoba": [2188951], "Georgia": [2154463], "German Cup": [2162385], "German Defender of the Year": [2172658], "German First Division": [2158584], "German First Division Manager of the Year": [2171763], "German First Division Player of the Month": [2169981], "German First Division Team of the Week": [2173546], "German First Division Top Goalscorer": [2172745], "German Goalkeeper of the Year": [2172600], "German League Cup": [2161275], "German Midfielder of the Year": [2172687], "German Player of the Year": [2169952], "German Regional": [2158758], "German Regional Division East": [2158671], "German Regional Division North": [2158700], "German Regional Division South": [2158729], "German Regional Division West/Southwest": [2158642], "German Second Division": [2158613], "German Second Division Manager of the Year": [2171789], "German Second Division Player of the Month": [2170010], "German Second Division Team of the Week": [2173575], "German Second Division Top Goalscorer": [2173968], "German Striker of the Year": [2172716], "German Sweeper of the Year": [2172629], "Germany": [948884, 2154492], "Gernika Club": [2186633], "Ghana": [2154521], "Gimnasia y Esgrima de Concepci\xF3n del Uruguay": [2183028], "Gimnasia y Esgrima de Jujuy": [2181433], "Gimnasia y Esgrima de La Plata": [2181143], "Gimnasia y Tiro de Salta": [2182709], "Glasgow Celtic": [2181636], "Glasgow Rangers": [2181665], "Gold": [2112473], "Greece": [949106, 2154550], "Greek National A Division": [2165074], "Greek National B Division": [2165118], "Green 1": [2111983], "Green 2": [2112012], "Green 3": [2112041], "Green 4": [2112070], "Gremio Foot Ball Porto Alegre": [2184241], "Grenada": [2154579], "Grey 1": [2111664], "Grey 2": [2111693], "Grey 3": [2111722], "Gr\xEAmio Foot Ball Porto-Alegrense": [2184263], "Gr\xEAmio Foot-Ball Porto-Alegrense": [159838, 167858, 2184285], "Guarani Futebol Clube": [2187505], "Guatemala": [2154608], "Guinea": [2154637, 2231244], "Guinea-Bissau": [2154666], "Guyana": [2154695], "Haiti": [2154724], "Hamburger SV": [2185270], "Hamburger SV (A)": [2185321], "Hamburger SV Amateure": [2185299], "Hannover 96": [2189576], "Hannover 96 Amateure": [2189603], "Hernani C.D.": [2186720], "Hertha BSC (A)": [2185394], "Hertha BSC Amateure": [2185372], "Hertha BSC Berlin": [2185343], "Holland": [949328, 949550, 2154753], "Honduras": [2154782], "Hong Kong": [2154811], "Hungary": [2154840], "Hurac\xE1n": [2181491], "Hurac\xE1n de Corrientes": [2182883], "Hurac\xE1n de Tres Arroyos": [2183420], "Iceland": [2154869], "Independiente": [2180911], "Independiente Rivadavia de Mendoza": [2180940], "India": [2154898, 2234598], "Indonesia": [2154927, 2234684], "Instituto de C\xF3rdoba": [2182651], "Inter-toto Cup": [2162167], "Intercontinental Cup": [2161992], "Iran": [2154956], "Iraq": [2154985], "Irish Connacht Senior League": [2164776], "Irish First Division": [2164399], "Irish First Division Manager of the Month": [2176168], "Irish First Division Manager of the Year": [2176139], "Irish First Division Player Of The Year": [2175994], "Irish First Division Team Of The Week": [2175965], "Irish First Division Team Of The Year": [2176052], "Irish First Division Young Player Of The Year": [2176023], "Irish Group A": [2164428], "Irish Group B": [2164457], "Irish Group C": [2164486], "Irish Group D": [2164515], "Irish Group E": [2164544], "Irish League Cup": [2164689], "Irish Leinster Senior Cup": [2168138], "Irish Leinster Senior League": [2164863], "Irish Leinster Senior League Premier": [2164885], "Irish Munster Senior Cup": [2168111], "Irish Munster Senior League": [2164834], "Irish Personality of the Year": [2177796], "Irish Player Of The Year": [2175791], "Irish Premier Division": [2164370], "Irish Premier Division Manager of the Month": [2176110], "Irish Premier Division Manager of the Year": [2176081], "Irish Premier Division Player Of The Year": [2175878], "Irish Premier Division Team Of The Week": [2175849], "Irish Premier Division Team Of The Year": [2175936], "Irish Premier Division Young Player Of The Year": [2175907], "Irish Senior Challenge Cup": [2164718], "Irish Super Cup": [2164747], "Irish Ulster Senior League": [2164805], "Irish Young Player Of The Year": [2175820], "Israel": [2155014], "Italian Cup": [2162458], "Italian Serie A": [2158897], "Italian Serie A Defender of the Year": [2170387], "Italian Serie A Foreign Player of the Year": [2170358], "Italian Serie A Goalkeeper of the Year": [2170416], "Italian Serie A Italian Player of the Year": [2170329], "Italian Serie A Manager of the Year": [2171841], "Italian Serie A Player of the Year": [2170300], "Italian Serie A Team of the Week": [2173372], "Italian Serie A Team of the Year": [2174909], "Italian Serie A Top Goalscorer": [2175103], "Italian Serie A Young Player of the Year": [2170271], "Italian Serie B": [2158926], "Italian Serie B Manager of the Year": [2171889], "Italian Serie B Player of the Year": [2170445], "Italian Serie B Team of the Week": [2173401], "Italian Serie B Team of the Year": [2174938], "Italian Serie B Top Goalscorer": [2175129], "Italian Serie C Cup": [2162502], "Italian Serie C1/A": [2158955], "Italian Serie C1/A Manager of the Year": [2171918], "Italian Serie C1/A Player of the Year": [2170474], "Italian Serie C1/A Team of the Week": [2173430], "Italian Serie C1/A Team of the Year": [2174967], "Italian Serie C1/A Top Goalscorer": [2175153], "Italian Serie C1/B": [2158984], "Italian Serie C1/B Manager of the Year": [2171947], "Italian Serie C1/B Player of the Year": [2170503], "Italian Serie C1/B Team of the Week": [2173459], "Italian Serie C1/B Team of the Year": [2174996], "Italian Serie C1/B Top Goalscorer": [2175182], "Italian Serie C2/A": [2159013], "Italian Serie C2/A Manager of the Year": [2174142], "Italian Serie C2/A Player of the Year": [2174171], "Italian Serie C2/A Team of the Week": [2174200], "Italian Serie C2/A Team of the Year": [2175025], "Italian Serie C2/A Top Goalscorer": [2175211], "Italian Serie C2/B": [2159042], "Italian Serie C2/B Manager of the Year": [2174229], "Italian Serie C2/B Player of the Year": [2174258], "Italian Serie C2/B Team of the Week": [2174389], "Italian Serie C2/B Team of the Year": [2175051], "Italian Serie C2/B Top Goalscorer": [2175240], "Italian Serie C2/C": [2159071], "Italian Serie C2/C Manager of the Year": [2174418], "Italian Serie C2/C Player of the Year": [2174447], "Italian Serie C2/C Team of the Week": [2174476], "Italian Serie C2/C Team of the Year": [2175077], "Italian Serie C2/C Top Goalscorer": [2175269], "Italian Serie D": [2159100], "Italian Super Cup": [2162531], "Italian T.I.M. Cup": [2162480], "Italy": [949772, 2155043], "Ivory Coast": [2155072], "J Cup": [2160867], "Jamaica": [2155101], "Japan": [949994, 2155130, 2259721], "Japanese  Cup": [2160845], "Japanese Administrative Division": [2161057], "Japanese Cup": [2160823], "Japanese Emperor's Cup": [2160757], "Japanese Football League": [2160984], "Japanese J-League 1": [2160713], "Japanese J-League 1 Team of the Week": [2173153], "Japanese J-League 1 Team of the Year": [2172498], "Japanese J-League 2": [2163039], "Japanese J-League 2 Team of the Week": [2173197], "Japanese J-League 2 Team of the Year": [2174287], "Japanese League 1": [2160735], "Japanese League 1 Team of the Week": [2173175], "Japanese League 1 Team of the Year": [2172520], "Japanese League 2": [2163061], "Japanese League 2 Team of the Week": [2173219], "Japanese League 2 Team of the Year": [2174309], "Japanese Manager of the Year": [2172469], "Japanese Non-League": [2161006], "Japanese Player of the Year": [2172382], "Japanese Rising Sun Cup": [2160779], "Japanese Super Cup": [2160940], "Japanese Top Goalscorer": [2172411], "Japanese University League": [2161028], "Japanese Winners Cup": [2160962], "Japanese Xerox Super Cup": [2160918], "Japanese Yamazaki Nabisco Cup": [2160801], "Japanese Young Player of the Year": [2172440], "Jordan": [2155159], "Juventud Antoniana de Salta": [2183057], "Kampuchea": [2155188], "Kansas City Wizards": [2187847], "Karlsruher SC": [2185416], "Karlsruher SC (A)": [2185467], "Karlsruher SC Amateure": [2185445], "Karlsruher SC II": [2185489], "Kazakhstan": [2155232], "Kenya": [2155261], "Korean FA Cup": [2168246], "Korean League": [2035549, 2168219], "Korean League Cup": [2168192], "Korean Super Cup": [2168165], "Kuwait": [2155290], "Kyrgyzstan": [2155319], "Lan\xFAs": [2181085], "Laos": [2155348], "Latvia": [2155377], "Lebanon": [2155406], "Lesotho": [2155435, 2231472, 2231487], "Levante U.D.": [2190667, 5824476], "Levante U.D. B": [2190694], "Liberia": [2155464], "Libya": [2155493], "Liechtenstein": [2155522], "Lithuania": [2155551], "Liverpool": [2183824], "Los Andes": [2183159], "Los Angeles Galaxy": [2187818], "Luxembourg": [2155580], "MLS All Stars East": [2180791], "MLS All Stars West": [2180824], "MLS All-Pro Team": [2171157], "MLS Defender of the Year": [2171070], "MLS Goalkeeper of the Year": [2171041], "MLS Manager of the Year": [2172266], "MLS Player of the Month": [2171186], "MLS Rookie of the Year": [2171099], "MLS Scoring Champion": [2171128], "MSV Duisburg": [2189522], "MSV Duisburg Amateure": [2189549], "Macau": [2155609], "Madagascar": [2155638], "Malawi": [2155667], "Malaysia": [2155696], "Maldives": [2155725], "Mali": [2155754], "Malta": [2155783], "Manchester United": [2183798], "Mauritania": [2155812], "Mauritius": [2155841], "Merconorte Cup": [2161224], "Merthyr Tydfil": [2189038], "Mexico": [950456, 2155870], "Miami Fusion FC": [2187592], "Middlesbrough": [2183681], "Moldova": [2155899], "Montserrat": [2158482], "Morocco": [2155928], "Mozambique": [2155957], "Myanmar": [2155983], "Myanmar (Burma)": [2156001], "M\xE1laga C.F.": [2181984, 5824284], "M\xE1laga C.F. B": [2182013], "NY-NJ Metrostars": [2187774], "NY/NJ Metrostars": [2187752], "NYNJ Metrostars": [2187796], "Nacional Montevideo": [2184541], "Namibia": [2156045, 2232362], "Nepal": [2156109], "Netherlands Antilles": [2156136], "New Caledonia": [2158347], "New England Revolution": [2187723], "New Zealand": [2156163], "Newcastle": [2183728], "Newcastle United": [2183710], "Newell's Old Boys": [2181259], "Nicaragua": [2156190], "Niger": [2156217], "Nigeria": [2156244], "North America": [2113352, 2114277, 2192696], "North Korea": [2156271], "Northern Ireland": [950678, 2156019], "Norway": [950900, 951122, 2156298], "Norwegian Attacker of the Year": [2170648], "Norwegian Cup": [2162647], "Norwegian Defender of the Year": [2170590], "Norwegian First Division": [2161594], "Norwegian First Division Manager of the Month": [2175356], "Norwegian First Division Player of the Month": [2175385], "Norwegian First Division Team of the Week": [2170706], "Norwegian Goalkeeper of the Year": [2170561], "Norwegian Midfielder of the Year": [2170619], "Norwegian Player of the Year": [2170532], "Norwegian Premier Division": [2161565], "Norwegian Premier Division Manager of the Month": [2175298], "Norwegian Premier Division Player of the Month": [2175327], "Norwegian Premier Division Team of the Week": [2170677], "Norwegian Second Division Group 1": [2161623], "Norwegian Second Division Group 2": [2161652], "Norwegian Second Division Group 3": [2161681], "Norwegian Second Division Group 4": [2161710], "Norwegian Second Division Group 5": [2161739], "Norwegian Second Division Group 6": [2161768], "Norwegian Second Division Group 7": [2161797], "Norwegian Second Division Group 8": [2161826], "Norwegian Third Division": [2162676], "Nueva Chicago": [2183333], "Oceania": [2113378, 2114303, 2192761], "Oceania Champions Cup": [2163913], "Oceania Club Championship": [2163891], "Olimpia": [2184563], "Olimpo de Bah\xEDa Blanca": [2182854], "Olympic Games": [2163497], "Oman": [2156325], "Orange 1": [2111867], "Orange 2": [2111896], "Pakistan": [2156352, 2267924], "Palestine": [2156379], "Panama": [2156406], "Papua New Guinea": [2156433], "Paraguay": [2156460], "Paran\xE1 Clube": [165845, 2187534], "Pays Basque": [2156487], "Penarol": [2184717], "Peru": [2156514], "Pink": [2112447], "Platense": [2181346], "Poland": [951344, 2156568], "Polish FA Cup": [2164994], "Polish First Division": [2164907], "Polish League Cup": [2164965], "Polish Lower Division": [2165023], "Polish Second Division": [2164936], "Portugal": [951566, 2156595], "Portuguese Cup": [2162705], "Portuguese Premier Division": [2160073], "Portuguese Premier Division Most Man of the Match": [2170735], "Portuguese Premier Division Player of the Year": [2173836], "Portuguese Premier Division Team of the Week": [2173065], "Portuguese Premier Division Team of the Year": [2172977], "Portuguese Premier Division Top Goalscorer": [2170779], "Portuguese Premier League": [2160095], "Portuguese Premier League Manager of the Year": [2175414], "Portuguese Premier League Most Man of the Match": [2170757], "Portuguese Premier League Player of the Year": [2173858], "Portuguese Premier League Team of the Week": [2173087], "Portuguese Premier League Team of the Year": [2172999], "Portuguese Premier League Top Goalscorer": [2170801], "Portuguese Second Division": [2160117], "Portuguese Second Division B": [2163759], "Portuguese Second Division B Central": [2160190], "Portuguese Second Division B North": [2160161, 2163781], "Portuguese Second Division B South": [2160219], "Portuguese Second Division Most Man of the Match": [2173880], "Portuguese Second Division Player of the Year": [2170823], "Portuguese Second Division Team of the Week": [2173109], "Portuguese Second Division Team of the Year": [2173021], "Portuguese Second Division Top Goalscorer": [2173924], "Portuguese Second League": [2160139], "Portuguese Second League Manager of the Year": [2175443], "Portuguese Second League Most Man of the Match": [2173902], "Portuguese Second League Player of the Year": [2170845], "Portuguese Second League Team of the Week": [2173131], "Portuguese Second League Team of the Year": [2173043], "Portuguese Second League Top Goalscorer": [2173946], "Portuguese Super Cup": [2161507], "Portuguese Third Division": [2160248], "Puerto Rico": [2156622], "Purple 1": [2112273], "Purple 2": [2112302], "Purple 3": [2112331], "Purple 4": [2112360], "Qatar": [2156649], "Quilmes": [2183188], "R.C.D. Espanyol": [2182216, 5824268], "R.C.D. Espanyol B": [2182245], "R.C.D. Mallorca": [2182332, 5824292], "R.C.D. Mallorca B": [2182361], "RW Oberhausen Amateure": [2189870], "Racing Club": [2181288], "Racing Club de Santander": [2188355, 5824516], "Racing Club de Santander B": [2188384], "Racing de C\xF3rdoba": [2180969], "Rayo Vallecano de Madrid": [2188413, 5824308], "Rayo Vallecano de Madrid B": [2188442], "Real Betis Balompi\xE9": [2182042, 5824244], "Real Betis Balompi\xE9 B": [2182071], "Real Club Celta de Vigo": [2182100, 5824252], "Real Club Celta de Vigo B": [2182129], "Real Madrid C.F.": [2182506, 5824316], "Real Madrid C.F. B": [2182535], "Real Murcia C.F.": [2188471, 5824484], "Real Murcia C.F. B": [2188500], "Real Oviedo C.F.": [2182448, 5824508], "Real Oviedo C.F. B": [2182477], "Real Sociedad C.F.": [2181752, 5824324], "Real Sociedad C.F. B": [2182622], "Real Sporting de Gij\xF3n": [2188529, 5824540], "Real Sporting de Gij\xF3n B": [2188558], "Real Uni\xF3n de Ir\xFAn": [2190721], "Real Uni\xF3n de Ir\xFAn B": [2190748], "Real Valladolid": [2181926, 5824356], "Real Valladolid B": [2181955], "Real Zaragoza": [2188587, 5824372], "Real Zaragoza B": [2188616], "Recreativo de Huelva": [2190775, 5824524], "Recreativo de Huelva B": [2190802], "Red 1": [2111751], "Red 2": [2111780], "Red 3": [2111809], "Republic Of Ireland": [2154086], "Reserve": [1235108, 2161144, 3435845, 3479576, 3653835, 3654978, 3663831, 3665028, 3665385, 3666272, 3672971, 4292274], "River Plate": [2180853], "Romania": [2156703], "Rosario Central": [2181230], "Rot-Weiss Oberhausen": [2189826], "Rot-Wei\xDF Oberhausen": [2189848], "Russia": [952010, 952232, 2156730], "Rwanda": [2156757], "S.D. Amorebieta": [2186822], "S.D. Beasa\xEDn": [2186575], "S.D. Compostela": [2188645], "S.D. Compostela B": [2188674], "S.D. Lemona": [2186662], "S.D. \xC9ibar": [2186459, 5824420], "S.D. \xC9ibar B": [2186938], "SC Freiburg": [2189897], "SC Freiburg Amateure": [2189924], "SG Wattenscheid 09": [2186132], "SG Wattenscheid 09 (A)": [2186183], "SG Wattenscheid 09 Amateure": [2186161], "SG Wattenscheid 09 II": [2186205], "SSV Ulm 1846": [2190022], "SSV Ulm 1846 Amateure": [2190049], "SSV Ulm 1846 II": [2190071], "SV Werder Bremen": [2185511], "SV Werder Bremen (A)": [2185562], "SV Werder Bremen Amateure": [2185540], "Saint Lucia": [2157260], "Samoa": [2158163], "San Jose Clash": [2187701], "San Jose Earthquakes": [2187679], "San Lorenzo de Almagro": [2181172], "San Marino": [2156784, 2459813, 2460247, 2460543, 2460723, 2461172, 2461463, 2461875, 2462166, 2462578, 2462943, 2463281, 2463646, 2463984, 2464164, 2464576, 2464719, 2465242, 2465464, 2465903, 2466199, 2466389, 2466828, 2467129, 2467531, 2467832, 2468234, 2468609, 2468937, 2469312, 2469640, 2469830, 2470232, 2470385, 2470898], "San Mart\xEDn de Mendoza": [2182970], "San Mart\xEDn de San Juan": [2182680], "San Mart\xEDn de Tucum\xE1n": [2182767], "San Miguel": [2183304], "San Pedro U.D.": [2186989], "Santos Futebol Clube": [167004, 2187127], "Santurtzi C.D.": [2187011], "Sao Tome & Principe": [2156811], "Saudi Arabia": [2156855], "Scotland": [952454, 2156882], "Scottish Cup": [2162952], "Scottish First Division": [2159739], "Scottish First Division Manager of the Month": [2172063], "Scottish First Division Manager of the Year": [2172034], "Scottish First Division Player of the Month": [2169053], "Scottish First Division Team of the Week": [2169169], "Scottish First Division Team of the Year": [2171244], "Scottish First Division Young Player of Month": [2171389], "Scottish League Challenge Cup": [2163672], "Scottish League Cup": [2162981], "Scottish Player of the Year": [2168966], "Scottish Premier Division": [2159710], "Scottish Premier Division Manager of the Month": [2172005], "Scottish Premier Division Manager of the Year": [2171976], "Scottish Premier Division Player of the Month": [2169024], "Scottish Premier Division Team of the Week": [2169140], "Scottish Premier Division Team of the Year": [2171215], "Scottish Premier Division Young Player of Month": [2171360], "Scottish Second Division": [2159768], "Scottish Second Division Manager of the Month": [2172121], "Scottish Second Division Manager of the Year": [2172092], "Scottish Second Division Player of the Month": [2169082], "Scottish Second Division Team of the Week": [2169198], "Scottish Second Division Team of the Year": [2171273], "Scottish Second Division Young Player of Month": [2171418], "Scottish Third Division": [2159797], "Scottish Third Division Manager of the Month": [2172179], "Scottish Third Division Manager of the Year": [2172150], "Scottish Third Division Player of the Month": [2169111], "Scottish Third Division Team of the Week": [2169227], "Scottish Third Division Team of the Year": [2171302], "Scottish Third Division Young Player of Month": [2171447], "Scottish Top Goalscorer": [2171331], "Scottish Young Player of the Year": [2168995], "Senegal": [2156909], "Sestao River Club": [2187040], "Sevilla C.F.": [2182564, 5824332], "Sevilla C.F. B": [2182593], "Seychelles": [2156936], "Sierra Leone": [2156963], "Singapore": [2156990], "Slovakia": [2157017], "Slovenia": [2157044], "Sociedade Esportiva Palmeiras": [166882, 2184183], "Solomon Islands": [2157071], "Somalia": [2157098], "South Africa": [952898, 2157125], "South America": [2113404, 2114329, 2192891], "South American CONMEBOL Cup": [2160509], "South American Copa Libertadores": [2160451], "South American Copa Mercosur": [2161304], "South American Footballer of the Year": [2168386], "South American Recopa": [2160538], "South American Super Cup": [2160480], "South Korea": [950216, 952676, 2157152], "South Korean Best 11 Of The Year": [2180567], "South Korean Goalkeeper Of The Month": [2180594], "South Korean Manager Of The Year": [2180621], "South Korean Most Assisted Player Of The Year": [2180648], "South Korean Player Of The Month": [2180675], "South Korean Player Of The Year": [2180702], "South Korean Top Goal Scorer Of The Year": [2180729], "South Korean Young Player Of The Year": [2180756], "Southampton": [2184009], "Soviet Union": [2157844], "SpVgg Unterhaching": [2190093], "SpVgg Unterhaching Amateure": [2190120], "SpVgg Unterhaching II": [2190142], "Spain": [953120, 953342, 2157179], "Spanish Cup": [2162734], "Spanish First Division": [2160277], "Spanish First Division Goalkeeper of the Year": [2170867], "Spanish First Division Team of the Week": [2173314], "Spanish First Division Top Goalscorer": [2170925], "Spanish Lower Division": [2161478], "Spanish Manager of the Year": [2172208], "Spanish Player of the Year": [2170896], "Spanish Second Division": [2160306], "Spanish Second Division B": [2163701], "Spanish Second Division B1": [2160335], "Spanish Second Division B2": [2160364], "Spanish Second Division B3": [2160393], "Spanish Second Division B4": [2160422], "Spanish Second Division Goalkeeper of the Year": [2174331], "Spanish Second Division Team of the Week": [2173343], "Spanish Second Division Top Goalscorer": [2174360], "Spanish Super Cup": [2162763], "Sport Club Corinthians Paulista": [160012, 168041, 2184212], "Sport Club Internacional": [165174, 2187316], "Sport Club do Recife": [167065, 2187156], "Sport Lisboa e Benfica": [2186227], "Sport Lisboa e Benfica B": [2186256], "Sporting Clube De Portugal": [2189096], "Sporting Clube De Portugal B": [2189125], "Sporting Clube de Braga": [2186285], "Sporting Clube de Braga B": [2186314], "Sri Lanka": [2157206], "St Kitts & Nevis": [2157233], "St Vincent & The Grenadines": [2157287], "Sudan": [2157314], "Sunderland": [2183746], "Surinam": [2157341], "Swansea City": [2188980], "Swaziland": [2157368], "Sweden": [953564, 953786, 2157395], "Swedish Cup": [2162792], "Swedish Defender of the Year": [2174026], "Swedish Fans Player of the Year": [2171012], "Swedish First Division": [2159855], "Swedish First Division North": [2159877], "Swedish First Division North Team of the Week": [2173292], "Swedish First Division Team of the Week": [2173270], "Swedish Forward of the Year": [2174055], "Swedish Goalkeeper of the Year": [2173997], "Swedish Lower Division": [2161449], "Swedish Manager of the Year": [2172237], "Swedish Midfielder of the Year": [2174113], "Swedish Player of the Year": [2170954], "Swedish Premier Division": [2159826], "Swedish Premier Division Team of the Week": [2173241], "Swedish Premier Division Top Goalscorer": [2170983], "Swedish Rookie of the Year": [2174084], "Swedish Second Division": [2163847], "Swedish Second Division East Gotaland": [2159986], "Swedish Second Division East Svealand": [2159957], "Swedish Second Division North": [2159928, 2163869], "Swedish Second Division South Gotaland": [2159899], "Swedish Second Division West Gotaland": [2160044], "Swedish Second Division West Svealand": [2160015], "Switzerland": [954008, 2157422], "Syria": [2157449], "S\xE3o Paulo Futebol Clube": [167187, 2184154], "S\xE3o Tom\xE9 & Principe": [2156833], "TSV 1860 M\xFCnchen": [2185606], "TSV 1860 M\xFCnchen Amateure": [2185650], "TSV M\xFCnchen 1860": [2185584], "TSV M\xFCnchen 1860 Amateure": [2185628], "Tahiti": [2157476], "Taiwan": [2157503, 2268044], "Tajikistan": [2157547], "Talleres de C\xF3rdoba": [2181520], "Tampa Bay Mutiny": [2187650], "Tanzania": [2157574], "Temperley": [2181056], "Tennis Borussia (A)": [2185723], "Tennis Borussia Amateure": [2185701], "Tennis Borussia Berlin": [2185672], "Tennis Borussia Berlin II": [2185745], "Thailand": [2157601], "The Bahamas": [2152823], "The Congo": [2153651], "The Gambia": [2154434], "The Philippines": [2156541], "Tigre": [2183652], "Timor": [2157628], "Togo": [2157655], "Tolosa C.F.": [2187069], "Tonga": [2157682], "Tottenham Hotspur": [2183893], "Trinidad & Tobago": [2157709], "Tunisia": [2157736], "Turkey": [954230, 2157763], "Turkmenistan": [2157790], "Turks and Caicos Islands": [2158401], "U.D. Las Palmas": [2188703, 5824276], "U.D. Las Palmas B": [2188732], "U.D. Salamanca": [2188761, 5824532], "U.D. Salamanca B": [2188790], "U.D. San Pedro": [2186967], "UEFA Champions League": [2162036], "UEFA Cup": [2162109], "UEFA European Champions League": [2162014], "US Open Cup": [2162560], "US Virgin Islands": [2158428], "Uganda": [2157871], "Ukraine": [2157898], "Under 21 International": [2163417], "United Arab Emirates": [2157817], "United States": [2157952, 4080499], "Univ. de Chile": [2184387], "Univ.Catolica": [2184453], "Univ.de Chile": [2184365], "Universidad Catolica": [2184475], "Uni\xF3n de Santa F\xE9": [2181462], "Uruguay": [2157925], "Uzbekistan": [2157979], "Valencia C.F.": [2183951, 5824348], "Valencia C.F. B": [2183980], "Vanuatu": [2158006], "Venezuela": [2158033], "VfB Leipzig": [2190164], "VfB Leipzig Amateure": [2190191], "VfB Leipzig II": [2190213], "VfB Stuttgart": [2185767], "VfB Stuttgart (A)": [2185818], "VfB Stuttgart Amateure": [2185796], "VfL Bochum": [2185840], "VfL Bochum (A)": [2185891], "VfL Bochum Amateure": [2185869], "VfL Wolfsburg": [2190235], "VfL Wolfsburg Amateure": [2190262], "Vietnam": [2158060], "Villa Mitre de Bah\xEDa Blanca": [2180998], "V\xE9lez Sarsfield": [2180882], "Wales": [954674, 2158114], "Washington DC United": [2187621], "West Germany": [2158087], "Western Samoa": [2158141], "White": [2111635], "World Club Cup": [2161970], "World Cup African Qualifying Section": [2163199], "World Cup Asian Qualifying Section": [2163141], "World Cup CONCACAF Qualifying Section": [2163112], "World Cup Dream Team": [2172571], "World Cup European Qualifying Section": [2163228], "World Cup Golden Boot": [2172542], "World Cup Oceania Qualifying Section": [2163083], "World Cup South American Qualifying Section": [2163170], "World Footballer of the Year": [2168328], "Wrexham": [2189067], "Yellow 1": [2111925], "Yellow 2": [2111954], "Yemen": [2158185], "Yugoslavia": [954896, 2158212], "Zaire": [2158239], "Zalla U.C.": [2186764], "Zambia": [2158266], "Zimbabwe": [2158293], "australian goalkeeper of the year": [2176997], "australian manager of the month": [2176777], "australian manager of the year": [2177085], "australian national soccer league": [2165445], "australian nsl goalkeeper of the year": [2177019], "australian nsl leading goalscorer": [2177063], "australian nsl manager of the month": [2176799], "australian nsl manager of the year": [2177107], "australian nsl player of the month": [2176843], "australian nsl player of the year": [2176931], "australian nsl team of the week": [2176748], "australian nsl u21 player of the year": [2176953], "australian nsl young player of the month": [2176865], "australian nsl young player of the year": [2176975], "australian player of the month": [2176821], "australian player of the year": [2176909], "australian top goalscorer": [2177041], "australian young player of the month": [2176887], "belgian second division revelation of the year": [2178260], "confederations cup": [2167166], "croatian a1 division": [2165220], "croatian a2/a division": [2165547], "croatian a2/b division": [2165613], "croatian cup": [2165416], "croatian first division": [2165198], "croatian first division team of the week": [2176516], "croatian first division top goalscorer": [2176545], "croatian second division": [2165242], "croatian second division a": [2165525], "croatian second division a player of the year": [2176574], "croatian second division a team of the week": [2176603], "croatian second division a top goalscorer": [2176632], "croatian second division b": [2165591], "croatian second division b player of the year": [2176661], "croatian second division b team of the week": [2176690], "croatian second division b top goalscorer": [2176719], "croatian second division north": [2165503], "croatian second division south": [2165569], "croatian super cup": [2166923], "croatian third division central": [2165271], "croatian third division east": [2165358], "croatian third division north": [2165300], "croatian third division south": [2165329], "croatian third division west": [2165387], "finnish first division manager of the month": [2178779], "finnish first division player of the month": [2178724], "finnish premier division manager of the month": [2178753], "french first division team of the year": [2178463], "french national goalkeeper of the year": [2178550], "french national player of the year": [2178521], "french national team of the week": [2178579], "french national team of the year": [2178608], "french players national player of the year": [2178666], "french second division team of the year": [2178492], "fsv mainz 05": [2190937], "fsv mainz 05 ii": [2190964], "greek cup": [2165169], "greek foreign player of the year": [2177158], "greek lower division": [2165140], "greek player of the year": [2177129], "greek premier division": [2165052], "greek premier division manager of the year": [2177245], "greek premier division player of the year": [2177216], "greek premier division team of the week": [2177187], "greek premier division top goalscorer": [2177274], "greek second division": [2165096], "greek second division manager of the year": [2177361], "greek second division player of the year": [2177332], "greek second division team of the week": [2177303], "greek second division top goalscorer": [2177390], "greek super cup": [2166896], "inter-american cup": [2167112], "irish cup": [2165880], "irish league bronze boot": [2178231], "irish league first division": [2165723], "irish league golden boot": [2178202], "irish league lower division": [2165789], "irish league premier division": [2165657], "irish player of the month": [2178637], "irish presidents cup": [2166977], "italian c1 super cup": [2166869], "n. irish first division manager of the month": [2178173], "n. irish first division manager of the year": [2178144], "n. irish first division player of the year": [2178057], "n. irish first division team of the week": [2178028], "n. irish first division top goalscorer": [2178115], "n. irish first division young player of the year": [2178086], "n. irish player of the year": [2177825], "n. irish premier division manager of the month": [2177999], "n. irish premier division manager of the year": [2177970], "n. irish premier division player of the year": [2177883], "n. irish premier division team of the week": [2177854], "n. irish premier division top goalscorer": [2177941], "n. irish premier division young player of the year": [2177912], "northern ireland first division": [2165701], "northern ireland lower division": [2165767], "northern ireland premier division": [2165635], "northern irish charity shield": [2165833], "northern irish cup": [2165862], "northern irish gold cup": [2165898], "northern irish league cup": [2165927], "northern irish league first division": [2165745], "northern irish league lower division": [2165811], "northern irish league premier division": [2165679], "oceania nations cup": [2165474], "oceania player of the year": [2178695], "polish first division manager of the month": [2176313], "polish first division manager of the year": [2176284], "polish first division player of the year": [2176226], "polish first division team of the week": [2176197], "polish first division young player of the YEAR": [2176255], "polish second division manager of the month": [2176458], "polish second division manager of the year": [2176429], "polish second division player of the year": [2176371], "polish second division team of the week": [2176342], "polish second division young player of the year": [2176400], "polish super cup": [2166950], "russian cup": [2166842], "russian first division": [2166788], "russian first division player of the month": [2177767], "russian first division team of the week": [2177709], "russian first division team of the year": [2177738], "russian player of the year": [2177593], "russian premier division": [2166815], "russian premier division player of the month": [2177680], "russian premier division team of the week": [2177622], "russian premier division team of the year": [2177651], "russian second division - central": [2166653], "russian second division - east": [2166761], "russian second division - south": [2166680], "russian second division - ural": [2166734], "russian second division - volga": [2166707], "russian second division - west": [2166626], "sg hoechst": [2190883], "sg hoechst ii": [2190910], "stuttgarter kickers": [2190991], "stuttgarter kickers ii": [2191018], "turkish 2. division category a": [2166231], "turkish 2. division category b": [2166258], "turkish 2. division category b g1": [2166285], "turkish 2. division category b g2": [2166312], "turkish 2. division category b g3": [2166339], "turkish 2. division category b g4": [2166366], "turkish 2. division category b g5": [2166393], "turkish 2. division group 1": [2166491], "turkish 2. division group 2": [2166518], "turkish 2. division group 3": [2166545], "turkish 2. division group 4": [2166572], "turkish 2. division group 5": [2166599], "turkish fa cup": [2166420], "turkish first division team of the week": [2177535], "turkish first division team of the year": [2177564], "turkish lower division": [2166177], "turkish manager of the year": [2177448], "turkish player of the year": [2177419], "turkish premier division": [2166204], "turkish premier division team of the week": [2177477], "turkish premier division team of the year": [2177506], "welsh cup": [2167058], "welsh league cup": [2167031], "welsh lower division": [2167139], "welsh manager of the month": [2178434], "welsh manager of the year": [2178405], "welsh player of the year": [2178318], "welsh premier cup": [2167085], "welsh premier division": [2167004], "welsh team of the week": [2178289], "welsh top goalscorer": [2178376], "welsh young player of the year": [2178347] };
    }
  });

  // lib/cm0102-core/dist/src/exe.js
  var require_exe = __commonJS({
    "lib/cm0102-core/dist/src/exe.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.START_YEAR_OFFSET = exports.ORIGINAL_EXE_SIZE = exports.ORIGINAL_GDI_EXE_SHA256 = exports.ORIGINAL_EXE_SHA256 = void 0;
      exports.exeInfo = exeInfo;
      exports.exeNeededNames = exeNeededNames;
      var sha256_1 = require_sha256();
      var keysites_1 = require_keysites();
      exports.ORIGINAL_EXE_SHA256 = "0c78e7da6d0bcb4603fa179449bbe6d1b6b5e1c627a22c445d14d489bd9bff86";
      exports.ORIGINAL_GDI_EXE_SHA256 = "0e50572c292bdfb9de8b3e087dd29043a13bcd0985ed198c9011e5a0f694388b";
      exports.ORIGINAL_EXE_SIZE = 7192576;
      exports.START_YEAR_OFFSET = 78726;
      function peSections(b) {
        try {
          const d = new DataView(b.buffer, b.byteOffset, b.byteLength);
          if (d.getUint16(0, true) !== 23117)
            return null;
          const pe = d.getUint32(60, true);
          if (d.getUint32(pe, true) !== 17744)
            return null;
          const n = d.getUint16(pe + 6, true), opt = d.getUint16(pe + 20, true), base = d.getUint32(pe + 24 + 28, true), s = pe + 24 + opt;
          const secs = [];
          for (let i = 0; i < n; i++) {
            const o = s + i * 40;
            secs.push({ vsize: d.getUint32(o + 8, true), va: d.getUint32(o + 12, true), rawSize: d.getUint32(o + 16, true), raw: d.getUint32(o + 20, true) });
          }
          return { base, secs };
        } catch {
          return null;
        }
      }
      function textAt(b, off) {
        let e = off;
        while (e < b.length && e - off < 120 && b[e] !== 0)
          e++;
        if (e - off < 2 || e - off >= 120 || e >= b.length)
          return null;
        let s = "";
        for (let i = off; i < e; i++) {
          if (b[i] < 32 || b[i] === 127)
            return null;
          s += String.fromCharCode(b[i]);
        }
        return s;
      }
      function versionValue(b, key) {
        const pat = [];
        for (const ch of key + "\0")
          pat.push(ch.charCodeAt(0), 0);
        outer: for (let i = 0; i + pat.length < b.length; i++) {
          for (let k = 0; k < pat.length; k++)
            if (b[i + k] !== pat[k])
              continue outer;
          let p = i + pat.length;
          while (p % 4 && p < b.length)
            p++;
          while (p + 1 < b.length && b[p] === 0 && b[p + 1] === 0 && p < i + pat.length + 8)
            p += 2;
          let s = "";
          for (; p + 1 < b.length && (b[p] || b[p + 1]) && s.length < 64; p += 2)
            s += String.fromCharCode(b[p] | b[p + 1] << 8);
          if (s)
            return s;
        }
        return null;
      }
      var siteList = null;
      function sites() {
        return siteList ?? (siteList = Object.entries(keysites_1.KEY_SITES));
      }
      function siteTexts(b) {
        const pe = peSections(b);
        if (!pe)
          return null;
        const d = new DataView(b.buffer, b.byteOffset, b.byteLength);
        const offOf = (va) => {
          for (const s of pe.secs) {
            const r = va - pe.base - s.va;
            if (r >= 0 && r < s.rawSize)
              return s.raw + r;
          }
          return -1;
        };
        let all = 0, good = 0;
        const out = /* @__PURE__ */ new Map();
        for (const [name, offs] of sites()) {
          const got = /* @__PURE__ */ new Set();
          for (const site of offs) {
            all++;
            if (site + 4 > b.length)
              continue;
            const off = offOf(d.getUint32(site, true));
            if (off < 0)
              continue;
            const t = textAt(b, off);
            if (t === null)
              continue;
            good++;
            got.add(t);
          }
          out.set(name, [...got]);
        }
        return all && good * 2 >= all ? out : null;
      }
      var infoCache = /* @__PURE__ */ new WeakMap();
      function analyse(b) {
        const hit = infoCache.get(b);
        if (hit)
          return hit;
        const sha256 = (0, sha256_1.sha256Hex)(b);
        const productName = versionValue(b, "ProductName"), productVersion = versionValue(b, "ProductVersion");
        let kind, st = null;
        const gdi = sha256 === exports.ORIGINAL_GDI_EXE_SHA256;
        if (sha256 === exports.ORIGINAL_EXE_SHA256 || gdi)
          kind = "original";
        else if (/bosman/i.test(productName ?? "") || /bosman/i.test(versionValue(b, "FileDescription") ?? ""))
          kind = "bosman";
        else {
          st = siteTexts(b);
          kind = st ? "changed" : "other";
        }
        let startYear = null;
        if ((kind === "original" || kind === "changed") && !gdi && b.length > exports.START_YEAR_OFFSET + 2)
          startYear = b[exports.START_YEAR_OFFSET] | b[exports.START_YEAR_OFFSET + 1] << 8;
        const info = { size: b.length, sha256, kind, gdi, expanded: kind !== "bosman" && kind !== "other" && b.length > exports.ORIGINAL_EXE_SIZE, startYear, productName, productVersion };
        const r = { info, sites: st };
        infoCache.set(b, r);
        return r;
      }
      function exeInfo(bytes) {
        return analyse(bytes).info;
      }
      function exeNeededNames(bytes, entries) {
        const { info, sites: st } = analyse(bytes);
        if (info.kind !== "changed" || !st)
          return null;
        return entries.map((e) => {
          const placed = e.names.filter((n) => st.has(n));
          if (!placed.length)
            return null;
          const got = /* @__PURE__ */ new Set();
          for (const n of placed)
            for (const t of st.get(n))
              got.add(t);
          if (got.size) {
            for (const n of e.names)
              if (!st.has(n))
                got.add(n);
          }
          return [...got];
        });
      }
    }
  });

  // lib/cm0102-core/dist/src/data/knownDatabases.js
  var require_knownDatabases = __commonJS({
    "lib/cm0102-core/dist/src/data/knownDatabases.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.KNOWN_DATABASES = void 0;
      exports.KNOWN_DATABASES = [
        ["3.9.60", "n/a", 2001, "official_version", 6146980, "280f19b43c72e57446360c3a93dd3cdee1bb7b50eca058565b754dded623c178", 30150534, "eaf0c40525cf0d5ff1985f41a9bab118e91857c9d6944a8e41d1c809031b54fd"],
        ["3.9.65", "n/a", 2001, "official_version", 6287001, "67a5dec870a9fe00ca8fa46167d893e4b94eb09771b5a9929427bbef023c1f63", 30900029, "0c50375c752d4362661cda559921b55f3383225de808729e871f69b5aca38f41"],
        ["3.9.60", "n/a", 2001, "official_version", 6146980, "d905a43fc0b2cef21b815601e5de0701258499ecd03b23568e7c93d05be3de17", 30814144, "d2e45c56bfbc34fd779a4460cd5d9f84740d71651ca29c4bf93a03117bda7dfd"],
        ["3.9.65", "n/a", 2001, "official_version", 6287001, "0e4a4b95dee69ed1a8a2e84b6a1e8e5722f896e1f89abb3f1b168e8ff82a0732", 31580114, "e9dcddec72946d9afd5dd0c810fd75a84bb64cd1cf3a8c4e49622f9541339858"],
        ["3.9.68", "n/a", 2001, "official_base", 7677334, "32da1bc33450a1c73d9e3f4ffcd11fde2866ba7ff0f228f4effb2052856ecd87", 38469344, "297d674bdb512546f2c12c174600ea2ba91768dfe4f97bcb6767e39eb99db8b4"],
        ["Summer 2002", "n/a", 2002, "season", 7677334, "0e5986a4b3afce0442ce96f1a82c555b78bb98e91636ecaea1e6124648156046", 38397752, "7fdccf0c1c32decfc4e9bb0b6b9b94edc1d5c9bd77eef8637ec6ccca651b37da"],
        ["October 2003", "n/a", 2003, "season", 7678496, "44d237b423f1c63ea8a3d63e53ff24b0c865c3ff1fa9cf17f8a7af247adfaa5f", 39458260, "b705168377f9e9ae0014b7976093fc358b1d83da639bd5130f88644730154216"],
        ["Summer 2004", "n/a", 2004, "season", 7683725, "a4fce58b0547867f33266c87ea5dbd3d38eae5081a4db01d64d84e173e68ef30", 39984544, "8ccbc5723d9241b60665118e072d8ad098f26924935311914656ef9b0cd127b7"],
        ["September 2005", "n/a", 2005, "season", 7683725, "a329e3154e1f9251797352a3de836f8372bdd4004947843a50a93f58f8ccfd32", 40021236, "9d29062ccc3035e8fd9f49b05d69dca9c9e0ad56753d5aec02c53fc9de683431"],
        ["Summer 2006", "n/a", 2006, "season", 7583793, "f6d2354df675906efd10bbe74f59edaf5ae31da5f27bd262ad2e2b435ad5e425", 37464078, "59211141d879ac1823eb911ebe42e428e7bb323e8c47abe2bf1b089fa349497e"],
        ["February 2008", "n/a", 2007, "extra", 7658742, "aec7c66fa52495f92f56fb5a9cb565f3def43a84ab69aa55934349cd5abc0cc7", 36081250, "3703923e810226336cef3c6ee9c0b544dfb946d56553647e7fc86f90597b9f8c"],
        ["November 2007", "n/a", 2007, "season", 7583793, "9d20b7513ee87e9b7d57f8bca59316263c6cd955f9ba53d4780dc75ba70ad946", 36759152, "d5aa76c9bbe7cb80507b707a4e83123fe0386357f845a99a8c8cb5d3c86ff5fd"],
        ["December 2008", "n/a", 2008, "extra", 7679077, "918bf1bca26616721319fd0f8c36bc61762323a2dc897e68e9cdf85f16cf2c4b", 29748664, "9476e0e93336ec7398ca08d17e83539afef8eee4965a315de0146ef17b631be7"],
        ["March 2009", "n/a", 2008, "extra", 7704641, "bc4561c395a0b8be55d8fc867c4a64817bfe2d599ac982abb206b51bc127392d", 29838838, "70b21e57b4435c41b807dbd0db8edc61a3d25403fb5a6d23a79312090b16ccf5"],
        ["September 2008", "n/a", 2008, "season", 7726719, "5c2e3cdaf11e119dfc568986bc83af6599cdacae32e03e13cfc925194bb9c38d", 30881518, "8da4b1477962c7770e6f13e0c8b030b0c9b5190f7330806700f2efdb667f5f61"],
        ["April 2010 SIM", "SIM", 2009, "extra", 7999789, "f5e7522c42f5d57ee864cc6d3e8ba5e9ed8fb5c42ac242aaaf50559d35f5db77", 27230598, "80f06d857c80abc0c7f0b205dcff50edbdd1341d951002d41733a4fe25c9fd3c"],
        ["February 2010 ODB", "ODB", 2009, "extra", 7941689, "82b479a1cae83414000accb1a10232ca26452dc80f73b1c4607077f678de9ffb", 29270528, "e118c3396a98a26476f7cb14ba55356d5d6b1dc9a73ebf16ffc6b6af64a3314a"],
        ["June 2010", "n/a", 2009, "extra", 8030582, "04dac9c4280f8d6c4183a22fe568326caa1776236a2f9ec3a457eca40cfd74fb", 29564922, "d12b6975af9a8f3ec872edcc9c95d3bcc9e220802a485afff5101beab5f4a4b0"],
        ["September 2009", "n/a", 2009, "season", 7937041, "b0fa7276a049c8eb9e0823183333f0c2660dc6cb4b1ce70c089b3b86aef65dd3", 29427794, "017af844afaab5b6d37c5cb3dc91ea661673c54f8a7dc4671574dc2994e60c2e"],
        ["April 2011 SIM", "SIM", 2010, "extra", 8020705, "896d0f7eb49fdb77dd4b63733296b352032fe46afde5f69a887a6d8d1b2d5643", 24225880, "9bcd4e78d7245801ed3b7d7172a658addba98a024cfe2316c964a7f8b4933dfc"],
        ["December 2010 SIM", "SIM", 2010, "extra", 8024191, "ad39ca5c41d0199fc94140f0ab80331d30eac5ed02fc4436785e68f690c0c171", 24582416, "ec7429aba61cd4d239cac32c5b6752cd09d525241670775b1b46e925287ee6a2"],
        ["February 2011 ODB", "ODB", 2010, "extra", 8102045, "4230aaade066af9e4b42e3ed62a3b6315d5d5a3323ee2494274a8a2abe1e2d88", 30453692, "2453d2e22395002458366aa956d69ea4ad079ab557cfaac1e8d31942591e0ee1"],
        ["September 2010 ODB", "ODB", 2010, "season", 8069509, "8678ba9ce53dd0cf255af5085c0775e6938a80d362ddf110570c388766f4aa81", 30072480, "3d160acc99a00fe661db8246e6727da094234fa17c32bb6b491099965d92cb3a"],
        ["March 2012 ODB", "ODB", 2011, "extra", 8409975, "582275c8a1628b9bddacb756168d4f232cdf3b06d7f1294ad23c1cf5bf81cd9b", 28795574, "a338f94b062dc812dc69d86c9f6dffd37e96fcf1783170388a0057bd861b108d"],
        ["March 2012 SIM", "SIM", 2011, "extra", 7929488, "c2e57136cd452b429a904d3901231909864057850c9a637f91999d7ab4a50f00", 23698096, "1bf3f38a1f4ef6e7f69af1578f3c995ba003c9d3175d75e9e290dc36438c6b11"],
        ["September 2011 ODB", "ODB", 2011, "season", 8308300, "9f0cc88f7804daf49f7ede557b3dfc776f5d709c6beca306c0ce4d086225c344", 27460598, "1c28084eea4b8c4826e38ece8c72bfddfb0d490d34e6ef3e7de821dc64964fb2"],
        ["March 2013", "n/a", 2012, "extra", 8509326, "67215bba564c60eebc9f03b26cdbb5a70decc8a7502ce8fd6999eed2c93685c4", 26677498, "f332e328ad9af3a6edae888e471786b92f2cae4454673f58e345489130dcfa47"],
        ["September 2012", "n/a", 2012, "season", 8418109, "055bd760035767da2e8cebcd7a7db9dbbaf976ba919bdd58781cae1e34ef392a", 25832378, "bc3648badd802a647e33709c85b190a90d314d8c90bca66e29dcbe1fad93f8e6"],
        ["Autumn 2013", "n/a", 2013, "season", 7533827, "cd306e10ee0ddcc1f1152bfa6976e13a063b9e9c7d380aa85eab1a3683926ee3", 24522878, "752750f110643baf6ce108b9acd046495d189ae8df2d1dd1343ed96baff71286"],
        ["March 2014", "n/a", 2013, "extra", 6629791, "317aa3a678ccffc548259b96e0735d295026946ba559efd2a55c957f40dfa38c", 23470664, "0941a10e91e83220f289220500a5378247ae71b1e9e0ec09daa03dd84d5b2534"],
        ["April 2015", "n/a", 2014, "extra", 6643735, "3c1773e2bd638aa4d9cc544735f1e7c8d77044789f7422fe61410ac86bfb1ad5", 23280102, "7fa98ffd3b50eccef7a347a36c77c9cd5247daee2916c8401975d86a8d6bf637"],
        ["October 2014", "n/a", 2014, "season", 6587959, "795c3f0a5e3b4c8b06e35815b50a199f2b8e2840a0795c3e4ef12408d0d396eb", 23292732, "f6b9abbc9cbfefca43bfedf999ea2ac01af73495ac58742c752441368d1a6d00"],
        ["April 2016", "n/a", 2015, "extra", 6524049, "c39cf222baed606ed8672e16beac59f9e58e833b4fe47a776425705c79a4274b", 22119724, "0fb2aa34af4dd559b604397a7e8defa13606a2ed1bb812f435bc694b4ba9b1e2"],
        ["October 2015", "n/a", 2015, "season", 6484541, "99cb6422bae197522a692ddeb354154f8e90edfe9466fd447cdf5f57740edf3e", 21873568, "8272b5f0470736a3fbe25abff778bfd08d2ee1a205fb727b7e6aefabfa53f30b"],
        ["April 2017", "n/a", 2016, "extra", 6687310, "9f19a0a2aa343f9c21f124df7fd6418fe9c0bfd7ac832cf7055860470d930ce5", 23136428, "e871b7eafbbb6aefc30fb066f7f67eeca838fae7631651155cb4084c829dca1e"],
        ["October 2016", "n/a", 2016, "season", 6643154, "daa779af134633ae40de2d76582d51ac27627b78367489a03f3e4c1dddb60fd7", 22774108, "33e14cfcea0ea8a1c0ea6e22d0285779e365cfd54138c88312361ed9047bc2b9"],
        ["March 2018", "n/a", 2017, "extra", 6629791, "a0c886af3568f89227e6e0a95e763cb710f2108c7ba48992112a92cfa44a4f71", 33614900, "ab47f39047a800d597a787c512508a1dfbd897a9a91d4ca6f247faafdb1605a8"],
        ["October 2017", "n/a", 2017, "season", 6885431, "a7c3f955a60ca08953f5e877e7ba692d90ae0b4e8c55ada72e84cb9d8f0598cb", 31545338, "53219eeac3f3a6a1277ebf1e3ab4bdcc506de36e725fbbe7e77bf847b6fa4cc3"],
        ["March 2019", "n/a", 2018, "extra", 6842437, "da96185db3099694ff0cfe9c4f81dfa29c162101379773b6eead2632d1753c36", 37857764, "9ffbac4db06af33c7e07d5dd9913d008052854d38b512ee08a596ef112904fd8"],
        ["October 2018", "n/a", 2018, "season", 6776784, "b6d4d53163092478e3faddad3fc137eefa491a87b534bf6c5e702aaa0aab3b29", 35282448, "82594d1cba9af92a3f9b5f1bc2e6193f3a877517a3a36736b06cfeec66d48152"],
        ["March 2020", "n/a", 2019, "extra", 6584473, "cc2947bdea18074951152a09c57ccef7390edccc139d37fc2ff73aed6a47a953", 36120442, "19b2b150ffb4eb9853c6e7b120bdd7d5982fa01cb78e33d4445bbad45155e882"],
        ["October 2019", "n/a", 2019, "season", 6475826, "dc5d732d5651484a751808e450da9b8fbc21f7ae88d0b493615dacfb4d859582", 33803e3, "71cc833f73889f11f61cae2f0f59ea04bda9accd35c09318354f274540d59e6d"],
        ["April 2021", "n/a", 2020, "extra", 6849990, "c88458259db1e32f8f81b7b12e93a899ea33b2dbff834fd18deb52635de17a70", 36497956, "21751bfc8ef732817df0214f936550658be306e5db7277e79ce1bd1d3a257a09"],
        ["November 2020", "n/a", 2020, "season", 6664070, "6dffe15d59cff8c2362b23d698a39c2afb120769536281329ba054c796b5c3b6", 36019444, "a09402e74d1f72f51b9d48a92d782d0d80ab02adfe138ac3fcf23f03c62bee8e"],
        ["April 2022", "n/a", 2021, "extra", 5999987, "9b5b9fd1bfeb712685105d2ea32076bf2e6504d1ab80892e936bd4513d7a2ae2", 35750998, "45cdc87524f17ed36872a86afde2ad68a471893d4f50549131d0d1d59cc1c6eb"],
        ["October 2021", "n/a", 2021, "season", 5896569, "9fd0faecbed60c815fdae7e44134ce3802ea3dccd7e1d57c2b30939538fb73a4", 32367470, "ed0de7372bf4d068ce9e74b60e5ae38fc58ac896c0160650dd3f17c9bbd7e2d0"],
        ["April 2023", "n/a", 2022, "extra", 6229482, "9fc7d8e6896644e13bff5633e82807c3f3f71587a9c587e1e80125c630ef9964", 36476014, "305ede643141a5f39f58fe06cb708bc06b9ea39fb2e78a35db61b99e001388a1"],
        ["October 2022", "n/a", 2022, "season", 6152790, "ec35ff14e517912517159bb2fa3cb5353a16b04dfce03f650232297ac750cfaf", 35224100, "4fa6a5067942d591b29ab433668cb01684674557a8c5ccee858c3bb55b4d2ac2"],
        ["April 2024", "n/a", 2023, "extra", 6385771, "bc5309fa91103362878702ee196ea8cb6403c91f5749d8f85298b708413c7ac8", 30299494, "214263ad67b335aad47faf6ea39ba6c21b1478804fff5d8fc4b083fa2ef24a81"],
        ["October 2023", "n/a", 2023, "season", 6351492, "6d5d019e63a147278094eff505c28211df8cae2966a00eaa3bf32e17a18749ad", 30361652, "78f13613264cdb52461548d2e42a817b97e8dacdda851e420cca03cb403c3cd4"],
        ["October 2024", "n/a", 2024, "season", 6450843, "3feb60d3e255851a7ce3027dc53ca6cdc95ba91f9534c3c25fa890b2e2a3a35b", 34047024, "434537fdaaab0cd4a2d9ae0c9087a1d04b9ff6e47e6cffad1c21d8f3edf262af"],
        ["December 2025", "n/a", 2025, "season", 6579244, "4c8d047b0f3d24113a0d5c352a61cb1c4c1699c400234ef19fef1378baeb966b", 42904256, "4372ba36b9c00ccd185a7c03dab0f2b6cae1b8f8059e94c76dc50160a3a27606"],
        ["May 2026", "n/a", 2025, "extra", 6708226, "6fe60f05f6571059a52204665e1e5e21d8a7efd84322cdae969e59769b0cc970", 33451704, "af693eb69669e59e012e445614e0e46397e32616bd0bed9a2942cf9233f5ecce"],
        ["October 2026", "n/a", 2026, "season", 7476308, "95ba9ed63e0683465f13b7fa2d3203aedcebc07f3cb64973036f594051c3546e", 40551418, "d31bcf7ef0589e6ab2b67e28c18d789b9c3e9e35f90db31577a2270a444a9c13"],
        ["Empty database", "n/a", null, "not_season", 6590864, "838bc3edfb2738471c42c8182dffd67a19c6929a0b94c8108d304507f157aeaf", 1846, "ec878079d3224ac6d7f62d65a456519307acae9192af4fa08e92799263423853"]
      ];
    }
  });

  // lib/cm0102-core/dist/src/profiles.js
  var require_profiles = __commonJS({
    "lib/cm0102-core/dist/src/profiles.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.GAME_NAMES = exports.GAME_RULES = void 0;
      exports.seasonText = seasonText;
      exports.knownDatabase = knownDatabase;
      exports.profileDatabase = profileDatabase;
      exports.saveGameKind = saveGameKind;
      var exe_1 = require_exe();
      var names_1 = require_names();
      var knownDatabases_1 = require_knownDatabases();
      exports.GAME_RULES = {
        original: { needsOriginalExe: false, ownStartYear: false, startYears: [2001, 2001], badLoanLinesStop: true, formatFile: false, bosmanSaves: false, schemaInGame: false },
        bosman: { needsOriginalExe: true, ownStartYear: true, startYears: [2001, 2099], badLoanLinesStop: false, formatFile: true, bosmanSaves: true, schemaInGame: true }
      };
      exports.GAME_NAMES = { original: "Championship Manager 01/02", bosman: "CM 01/02 Bosman Edition" };
      function seasonText(year) {
        return `${year}/${String((year + 1) % 100).padStart(2, "0")}`;
      }
      function knownDatabase(clubSha256, staffSha256) {
        const c = clubSha256.toLowerCase(), s = staffSha256.toLowerCase();
        const k = knownDatabases_1.KNOWN_DATABASES.find((x) => x[5] === c && x[7] === s);
        return k ? { name: k[0], style: k[1], season: k[2], role: k[3] } : null;
      }
      function verdict(notes) {
        const status = notes.some((n) => n.level === "no") ? "no" : notes.some((n) => n.level === "warn") ? "warn" : "ok";
        return { status, notes };
      }
      function namesList(r, max = 5) {
        const names = r.missing.slice(0, max).map((m) => m.lookedFor[0] ?? m.entry.key);
        return names.join(", ") + (r.missing.length > max ? ` and ${r.missing.length - max} more` : "");
      }
      function latestHistoryYear(db) {
        try {
          const t = db.table("comp_history");
          if (!t.hasField("year"))
            return null;
          let max = -1;
          for (let r = 0; r < t.length; r++) {
            const y = t.get(r, "year");
            if (y > max && y < 2200)
              max = y;
          }
          return max > 1800 ? max : null;
        } catch {
          return null;
        }
      }
      function profileDatabase(db, schema, facts = {}) {
        const folder = facts.folder ?? null;
        const problems = [...db.problems.map((p) => p.message), ...db.check().map((p) => `${p.file}: ${p.message}`)];
        const known = facts.clubSha256 && facts.staffSha256 ? knownDatabase(facts.clubSha256, facts.staffSha256) : null;
        const name = facts.name ?? (folder ? folder.split(/[\\/]/).filter(Boolean).pop() : known?.name ?? "database");
        const counts = {};
        for (const t of ["staff", "player", "non_player", "club", "nation", "club_comp", "staff_comp", "official", "stadium", "city"]) {
          try {
            counts[t] = db.table(t).length;
          } catch {
          }
        }
        const exes = (facts.exes ?? []).map((e) => ({ file: e.file, bytes: e.bytes, info: (0, exe_1.exeInfo)(e.bytes) }));
        const own = exes.find((e) => e.info.kind === "changed") ?? exes.find((e) => e.info.kind === "original") ?? exes[0] ?? null;
        const markerYear = facts.marker?.dataYear;
        const exeYear = own?.info.startYear ?? null;
        const dataYear = typeof markerYear === "number" ? markerYear : exeYear !== null && exeYear < 2001 ? exeYear : 2001;
        let season;
        if (known?.season)
          season = { year: known.season, text: seasonText(known.season), source: "bosman" };
        else if (typeof facts.marker?.exeYear === "number")
          season = { year: facts.marker.exeYear, text: seasonText(facts.marker.exeYear), source: "marker" };
        else if (exeYear !== null)
          season = { year: exeYear, text: seasonText(exeYear), source: "exe" };
        else
          season = { year: dataYear, text: seasonText(dataYear), source: "data" };
        const fl = (facts.files ?? []).map((f) => f.toLowerCase());
        const extras = {
          playerSetup: fl.includes("player_setup.cfg"),
          formats: fl.includes("formats.tsv"),
          euroCfg: fl.includes("euro.cfg"),
          languageFiles: (facts.files ?? []).filter((f) => /\.lng$/i.test(f))
        };
        const original = (0, names_1.checkNeededNames)(db, schema);
        let ownNames = null;
        if (own && own.info.kind === "changed") {
          const exeNames = (0, exe_1.exeNeededNames)(own.bytes, (0, names_1.neededNames)(schema));
          if (exeNames)
            ownNames = (0, names_1.checkNeededNames)(db, schema, { exeNames });
        }
        const o = [];
        const hist = latestHistoryYear(db);
        if (original.missing.length) {
          if (ownNames && !ownNames.missing.length)
            o.push({ code: "own_exe", level: "warn", text: `plays only with its own exe (${baseName(own.file)}): the original cm0102.exe looks for ${original.missing.length} names this database does not have (${namesList(original)})` });
          else if (ownNames)
            o.push({ code: "own_exe_names", level: "warn", text: `plays only with its own exe (${baseName(own.file)}): the original cm0102.exe looks for ${original.missing.length} names this database does not have (${namesList(original)}); ${ownNames.missing.length} of them could not be found in the changed exe either, so this cannot be confirmed` });
          else
            o.push({ code: "names", level: "no", text: `the load stops with "index.cpp 5809": no record named ${namesList(original)}` });
        } else if (own && own.info.kind === "changed") {
          o.push({ code: "own_exe", level: "warn", text: `comes with its own exe (${baseName(own.file)}, start year ${own.info.startYear}); the original cm0102.exe starts it in 2001` });
        }
        if (own && own.info.kind === "other")
          o.push({ code: "own_exe_other", level: "warn", text: `comes with an exe that is not a build of cm0102.exe 3.9.68 (${baseName(own.file)}): the checks here are for cm0102.exe` });
        if (!own || own.info.kind !== "changed") {
          if (season.year !== 2001 && season.source !== "data")
            o.push({ code: "start_year", level: "warn", text: `a database of ${season.text}: the original starts every game in 2001/02, so dates and ages are those of 2001 unless the exe's start year is changed (CM Start Year)` });
        }
        if (dataYear !== 2001 && (!own || own.info.startYear !== dataYear))
          o.push({ code: "data_year", level: "no", text: `its dates are written for ${dataYear}; with an exe that starts in another year the ages are wrong` });
        if (extras.formats)
          o.push({ code: "formats_ignored", level: "ok", text: "formats.tsv is read only by Bosman Edition" });
        const b = [];
        if (original.missing.length)
          b.push({ code: "names", level: "no", text: `the load stops with "index.cpp 5809" (Bosman runs the untouched cm0102.exe): no record named ${namesList(original)}` });
        if (dataYear < 2001)
          b.push({ code: "season", level: "no", text: `a database of ${seasonText(dataYear)}: Bosman starts seasons from 2001/02 on, and the dates of this data are for ${dataYear}` });
        else if (dataYear !== 2001)
          b.push({ code: "data_year", level: "no", text: `its dates are written for ${dataYear}; Bosman expects the 2001 dates of the SI data and moves them itself` });
        else if (own && own.info.kind === "changed")
          b.push({ code: "own_exe_unused", level: "warn", text: `its own exe (${baseName(own.file)}) is not used: Bosman runs its own cm0102.exe; choose the season ${season.text} on Setup Game (Custom)` });
        if (known)
          b.push({ code: "known", level: "ok", text: `Bosman knows it as "${known.name}" (${known.season ? seasonText(known.season) : "no season"})` });
        return {
          name,
          folder,
          known,
          season,
          dataYear,
          historyTo: hist,
          staffForm: db.staffForm,
          counts,
          exe: own ? { file: own.file, info: own.info } : null,
          extras,
          names: { original, ownExe: ownNames },
          games: { original: verdict(o), bosman: verdict(b) },
          problems
        };
      }
      function baseName(p) {
        return p.split(/[\\/]/).pop() ?? p;
      }
      function saveGameKind(s) {
        return s.isBosman ? "bosman" : "original";
      }
    }
  });

  // lib/cm0102-core/dist/src/index.js
  var require_src = __commonJS({
    "lib/cm0102-core/dist/src/index.js"(exports) {
      "use strict";
      var __createBinding = exports && exports.__createBinding || (Object.create ? function(o, m, k, k2) {
        if (k2 === void 0) k2 = k;
        var desc = Object.getOwnPropertyDescriptor(m, k);
        if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
          desc = { enumerable: true, get: function() {
            return m[k];
          } };
        }
        Object.defineProperty(o, k2, desc);
      } : function(o, m, k, k2) {
        if (k2 === void 0) k2 = k;
        o[k2] = m[k];
      });
      var __exportStar = exports && exports.__exportStar || function(m, exports2) {
        for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports2, p)) __createBinding(exports2, m, p);
      };
      Object.defineProperty(exports, "__esModule", { value: true });
      __exportStar(require_errors(), exports);
      __exportStar(require_text(), exports);
      __exportStar(require_schema(), exports);
      __exportStar(require_table(), exports);
      __exportStar(require_rle(), exports);
      __exportStar(require_container(), exports);
      __exportStar(require_sections(), exports);
      __exportStar(require_save(), exports);
      __exportStar(require_database(), exports);
      __exportStar(require_dates(), exports);
      __exportStar(require_ratings(), exports);
      __exportStar(require_positions(), exports);
      __exportStar(require_contracts(), exports);
      __exportStar(require_people(), exports);
      __exportStar(require_sha256(), exports);
      __exportStar(require_names(), exports);
      __exportStar(require_exe(), exports);
      __exportStar(require_profiles(), exports);
    }
  });

  // lib/cm0102-core/schema/schema.json
  var require_schema2 = __commonJS({
    "lib/cm0102-core/schema/schema.json"(exports, module) {
      module.exports = {
        schema_version: 1,
        editor_version: "0.1.0",
        about: "The records of CM 01/02 Bosman Edition saves and databases. Generated from src/cm3/database.c by tools/schema/make_schema.c. Version rule: an app of schema_version n reads every file of version n and ignores keys it does not know. Within one version a later game release only adds: keys at the top level and in save, records, tables, types, sectioned parts, table ids and parts at the end of a table's lists, named records at the end of a list of named_records, entries at the end of database_formats and of a table's list in needed_names, the database or save key of a table whose layout became known, and in text_files: files, keys of a file, line types, and names at the end of a file's injury lists; a new kind or applied value is no addition. A table, part or record whose layout is not known has no key, never null, so a later layout is an addition. Notes (note, *_note) and this text may be reworded but say the same about the bytes. Any other change (a key in a record, field, section or sectioned part, a field's name, offset, size, type, count or target, a section, a value) raises schema_version.",
        byte_order: "little",
        text_encoding: "windows-1252",
        types: {
          s8: { size: 1 },
          u8: { size: 1 },
          s16: { size: 2 },
          u16: { size: 2 },
          s32: { size: 4 },
          u32: { size: 4 },
          f64: { size: 8, note: "IEEE 754 double" },
          s64: { size: 8 },
          f32: { size: 4, note: "IEEE 754 single" },
          text: { size: 1, note: "the text ends at the first 0 byte, and the bytes after it are not text. A text with no 0 byte fills the field (saves hold such competition names). An app writes a 0 byte after a text shorter than the field" },
          date: { size: 8, parts: [
            { name: "day", offset: 0, type: "s16", note: "day of the year, 0 for 1 January" },
            { name: "year", offset: 2, type: "u16" },
            { name: "leap", offset: 4, type: "u32", note: "not 0 in a leap year" }
          ] },
          link: { size: 4, note: "s32: the row of a record in the target table. The rows of a table are the records of its parts, in the order listed, counted from 0. -1 means no record. An app writes only -1 or a row. Other values are in some files: the game drops some, and keeps others as a pointer past its table, so an app reads them as no record and leaves them as they are. Two such values clear another field in the game: club.last_division past the end clears club.comp_060, stadium.stadium_48 past the end clears stadium.city (0x531657, 0x53228c). A field of count n holds n links" }
        },
        records: {
          club: {
            size: 581,
            fields: [
              { name: "id", offset: 0, size: 4, type: "s32", count: 1 },
              { name: "name", offset: 4, size: 51, type: "text", count: 1 },
              { name: "unknown_037", offset: 55, size: 1, type: "u8", count: 1 },
              { name: "short_name", offset: 56, size: 26, type: "text", count: 1 },
              { name: "unknown_052", offset: 82, size: 1, type: "u8", count: 1 },
              { name: "nation", offset: 83, size: 4, type: "link", count: 1, target: "nation" },
              { name: "division", offset: 87, size: 4, type: "link", count: 1, target: "club_comp" },
              { name: "last_division", offset: 91, size: 4, type: "link", count: 1, target: "club_comp" },
              { name: "unknown_05f", offset: 95, size: 1, type: "u8", count: 1 },
              { name: "comp_060", offset: 96, size: 4, type: "link", count: 1, target: "club_comp" },
              { name: "unknown_064", offset: 100, size: 5, type: "u8", count: 5 },
              { name: "stadium", offset: 105, size: 4, type: "link", count: 1, target: "stadium" },
              { name: "unknown_06d", offset: 109, size: 1, type: "u8", count: 1 },
              { name: "stadium_06e", offset: 110, size: 4, type: "link", count: 1, target: "stadium" },
              { name: "unknown_072", offset: 114, size: 1, type: "u8", count: 1 },
              { name: "unknown_073", offset: 115, size: 4, type: "s32", count: 1 },
              { name: "unknown_077", offset: 119, size: 4, type: "s32", count: 1 },
              { name: "unknown_07b", offset: 123, size: 4, type: "s32", count: 1 },
              { name: "unknown_07f", offset: 127, size: 1, type: "u8", count: 1 },
              { name: "reputation", offset: 128, size: 2, type: "s16", count: 1 },
              { name: "unknown_082", offset: 130, size: 1, type: "u8", count: 1 },
              { name: "colours", offset: 131, size: 24, type: "link", count: 6, target: "colour" },
              { name: "staff_09b", offset: 155, size: 24, type: "link", count: 6, target: "staff" },
              { name: "clubs_0b3", offset: 179, size: 12, type: "link", count: 3, target: "club" },
              { name: "chairman", offset: 191, size: 4, type: "link", count: 1, target: "staff" },
              { name: "directors", offset: 195, size: 12, type: "link", count: 3, target: "staff" },
              { name: "manager", offset: 207, size: 4, type: "link", count: 1, target: "staff" },
              { name: "assistant", offset: 211, size: 4, type: "link", count: 1, target: "staff" },
              { name: "squad", offset: 215, size: 200, type: "link", count: 50, target: "staff" },
              { name: "coaches", offset: 415, size: 20, type: "link", count: 5, target: "staff" },
              { name: "scouts", offset: 435, size: 28, type: "link", count: 7, target: "staff" },
              { name: "physios", offset: 463, size: 12, type: "link", count: 3, target: "staff" },
              { name: "unknown_1db", offset: 475, size: 4, type: "s32", count: 1 },
              { name: "unknown_1df", offset: 479, size: 1, type: "u8", count: 1 },
              { name: "team", offset: 480, size: 80, type: "link", count: 20, target: "staff" },
              { name: "unknown_230", offset: 560, size: 20, type: "u8", count: 20 },
              { name: "in_league", offset: 580, size: 1, type: "u8", count: 1 }
            ]
          },
          colour: {
            size: 58,
            fields: [
              { name: "id", offset: 0, size: 4, type: "s32", count: 1 },
              { name: "name", offset: 4, size: 51, type: "text", count: 1 },
              { name: "unknown_37", offset: 55, size: 3, type: "u8", count: 3 }
            ]
          },
          continent: {
            size: 198,
            fields: [
              { name: "id", offset: 0, size: 4, type: "s32", count: 1 },
              { name: "name", offset: 4, size: 26, type: "text", count: 1 },
              { name: "unknown_1e", offset: 30, size: 1, type: "u8", count: 1 },
              { name: "code", offset: 31, size: 4, type: "text", count: 1 },
              { name: "adjective", offset: 35, size: 26, type: "text", count: 1 },
              { name: "long_name", offset: 61, size: 101, type: "text", count: 1 },
              { name: "unknown_a2", offset: 162, size: 1, type: "u8", count: 1 },
              { name: "short_code", offset: 163, size: 26, type: "text", count: 1 },
              { name: "unknown_bd", offset: 189, size: 1, type: "u8", count: 1 },
              { name: "unknown_be", offset: 190, size: 8, type: "f64", count: 1 }
            ]
          },
          nation: {
            size: 290,
            fields: [
              { name: "id", offset: 0, size: 4, type: "s32", count: 1 },
              { name: "name", offset: 4, size: 51, type: "text", count: 1 },
              { name: "unknown_037", offset: 55, size: 1, type: "u8", count: 1 },
              { name: "second_name", offset: 56, size: 26, type: "text", count: 1 },
              { name: "unknown_052", offset: 82, size: 1, type: "u8", count: 1 },
              { name: "code", offset: 83, size: 4, type: "text", count: 1 },
              { name: "nationality", offset: 87, size: 26, type: "text", count: 1 },
              { name: "continent", offset: 113, size: 4, type: "link", count: 1, target: "continent" },
              { name: "unknown_075", offset: 117, size: 5, type: "u8", count: 5 },
              { name: "city", offset: 122, size: 4, type: "link", count: 1, target: "city" },
              { name: "unknown_07e", offset: 126, size: 2, type: "u8", count: 2 },
              { name: "stadium", offset: 128, size: 4, type: "link", count: 1, target: "stadium" },
              { name: "unknown_084", offset: 132, size: 10, type: "u8", count: 10 },
              { name: "unknown_08e", offset: 142, size: 2, type: "s16", count: 1 },
              { name: "colours", offset: 144, size: 24, type: "link", count: 6, target: "colour" },
              { name: "unknown_0a8", offset: 168, size: 104, type: "f64", count: 13 },
              { name: "rivals", offset: 272, size: 12, type: "link", count: 3, target: "nation" },
              { name: "league_flags", offset: 284, size: 1, type: "u8", count: 1 },
              { name: "unknown_11d", offset: 285, size: 5, type: "u8", count: 5 }
            ]
          },
          stadium: {
            size: 78,
            fields: [
              { name: "id", offset: 0, size: 4, type: "s32", count: 1 },
              { name: "name", offset: 4, size: 51, type: "text", count: 1 },
              { name: "unknown_37", offset: 55, size: 1, type: "u8", count: 1 },
              { name: "city", offset: 56, size: 4, type: "link", count: 1, target: "city" },
              { name: "unknown_3c", offset: 60, size: 12, type: "u8", count: 12 },
              { name: "stadium_48", offset: 72, size: 4, type: "link", count: 1, target: "stadium" },
              { name: "unknown_4c", offset: 76, size: 2, type: "u8", count: 2 }
            ]
          },
          staff: {
            size: 110,
            fields: [
              { name: "id", offset: 0, size: 4, type: "s32", count: 1 },
              { name: "first_name", offset: 4, size: 4, type: "link", count: 1, target: "first_name" },
              { name: "second_name", offset: 8, size: 4, type: "link", count: 1, target: "second_name" },
              { name: "common_name", offset: 12, size: 4, type: "link", count: 1, target: "common_name" },
              { name: "born", offset: 16, size: 8, type: "date", count: 1 },
              { name: "age", offset: 24, size: 2, type: "s16", count: 1 },
              { name: "nation", offset: 26, size: 4, type: "link", count: 1, target: "nation" },
              { name: "nation2", offset: 30, size: 4, type: "link", count: 1, target: "nation" },
              { name: "b22", offset: 34, size: 1, type: "u8", count: 1 },
              { name: "b23", offset: 35, size: 1, type: "u8", count: 1 },
              { name: "national_club", offset: 36, size: 4, type: "link", count: 1, target: "club" },
              { name: "national_job", offset: 40, size: 1, type: "s8", count: 1 },
              { name: "d29", offset: 41, size: 8, type: "date", count: 1 },
              { name: "d31", offset: 49, size: 8, type: "date", count: 1 },
              { name: "club", offset: 57, size: 4, type: "link", count: 1, target: "club" },
              { name: "club_job", offset: 61, size: 1, type: "s8", count: 1 },
              { name: "date_joined", offset: 62, size: 8, type: "date", count: 1 },
              { name: "contract_end", offset: 70, size: 8, type: "date", count: 1 },
              { name: "wage", offset: 78, size: 4, type: "s32", count: 1 },
              { name: "value", offset: 82, size: 4, type: "s32", count: 1 },
              { name: "adaptability", offset: 86, size: 1, type: "u8", count: 1 },
              { name: "ambition", offset: 87, size: 1, type: "u8", count: 1 },
              { name: "determination", offset: 88, size: 1, type: "u8", count: 1 },
              { name: "loyalty", offset: 89, size: 1, type: "u8", count: 1 },
              { name: "pressure", offset: 90, size: 1, type: "u8", count: 1 },
              { name: "professionalism", offset: 91, size: 1, type: "u8", count: 1 },
              { name: "sportsmanship", offset: 92, size: 1, type: "u8", count: 1 },
              { name: "temperament", offset: 93, size: 1, type: "u8", count: 1 },
              { name: "b5e", offset: 94, size: 1, type: "u8", count: 1 },
              { name: "b5f", offset: 95, size: 1, type: "u8", count: 1 },
              { name: "b60", offset: 96, size: 1, type: "u8", count: 1 },
              { name: "player", offset: 97, size: 4, type: "link", count: 1, target: "player" },
              { name: "prefs", offset: 101, size: 4, type: "link", count: 1, target: "preferences" },
              { name: "non_player", offset: 105, size: 4, type: "link", count: 1, target: "non_player" },
              { name: "b6d", offset: 109, size: 1, type: "u8", count: 1 }
            ]
          },
          staff_file: {
            size: 157,
            fields: [
              { name: "id", offset: 0, size: 4, type: "s32", count: 1 },
              { name: "first_name", offset: 4, size: 4, type: "link", count: 1, target: "first_name" },
              { name: "second_name", offset: 8, size: 4, type: "link", count: 1, target: "second_name" },
              { name: "common_name", offset: 12, size: 4, type: "link", count: 1, target: "common_name" },
              { name: "born", offset: 16, size: 8, type: "date", count: 1 },
              { name: "age", offset: 24, size: 2, type: "s16", count: 1 },
              { name: "nation", offset: 26, size: 4, type: "link", count: 1, target: "nation" },
              { name: "nation2", offset: 30, size: 4, type: "link", count: 1, target: "nation" },
              { name: "b22", offset: 34, size: 1, type: "u8", count: 1 },
              { name: "b23", offset: 35, size: 1, type: "u8", count: 1 },
              { name: "national_club", offset: 36, size: 4, type: "link", count: 1, target: "club" },
              { name: "national_job", offset: 40, size: 1, type: "s8", count: 1 },
              { name: "d29", offset: 41, size: 8, type: "date", count: 1 },
              { name: "d31", offset: 49, size: 8, type: "date", count: 1 },
              { name: "club", offset: 57, size: 4, type: "link", count: 1, target: "club" },
              { name: "club_job", offset: 61, size: 1, type: "s8", count: 1 },
              { name: "date_joined", offset: 62, size: 8, type: "date", count: 1 },
              { name: "contract_end", offset: 70, size: 8, type: "date", count: 1 },
              { name: "wage", offset: 78, size: 4, type: "s32", count: 1 },
              { name: "value", offset: 82, size: 4, type: "s32", count: 1 },
              { name: "adaptability", offset: 86, size: 1, type: "u8", count: 1 },
              { name: "ambition", offset: 87, size: 1, type: "u8", count: 1 },
              { name: "determination", offset: 88, size: 1, type: "u8", count: 1 },
              { name: "loyalty", offset: 89, size: 1, type: "u8", count: 1 },
              { name: "pressure", offset: 90, size: 1, type: "u8", count: 1 },
              { name: "professionalism", offset: 91, size: 1, type: "u8", count: 1 },
              { name: "sportsmanship", offset: 92, size: 1, type: "u8", count: 1 },
              { name: "temperament", offset: 93, size: 1, type: "u8", count: 1 },
              { name: "b5e", offset: 94, size: 1, type: "u8", count: 1 },
              { name: "b5f", offset: 95, size: 1, type: "u8", count: 1 },
              { name: "b60", offset: 96, size: 1, type: "u8", count: 1 },
              { name: "preferences_clubs", offset: 97, size: 24, type: "link", count: 6, target: "club" },
              { name: "preferences_staff", offset: 121, size: 24, type: "link", count: 6, target: "staff" },
              { name: "player", offset: 145, size: 4, type: "link", count: 1, target: "player" },
              { name: "unknown_95", offset: 149, size: 4, type: "u8", count: 4 },
              { name: "non_player", offset: 153, size: 4, type: "link", count: 1, target: "non_player" }
            ]
          },
          official: {
            size: 43,
            fields: [
              { name: "id", offset: 0, size: 4, type: "s32", count: 1 },
              { name: "first_name", offset: 4, size: 4, type: "link", count: 1, target: "first_name" },
              { name: "second_name", offset: 8, size: 4, type: "link", count: 1, target: "second_name" },
              { name: "unknown_0c", offset: 12, size: 10, type: "u8", count: 10 },
              { name: "nation", offset: 22, size: 4, type: "link", count: 1, target: "nation" },
              { name: "city", offset: 26, size: 4, type: "link", count: 1, target: "city" },
              { name: "unknown_1e", offset: 30, size: 13, type: "u8", count: 13 }
            ]
          },
          non_player: {
            size: 68,
            fields: [
              { name: "id", offset: 0, size: 4, type: "s32", count: 1 },
              { name: "current_ability", offset: 4, size: 2, type: "s16", count: 1 },
              { name: "potential_ability", offset: 6, size: 2, type: "s16", count: 1 },
              { name: "home_reputation", offset: 8, size: 2, type: "s16", count: 1 },
              { name: "current_reputation", offset: 10, size: 2, type: "s16", count: 1 },
              { name: "world_reputation", offset: 12, size: 2, type: "s16", count: 1 },
              { name: "unknown_0e", offset: 14, size: 21, type: "u8", count: 21 },
              { name: "staff", offset: 35, size: 32, type: "link", count: 8, target: "staff" },
              { name: "unknown_43", offset: 67, size: 1, type: "u8", count: 1 }
            ]
          },
          player: {
            size: 70,
            fields: [
              { name: "id", offset: 0, size: 4, type: "s32", count: 1 },
              { name: "unknown_04", offset: 4, size: 1, type: "u8", count: 1 },
              { name: "current_ability", offset: 5, size: 2, type: "s16", count: 1 },
              { name: "potential_ability", offset: 7, size: 2, type: "s16", count: 1 },
              { name: "home_reputation", offset: 9, size: 2, type: "s16", count: 1 },
              { name: "current_reputation", offset: 11, size: 2, type: "s16", count: 1 },
              { name: "world_reputation", offset: 13, size: 2, type: "s16", count: 1 },
              { name: "goalkeeper", offset: 15, size: 1, type: "u8", count: 1 },
              { name: "sweeper", offset: 16, size: 1, type: "u8", count: 1 },
              { name: "defender", offset: 17, size: 1, type: "u8", count: 1 },
              { name: "defensive_midfielder", offset: 18, size: 1, type: "u8", count: 1 },
              { name: "midfielder", offset: 19, size: 1, type: "u8", count: 1 },
              { name: "attacking_midfielder", offset: 20, size: 1, type: "u8", count: 1 },
              { name: "attacker", offset: 21, size: 1, type: "u8", count: 1 },
              { name: "wing_back", offset: 22, size: 1, type: "u8", count: 1 },
              { name: "right_side", offset: 23, size: 1, type: "u8", count: 1 },
              { name: "left_side", offset: 24, size: 1, type: "u8", count: 1 },
              { name: "centre", offset: 25, size: 1, type: "u8", count: 1 },
              { name: "free_role", offset: 26, size: 1, type: "u8", count: 1 },
              { name: "acceleration", offset: 27, size: 1, type: "u8", count: 1 },
              { name: "aggression", offset: 28, size: 1, type: "u8", count: 1 },
              { name: "agility", offset: 29, size: 1, type: "u8", count: 1 },
              { name: "anticipation", offset: 30, size: 1, type: "u8", count: 1 },
              { name: "balance", offset: 31, size: 1, type: "u8", count: 1 },
              { name: "bravery", offset: 32, size: 1, type: "u8", count: 1 },
              { name: "consistency", offset: 33, size: 1, type: "u8", count: 1 },
              { name: "corners", offset: 34, size: 1, type: "u8", count: 1 },
              { name: "crossing", offset: 35, size: 1, type: "u8", count: 1 },
              { name: "decisions", offset: 36, size: 1, type: "u8", count: 1 },
              { name: "dirtiness", offset: 37, size: 1, type: "u8", count: 1 },
              { name: "dribbling", offset: 38, size: 1, type: "u8", count: 1 },
              { name: "finishing", offset: 39, size: 1, type: "u8", count: 1 },
              { name: "flair", offset: 40, size: 1, type: "u8", count: 1 },
              { name: "free_kicks", offset: 41, size: 1, type: "u8", count: 1 },
              { name: "handling", offset: 42, size: 1, type: "u8", count: 1 },
              { name: "heading", offset: 43, size: 1, type: "u8", count: 1 },
              { name: "important_matches", offset: 44, size: 1, type: "u8", count: 1 },
              { name: "injury_proneness", offset: 45, size: 1, type: "u8", count: 1 },
              { name: "jumping", offset: 46, size: 1, type: "u8", count: 1 },
              { name: "leadership", offset: 47, size: 1, type: "u8", count: 1 },
              { name: "left_foot", offset: 48, size: 1, type: "u8", count: 1 },
              { name: "long_shots", offset: 49, size: 1, type: "u8", count: 1 },
              { name: "marking", offset: 50, size: 1, type: "u8", count: 1 },
              { name: "movement", offset: 51, size: 1, type: "u8", count: 1 },
              { name: "natural_fitness", offset: 52, size: 1, type: "u8", count: 1 },
              { name: "one_on_ones", offset: 53, size: 1, type: "u8", count: 1 },
              { name: "pace", offset: 54, size: 1, type: "u8", count: 1 },
              { name: "passing", offset: 55, size: 1, type: "u8", count: 1 },
              { name: "penalties", offset: 56, size: 1, type: "u8", count: 1 },
              { name: "positioning", offset: 57, size: 1, type: "u8", count: 1 },
              { name: "reflexes", offset: 58, size: 1, type: "u8", count: 1 },
              { name: "right_foot", offset: 59, size: 1, type: "u8", count: 1 },
              { name: "stamina", offset: 60, size: 1, type: "u8", count: 1 },
              { name: "strength", offset: 61, size: 1, type: "u8", count: 1 },
              { name: "tackling", offset: 62, size: 1, type: "u8", count: 1 },
              { name: "teamwork", offset: 63, size: 1, type: "u8", count: 1 },
              { name: "technique", offset: 64, size: 1, type: "u8", count: 1 },
              { name: "throw_ins", offset: 65, size: 1, type: "u8", count: 1 },
              { name: "versatility", offset: 66, size: 1, type: "u8", count: 1 },
              { name: "vision", offset: 67, size: 1, type: "u8", count: 1 },
              { name: "work_rate", offset: 68, size: 1, type: "u8", count: 1 },
              { name: "unknown_45", offset: 69, size: 1, type: "u8", count: 1 }
            ]
          },
          staff_comp: {
            size: 101,
            fields: [
              { name: "id", offset: 0, size: 4, type: "s32", count: 1 },
              { name: "name", offset: 4, size: 51, type: "text", count: 1 },
              { name: "unknown_37", offset: 55, size: 28, type: "u8", count: 28 },
              { name: "continent", offset: 83, size: 4, type: "link", count: 1, target: "continent" },
              { name: "nation", offset: 87, size: 4, type: "link", count: 1, target: "nation" },
              { name: "colours", offset: 91, size: 8, type: "link", count: 2, target: "colour" },
              { name: "unknown_63", offset: 99, size: 2, type: "u8", count: 2 }
            ]
          },
          club_comp: {
            size: 107,
            fields: [
              { name: "id", offset: 0, size: 4, type: "s32", count: 1 },
              { name: "name", offset: 4, size: 51, type: "text", count: 1 },
              { name: "unknown_37", offset: 55, size: 1, type: "u8", count: 1 },
              { name: "short_name", offset: 56, size: 26, type: "text", count: 1 },
              { name: "unknown_52", offset: 82, size: 1, type: "u8", count: 1 },
              { name: "b53", offset: 83, size: 1, type: "u8", count: 1 },
              { name: "unknown_54", offset: 84, size: 3, type: "u8", count: 3 },
              { name: "b57", offset: 87, size: 1, type: "u8", count: 1 },
              { name: "b58", offset: 88, size: 1, type: "u8", count: 1 },
              { name: "continent", offset: 89, size: 4, type: "link", count: 1, target: "continent" },
              { name: "nation", offset: 93, size: 4, type: "link", count: 1, target: "nation" },
              { name: "colours", offset: 97, size: 8, type: "link", count: 2, target: "colour" },
              { name: "level", offset: 105, size: 2, type: "s16", count: 1 }
            ]
          },
          name: {
            size: 60,
            fields: [
              { name: "name", offset: 0, size: 51, type: "text", count: 1 },
              { name: "id", offset: 51, size: 4, type: "s32", count: 1 },
              { name: "nation_id", offset: 55, size: 4, type: "s32", count: 1 },
              { name: "count", offset: 59, size: 1, type: "u8", count: 1 }
            ]
          },
          staff_history: {
            size: 17,
            fields: [
              { name: "id", offset: 0, size: 4, type: "s32", count: 1 },
              { name: "staff", offset: 4, size: 4, type: "link", count: 1, target: "staff" },
              { name: "unknown_08", offset: 8, size: 2, type: "u8", count: 2 },
              { name: "club", offset: 10, size: 4, type: "link", count: 1, target: "club" },
              { name: "unknown_0e", offset: 14, size: 3, type: "u8", count: 3 }
            ]
          },
          staff_comp_history: {
            size: 58,
            fields: [
              { name: "id", offset: 0, size: 4, type: "s32", count: 1 },
              { name: "unknown_04", offset: 4, size: 54, type: "u8", count: 54 }
            ]
          },
          comp_history: {
            size: 26,
            fields: [
              { name: "id", offset: 0, size: 4, type: "s32", count: 1 },
              { name: "comp", offset: 4, size: 4, type: "link", count: 1, target: "club_comp" },
              { name: "unknown_08", offset: 8, size: 2, type: "u8", count: 2 },
              { name: "clubs", offset: 10, size: 16, type: "link", count: 4, target: "club" }
            ]
          },
          city: {
            size: 56,
            fields: [
              { name: "id", offset: 0, size: 4, type: "s32", count: 1 },
              { name: "name", offset: 4, size: 26, type: "text", count: 1 },
              { name: "unknown_1e", offset: 30, size: 1, type: "u8", count: 1 },
              { name: "nation", offset: 31, size: 4, type: "link", count: 1, target: "nation" },
              { name: "unknown_23", offset: 35, size: 21, type: "u8", count: 21 }
            ]
          },
          preferences: {
            size: 52,
            fields: [
              { name: "id", offset: 0, size: 4, type: "s32", count: 1 },
              { name: "clubs", offset: 4, size: 24, type: "link", count: 6, target: "club" },
              { name: "staff", offset: 28, size: 24, type: "link", count: 6, target: "staff" }
            ]
          },
          finance: {
            size: 359,
            fields: [
              { name: "balance", offset: 0, size: 8, type: "s64", count: 1 },
              { name: "club", offset: 8, size: 4, type: "link", count: 1, target: "club" },
              { name: "weekly_wage_bill", offset: 12, size: 4, type: "s32", count: 1 },
              { name: "highest_wage", offset: 16, size: 4, type: "s32", count: 1 },
              { name: "max_wage_floor", offset: 20, size: 4, type: "s32", count: 1 },
              { name: "season_tickets_sold", offset: 24, size: 4, type: "s32", count: 1 },
              { name: "unknown_1c", offset: 28, size: 4, type: "u32", count: 1 },
              { name: "last_month_players_bought", offset: 32, size: 8, type: "s64", count: 1 },
              { name: "last_month_players_sold", offset: 40, size: 8, type: "s64", count: 1 },
              { name: "last_month_other_costs", offset: 48, size: 4, type: "s32", count: 1 },
              { name: "last_month_interest_paid", offset: 52, size: 4, type: "s32", count: 1 },
              { name: "last_month_league_fines", offset: 56, size: 4, type: "s32", count: 1 },
              { name: "last_month_ground_maintenance", offset: 60, size: 4, type: "s32", count: 1 },
              { name: "last_month_wages", offset: 64, size: 4, type: "s32", count: 1 },
              { name: "last_month_dividends", offset: 68, size: 4, type: "s32", count: 1 },
              { name: "last_month_bonuses", offset: 72, size: 4, type: "s32", count: 1 },
              { name: "last_month_signing_on_fees", offset: 76, size: 4, type: "s32", count: 1 },
              { name: "last_month_gate_receipts", offset: 80, size: 4, type: "s32", count: 1 },
              { name: "last_month_other_income", offset: 84, size: 4, type: "s32", count: 1 },
              { name: "last_month_prize_money", offset: 88, size: 4, type: "s32", count: 1 },
              { name: "last_month_season_tickets", offset: 92, size: 4, type: "s32", count: 1 },
              { name: "last_month_interest_received", offset: 96, size: 4, type: "s32", count: 1 },
              { name: "last_month_investments", offset: 100, size: 4, type: "s32", count: 1 },
              { name: "last_month_tv_revenue", offset: 104, size: 4, type: "s32", count: 1 },
              { name: "last_month_merchandising", offset: 108, size: 4, type: "s32", count: 1 },
              { name: "this_month_players_bought", offset: 112, size: 8, type: "s64", count: 1 },
              { name: "this_month_players_sold", offset: 120, size: 8, type: "s64", count: 1 },
              { name: "this_month_other_costs", offset: 128, size: 4, type: "s32", count: 1 },
              { name: "this_month_interest_paid", offset: 132, size: 4, type: "s32", count: 1 },
              { name: "this_month_league_fines", offset: 136, size: 4, type: "s32", count: 1 },
              { name: "this_month_ground_maintenance", offset: 140, size: 4, type: "s32", count: 1 },
              { name: "this_month_wages", offset: 144, size: 4, type: "s32", count: 1 },
              { name: "this_month_dividends", offset: 148, size: 4, type: "s32", count: 1 },
              { name: "this_month_bonuses", offset: 152, size: 4, type: "s32", count: 1 },
              { name: "this_month_signing_on_fees", offset: 156, size: 4, type: "s32", count: 1 },
              { name: "this_month_gate_receipts", offset: 160, size: 4, type: "s32", count: 1 },
              { name: "this_month_other_income", offset: 164, size: 4, type: "s32", count: 1 },
              { name: "this_month_prize_money", offset: 168, size: 4, type: "s32", count: 1 },
              { name: "this_month_season_tickets", offset: 172, size: 4, type: "s32", count: 1 },
              { name: "this_month_interest_received", offset: 176, size: 4, type: "s32", count: 1 },
              { name: "this_month_investments", offset: 180, size: 4, type: "s32", count: 1 },
              { name: "this_month_tv_revenue", offset: 184, size: 4, type: "s32", count: 1 },
              { name: "this_month_merchandising", offset: 188, size: 4, type: "s32", count: 1 },
              { name: "last_season_players_bought", offset: 192, size: 8, type: "s64", count: 1 },
              { name: "last_season_players_sold", offset: 200, size: 8, type: "s64", count: 1 },
              { name: "last_season_other_costs", offset: 208, size: 4, type: "s32", count: 1 },
              { name: "last_season_interest_paid", offset: 212, size: 4, type: "s32", count: 1 },
              { name: "last_season_league_fines", offset: 216, size: 4, type: "s32", count: 1 },
              { name: "last_season_ground_maintenance", offset: 220, size: 4, type: "s32", count: 1 },
              { name: "last_season_wages", offset: 224, size: 4, type: "s32", count: 1 },
              { name: "last_season_dividends", offset: 228, size: 4, type: "s32", count: 1 },
              { name: "last_season_bonuses", offset: 232, size: 4, type: "s32", count: 1 },
              { name: "last_season_signing_on_fees", offset: 236, size: 4, type: "s32", count: 1 },
              { name: "last_season_gate_receipts", offset: 240, size: 4, type: "s32", count: 1 },
              { name: "last_season_other_income", offset: 244, size: 4, type: "s32", count: 1 },
              { name: "last_season_prize_money", offset: 248, size: 4, type: "s32", count: 1 },
              { name: "last_season_season_tickets", offset: 252, size: 4, type: "s32", count: 1 },
              { name: "last_season_interest_received", offset: 256, size: 4, type: "s32", count: 1 },
              { name: "last_season_investments", offset: 260, size: 4, type: "s32", count: 1 },
              { name: "last_season_tv_revenue", offset: 264, size: 4, type: "s32", count: 1 },
              { name: "last_season_merchandising", offset: 268, size: 4, type: "s32", count: 1 },
              { name: "this_season_players_bought", offset: 272, size: 8, type: "s64", count: 1 },
              { name: "this_season_players_sold", offset: 280, size: 8, type: "s64", count: 1 },
              { name: "this_season_other_costs", offset: 288, size: 4, type: "s32", count: 1 },
              { name: "this_season_interest_paid", offset: 292, size: 4, type: "s32", count: 1 },
              { name: "this_season_league_fines", offset: 296, size: 4, type: "s32", count: 1 },
              { name: "this_season_ground_maintenance", offset: 300, size: 4, type: "s32", count: 1 },
              { name: "this_season_wages", offset: 304, size: 4, type: "s32", count: 1 },
              { name: "this_season_dividends", offset: 308, size: 4, type: "s32", count: 1 },
              { name: "this_season_bonuses", offset: 312, size: 4, type: "s32", count: 1 },
              { name: "this_season_signing_on_fees", offset: 316, size: 4, type: "s32", count: 1 },
              { name: "this_season_gate_receipts", offset: 320, size: 4, type: "s32", count: 1 },
              { name: "this_season_other_income", offset: 324, size: 4, type: "s32", count: 1 },
              { name: "this_season_prize_money", offset: 328, size: 4, type: "s32", count: 1 },
              { name: "this_season_season_tickets", offset: 332, size: 4, type: "s32", count: 1 },
              { name: "this_season_interest_received", offset: 336, size: 4, type: "s32", count: 1 },
              { name: "this_season_investments", offset: 340, size: 4, type: "s32", count: 1 },
              { name: "this_season_tv_revenue", offset: 344, size: 4, type: "s32", count: 1 },
              { name: "this_season_merchandising", offset: 348, size: 4, type: "s32", count: 1 },
              { name: "season_ticket_ratio", offset: 352, size: 4, type: "f32", count: 1 },
              { name: "season_ticket_sale_step", offset: 356, size: 1, type: "s8", count: 1 },
              { name: "crisis_state", offset: 357, size: 1, type: "u8", count: 1 },
              { name: "finance_pressure", offset: 358, size: 1, type: "s8", count: 1 }
            ]
          },
          contract: {
            size: 80,
            note: "staff -1: a free slot, its other bytes are old. type_and_flags: bits 0 to 5 the type (1 rolling, 2 normal, 3 expired, 4 free, 5 trial, 6 loan), bit 6 reserves, bit 7 part-time. A loan is a second contract of the same staff. Each clause byte: 0 none, 1 in the contract, 2 triggered; release_clause_fee is the fee of the clause that is set. transfer_status: bit 0 transfer listed, bit 1 loan listed, bit 3 listed at his own request. squad_status_and_fluency: high 4 bits the squad status (0 none, 1 key, 2 first team, 3 rotation, 4 backup, 5 prospect, 6 youngster, 7 not needed), low 4 bits the fluency 0 to 10 in the club nation's language. Bonus -1: none. Money is in pounds a week for wage",
            fields: [
              { name: "staff", offset: 0, size: 4, type: "link", count: 1, target: "staff" },
              { name: "club", offset: 4, size: 4, type: "link", count: 1, target: "club" },
              { name: "signing_on_fee", offset: 8, size: 4, type: "s32", count: 1 },
              { name: "wage", offset: 12, size: 4, type: "s32", count: 1 },
              { name: "goal_bonus", offset: 16, size: 4, type: "s32", count: 1 },
              { name: "assist_bonus", offset: 20, size: 4, type: "s32", count: 1 },
              { name: "clean_sheet_bonus", offset: 24, size: 4, type: "s32", count: 1 },
              { name: "clause_non_promotion", offset: 28, size: 1, type: "u8", count: 1 },
              { name: "clause_minimum_fee", offset: 29, size: 1, type: "u8", count: 1 },
              { name: "clause_non_playing", offset: 30, size: 1, type: "u8", count: 1 },
              { name: "clause_relegation", offset: 31, size: 1, type: "u8", count: 1 },
              { name: "clause_manager_job", offset: 32, size: 1, type: "u8", count: 1 },
              { name: "release_clause_fee", offset: 33, size: 4, type: "s32", count: 1 },
              { name: "start_date", offset: 37, size: 8, type: "date", count: 1 },
              { name: "end_date", offset: 45, size: 8, type: "date", count: 1 },
              { name: "type_and_flags", offset: 53, size: 1, type: "u8", count: 1 },
              { name: "unknown_36", offset: 54, size: 4, type: "s32", count: 1 },
              { name: "unknown_3a", offset: 58, size: 1, type: "s8", count: 1 },
              { name: "unknown_3b", offset: 59, size: 2, type: "u16", count: 1 },
              { name: "unknown_3d", offset: 61, size: 1, type: "s8", count: 1 },
              { name: "unknown_3e", offset: 62, size: 1, type: "u8", count: 1 },
              { name: "unknown_3f", offset: 63, size: 1, type: "u8", count: 1 },
              { name: "event_flags", offset: 64, size: 4, type: "u32", count: 1 },
              { name: "happiness", offset: 68, size: 1, type: "s8", count: 1 },
              { name: "grievance_flags", offset: 69, size: 4, type: "u32", count: 1 },
              { name: "leaving_on_free", offset: 73, size: 1, type: "u8", count: 1 },
              { name: "unknown_4a", offset: 74, size: 4, type: "s32", count: 1 },
              { name: "transfer_status", offset: 78, size: 1, type: "u8", count: 1 },
              { name: "squad_status_and_fluency", offset: 79, size: 1, type: "u8", count: 1 }
            ]
          },
          squad_status_offer: {
            size: 21,
            fields: [
              { name: "player", offset: 0, size: 4, type: "link", count: 1, target: "staff" },
              { name: "club", offset: 4, size: 4, type: "link", count: 1, target: "club" },
              { name: "manager", offset: 8, size: 4, type: "link", count: 1, target: "staff" },
              { name: "date", offset: 12, size: 8, type: "date", count: 1 },
              { name: "promised_squad_status", offset: 20, size: 1, type: "s8", count: 1 }
            ]
          },
          decision_date: {
            size: 14,
            fields: [
              { name: "staff", offset: 0, size: 4, type: "link", count: 1, target: "staff" },
              { name: "date", offset: 4, size: 8, type: "date", count: 1 },
              { name: "time_slice", offset: 12, size: 1, type: "s8", count: 1 },
              { name: "type", offset: 13, size: 1, type: "u8", count: 1 }
            ]
          },
          contract_offer: {
            size: 111,
            note: "bytes 0 to 79 are a contract, its club the club that offers. state: 0 pending, 2 agreed",
            fields: [
              { name: "staff", offset: 0, size: 4, type: "link", count: 1, target: "staff" },
              { name: "club", offset: 4, size: 4, type: "link", count: 1, target: "club" },
              { name: "signing_on_fee", offset: 8, size: 4, type: "s32", count: 1 },
              { name: "wage", offset: 12, size: 4, type: "s32", count: 1 },
              { name: "goal_bonus", offset: 16, size: 4, type: "s32", count: 1 },
              { name: "assist_bonus", offset: 20, size: 4, type: "s32", count: 1 },
              { name: "clean_sheet_bonus", offset: 24, size: 4, type: "s32", count: 1 },
              { name: "clause_non_promotion", offset: 28, size: 1, type: "u8", count: 1 },
              { name: "clause_minimum_fee", offset: 29, size: 1, type: "u8", count: 1 },
              { name: "clause_non_playing", offset: 30, size: 1, type: "u8", count: 1 },
              { name: "clause_relegation", offset: 31, size: 1, type: "u8", count: 1 },
              { name: "clause_manager_job", offset: 32, size: 1, type: "u8", count: 1 },
              { name: "release_clause_fee", offset: 33, size: 4, type: "s32", count: 1 },
              { name: "start_date", offset: 37, size: 8, type: "date", count: 1 },
              { name: "end_date", offset: 45, size: 8, type: "date", count: 1 },
              { name: "type_and_flags", offset: 53, size: 1, type: "u8", count: 1 },
              { name: "unknown_36", offset: 54, size: 4, type: "s32", count: 1 },
              { name: "unknown_3a", offset: 58, size: 1, type: "s8", count: 1 },
              { name: "unknown_3b", offset: 59, size: 2, type: "u16", count: 1 },
              { name: "unknown_3d", offset: 61, size: 1, type: "s8", count: 1 },
              { name: "unknown_3e", offset: 62, size: 1, type: "u8", count: 1 },
              { name: "unknown_3f", offset: 63, size: 1, type: "u8", count: 1 },
              { name: "event_flags", offset: 64, size: 4, type: "u32", count: 1 },
              { name: "happiness", offset: 68, size: 1, type: "s8", count: 1 },
              { name: "grievance_flags", offset: 69, size: 4, type: "u32", count: 1 },
              { name: "leaving_on_free", offset: 73, size: 1, type: "u8", count: 1 },
              { name: "unknown_4a", offset: 74, size: 4, type: "s32", count: 1 },
              { name: "transfer_status", offset: 78, size: 1, type: "u8", count: 1 },
              { name: "squad_status_and_fluency", offset: 79, size: 1, type: "u8", count: 1 },
              { name: "state", offset: 80, size: 1, type: "u8", count: 1 },
              { name: "offer_date", offset: 81, size: 8, type: "date", count: 1 },
              { name: "transfer_slot", offset: 89, size: 4, type: "s32", count: 1 },
              { name: "unknown_5d", offset: 93, size: 4, type: "s32", count: 1 },
              { name: "job", offset: 97, size: 1, type: "u8", count: 1 },
              { name: "unknown_62", offset: 98, size: 1, type: "u8", count: 1 },
              { name: "unknown_63", offset: 99, size: 4, type: "s32", count: 1 },
              { name: "unknown_67", offset: 103, size: 4, type: "s32", count: 1 },
              { name: "unknown_6b", offset: 107, size: 4, type: "s32", count: 1 }
            ]
          },
          player_search: {
            size: 498,
            note: "scout_first_name to scout_born are old bytes when scout is -1. unknown_1c2 is old bytes in a new game. results_count must not pass results_capacity: the load makes room for results_capacity results and reads results_count (0x7b1e68, 0x7b1f24), and a capacity of 0 or less makes it skip the results that the save wrote. The game grows the capacity by 250 (0x7af939)",
            fields: [
              { name: "manager", offset: 0, size: 4, type: "link", count: 1, target: "staff" },
              { name: "slot", offset: 4, size: 1, type: "u8", count: 1 },
              { name: "magic", offset: 5, size: 4, type: "u32", count: 1 },
              { name: "file_version", offset: 9, size: 1, type: "u8", count: 1 },
              { name: "list_type", offset: 10, size: 1, type: "u8", count: 1 },
              { name: "title", offset: 11, size: 101, type: "text", count: 1 },
              { name: "owner_name", offset: 112, size: 201, type: "text", count: 1 },
              { name: "lock_password", offset: 313, size: 51, type: "text", count: 1 },
              { name: "game_seed", offset: 364, size: 4, type: "u32", count: 1 },
              { name: "scout_first_name", offset: 368, size: 4, type: "link", count: 1, target: "first_name" },
              { name: "scout_second_name", offset: 372, size: 4, type: "link", count: 1, target: "second_name" },
              { name: "scout_common_name", offset: 376, size: 4, type: "link", count: 1, target: "common_name" },
              { name: "scout", offset: 380, size: 4, type: "link", count: 1, target: "staff" },
              { name: "scout_born", offset: 384, size: 8, type: "date", count: 1 },
              { name: "assigned_club", offset: 392, size: 4, type: "link", count: 1, target: "club" },
              { name: "assigned_nation", offset: 396, size: 4, type: "link", count: 1, target: "nation" },
              { name: "assigned_region", offset: 400, size: 1, type: "s8", count: 1 },
              { name: "assigned_comp", offset: 401, size: 4, type: "s32", count: 1 },
              { name: "youth_search", offset: 405, size: 4, type: "s32", count: 1 },
              { name: "next_opposition", offset: 409, size: 4, type: "s32", count: 1 },
              { name: "unknown_19d", offset: 413, size: 4, type: "s32", count: 1 },
              { name: "unknown_1a1", offset: 417, size: 8, type: "date", count: 1 },
              { name: "assignment_start", offset: 425, size: 8, type: "date", count: 1 },
              { name: "unknown_1b1", offset: 433, size: 1, type: "u8", count: 1 },
              { name: "unknown_1b2", offset: 434, size: 8, type: "date", count: 1 },
              { name: "unknown_1ba", offset: 442, size: 8, type: "date", count: 1 },
              { name: "unknown_1c2", offset: 450, size: 40, type: "s32", count: 10 },
              { name: "results_capacity", offset: 490, size: 4, type: "s32", count: 1 },
              { name: "results_count", offset: 494, size: 4, type: "s32", count: 1 }
            ]
          },
          search_result: {
            size: 45,
            note: "a player of a list: the staff row and the name rows and birth date of that staff record. flags: bit 0 removed, bit 1 own squad. note_rating 255: no note",
            fields: [
              { name: "first_name", offset: 0, size: 4, type: "link", count: 1, target: "first_name" },
              { name: "second_name", offset: 4, size: 4, type: "link", count: 1, target: "second_name" },
              { name: "common_name", offset: 8, size: 4, type: "link", count: 1, target: "common_name" },
              { name: "staff", offset: 12, size: 4, type: "link", count: 1, target: "staff" },
              { name: "born", offset: 16, size: 8, type: "date", count: 1 },
              { name: "date_added", offset: 24, size: 8, type: "date", count: 1 },
              { name: "flags", offset: 32, size: 1, type: "u8", count: 1 },
              { name: "current_rating", offset: 33, size: 4, type: "s32", count: 1 },
              { name: "potential_rating", offset: 37, size: 4, type: "s32", count: 1 },
              { name: "unknown_29", offset: 41, size: 1, type: "u8", count: 1 },
              { name: "unknown_2a", offset: 42, size: 1, type: "u8", count: 1 },
              { name: "unknown_2b", offset: 43, size: 1, type: "u8", count: 1 },
              { name: "note_rating", offset: 44, size: 1, type: "u8", count: 1 }
            ]
          },
          player_search_tail: {
            size: 182,
            fields: [
              { name: "filters", offset: 0, size: 153, type: "u8", count: 153 },
              { name: "unknown_99", offset: 153, size: 17, type: "u8", count: 17 },
              { name: "results_cache_dirty", offset: 170, size: 4, type: "s32", count: 1 },
              { name: "locked", offset: 174, size: 4, type: "s32", count: 1 },
              { name: "unknown_b2", offset: 178, size: 4, type: "s32", count: 1 }
            ]
          },
          scout_club_table: {
            size: 4,
            fields: [
              { name: "unknown_0", offset: 0, size: 4, type: "u32", count: 1 }
            ]
          },
          scout_club_slot: {
            size: 418,
            fields: [
              { name: "staff", offset: 0, size: 4, type: "link", count: 1, target: "staff" },
              { name: "unknown_4", offset: 4, size: 414, type: "u8", count: 414 }
            ]
          },
          scout_request: {
            size: 17,
            fields: [
              { name: "club", offset: 0, size: 4, type: "link", count: 1, target: "club" },
              { name: "player", offset: 4, size: 4, type: "link", count: 1, target: "staff" },
              { name: "last_report", offset: 8, size: 8, type: "date", count: 1 },
              { name: "report_count", offset: 16, size: 1, type: "u8", count: 1 }
            ]
          },
          selected_lists: {
            size: 16,
            fields: [
              { name: "selected_list", offset: 0, size: 16, type: "u8", count: 16 }
            ]
          },
          nation_names_1: {
            size: 290,
            note: "the record nation with names for some of its unknown bytes (named_records)",
            fields: [
              { name: "id", offset: 0, size: 4, type: "s32", count: 1 },
              { name: "name", offset: 4, size: 51, type: "text", count: 1 },
              { name: "unknown_037", offset: 55, size: 1, type: "u8", count: 1 },
              { name: "second_name", offset: 56, size: 26, type: "text", count: 1 },
              { name: "unknown_052", offset: 82, size: 1, type: "u8", count: 1 },
              { name: "code", offset: 83, size: 4, type: "text", count: 1 },
              { name: "nationality", offset: 87, size: 26, type: "text", count: 1 },
              { name: "continent", offset: 113, size: 4, type: "link", count: 1, target: "continent" },
              { name: "sub_region", offset: 117, size: 1, type: "s8", count: 1, note: "an area number, 1 to 24 in the data (0 for old nations): 6 Caribbean, 7 Central America (the CONCACAF entrants of 0x916250), 24 Spain; friendlies, tours and scouts compare it (0x5c4cb0, 0x83f3a0)" },
              { name: "region", offset: 118, size: 1, type: "s8", count: 1, note: "0 to 14, the region names of 0x616f20 (14 UK & Ireland)" },
              { name: "language_1", offset: 119, size: 1, type: "s8", count: 1, note: "a language number (0x7c6830)" },
              { name: "language_2", offset: 120, size: 1, type: "s8", count: 1 },
              { name: "language_3", offset: 121, size: 1, type: "s8", count: 1 },
              { name: "city", offset: 122, size: 4, type: "link", count: 1, target: "city" },
              { name: "state_of_development", offset: 126, size: 1, type: "s8", count: 1, note: "1 developed, 2 developing, 3 poor, 0 not set (player value 0x4d0c60)" },
              { name: "eu_membership", offset: 127, size: 1, type: "s8", count: 1, note: "2: EU or EEA for the game, its people are EU nationals for the non-EU rules and work permits (0x53d740); 1: not; 0: not set. Andorra, San Marino and the Faroe Islands hold 2 in the data. 0x53d740 also counts Switzerland as EU by its id, whatever this byte holds" },
              { name: "stadium", offset: 128, size: 4, type: "link", count: 1, target: "stadium" },
              { name: "game_importance", offset: 132, size: 1, type: "s8", count: 1, note: "1 for the top nations to 4 for minor ones in the data, 0 not set; the code only sends tours to nations below 3 (0x5c4680)" },
              { name: "league_standard", offset: 133, size: 1, type: "s8", count: 1, note: "1 to 20, 0 not set (player value 0x4d0c60)" },
              { name: "number_of_clubs", offset: 134, size: 2, type: "s16", count: 1, note: "the clubs of the nation in the database" },
              { name: "number_of_staff", offset: 136, size: 4, type: "s32", count: 1, note: "the staff of the nation in the database" },
              { name: "unknown_08c", offset: 140, size: 2, type: "u8", count: 2 },
              { name: "reputation", offset: 142, size: 2, type: "s16", count: 1, note: "0 to 10000" },
              { name: "colours", offset: 144, size: 24, type: "link", count: 6, target: "colour" },
              { name: "fifa_ranking_points", offset: 168, size: 8, type: "f64", count: 1, note: "the points at the start (0x5d5f20 copies them into fifa_points_past at the first update)" },
              { name: "fifa_points_past", offset: 176, size: 40, type: "f64", count: 5, note: "the five past years, oldest first (0x5d5f20); 0 in the data" },
              { name: "fifa_points_this_year", offset: 216, size: 8, type: "f64", count: 1, note: "0 in the data" },
              { name: "uefa_coefficients", offset: 224, size: 48, type: "f64", count: 6, note: "six seasons, oldest first, the last the season just played: the ranking and the UEFA Coefficients screen use the sum of the first five (0x903b50, 0x49c740), and at the end of a season 0x903b50 moves them down one and writes the new season last" },
              { name: "rivals", offset: 272, size: 12, type: "link", count: 3, target: "nation" },
              { name: "league_flags", offset: 284, size: 1, type: "u8", count: 1 },
              { name: "unknown_11d_4", offset: 285, size: 4, type: "u8", count: 4 },
              { name: "fifa_matches_this_year", offset: 289, size: 1, type: "s8", count: 1, note: "0 in the data (0x5d5f20)" }
            ]
          },
          stadium_names_1: {
            size: 78,
            note: "the record stadium with names for some of its unknown bytes (named_records). stadium_48 is the nearby stadium: League::draw_team_order (0x687151) keeps two clubs whose stadiums point at each other from both playing at home on one day",
            fields: [
              { name: "id", offset: 0, size: 4, type: "s32", count: 1 },
              { name: "name", offset: 4, size: 51, type: "text", count: 1 },
              { name: "name_gender", offset: 55, size: 1, type: "s8", count: 1, note: "the grammar of the name in other languages (0x49db00); -1 in the data" },
              { name: "city", offset: 56, size: 4, type: "link", count: 1, target: "city" },
              { name: "capacity", offset: 60, size: 4, type: "s32", count: 1, note: "the capacity on the club's Finances & Info screen (0x4612e6)" },
              { name: "seating_capacity", offset: 64, size: 4, type: "s32", count: 1, note: "all seater on that screen when it equals capacity" },
              { name: "expansion_capacity", offset: 68, size: 4, type: "s32", count: 1, note: "the capacity the club may grow the stadium to (0x59cfa0)" },
              { name: "stadium_48", offset: 72, size: 4, type: "link", count: 1, target: "stadium" },
              { name: "retractable_roof", offset: 76, size: 1, type: "u8", count: 1, note: "not 0: with retractable roof on that screen" },
              { name: "under_soil_heating", offset: 77, size: 1, type: "u8", count: 1, note: "not 0: with under-soil heating on that screen" }
            ]
          },
          official_names_1: {
            size: 43,
            note: "the record official with names for some of its unknown bytes (named_records)",
            fields: [
              { name: "id", offset: 0, size: 4, type: "s32", count: 1 },
              { name: "first_name", offset: 4, size: 4, type: "link", count: 1, target: "first_name" },
              { name: "second_name", offset: 8, size: 4, type: "link", count: 1, target: "second_name" },
              { name: "date_of_birth", offset: 12, size: 8, type: "date", count: 1, note: "the game retires officials from 41, all at 46 (0x79cee0)" },
              { name: "unknown_14", offset: 20, size: 2, type: "u8", count: 2 },
              { name: "nation", offset: 22, size: 4, type: "link", count: 1, target: "nation" },
              { name: "city", offset: 26, size: 4, type: "link", count: 1, target: "city" },
              { name: "current_ability", offset: 30, size: 2, type: "s16", count: 1, note: "1 to 200 (0x6e9470, 0x79caa0)" },
              { name: "potential_ability", offset: 32, size: 2, type: "s16", count: 1, note: "1 to 200 (0x79caa0)" },
              { name: "reputation", offset: 34, size: 2, type: "s16", count: 1, note: "1 to 200; leagues pick officials by it (0x79d480)" },
              { name: "allowing_flow", offset: 36, size: 1, type: "s8", count: 1, note: "1 to 20 (0x6e9820)" },
              { name: "discipline", offset: 37, size: 1, type: "s8", count: 1, note: "1 to 20: Harshness on the Official Stats screen is Harsh from 19, Strict from 13, Fair from 6, else Lenient (0x79b6f3)" },
              { name: "unknown_26", offset: 38, size: 2, type: "u8", count: 2 },
              { name: "refereeing", offset: 40, size: 1, type: "s8", count: 1, note: "1 to 20 (0x6e9540)" },
              { name: "running_line", offset: 41, size: 1, type: "s8", count: 1, note: "1 to 20 (0x6ea7e4)" },
              { name: "unknown_2a", offset: 42, size: 1, type: "u8", count: 1 }
            ]
          },
          staff_history_names_1: {
            size: 17,
            note: "the record staff_history with names for some of its unknown bytes (named_records). a row of a career: the staff, the season, the club and the league numbers, as the player's History screen shows them (0x7bfd50)",
            fields: [
              { name: "id", offset: 0, size: 4, type: "s32", count: 1 },
              { name: "staff", offset: 4, size: 4, type: "link", count: 1, target: "staff" },
              { name: "year", offset: 8, size: 2, type: "s16", count: 1, note: "the year the season starts: 2000 is 2000/01 on the player's History screen (0x7bfd50 reads it as s16 and keeps the rows before the game's start year)" },
              { name: "club", offset: 10, size: 4, type: "link", count: 1, target: "club" },
              { name: "on_loan", offset: 14, size: 1, type: "u8", count: 1, note: "not 0: the History screen shows Loan on the row (0x7bfd50); the data holds 0 or 255" },
              { name: "apps", offset: 15, size: 1, type: "u8", count: 1, note: "league appearances (Apps on the History screen; 0x7bfd50 sums them per club)" },
              { name: "goals", offset: 16, size: 1, type: "u8", count: 1, note: "league goals (Gls on the History screen; 0x7bfd50 clears it when apps is 0)" }
            ]
          },
          staff_comp_history_names_1: {
            size: 58,
            note: "the record staff_comp_history with names for some of its unknown bytes (named_records). the first three places of an award in a year. The game only loads and saves the table and moves the staff ids when it removes staff (0x524d70): no screen shows it. 281 rows of the 3.9.68 data hold large negative values in award, not ids",
            fields: [
              { name: "id", offset: 0, size: 4, type: "s32", count: 1 },
              { name: "award", offset: 4, size: 4, type: "link", count: 1, target: "staff_comp", note: "the award (staff comp) of the row" },
              { name: "year", offset: 8, size: 2, type: "s16", count: 1 },
              { name: "winner_first_name", offset: 10, size: 4, type: "link", count: 1, target: "first_name" },
              { name: "winner_second_name", offset: 14, size: 4, type: "link", count: 1, target: "second_name" },
              { name: "winner", offset: 18, size: 4, type: "link", count: 1, target: "staff" },
              { name: "winner_points", offset: 22, size: 4, type: "s32", count: 1, note: "votes or goals, 0 when the award has none" },
              { name: "runner_up_first_name", offset: 26, size: 4, type: "link", count: 1, target: "first_name" },
              { name: "runner_up_second_name", offset: 30, size: 4, type: "link", count: 1, target: "second_name" },
              { name: "runner_up", offset: 34, size: 4, type: "link", count: 1, target: "staff" },
              { name: "runner_up_points", offset: 38, size: 4, type: "s32", count: 1 },
              { name: "third_first_name", offset: 42, size: 4, type: "link", count: 1, target: "first_name" },
              { name: "third_second_name", offset: 46, size: 4, type: "link", count: 1, target: "second_name" },
              { name: "third", offset: 50, size: 4, type: "link", count: 1, target: "staff" },
              { name: "third_points", offset: 54, size: 4, type: "s32", count: 1 }
            ]
          },
          comp_history_names_1: {
            size: 26,
            note: "the record comp_history with names for some of its unknown bytes (named_records)",
            fields: [
              { name: "id", offset: 0, size: 4, type: "s32", count: 1 },
              { name: "comp", offset: 4, size: 4, type: "link", count: 1, target: "club_comp" },
              { name: "year", offset: 8, size: 2, type: "s16", count: 1, note: "the year on the competition's History screen: for a club competition the year the season ends (2002 is 2001/02), for a nation competition the year of the tournament" },
              { name: "clubs", offset: 10, size: 16, type: "link", count: 4, target: "club" }
            ]
          },
          city_names_1: {
            size: 56,
            note: "the record city with names for some of its unknown bytes (named_records)",
            fields: [
              { name: "id", offset: 0, size: 4, type: "s32", count: 1 },
              { name: "name", offset: 4, size: 26, type: "text", count: 1 },
              { name: "name_gender", offset: 30, size: 1, type: "s8", count: 1, note: "the grammar of the name in other languages; -1 in the data" },
              { name: "nation", offset: 31, size: 4, type: "link", count: 1, target: "nation" },
              { name: "latitude", offset: 35, size: 8, type: "f64", count: 1, note: "degrees (0x53fd40)" },
              { name: "longitude", offset: 43, size: 8, type: "f64", count: 1, note: "degrees (0x53fd40)" },
              { name: "attraction", offset: 51, size: 1, type: "u8", count: 1, note: "0 to 20, how much staff want a job there (0x844780)" },
              { name: "weather_region", offset: 52, size: 4, type: "s32", count: 1, note: "a row of the table of weather.cfg, not a link (0x923010)" }
            ]
          }
        },
        named_records_note: "names for unknown bytes, added within schema version 1: for a record, the named records of the same size, the last one the most complete. Each holds the fields of the record, with unknown fields split into named fields and the bytes still unknown. An app that knows named_records reads the rows of a table with the last named record of its record. A later release adds a named record at the end of a list, which keeps every named field of the one before",
        named_records: {
          nation: ["nation_names_1"],
          stadium: ["stadium_names_1"],
          official: ["official_names_1"],
          staff_history: ["staff_history_names_1"],
          staff_comp_history: ["staff_comp_history_names_1"],
          comp_history: ["comp_history_names_1"],
          city: ["city_names_1"]
        },
        tables: {
          club: {
            database: { record: "club", table_ids: [0, 1] },
            save: { record: "club", parts: ["club.dat", "nat_club.dat"] }
          },
          colour: {
            database: { record: "colour", table_ids: [2] },
            save: { record: "colour", parts: ["colour.dat"] }
          },
          continent: {
            database: { record: "continent", table_ids: [3] },
            save: { record: "continent", parts: ["continent.dat"] }
          },
          nation: {
            database: { record: "nation", table_ids: [4] },
            save: { record: "nation", parts: ["nation.dat"] }
          },
          stadium: {
            database: { record: "stadium", table_ids: [5] },
            save: { record: "stadium", parts: ["stadium.dat"] }
          },
          staff: {
            note: "The database holds the 157-byte staff_file form (format 1), the save the 110-byte staff form that the load makes from it (0x52caa1). Update Team databases hold the staff form itself (format 2, database_formats).",
            database: { record: "staff_file", table_ids: [6] },
            save: { record: "staff", parts: ["staff.dat"] }
          },
          official: {
            database: { record: "official", table_ids: [7] },
            save: { record: "official", parts: ["officials.dat"] }
          },
          non_player: {
            database: { record: "non_player", table_ids: [9] },
            save: { record: "non_player", parts: ["nonplayer.dat"] }
          },
          player: {
            database: { record: "player", table_ids: [10] },
            save: { record: "player", parts: ["player.dat"], ratings: {
              note: "In a save, these attribute bytes are s8 and relative to the current ability (0x538bc0, 0x543540). The game shows each as a rating: x = base + scale (raw_factor raw + a), rating = trunc(clamp((x + square x x) times + add, min, max)). a is the field ability, or ability times scaled_ability when the field's scaled_when holds for the field named in when_field. The game's profile shows 15 of these fields this way (0x543540). One on ones, penalties and throw ins are relative bytes of the same kind that the original never shows: the rule for them is an inference. A database holds the ratings 0 to 20 themselves, 0 for random.",
              type: "s8",
              ability: "current_ability",
              when_field: "goalkeeper",
              base: 10,
              scale: 0.05,
              raw_factor: 2,
              square: 0.1,
              times: 0.3333333333333333,
              add: 0.5,
              min: 1,
              max: 20,
              scaled_ability: 0.1,
              fields: [
                { name: "anticipation" },
                { name: "crossing", scaled_when: { equals: 20 } },
                { name: "decisions" },
                { name: "dribbling", scaled_when: { equals: 20 } },
                { name: "finishing", scaled_when: { equals: 20 } },
                { name: "handling", scaled_when: { below: 15 } },
                { name: "heading" },
                { name: "long_shots" },
                { name: "marking", scaled_when: { equals: 20 } },
                { name: "movement", scaled_when: { equals: 20 } },
                { name: "one_on_ones" },
                { name: "passing" },
                { name: "penalties" },
                { name: "positioning" },
                { name: "reflexes", scaled_when: { below: 15 } },
                { name: "tackling" },
                { name: "throw_ins" },
                { name: "vision", scaled_when: { equals: 20 } }
              ]
            } }
          },
          staff_comp: {
            database: { record: "staff_comp", table_ids: [11] },
            save: { record: "staff_comp", parts: ["staff_comp.dat"] }
          },
          club_comp: {
            note: "In a save, nation_comp.dat holds the nation comps and then the 127 reserve rows.",
            database: { record: "club_comp", table_ids: [12, 16] },
            save: { record: "club_comp", parts: ["club_comp.dat", "nation_comp.dat"] }
          },
          first_name: {
            database: { record: "name", table_ids: [13] },
            save: { record: "name", parts: ["first_names.dat"] }
          },
          second_name: {
            database: { record: "name", table_ids: [14] },
            save: { record: "name", parts: ["second_names.dat"] }
          },
          common_name: {
            database: { record: "name", table_ids: [15] },
            save: { record: "name", parts: ["common_names.dat"] }
          },
          staff_history: {
            database: { record: "staff_history", table_ids: [17] }
          },
          staff_comp_history: {
            database: { record: "staff_comp_history", table_ids: [18] }
          },
          comp_history: {
            database: { record: "comp_history", table_ids: [19, 20] },
            save: { record: "comp_history", parts: ["club_comp_history.dat", "nation_comp_history.dat"] }
          },
          city: {
            database: { record: "city", table_ids: [21] },
            save: { record: "city", parts: ["city.dat"] }
          },
          preferences: {
            note: "With staff in format 1 the load of a database builds it: row n holds preferences_clubs and preferences_staff of staff_file record n (0x52caa1), and staff row n links to it. With staff in format 2 (Update Team databases) the database holds it as table id 22 (read 0x54fc10, called at 0x52c370) and a staff row links to it by its prefs field. A load that finds both a format 1 staff entry and a table id 22 entry stops at an error box (0x52cb21). A save holds the rows in Preferences.dat (read 0x54fc10, write 0x54fd00), and index.dat of the save lists that part as table id 22.",
            database: { record: "preferences", table_ids: [22] },
            save: { record: "preferences", parts: ["Preferences.dat"] }
          },
          finance: {
            note: "Only a save holds it (read 0x59b2a0, write 0x59b3b0). Row n is the finance of club row n. Money is in pounds. In the rows of national teams (nat_club.dat) the game sets only balance, club, weekly_wage_bill, highest_wage and unknown_1c (0x59625d); their other bytes are old.",
            save: { record: "finance", parts: ["finance.dat"], old_bytes: { note: "in a row whose club is a row of the part nat_club.dat of the table club, only fields_set hold values; the other fields hold old bytes (0x59625d)", link: "club", target_part: "nat_club.dat", fields_set: ["balance", "club", "weekly_wage_bill", "highest_wage", "unknown_1c"] } }
          }
        },
        database: {
          note: "index.dat lists the tables: for each, its file, the byte offset of its first record, the count, the table id and the format. Each table id is in at most one entry. The records of a table id have the record layout below when its format is one of those listed. A table's rows are the records of its table ids in the order of the tables above.",
          index_file: "index.dat",
          index_header: { size: 8, fields: [
            { name: "reserve_nation_comps", offset: 0, size: 4, type: "s32", count: 1, note: "above 0: the entry of table id 16 is followed by this many more club_comp records, which go to the reserve rows at the end of the club_comp table (0x52bbd4)" },
            { name: "manager_rows", offset: 4, size: 4, type: "s32", count: 1, note: "the manager rows that the staff table already holds; the load adds 16 less this many (0x52898d)" }
          ] },
          index_entries: 22,
          index_entry: { size: 67, fields: [
            { name: "file", offset: 0, size: 51, type: "text", count: 1 },
            { name: "table_id", offset: 51, size: 4, type: "s32", count: 1 },
            { name: "count", offset: 55, size: 4, type: "s32", count: 1 },
            { name: "offset", offset: 59, size: 4, type: "s32", count: 1 },
            { name: "format", offset: 63, size: 4, type: "s32", count: 1 }
          ] },
          table_ids: [
            { table_id: 0, table: "club", record: "club", formats: [2] },
            { table_id: 1, table: "club", record: "club", formats: [2] },
            { table_id: 2, table: "colour", record: "colour", formats: [1] },
            { table_id: 3, table: "continent", record: "continent", formats: [1] },
            { table_id: 4, table: "nation", record: "nation", formats: [2] },
            { table_id: 5, table: "stadium", record: "stadium", formats: [1] },
            { table_id: 6, table: "staff", record: "staff_file", formats: [1] },
            { table_id: 7, table: "official", record: "official", formats: [1] },
            { table_id: 9, table: "non_player", record: "non_player", formats: [2] },
            { table_id: 10, table: "player", record: "player", formats: [2] },
            { table_id: 11, table: "staff_comp", record: "staff_comp", formats: [2] },
            { table_id: 12, table: "club_comp", record: "club_comp", formats: [2] },
            { table_id: 13, table: "first_name", record: "name", formats: [1] },
            { table_id: 14, table: "second_name", record: "name", formats: [1] },
            { table_id: 15, table: "common_name", record: "name", formats: [1] },
            { table_id: 16, table: "club_comp", record: "club_comp", formats: [2] },
            { table_id: 17, table: "staff_history", record: "staff_history", formats: [1] },
            { table_id: 18, table: "staff_comp_history", record: "staff_comp_history", formats: [1] },
            { table_id: 19, table: "comp_history", record: "comp_history", formats: [1] },
            { table_id: 20, table: "comp_history", record: "comp_history", formats: [1] },
            { table_id: 21, table: "city", record: "city", formats: [1, 2] },
            { table_id: 22, table: "preferences", record: "preferences", formats: [1] }
          ]
        },
        database_formats_note: "The records of a table id in a format that database.table_ids does not list for it. An app reads the records of an index.dat entry with this table id and format with this record, in place of the record of database.table_ids; they are rows of the table as any other. Staff in format 2 (the Update Team databases): the 110-byte staff record, read as it is (0x54e630, called at 0x52c2b0); the load makes no staff_file conversion for it (0x52caa1), and its prefs field links to a row of the table id 22 entry (table preferences). Added within schema version 1. A later release adds entries at the end of the list.",
        database_formats: [
          { table_id: 6, table: "staff", format: 2, record: "staff" }
        ],
        save: {
          note: "A save is a container of parts (cm0102.exe 3.9.68: read 0x9326e0, write 0x932b00). Each part listed in the tables above holds the rows of its table, one record after the other, with no header.",
          header_size: 268012,
          header: [
            { name: "version", offset: 0, size: 4, type: "s32", count: 1 },
            { name: "unknown_4", offset: 4, size: 4, type: "s32", count: 1 },
            { name: "part_count", offset: 8, size: 4, type: "s32", count: 1 }
          ],
          entries_offset: 12,
          max_entries: 1e3,
          entry: { size: 268, fields: [
            { name: "offset", offset: 0, size: 4, type: "u32", count: 1 },
            { name: "size", offset: 4, size: 4, type: "u32", count: 1, note: "the size after decompression" },
            { name: "name", offset: 8, size: 260, type: "text", count: 1 }
          ] },
          stored_versions: [1, 3],
          compressed_versions: [2, 4],
          compression: "run length, part by part: a byte below 0x81 is itself; a byte b of 0x81 or more is followed by one byte that comes b - 0x80 times",
          schema_mark: { part: "bosman_schema.dat", field: "schema_version", note: "from 0.8.4 the game writes this part into every save. Its schema_version is the schema version of the game that wrote the save: an app refuses a save whose version it does not know. A save with no such part comes from 0.8.3 or earlier (or, rarely, from a later game that could not add it), and an app reads it with the schema file that the player names." },
          edited_part: { part: "bosman_edited.dat", note: "Bosman Editor adds or replaces this part in each save it changes, with the part version 1 and its own release, count and schema version. Any part of this name marks the save as edited: the game then says so in its error box and display report, and writes the same bytes into each later save of that game; a save that 0.8.3 or earlier writes again has no such part. The game never makes the part itself, except for a part it could not read: it writes a part of version 1 with the app 'unknown', the count 1 and the schema version 0 in its place." },
          own_parts: {
            note: "The parts of the Bosman Edition that Bosman Editor reads or writes. The game adds other parts of its own (bosman_season.dat and others), which this file does not describe. The original game never reads a part whose name does not end in .tmp unless it asks for it by name, so 0.8.3 loads a save with these parts. Each starts with its part version and its length; a later version only adds fields after these and makes the length larger, so a reader takes the fields it knows that lie inside the length.",
            "bosman_schema.dat": { size: 44, fields: [
              { name: "part_version", offset: 0, size: 4, type: "u32", count: 1, note: "1" },
              { name: "length", offset: 4, size: 4, type: "u32", count: 1 },
              { name: "schema_version", offset: 8, size: 4, type: "u32", count: 1 },
              { name: "game_release", offset: 12, size: 32, type: "text", count: 1, note: "the game release that wrote the save, for example 0.8.4" }
            ] },
            "bosman_edited.dat": { size: 48, fields: [
              { name: "part_version", offset: 0, size: 4, type: "u32", count: 1, note: "1" },
              { name: "length", offset: 4, size: 4, type: "u32", count: 1 },
              { name: "app_release", offset: 8, size: 32, type: "text", count: 1, note: "the Bosman Editor release that made the last change" },
              { name: "edit_count", offset: 40, size: 4, type: "u32", count: 1, note: "the times Bosman Editor wrote the save, 1 or more" },
              { name: "schema_version", offset: 44, size: 4, type: "u32", count: 1, note: "the schema version that Bosman Editor used for the last change, 0 when not known" }
            ] }
          },
          merged_parts: "a part whose name ends in .parts holds other parts: the 8 bytes BEPARTS1, a u32 count, then for each file a u32 name length, the name, a u32 size and the bytes. Only temporary files (.tmp) are merged, never the parts in the tables above.",
          sectioned_parts_note: "a part of sectioned_parts is a row of sections, read in order. A section with value is one value of that type. A section with record holds records of that layout: count names the type of a count that comes just before the section's records, rows is a fixed number, count_field (section.field) is a field of the one record of an earlier section of the same group. A section with group repeats its sections count times; count_field and if_field refer to the same repeat. if_field and if_at_least: the section is in the part only when that field is at least that number. optional: the part may end before the section. The bytes of a part end with its last section",
          sectioned_parts: {
            "contract.dat": {
              note: "CONTRACT_MANAGER (read 0x4db5c0, write 0x4dc3a0). The sections are those of saves from game version 3.9.68 on; older saves have other layouts (0x4db648, 0x4db8a2). The load sets contract.staff to the staff row that links to it, cuts a loan that ends after the contract to the contract's end, and frees a loan with no contract",
              sections: [
                { name: "squad_status_offers", count: "u32", record: "squad_status_offer", note: "[M+0x28], count [M+0x2c], M = [0xae1050]" },
                { name: "contracts", count: "u32", record: "contract", note: "[M+0], count [M+8]; a staff's contract index is at [0xae2d0c] + staff * 0x4f (+0 the contract, +4 the loan)" },
                { name: "decision_dates", count: "u32", record: "decision_date", note: "[M+0xc], count [M+0x14]" },
                { name: "current_decision", value: "u32", note: "the first decision date not yet done, [M+0x18]" },
                { name: "offers", count: "u16", record: "contract_offer", note: "the list at [M+0x34]" },
                { name: "held_offers", count: "u16", record: "contract_offer", note: "the list at [M+0x38]" },
                { name: "version", value: "u8", optional: true, note: "1. A part without it is from an older game (0x4dc000)" }
              ]
            },
            "scout_manager.dat": {
              note: "SCOUT_MANAGER (read 0x7f7bb0, write 0x7f8020). The short list of a human manager is search m * 10 of the searches. The sections are those of saves from game version 3.9.68 on; the load reads older saves without some search fields and with 44-byte results (0x7b1ada, 0x7b1b37, 0x7b1c2f, 0x7b1f15)",
              sections: [
                { name: "searches", count: "s32", note: "10 lists for each of the 16 human managers: search m * 10 + k belongs to staff row staff rows - 16 + m. k 0 is the short list, 1 player search, 2 staff search, 3 to 9 scouts (0x7f69a9, 0x7f6a05)", group: [
                  { name: "search", rows: 1, record: "player_search" },
                  { name: "results", count_field: "search.results_count", record: "search_result" },
                  { name: "tail", rows: 1, record: "player_search_tail" },
                  { name: "club_table", rows: 1, record: "scout_club_table", if_field: "search.assigned_club", if_at_least: 0 },
                  { name: "club_slots", rows: 50, record: "scout_club_slot", if_field: "search.assigned_club", if_at_least: 0 }
                ] },
                { name: "requests", count: "s32", record: "scout_request", note: "sorted by player, then club" },
                { name: "selected_lists", rows: 1, record: "selected_lists", note: "the list (0 to 9) each human manager has open" }
              ]
            }
          }
        },
        needed_names_note: "Names that the game finds a record by, added within schema version 1 (editor slice G8). An entry is a key id of the game: its names are alternatives, and the game finds the record when at least one row of the table has one of them. The game matches the whole name with A to Z equal to a to z and every other byte exact (_stricmp of the C locale). The 127 reserve rows of a save's competitions do not count. The names are not here as text, as they come from the player's cm0102.exe: each one is a hash, the first 16 hex digits of SHA-256 of the name's bytes in windows-1252, without the zero byte, after A to Z become a to z. An app hashes a record's name the same way. A delete or a rename that leaves an entry with no row of its names breaks the game, so an app refuses it and says why (reasons). In a game whose names are in another language the game takes the English names of the language file eng.lng, row for row; a new game writes each language file again in the rows of the database when its counts differ from the database. A later release may add entries at the end of a table's list.",
        needed_names: {
          hash: "sha256, first 16 hex digits, of the name with A to Z as a to z",
          reasons: {
            load: "The game needs this name to load the database. A load of a database or a saved game with no row of these names shows the error box index.cpp 5809 (set_key_ids 0x601a40).",
            code: "The game finds this record by name and its code uses the record. The load shows no box without it, but the code that uses it can fail.",
            season_save: "A saved season game with no season part and no competition of these names is refused at load (season_load_check.c)."
          },
          tables: {
            club: [
              { key: "0x9d00a4", names: ["dfafe91b4df16ea5"], why: ["load"] },
              { key: "0x9d00a8", names: ["32da813f4211d30d"], why: ["load"] },
              { key: "0x9d00ac", names: ["892d8325ccab217e"], why: ["load"] },
              { key: "0x9d00b0", names: ["6cd0ce9341860360"], why: ["load"] },
              { key: "0x9d00b4", names: ["53946ba3c312793e"], why: ["load"] },
              { key: "0x9d00b8", names: ["e354d14faa304275"], why: ["load"] },
              { key: "0x9d00bc", names: ["965782f4cffdeccf"], why: ["load"] },
              { key: "0x9d00c0", names: ["66fd5533cf309eb1"], why: ["load"] },
              { key: "0x9d00c4", names: ["5aad1bcde25116fa"], why: ["load"] },
              { key: "0x9d00c8", names: ["49b5d9218aea92e3"], why: ["load"] },
              { key: "0x9d00cc", names: ["d6a1f3ad2e6c1ede"], why: ["load"] },
              { key: "0x9d00d0", names: ["328ad3123647919c"], why: ["load"] },
              { key: "0x9d00d4", names: ["20ad73f0e241fe4f"], why: ["load"] },
              { key: "0x9d00d8", names: ["86b8cf537b6b7173"], why: ["load"] },
              { key: "0x9d00dc", names: ["751b6aa51663f15a"], why: ["load"] },
              { key: "0x9d00e0", names: ["af49035a06c4320b"], why: ["load"] },
              { key: "0x9d00e4", names: ["6217c69339b6e85e"], why: ["load"] },
              { key: "0x9d00e8", names: ["d38edc92a63ffb28"], why: ["load"] },
              { key: "0x9d00ec", names: ["ee72952f6607aa0c"], why: ["load"] },
              { key: "0x9d00f0", names: ["76ad7747516ce6c1"], why: ["load"] },
              { key: "0x9d00f4", names: ["d18a48f6ba183bdb"], why: ["load"] },
              { key: "0x9d00f8", names: ["ca31b28389d920de"], why: ["load"] },
              { key: "0x9d00fc", names: ["ca08ecdaecb9bc0f"], why: ["load"] },
              { key: "0x9d0100", names: ["069737ab396bdda9"], why: ["load"] },
              { key: "0x9d0104", names: ["2ab5b7555b34b5f9"], why: ["load"] },
              { key: "0x9d0108", names: ["45dec3e4e154ef41"], why: ["load"] },
              { key: "0x9d010c", names: ["145264a21bbd95c0"], why: ["load"] },
              { key: "0x9d0110", names: ["15c6d611193988e4"], why: ["load"] },
              { key: "0x9d0114", names: ["389afaa88be6e31b"], why: ["load"] },
              { key: "0x9d0118", names: ["f837dbc21c7ebafb"], why: ["load"] },
              { key: "0x9d011c", names: ["46c3030948b28697"], why: ["load"] },
              { key: "0x9d0120", names: ["a14b7cb6e9b787a2"], why: ["load"] },
              { key: "0x9d0124", names: ["f8019f392ead3d58"], why: ["load"] },
              { key: "0x9d0128", names: ["1d05e2a2390a3c00"], why: ["load"] },
              { key: "0x9d012c", names: ["d2b10f156d917b07"], why: ["load"] },
              { key: "0x9d0130", names: ["6dc4d32a164d42c1"], why: ["load"] },
              { key: "0x9d0134", names: ["a93e6c6edd9ec61d"], why: ["load"] },
              { key: "0x9d0138", names: ["38004095ce6c24b4"], why: ["load"] },
              { key: "0x9d013c", names: ["507d870a29710988"], why: ["load"] },
              { key: "0x9d0140", names: ["af74dba937270870"], why: ["load"] },
              { key: "0x9d0144", names: ["ab226f453b696427"], why: ["load"] },
              { key: "0x9d0148", names: ["659adefecfe847b9"], why: ["load"] },
              { key: "0x9d014c", names: ["5dcf64ffe898209d"], why: ["load"] },
              { key: "0x9d0150", names: ["fc5544df9cadad0d"], why: ["load"] },
              { key: "0x9d0154", names: ["68131966af116539"], why: ["load"] },
              { key: "0x9d0158", names: ["de140bede4272a29"], why: ["load"] },
              { key: "0x9d015c", names: ["621daeac94aeebd5"], why: ["load"] },
              { key: "0x9d0160", names: ["07f891c976f2a92a"], why: ["load"] },
              { key: "0x9d0164", names: ["052eb5ff8357f32f"], why: ["load"] },
              { key: "0x9d0168", names: ["7d7f47164e869b8d"], why: ["load"] },
              { key: "0x9d016c", names: ["6a68b4e027edb5a7"], why: ["load"] },
              { key: "0x9d0170", names: ["32a10680e11761fc"], why: ["load"] },
              { key: "0x9d0174", names: ["39f72d195ed2cbb3"], why: ["load"] },
              { key: "0x9d0178", names: ["59418444f7efc249"], why: ["load"] },
              { key: "0x9d017c", names: ["857b63dcda48aea9"], why: ["load"] },
              { key: "0x9d0180", names: ["2f32d51076a714e6"], why: ["load"] },
              { key: "0x9d0184", names: ["a7e0bebe60f066c9"], why: ["load"] },
              { key: "0x9d0188", names: ["e63c04df0009b1d4"], why: ["load"] },
              { key: "0x9d018c", names: ["588ca2325f93b72d"], why: ["load"] },
              { key: "0x9d0190", names: ["e70e28f9a24483e1"], why: ["load"] },
              { key: "0x9d0194", names: ["8bd90cc844aa5df8"], why: ["load"] },
              { key: "0x9d0198", names: ["4d3b06c3d9e75dd5"], why: ["load"] },
              { key: "0x9d019c", names: ["db0e5fcda170209b"], why: ["load"] },
              { key: "0x9d01a0", names: ["8339df17dc506160"], why: ["load"] },
              { key: "0x9d01a4", names: ["3be145ea60297705"], why: ["load"] },
              { key: "0x9d01a8", names: ["6c358b4bdda1f59c"], why: ["load"] },
              { key: "0x9d01ac", names: ["58ba6f977fb8e49f"], why: ["load"] },
              { key: "0x9d01b0", names: ["851914ac005fcdab"], why: ["load"] },
              { key: "0x9d01b4", names: ["740da1fa00e9782d"], why: ["load"] },
              { key: "0x9d01b8", names: ["2919ebc328311096"], why: ["load"] },
              { key: "0x9d01bc", names: ["c4ac3f52279eb175"], why: ["load"] },
              { key: "0x9d01c0", names: ["928e747cdaf46f93"], why: ["load"] },
              { key: "0x9d01c4", names: ["04a07f03eccea17f"], why: ["load"] },
              { key: "0x9d01c8", names: ["4fc160adcf968c2f"], why: ["load"] },
              { key: "0x9d01cc", names: ["9ae17b08f29b3953"], why: ["load"] },
              { key: "0x9d01d0", names: ["1b8e08c3d8b90fb4"], why: ["load"] },
              { key: "0x9d01d4", names: ["947af15dd6cd6571"], why: ["load"] },
              { key: "0x9d01d8", names: ["f04cea96bdd21686"], why: ["load"] },
              { key: "0x9d01dc", names: ["27f7c7e0c9d7cfa7"], why: ["load"] },
              { key: "0x9d01e0", names: ["f820e53e94b7edc6", "6276ef6bc7ddec4e"], why: ["code"] },
              { key: "0x9d01e4", names: ["9db2b735d93e832f"], why: ["load"] },
              { key: "0x9d01e8", names: ["baec12bf04860bba"], why: ["load"] },
              { key: "0x9d01ec", names: ["8cdb254d44354e1c"], why: ["load"] },
              { key: "0x9d01f0", names: ["cd535cd72bfeadf3"], why: ["load"] },
              { key: "0x9d01f4", names: ["4af30a24d4f344eb"], why: ["load"] },
              { key: "0x9d01f8", names: ["825b4933014eb7b0"], why: ["load"] },
              { key: "0x9d01fc", names: ["45819d8b4f80770a"], why: ["load"] },
              { key: "0x9d0200", names: ["875b95dc16962213"], why: ["load"] },
              { key: "0x9d0204", names: ["543207748b9d76ec"], why: ["load"] },
              { key: "0x9d0208", names: ["c9cf8468d7fa4f61"], why: ["load"] },
              { key: "0x9d020c", names: ["67625a7ff7001ad2"], why: ["load"] },
              { key: "0x9d0210", names: ["af7ad7eb7ee0665d"], why: ["load"] },
              { key: "0x9d0214", names: ["a185f7cc07ca980e"], why: ["load"] },
              { key: "0x9d0218", names: ["f47ead76d04107b8"], why: ["load"] },
              { key: "0x9d021c", names: ["e387ce586b4a34cf"], why: ["load"] },
              { key: "0x9d0220", names: ["d3ecc5b7fe38ffd3"], why: ["load"] },
              { key: "0x9d0224", names: ["81d7ad67074ecf0b"], why: ["load"] },
              { key: "0x9d0228", names: ["dcf1fe2c91d98353"], why: ["load"] },
              { key: "0x9d022c", names: ["ca9e651763255754"], why: ["load"] },
              { key: "0x9d0230", names: ["086c1a7256ebf7d6"], why: ["load"] },
              { key: "0x9d0234", names: ["28c74dbfa858b1b8", "1f73a018e9a6e20b"], why: ["load"] },
              { key: "0x9d0238", names: ["f0990dc8a0f70ffb"], why: ["load"] },
              { key: "0x9d023c", names: ["526e264d2a0e21b3"], why: ["load"] },
              { key: "0x9d0240", names: ["b93b9776163702f1"], why: ["load"] },
              { key: "0x9d0244", names: ["9e861941ad8bf5bc"], why: ["load"] },
              { key: "0x9d0248", names: ["7c8159dd2e49a576"], why: ["load"] },
              { key: "0x9d024c", names: ["cd111a88b18961c7"], why: ["load"] },
              { key: "0x9d0250", names: ["1ecd41c03ef78bd6"], why: ["load"] },
              { key: "0x9d0254", names: ["2190b91d4eb0dd05"], why: ["load"] },
              { key: "0x9d0258", names: ["1e2fa4c5d0cf195c"], why: ["load"] },
              { key: "0x9d025c", names: ["b8492d9a117206bd"], why: ["load"] },
              { key: "0x9d0260", names: ["d2263b3772d959f6"], why: ["load"] },
              { key: "0x9d0264", names: ["4a0c69c98d0488c1"], why: ["load"] },
              { key: "0x9d0268", names: ["47abad41a60c5446"], why: ["load"] },
              { key: "0x9d026c", names: ["508832225fd1ef12"], why: ["load"] },
              { key: "0x9d0270", names: ["fd1678c3224f123b"], why: ["load"] },
              { key: "0x9d0274", names: ["dd636b3ca70e791b"], why: ["load"] },
              { key: "0x9d0278", names: ["c49d3c6e422524cd"], why: ["load"] },
              { key: "0x9d027c", names: ["188828c12cc65954", "f191ab20a23b3c50", "83d157fd3f8fc3f7"], why: ["load"] },
              { key: "0x9d0280", names: ["61f9c9b8e19106d0"], why: ["load"] },
              { key: "0x9d0284", names: ["d2fac3ebba2db6b1", "d82b2ba887230bc5", "a667cea8f6514408", "e15b9917a3450a62"], why: ["load"] },
              { key: "0x9d0288", names: ["86b8f3ef400285d0", "2d0e5b1d3ce7ccec", "cae0fe4a77e3f0d0"], why: ["load"] },
              { key: "0x9d028c", names: ["6abd4b77130f11bf", "9d76768bc75a2362"], why: ["load"] },
              { key: "0x9d0290", names: ["6f92f0167ad07335", "5866ec4d079da25a"], why: ["load"] },
              { key: "0x9d0294", names: ["65c0f0d9e07fec86", "4432a200e87fc34b"], why: ["load"] },
              { key: "0x9d0298", names: ["10cb64b0020f4b55", "5f110ca0212ab148"], why: ["load"] },
              { key: "0x9d029c", names: ["8b9d55a065245c22"], why: ["code"] },
              { key: "0x9d02a0", names: ["9658beaf44b29938"], why: ["code"] },
              { key: "0x9d02a4", names: ["53cd177ad0157f0a"], why: ["load"] },
              { key: "0x9d02a8", names: ["fc4e4c6cef426199", "e72dbb612b1ad72a"], why: ["load"] },
              { key: "0x9d02ac", names: ["bda6c54d95bfea56"], why: ["load"] },
              { key: "0x9d02b0", names: ["fb917abc01535b5c", "e116cdbf5a8fe4ac"], why: ["load"] },
              { key: "0x9d02b4", names: ["c1af934f95bdcecb"], why: ["load"] },
              { key: "0x9d02b8", names: ["bad913d6a334bda7", "8ee3222a349cc218"], why: ["load"] },
              { key: "0x9d02bc", names: ["9f4c72f1eb69d9fc"], why: ["load"] },
              { key: "0x9d02c0", names: ["712178d6720e185b", "03bdb39ec8cf58ce", "543308003bb4f0f8"], why: ["load"] },
              { key: "0x9d02c4", names: ["556171ee2509e6ca"], why: ["load"] },
              { key: "0x9d02c8", names: ["5717b8b619886c65"], why: ["load"] },
              { key: "0x9d02cc", names: ["c68c0f77134ea7e2"], why: ["load"] },
              { key: "0x9d02d0", names: ["69ed84d6ee32975f"], why: ["load"] },
              { key: "0x9d02d4", names: ["7336a4ed193ded59"], why: ["load"] },
              { key: "0x9d02d8", names: ["abe5cdcee6747af4"], why: ["load"] },
              { key: "0x9d02dc", names: ["05fe964ba88c7246"], why: ["load"] },
              { key: "0x9d02e0", names: ["53ffa1faacc95969"], why: ["load"] },
              { key: "0x9d02e4", names: ["a084ee2fa63056cb"], why: ["load"] },
              { key: "0x9d02e8", names: ["cdeafdf337d0a2d6"], why: ["load"] },
              { key: "0x9d02ec", names: ["1e4ef2dfbea576b9"], why: ["load"] },
              { key: "0x9d02f0", names: ["6bfdd138931ce91e"], why: ["load"] },
              { key: "0x9d02f4", names: ["1db264e054354295"], why: ["load"] },
              { key: "0x9d02f8", names: ["9d683b2917a58694"], why: ["load"] },
              { key: "0x9d02fc", names: ["7c01110e54c4da77"], why: ["load"] },
              { key: "0x9d0304", names: ["c441f075adb493b8"], why: ["load"] },
              { key: "0x9d0308", names: ["1e6feec1e50ea4ec"], why: ["load"] },
              { key: "0x9d030c", names: ["7b5b252ff6ea9694", "569fb57e27339d8e"], why: ["load"] },
              { key: "0x9d0310", names: ["8fc2070b705cdf6d"], why: ["load"] },
              { key: "0x9d0314", names: ["98d0c25d25750505"], why: ["load"] },
              { key: "0x9d0318", names: ["3e0574bb0b6c2179"], why: ["load"] },
              { key: "0x9d031c", names: ["034a08bc63e7268a"], why: ["load"] },
              { key: "0x9d0320", names: ["77772ef44eec6bc8"], why: ["load"] },
              { key: "0x9d0324", names: ["2fd76d52483cb2d8"], why: ["load"] },
              { key: "0x9d0328", names: ["50d87c9554d4e697"], why: ["load"] },
              { key: "0x9d032c", names: ["1060807c77939410", "95623c3efe07dbaf"], why: ["load"] },
              { key: "0x9d0330", names: ["3b6e2df0b26ec8ae"], why: ["load"] },
              { key: "0x9d0334", names: ["8efd15bbe4a53186"], why: ["load"] },
              { key: "0x9d0338", names: ["2fc555793507735d"], why: ["load"] },
              { key: "0x9d033c", names: ["c0ccaab65adfab6a"], why: ["load"] },
              { key: "0x9d0340", names: ["18afaebac2f76a9d"], why: ["load"] },
              { key: "0x9d0344", names: ["f0cbf74532a8d0ec"], why: ["load"] },
              { key: "0x9d0348", names: ["41db63ee7bb4ea6f", "042b5ea581649599"], why: ["load"] },
              { key: "0x9d0350", names: ["2995effe2f8397d4"], why: ["load"] },
              { key: "0x9d0354", names: ["1dbd4f216be0125e"], why: ["load"] },
              { key: "0x9d0358", names: ["d855ccdd54863119", "84d9e43d1228903f"], why: ["load"] },
              { key: "0x9d035c", names: ["0af9873948d235ed"], why: ["load"] },
              { key: "0x9d0360", names: ["abcf5fd9fc375a0b"], why: ["load"] },
              { key: "0x9d0364", names: ["692c3c6a45edbb57", "edc553290d5f9557"], why: ["load"] },
              { key: "0x9d0368", names: ["8686b0542f9c0f6c"], why: ["load"] },
              { key: "0x9d036c", names: ["abf22485012c7040"], why: ["load"] },
              { key: "0x9d0370", names: ["aa4672882ef2d385"], why: ["load"] },
              { key: "0x9d0374", names: ["81c6b7287053209c"], why: ["load"] },
              { key: "0x9d0378", names: ["28ea3700d0cc0f5b"], why: ["load"] },
              { key: "0x9d037c", names: ["799c07022b761b62"], why: ["load"] },
              { key: "0x9d0380", names: ["758b87519335b5c4"], why: ["load"] },
              { key: "0x9d0384", names: ["a3ce6a8d53c5607f"], why: ["load"] },
              { key: "0x9d0388", names: ["0ed38a31673287ae"], why: ["load"] },
              { key: "0x9d038c", names: ["cd12dcf7b9e2160f", "13153509e5010639"], why: ["load"] },
              { key: "0x9d0390", names: ["5605189498c550b7"], why: ["load"] },
              { key: "0x9d0394", names: ["3e9198cc0616417b", "e58939d32b067e0a", "04095b4c3a06972a"], why: ["load"] },
              { key: "0x9d0398", names: ["2e7710f01daba7f0"], why: ["load"] },
              { key: "0x9d039c", names: ["f759e368c3a648f2"], why: ["load"] },
              { key: "0x9d03a0", names: ["f21ff2d51e16589e"], why: ["load"] },
              { key: "0x9d03a4", names: ["f64198b5be78bc4a"], why: ["load"] },
              { key: "0x9d03a8", names: ["16e640499ac240a5"], why: ["load"] },
              { key: "0x9d03ac", names: ["929bcc797dda6bb7"], why: ["load"] },
              { key: "0x9d03b0", names: ["d88cdb98a2a7f3ad"], why: ["load"] },
              { key: "0x9d03b4", names: ["7bfdbfa0a10b9741"], why: ["load"] },
              { key: "0x9d03b8", names: ["72e0a759461cb3c1"], why: ["load"] },
              { key: "0x9d03bc", names: ["79bf4b27b6cf645e"], why: ["load"] },
              { key: "0x9d03c0", names: ["8321852c3bf18e63"], why: ["load"] },
              { key: "0x9d03c4", names: ["a51e254e8e6ecb83"], why: ["load"] },
              { key: "0x9d03c8", names: ["b9acd8a800a35976"], why: ["load"] },
              { key: "0x9d03cc", names: ["6b48ff6387b6d47f"], why: ["code"] },
              { key: "0x9d03d0", names: ["9d86afd95395f255", "f3fff2c4dee1844c"], why: ["code"] },
              { key: "0x9d03d4", names: ["858bf158bd28dfd9"], why: ["load"] },
              { key: "0x9d03d8", names: ["762a16d6e407e2d8"], why: ["load"] },
              { key: "0x9d03dc", names: ["49b892fc4b0df38f"], why: ["load"] },
              { key: "0x9d03e0", names: ["b08272e90bae2741"], why: ["load"] },
              { key: "0x9d03e4", names: ["8c1b9a759a1c4b18"], why: ["load"] },
              { key: "0x9d03e8", names: ["e2b5367880a3bb5a"], why: ["load"] },
              { key: "0x9d03ec", names: ["0eb604f1965cad91"], why: ["load"] },
              { key: "0x9d03f0", names: ["aaf698543d2fc9b1"], why: ["load"] },
              { key: "0x9d03f4", names: ["b081dccc87bab330"], why: ["load"] },
              { key: "0x9d03f8", names: ["863b64abd9a2cde4"], why: ["load"] },
              { key: "0x9d03fc", names: ["a40849c7c30172f5"], why: ["load"] },
              { key: "0x9d0400", names: ["1807604a7b0a5eae"], why: ["load"] },
              { key: "0x9d0404", names: ["b64ffd23fd8a8c0c"], why: ["load"] },
              { key: "0x9d0408", names: ["3790fb5d2494d7e6"], why: ["load"] },
              { key: "0x9d040c", names: ["f92e65b384424532"], why: ["load"] },
              { key: "0x9d0410", names: ["5353da8c0385f19e"], why: ["load"] },
              { key: "0x9d0414", names: ["e1ba367aef91d23c"], why: ["load"] },
              { key: "0x9d0418", names: ["e1acefb656872ca9"], why: ["load"] },
              { key: "0x9d041c", names: ["17441fa5e74a2c18"], why: ["load"] },
              { key: "0x9d0420", names: ["db849bbf3e5c8127", "5614597e07dda386"], why: ["load"] },
              { key: "0x9d0424", names: ["98b8eb312d2d942e", "e5319149f81d5ee2"], why: ["load"] },
              { key: "0x9d0428", names: ["a2e67febff4e8612", "0c95d3cdf0e61386"], why: ["load"] },
              { key: "0x9d042c", names: ["440ae25287b26b94"], why: ["load"] },
              { key: "0x9d0430", names: ["49e2b06592e53cb6"], why: ["load"] },
              { key: "0x9d0434", names: ["c580117bbe388d21"], why: ["load"] },
              { key: "0x9d0438", names: ["96d5b5955c739906"], why: ["load"] },
              { key: "0x9d043c", names: ["3df4897a7599facd"], why: ["load"] },
              { key: "0x9d0440", names: ["b5e19a9d616cb1d6"], why: ["load"] },
              { key: "0x9d0444", names: ["b767860e241f855f"], why: ["load"] },
              { key: "0x9d0448", names: ["0576b83cb032c148"], why: ["load"] },
              { key: "0x9d044c", names: ["34b5c240197b1f2e", "9039a6098ff145a3"], why: ["load"] },
              { key: "0x9d0450", names: ["2e856a7921647168"], why: ["load"] },
              { key: "0x9d0454", names: ["0cf1a3f47553abc2", "4c9c1836e3766e61"], why: ["load"] },
              { key: "0x9d0458", names: ["684968565f3c9b10"], why: ["load"] },
              { key: "0x9d045c", names: ["572e7008996d03df"], why: ["load"] },
              { key: "0x9d0460", names: ["20ad303bc4c9517e"], why: ["load"] },
              { key: "0x9d0464", names: ["7b7d9801869c40f7"], why: ["load"] },
              { key: "0x9d0468", names: ["962a5b97e2598137"], why: ["load"] },
              { key: "0x9d046c", names: ["ea1cab0c0b142924", "c627c35d4cd700b9"], why: ["load"] },
              { key: "0x9d0470", names: ["d4d816fd78a633a8", "7fb72f69ec76bb6f"], why: ["load"] },
              { key: "0x9d0474", names: ["67d7de393e30d430"], why: ["load"] },
              { key: "0x9d0478", names: ["41b6e5df6c4b02c4"], why: ["load"] },
              { key: "0x9d047c", names: ["ff4441e3440f974c"], why: ["load"] },
              { key: "0x9d0480", names: ["4df9e015e9f55078", "dafdd889459942fc"], why: ["load"] },
              { key: "0x9d0484", names: ["b5cdfd62b2cf3cc6"], why: ["load"] },
              { key: "0x9d0488", names: ["8cdb07528ec490af"], why: ["load"] },
              { key: "0x9d048c", names: ["221b2cd24d65e4d6"], why: ["load"] },
              { key: "0x9d0490", names: ["ee52c49c688dfabc"], why: ["load"] },
              { key: "0x9d0494", names: ["2682ca879443dcda", "69670c2d5102272a"], why: ["load"] },
              { key: "0x9d0498", names: ["7ba3b02bbeedb5d7"], why: ["load"] },
              { key: "0x9d049c", names: ["3f79192bce9c6ebc", "c6ee44dab0f986ed"], why: ["load"] },
              { key: "0x9d04a0", names: ["b5ed41906b2a65b3"], why: ["load"] },
              { key: "0x9d04a4", names: ["6e40f7ef3500bb91", "72e78b384a17bf75"], why: ["load"] },
              { key: "0x9d04a8", names: ["f2488df067b3f5a5"], why: ["load"] },
              { key: "0x9d04ac", names: ["345b9ccd2854136c", "503af01e461a5298"], why: ["load"] },
              { key: "0x9d04b0", names: ["86bedc1447dfe46f"], why: ["load"] },
              { key: "0x9d04b4", names: ["16a26916075524cf"], why: ["load"] },
              { key: "0x9d04b8", names: ["1556e0c07b6e1274"], why: ["load"] },
              { key: "0x9d04bc", names: ["cb86cdb8e3900a6c"], why: ["load"] },
              { key: "0x9d04c0", names: ["7bfdbfa0a10b9741"], why: ["load"] },
              { key: "0x9d04c4", names: ["72e0a759461cb3c1"], why: ["load"] },
              { key: "0x9d04c8", names: ["32a10680e11761fc"], why: ["load"] },
              { key: "0x9d04cc", names: ["39f72d195ed2cbb3"], why: ["load"] },
              { key: "0x9d04d0", names: ["820998a7d0c9e682"], why: ["load"] },
              { key: "0x9d04d4", names: ["49a162936ecab1a1"], why: ["load"] },
              { key: "0x9d04d8", names: ["c3befd1d6fbdc6f2"], why: ["load"] },
              { key: "0x9d04dc", names: ["2256dcc5df849f39"], why: ["load"] },
              { key: "0x9d04e0", names: ["4c41603e60649c3a"], why: ["load"] },
              { key: "0x9d04e4", names: ["007b9ee52a04a513"], why: ["load"] },
              { key: "0x9d04e8", names: ["465cbde15a9956aa"], why: ["load"] },
              { key: "0x9d04ec", names: ["dc3fa38bfb81f653"], why: ["load"] },
              { key: "0x9d04f0", names: ["a1614206dd828d85"], why: ["load"] },
              { key: "0x9d04f4", names: ["ce3dbdce6e1713b7"], why: ["load"] },
              { key: "0x9d04f8", names: ["24a3c228c8e150ab"], why: ["load"] },
              { key: "0x9d04fc", names: ["7523fb304215d3f5"], why: ["load"] },
              { key: "0x9d0500", names: ["9322b135e44a899f"], why: ["load"] },
              { key: "0x9d0504", names: ["4dd67825a49b3ffb"], why: ["load"] },
              { key: "0x9d0508", names: ["99015ffb2491392b"], why: ["load"] },
              { key: "0x9d050c", names: ["d1eb411e6eea80d5"], why: ["load"] },
              { key: "0x9d0510", names: ["71128ac13b45e7a1"], why: ["load"] },
              { key: "0x9d0514", names: ["ac4f5ba0d359e4cd"], why: ["load"] },
              { key: "0x9d0518", names: ["70d1efd23d01bd8a"], why: ["load"] },
              { key: "0x9d051c", names: ["dffbecd2aa29aff2"], why: ["load"] },
              { key: "0x9d0520", names: ["deebe61bbc72a051"], why: ["load"] },
              { key: "0x9d0524", names: ["53362b80eaa1a701"], why: ["load"] },
              { key: "0xb63c9c", names: ["c169e3e809d93a79", "4d05bf3ea48da43b"], why: ["load"] },
              { key: "0xb63ca0", names: ["6d5242353eddc8d1", "72ee507c1709cd6b", "5f71dbb0048f1c59"], why: ["load"] },
              { key: "0xb63ca4", names: ["15f6bac54f107aa5", "d75522d98261d90c"], why: ["load"] },
              { key: "0xb63ca8", names: ["6a146adb0ebd8134", "a5e925165d704c5b"], why: ["load"] },
              { key: "0xb63cac", names: ["99396958d32bf0f3", "9625f85dc30e85f0"], why: ["load"] },
              { key: "0xb63cb0", names: ["e9076b7139e592fd", "e62cc3d751656baf"], why: ["load"] },
              { key: "0xb63cb4", names: ["51070b7e70639429"], why: ["load"] },
              { key: "0xb63cb8", names: ["7a96d3027d763a6c", "4bbb87fdeead918d", "79a6f1412e452d3d"], why: ["load"] },
              { key: "0xb63cbc", names: ["ffd9c31333130d1f"], why: ["load"] },
              { key: "0xb63cc0", names: ["f15653abe34b7665"], why: ["load"] },
              { key: "0xb63cc4", names: ["21a458faa79599cc"], why: ["load"] },
              { key: "0xb63cc8", names: ["426755459acf749f", "56ef7c365acaeb7c"], why: ["load"] },
              { key: "0xb63ccc", names: ["e01993322aed7a72", "060b647977ea56ee"], why: ["load"] },
              { key: "0xb63cd0", names: ["c72b2c6ebdc73157", "823eb70229b9791f"], why: ["load"] },
              { key: "0xb63cd4", names: ["476302a06f5123dd"], why: ["load"] },
              { key: "0xb63cd8", names: ["ce78ea39315133b7"], why: ["load"] },
              { key: "0xb63cdc", names: ["07afc72680b97f26"], why: ["load"] },
              { key: "0xb63ce0", names: ["d643e5a22dccf89b"], why: ["load"] },
              { key: "0xb63ce4", names: ["d34121a823909295"], why: ["load"] },
              { key: "0xb63ce8", names: ["73d6b1c36fc34ab9", "f6de4dab7fb82d28"], why: ["load"] },
              { key: "0xb63cec", names: ["9822518d1792f8c4", "3fcb3c3ab03d79ab"], why: ["load"] },
              { key: "0xb63cf0", names: ["d8a8f10079ff020e"], why: ["load"] },
              { key: "0xb63cf4", names: ["6831ee1c568df223", "66d242f7e1fbf7a1"], why: ["load"] },
              { key: "0xb63cf8", names: ["93fd6bc8e81a42b0", "d5da7a00d096fe40", "7e1f1b82b73c16ff"], why: ["load"] },
              { key: "0xb63cfc", names: ["12da906c11be05cf"], why: ["load"] },
              { key: "0xb63d00", names: ["9266fc5ad06ee391", "e4609606fac6cc2e"], why: ["load"] }
            ],
            nation: [
              { key: "0x9cf200", names: ["f04ad4d28e19a211"], why: ["load"] },
              { key: "0x9cf204", names: ["e83f024f9a1156e0"], why: ["load"] },
              { key: "0x9cf208", names: ["d854169a7fa8233e"], why: ["load"] },
              { key: "0x9cf20c", names: ["fc4fcdd3cf808bf4"], why: ["load"] },
              { key: "0x9cf210", names: ["5feeb60f78d8d222"], why: ["load"] },
              { key: "0x9cf214", names: ["124b0f0e635706e5"], why: ["load"] },
              { key: "0x9cf218", names: ["3a73954246460dde"], why: ["load"] },
              { key: "0x9cf21c", names: ["1d5a04fbeace6278"], why: ["load"] },
              { key: "0x9cf220", names: ["2fcc9256ec118662"], why: ["load"] },
              { key: "0x9cf224", names: ["c585f1decb986f7f"], why: ["load"] },
              { key: "0x9cf228", names: ["7112733729f24775"], why: ["load"] },
              { key: "0x9cf22c", names: ["0c341736c12dd6a9"], why: ["load"] },
              { key: "0x9cf230", names: ["aaa810db502eeb0e", "f1ebd231a348712a"], why: ["load"] },
              { key: "0x9cf234", names: ["a23061616678f32f"], why: ["load"] },
              { key: "0x9cf238", names: ["8e07df26128d8a78"], why: ["load"] },
              { key: "0x9cf23c", names: ["f5885b5927323e15"], why: ["load"] },
              { key: "0x9cf240", names: ["0b778819fc2789a0"], why: ["load"] },
              { key: "0x9cf244", names: ["90d693d30a3fa067"], why: ["load"] },
              { key: "0x9cf248", names: ["01aa028bb4212190"], why: ["load"] },
              { key: "0x9cf24c", names: ["c94b56e02b7e9b04"], why: ["load"] },
              { key: "0x9cf250", names: ["2fb2f533e014433c"], why: ["load"] },
              { key: "0x9cf254", names: ["d27c899eb5eb67ca"], why: ["load"] },
              { key: "0x9cf258", names: ["04f47ea0d34eeff3"], why: ["load"] },
              { key: "0x9cf25c", names: ["4cdb4fcebbed72a3"], why: ["load"] },
              { key: "0x9cf260", names: ["5c8f52ca28966103"], why: ["load"] },
              { key: "0x9cf264", names: ["f0561df6d26e34dd"], why: ["load"] },
              { key: "0x9cf268", names: ["9e44a91f69c553dd"], why: ["load"] },
              { key: "0x9cf26c", names: ["7f11c18025fa0661", "0f9ea5841e716cb4"], why: ["load"] },
              { key: "0x9cf274", names: ["ed13ad9a5761b234"], why: ["load"] },
              { key: "0x9cf278", names: ["0929df269ba71779"], why: ["load"] },
              { key: "0x9cf27c", names: ["1366ad3415239832"], why: ["load"] },
              { key: "0x9cf280", names: ["408c7c5887a0f390"], why: ["load"] },
              { key: "0x9cf284", names: ["be196d091fd0bfd8"], why: ["load"] },
              { key: "0x9cf288", names: ["fd26a087ca744eed"], why: ["load"] },
              { key: "0x9cf28c", names: ["8b7874e4df788794"], why: ["load"] },
              { key: "0x9cf290", names: ["2dec26043f679fdd"], why: ["load"] },
              { key: "0x9cf294", names: ["c42f580108029f09"], why: ["load"] },
              { key: "0x9cf298", names: ["50c0152c2952082a", "8866862b99872e14"], why: ["load"] },
              { key: "0x9cf29c", names: ["c91bd9c288c0a7c5"], why: ["load"] },
              { key: "0x9cf2a0", names: ["dcdc0c780bb88091"], why: ["load"] },
              { key: "0x9cf2a4", names: ["5ad67bb94d1520c3"], why: ["load"] },
              { key: "0x9cf2a8", names: ["ee54b1b1e9bc25ac"], why: ["load"] },
              { key: "0x9cf2ac", names: ["f17f6b658c4b6feb"], why: ["load"] },
              { key: "0x9cf2b0", names: ["950662956e7592a1"], why: ["load"] },
              { key: "0x9cf2b4", names: ["8930d399db295e02"], why: ["load"] },
              { key: "0x9cf2b8", names: ["141a3d757ed4518b"], why: ["load"] },
              { key: "0x9cf2bc", names: ["50b4d5d15e98938f"], why: ["load"] },
              { key: "0x9cf2c0", names: ["5f0bf3ff6b72ac09"], why: ["load"] },
              { key: "0x9cf2c4", names: ["e993659a9393585a"], why: ["load"] },
              { key: "0x9cf2c8", names: ["58289961b08e34bb"], why: ["load"] },
              { key: "0x9cf2cc", names: ["53f2dd02643a1715"], why: ["load"] },
              { key: "0x9cf2d0", names: ["ec9c4dd8abc13d15"], why: ["load"] },
              { key: "0x9cf2d4", names: ["f4cb75e90ad07f8c"], why: ["load"] },
              { key: "0x9cf2d8", names: ["b116c99a2c11258b"], why: ["load"] },
              { key: "0x9cf2dc", names: ["e51914dd7772fa3f"], why: ["load"] },
              { key: "0x9cf2e0", names: ["56e07143bc9a352f"], why: ["load"] },
              { key: "0x9cf2e4", names: ["d56d0ff69b62792a"], why: ["load"] },
              { key: "0x9cf2e8", names: ["8e5afa94476a1439"], why: ["load"] },
              { key: "0x9cf2ec", names: ["7275a5863bab4fdc"], why: ["load"] },
              { key: "0x9cf2f0", names: ["4ac53897ac29ce8b"], why: ["load"] },
              { key: "0x9cf2f4", names: ["3a534ac42c2d806c"], why: ["load"] },
              { key: "0x9cf2f8", names: ["00b025b1e87b88f1"], why: ["load"] },
              { key: "0x9cf2fc", names: ["243801106c4d7b8f"], why: ["load"] },
              { key: "0x9cf300", names: ["2c598436e5575a57"], why: ["load"] },
              { key: "0x9cf304", names: ["ce0109fd81b55e86"], why: ["load"] },
              { key: "0x9cf308", names: ["67e218f2bddbbf8b"], why: ["load"] },
              { key: "0x9cf30c", names: ["27a69a2f82ee98a7"], why: ["load"] },
              { key: "0x9cf310", names: ["1c18bc2214f67ae1"], why: ["load"] },
              { key: "0x9cf314", names: ["b2c01c8a8a0d9a99"], why: ["load"] },
              { key: "0x9cf318", names: ["fc4f9c94394e55c0"], why: ["load"] },
              { key: "0x9cf31c", names: ["4839625482ad8576"], why: ["load"] },
              { key: "0x9cf320", names: ["e0eae764f2c00bfd"], why: ["load"] },
              { key: "0x9cf324", names: ["5f211d4244df430c"], why: ["load"] },
              { key: "0x9cf328", names: ["3f7351456856a4ee"], why: ["load"] },
              { key: "0x9cf32c", names: ["dcacc5666aba7cbb"], why: ["load"] },
              { key: "0x9cf330", names: ["63b911d37593d484"], why: ["load"] },
              { key: "0x9cf334", names: ["08134d7a6fb39b22"], why: ["load"] },
              { key: "0x9cf338", names: ["8b9b28baf5f711d6"], why: ["load"] },
              { key: "0x9cf33c", names: ["5a381f836ae9e1ba"], why: ["load"] },
              { key: "0x9cf340", names: ["21bd3229a131a2cc"], why: ["load"] },
              { key: "0x9cf344", names: ["aa0db396b7d5266b"], why: ["load"] },
              { key: "0x9cf348", names: ["9eb5c59d70089e53"], why: ["load"] },
              { key: "0x9cf34c", names: ["fb54e9062429a937"], why: ["load"] },
              { key: "0x9cf350", names: ["341cf9022a3e6469"], why: ["load"] },
              { key: "0x9cf354", names: ["d4328f17fc46dfde"], why: ["load"] },
              { key: "0x9cf358", names: ["818d76d6586437a0"], why: ["load"] },
              { key: "0x9cf35c", names: ["77173ace11f118f4"], why: ["load"] },
              { key: "0x9cf360", names: ["93ff074ca77b5f7e"], why: ["load"] },
              { key: "0x9cf364", names: ["abb491d05f36861d"], why: ["load"] },
              { key: "0x9cf368", names: ["ff63d149bd73429d"], why: ["load"] },
              { key: "0x9cf36c", names: ["59ae856cd788d0f5"], why: ["load"] },
              { key: "0x9cf370", names: ["136c67657614311f"], why: ["load"] },
              { key: "0x9cf374", names: ["ad60706bb97c6f34", "eae33aebc5874253"], why: ["load"] },
              { key: "0x9cf378", names: ["4451df5780fe1b2c"], why: ["load"] },
              { key: "0x9cf37c", names: ["3b5f7a488f457a7e"], why: ["load"] },
              { key: "0x9cf380", names: ["9ac506560edb9211"], why: ["load"] },
              { key: "0x9cf384", names: ["92150179d1b63ac8"], why: ["load"] },
              { key: "0x9cf388", names: ["84308789368f0cb0"], why: ["load"] },
              { key: "0x9cf38c", names: ["15bc5d87cc42f414"], why: ["load"] },
              { key: "0x9cf390", names: ["8a57a440886c5942"], why: ["load"] },
              { key: "0x9cf394", names: ["7a1de3309cef5e89"], why: ["load"] },
              { key: "0x9cf398", names: ["1a8ee6c730a37af2"], why: ["load"] },
              { key: "0x9cf39c", names: ["f6b323fdd9f99c63"], why: ["load"] },
              { key: "0x9cf3a0", names: ["78f20cbb6f1da39c"], why: ["load"] },
              { key: "0x9cf3a4", names: ["2a200e0c356ae8b4"], why: ["load"] },
              { key: "0x9cf3a8", names: ["68f453c00d9c88ac"], why: ["load"] },
              { key: "0x9cf3ac", names: ["260048fecac2c70e"], why: ["load"] },
              { key: "0x9cf3b0", names: ["48a1b7dc93bad758"], why: ["load"] },
              { key: "0x9cf3b4", names: ["e46e98b84eb37c36"], why: ["load"] },
              { key: "0x9cf3b8", names: ["6a9a10210588981d"], why: ["load"] },
              { key: "0x9cf3bc", names: ["b9aade37f226572c"], why: ["load"] },
              { key: "0x9cf3c0", names: ["937aa06da838dc10"], why: ["load"] },
              { key: "0x9cf3c4", names: ["79f9550e027130e3"], why: ["load"] },
              { key: "0x9cf3c8", names: ["5f54f2d82d16e5bc"], why: ["load"] },
              { key: "0x9cf3cc", names: ["3562494677b9bd33"], why: ["load"] },
              { key: "0x9cf3d0", names: ["8be2978e343799a3"], why: ["load"] },
              { key: "0x9cf3d4", names: ["562017f663ea6e76"], why: ["load"] },
              { key: "0x9cf3d8", names: ["52118e19d4efe875"], why: ["load"] },
              { key: "0x9cf3dc", names: ["2e8a238d84ee730c"], why: ["load"] },
              { key: "0x9cf3e0", names: ["fd4953e76f4337dc", "989f75a15af67f92"], why: ["load"] },
              { key: "0x9cf3e4", names: ["2abb44b8d331f7c3"], why: ["load"] },
              { key: "0x9cf3e8", names: ["62b09943d6869aaf"], why: ["load"] },
              { key: "0x9cf3ec", names: ["a23e9cdda7a3e0db"], why: ["load"] },
              { key: "0x9cf3f0", names: ["1c99a1b84d1f06be"], why: ["load"] },
              { key: "0x9cf3f4", names: ["22c264294a1d038f"], why: ["load"] },
              { key: "0x9cf3f8", names: ["53dafebc5552bc43"], why: ["load"] },
              { key: "0x9cf3fc", names: ["362234c02fd606c4"], why: ["load"] },
              { key: "0x9cf400", names: ["3383e4237141bb9f"], why: ["load"] },
              { key: "0x9cf404", names: ["831e4f1d6d77ed43"], why: ["load"] },
              { key: "0x9cf408", names: ["1d43cfed6bbe6dd9"], why: ["load"] },
              { key: "0x9cf40c", names: ["e883a76a30b245c2"], why: ["load"] },
              { key: "0x9cf410", names: ["ad1d0a33d1475e29"], why: ["load"] },
              { key: "0x9cf414", names: ["3c3bd7633ee6362e"], why: ["load"] },
              { key: "0x9cf418", names: ["d1775cdbcf90d786"], why: ["load"] },
              { key: "0x9cf41c", names: ["55a119a7ff113034"], why: ["load"] },
              { key: "0x9cf420", names: ["fa27e700926b5bbb"], why: ["load"] },
              { key: "0x9cf424", names: ["3a85650ae02e89b6"], why: ["load"] },
              { key: "0x9cf428", names: ["fdc224c5d6886344"], why: ["load"] },
              { key: "0x9cf42c", names: ["370261d3eb18c618"], why: ["load"] },
              { key: "0x9cf430", names: ["9cbbdd6cbd5335f5"], why: ["load"] },
              { key: "0x9cf434", names: ["6636b31811ee0bbf"], why: ["load"] },
              { key: "0x9cf438", names: ["f50b92b29527bc02"], why: ["load"] },
              { key: "0x9cf43c", names: ["3fc81a2348ee6614"], why: ["load"] },
              { key: "0x9cf440", names: ["a9357547f0560299"], why: ["load"] },
              { key: "0x9cf444", names: ["856f08f94e331687"], why: ["load"] },
              { key: "0x9cf448", names: ["90a6d53df47e4097"], why: ["load"] },
              { key: "0x9cf44c", names: ["b57e6c30643eaf6a"], why: ["load"] },
              { key: "0x9cf450", names: ["d520d1d782684ac2"], why: ["load"] },
              { key: "0x9cf454", names: ["c74b9d2c5b3aa453", "784cc02525c17fb8"], why: ["load"] },
              { key: "0x9cf458", names: ["6c1925d6560c7c47"], why: ["load"] },
              { key: "0x9cf45c", names: ["cea6e08605496fcf"], why: ["load"] },
              { key: "0x9cf460", names: ["4a724471c49ba697"], why: ["load"] },
              { key: "0x9cf464", names: ["f57147693006c950"], why: ["load"] },
              { key: "0x9cf468", names: ["70dfea54663e8e2c"], why: ["load"] },
              { key: "0x9cf46c", names: ["51e2a46721d104d9"], why: ["load"] },
              { key: "0x9cf470", names: ["85e8b4499e5677a1"], why: ["load"] },
              { key: "0x9cf474", names: ["70ef838ec62b2fb8"], why: ["load"] },
              { key: "0x9cf478", names: ["322ae5a4a57d42d2"], why: ["load"] },
              { key: "0x9cf47c", names: ["7d28ff3bd433e265"], why: ["load"] },
              { key: "0x9cf480", names: ["7a80542464c08d20"], why: ["load"] },
              { key: "0x9cf484", names: ["d83d0388b282d66a"], why: ["load"] },
              { key: "0x9cf488", names: ["4c799454ccf37279"], why: ["load"] },
              { key: "0x9cf48c", names: ["95cdad8bfb9652ac"], why: ["load"] },
              { key: "0x9cf490", names: ["f9ba49794bb301dd"], why: ["load"] },
              { key: "0x9cf494", names: ["000f1e1ca955d518"], why: ["load"] },
              { key: "0x9cf498", names: ["cf9445e7a91da3c5"], why: ["load"] },
              { key: "0x9cf49c", names: ["eb2230485d2da72f"], why: ["load"] },
              { key: "0x9cf4a0", names: ["f382b0beecbbae97"], why: ["load"] },
              { key: "0x9cf4a4", names: ["f0871dafaa9aad08"], why: ["load"] },
              { key: "0x9cf4a8", names: ["295099c764e64396"], why: ["load"] },
              { key: "0x9cf4ac", names: ["c32f5de8269a9ace"], why: ["load"] },
              { key: "0x9cf4b0", names: ["38e64378dcc97326"], why: ["load"] },
              { key: "0x9cf4b4", names: ["1b7e43557e8d3026"], why: ["load"] },
              { key: "0x9cf4b8", names: ["fd8711d30c801fa6", "60de74e7bc5312e8"], why: ["load"] },
              { key: "0x9cf4bc", names: ["3c9e5562b466ad00"], why: ["load"] },
              { key: "0x9cf4c0", names: ["74947702044149ef"], why: ["load"] },
              { key: "0x9cf4c4", names: ["d299927fdea2d5a7"], why: ["load"] },
              { key: "0x9cf4c8", names: ["c35449139fe6429c"], why: ["load"] },
              { key: "0x9cf4cc", names: ["7d6b68079d4614fd"], why: ["load"] },
              { key: "0x9cf4d0", names: ["32ad1aca2ef116a4"], why: ["load"] },
              { key: "0x9cf4d4", names: ["cc75d2d2d772d0ca"], why: ["load"] },
              { key: "0x9cf4d8", names: ["8e9f3fe372b3e236"], why: ["load"] },
              { key: "0x9cf4dc", names: ["8d7d5397f8842b41"], why: ["load"] },
              { key: "0x9cf4e0", names: ["700530bf6ed31b40"], why: ["load"] },
              { key: "0x9cf4e4", names: ["ccce216a59d326e4"], why: ["load"] },
              { key: "0x9cf4e8", names: ["95c078ce7bc467e2"], why: ["load"] },
              { key: "0x9cf4ec", names: ["431debec82077bf2"], why: ["load"] },
              { key: "0x9cf4f0", names: ["5c86f5a8ea4a7368"], why: ["load"] },
              { key: "0x9cf4f4", names: ["b7d177840ebb2217"], why: ["load"] },
              { key: "0x9cf4f8", names: ["981e5b3967260083"], why: ["load"] },
              { key: "0x9cf4fc", names: ["1c438aa8cb197cc6"], why: ["load"] },
              { key: "0x9cf500", names: ["0fc226118263e65d"], why: ["load"] },
              { key: "0x9cf504", names: ["7942e84ee77ffefd"], why: ["load"] },
              { key: "0x9cf508", names: ["4558505e43ad9527"], why: ["load"] },
              { key: "0x9cf50c", names: ["28db7aec06ac3524"], why: ["load"] },
              { key: "0x9cf510", names: ["6baade0e6ad44a50"], why: ["load"] },
              { key: "0x9cf514", names: ["0ffd0b7bae91e83c", "0c474a68bcff4e66"], why: ["load"] },
              { key: "0x9cf518", names: ["cc3d6b2176eba4a5"], why: ["load"] },
              { key: "0x9cf51c", names: ["12d7c24d30864b7f"], why: ["load"] },
              { key: "0x9cf520", names: ["845ea1957c08f00c"], why: ["load"] },
              { key: "0x9cf524", names: ["71c4d741f010ce31"], why: ["load"] },
              { key: "0x9cf528", names: ["13291c08152247c4"], why: ["load"] },
              { key: "0x9cf52c", names: ["e0c67046a3c83fbd"], why: ["load"] },
              { key: "0x9cf530", names: ["96abdb6afaa9e38d"], why: ["load"] },
              { key: "0x9cf534", names: ["df3a1b2f37ca9012"], why: ["load"] },
              { key: "0x9cf538", names: ["1bf0283a8976095d"], why: ["load"] },
              { key: "0x9cf53c", names: ["69049075bd3c5c3e"], why: ["load"] },
              { key: "0x9cf540", names: ["4d3825459428b055"], why: ["load"] },
              { key: "0x9cf544", names: ["3eeceb71042dec77"], why: ["load"] }
            ],
            club_comp: [
              { key: "0x9cf548", names: ["0657c37c95aceee8"], why: ["load", "season_save"] },
              { key: "0x9cf54c", names: ["e5d8d525100c7ac0"], why: ["load", "season_save"] },
              { key: "0x9cf550", names: ["c88ece689f3e506d"], why: ["load", "season_save"] },
              { key: "0x9cf554", names: ["58450f12ee2c8d1d"], why: ["load", "season_save"] },
              { key: "0x9cf558", names: ["b74d625cb3edd19b"], why: ["load", "season_save"] },
              { key: "0x9cf55c", names: ["1c82713180d651ed"], why: ["load", "season_save"] },
              { key: "0x9cf560", names: ["73d907b0b4d1a318"], why: ["load", "season_save"] },
              { key: "0x9cf564", names: ["b1d0d896c8a2e8f8"], why: ["load", "season_save"] },
              { key: "0x9cf568", names: ["6170897d87c026ad", "7373b6be77cd59fb", "7ebfec63a86dcf65"], why: ["load", "season_save"] },
              { key: "0x9cf56c", names: ["69be7f6733061c4a", "09bb1c913a969778"], why: ["load", "season_save"] },
              { key: "0x9cf570", names: ["f5d4ff17a0423e79"], why: ["load", "season_save"] },
              { key: "0x9cf574", names: ["435b7e8686f52aae"], why: ["load", "season_save"] },
              { key: "0x9cf578", names: ["fc762c330c97c8f4"], why: ["load", "season_save"] },
              { key: "0x9cf57c", names: ["9f09b38bfccef9c3"], why: ["load", "season_save"] },
              { key: "0x9cf580", names: ["2e0a79cc152650bf"], why: ["load", "season_save"] },
              { key: "0x9cf584", names: ["d60c14455e9a2dac"], why: ["load", "season_save"] },
              { key: "0x9cf588", names: ["0baa9dec791411ed"], why: ["load", "season_save"] },
              { key: "0x9cf58c", names: ["4fe60f841f1aadde"], why: ["load", "season_save"] },
              { key: "0x9cf590", names: ["bd3a1e3b2bdc7cf6"], why: ["load", "season_save"] },
              { key: "0x9cf594", names: ["8a645039a5ea0f5a"], why: ["load", "season_save"] },
              { key: "0x9cf598", names: ["cdd7e95f518a1b05", "f73199dcfaa9c9b6"], why: ["load", "season_save"] },
              { key: "0x9cf59c", names: ["00c94b6c88ca4c05"], why: ["load", "season_save"] },
              { key: "0x9cf5a0", names: ["8fbfd9893247cd29"], why: ["load", "season_save"] },
              { key: "0x9cf5a4", names: ["1b9bedd56bfc3e78"], why: ["load", "season_save"] },
              { key: "0x9cf5a8", names: ["d3009e66d11db01f"], why: ["load", "season_save"] },
              { key: "0x9cf5ac", names: ["e8b0db6473f6f213"], why: ["load", "season_save"] },
              { key: "0x9cf5b0", names: ["d31299d696c70839"], why: ["load", "season_save"] },
              { key: "0x9cf5b4", names: ["237906407a3043ec"], why: ["load", "season_save"] },
              { key: "0x9cf5b8", names: ["4e09cc8484dc4cbf"], why: ["load", "season_save"] },
              { key: "0x9cf5bc", names: ["f8d170cc99acef10"], why: ["load", "season_save"] },
              { key: "0x9cf5c0", names: ["e99fe6ec151c981e"], why: ["load", "season_save"] },
              { key: "0x9cf5c4", names: ["7b46109d256a0902"], why: ["load", "season_save"] },
              { key: "0x9cf5c8", names: ["3813e04618b42e0a"], why: ["load", "season_save"] },
              { key: "0x9cf5cc", names: ["1d6596042c4a5b48"], why: ["load", "season_save"] },
              { key: "0x9cf5d0", names: ["417aa0d6183f76d4"], why: ["load", "season_save"] },
              { key: "0x9cf5d4", names: ["b77fa76f8b52ebc0"], why: ["load", "season_save"] },
              { key: "0x9cf5d8", names: ["7ab7a2bc2918fab8", "4382fa26f7af9d22"], why: ["load", "season_save"] },
              { key: "0x9cf5dc", names: ["8e4051274574832a"], why: ["load", "season_save"] },
              { key: "0x9cf5e0", names: ["5fb7371e2c375bb0"], why: ["load", "season_save"] },
              { key: "0x9cf5e4", names: ["1448f85fb99121e4"], why: ["load", "season_save"] },
              { key: "0x9cf5e8", names: ["e88cabe293152499"], why: ["load", "season_save"] },
              { key: "0x9cf5ec", names: ["08c94c0524e6956e"], why: ["load", "season_save"] },
              { key: "0x9cf5f0", names: ["9bb1bc6ec384d2ab", "76e9bb31ba204bd8"], why: ["load", "season_save"] },
              { key: "0x9cf5f4", names: ["86721bc335bb42c1"], why: ["load", "season_save"] },
              { key: "0x9cf5f8", names: ["d4d32997650bf1ce"], why: ["load", "season_save"] },
              { key: "0x9cf5fc", names: ["9968cbb97e992e5e"], why: ["load", "season_save"] },
              { key: "0x9cf600", names: ["65f74bee091f8d9f"], why: ["load", "season_save"] },
              { key: "0x9cf604", names: ["5735b313f0a993c4"], why: ["load", "season_save"] },
              { key: "0x9cf608", names: ["b868316f49e24e00"], why: ["load", "season_save"] },
              { key: "0x9cf60c", names: ["71a9057c22ea0071", "b9915a3afb80331b"], why: ["load", "season_save"] },
              { key: "0x9cf610", names: ["be37800206371cd3", "d104eeaede2fdf92"], why: ["load", "season_save"] },
              { key: "0x9cf614", names: ["fc2a412561c5240d"], why: ["load", "season_save"] },
              { key: "0x9cf618", names: ["20af0d4cc6d6ba66"], why: ["load", "season_save"] },
              { key: "0x9cf61c", names: ["c38c752741fd260d"], why: ["load", "season_save"] },
              { key: "0x9cf620", names: ["496ba4105e4db677"], why: ["load", "season_save"] },
              { key: "0x9cf624", names: ["fde651f600048683"], why: ["load", "season_save"] },
              { key: "0x9cf628", names: ["89f209f0b087a288"], why: ["load", "season_save"] },
              { key: "0x9cf62c", names: ["cd2cc487cf59eb80"], why: ["load", "season_save"] },
              { key: "0x9cf630", names: ["d74f56233e602271"], why: ["load", "season_save"] },
              { key: "0x9cf634", names: ["fdd4c74b987e6c3e"], why: ["load", "season_save"] },
              { key: "0x9cf638", names: ["5df8ea72e3a5018e"], why: ["load", "season_save"] },
              { key: "0x9cf63c", names: ["1d15d97d4298bd78"], why: ["load", "season_save"] },
              { key: "0x9cf640", names: ["0c48e39c202f5432"], why: ["load", "season_save"] },
              { key: "0x9cf644", names: ["8e2364d773d8d6c9"], why: ["load", "season_save"] },
              { key: "0x9cf648", names: ["d2a571bef04fbd8b"], why: ["load", "season_save"] },
              { key: "0x9cf64c", names: ["4eff4b13f0de7e33", "961af34603c9abd2"], why: ["load", "season_save"] },
              { key: "0x9cf650", names: ["0be0509afb7e61d3", "46cb329bd0d38d20"], why: ["load", "season_save"] },
              { key: "0x9cf654", names: ["d8705229b0623bef"], why: ["load", "season_save"] },
              { key: "0x9cf658", names: ["54592cab08c0cacf"], why: ["load", "season_save"] },
              { key: "0x9cf65c", names: ["738380d20b452d8f", "a10648c4f1dc5409"], why: ["load", "season_save"] },
              { key: "0x9cf660", names: ["ef84d9fb74491105", "3f3dc693cf8c533f"], why: ["load", "season_save"] },
              { key: "0x9cf664", names: ["18db7beb9403359c", "5f2b4c8f93088a90", "655217b8d5bb9fde", "e19e4d1eb8849367"], why: ["load", "season_save"] },
              { key: "0x9cf668", names: ["4c448a406dcdf064"], why: ["load", "season_save"] },
              { key: "0x9cf66c", names: ["2de137ed67d52670", "e7ca5badbba2b39f", "1bdf83d22bdc9b7b"], why: ["load", "season_save"] },
              { key: "0x9cf670", names: ["ed6906c174ec4ef4", "722bacf17391318f"], why: ["load", "season_save"] },
              { key: "0x9cf674", names: ["dfa40098f709a5c2"], why: ["load", "season_save"] },
              { key: "0x9cf678", names: ["d3981267be905293"], why: ["load", "season_save"] },
              { key: "0x9cf67c", names: ["c7e082dd6855f39e"], why: ["load", "season_save"] },
              { key: "0x9cf680", names: ["fa4552eb62ff17d8"], why: ["load", "season_save"] },
              { key: "0x9cf684", names: ["6df24c372c044a0f"], why: ["load", "season_save"] },
              { key: "0x9cf688", names: ["091b5fb4c46dc1de"], why: ["load", "season_save"] },
              { key: "0x9cf68c", names: ["302d358fa45b1cdb", "a22390d614fac116"], why: ["load", "season_save"] },
              { key: "0x9cf690", names: ["71a5d5ac4414e99f"], why: ["load", "season_save"] },
              { key: "0x9cf694", names: ["5cf2982e1b5fcd88"], why: ["load", "season_save"] },
              { key: "0x9cf698", names: ["971a765cab391644"], why: ["load", "season_save"] },
              { key: "0x9cf69c", names: ["ac4d624c75637479"], why: ["load", "season_save"] },
              { key: "0x9cf6a0", names: ["1c0e233b17579f57"], why: ["load", "season_save"] },
              { key: "0x9cf6a4", names: ["1c5e9d9bb7c1b5a2"], why: ["load", "season_save"] },
              { key: "0x9cf6a8", names: ["3a9b7f4802c22f10"], why: ["load", "season_save"] },
              { key: "0x9cf6ac", names: ["a13eb88ddb95124f"], why: ["load", "season_save"] },
              { key: "0x9cf6b0", names: ["9abf077ed9e89637"], why: ["load", "season_save"] },
              { key: "0x9cf6b4", names: ["9eb1468ec5e5ea38"], why: ["load", "season_save"] },
              { key: "0x9cf6b8", names: ["02e9e8ec912f67a2"], why: ["load", "season_save"] },
              { key: "0x9cf6bc", names: ["2fd7350876826848"], why: ["load", "season_save"] },
              { key: "0x9cf6c0", names: ["8addaf1ef12b133a"], why: ["load", "season_save"] },
              { key: "0x9cf6c4", names: ["0d3ab8f817376731"], why: ["load", "season_save"] },
              { key: "0x9cf6c8", names: ["a5238763b30fbba8"], why: ["load", "season_save"] },
              { key: "0x9cf6cc", names: ["ff188a7f4d037e99"], why: ["load", "season_save"] },
              { key: "0x9cf6d0", names: ["ff7b215a44813ca4"], why: ["load", "season_save"] },
              { key: "0x9cf6d4", names: ["b15075df82317934"], why: ["load", "season_save"] },
              { key: "0x9cf6d8", names: ["2a5d27f225bb2117"], why: ["load", "season_save"] },
              { key: "0x9cf6dc", names: ["85e58bc83d7aca74"], why: ["load", "season_save"] },
              { key: "0x9cf6e0", names: ["986deedab066175d"], why: ["load", "season_save"] },
              { key: "0x9cf6e4", names: ["990462eecb6970c8", "f0307f23f41fb7a1"], why: ["load", "season_save"] },
              { key: "0x9cf6e8", names: ["5232506d9ffa154c", "75139c3f93b7b566", "2b6bf148e2c7bf55"], why: ["load", "season_save"] },
              { key: "0x9cf6ec", names: ["9a86d551813d7a9b"], why: ["load", "season_save"] },
              { key: "0x9cf6f0", names: ["5062911484fa9c78"], why: ["load", "season_save"] },
              { key: "0x9cf6f4", names: ["166d5fcef19d32fd"], why: ["load", "season_save"] },
              { key: "0x9cf6f8", names: ["8999d53b02b5b76e"], why: ["load", "season_save"] },
              { key: "0x9cf6fc", names: ["264a5b8eaa18327a"], why: ["load", "season_save"] },
              { key: "0x9cf700", names: ["6bf6dc44f62a2ca5"], why: ["load", "season_save"] },
              { key: "0x9cf704", names: ["e54d15f5490bb238"], why: ["load", "season_save"] },
              { key: "0x9cf708", names: ["1dc76f544c9f61b1", "4b3b9c6c6fd47984"], why: ["load", "season_save"] },
              { key: "0x9cf70c", names: ["375dd150479fa3ff"], why: ["load", "season_save"] },
              { key: "0x9cf710", names: ["21f4d47a7433fd9d"], why: ["load", "season_save"] },
              { key: "0x9cf714", names: ["fbef8d3214e2a1e1"], why: ["load", "season_save"] },
              { key: "0x9cf718", names: ["59bbd41b532a68d6", "048e9dc2ddac1ca5"], why: ["load", "season_save"] },
              { key: "0x9cf71c", names: ["05c25d46856a7321", "27dc3bff11bc47b2"], why: ["load", "season_save"] },
              { key: "0x9cf720", names: ["f6e504a2b8a2eead"], why: ["load", "season_save"] },
              { key: "0x9cf724", names: ["e2301e97796fee31"], why: ["load", "season_save"] },
              { key: "0x9cf728", names: ["57cb37793d499fa3"], why: ["load", "season_save"] },
              { key: "0x9cf72c", names: ["8823100349a4dba6"], why: ["load", "season_save"] },
              { key: "0x9cf730", names: ["af3cfe429b563f5b"], why: ["load", "season_save"] },
              { key: "0x9cf734", names: ["9adc5d32343a886d"], why: ["load", "season_save"] },
              { key: "0x9cf738", names: ["472ec7c6d095ee9b"], why: ["load", "season_save"] },
              { key: "0x9cf73c", names: ["bd9034320e95c32e"], why: ["load", "season_save"] },
              { key: "0x9cf740", names: ["9e457b891f397f46"], why: ["load", "season_save"] },
              { key: "0x9cf744", names: ["a7f587d90a515b66"], why: ["load", "season_save"] },
              { key: "0x9cf748", names: ["102f5b286d62cb40"], why: ["load", "season_save"] },
              { key: "0x9cf74c", names: ["6da86aad275ce5c8"], why: ["load", "season_save"] },
              { key: "0x9cf750", names: ["8a272e76f87425d0"], why: ["load", "season_save"] },
              { key: "0x9cf754", names: ["33f802e35a67c7f8"], why: ["load", "season_save"] },
              { key: "0x9cf758", names: ["6bbcee806009954c", "6ee9eb9c6869f710"], why: ["load", "season_save"] },
              { key: "0x9cf75c", names: ["f93ffc23e31b0523"], why: ["load", "season_save"] },
              { key: "0x9cf760", names: ["ca4b0ef36537dac7"], why: ["load", "season_save"] },
              { key: "0x9cf764", names: ["eb336099939bbfe0"], why: ["load", "season_save"] },
              { key: "0x9cf768", names: ["aceed276f9383db9", "123f66557d3d9851"], why: ["load", "season_save"] },
              { key: "0x9cf76c", names: ["1a615f9368723a44"], why: ["load", "season_save"] },
              { key: "0x9cf770", names: ["df76f321fd04fc5e"], why: ["load", "season_save"] },
              { key: "0x9cf774", names: ["5b9f598b894b11a0"], why: ["load", "season_save"] },
              { key: "0x9cf778", names: ["e3868f0895c637fe"], why: ["load", "season_save"] },
              { key: "0x9cf77c", names: ["430ca1e24932a888"], why: ["load", "season_save"] },
              { key: "0x9cf780", names: ["9a44b6dc16a51357"], why: ["load", "season_save"] },
              { key: "0x9cf784", names: ["2239eab230f68abb"], why: ["load", "season_save"] },
              { key: "0x9cf788", names: ["d70f37fd61e5bd0f"], why: ["load", "season_save"] },
              { key: "0x9cf78c", names: ["f1fb2e90822d2b2d", "440edba63bdf4b76"], why: ["load", "season_save"] },
              { key: "0x9cf790", names: ["56ecdecd2f15cb30"], why: ["load", "season_save"] },
              { key: "0x9cf794", names: ["cc343c2e64329c65"], why: ["load", "season_save"] },
              { key: "0x9cf798", names: ["f52df2295b986f55"], why: ["load", "season_save"] },
              { key: "0x9cf79c", names: ["4d322ef7aa54ecb1"], why: ["load", "season_save"] },
              { key: "0x9cf7a0", names: ["719798f97ffd8354", "aa396c9ca0507ca3"], why: ["load", "season_save"] },
              { key: "0x9cf7a4", names: ["d0b909dae4e22cfe"], why: ["load", "season_save"] },
              { key: "0x9cf7a8", names: ["7e9858bb9072303b"], why: ["load", "season_save"] },
              { key: "0x9cf7ac", names: ["c091ebb65f6451dc"], why: ["load", "season_save"] },
              { key: "0x9cf7b0", names: ["30b4278da98e997b", "441833bd49d10d34", "d5e2c094d0b38851"], why: ["load", "season_save"] },
              { key: "0x9cf7b4", names: ["21f16b3226d583e9"], why: ["load", "season_save"] },
              { key: "0x9cf7b8", names: ["a8520863d1c65298"], why: ["load", "season_save"] },
              { key: "0x9cf7bc", names: ["2c44c6fe95e8e436"], why: ["load", "season_save"] },
              { key: "0x9cf7c0", names: ["ef9750b7f47423d3", "fc2a412561c5240d"], why: ["load", "season_save"] },
              { key: "0x9cf7c4", names: ["d397ee74ce3c7883", "1b9bedd56bfc3e78"], why: ["load", "season_save"] },
              { key: "0x9cf7c8", names: ["5930b6e51da0f204", "d4d32997650bf1ce"], why: ["load", "season_save"] },
              { key: "0x9cf7cc", names: ["d6ae353f2b1d6b35", "e91447e2908e7c3a"], why: ["load", "season_save"] },
              { key: "0x9cf7d0", names: ["13e29036232bbd5a"], why: ["load", "season_save"] },
              { key: "0x9cf7d4", names: ["dd2ec82dced93213"], why: ["load", "season_save"] },
              { key: "0x9cf7d8", names: ["de336c090560e101"], why: ["load", "season_save"] },
              { key: "0x9cf7dc", names: ["a36a5c681ef6ada4"], why: ["load", "season_save"] },
              { key: "0x9cf7e0", names: ["90f8cccd6116075f"], why: ["load", "season_save"] },
              { key: "0x9cf7e4", names: ["d831ab2bc3c83fec"], why: ["load", "season_save"] },
              { key: "0x9cf7e8", names: ["cb88aa85382d26c8"], why: ["load", "season_save"] },
              { key: "0x9cf7ec", names: ["cf141f3e7d01fb51"], why: ["load", "season_save"] },
              { key: "0x9cf7f0", names: ["ce31173089eabf78"], why: ["load", "season_save"] },
              { key: "0x9cf7f4", names: ["19d3522c25764369"], why: ["load", "season_save"] },
              { key: "0x9cf7f8", names: ["4ba2268661ce2d6a"], why: ["load", "season_save"] },
              { key: "0x9cf7fc", names: ["db3921bcc2985201"], why: ["load", "season_save"] },
              { key: "0x9cf800", names: ["6bc7fd0e7ad6e472"], why: ["load", "season_save"] },
              { key: "0x9cf804", names: ["ac776655a84bf199"], why: ["load", "season_save"] },
              { key: "0x9cf808", names: ["b78f304e8cda8e2d"], why: ["load", "season_save"] },
              { key: "0x9cf80c", names: ["87ffbf1dd5df697d"], why: ["load", "season_save"] },
              { key: "0x9cf810", names: ["ca4f94a39958e765"], why: ["load", "season_save"] },
              { key: "0x9cf814", names: ["8ec3e799b5ffaaf7"], why: ["load", "season_save"] },
              { key: "0x9cf818", names: ["120676ad06bf533c"], why: ["load", "season_save"] },
              { key: "0x9cf81c", names: ["c0873d01e4bfa6a2"], why: ["load", "season_save"] },
              { key: "0x9cf820", names: ["83ca6ed107a56971"], why: ["load", "season_save"] },
              { key: "0x9cf824", names: ["e9fcb9f58ef46d7d"], why: ["load", "season_save"] },
              { key: "0x9cf82c", names: ["35fea8a55cf37df8"], why: ["code"] },
              { key: "0x9cf830", names: ["0f555360392ab0b8"], why: ["code"] },
              { key: "0x9cf834", names: ["fce53d2708cd34de"], why: ["code"] },
              { key: "0x9cf838", names: ["fad54916d2b099d6"], why: ["code"] },
              { key: "0x9cf83c", names: ["dfe6280efa5f5bef"], why: ["load", "season_save"] },
              { key: "0x9cf840", names: ["9258b5b7a0238007"], why: ["load", "season_save"] },
              { key: "0x9cf844", names: ["673eb7f2afebd918"], why: ["load", "season_save"] },
              { key: "0x9cf848", names: ["e410424d862ce13f"], why: ["load", "season_save"] },
              { key: "0x9cf84c", names: ["ae44ce9aa213c6b4"], why: ["load", "season_save"] },
              { key: "0x9cf850", names: ["6d6b36e16c1b6c90"], why: ["load", "season_save"] },
              { key: "0x9cf854", names: ["08c05fdca4c96e5f", "0985770531616961"], why: ["load", "season_save"] },
              { key: "0x9cf858", names: ["0b030baff92a085b"], why: ["load", "season_save"] },
              { key: "0x9cf85c", names: ["dca233c76ef35de0"], why: ["load", "season_save"] },
              { key: "0x9cf860", names: ["0504bb0af6b4411a"], why: ["load", "season_save"] },
              { key: "0x9cf864", names: ["86c9bc2ca0f85bcc"], why: ["load", "season_save"] },
              { key: "0x9cf868", names: ["9d9384d03fafb29b"], why: ["load", "season_save"] },
              { key: "0x9cf86c", names: ["1d4a7be51f4cbffa", "11385736300adf3b"], why: ["load", "season_save"] },
              { key: "0x9cf870", names: ["b1360eaf70315a2e", "45b6683c2e180206"], why: ["load", "season_save"] },
              { key: "0x9cf874", names: ["e019c55b469bdcd4"], why: ["load", "season_save"] },
              { key: "0x9cf878", names: ["b1530397c9f9c69d"], why: ["load", "season_save"] },
              { key: "0x9cf87c", names: ["2228bb74d2836083", "d561f14e8f19688e"], why: ["load", "season_save"] },
              { key: "0x9cf880", names: ["0b20778065cb79d1"], why: ["load", "season_save"] },
              { key: "0x9cf884", names: ["f694834609539c90"], why: ["load", "season_save"] },
              { key: "0x9cf888", names: ["609202988ed03a00"], why: ["load", "season_save"] },
              { key: "0x9cf88c", names: ["25c153c9f38826e7"], why: ["load", "season_save"] },
              { key: "0x9cf890", names: ["4236eb7b24c03c99"], why: ["load", "season_save"] },
              { key: "0x9cf894", names: ["200ead17a88d8dd6"], why: ["load", "season_save"] },
              { key: "0x9cf898", names: ["550a43a7fed0b27d"], why: ["load", "season_save"] },
              { key: "0x9cf89c", names: ["9c47819c4f505c39"], why: ["load", "season_save"] },
              { key: "0x9cf8a0", names: ["dbb0507bdfcbc98b"], why: ["load", "season_save"] },
              { key: "0x9cf8a4", names: ["2228bb74d2836083", "d561f14e8f19688e"], why: ["load", "season_save"] },
              { key: "0x9cf8a8", names: ["b41037665edbd8c3", "55eb4894feaac87c", "1cb4470fda9f2094"], why: ["load", "season_save"] },
              { key: "0x9cf8ac", names: ["711a0562894b5be9", "38f40c3ecec9975b", "ae806c439effac10"], why: ["load", "season_save"] },
              { key: "0x9cf8b0", names: ["5828f8e56eefd691", "f807c1ef7634ad42", "b368d05a0e4de859"], why: ["load", "season_save"] },
              { key: "0x9cf8b4", names: ["6eb88bb125852f19", "1dfe99f5f422b1aa", "c886ed30307e471b"], why: ["load", "season_save"] },
              { key: "0x9cf8b8", names: ["82f2b7746abf0030", "ed52ef63022c95b7", "72a1c6f3274a4fd8"], why: ["load", "season_save"] },
              { key: "0x9cf8bc", names: ["82bd08546b69bd21"], why: ["load", "season_save"] },
              { key: "0x9cf8c0", names: ["caf3d22107e02c69", "6c9583c5d33cf658"], why: ["load", "season_save"] },
              { key: "0x9cf8c4", names: ["0613567f793839b2"], why: ["load", "season_save"] },
              { key: "0x9cf8c8", names: ["bf5fd368672c0578"], why: ["load", "season_save"] },
              { key: "0x9cf8cc", names: ["3a4dce49c69e7c77"], why: ["load", "season_save"] },
              { key: "0x9cf8d8", names: ["468be65758098198"], why: ["load", "season_save"] },
              { key: "0x9cf8dc", names: ["ac720e9a9651ea44"], why: ["load", "season_save"] },
              { key: "0x9cf8e0", names: ["74592a8de1ab0be1"], why: ["load", "season_save"] },
              { key: "0x9cf8e4", names: ["36c4f6186790e1cf"], why: ["load", "season_save"] },
              { key: "0x9cf8e8", names: ["3cb10ef3cda947d6"], why: ["load", "season_save"] },
              { key: "0x9cf8ec", names: ["db3fecd29a39f00b"], why: ["load", "season_save"] },
              { key: "0x9cf8f0", names: ["8f69f161c13cab8f"], why: ["load", "season_save"] },
              { key: "0x9cf8f4", names: ["265741ad48453575"], why: ["load", "season_save"] },
              { key: "0x9cf8f8", names: ["bc89af815409017b"], why: ["load", "season_save"] },
              { key: "0x9cf8fc", names: ["2744cd80f5a5c82f", "6743ac51dec148e1"], why: ["code"] },
              { key: "0x9cf900", names: ["ce5c1aea19703f98"], why: ["load", "season_save"] },
              { key: "0x9cf904", names: ["6e3018156d300acb"], why: ["load", "season_save"] },
              { key: "0x9cf908", names: ["2cd07dfd56cb4f6e"], why: ["load", "season_save"] },
              { key: "0x9cf90c", names: ["13f84bf14d173018"], why: ["load", "season_save"] },
              { key: "0x9cf910", names: ["c0c7e8cc9b7dd61d"], why: ["load", "season_save"] },
              { key: "0x9cf914", names: ["e2e1e9220415ec1c"], why: ["load", "season_save"] },
              { key: "0x9cf918", names: ["7416c528aae93ef0"], why: ["load", "season_save"] },
              { key: "0x9cf91c", names: ["09d30fcb48cb7717"], why: ["load", "season_save"] },
              { key: "0x9cf920", names: ["a1388bb695adfd77"], why: ["load", "season_save"] },
              { key: "0x9cf924", names: ["08c447d8487cbaea"], why: ["load", "season_save"] },
              { key: "0x9cf928", names: ["5d880b1bd8d95649"], why: ["load", "season_save"] },
              { key: "0x9cf92c", names: ["bc36a6f3b1896fa5"], why: ["load", "season_save"] },
              { key: "0x9cf930", names: ["309fb68f90105d34"], why: ["load", "season_save"] },
              { key: "0x9cf934", names: ["92112f2feaa16011"], why: ["load", "season_save"] },
              { key: "0x9cf938", names: ["6d27932a82ec033c"], why: ["load", "season_save"] },
              { key: "0x9cf93c", names: ["d803839c998926c3"], why: ["load", "season_save"] },
              { key: "0x9cf940", names: ["53898a72f8d96154"], why: ["load", "season_save"] },
              { key: "0x9cf944", names: ["ee7c32abebd4d7ee"], why: ["load", "season_save"] },
              { key: "0x9cf948", names: ["bca7ef7eb5c74430"], why: ["load", "season_save"] },
              { key: "0x9cf94c", names: ["c2d135641148589f"], why: ["load", "season_save"] },
              { key: "0x9cf950", names: ["0dac877fc0924835"], why: ["load", "season_save"] },
              { key: "0x9cf954", names: ["7b31ac7993274e16"], why: ["load", "season_save"] },
              { key: "0x9cf958", names: ["20d05e72ec713671"], why: ["load", "season_save"] },
              { key: "0x9cf95c", names: ["e873c7dc65ab2dbf"], why: ["load", "season_save"] },
              { key: "0x9cf960", names: ["01a389725d62b0e5"], why: ["load", "season_save"] },
              { key: "0x9cf964", names: ["6a81029b2df3666d"], why: ["load", "season_save"] },
              { key: "0x9cf968", names: ["287e738aa8ceda36"], why: ["load", "season_save"] },
              { key: "0x9cf96c", names: ["2ddef9529bc4dab3"], why: ["load", "season_save"] },
              { key: "0x9cf970", names: ["f9b92de7e78594ce"], why: ["load", "season_save"] },
              { key: "0x9cf974", names: ["3d09a0d0e39fcc9f"], why: ["load", "season_save"] },
              { key: "0x9cf978", names: ["6256210fc6841c64"], why: ["load", "season_save"] },
              { key: "0x9cf97c", names: ["5fed603abaf6088e"], why: ["load", "season_save"] },
              { key: "0x9cf980", names: ["c0dff9a4c5a5737b"], why: ["load", "season_save"] },
              { key: "0x9cf984", names: ["fb2630e1d6697def"], why: ["load", "season_save"] },
              { key: "0x9cf988", names: ["6f3a4eedf20890e6"], why: ["load", "season_save"] },
              { key: "0x9cf98c", names: ["901b4736f792151c"], why: ["load", "season_save"] },
              { key: "0x9cf990", names: ["a91067a77b5f6d1d"], why: ["load", "season_save"] },
              { key: "0x9cf994", names: ["81e21e35ff0d538c"], why: ["load", "season_save"] },
              { key: "0x9cf998", names: ["671ebb668268543f"], why: ["load", "season_save"] },
              { key: "0x9cf99c", names: ["ba5e83d459aea3f1"], why: ["load", "season_save"] },
              { key: "0x9cf9a0", names: ["aa62ec570047cc25"], why: ["load", "season_save"] },
              { key: "0x9cf9a4", names: ["94e53e3fafb55954"], why: ["load", "season_save"] },
              { key: "0x9cf9a8", names: ["c511e860ba762a6c"], why: ["load", "season_save"] },
              { key: "0x9cf9ac", names: ["a42eae842a52adb1"], why: ["load", "season_save"] },
              { key: "0x9cf9b0", names: ["82105113f346300f"], why: ["load", "season_save"] },
              { key: "0x9cf9b4", names: ["bdb01781928c3f8d"], why: ["load", "season_save"] },
              { key: "0x9cf9b8", names: ["b80bf4919df1ca9a"], why: ["load", "season_save"] },
              { key: "0x9cf9bc", names: ["401ce9ad93f4cb49"], why: ["load", "season_save"] },
              { key: "0x9cf9c0", names: ["0600d82aa0bb568d"], why: ["load", "season_save"] },
              { key: "0x9cf9c4", names: ["af7481d741d7428d"], why: ["load", "season_save"] },
              { key: "0x9cf9c8", names: ["e5087c6dfcb4ebec"], why: ["load", "season_save"] },
              { key: "0x9cf9cc", names: ["304cc80ac437b2cd"], why: ["load", "season_save"] },
              { key: "0x9cf9d0", names: ["8a1d7d39a62ec2ea"], why: ["load", "season_save"] },
              { key: "0x9cf9d4", names: ["060ccabdf09c358d"], why: ["load", "season_save"] },
              { key: "0x9cf9d8", names: ["5d90a7297a60710f"], why: ["load", "season_save"] },
              { key: "0x9cf9dc", names: ["73cb77f65b1b37d5"], why: ["load", "season_save"] },
              { key: "0x9cf9e0", names: ["4e3a176bb3e74c1d"], why: ["load", "season_save"] },
              { key: "0x9cf9e4", names: ["f9f2e4d7663efd44"], why: ["load", "season_save"] },
              { key: "0x9cf9e8", names: ["b032051670787fed"], why: ["load", "season_save"] },
              { key: "0x9cf9ec", names: ["ec07f25808f8458e"], why: ["load", "season_save"] },
              { key: "0x9cf9f0", names: ["992d6f2b639dc884"], why: ["load", "season_save"] },
              { key: "0x9cf9f4", names: ["5999628ea8576bf4"], why: ["load", "season_save"] },
              { key: "0x9cf9f8", names: ["d32f1af4e8def961"], why: ["load", "season_save"] },
              { key: "0x9cf9fc", names: ["75a96d17cff8323a"], why: ["load", "season_save"] },
              { key: "0x9cfa00", names: ["ead9a3558b1692a8"], why: ["load", "season_save"] },
              { key: "0x9cfa04", names: ["0277ffaf6b435308"], why: ["load", "season_save"] }
            ],
            staff_comp: [
              { key: "0x9cfa20", names: ["1b660e35091d2d6e"], why: ["load"] },
              { key: "0x9cfa24", names: ["3ddc189a5a49dc5c"], why: ["load"] },
              { key: "0x9cfa28", names: ["75694b2029ffa53f"], why: ["load"] },
              { key: "0x9cfa2c", names: ["65995534ba39346a"], why: ["load"] },
              { key: "0x9cfa30", names: ["7a742256174261d1"], why: ["load"] },
              { key: "0x9cfa34", names: ["2d6b55c001385dc3"], why: ["load"] },
              { key: "0x9cfa38", names: ["784f458735c0f06b"], why: ["load"] },
              { key: "0x9cfa3c", names: ["a42f84c6609c9a2c"], why: ["load"] },
              { key: "0x9cfa40", names: ["d98c7463d23e53ca"], why: ["load"] },
              { key: "0x9cfa44", names: ["13ce552535c62a4d"], why: ["load"] },
              { key: "0x9cfa48", names: ["eb6bdaa91796ad89"], why: ["load"] },
              { key: "0x9cfa4c", names: ["8cdf33a21b652cac"], why: ["load"] },
              { key: "0x9cfa50", names: ["5969bf10e84befe3"], why: ["load"] },
              { key: "0x9cfa54", names: ["17dc83e8d2c1f298"], why: ["load"] },
              { key: "0x9cfa58", names: ["672967a8d479eca2"], why: ["load"] },
              { key: "0x9cfa5c", names: ["e520eb4ad177910f"], why: ["load"] },
              { key: "0x9cfa60", names: ["b2392e1748f28b97"], why: ["load"] },
              { key: "0x9cfa64", names: ["a43bf11fc6248783"], why: ["load"] },
              { key: "0x9cfa68", names: ["3781b102c6185f38"], why: ["load"] },
              { key: "0x9cfa6c", names: ["edd9e85d9abde6f3"], why: ["load"] },
              { key: "0x9cfa70", names: ["a42c815f0f278e78"], why: ["load"] },
              { key: "0x9cfa74", names: ["752c86adf723e99f"], why: ["load"] },
              { key: "0x9cfa78", names: ["e34755438b3b3b7f"], why: ["load"] },
              { key: "0x9cfa7c", names: ["4b78863cd64cb79c"], why: ["load"] },
              { key: "0x9cfa80", names: ["9362b3d8bf86db80"], why: ["load"] },
              { key: "0x9cfa84", names: ["4a76bf2e34d62c4f"], why: ["load"] },
              { key: "0x9cfa88", names: ["65b274b8e9b3734e"], why: ["load"] },
              { key: "0x9cfa8c", names: ["512963bb894c1f52"], why: ["load"] },
              { key: "0x9cfa90", names: ["6548b9b55b855b51"], why: ["load"] },
              { key: "0x9cfa94", names: ["c459cfc655115d1b"], why: ["load"] },
              { key: "0x9cfa98", names: ["5447262ddaa73606"], why: ["load"] },
              { key: "0x9cfa9c", names: ["f7cd2e0c189f1898"], why: ["load"] },
              { key: "0x9cfaa0", names: ["923960565f7ae25a"], why: ["load"] },
              { key: "0x9cfaa4", names: ["ead29c1954fd89fd"], why: ["load"] },
              { key: "0x9cfaa8", names: ["71058b49593fa359"], why: ["code"] },
              { key: "0x9cfaac", names: ["3adf27c7d9055a06"], why: ["load"] },
              { key: "0x9cfab0", names: ["74dbf56b06e5216a"], why: ["code"] },
              { key: "0x9cfab4", names: ["d9ed9c53821745eb"], why: ["load"] },
              { key: "0x9cfab8", names: ["dee8247d1b1e6931"], why: ["load"] },
              { key: "0x9cfabc", names: ["96d53f370af59b78"], why: ["load"] },
              { key: "0x9cfac0", names: ["cb38abd3fc6edf90"], why: ["load"] },
              { key: "0x9cfac4", names: ["b842c5220805c201"], why: ["load"] },
              { key: "0x9cfac8", names: ["4ecd7fb2ec333b1f"], why: ["load"] },
              { key: "0x9cfacc", names: ["a185055fc147c01a"], why: ["load"] },
              { key: "0x9cfad0", names: ["97f33e18546c0a43"], why: ["load"] },
              { key: "0x9cfad4", names: ["c3adb030a93d09c4"], why: ["load"] },
              { key: "0x9cfad8", names: ["5046d70668487850"], why: ["load"] },
              { key: "0x9cfadc", names: ["1a5bdf757461ed80"], why: ["load"] },
              { key: "0x9cfae0", names: ["95f29b8276c59fcf"], why: ["load"] },
              { key: "0x9cfae4", names: ["edf31e4f86e7b275"], why: ["load"] },
              { key: "0x9cfae8", names: ["37bb005ba1e99a04"], why: ["load"] },
              { key: "0x9cfaec", names: ["cb22d0cd4107d345"], why: ["load"] },
              { key: "0x9cfaf0", names: ["c1484e9ea861e7c1"], why: ["load"] },
              { key: "0x9cfaf4", names: ["f8aaa72caf08156e"], why: ["load"] },
              { key: "0x9cfaf8", names: ["c25da5108ded3cf5"], why: ["load"] },
              { key: "0x9cfafc", names: ["06dfd608ef23bb87"], why: ["load"] },
              { key: "0x9cfb00", names: ["7e0c5fc27e1fe7a2"], why: ["load"] },
              { key: "0x9cfb04", names: ["d0b47690f2a45203"], why: ["load"] },
              { key: "0x9cfb08", names: ["d680c1068a07df4b"], why: ["load"] },
              { key: "0x9cfb0c", names: ["264c5e76e1159a38"], why: ["load"] },
              { key: "0x9cfb10", names: ["a128a5f1892ff05a"], why: ["load"] },
              { key: "0x9cfb14", names: ["a13206711750bbf9"], why: ["load"] },
              { key: "0x9cfb18", names: ["f102283f558f7967"], why: ["load"] },
              { key: "0x9cfb1c", names: ["eb20c9059172b66a"], why: ["load"] },
              { key: "0x9cfb20", names: ["7057faa549c0a4d9"], why: ["load"] },
              { key: "0x9cfb24", names: ["269cb81df07a5143"], why: ["load"] },
              { key: "0x9cfb28", names: ["5400b2d75b81035b"], why: ["load"] },
              { key: "0x9cfb2c", names: ["f34e0d5a26a3569b"], why: ["load"] },
              { key: "0x9cfb30", names: ["a5738e6518f13078"], why: ["load"] },
              { key: "0x9cfb34", names: ["6217cb74687f3760"], why: ["load"] },
              { key: "0x9cfb38", names: ["8f9828da633b0008"], why: ["load"] },
              { key: "0x9cfb3c", names: ["9444c6796cb9d1a8"], why: ["load"] },
              { key: "0x9cfb40", names: ["45a5b4c136d02982"], why: ["load"] },
              { key: "0x9cfb44", names: ["42dd4af3729ccdff"], why: ["load"] },
              { key: "0x9cfb48", names: ["7eebabe484ec2b96"], why: ["load"] },
              { key: "0x9cfb4c", names: ["967cb7376c53efd2"], why: ["load"] },
              { key: "0x9cfb50", names: ["4c66bc8a1fd4817b"], why: ["load"] },
              { key: "0x9cfb54", names: ["7da7fb567ca76259"], why: ["load"] },
              { key: "0x9cfb58", names: ["155da2c9d71d22b4"], why: ["load"] },
              { key: "0x9cfb5c", names: ["aac5abed2e24427c"], why: ["load"] },
              { key: "0x9cfb60", names: ["ab5fcda87586b4e8"], why: ["load"] },
              { key: "0x9cfb64", names: ["3228d1288fca56e7"], why: ["load"] },
              { key: "0x9cfb68", names: ["2fea34ecc50db780"], why: ["load"] },
              { key: "0x9cfb6c", names: ["b8c0315c35c2639c"], why: ["load"] },
              { key: "0x9cfb70", names: ["54daa12d41d1cb76", "7ce5151b103ef02f"], why: ["load"] },
              { key: "0x9cfb74", names: ["37bd9e5f1cf1ec9f", "5976d17e9ba70dc2"], why: ["load"] },
              { key: "0x9cfb78", names: ["31fb114943c2f651", "bdace5e18c97b168"], why: ["load"] },
              { key: "0x9cfb7c", names: ["c6d89f0754e7940a"], why: ["load"] },
              { key: "0x9cfb80", names: ["c994f4ba8932784f"], why: ["load"] },
              { key: "0x9cfb84", names: ["0ad6b337152f2987"], why: ["load"] },
              { key: "0x9cfb88", names: ["3a7b2f8377444a7a"], why: ["load"] },
              { key: "0x9cfb8c", names: ["791bbd7f9dff84df"], why: ["load"] },
              { key: "0x9cfb90", names: ["11f494a6f8cd534e"], why: ["load"] },
              { key: "0x9cfb94", names: ["44ada863af196b71"], why: ["load"] },
              { key: "0x9cfb98", names: ["f6c2aeb035be469b"], why: ["load"] },
              { key: "0x9cfb9c", names: ["45423412736a7610"], why: ["load"] },
              { key: "0x9cfba0", names: ["718fd5e45533831e"], why: ["load"] },
              { key: "0x9cfba4", names: ["63ed34e96c0ce303"], why: ["load"] },
              { key: "0x9cfba8", names: ["6418eedb91f086d3"], why: ["load"] },
              { key: "0x9cfbac", names: ["939b7ee5d7d539f7"], why: ["load"] },
              { key: "0x9cfbb0", names: ["e521bf3948326dd8"], why: ["load"] },
              { key: "0x9cfbb4", names: ["ae11e295af24a512"], why: ["load"] },
              { key: "0x9cfbb8", names: ["ef682a1aa191bce5"], why: ["load"] },
              { key: "0x9cfbbc", names: ["6c7c7300999e934b"], why: ["load"] },
              { key: "0x9cfbc0", names: ["eb38ff112e559bc3"], why: ["load"] },
              { key: "0x9cfbc4", names: ["40624f89d071b2f6"], why: ["load"] },
              { key: "0x9cfbc8", names: ["027192e1b1850703"], why: ["load"] },
              { key: "0x9cfbcc", names: ["7a27f415d5206239"], why: ["load"] },
              { key: "0x9cfbd0", names: ["0b0ae886d22348de"], why: ["load"] },
              { key: "0x9cfbd4", names: ["450eaa9e8f3dd5dd"], why: ["load"] },
              { key: "0x9cfbd8", names: ["ee7be3c2c5ec6883"], why: ["load"] },
              { key: "0x9cfbdc", names: ["3dc437fbf2a850dd"], why: ["load"] },
              { key: "0x9cfbe0", names: ["a7b0278e4c33812d"], why: ["load"] },
              { key: "0x9cfbe4", names: ["cfac6be1507752bc"], why: ["load"] },
              { key: "0x9cfbe8", names: ["8846fb4fcd59198d"], why: ["load"] },
              { key: "0x9cfbec", names: ["d09aceda06a189bb"], why: ["load"] },
              { key: "0x9cfbf0", names: ["6f8ecf6dc478993e"], why: ["load"] },
              { key: "0x9cfbf4", names: ["34c83e333a1dfaba"], why: ["load"] },
              { key: "0x9cfbf8", names: ["95e6456f5fec58ed"], why: ["load"] },
              { key: "0x9cfbfc", names: ["2cb879bd7f0222c8"], why: ["load"] },
              { key: "0x9cfc00", names: ["a27287dd91752317"], why: ["load"] },
              { key: "0x9cfc04", names: ["31357244e1ebcf60"], why: ["load"] },
              { key: "0x9cfc08", names: ["0b6fe4639ee7c763"], why: ["load"] },
              { key: "0x9cfc0c", names: ["c1c50a1bd47ce313"], why: ["load"] },
              { key: "0x9cfc10", names: ["00a41cdf9d8cd9bb"], why: ["load"] },
              { key: "0x9cfc14", names: ["f6ad940915bb2c12"], why: ["load"] },
              { key: "0x9cfc18", names: ["875179fd2c6e63df"], why: ["load"] },
              { key: "0x9cfc1c", names: ["57500360340ca89f"], why: ["load"] },
              { key: "0x9cfc20", names: ["4ae636df886c24ed"], why: ["load"] },
              { key: "0x9cfc24", names: ["cbdbda1916ca8b11"], why: ["load"] },
              { key: "0x9cfc28", names: ["bb63c6a4a2e437e2"], why: ["load"] },
              { key: "0x9cfc2c", names: ["d18f165a67f82a70"], why: ["load"] },
              { key: "0x9cfc30", names: ["6c7769af38d08e6e"], why: ["load"] },
              { key: "0x9cfc34", names: ["9b5876c1a3b74b6d"], why: ["load"] },
              { key: "0x9cfc38", names: ["ff3c037a7e688dca"], why: ["load"] },
              { key: "0x9cfc3c", names: ["4870f394c434bb14"], why: ["load"] },
              { key: "0x9cfc40", names: ["a76bdbf4fb7e43a8"], why: ["load"] },
              { key: "0x9cfc44", names: ["51516dec7c2dffef"], why: ["load"] },
              { key: "0x9cfc48", names: ["c1f3052eefe6dccb"], why: ["load"] },
              { key: "0x9cfc4c", names: ["43693b51ed35fdf6"], why: ["load"] },
              { key: "0x9cfc50", names: ["0583b27acba9d962"], why: ["load"] },
              { key: "0x9cfc54", names: ["a9cffd701caad324"], why: ["load"] },
              { key: "0x9cfc58", names: ["e47a53d96fc8ec51"], why: ["load"] },
              { key: "0x9cfc5c", names: ["99a17aee6fe40efb", "a4f3729f512e483e"], why: ["load"] },
              { key: "0x9cfc60", names: ["ed9aa36b03edf6e7"], why: ["load"] },
              { key: "0x9cfc64", names: ["d013af0e9b3fd1d1"], why: ["load"] },
              { key: "0x9cfc68", names: ["8bfb8a67fc8364f4"], why: ["load"] },
              { key: "0x9cfc6c", names: ["99ea7957d8e41d34"], why: ["load"] },
              { key: "0x9cfc70", names: ["5641f1ce12ac55ed"], why: ["load"] },
              { key: "0x9cfc74", names: ["696e0408339680eb"], why: ["load"] },
              { key: "0x9cfc78", names: ["c050717f6f8bd5c5"], why: ["load"] },
              { key: "0x9cfc7c", names: ["c8708691e48c6f2c"], why: ["load"] },
              { key: "0x9cfc80", names: ["935106bdf8f5f5bf"], why: ["load"] },
              { key: "0x9cfc84", names: ["35f46b1bc2a8e2e2"], why: ["load"] },
              { key: "0x9cfc88", names: ["4786f91218e014fb"], why: ["load"] },
              { key: "0x9cfc8c", names: ["d444b6ae0f52bf92"], why: ["load"] },
              { key: "0x9cfc90", names: ["6e122c324ba8196a"], why: ["load"] },
              { key: "0x9cfc94", names: ["308f2121e4e5af1d"], why: ["load"] },
              { key: "0x9cfc98", names: ["d5c1aa3bf0d7ec31"], why: ["load"] },
              { key: "0x9cfc9c", names: ["c5acd1beefee8e1d", "92b7a82ab66f6c1f"], why: ["load"] },
              { key: "0x9cfca0", names: ["71338d2bed2ba05e", "675e2fea8f21a7f5"], why: ["load"] },
              { key: "0x9cfca4", names: ["1a39adf0dd2d74e1", "7da3e6407e8ecdb7"], why: ["load"] },
              { key: "0x9cfca8", names: ["0d350a501b3392be", "0a1d3ead990ea406"], why: ["load"] },
              { key: "0x9cfcac", names: ["a80b124527a64ef3", "526518c3370f6fc1"], why: ["load"] },
              { key: "0x9cfcb0", names: ["b596a4c772a84852", "c79d55cece3856cb"], why: ["load"] },
              { key: "0x9cfcb4", names: ["cd97981cba07699c"], why: ["load"] },
              { key: "0x9cfcb8", names: ["ff000309863760a8", "b53ea702f75208f4"], why: ["load"] },
              { key: "0x9cfcbc", names: ["252bfebb3592ae0b"], why: ["load"] },
              { key: "0x9cfcc0", names: ["80d7572f937f4799"], why: ["load"] },
              { key: "0x9cfcc4", names: ["475daa2e5c74b2ac"], why: ["load"] },
              { key: "0x9cfcc8", names: ["a378dab999dc817e"], why: ["load"] },
              { key: "0x9cfccc", names: ["25bf36a4bba43a03"], why: ["load"] },
              { key: "0x9cfcd0", names: ["18252a73cd8ee510"], why: ["load"] },
              { key: "0x9cfcd4", names: ["3c7b92213e161985"], why: ["load"] },
              { key: "0x9cfcd8", names: ["501efd408769a131"], why: ["load"] },
              { key: "0x9cfcdc", names: ["b0c4bd4d846a61b2"], why: ["load"] },
              { key: "0x9cfce0", names: ["79bdee352b8d97f5"], why: ["load"] },
              { key: "0x9cfce4", names: ["d6e984237abff708", "5a0f541e2fad3a1c"], why: ["load"] },
              { key: "0x9cfce8", names: ["f06916b35863b8dc"], why: ["load"] },
              { key: "0x9cfcec", names: ["25db01aecc59703e"], why: ["load"] },
              { key: "0x9cfcf0", names: ["e7869a1b46a2efd0"], why: ["load"] },
              { key: "0x9cfcf4", names: ["42cf61d1c3a7866b"], why: ["load"] },
              { key: "0x9cfcf8", names: ["24dee2f012f3eeab"], why: ["load"] },
              { key: "0x9cfcfc", names: ["f40079e1e22fc5d9"], why: ["load"] },
              { key: "0x9cfd00", names: ["816887bcd87e3d3c", "6d95f3e2c2be1470"], why: ["load"] },
              { key: "0x9cfd04", names: ["de5442f03860c03d", "94e7d2d36c75366d"], why: ["load"] },
              { key: "0x9cfd08", names: ["df6e985e4c02788b", "27df1cd71e9bb846"], why: ["load"] },
              { key: "0x9cfd0c", names: ["bfc56f2e2ff3b06b"], why: ["load"] },
              { key: "0x9cfd10", names: ["b5f9127c9b2cd94b"], why: ["load"] },
              { key: "0x9cfd14", names: ["81b9a957a8594ab0"], why: ["load"] },
              { key: "0x9cfd18", names: ["1114861cdaa00315"], why: ["load"] },
              { key: "0x9cfd1c", names: ["e519d94c7b4d6836"], why: ["load"] },
              { key: "0x9cfd20", names: ["80f5d9514ea19637"], why: ["load"] },
              { key: "0x9cfd24", names: ["0e4383a8487fb6c0"], why: ["load"] },
              { key: "0x9cfd28", names: ["94a8ada6efae1ea0"], why: ["load"] },
              { key: "0x9cfd2c", names: ["19db4b5ebaf50463"], why: ["load"] },
              { key: "0x9cfd30", names: ["5a39fd9f600e3a96"], why: ["load"] },
              { key: "0x9cfd34", names: ["67e936417114c533"], why: ["load"] },
              { key: "0x9cfd38", names: ["9cbe0991a105fdaf", "b16645952d45d269"], why: ["load"] },
              { key: "0x9cfd3c", names: ["acbddab8809bb9f2"], why: ["load"] },
              { key: "0x9cfd40", names: ["8cebf253cb6965b0"], why: ["load"] },
              { key: "0x9cfd44", names: ["ad1b2c6d60c33d44"], why: ["load"] },
              { key: "0x9cfd48", names: ["4aa7cd0f2d4811d9"], why: ["load"] },
              { key: "0x9cfd4c", names: ["70c92e8fa5cc6231"], why: ["load"] },
              { key: "0x9cfd50", names: ["d03fa910cffdc180"], why: ["load"] },
              { key: "0x9cfd54", names: ["a51a559a47181edf"], why: ["load"] },
              { key: "0x9cfd58", names: ["6d36ce2c61b73755", "8cf206ffba95ee57"], why: ["load"] },
              { key: "0x9cfd5c", names: ["fdab4826b4dafe8a"], why: ["load"] },
              { key: "0x9cfd60", names: ["0e2606da45e1c268"], why: ["load"] },
              { key: "0x9cfd64", names: ["aedbcb9a3be18129"], why: ["load"] },
              { key: "0x9cfd68", names: ["610ff8d3daf26360"], why: ["load"] },
              { key: "0x9cfd6c", names: ["d64465f9ce103a79"], why: ["load"] },
              { key: "0x9cfd70", names: ["eb48bbf51c4c16dd"], why: ["load"] },
              { key: "0x9cfd74", names: ["e98209c524cad714"], why: ["load"] },
              { key: "0x9cfd78", names: ["1ce870265677e5ff"], why: ["load"] },
              { key: "0x9cfd7c", names: ["26253888888925bd"], why: ["load"] },
              { key: "0x9cfd80", names: ["ed9ba028abf9fa54"], why: ["load"] },
              { key: "0x9cfd84", names: ["15eec398d1f477e5"], why: ["load"] },
              { key: "0x9cfd88", names: ["b5cbdae8b42278b3"], why: ["load"] },
              { key: "0x9cfd8c", names: ["4e04226f81c43f43"], why: ["load"] },
              { key: "0x9cfd90", names: ["6a4d33a3d3ac5fb6"], why: ["load"] },
              { key: "0x9cfd94", names: ["ff817c9bed3e9d54"], why: ["load"] },
              { key: "0x9cfd98", names: ["13191f6adc61c37d"], why: ["load"] },
              { key: "0x9cfd9c", names: ["52195775e5a0df00"], why: ["load"] },
              { key: "0x9cfda0", names: ["2d64e8354b75b953"], why: ["load"] },
              { key: "0x9cfda4", names: ["4b35a952670084d0"], why: ["load"] },
              { key: "0x9cfda8", names: ["617249ef6f9bdbc9"], why: ["load"] },
              { key: "0x9cfdac", names: ["3310fde31c4dfc6d"], why: ["load"] },
              { key: "0x9cfdb0", names: ["e1719015810f4089"], why: ["load"] },
              { key: "0x9cfdb4", names: ["aa31667928a6fc38"], why: ["load"] },
              { key: "0x9cfdb8", names: ["7c03e7dc96d7be11"], why: ["load"] },
              { key: "0x9cfdbc", names: ["eb007e38493ee1dc"], why: ["load"] },
              { key: "0x9cfdc0", names: ["a0f70cbb7972bb0d"], why: ["load"] },
              { key: "0x9cfdc4", names: ["f1ff7a96af16084f"], why: ["load"] },
              { key: "0x9cfdc8", names: ["02d5eda612a4d0e7"], why: ["load"] },
              { key: "0x9cfdcc", names: ["df46a8ab83bedf62"], why: ["load"] },
              { key: "0x9cfdd0", names: ["2b11d70aa2e83874"], why: ["load"] },
              { key: "0x9cfdd4", names: ["b156dc86d8ed1ad5"], why: ["load"] },
              { key: "0x9cfdd8", names: ["c15a8c80e2d47a94"], why: ["load"] },
              { key: "0x9cfddc", names: ["fcfa6396e5154d05"], why: ["load"] },
              { key: "0x9cfde0", names: ["051e0e4f828d72f5"], why: ["load"] },
              { key: "0x9cfde4", names: ["9668a48051d79ead"], why: ["load"] },
              { key: "0x9cfde8", names: ["7d71874aeb2e5568"], why: ["load"] },
              { key: "0x9cfdec", names: ["8563790c5c4def25"], why: ["load"] },
              { key: "0x9cfdf0", names: ["4ded14c0835dbf36"], why: ["load"] },
              { key: "0x9cfdf4", names: ["05b0c701a865281b"], why: ["load"] },
              { key: "0x9cfdf8", names: ["fc3d83ccc917fd87"], why: ["load"] },
              { key: "0x9cfdfc", names: ["38983ee4984b3fec"], why: ["load"] },
              { key: "0x9cfe00", names: ["c139e47c27ef5f12"], why: ["load"] },
              { key: "0x9cfe04", names: ["727b65795b2f86e2"], why: ["load"] },
              { key: "0x9cfe08", names: ["1c36f2caa91ce085"], why: ["load"] },
              { key: "0x9cfe0c", names: ["ab0b5752041df665"], why: ["load"] },
              { key: "0x9cfe10", names: ["a57f795eff123d1d"], why: ["load"] },
              { key: "0x9cfe14", names: ["60d326ff9961fa48"], why: ["load"] },
              { key: "0x9cfe18", names: ["177d11ba7eb6aac9"], why: ["load"] },
              { key: "0x9cfe1c", names: ["4a64db68986bdc78"], why: ["load"] },
              { key: "0x9cfe20", names: ["16e652819240702d"], why: ["load"] },
              { key: "0x9cfe24", names: ["04fc32c0ba3edefe"], why: ["load"] },
              { key: "0x9cfe28", names: ["5a21fbb6e6b94bad"], why: ["load"] },
              { key: "0x9cfe2c", names: ["2e4dd887991583c1"], why: ["load"] },
              { key: "0x9cfe30", names: ["6aad30a4b39c7708"], why: ["load"] },
              { key: "0x9cfe34", names: ["948ae2195351be98"], why: ["load"] },
              { key: "0x9cfe38", names: ["e52eafd3fffec43c"], why: ["load"] },
              { key: "0x9cfe3c", names: ["3ac054c440581c47"], why: ["load"] },
              { key: "0x9cfe40", names: ["0f145697fcf4f795"], why: ["load"] },
              { key: "0x9cfe44", names: ["dbd2bfb0fc5192bf"], why: ["load"] },
              { key: "0x9cfe48", names: ["688dd40ca37cb220"], why: ["load"] },
              { key: "0x9cfe4c", names: ["5d601ed179197512"], why: ["load"] },
              { key: "0x9cfe50", names: ["a762758526174323"], why: ["load"] },
              { key: "0x9cfe54", names: ["02024afa3e85c415"], why: ["load"] },
              { key: "0x9cfe58", names: ["6312a4e0ea717c2e"], why: ["load"] },
              { key: "0x9cfe5c", names: ["a265ae9dd9efad97"], why: ["load"] },
              { key: "0x9cfe60", names: ["ce7798e643c34c65"], why: ["load"] },
              { key: "0x9cfe64", names: ["108e171fd18c7d01"], why: ["load"] },
              { key: "0x9cfe68", names: ["24704ece1ae5f74f"], why: ["load"] },
              { key: "0x9cfe6c", names: ["9eac5339c7d897bf"], why: ["load"] },
              { key: "0x9cfe70", names: ["ada6281363812d91"], why: ["load"] },
              { key: "0x9cfe74", names: ["b27f500802e87dda"], why: ["load"] },
              { key: "0x9cfe78", names: ["69da46b952fde0d9"], why: ["load"] },
              { key: "0x9cfe7c", names: ["26f482810c87f7e8"], why: ["load"] },
              { key: "0x9cfe80", names: ["ab426a7b0d2a0aa8", "d99507dad5a91314"], why: ["load"] },
              { key: "0x9cfe84", names: ["28a9661bb87e95ff", "8a037231caeed11c"], why: ["load"] },
              { key: "0x9cfe88", names: ["86dd2a99785b2241", "30fd162f707fbb52"], why: ["load"] },
              { key: "0x9cfe8c", names: ["071dcb2f74ba5a38", "fa189e1d1b874f6b"], why: ["load"] },
              { key: "0x9cfe90", names: ["4819600695106f2d", "b32d4a3609247f25"], why: ["load"] },
              { key: "0x9cfe94", names: ["971e010bc950dbb2", "29c44fda9ad12b6b"], why: ["load"] },
              { key: "0x9cfe98", names: ["c733cbede3862790", "db03422a40118ff6"], why: ["load"] },
              { key: "0x9cfe9c", names: ["b8c4892f00ec0f89", "d13284b698008363"], why: ["load"] },
              { key: "0x9cfea0", names: ["a1316941685b7351"], why: ["load"] },
              { key: "0x9cfea4", names: ["68aad31a033f77c5"], why: ["load"] },
              { key: "0x9cfea8", names: ["5020be707dc07ee7"], why: ["load"] },
              { key: "0x9cfeac", names: ["e2c0a91bec867b94"], why: ["load"] },
              { key: "0x9cfeb0", names: ["997a6836447e59ef"], why: ["load"] },
              { key: "0x9cfeb4", names: ["2f6a23897212bc0d"], why: ["load"] },
              { key: "0x9cfeb8", names: ["69c38464feae7977"], why: ["load"] },
              { key: "0x9cfebc", names: ["df1541694717553f"], why: ["load"] },
              { key: "0x9cfec0", names: ["c530a31057a538be"], why: ["load"] },
              { key: "0x9cfec4", names: ["a6d1a05966177964"], why: ["load"] },
              { key: "0x9cfec8", names: ["d4e8725d2a3e8926"], why: ["load"] },
              { key: "0x9cfecc", names: ["ab789e900f3bb653"], why: ["load"] },
              { key: "0x9cfed0", names: ["315fe7ee18be5466"], why: ["load"] },
              { key: "0x9cfed4", names: ["f46d0dfd658c7f2f"], why: ["load"] },
              { key: "0x9cfed8", names: ["49b2ae1441b221dc"], why: ["load"] },
              { key: "0x9cfedc", names: ["08f8d12c6bfa008c"], why: ["load"] },
              { key: "0x9cfee0", names: ["482e5e3eb25bca6d"], why: ["load"] },
              { key: "0x9cfee4", names: ["28ddaf24fa678072"], why: ["load"] },
              { key: "0x9cfee8", names: ["b436bc13f496a38a"], why: ["load"] },
              { key: "0x9cfeec", names: ["ba0cf2fa287d1b23"], why: ["load"] },
              { key: "0x9cfef0", names: ["5a220a3b55498c46"], why: ["load"] },
              { key: "0x9cfef4", names: ["d5b5bf5218f66e31"], why: ["load"] },
              { key: "0x9cfef8", names: ["c276baffb2fe4a9f"], why: ["load"] },
              { key: "0x9cfefc", names: ["88b0a678b9b64389"], why: ["load"] },
              { key: "0x9cff00", names: ["3c553109d8008da1"], why: ["load"] },
              { key: "0x9cff04", names: ["a8a8ae36e9f2e0c4"], why: ["load"] },
              { key: "0x9cff08", names: ["7b822adb56806605"], why: ["load"] },
              { key: "0x9cff0c", names: ["e7d6fe948ea02422"], why: ["load"] },
              { key: "0x9cff10", names: ["e9f63c69a39f12d4"], why: ["load"] },
              { key: "0x9cff14", names: ["4f094fd66f34d104"], why: ["load"] },
              { key: "0x9cff18", names: ["c37fd898959ec428"], why: ["load"] },
              { key: "0x9cff1c", names: ["c0517613a51719e7"], why: ["load"] },
              { key: "0x9cff20", names: ["436f6fed66e9b33e"], why: ["load"] },
              { key: "0x9cff24", names: ["b636728d260b8ea5"], why: ["load"] },
              { key: "0x9cff28", names: ["1047405f491e319e"], why: ["load"] },
              { key: "0x9cff2c", names: ["68790b751594856d"], why: ["load"] },
              { key: "0x9cff30", names: ["c97e5d1a62ea4d70"], why: ["load"] },
              { key: "0x9cff34", names: ["021a65d50c5c4491"], why: ["load"] },
              { key: "0x9cff38", names: ["621b466b6c470917"], why: ["load"] },
              { key: "0x9cff3c", names: ["0db25f2859aa90de"], why: ["load"] },
              { key: "0x9cff40", names: ["c834921f418eaa74"], why: ["load"] },
              { key: "0x9cff44", names: ["b426852daa7a9524"], why: ["load"] },
              { key: "0x9cff48", names: ["fc5a8beb5f8175df"], why: ["load"] },
              { key: "0x9cff4c", names: ["c762ea66806ee5b3"], why: ["load"] },
              { key: "0x9cff50", names: ["16c474a7c07ee505"], why: ["load"] },
              { key: "0x9cff54", names: ["e62a1686aab8cba3"], why: ["load"] },
              { key: "0x9cff58", names: ["02c845c7a9e656e7"], why: ["load"] },
              { key: "0x9cff5c", names: ["16742dce1dd0ab12"], why: ["load"] },
              { key: "0x9cff60", names: ["dcb28f3848a2d084"], why: ["load"] },
              { key: "0x9cff64", names: ["4805ab20ba6537c5"], why: ["load"] },
              { key: "0x9cff68", names: ["c89beab41ec1d89b"], why: ["load"] },
              { key: "0x9cff6c", names: ["6532f436f8a7045f"], why: ["load"] },
              { key: "0x9cff70", names: ["a812999f02e801f6"], why: ["load"] },
              { key: "0x9cff74", names: ["dc99ce1b7ca01a5b"], why: ["load"] },
              { key: "0x9cff78", names: ["631a76f9a0c4dac2"], why: ["load"] },
              { key: "0x9cff7c", names: ["bcc32774745d351c"], why: ["load"] },
              { key: "0x9cff80", names: ["95a7f047494da32f"], why: ["load"] },
              { key: "0x9cff84", names: ["ceb26175300c9cff"], why: ["load"] },
              { key: "0x9cff88", names: ["dc06bab46bdcd39b"], why: ["load"] },
              { key: "0x9cff8c", names: ["7ffa80130462057d"], why: ["load"] },
              { key: "0x9cff90", names: ["70686998231c74bd"], why: ["load"] },
              { key: "0x9cff94", names: ["b96326ec587d1b82"], why: ["load"] },
              { key: "0x9cff98", names: ["d91dbe00ac7a7e7b"], why: ["load"] },
              { key: "0x9cff9c", names: ["95ebc5ae50e92ca9"], why: ["load"] },
              { key: "0x9cffa0", names: ["ed980f1ecaebe2b7"], why: ["load"] },
              { key: "0x9cffa4", names: ["6881921dc83e80cb"], why: ["load"] },
              { key: "0x9cffa8", names: ["ddfcfaaa93255316"], why: ["load"] },
              { key: "0x9cffac", names: ["ec8ac39a5a60e4fa"], why: ["load"] },
              { key: "0x9cffb0", names: ["8ef9d999060f2ab8"], why: ["load"] },
              { key: "0x9cffb4", names: ["f2d265a6151b9904"], why: ["load"] },
              { key: "0x9cffb8", names: ["798943ac8b8f5417"], why: ["load"] },
              { key: "0x9cffbc", names: ["3d05935b8641a978"], why: ["load"] },
              { key: "0x9cffc0", names: ["61c14f799768dbaf"], why: ["load"] },
              { key: "0x9cffc4", names: ["1047250e623d6f70"], why: ["load"] },
              { key: "0x9cffc8", names: ["550836262aa3157f"], why: ["load"] },
              { key: "0x9cffcc", names: ["0e707ce78ac6527f"], why: ["load"] },
              { key: "0x9cffd0", names: ["f3bcb21e6ec47d37"], why: ["load"] },
              { key: "0x9cffd4", names: ["2eeb64cf59505749"], why: ["load"] },
              { key: "0x9cffd8", names: ["44de3407e508fb90"], why: ["load"] },
              { key: "0x9cffdc", names: ["942d5cf551f7661b"], why: ["load"] },
              { key: "0x9cffe0", names: ["13804da24b7bb636"], why: ["load"] },
              { key: "0x9cffe4", names: ["b7fa5d44b89640e7"], why: ["load"] },
              { key: "0x9cffe8", names: ["b0611844db1c32d8"], why: ["load"] },
              { key: "0x9cffec", names: ["77ad52b0fb4b04db"], why: ["load"] },
              { key: "0x9cfff0", names: ["d686f5139097f063"], why: ["load"] },
              { key: "0x9cfff4", names: ["cf5ddb78429bf2b5"], why: ["load"] },
              { key: "0x9cfff8", names: ["5e7047703c35b8ee"], why: ["load"] },
              { key: "0x9cfffc", names: ["48e0a7921f4b9652"], why: ["load"] },
              { key: "0x9d0000", names: ["3f0583c4e0ab88da"], why: ["load"] },
              { key: "0x9d0004", names: ["4ae2d9ee2ca981b3"], why: ["load"] },
              { key: "0x9d0008", names: ["a6d24832381c2c41"], why: ["load"] },
              { key: "0x9d000c", names: ["5916942c871da33b"], why: ["load"] },
              { key: "0x9d0010", names: ["7b0a22a8277ea5b7"], why: ["load"] },
              { key: "0x9d0014", names: ["f0bcfd15fdf3accc"], why: ["load"] },
              { key: "0x9d0018", names: ["fea0e3b5e8e59c6a"], why: ["load"] },
              { key: "0x9d001c", names: ["6430b644f6dd3b9f"], why: ["load"] },
              { key: "0x9d0020", names: ["98d0b15e23158905"], why: ["load"] },
              { key: "0x9d0024", names: ["c975aaa4b0d7d5da"], why: ["load"] },
              { key: "0x9d0028", names: ["231109604615d6f4"], why: ["load"] },
              { key: "0x9d002c", names: ["386ea39d27c47cf1"], why: ["load"] },
              { key: "0x9d0030", names: ["4ff4c4c685fdc5a0"], why: ["load"] },
              { key: "0x9d0034", names: ["e52535a78441b4d5"], why: ["load"] },
              { key: "0x9d0038", names: ["4cdcefc3f705dc1d"], why: ["load"] },
              { key: "0x9d003c", names: ["404cc55e32e345a5"], why: ["load"] },
              { key: "0x9d0040", names: ["46b87ee9a4b0d06f"], why: ["load"] },
              { key: "0x9d0044", names: ["9c945433c3102d71"], why: ["load"] },
              { key: "0x9d0048", names: ["48baf3069b00230a"], why: ["load"] },
              { key: "0x9d004c", names: ["59a74b43009d5445"], why: ["load"] },
              { key: "0x9d0050", names: ["cd2685086ff52087"], why: ["load"] },
              { key: "0x9d0054", names: ["a0ef8e25ef8258aa"], why: ["load"] },
              { key: "0x9d0058", names: ["0dd063a6cd05be7d"], why: ["load"] },
              { key: "0x9d005c", names: ["71c82167731af1bb"], why: ["load"] },
              { key: "0x9d0060", names: ["a167e1a401bf9afe"], why: ["load"] },
              { key: "0x9d0064", names: ["28c41f95fea32510"], why: ["load"] },
              { key: "0x9d0068", names: ["212acee337115ae2"], why: ["load"] },
              { key: "0x9d006c", names: ["67628e8cdeaa0be1"], why: ["load"] },
              { key: "0x9d0070", names: ["13c7b36510371330"], why: ["load"] },
              { key: "0x9d0074", names: ["15bbc394385d32b0"], why: ["load"] },
              { key: "0x9d0078", names: ["118633d81dfffefc"], why: ["load"] },
              { key: "0x9d007c", names: ["4ffd3db77c92960d"], why: ["load"] },
              { key: "0x9d0080", names: ["d6520f5dcb7c8985"], why: ["load"] },
              { key: "0x9d0084", names: ["0c43decb73061e53"], why: ["load"] },
              { key: "0x9d0088", names: ["528322cc14267dc9"], why: ["load"] },
              { key: "0x9d008c", names: ["81f7989d21382772"], why: ["load"] },
              { key: "0x9d0090", names: ["2a7a2be52baec4d8"], why: ["load"] },
              { key: "0x9d0094", names: ["449e6be955961724"], why: ["load"] },
              { key: "0x9d0098", names: ["4f4e99e7379705a5"], why: ["load"] },
              { key: "0x9d009c", names: ["83a304c452b3bcfa"], why: ["load"] },
              { key: "0x9d00a0", names: ["6f50f6915a413292"], why: ["load"] }
            ],
            continent: [
              { key: "0x9cfa08", names: ["3f5053b3ae70794b"], why: ["load"] },
              { key: "0x9cfa0c", names: ["ee139bd0fd941847"], why: ["load"] },
              { key: "0x9cfa10", names: ["b11f203e8e6ce90d"], why: ["load"] },
              { key: "0x9cfa14", names: ["f45c8cbc670c054d"], why: ["load"] },
              { key: "0x9cfa18", names: ["939e97b9cdb02495"], why: ["load"] },
              { key: "0x9cfa1c", names: ["1c583b19501544cd"], why: ["load"] }
            ],
            colour: [
              { key: "0x9cf178", names: ["c006c7e3ab14d686"], why: ["load"] },
              { key: "0x9cf17c", names: ["018fa96a44715c90"], why: ["load"] },
              { key: "0x9cf180", names: ["30e5541d10738aa6"], why: ["load"] },
              { key: "0x9cf184", names: ["556e5577bec51577"], why: ["load"] },
              { key: "0x9cf188", names: ["8cd755a96615bac7"], why: ["load"] },
              { key: "0x9cf18c", names: ["b6cd51adde53ef51"], why: ["load"] },
              { key: "0x9cf190", names: ["7f779e8e0860dc12"], why: ["load"] },
              { key: "0x9cf194", names: ["7efd8d01f5cc8c4e"], why: ["load"] },
              { key: "0x9cf198", names: ["6c3279f32a911951"], why: ["code"] },
              { key: "0x9cf19c", names: ["e4bb679d976e9824"], why: ["load"] },
              { key: "0x9cf1a0", names: ["9103b12d6a36c25b"], why: ["load"] },
              { key: "0x9cf1a4", names: ["80c31f000e8ea589"], why: ["load"] },
              { key: "0x9cf1a8", names: ["25593fdc569dd494"], why: ["load"] },
              { key: "0x9cf1ac", names: ["e66a131f47b0829c"], why: ["load"] },
              { key: "0x9cf1b0", names: ["d8503e7b4075511b"], why: ["load"] },
              { key: "0x9cf1b4", names: ["7366aaa96f139afc"], why: ["load"] },
              { key: "0x9cf1b8", names: ["5a27d8703e31f1c4"], why: ["load"] },
              { key: "0x9cf1bc", names: ["fc7e6b3becac0033"], why: ["code"] },
              { key: "0x9cf1c0", names: ["e92c0a5db3a850f6"], why: ["load"] },
              { key: "0x9cf1c4", names: ["da7bbee4d36c1535"], why: ["load"] },
              { key: "0x9cf1c8", names: ["b968cfed328b2f2d"], why: ["load"] },
              { key: "0x9cf1cc", names: ["8d13c593ce7c54a0"], why: ["load"] },
              { key: "0x9cf1d0", names: ["91cbc675936cc5f2"], why: ["load"] },
              { key: "0x9cf1d4", names: ["c4f0182b8101b8fd"], why: ["load"] },
              { key: "0x9cf1d8", names: ["2964d4752985417a"], why: ["load"] },
              { key: "0x9cf1dc", names: ["8c9eaf33c50a5695"], why: ["load"] },
              { key: "0x9cf1e0", names: ["22e5f278260df9fa"], why: ["load"] },
              { key: "0x9cf1e4", names: ["dce8998163174389"], why: ["load"] },
              { key: "0x9cf1e8", names: ["389b6cdcd46d41e3"], why: ["load"] },
              { key: "0x9cf1ec", names: ["a67a41c8bc79d5da"], why: ["load"] },
              { key: "0x9cf1f0", names: ["24d7f03d8dc3c366"], why: ["load"] },
              { key: "0x9cf1f4", names: ["51e705e1e24b202b"], why: ["code"] },
              { key: "0x9cf1f8", names: ["fe434cbb6b10eafe"], why: ["code"] },
              { key: "0x9cf1fc", names: ["b1601f694b9d336c"], why: ["code"] }
            ]
          }
        },
        text_files: {
          note: "text files of a database. A database folder may hold its own copy of each; without one the game reads the file of its own Data folder (files.c data_dir_swap)",
          "player_setup.cfg": {
            note: "the injuries at the start, international retirements, loans, agreed future transfers, bans and retirements of a database. No .dat table holds injuries, loans or future transfers. The game reads the file at a new game (0x7a30c0, each line 0x7a3a10), and the flags COLOURBLIND and GERMAN at each program start: a save keeps the result, not the file",
            text_encoding: "windows-1252",
            line_end: "\r\n",
            line_note: "one entry a line: person_fields, then the fields of its line type, in that order. A text or club field is text between two double quotes, with no double quote and no # in it (there is no escape), and leading spaces in it are dropped (0x7a50b1). A number or day_month_year field stands without quotes. Fields are parted by one space. Leading spaces and tabs and blank lines are skipped (0x90cba0). A # starts a comment to the end of the line but does not end the line, so an app writes # only at the start of a line. The byte 0xff (y with diaeresis in windows-1252) ends the file, so no field may hold it. A quoted field is at most 99 bytes. The line count of the file's own header is not read. A line is at most 999 bytes. An app keeps every line it does not change as it is, comments and unknown types too, and writes at most one line of a type for one person. The game skips a line it cannot apply with no message (report mode -verifyplcfg shows boxes), except the boxes of FUTURE_TRANSFER and INT_RETIREMENT",
            person_fields: [
              { name: "type", kind: "text", note: "a key of line_types, upper case as written" },
              { name: "first_name", kind: "text", bytes_compared: 26 },
              { name: "common_name", kind: "text", bytes_compared: 26 },
              { name: "second_name", kind: "text", bytes_compared: 26 },
              { name: "club", kind: "club", bytes_compared: 51 }
            ],
            person_note: "the person is the first staff whose first, common and second names equal the three name fields (0x7a50f0): case counts, only the first 26 bytes are compared, and an empty field matches any name. With a club, the game looks in that club's squad, then at its manager; with an empty club it looks through every staff row in order (0x7a52e1), free agents included, so an empty club is the only way to name a free agent. No match: the line is skipped. Two matches: the first wins. The squad search compares the names of each squad player with no check for a missing name (0x7a518e; the search of every row has one, 0x7a530a), so a common_name that is not empty may stop the game at a squad player with no common name",
            kinds_note: "text: quoted text. club: quoted, club.name of the club or national side exactly as the database holds it, first 51 bytes compared, case counts. number: a whole number, - before a negative one. day_month_year: three numbers parted by spaces, day (1 to 31), month (1 to 12) and year, written with four digits; the day is not checked against the month (31 2 is 3 March, 0x549f70). A year of 0 to 9 means 2000 to 2009 and 10 to 99 means 1910 to 1999. The year must be 1980 to 2010 (a ban's end: at most 2010 and not before the year of the game); the rule option far_future_transfers lifts the last year of FUTURE_TRANSFER. In a game that starts after 2001 the Bosman Edition moves the years of a database's own file by the rule of its contract ends (src/recomp_rt/win/player_setup.c), so a database of a later season keeps the years of a 2001 start: an app writes the real year less the database's contract shift (season_dates_contract_shift, src/recomp_rt/win/season_dates.c: 0 for a database of 2001, D - 2001 for an Update Team database of season D). fee and wage: the money of staff.value and staff.wage",
            applied_note: "start: on the start date of the game, after the random starting injuries; before_start: before the game plays the days that lead up to the start date; national_teams: when the national teams are made; front_end: at each start of the program; never: only in report mode",
            line_types: {
              INJURY: { mask: 1, applied: "start", fields: [{ name: "injury", kind: "text", note: "a name of injuries, or PERMANENT_ or FUTURE_PERMANENT_ before a name" }, { name: "level", kind: "number", note: "one signed byte, -128 to 127 (0x62d250 takes the low byte). The game reads it only after a name that starts with PERMANENT_ or FUTURE_PERMANENT_ (0x7a4430..0x7a44c4), and then it must be there: without it the injury is 75 and not permanent, or the level is undefined (0x7a444d). An app writes 0 after a plain name. FUTURE_PERMANENT_: 0 stores nothing, a positive level is stored as it is, a negative one is a chance (random(-level / 10) must be 0, then level 1 is stored; the 3.9.68 file uses -20 and -30), and only some injuries can be stored (0x62d317..0x62d3d2). PERMANENT_: the level is used at 0x62d8ea..0x62da3c, a negative one again as a chance; what a positive one does is not known" }], note: "the player is injured from the start (Injury::add_injury 0x62d250). The game sets the length from the injury's base days with a random part for physio, age and injury proneness. FUTURE_PERMANENT_ only stores a recurring injury and its level. The person needs player data" },
              INT_RETIREMENT: { mask: 4, applied: "national_teams", fields: [], note: "the player has retired from international football. The game only makes his nation's national side a disliked club of his preferences row (0x7a4a30 calls 0x547e70): it fills a free slot of preferences.clubs 3 to 5, or a random one when all three are full. Nothing happens when he has no preferences row or is one of the side's favourite staff; when the side is one of his favourite clubs (preferences.clubs 0 to 2) the game only clears that one. A person with no nation gives an error box (0x53b3d0). A database can hold the same state in staff.dat: staff_file.preferences_clubs 3 to 5" },
              LOAN: { mask: 16, applied: "start", fields: [{ name: "to_club", kind: "club", bytes_compared: 51 }, { name: "start", kind: "day_month_year" }, { name: "end", kind: "day_month_year" }], note: "the player is on loan at to_club from start to end (TRANSFER_MANAGER::add_config_loan 0x8bf400). The game signs it only when start is on or before the game date and end on or after it, to_club has fewer than 50 players, and the player has a contract and no loan. A contract that ends before the loan is moved to the loan's end" },
              FUTURE_TRANSFER: { mask: 8, applied: "start", fields: [{ name: "to_club", kind: "club", bytes_compared: 51 }, { name: "date", kind: "day_month_year" }, { name: "fee", kind: "number" }, { name: "wage", kind: "number" }, { name: "contract_years", kind: "number" }], note: "the player joins to_club on date (0x8bf060, then the dated future transfers 0x8cb9a0). fee -1 is the player's value, wage -1 the game's own wage (0x8bf21b); contract_years at most 10, below 1 a random 2 to 5. A player who already has an offer gets an Error box and the line is skipped. The person needs player data" },
              RETIREMENT: { mask: 512, applied: "before_start", fields: [{ name: "date", kind: "day_month_year" }], note: "the person retires on date (PLAYER_REGEN::add_retirement 0x7a8510)" },
              DRUGS: { mask: 256, applied: "before_start", fields: [{ name: "end", kind: "day_month_year" }], note: "a ban for drugs to end (ban type 5)" },
              NANDROLONE: { mask: 256, applied: "before_start", fields: [{ name: "end", kind: "day_month_year" }], note: "the same as DRUGS" },
              MISCONDUCT: { mask: 4096, applied: "before_start", fields: [{ name: "end", kind: "day_month_year" }], note: "a ban for misconduct to end (ban type 3)" },
              FALSE_PASSPORT: { mask: 2048, applied: "before_start", fields: [{ name: "end", kind: "day_month_year" }], note: "a ban for a false passport to end (ban type 6)" },
              MANAGER_CONF: { mask: 2, applied: "start", fields: [{ name: "confidence", kind: "number" }], note: "the board's confidence in the club's manager (0x7a46a6); the person is the manager of club" },
              AWOL: { mask: 64, applied: "never", fields: [], note: "no effect in a game" },
              ARSE: { mask: 32, applied: "start", fields: [], note: "a flag of the game's own data" },
              PRESET_TACTICS: { mask: 8192, applied: "start", fields: [], note: "a flag of the game's own data" },
              COLOURBLIND: { mask: 1024, applied: "front_end", fields: [], note: "a flag of the game's own data" },
              GERMAN: { mask: 128, applied: "front_end", fields: [], note: "a flag of the game's own data" }
            },
            injuries_note: "injuries: the names that give their own injury. The game compares the first bytes_compared bytes of a name with each name of its list in the code's order and takes the first that is equal (0x7a32e0). So the names of injury_aliases, and other names that share those bytes (CUT_HEAD gives 47), give another injury, and a name that matches none gives default_injury (0x7a39fd). An app writes only names of injuries",
            injuries: [
              { name: "COLD", bytes_compared: 4, id: 0 },
              { name: "FLU", bytes_compared: 3, id: 1 },
              { name: "VIRUS", bytes_compared: 5, id: 2 },
              { name: "FOOD_POISONING", bytes_compared: 10, id: 3 },
              { name: "SERIOUS_VIRAL_INFECTION", bytes_compared: 10, id: 4 },
              { name: "TWISTED_ANKLE", bytes_compared: 10, id: 5 },
              { name: "SPRAINED_ANKLE", bytes_compared: 10, id: 6 },
              { name: "DAMAGED_FOOT", bytes_compared: 10, id: 7 },
              { name: "STUBBED_TOE", bytes_compared: 10, id: 8 },
              { name: "DAMAGED_HEEL", bytes_compared: 10, id: 9 },
              { name: "BROKEN_TOE", bytes_compared: 10, id: 10 },
              { name: "STRAINED_ANKLE_LIG", bytes_compared: 15, id: 11 },
              { name: "DAMAGED_ACHILLES_TEN", bytes_compared: 15, id: 12 },
              { name: "CHEMOTHERAPY", bytes_compared: 10, id: 80 },
              { name: "TORN_ANKLE_LIG", bytes_compared: 10, id: 13 },
              { name: "BROKEN_ANKLE", bytes_compared: 10, id: 14 },
              { name: "BROKEN_FOOT", bytes_compared: 10, id: 15 },
              { name: "BRUISED_SHIN", bytes_compared: 10, id: 16 },
              { name: "CALF_STRAIN", bytes_compared: 10, id: 17 },
              { name: "TORN_CALF_MUSCLE", bytes_compared: 10, id: 18 },
              { name: "GASHED_LEG_1", bytes_compared: 10, id: 19 },
              { name: "SHIN_SPLINTS", bytes_compared: 10, id: 20 },
              { name: "BROKEN_LEG_1", bytes_compared: 10, id: 21 },
              { name: "TWISTED_KNEE", bytes_compared: 10, id: 22 },
              { name: "STRAINED_KNEE_LIG", bytes_compared: 10, id: 23 },
              { name: "DAMAGED_KNEE_CAP", bytes_compared: 10, id: 24 },
              { name: "TORN_KNEE_LIG", bytes_compared: 10, id: 26 },
              { name: "DAMAGED_CRUCIATE_LIG", bytes_compared: 10, id: 27 },
              { name: "PULLED_HAMSTRING", bytes_compared: 10, id: 28 },
              { name: "BRUISED_THIGH", bytes_compared: 10, id: 29 },
              { name: "THIGH_STRAIN", bytes_compared: 10, id: 30 },
              { name: "TORN_HAMSTRING", bytes_compared: 10, id: 31 },
              { name: "DEAD_LEG", bytes_compared: 10, id: 32 },
              { name: "GROIN_STRAIN", bytes_compared: 10, id: 35 },
              { name: "TORN_GROIN_MUSCLE", bytes_compared: 10, id: 36 },
              { name: "HIP_INJURY", bytes_compared: 5, id: 37 },
              { name: "BROKEN_PELVIS", bytes_compared: 10, id: 38 },
              { name: "BRUISED_RIB", bytes_compared: 10, id: 39 },
              { name: "CHEST_INJURY", bytes_compared: 10, id: 40 },
              { name: "BACK_STRAIN", bytes_compared: 10, id: 41 },
              { name: "FRACTURED_RIBS", bytes_compared: 14, id: 42 },
              { name: "BROKEN_RIBS", bytes_compared: 10, id: 43 },
              { name: "SLIPPED_DISC", bytes_compared: 10, id: 44 },
              { name: "DAMAGED_SPINE", bytes_compared: 10, id: 45 },
              { name: "STUBBED_FINGER", bytes_compared: 10, id: 46 },
              { name: "CUT_HAND", bytes_compared: 5, id: 47 },
              { name: "BROKEN_FINGER", bytes_compared: 10, id: 48 },
              { name: "BROKEN_HAND", bytes_compared: 10, id: 49 },
              { name: "SPRAINED_WRIST", bytes_compared: 10, id: 50 },
              { name: "DAMAGED_ELBOW", bytes_compared: 10, id: 52 },
              { name: "FRACTURED_WRIST", bytes_compared: 15, id: 53 },
              { name: "GASHED_ARM", bytes_compared: 5, id: 54 },
              { name: "FRACTURED_ARM", bytes_compared: 13, id: 55 },
              { name: "BROKEN_WRIST", bytes_compared: 10, id: 56 },
              { name: "BROKEN_ARM", bytes_compared: 10, id: 57 },
              { name: "DAMAGED_SHOULDER", bytes_compared: 10, id: 58 },
              { name: "DISLOCATED_SHOULDER", bytes_compared: 10, id: 59 },
              { name: "BROKEN_SHOULDER", bytes_compared: 10, id: 60 },
              { name: "STRAINED_NECK", bytes_compared: 10, id: 61 },
              { name: "DAMAGED_NECK", bytes_compared: 10, id: 62 },
              { name: "BROKEN_COLLARBONE", bytes_compared: 10, id: 63 },
              { name: "BRUISED_HEAD", bytes_compared: 10, id: 64 },
              { name: "FACIAL_INJURY", bytes_compared: 10, id: 65 },
              { name: "BRUISED_JAW", bytes_compared: 10, id: 67 },
              { name: "CONCUSSION", bytes_compared: 5, id: 68 },
              { name: "BROKEN_NOSE", bytes_compared: 5, id: 69 },
              { name: "FRACTURED_JAW", bytes_compared: 13, id: 70 },
              { name: "FRACTURED_CHEEKBONE", bytes_compared: 19, id: 72 },
              { name: "ARTHRITIS", bytes_compared: 8, id: 76 }
            ],
            injury_aliases: [
              { name: "DAMAGED_KNEE_CART", bytes_compared: 10, id: 24 },
              { name: "GASHED_LEG_2", bytes_compared: 10, id: 19 },
              { name: "BROKEN_LEG_2", bytes_compared: 10, id: 21 },
              { name: "GASHED_HEAD", bytes_compared: 5, id: 54 },
              { name: "DISLOCATED_JAW", bytes_compared: 10, id: 59 },
              { name: "BROKEN_CHEEKBONE", bytes_compared: 10, id: 69 },
              { name: "BROKEN_JAW", bytes_compared: 10, id: 69 }
            ],
            default_injury: 75
          }
        }
      };
    }
  });

  // lib/cm0102-core/dist/src/scout/inmatch.js
  var require_inmatch = __commonJS({
    "lib/cm0102-core/dist/src/scout/inmatch.js"(exports, module) {
      "use strict";
      var RELATIVE = [];
      function setRelative(list) {
        RELATIVE = list;
      }
      var bonus = (on, v, threshold, power) => on && v > threshold ? threshold + Math.pow(v - threshold, power) : v;
      var DEPENDENT = [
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
      var LABELS = {
        Acceleration: "Acceleration",
        Aggression: "Aggression",
        Agility: "Agility",
        Anticipation: "Anticipation",
        Balance: "Balance",
        Bravery: "Bravery",
        Corners: "Corners",
        Crossing: "Crossing",
        Decisions: "Decisions",
        Dribbling: "Dribbling",
        Finishing: "Finishing",
        FreeKicks: "Set Pieces",
        Handling: "Handling",
        Heading: "Heading",
        LongShots: "Long Shots",
        Marking: "Marking",
        Movement: "Off The Ball",
        OneOnOnes: "One On Ones",
        PlayerPace: "Pace",
        Passing: "Passing",
        Penalties: "Penalties",
        Positioning: "Positioning",
        Reflexes: "Reflexes",
        Stamina: "Stamina",
        Strength: "Strength",
        Tackling: "Tackling",
        ThrowIns: "Throw Ins",
        Vision: "Creativity"
      };
      function dependent(f, raw, ca, ctx = {}) {
        const a = Math.trunc(ca / 2) + 80;
        const hi = a > 150;
        let r = raw;
        if (f === "Movement") {
          if (ctx.age > 36)
            r = raw * 0.75;
          else if (ctx.defensiveMidfielder === 20)
            r = raw * 0.85;
        } else if (f === "Vision" && raw > 10) {
          if (ca < 80)
            r = 10 + (raw - 10) * 0.75;
          else if (ca < 125)
            r = 10 + (raw - 10) * 0.85;
        }
        let v = (2 * r + a) * 0.1;
        switch (f) {
          case "Anticipation":
            v = Math.max(0, v + 0.23) / 2 + 5;
            break;
          case "Crossing":
          case "Finishing":
            v = bonus(hi, v, 16, 1.25);
            break;
          case "Heading":
            v = bonus(hi, v, 18, 1.2);
            break;
          case "Marking":
          case "Positioning":
            v = bonus(hi, v, 16, 1.2);
            break;
          case "Movement":
            v = (v + 0.13) * 0.65 + 7;
            break;
          case "Passing":
            v = bonus(hi, v, 18, 1.25);
            break;
          case "Vision":
            v = bonus(hi, v, 17, 1.2);
            break;
          default:
            break;
        }
        return Math.max(0, v);
      }
      function independent(f, shown) {
        let v = shown;
        switch (f) {
          case "Acceleration":
          case "PlayerPace":
            v = bonus(true, shown * 2 / 3 + 0.2, 12, 1.25);
            break;
          case "Agility":
          case "Balance":
          case "Bravery":
          case "Corners":
          case "Strength":
            v = shown * 0.5 + 0.2;
            break;
          case "Aggression":
            v = shown * 0.5;
            break;
          case "FreeKicks":
            v = shown * 0.57 + 0.2;
            break;
          case "Stamina":
            v = shown * 0.65 + 7.25;
            break;
          default:
            break;
        }
        return Math.max(0, v);
      }
      var FIELDS = Object.keys(LABELS);
      var isDependent = new Set(DEPENDENT);
      function value(p, f, age) {
        if (isDependent.has(f)) {
          if (!p.raw)
            return null;
          const i = RELATIVE.indexOf(f);
          return dependent(f, p.raw[i], p.CurrentAbility, { age, defensiveMidfielder: p.DefensiveMidfielder });
        }
        return independent(f, p[f]);
      }
      var fmt = (v) => v === null || v === void 0 ? "-" : v.toFixed(1);
      module.exports = { FIELDS, LABELS, DEPENDENT, dependent, independent, value, fmt, setRelative };
    }
  });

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
      var core = require_src();
      var SCHEMA_JSON = require_schema2();
      var schemaCache = null;
      function schema() {
        return schemaCache || (schemaCache = core.loadSchema(SCHEMA_JSON));
      }
      function decodeCString(u8, start, len) {
        return core.decodeText(u8, start, len);
      }
      function encodeWindows1252(s) {
        const out = [];
        for (const ch of s) {
          let b;
          try {
            b = core.encodeTextBytes(ch);
          } catch (e) {
            b = [63];
          }
          out.push(b.length === 1 ? b[0] : 63);
        }
        return Uint8Array.from(out);
      }
      var PLAYER_FIELDS = {
        ID: "id",
        SquadNumber: "unknown_04",
        CurrentAbility: "current_ability",
        PotentialAbility: "potential_ability",
        HomeReputation: "home_reputation",
        CurrentReputation: "current_reputation",
        WorldReputation: "world_reputation",
        Goalkeeper: "goalkeeper",
        Sweeper: "sweeper",
        Defender: "defender",
        DefensiveMidfielder: "defensive_midfielder",
        Midfielder: "midfielder",
        AttackingMidfielder: "attacking_midfielder",
        Attacker: "attacker",
        WingBack: "wing_back",
        RightSide: "right_side",
        LeftSide: "left_side",
        Central: "centre",
        FreeRole: "free_role",
        Acceleration: "acceleration",
        Aggression: "aggression",
        Agility: "agility",
        Anticipation: "anticipation",
        Balance: "balance",
        Bravery: "bravery",
        Consistency: "consistency",
        Corners: "corners",
        Crossing: "crossing",
        Decisions: "decisions",
        Dirtiness: "dirtiness",
        Dribbling: "dribbling",
        Finishing: "finishing",
        Flair: "flair",
        FreeKicks: "free_kicks",
        Handling: "handling",
        Heading: "heading",
        ImportantMatches: "important_matches",
        InjuryProneness: "injury_proneness",
        Jumping: "jumping",
        Leadership: "leadership",
        LeftFoot: "left_foot",
        LongShots: "long_shots",
        Marking: "marking",
        Movement: "movement",
        NaturalFitness: "natural_fitness",
        OneOnOnes: "one_on_ones",
        PlayerPace: "pace",
        Passing: "passing",
        Penalties: "penalties",
        Positioning: "positioning",
        Reflexes: "reflexes",
        RightFoot: "right_foot",
        Stamina: "stamina",
        Strength: "strength",
        Tackling: "tackling",
        Teamwork: "teamwork",
        Technique: "technique",
        ThrowIns: "throw_ins",
        Versatility: "versatility",
        Vision: "vision",
        WorkRate: "work_rate",
        PlayerMorale: "unknown_45"
      };
      var RELATIVE = core.relativeFields(schema()).map((c) => Object.keys(PLAYER_FIELDS).find((k) => PLAYER_FIELDS[k] === c));
      require_inmatch().setRelative(RELATIVE);
      function ratingFromRaw(raw, a) {
        return core.ratingFromRaw(schema(), raw > 127 ? raw - 256 : raw, a);
      }
      function isScaled(k, goalkeeper) {
        return core.isScaled(schema(), PLAYER_FIELDS[k] || k, goalkeeper);
      }
      function playerConvert(p) {
        const ctx = { currentAbility: p.CurrentAbility, goalkeeper: p.Goalkeeper };
        p.raw = Int8Array.from(RELATIVE, (k) => (p[k] > 127 ? p[k] - 256 : p[k]) | 0);
        for (const k of RELATIVE) {
          if (p[k] === void 0) continue;
          p[k] = core.playerRating(schema(), PLAYER_FIELDS[k], p[k] > 127 ? p[k] - 256 : p[k], ctx);
        }
      }
      var u8v = (v) => v & 255;
      var u16v = (v) => v & 65535;
      var i8v = (v) => v << 24 >> 24;
      var chr = (v) => v ? core.decodeText(Uint8Array.of(v), 0, 1) : "";
      var asDate = (d) => d ? { day: d.day & 65535, year: d.year, leap: d.leap | 0 } : { day: 0, year: 0, leap: 0 };
      var i32of = (b) => b[0] | b[1] << 8 | b[2] << 16 | b[3] << 24;
      var NATION = {
        ID: "id",
        Name: "name",
        GenderName: ["unknown_037", chr],
        ShortName: "second_name",
        GenderShortName: ["unknown_052", chr],
        ThreeLetterName: "code",
        Nationality: "nationality",
        Continent: "continent",
        Region: "sub_region",
        ActualRegion: "region",
        FirstLanguage: "language_1",
        SecondLanguage: "language_2",
        ThirdLanguage: "language_3",
        Capital: "city",
        StateOfDevelopment: "state_of_development",
        GroupMembership: "eu_membership",
        NationalStadium: "stadium",
        GameImportance: "game_importance",
        LeagueStandard: "league_standard",
        NumberClubs: "number_of_clubs",
        NumberStaff: "number_of_staff",
        UpdateDay: ["unknown_08c", (a) => a[0] | a[1] << 8],
        Reputation: "reputation",
        ForeColour1: ["colours", 0],
        BackColour1: ["colours", 1],
        ForeColour2: ["colours", 2],
        BackColour2: ["colours", 3],
        ForeColour3: ["colours", 4],
        BackColour3: ["colours", 5],
        FIFACoefficient: "fifa_ranking_points",
        FIFACoefficient91: ["fifa_points_past", 0],
        FIFACoefficient92: ["fifa_points_past", 1],
        FIFACoefficient93: ["fifa_points_past", 2],
        FIFACoefficient94: ["fifa_points_past", 3],
        FIFACoefficient95: ["fifa_points_past", 4],
        FIFACoefficient96: "fifa_points_this_year",
        UEFACoefficient91: ["uefa_coefficients", 0],
        UEFACoefficient92: ["uefa_coefficients", 1],
        UEFACoefficient93: ["uefa_coefficients", 2],
        UEFACoefficient94: ["uefa_coefficients", 3],
        UEFACoefficient95: ["uefa_coefficients", 4],
        UEFACoefficient96: ["uefa_coefficients", 5],
        Rival1: ["rivals", 0],
        Rival2: ["rivals", 1],
        Rival3: ["rivals", 2],
        LeagueSelected: "league_flags",
        ShortlistOffset: ["unknown_11d_4", i32of],
        GamesPlayed: "fifa_matches_this_year"
      };
      var DIVISION = {
        ID: "id",
        Name: "name",
        GenderName: ["unknown_37", chr],
        ShortName: "short_name",
        GenderShortName: ["unknown_52", chr],
        ThreeLetterName: [["b53", "unknown_54"], (a, b) => core.decodeText(Uint8Array.of(a, ...b), 0, 4)],
        Scope: "b57",
        Selected: "b58",
        Continent: "continent",
        Nation: "nation",
        ForeColour: ["colours", 0],
        BackColour: ["colours", 1],
        Reputation: "level"
      };
      var CLUB = {
        ID: "id",
        Name: "name",
        GenderName: ["unknown_037", chr],
        ShortName: "short_name",
        ShortGenderName: ["unknown_052", chr],
        Nation: "nation",
        Division: "division",
        LastDivision: "last_division",
        LastPosition: "unknown_05f",
        ReserveDivision: "comp_060",
        ProfessionalStatus: ["unknown_064", 0],
        Cash: ["unknown_064", (a) => i32of(a.slice(1))],
        Stadium: "stadium",
        OwnStadium: "unknown_06d",
        ReserveStadium: "stadium_06e",
        MatchDay: "unknown_072",
        Attendance: "unknown_073",
        MinAttendance: "unknown_077",
        MaxAttendance: "unknown_07b",
        Training: "unknown_07f",
        Reputation: "reputation",
        PLC: "unknown_082",
        ForeColour1: ["colours", 0],
        BackColour1: ["colours", 1],
        ForeColour2: ["colours", 2],
        BackColour2: ["colours", 3],
        ForeColour3: ["colours", 4],
        BackColour3: ["colours", 5],
        FavStaff1: ["staff_09b", 0],
        FavStaff2: ["staff_09b", 1],
        FavStaff3: ["staff_09b", 2],
        DisStaff1: ["staff_09b", 3],
        DisStaff2: ["staff_09b", 4],
        DisStaff3: ["staff_09b", 5],
        Rival1: ["clubs_0b3", 0],
        Rival2: ["clubs_0b3", 1],
        Rival3: ["clubs_0b3", 2],
        Chairman: "chairman",
        Directors: "directors",
        Manager: "manager",
        AssistantManager: "assistant",
        Squad: "squad",
        Coaches: "coaches",
        Scouts: "scouts",
        Physios: "physios",
        EuroFlag: "unknown_1db",
        EuroSeeding: "unknown_1df",
        TeamSelected: "team",
        TacticTraining: ["unknown_230", (a) => [0, 1, 2, 3].map((i) => i32of(a.slice(4 * i)))],
        TacticSelected: ["unknown_230", (a) => i32of(a.slice(16))],
        HasLinkedClub: "in_league"
      };
      var NAME = { Name: "name", ID: "id", Nation: "nation_id", Count: "count" };
      var NONPLAYER = {
        ID: "id",
        CurrentAbility: "current_ability",
        PotentialAbility: "potential_ability",
        HomeReputation: "home_reputation",
        CurrentReputation: "current_reputation",
        WorldReputation: "world_reputation",
        ...Object.fromEntries([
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
        ].map((n, i) => [n, ["unknown_0e", i]])),
        ...Object.fromEntries([
          "Goalkeeper",
          "Sweeper",
          "Defender",
          "DefensiveMidfielder",
          "Midfielder",
          "AttackingMidfielder",
          "Attacker",
          "WingBack"
        ].map((n, i) => [n, ["staff", i]])),
        Formation: "unknown_43"
      };
      var STAFF = {
        ID: "id",
        FirstName: "first_name",
        SecondName: "second_name",
        CommonName: "common_name",
        DateOfBirth: "born",
        YearOfBirth: "age",
        Nation: "nation",
        SecondNation: "nation2",
        IntApps: "b22",
        IntGoals: "b23",
        NationalJob: "national_club",
        JobForNation: "national_job",
        DateJoinedNation: "d29",
        DateExpiresNation: "d31",
        ClubJob: "club",
        JobForClub: "club_job",
        DateJoinedClub: "date_joined",
        DateExpiresClub: "contract_end",
        Wage: "wage",
        Value: "value",
        Adaptability: "adaptability",
        Ambition: "ambition",
        Determination: "determination",
        Loyality: "loyalty",
        Pressure: "pressure",
        Professionalism: "professionalism",
        Sportsmanship: "sportsmanship",
        Temperament: "temperament",
        PlayingSquad: "b5e",
        Classification: "b5f",
        ClubValuation: "b60",
        Player: "player",
        StaffPreferences: "prefs",
        NonPlayer: "non_player",
        SquadSelectedFor: "b6d"
      };
      var CONTRACT = {
        ID: "staff",
        Club: "club",
        Unknown1: ["signing_on_fee", (v) => Uint8Array.of(v & 255, v >> 8 & 255, v >> 16 & 255, v >>> 24 & 255)],
        Wage: "wage",
        GoalBonus: "goal_bonus",
        AssistBonus: "assist_bonus",
        CleanSheetBonus: "clean_sheet_bonus",
        NonPromotionRC: "clause_non_promotion",
        MinimumFeeRC: "clause_minimum_fee",
        NonPlayingRC: "clause_non_playing",
        RelegationRC: "clause_relegation",
        ManagerJobRC: "clause_manager_job",
        ReleaseFee: "release_clause_fee",
        DateStarted: "start_date",
        ContractExpires: "end_date",
        ContractType: "type_and_flags",
        Unknown2: 54,
        LeavingOnBosman: ["leaving_on_free", (v) => v !== 0],
        TransferArrangedFor: "unknown_4a",
        TransferStatus: "transfer_status",
        SquadStatus: "squad_status_and_fluency"
      };
      function recordReader(table, rec, map) {
        const fields = COMPILED[rec];
        const getters = fields.map((f) => {
          const d = f.def, how = map[f.name];
          let get;
          if (typeof how === "number") {
            const n = d.bytes;
            get = (r) => table.rowBytes(r).slice(how, how + n);
          } else if (how !== void 0) {
            const [names, arg] = Array.isArray(how) ? how : [how, void 0];
            const list = Array.isArray(names) ? names : [names];
            if (list.every((n) => table.hasField(n))) {
              if (typeof arg === "number") get = (r) => table.get(r, list[0], arg);
              else if (typeof arg === "function") get = (r) => arg(...list.map((n) => table.get(r, n)));
              else get = (r) => table.get(r, list[0]);
            }
          }
          let shape = (v) => v;
          if (d.str !== void 0) shape = (v) => v === void 0 ? "" : v;
          else if (d.ptrs !== void 0) shape = (v) => Array.isArray(v) ? v : new Array(d.ptrs).fill(-1);
          else if (d.bytes !== void 0) shape = (v) => v || new Uint8Array(d.bytes);
          else if (d.kind === "u8") shape = (v) => u8v(v || 0);
          else if (d.kind === "u16") shape = f.name === "PotentialAbility" ? (v) => u16v(v || 0) << 16 >> 16 : (v) => u16v(v || 0);
          else if (d.kind === "i8") shape = (v) => i8v(v || 0);
          else if (d.kind === "date") shape = asDate;
          else if (d.kind === "bool") shape = (v) => !!v;
          else shape = (v) => v === void 0 ? 0 : v;
          return [f.name, get, shape];
        });
        return (row) => {
          const o = {};
          for (const [name, get, shape] of getters) o[name] = shape(get ? get(row) : void 0);
          return o;
        };
      }
      var tick = () => new Promise((r) => setTimeout(r, 0));
      function newGameDate(year) {
        return { day: 194, year, leap: 0 };
      }
      async function loadDatabase(input, cb = {}) {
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
        const sch = schema();
        let src, kind, gameDate, dataYear = null, shift = 0, schemaWarning = null, compressed = false, version = 0, blocks = [], game = null;
        await step("Loading Blocks");
        if (input instanceof Uint8Array) {
          let save;
          try {
            save = core.SaveGame.open(input, sch, { otherSchemaVersion: "allow" });
          } catch (e) {
            throw new Error(`Not a valid CM 01/02 saved game (${e.message})`);
          }
          if (save.schemaMismatch) schemaWarning = `This saved game was written by a CM 01/02 Bosman Edition with schema version ${save.savedSchemaVersion}; CM Scout reads version ${sch.schema_version}. The records may have changed, so some values shown may be wrong.`;
          for (const n of ["general.dat", "nation.dat", "club_comp.dat", "club.dat", "player.dat", "staff.dat", "contract.dat"])
            if (!save.container.has(n)) throw new Error(`Block ${n} not found in saved game`);
          src = save;
          kind = "save";
          gameDate = save.gameDate;
          compressed = save.container.compressed;
          version = save.container.version;
          blocks = save.container.realParts().map((p) => ({ name: p.name, size: p.size }));
          game = save.isBosman ? "bosman" : "original";
        } else {
          const files = new Map(Object.entries(input.files || {}).map(([k, v]) => [k.toLowerCase(), v]));
          try {
            src = new core.Database({ read: (n) => files.get(n.toLowerCase()) || null }, sch);
          } catch (e) {
            throw new Error(`Not a CM 01/02 database (${e.message})`);
          }
          const bad = src.check();
          if (bad.length) throw new Error(`The database files do not agree with index.dat: ${bad[0].file ? bad[0].file + ": " : ""}${bad[0].message}`);
          kind = "database";
          dataYear = input.dataYear || 2001;
          shift = (input.seasonYear || dataYear) - dataYear;
          gameDate = newGameDate(dataYear + shift);
        }
        const readAll = async (tableName, rec, map, label, post, part = "all") => {
          await step(label);
          const t = src.table(tableName);
          const read = recordReader(t, rec, map);
          const from = part === "rest" ? t.parts[0].rows : 0;
          const to = part === "first" ? t.parts[0].rows : t.length;
          const n = to - from;
          const list = new Array(n);
          let lastPct = -1;
          for (let j = 0; j < n; j++) {
            const r = read(from + j);
            if (post) post(r, j);
            list[j] = r;
            const pct = Math.round(j / Math.max(n - 1, 1) * 100);
            if (pct !== lastPct) {
              lastPct = pct;
              progress(pct);
              if (yieldUI && pct % 10 === 0) await tick();
            }
          }
          return list;
        };
        const ref = (idx, list) => idx >= 0 && idx < list.length ? list[idx] : null;
        const nations = await readAll("nation", "nation", NATION, "Loading Nations");
        for (const n of nations) {
          n.Rival1 = ref(n.Rival1, nations);
          n.Rival2 = ref(n.Rival2, nations);
          n.Rival3 = ref(n.Rival3, nations);
        }
        const divisions = await readAll("club_comp", "division", DIVISION, "Loading Divisions", null, "first");
        for (const d of divisions) d.Nation = ref(d.Nation, nations);
        const clubs = await readAll("club", "club", CLUB, "Loading Clubs", null, "first");
        const nationalTeams = await readAll("club", "club", CLUB, "Loading National Teams", null, "rest");
        nationalTeams.forEach((t, j) => {
          t.index = j;
          t.kind = j < nations.length ? "Senior" : "U21";
          t.Nation = ref(t.Nation, nations);
          if (t.kind === "U21") {
            t.Name += " U21";
            t.ShortName += " U21";
          }
          t.Staff = [];
        });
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
        const firstNames = await readAll("first_name", "name", NAME, "Loading First Names");
        const secondNames = await readAll("second_name", "name", NAME, "Loading Second Names");
        const commonNames = await readAll("common_name", "name", NAME, "Loading Common Names");
        for (const list of [firstNames, secondNames, commonNames]) for (const n of list) n.Nation = ref(n.Nation, nations);
        const players = await readAll("player", "player", PLAYER_MAP, "Loading Players", (p) => {
          p.scouted = false;
        });
        if (kind === "save") for (const p of players) playerConvert(p);
        const nonPlayers = await readAll("non_player", "nonplayer", NONPLAYER, "Loading Non Players");
        const moveDate = (d) => {
          if (d.year >= 1901) d.year += shift;
        };
        const staff = await readAll("staff", "staff", STAFF, "Loading Staff", (s, j) => {
          if (shift) {
            for (const k of ["DateOfBirth", "DateJoinedNation", "DateExpiresNation", "DateJoinedClub", "DateExpiresClub"]) moveDate(s[k]);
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
          const nt = s.NationalJob >= clubs.length ? ref(s.NationalJob - clubs.length, nationalTeams) : null;
          s.NationalTeam = nt;
          s.NationalJob = nt ? nt.Nation : null;
          if (nt) nt.Staff.push(s);
          s.ClubJob = ref(s.ClubJob, clubs);
          s.Player = ref(s.Player, players);
          s.NonPlayer = ref(s.NonPlayer, nonPlayers);
        }
        const STAFF_REFS = ["FavStaff1", "FavStaff2", "FavStaff3", "DisStaff1", "DisStaff2", "DisStaff3", "Chairman", "Manager", "AssistantManager"];
        const STAFF_ARRAYS = ["Directors", "Squad", "Coaches", "Scouts", "Physios", "TeamSelected"];
        for (const c of [...clubs, ...nationalTeams]) {
          for (const k of STAFF_REFS) c[k] = ref(c[k], staff);
          for (const k of STAFF_ARRAYS) c[k] = c[k].map((i) => ref(i, staff));
        }
        await step("Loading Contracts");
        const contracts = [];
        if (kind === "save") {
          const ct = src.contracts();
          const read = recordReader(ct, "contract", CONTRACT);
          for (let j = 0; j < ct.length; j++) {
            const c = read(j);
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
              progress(Math.round(j / Math.max(ct.length - 1, 1) * 100));
              if (yieldUI) await tick();
            }
          }
        }
        progress(100);
        return { kind, game, dataYear, dateShift: shift, compressed, version, schemaWarning, gameDate, blocks, nations, divisions, clubs, nationalTeams, firstNames, secondNames, commonNames, players, nonPlayers, staff, contracts };
      }
      var PLAYER_MAP = PLAYER_FIELDS;
      module.exports = {
        SCHEMA_VERSION,
        loadDatabase,
        SCHEMAS,
        COMPILED,
        SIZES,
        playerConvert,
        ratingFromRaw,
        isScaled,
        decodeCString,
        encodeWindows1252,
        newGameDate,
        schema,
        core,
        RELATIVE
      };
    }
  });

  // lib/cm0102-core/dist/src/scout/cmfunctions.js
  var require_cmfunctions = __commonJS({
    "lib/cm0102-core/dist/src/scout/cmfunctions.js"(exports, module) {
      "use strict";
      var DELPHI_EPOCH = Date.UTC(1899, 11, 30);
      var MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
      function cmDateToString(d) {
        const leap = d.leap === 1;
        if (d.day >= 0 && d.day < (leap ? 366 : 365)) {
          let day = d.day, m = 0;
          for (; m < 12; m++) {
            const n = MONTH_DAYS[m] + (m === 1 && leap ? 1 : 0);
            if (day < n)
              break;
            day -= n;
          }
          return `${day + 1}.${m + 1}.${d.year}`;
        }
        let days = 2 + d.day;
        if (d.leap === 1)
          days -= 1;
        const dt = new Date(DELPHI_EPOCH + days * 864e5);
        return `${dt.getUTCDate()}.${dt.getUTCMonth() + 1}.${d.year}`;
      }
      function cmAge(today, born) {
        let r = today.year - born.year & 255;
        if (today.day < born.day)
          r = r - 1 & 255;
        return r;
      }
      function shortPosition(p) {
        let r = "";
        const add = (s) => {
          r = r ? `${r}/${s}` : s;
        };
        if (p.Goalkeeper > 14)
          r = "GK";
        if (p.Sweeper > 14)
          add("SW");
        if (p.Defender > 14)
          add("D");
        if (p.DefensiveMidfielder > 14)
          add("DM");
        if (p.Midfielder > 14 && p.DefensiveMidfielder <= 14 && p.AttackingMidfielder <= 14)
          add("M");
        if (p.AttackingMidfielder > 14 && p.DefensiveMidfielder <= 14 && (p.Attacker <= 14 || p.Attacker > 14 && p.Midfielder > 14) || p.WingBack > 14 && p.DefensiveMidfielder <= 14 && (p.Attacker <= 14 || p.Attacker > 14 && p.Midfielder > 14))
          add("AM");
        if (p.Attacker > 14) {
          if (p.AttackingMidfielder > 14 || p.LeftSide > 14 || p.RightSide > 14 || p.FreeRole > 14)
            add("F");
          else
            add("S");
        }
        if (p.Goalkeeper < 15) {
          let sites = "";
          if (p.RightSide > 14)
            sites = "R";
          if (p.LeftSide > 14)
            sites += "L";
          if (p.Central > 14)
            sites += "C";
          r = `${r} ${sites}`;
        }
        return r;
      }
      function fullPosition(p) {
        let r = "";
        const add = (s) => {
          r = r ? `${r}/${s}` : s;
        };
        if (p.Goalkeeper > 14)
          r = "Goalkeeper";
        if (p.Sweeper > 14)
          add("Sweeper");
        if (p.Defender > 14)
          add("Defender");
        if (p.DefensiveMidfielder > 14)
          add("Defensive Midfielder");
        if (p.Midfielder > 14 && p.DefensiveMidfielder <= 14 && p.AttackingMidfielder <= 14)
          add("Midfielder");
        if (p.AttackingMidfielder > 14 && p.DefensiveMidfielder <= 14 && (p.Attacker <= 14 || p.Attacker > 14 && p.Midfielder > 14) || p.WingBack > 14 && p.DefensiveMidfielder <= 14 && (p.Attacker <= 14 || p.Attacker > 14 && p.Midfielder > 14))
          add("Attacking Midfielder");
        if (p.Attacker > 14) {
          if (p.AttackingMidfielder > 14 || p.LeftSide > 14 || p.RightSide > 14 || p.FreeRole > 14)
            add("Forward");
          else
            add("Striker");
        }
        if (p.Goalkeeper < 15) {
          const sides = [];
          if (p.RightSide > 14)
            sides.push("Right");
          if (p.LeftSide > 14)
            sides.push("Left");
          if (p.Central > 14)
            sides.push("Central");
          r += ` (${sides.join("/")})`;
        }
        return r;
      }
      function contractTypeToStr(t) {
        const part = (t & 128) !== 0;
        const base = t & 63;
        const prefix = part ? "Part Time" : "Full Time";
        if (base === 0)
          return "Invalid";
        if (base === 1)
          return `${prefix} Monthly Contract`;
        if (base === 2)
          return `${prefix} Contract`;
        if (base === 3 || base === 4)
          return "N/A";
        if (base === 5)
          return `${prefix} Trial Contract`;
        if (base === 6 || base === 7)
          return `${prefix} Loan Contract`;
        return `${prefix} Contract`;
      }
      function transferStatusToStr(s) {
        if ((s & 1) === 1)
          return "Transfer listed by club";
        if ((s & 8) === 8)
          return "Transfer listed by request";
        if ((s & 2) === 2)
          return "Listed for loan";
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
        for (let i = 0; i < SQUAD_MASKS.length; i++)
          if ((s & SQUAD_MASKS[i]) === 0)
            return i;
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
        if ((s & 1) === 1)
          return 0;
        if ((s & 8) === 8)
          return 1;
        if ((s & 2) === 2)
          return 2;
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

  // lib/cm0102-core/dist/src/scout/scoutWeights.js
  var require_scoutWeights = __commonJS({
    "lib/cm0102-core/dist/src/scout/scoutWeights.js"(exports, module) {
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

  // lib/cm0102-core/dist/src/scout/scout.js
  var require_scout = __commonJS({
    "lib/cm0102-core/dist/src/scout/scout.js"(exports, module) {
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
          if (t.f === "CurrentAbility")
            v = p.CurrentAbility;
          else
            v = STAFF_FIELDS.has(t.f) ? staff[t.f] : p[t.f];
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
        if (!p.scouted)
          scoutPlayer(staff);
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

  // lib/cm0102-core/dist/src/scout/roleRating.js
  var require_roleRating = __commonJS({
    "lib/cm0102-core/dist/src/scout/roleRating.js"(exports, module) {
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
          if (l >= 1 && l <= 20)
            out.limit = l;
          if (s.weights)
            for (const [k] of ROLES) {
              const w = s.weights[k];
              if (Array.isArray(w) && w.length === 50 && w.every((x) => Number.isInteger(x) && x >= 0 && x <= 6))
                out.weights[k] = w.slice();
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
        if (right && !left)
          return false;
        if (right && left)
          return p.LeftFoot > p.RightFoot;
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
        if (p._rr && p._rrv === version)
          return p._rr;
        const vals = new Array(48);
        for (let i = 0; i < 48; i++)
          vals[i] = gv(staff, ATTRS[i]);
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
              if (vals[i] < cfg.limit)
                fail++;
            }
          }
          const fl = swap ? R : L, fr = swap ? L : R;
          sum += fl * w[48] + fr * w[49];
          tw += w[48] + w[49];
          if (w[48] === 6) {
            crit++;
            if (fl < cfg.limit)
              fail++;
          }
          if (w[49] === 6) {
            crit++;
            if (fr < cfg.limit)
              fail++;
          }
          let v = tw ? sum / tw * 0.05 : 0;
          if (crit)
            v *= ((crit - fail) / crit + 1) * 0.5;
          ratings.push(Math.floor(v * 1e4 + 0.5) / 100);
        }
        const eligible = eligibleRoles(p);
        let best = -1, bestValue2 = 0;
        for (let r = 0; r < ROLES.length; r++)
          if (eligible[r] && (best < 0 || ratings[r] > bestValue2)) {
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

  // lib/cm0102-core/dist/src/scout/columnDefs.js
  var require_columnDefs = __commonJS({
    "lib/cm0102-core/dist/src/scout/columnDefs.js"(exports, module) {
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
      var IM = require_inmatch();
      var IM_BASE = baseDefs.length + 1;
      var defs = [...baseDefs, ["Best Role Rating", 4, 125], ...IM.FIELDS.map((f) => [`In-match ${IM.LABELS[f]}`, 5, 120])];
      var IM_FIELD = (col) => col >= IM_BASE && col < IM_BASE + IM.FIELDS.length ? IM.FIELDS[col - IM_BASE] : null;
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
      function inMatch(col, s, gameDate) {
        const f = IM_FIELD(col);
        return f && s.Player ? IM.value(s.Player, f, F.cmAge(gameDate, s.DateOfBirth)) : null;
      }
      function getText(col, s, gameDate) {
        if (col >= IM_BASE) return IM.fmt(inMatch(col, s, gameDate));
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
          case 5: {
            const x = inMatch(col, a, gameDate) ?? -1, y = inMatch(col, b, gameDate) ?? -1;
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
        inMatch,
        IM_BASE,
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

  // src/core/compare.js
  var require_compare = __commonJS({
    "src/core/compare.js"(exports, module) {
      "use strict";
      var C = require_columns();
      var F = require_cmfunctions();
      var S = require_scout();
      var RR = require_roleRating();
      var IM = require_inmatch();
      var MIN = 2;
      var MAX = 5;
      var ATTRIBUTES = [
        ["Acceleration", "Acceleration"],
        ["Aggression", "Aggression"],
        ["Agility", "Agility"],
        ["Anticipation", "Anticipation"],
        ["Balance", "Balance"],
        ["Bravery", "Bravery"],
        ["Creativity", "Vision"],
        ["Crossing", "Crossing"],
        ["Decisions", "Decisions"],
        ["Determination", "Determination", true],
        ["Dribbling", "Dribbling"],
        ["Finishing", "Finishing"],
        ["Flair", "Flair"],
        ["Handling", "Handling"],
        ["Heading", "Heading"],
        ["Influence", "Leadership"],
        ["Jumping", "Jumping"],
        ["Long Shots", "LongShots"],
        ["Marking", "Marking"],
        ["Off The Ball", "Movement"],
        ["Pace", "PlayerPace"],
        ["Passing", "Passing"],
        ["Positioning", "Positioning"],
        ["Reflexes", "Reflexes"],
        ["Set Pieces", "FreeKicks"],
        ["Stamina", "Stamina"],
        ["Strength", "Strength"],
        ["Tackling", "Tackling"],
        ["Teamwork", "Teamwork"],
        ["Technique", "Technique"],
        ["Work Rate", "WorkRate"],
        ["Left Foot", "LeftFoot"],
        ["Right Foot", "RightFoot"]
      ];
      var HIDDEN = [
        ["Adaptability", "Adaptability", true],
        ["Ambition", "Ambition", true],
        ["Consistency", "Consistency"],
        ["Corners", "Corners"],
        ["Dirtiness", "Dirtiness", false, true],
        ["Important Matches", "ImportantMatches"],
        ["Injury Proneness", "InjuryProneness", false, true],
        ["Loyalty", "Loyality", true],
        ["Natural Fitness", "NaturalFitness"],
        ["One On Ones", "OneOnOnes"],
        ["Penalties", "Penalties"],
        ["Pressure", "Pressure", true],
        ["Professionalism", "Professionalism", true],
        ["Sportsmanship", "Sportsmanship", true],
        ["Temperament", "Temperament", true],
        ["Throw Ins", "ThrowIns"],
        ["Versatility", "Versatility"]
      ];
      var SCOUT_RATINGS = [
        ["Goalkeeper", "GKScout"],
        ["Defender", "DScout"],
        ["Defensive Midfielder", "DMScout"],
        ["Midfielder", "MScout"],
        ["Attacking Midfielder", "AMScout"],
        ["Wing", "WScout"],
        ["Attacker", "AScout"]
      ];
      function line(label, cells, lower) {
        const rated = cells.filter((c) => c.value !== void 0).map((c) => c.value);
        let best = null;
        if (rated.length > 1 && !rated.includes(null)) {
          const hi = Math.max(...rated), lo = Math.min(...rated);
          if (hi !== lo) best = lower ? lo : hi;
        }
        return { label, cells: cells.map((c) => ({ text: c.text, best: best !== null && c.value === best, dim: !!c.dim })) };
      }
      function groups(players, db, o = {}) {
        const gd = db.gameDate, isSave = db.kind === "save";
        const money = o.money || String;
        for (const s of players) if (!s.Player.scouted) S.scoutPlayer(s);
        const text = (label, get) => line(label, players.map((s) => ({ text: get(s) })));
        const number = (label, get, lower) => line(label, players.map((s) => {
          const v = get(s);
          return { text: String(v), value: v > 0 ? v : null };
        }), lower);
        const col = (id) => (s) => C.getText(id, s, gd);
        const attrs = (list) => list.map(([label, f, onStaff, lower]) => number(label, (s) => onStaff ? s[f] : s.Player[f], lower));
        const general = [
          text("Position", (s) => F.fullPosition(s.Player)),
          { ...text("Nation", col(C.NATION)), data: true },
          // data of the game: not a word to translate
          text("Age", (s) => `${F.cmAge(gd, s.DateOfBirth)} (${F.cmDateToString(s.DateOfBirth)})`),
          text("Caps / Goals", (s) => `${s.IntApps} / ${s.IntGoals}`)
        ];
        if (isSave) {
          general.push(
            text("Value", (s) => s.Contract ? money(s.Value) : "-"),
            text("Wage Per Week", (s) => s.Contract ? money(s.Contract.Wage) : "-"),
            text("Contract Expires", (s) => s.Contract ? F.cmDateToString(s.Contract.ContractExpires) : "-"),
            text("Transfer Status", (s) => s.Contract && F.transferStatusToStr(s.Contract.TransferStatus) || "-"),
            text("Squad Status", (s) => s.Contract && F.squadStatusToStr(s.Contract.SquadStatus) || "-")
          );
        }
        const ability = [
          number("Current Ability", (s) => s.Player.CurrentAbility),
          number("Potential Ability", (s) => s.Player.PotentialAbility),
          line("Scout Rating", players.map((s) => ({ text: S.scoutRating(s), value: S.scoutRatingDbl(s) }))),
          line("Best Role Rating", players.map((s) => ({ text: RR.bestText(s) || "-", value: RR.bestValue(s) }))),
          number("Home Reputation", (s) => s.Player.HomeReputation),
          number("Current Reputation", (s) => s.Player.CurrentReputation),
          number("World Reputation", (s) => s.Player.WorldReputation)
        ];
        const out = [
          { title: "General", rows: general },
          { title: "Ability", rows: ability },
          { title: "Attributes", rows: attrs(ATTRIBUTES) },
          { title: "Hidden Attributes", rows: attrs(HIDDEN) },
          // a role he does not play is shown grey, as in the player window, and is not compared
          { title: "Role Ratings", rows: RR.ROLES.map(([, name], i) => line(name.replace(".M", ". M"), players.map((s) => {
            const r = RR.compute(s);
            return { text: RR.fmt(r.ratings[i]), value: r.eligible[i] ? r.ratings[i] : void 0, dim: !r.eligible[i] };
          }))) },
          { title: "Scout Ratings", rows: SCOUT_RATINGS.map(([label, f]) => line(label, players.map((s) => ({ text: `${S.fixed2(s.Player[f])} %`, value: Math.round(s.Player[f] * 100) })))) }
        ];
        if (isSave) {
          out.push({ title: "In-Match Values", rows: IM.FIELDS.map((f) => line(IM.LABELS[f], players.map((s) => {
            const v = IM.value(s.Player, f, F.cmAge(gd, s.DateOfBirth));
            return { text: IM.fmt(v), value: v === null ? null : Math.round(v * 10) };
          }))) });
        }
        return out;
      }
      module.exports = { MIN, MAX, groups, line };
    }
  });

  // lib/cm0102-core/dist/src/scout/search.js
  var require_search = __commonJS({
    "lib/cm0102-core/dist/src/scout/search.js"(exports, module) {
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
        for (const a of ATTRIBUTES)
          attrs[a[0]] = [0, 20];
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
          negativePotential: { minus2: false, minus1: false },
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
        if (c.euNational)
          preds.push((s) => s.Nation && s.Nation.GroupMembership === 2 || s.SecondNation && s.SecondNation.GroupMembership === 2);
        if (c.based > -1) {
          const n = nations[c.based];
          preds.push((s) => s.ClubJob === null ? s.Nation === n || s.SecondNation === n : s.ClubJob.Nation === n);
        }
        if (c.division > -1) {
          const d = divisions[c.division];
          preds.push((s) => s.ClubJob !== null && s.ClubJob.Division === d);
        }
        for (const [k, field] of Object.entries(POS_FIELDS))
          if (c.pos[k])
            preds.push((s) => s.Player[field] >= 15);
        const range = (arr, defMin, defMax, get) => {
          if (arr[0] > defMin || arr[1] < defMax)
            preds.push((s) => {
              const v = get(s);
              return v >= arr[0] && v <= arr[1];
            });
        };
        range(c.ability, 0, 200, (s) => s.Player.CurrentAbility);
        const np = db.kind === "database" && c.negativePotential || {};
        const negative = [np.minus2 && -2, np.minus1 && -1].filter(Boolean);
        if (negative.length) {
          const [mn, mx] = c.potential, ranged = mn > 0 || mx < 200;
          preds.push((s) => {
            const v = s.Player.PotentialAbility;
            return negative.includes(v) || ranged && v >= mn && v <= mx;
          });
        } else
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
                if (!k)
                  return false;
                if (k.ContractExpires.year > gd.year)
                  return false;
                return !(k.ContractExpires.year === gd.year && k.ContractExpires.day > gd.day);
              });
              break;
            case 2:
              preds.push((s) => {
                const k = s.Contract;
                if (!k)
                  return false;
                if (k.ContractExpires.year > gd.year + 1)
                  return false;
                return !(k.ContractExpires.year === gd.year + 1 && k.ContractExpires.day > gd.day);
              });
              break;
            case 3:
              preds.push((s) => {
                const k = s.Contract;
                if (!k)
                  return false;
                if (k.DateStarted.year < 2001)
                  return false;
                if (k.DateStarted.year === 2001 && k.DateStarted.day < 244)
                  return false;
                const years = F.cmAge(k.DateStarted, s.DateOfBirth) >= 28 ? 2 : 3;
                if (k.DateStarted.year + years > gd.year)
                  return false;
                return !(k.DateStarted.year + years === gd.year && k.DateStarted.day > gd.day);
              });
              break;
            default:
              break;
          }
        }
        if (c.bosman)
          preds.push((s) => s.Contract !== null && s.Contract.LeavingOnBosman);
        if (c.notTransferArranged)
          preds.push((s) => s.Contract !== null && s.Contract.TransferArrangedFor === null);
        const clause = (opt, field) => {
          if (!opt.on)
            return;
          preds.push((s) => s.Contract !== null && (opt.active ? s.Contract[field] === 2 : s.Contract[field] >= 1));
        };
        clause(c.nonPromotion, "NonPromotionRC");
        clause(c.relegation, "RelegationRC");
        clause(c.nonPlaying, "NonPlayingRC");
        if (c.minimumFee)
          preds.push((s) => s.Contract !== null && s.Contract.MinimumFeeRC >= 1);
        if (c.releaseFee[0] > 0 || c.releaseFee[1] > 0) {
          const [mn, mx] = [c.releaseFee[0], upper(c.releaseFee[1])];
          preds.push((s) => s.Contract !== null && s.Contract.ReleaseFee >= mn && s.Contract.ReleaseFee <= mx);
        }
        if (c.transferStatus > -1)
          preds.push((s) => s.Contract !== null && F.transferStatusIndex(s.Contract.TransferStatus) === c.transferStatus);
        if (c.squadStatus > -1)
          preds.push((s) => s.Contract !== null && F.squadStatusIndex(s.Contract.SquadStatus) === c.squadStatus);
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
          if (mn > 0 || mx < 20)
            preds.push(rec === "p" ? (s) => s.Player[field] >= mn && s.Player[field] <= mx : (s) => s[field] >= mn && s[field] <= mx);
        }
        return preds;
      }
      async function searchPlayers(db, criteria, { onStatus, onProgress, yieldUI } = {}) {
        const preds = buildPredicates(criteria, db);
        const tick = () => new Promise((r) => setTimeout(r, 0));
        if (onStatus)
          onStatus("Checking Players");
        const out = [];
        const total = db.staff.length;
        for (let i = 0; i < total; i++) {
          const s = db.staff[i];
          if (s.Player === null)
            continue;
          let ok = true;
          for (let p = 0; p < preds.length; p++)
            if (!preds[p](s)) {
              ok = false;
              break;
            }
          if (ok)
            out.push(s);
          if (i % 4e3 === 0) {
            if (onProgress)
              onProgress(Math.trunc((i + 1) / total * 100));
            if (yieldUI)
              await tick();
          }
        }
        if (onProgress)
          onProgress(100);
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

  // lib/cm0102-core/dist/src/scout/plsTrailer.js
  var require_plsTrailer = __commonJS({
    "lib/cm0102-core/dist/src/scout/plsTrailer.js"(exports, module) {
      "use strict";
      module.exports = {
        END: "8100141484a8aa4410000000000000000000800000000000ffffffffff01ffffffffff0005010101010101010101010101010101010101010101010101010101010101011414141414141414141414141414141414141414141414141414141414141400000101010101010101010101011414141414141414141414140000000000000000000000000000000000000000000000000000000000000000000000008100000004000000ffff00000000010001fffffffff2fffff2",
        INTERESTED: "810014148428ab4410000000000000000000800000000000ffffffffff01ffffffffff0005010101010101010101010101010101010101010101010101010101010101011414141414141414141414141414141414141414141414141414141414141400000101010101010101010101011414141414141414141414140000000000000000000000000000000000000000000000000000000000000000000000008100000004000000ffff00000000010001fffffffff2fffff2"
      };
    }
  });

  // lib/cm0102-core/dist/src/scout/pls.js
  var require_pls = __commonJS({
    "lib/cm0102-core/dist/src/scout/pls.js"(exports, module) {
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
        if (input.length < FIXED_OVERHEAD)
          throw new Error("File too small");
        for (let i = 0; i < 4; i++)
          if (input[i] !== SIGNATURE[i])
            throw new Error("Not a CM scout list (wrong signature)");
        const dvIn = new DataView(input.buffer, input.byteOffset, input.byteLength);
        const count = dvIn.getUint32(COUNT_OFFSET, true);
        if (count >= 2147483648)
          throw new Error("Invalid player count");
        if (input.length !== count * RECORD_SIZE + FIXED_OVERHEAD)
          throw new Error("Unexpected file size");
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

  // src/core/dbmatch.js
  var require_dbmatch = __commonJS({
    "src/core/dbmatch.js"(exports, module) {
      "use strict";
      var F = require_cmfunctions();
      var norm = (s) => s ? s.Name.toLowerCase() : "";
      var key = (s) => `${norm(s.FirstName)}|${norm(s.SecondName)}|${norm(s.CommonName)}`;
      var hasRealDob = (s) => s.DateOfBirth.year >= 1901;
      function agrees(s, t, dbDate, saveDate) {
        if (s.Nation !== null && t.Nation !== null && s.Nation.Name !== t.Nation.Name) return false;
        if (hasRealDob(s)) return s.DateOfBirth.day === t.DateOfBirth.day;
        const dbAge = s.YearOfBirth < 1901 ? s.YearOfBirth : F.cmAge(dbDate, s.DateOfBirth);
        return Math.abs(dbAge - F.cmAge(saveDate, t.DateOfBirth)) <= 1;
      }
      function matchToSave(rows, dbDate, target) {
        const index = /* @__PURE__ */ new Map();
        for (const t of target.staff) {
          if (!t.Player) continue;
          const k = key(t);
          const l = index.get(k);
          if (l) l.push(t);
          else index.set(k, [t]);
        }
        const found = [], pairs = [];
        let missing = 0, ambiguous = 0;
        for (const s of rows) {
          const c = (index.get(key(s)) || []).filter((t) => agrees(s, t, dbDate, target.gameDate));
          if (c.length === 1) {
            found.push(c[0]);
            pairs.push([s, c[0]]);
          } else if (c.length === 0) missing++;
          else ambiguous++;
        }
        return { found, pairs, missing, ambiguous };
      }
      module.exports = { matchToSave };
    }
  });

  // lib/cm0102-core/dist/src/scout/writers.js
  var require_writers = __commonJS({
    "lib/cm0102-core/dist/src/scout/writers.js"(exports, module) {
      "use strict";
      function writeCsv(players, columns, getText) {
        const cell = (t) => {
          t = String(t ?? "");
          return /[;"\r\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
        };
        const lines = [columns.map((c) => cell(c.caption)).join(";")];
        for (const s of players)
          lines.push(columns.map((c) => cell(getText(c.id, s))).join(";"));
        return lines.join("\r\n") + "\r\n";
      }
      function writeTxt(players, columns, getText) {
        const rows = players.map((s) => columns.map((c) => getText(c.id, s)));
        const sizes = columns.map((c, i) => {
          let m = c.caption.length;
          for (const r of rows)
            if (r[i].length > m)
              m = r[i].length;
          return m + 1;
        });
        const cell = (i, text) => (i === 0 ? "" : "| ") + text + " ".repeat(sizes[i] - text.length);
        const out = ["***This list was automatically written by CM Scout***", ""];
        out.push(columns.map((c, i) => cell(i, c.caption)).join("") + "|");
        out.push(sizes.map((sz, i) => (i === 0 ? "" : "| ") + " ".repeat(sz)).join("") + "|");
        for (const r of rows)
          out.push(r.map((t, i) => cell(i, t)).join("") + "|");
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
        inmatch: require_inmatch(),
        columns: require_columns(),
        compare: require_compare(),
        search: require_search(),
        pls: require_pls(),
        dbmatch: require_dbmatch(),
        writers: require_writers()
      };
    }
  });
  return require_index();
})();
