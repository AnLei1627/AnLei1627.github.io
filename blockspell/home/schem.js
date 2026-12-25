/* Writes a model out for Minecraft: a WorldEdit .schem (Sponge schematic v2), a list of /fill commands, and a .zip to carry them. */
(function (root) {
"use strict";

function Bytes() { this.a = []; }
Bytes.prototype.u8 = function (v) { this.a.push(v & 255); return this; };
Bytes.prototype.u16 = function (v) { return this.u8(v >> 8).u8(v); };
Bytes.prototype.i32 = function (v) { return this.u8(v >> 24).u8(v >> 16).u8(v >> 8).u8(v); };
Bytes.prototype.str = function (s) { var b = utf8(s); this.u16(b.length); for (var i = 0; i < b.length; i++) this.a.push(b[i]); return this; };
Bytes.prototype.tag = function (type, name) { return this.u8(type).str(name); };
function utf8(s) {
  if (typeof TextEncoder !== "undefined") return new TextEncoder().encode(s);
  return Uint8Array.from(Buffer.from(s, "utf8"));
}

var CRC = (function () { var t = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(buf) { var c = 0xffffffff; for (var i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function le(out, v, n) { for (var i = 0; i < n; i++) out.push((v >>> (8 * i)) & 255); }

/* gzip container around uncompressed deflate blocks: valid gzip, no compressor needed */
function gzipStored(data) {
  var out = [0x1f, 0x8b, 8, 0, 0, 0, 0, 0, 0, 255], pos = 0;
  do {
    var n = Math.min(65535, data.length - pos), last = pos + n >= data.length;
    out.push(last ? 1 : 0); le(out, n, 2); le(out, (~n) & 0xffff, 2);
    for (var i = 0; i < n; i++) out.push(data[pos + i]);
    pos += n;
  } while (pos < data.length);
  le(out, crc32(data), 4); le(out, data.length >>> 0, 4);
  return Uint8Array.from(out);
}

/* The kit's frame has z going away from you. In Minecraft you will stand south of the model and face north,
   so z flips, and north/south swap inside block states. East stays on your right. */
function world(model) {
  var mnz = 1e9, mxz = -1e9;
  var list = model.list.map(function (e) {
    var z = -1 - e[2]; if (z < mnz) mnz = z; if (z > mxz) mxz = z;
    var b = e[3].replace(/north|south/g, function (d) { return d === "north" ? "south" : "north"; });
    return [e[0], e[1], z, b];
  });
  return { list: list, min: [model.min[0], model.min[1], mnz], size: model.size, origin: [model.origin[0], model.origin[1], -1 - model.origin[2]] };
}

/* The paste point is the model's origin: stand there facing north, the model appears in front of you. */
function toSchem(model) {
  model = world(model);
  var W = model.size[0], H = model.size[1], L = model.size[2], mn = model.min;
  var palette = { "minecraft:air": 0 }, count = 1, cells = new Uint16Array(W * H * L);
  model.list.forEach(function (e) {
    var name = "minecraft:" + e[3];
    if (!(name in palette)) palette[name] = count++;
    cells[(e[0] - mn[0]) + (e[2] - mn[2]) * W + (e[1] - mn[1]) * W * L] = palette[name];
  });
  var data = [];
  for (var i = 0; i < cells.length; i++) { var v = cells[i]; while (v > 127) { data.push((v & 127) | 128); v >>>= 7; } data.push(v); }
  var b = new Bytes();
  b.tag(10, "Schematic");
  b.tag(3, "Version").i32(2);
  b.tag(3, "DataVersion").i32(3465);            // Java 1.20.1; newer servers upgrade it on load
  b.tag(2, "Width").u16(W); b.tag(2, "Height").u16(H); b.tag(2, "Length").u16(L);
  b.tag(11, "Offset").i32(3).i32(0).i32(0).i32(0);
  b.tag(10, "Metadata");
  b.tag(3, "WEOffsetX").i32(mn[0] - model.origin[0]);
  b.tag(3, "WEOffsetY").i32(mn[1] - model.origin[1]);
  b.tag(3, "WEOffsetZ").i32(mn[2] - model.origin[2]);
  b.u8(0);
  b.tag(3, "PaletteMax").i32(count);
  b.tag(10, "Palette");
  Object.keys(palette).forEach(function (k) { b.tag(3, k).i32(palette[k]); });
  b.u8(0);
  b.tag(7, "BlockData").i32(data.length);
  for (i = 0; i < data.length; i++) b.a.push(data[i]);
  b.u8(0);
  return gzipStored(Uint8Array.from(b.a));
}

/* /fill commands relative to where you stand. Neighbouring blocks of one kind are merged into boxes. */
function toCommands(model) {
  model = world(model);
  var o = model.origin, by = new Map();
  model.list.forEach(function (e) { if (!by.has(e[3])) by.set(e[3], []); by.get(e[3]).push(e); });
  var solid = [], loose = [];
  by.forEach(function (cells, block) {
    var set = new Set(cells.map(function (e) { return e[0] + "," + e[1] + "," + e[2]; }));
    cells.sort(function (a, b) { return a[1] - b[1] || a[2] - b[2] || a[0] - b[0]; });
    var fragile = /bars|pane|potted|lantern|fern|azalea|trapdoor|chain|_wall$/.test(block);
    cells.forEach(function (e) {
      var x = e[0], y = e[1], z = e[2];
      if (!set.has(x + "," + y + "," + z)) return;
      var x1 = x, z1 = z, y1 = y, ok, i, j;
      while (set.has((x1 + 1) + "," + y + "," + z)) x1++;
      for (;;) { ok = true; for (i = x; i <= x1; i++) if (!set.has(i + "," + y + "," + (z1 + 1))) { ok = false; break; } if (!ok) break; z1++; }
      for (;;) { ok = true; for (j = z; j <= z1 && ok; j++) for (i = x; i <= x1; i++) if (!set.has(i + "," + (y1 + 1) + "," + j)) { ok = false; break; } if (!ok) break; y1++; }
      for (var yy = y; yy <= y1; yy++) for (j = z; j <= z1; j++) for (i = x; i <= x1; i++) set.delete(i + "," + yy + "," + j);
      function r(v) { return "~" + (v === 0 ? "" : v); }
      var a = r(x - o[0]) + " " + r(y - o[1]) + " " + r(z - o[2]), c = r(x1 - o[0]) + " " + r(y1 - o[1]) + " " + r(z1 - o[2]);
      var line = (a === c ? "/setblock " + a : "/fill " + a + " " + c) + " minecraft:" + block;
      (fragile ? loose : solid).push([y, line]);
    });
  });
  function byY(a, b) { return a[0] - b[0]; }
  return solid.sort(byY).concat(loose.sort(byY)).map(function (q) { return q[1]; });
}

/* .zip with files stored as they are */
function zip(files) {
  var out = [], dir = [], n = 0;
  files.forEach(function (f) {
    var name = utf8(f.name), data = typeof f.data === "string" ? utf8(f.data) : f.data, crc = crc32(data), off = out.length;
    function head(sig, central) {
      var h = []; le(h, sig, 4); if (central) le(h, 20, 2);
      le(h, 20, 2); le(h, 0x0800, 2); le(h, 0, 2); le(h, 0, 2); le(h, 0x21, 2);
      le(h, crc, 4); le(h, data.length, 4); le(h, data.length, 4); le(h, name.length, 2); le(h, 0, 2);
      if (central) { le(h, 0, 2); le(h, 0, 2); le(h, 0, 2); le(h, 0, 4); le(h, off, 4); }
      for (var i = 0; i < name.length; i++) h.push(name[i]);
      return h;
    }
    var lh = head(0x04034b50, false), i;
    for (i = 0; i < lh.length; i++) out.push(lh[i]);
    for (i = 0; i < data.length; i++) out.push(data[i]);
    dir = dir.concat(head(0x02014b50, true)); n++;
  });
  var start = out.length;
  for (var i = 0; i < dir.length; i++) out.push(dir[i]);
  le(out, 0x06054b50, 4); le(out, 0, 2); le(out, 0, 2); le(out, n, 2); le(out, n, 2); le(out, dir.length, 4); le(out, start, 4); le(out, 0, 2);
  return Uint8Array.from(out);
}

root.HomeKitExport = { world: world, toSchem: toSchem, toCommands: toCommands, zip: zip, gzipStored: gzipStored, crc32: crc32 };
})(typeof globalThis !== "undefined" ? globalThis : this);
