/* Home build kit: every part is generated from a rule.
   Coordinates: x to your right (centre 0), y up (0 = first layer above the ground), z going in, away from you.
   Direction words in block states are local: north = towards you (-z), south = away (+z). Export turns them into Minecraft's.
   s = blocks per metre. A block is placed when its centre passes the part's rule. */
(function (root) {
"use strict";

function Vox() { this.m = new Map(); }
Vox.prototype.set = function (x, y, z, b) {
  var k = x + "," + y + "," + z;
  if (b) this.m.set(k, [x, y, z, b]); else this.m.delete(k);
};
Vox.prototype.get = function (x, y, z) {
  var e = this.m.get(x + "," + y + "," + z);
  return e ? e[3] : null;
};
Vox.prototype.box = function (x0, y0, z0, x1, y1, z1, b) {
  for (var y = y0; y <= y1; y++) for (var z = z0; z <= z1; z++) for (var x = x0; x <= x1; x++) this.set(x, y, z, b);
};
Vox.prototype.list = function () { return Array.from(this.m.values()); };

function hash(x, y, z) {
  var h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) >>> 0;
  h ^= h >>> 13; h = Math.imul(h, 1274126177) >>> 0;
  return h >>> 8;
}
function mod(a, n) { return ((a % n) + n) % n; }

/* What each block looks like in the preview and how it behaves when blocks connect. */
var BLOCKS = {
  polished_andesite: { c: 0x8f9291, j: 0.05 },
  andesite: { c: 0x86888a, j: 0.16 },
  polished_diorite: { c: 0xc9c9cc, j: 0.05 },
  polished_blackstone: { c: 0x35323b, j: 0.06 },
  polished_deepslate: { c: 0x4b4b4e, j: 0.05 },
  quartz_block: { c: 0xece7df, j: 0.02 },
  smooth_quartz: { c: 0xf1ede6, j: 0.01 },
  quartz_bricks: { c: 0xe2ddd3, j: 0.07 },
  smooth_stone: { c: 0xa3a3a3, j: 0.04 },
  light_blue_terracotta: { c: 0x736e8d, j: 0.06 },
  yellow_terracotta: { c: 0xbd8a26, j: 0.04 },
  smooth_sandstone: { c: 0xdcd0a2, j: 0.05 },
  clay: { c: 0xa3a9b7, j: 0.04 },
  gold_block: { c: 0xf5cf3c, j: 0.04 },
  red_wool: { c: 0xa62a25, j: 0.05 },
  sea_lantern: { c: 0xcfe7e0, j: 0.02 },
  ochre_froglight: { c: 0xf7d862, j: 0.03 },
  dirt: { c: 0x82603f, j: 0.1 },
  moss_block: { c: 0x5a6f2e, j: 0.12 },
  spruce_log: { c: 0x3b2a18, j: 0.06 },
  spruce_leaves: { c: 0x3b5f3a, j: 0.18, leaf: 1 },
  oak_leaves: { c: 0x4c7a2b, j: 0.18, leaf: 1 },
  glass: { c: 0xbfe3ee, glass: 1 },
  white_stained_glass: { c: 0xf4f8fb, glass: 1 },
  light_blue_stained_glass: { c: 0x8fc4ea, glass: 1 },
  polished_blackstone_slab: { c: 0x35323b, shape: "slab" },
  smooth_stone_slab: { c: 0xa3a3a3, shape: "slab" },
  waxed_cut_copper_slab: { c: 0xc27a4e, shape: "slab" },
  dark_oak_slab: { c: 0x44301a, shape: "slab" },
  dark_oak_trapdoor: { c: 0x4b351d, shape: "trap" },
  iron_bars: { c: 0x5e6266, shape: "bars" },
  yellow_stained_glass_pane: { c: 0xd9b536, shape: "pane" },
  polished_blackstone_wall: { c: 0x2c2a31, shape: "post" },
  chain: { c: 0x3b4150, shape: "chain" },
  lantern: { c: 0xe0a53c, shape: "lantern" },
  potted_red_tulip: { c: 0xd2312a, shape: "pot" },
  fern: { c: 0x5e9146, shape: "fern" },
  azalea: { c: 0x61792c, shape: "bush" },
  flowering_azalea: { c: 0x6a7a35, shape: "bushf" }
};
function parseBlock(b) {
  var i = b.indexOf("["), name = i < 0 ? b : b.slice(0, i), props = {};
  if (i >= 0) b.slice(i + 1, -1).split(",").forEach(function (kv) { var p = kv.split("="); props[p[0]] = p[1]; });
  var info = BLOCKS[name] || { c: 0xff00ff };
  return { name: name, props: props, info: info, shape: info.shape || (info.glass ? "glass" : "cube") };
}
function isFullSolid(b) {
  if (!b) return false;
  var p = parseBlock(b);
  return p.shape === "cube" && !p.info.leaf;
}
/* Bars and panes join to their neighbours the way they would when placed by hand. */
function connect(v) {
  v.list().forEach(function (e) {
    var b = e[3];
    if (b.indexOf("[") >= 0) return;
    if (b !== "iron_bars" && !/_pane$/.test(b)) return;
    function link(dx, dz) {
      var n = v.get(e[0] + dx, e[1], e[2] + dz);
      if (!n) return false;
      var nm = parseBlock(n).name;
      return nm === "iron_bars" || /_pane$/.test(nm) || isFullSolid(n);
    }
    v.set(e[0], e[1], e[2], b + "[east=" + link(1, 0) + ",north=" + link(0, -1) + ",south=" + link(0, 1) + ",west=" + link(-1, 0) + "]");
  });
  return v;
}

/* ---------- shared shapes ---------- */

/* Cone: a block at height j is in the tree when dx² + dz² ≤ r(j)², with r shrinking linearly to 0. */
function cone(v, ax, y0, az, Rb, Hb, s) {
  var trunk = Hb >= 4 ? 1 : 0, n = Hb - trunk;
  for (var t = 0; t < trunk; t++) v.set(ax, y0 + t, az, "spruce_log");
  for (var j = 0; j < n; j++) {
    var r = Rb * (1 - j / n), rc = Math.ceil(r);
    for (var dx = -rc; dx <= rc; dx++) for (var dz = -rc; dz <= rc; dz++) {
      var d2 = dx * dx + dz * dz;
      if (d2 > r * r) continue;
      var b = "spruce_leaves[persistent=true]";
      if (s >= 2 && d2 > (r - 1) * (r - 1)) {
        var h = hash(ax + dx, j, az + dz) % 10;
        if (h === 0) b = "red_wool"; else if (h === 1) b = "gold_block";
      }
      v.set(ax + dx, y0 + trunk + j, az + dz, b);
    }
  }
  v.set(ax, y0 + Hb, az, "gold_block");
}

/* ---------- 1. Front porch ---------- */
function buildPorch(p, s) {
  var v = new Vox();
  function B(m) { return Math.max(1, Math.round(m * s)); }
  var hw = Math.max(3, Math.round(p.W * s / 2));
  var P = B(p.pillar), F = B(p.fore);
  var R = Math.max(1, Math.round(p.steps * p.tread * s));
  var Lh = Math.max(1, Math.round(p.steps * p.rise * s));
  var D = Math.max(3, B(p.depth)), H = Math.max(5, B(p.H));
  var X0 = -hw - P, X1 = hw + P - 1;
  var zs = F + R, zb = zs + D, G = Math.max(2, B(1.8)), zr = zb + G + 1;
  var top = Lh + H;
  var x, y, z, k;

  // ground and forecourt paving: dots where x and z both hit their period, bands every second period
  var pd = Math.max(2, Math.round(0.9 * s));
  for (z = 0; z <= zr; z++) for (x = X0; x <= X1; x++) {
    var g = "polished_andesite";
    if (z < F) {
      if (z % (2 * pd) === 0) g = "polished_deepslate";
      else if (mod(x, pd) === 0 && z % pd === (pd >> 1)) g = "polished_blackstone";
    }
    v.set(x, -1, z, g);
  }

  // stairs: height(k) = ceil((k+1) * 2*Lh / R) half-blocks, a straight line rounded up to slabs
  for (k = 0; k < R; k++) {
    var hh = Math.min(2 * Lh, Math.ceil((k + 1) * 2 * Lh / R)), full = hh >> 1;
    for (x = -hw; x <= hw - 1; x++) {
      var rail = (x === -hw || x === hw - 1);
      for (y = 0; y < full; y++) v.set(x, y, F + k, "polished_blackstone");
      if (hh & 1) v.set(x, full, F + k, rail ? "polished_blackstone" : "polished_blackstone_slab[type=bottom]");
      if (rail) {
        var base = (hh + 1) >> 1;
        var nb = s === 1 ? 1 : Math.max(1, Math.round(0.9 * s) - 1);
        for (y = 0; y < nb; y++) v.set(x, base + y, F + k, "iron_bars");
        if (s >= 2) v.set(x, base + nb, F + k, "waxed_cut_copper_slab[type=bottom]");
      }
    }
  }
  // landing and everything behind it
  for (z = zs; z <= zr; z++) for (x = -hw; x <= hw - 1; x++) for (y = 0; y < Lh; y++)
    v.set(x, y, z, y === Lh - 1 ? "polished_diorite" : "polished_blackstone");

  // pillars and side walls
  var cw = B(0.6), dado = Lh + B(1.0), band = Lh + B(3.4), pbase = Lh + B(1.3);
  for (var side = -1; side <= 1; side += 2) for (var i = 0; i < P; i++) {
    x = side < 0 ? -hw - 1 - i : hw + i;
    for (z = F - P; z <= zr; z++) for (y = 0; y < top; y++) {
      var b = "quartz_block";
      if (z < F) { if (y < pbase || y === band) b = "polished_blackstone"; }
      else {
        var column = (z >= zs && z < zs + cw) || (z >= zb - cw && z <= zb) || z < zs || z > zb;
        if (y < dado || y === band) b = "polished_blackstone";
        else if (!column && i === 0 && y < band) b = "white_stained_glass";
      }
      v.set(x, y, z, b);
    }
  }
  // ceiling
  for (z = F - P; z <= zr; z++) for (x = X0; x <= X1; x++) v.set(x, top, z, "smooth_quartz");
  var lz = zs + (D >> 1), lx = Math.ceil(hw / 2);
  v.set(-lx, top, lz, "sea_lantern"); v.set(lx - 1, top, lz, "sea_lantern");

  // back wall
  var gw = Math.max(1, Math.round(1.0 * s)), fr = Math.max(1, Math.round(0.25 * s));
  var xd0 = gw + fr, dw = Math.min(B(p.doorW), hw - xd0), dh = B(p.doorH);
  var c = B(0.9), g2 = Math.max(c + 1, B(2.0)), ya = Math.max(g2 + 2, B(p.archY));
  var ph = Math.max(gw + 1, Math.round(1.65 * s));
  var aB = p.archA * s, bB = Math.min(Math.max(p.archB * s, 1.6), H - ya);
  function f(xi, yy) { var u = (xi + 0.5) / aB, w = (yy - ya + 0.5) / bB; return w < 0 ? 9 : u * u + w * w; }
  for (x = -hw; x <= hw - 1; x++) for (var yy = 0; yy < H; yy++) {
    var ax = x >= 0 ? x : -x - 1, bb = "quartz_block";
    if (ax < gw) { if (yy < c) bb = "polished_deepslate"; else if (yy < g2) bb = "glass"; else if (yy === g2) bb = "yellow_terracotta"; }
    else if (ax < xd0) { if (yy <= g2) bb = "yellow_terracotta"; }
    else if (ax < xd0 + dw) { if (yy < dh) bb = null; else if (yy === dh) bb = "polished_blackstone"; }
    else if (yy < B(1.0)) bb = "polished_blackstone";
    if (bb && yy > g2 && yy < ya && ax < ph) bb = "andesite";
    if (yy >= ya) {
      var fv = f(x, yy);
      if (fv <= 1) {
        bb = "light_blue_stained_glass";
        var edge = f(x - 1, yy) > 1 || f(x + 1, yy) > 1 || f(x, yy + 1) > 1;
        if (s >= 2 && edge) bb = "smooth_quartz";
        else if (bB >= 2.5) {
          // fan lattice: an inner half-ellipse at half size once there is room, and spokes at equal angles
          var ring = bB >= 6, q2 = ring ? 0.25 : 0.12, nsp = ring ? 6 : 4;
          var inner = fv <= q2, inEdge = ring && inner && (f(x - 1, yy) > q2 || f(x + 1, yy) > q2 || f(x, yy + 1) > q2);
          if (inEdge) bb = "smooth_quartz";
          else if (!inner) {
            var xb = x + 0.5, yb = yy - ya + 0.5;
            for (k = 1; k < nsp; k++) {
              var th = k * Math.PI / nsp, dx = aB * Math.cos(th), dy = bB * Math.sin(th);
              if (xb * dx + yb * dy > 0 && Math.abs(xb * dy - yb * dx) / Math.hypot(dx, dy) <= 0.5 + 1e-9) { bb = "smooth_quartz"; break; }
            }
          }
        }
      }
    }
    v.set(x, Lh + yy, zb, bb);
  }
  // guard room behind the window
  for (z = zb + 1; z <= zr; z++) for (x = -gw - fr; x <= gw + fr - 1; x++) {
    var wall = x < -gw || x >= gw || z === zr;
    for (yy = 0; yy <= g2; yy++) {
      if (yy === g2) v.set(x, Lh + yy, z, "smooth_quartz");
      else if (wall) v.set(x, Lh + yy, z, yy < B(1.0) ? "polished_blackstone" : "quartz_block");
    }
  }
  v.set(0, Lh + g2, zb + 1 + ((G - 1) >> 1), "sea_lantern");

  // lanterns on the mid columns
  var ly = Lh + B(3.0), lzc = zs + (cw >> 1);
  [-hw, hw - 1].forEach(function (xl) { v.set(xl, ly, lzc, "polished_blackstone"); v.set(xl, ly - 1, lzc, "lantern[hanging=true]"); });
  // poinsettias at the top of the stairs
  var np = B(0.7);
  for (i = 0; i < np; i++) [-hw + i, hw - 1 - i].forEach(function (xp) {
    if (s >= 2) { v.set(xp, Lh, zs, "polished_blackstone"); v.set(xp, Lh + 1, zs, "potted_red_tulip"); }
    else v.set(xp, Lh, zs, "potted_red_tulip");
  });
  // Christmas tree
  cone(v, gw, Lh, Math.floor(zb - Math.max(0.5, 0.75 * s)), p.treeR * s, B(p.treeH), s);

  return { v: v, facts: { hw: hw, R: R, Lh: Lh, aB: aB, bB: bB, H: H, D: D } };
}

/* ---------- 2. Planter: square with the corners cut off ---------- */
function buildPlanter(p, s) {
  var v = new Vox(), Rb = p.R * s, lim = 2 * Rb - p.cut * s + 1e-9, n = Math.ceil(Rb);
  var hb = Math.max(1, Math.round(p.h * s));
  function inside(x, z) { var u = Math.abs(x + 0.5), w = Math.abs(z + 0.5); return Math.max(u, w) <= Rb + 1e-9 && u + w <= lim; }
  for (var x = -n; x < n; x++) for (var z = -n; z < n; z++) {
    if (!inside(x, z)) continue;
    var wall = !inside(x - 1, z) || !inside(x + 1, z) || !inside(x, z - 1) || !inside(x, z + 1);
    for (var y = 0; y < hb; y++) v.set(x, y, z, wall ? "quartz_bricks" : (y === hb - 1 ? "moss_block" : "dirt"));
    if (!wall) {
      var h = hash(x, 7, z) % 10;
      var pl = h < 3 ? "fern" : h < 5 ? "azalea" : h < 6 ? "flowering_azalea" : h < 8 ? "oak_leaves[persistent=true]" : null;
      if (pl) v.set(x, hb, z, pl);
    }
  }
  return { v: v, facts: { Rb: Rb, lim: lim } };
}

/* ---------- 3. Globe lamp ---------- */
function buildLamp(p, s) {
  var v = new Vox(), hb = Math.max(2, Math.round(p.post * s)), rb = p.r * s, arm = Math.max(1, Math.round(p.arm * s));
  for (var y = 0; y < hb; y++) v.set(0, y, 0, y === 0 && s >= 2 ? "polished_blackstone" : "polished_blackstone_wall");
  function globe(cx, cy) {
    var rc = Math.max(0, Math.ceil(rb - 0.5));
    for (var dx = -rc; dx <= rc; dx++) for (var dy = -rc; dy <= rc; dy++) for (var dz = -rc; dz <= rc; dz++)
      if (dx * dx + dy * dy + dz * dz <= Math.max(rb * rb, 0.01)) v.set(cx + dx, cy + dy, dz, "ochre_froglight");
  }
  var rc = Math.max(0, Math.ceil(rb - 0.5));
  globe(0, hb + rc);
  for (var a = 1; a < arm; a++) { v.set(a, hb - 1, 0, "chain[axis=x]"); v.set(-a, hb - 1, 0, "chain[axis=x]"); }
  globe(arm + rc, hb - 1); globe(-arm - rc, hb - 1);
  return { v: v, facts: { rb: rb } };
}

/* ---------- 4. Back gate: bars cut off under a parabola ---------- */
function buildGate(p, s) {
  var v = new Vox(), half = Math.max(1, Math.round(p.W * s / 2)), a = p.W / 2;
  var Pp = Math.max(1, Math.round(p.pillar * s)), hp = Math.max(2, Math.round(p.ph * s)), gz = Pp >> 1;
  for (var x = -half; x < half; x++) {
    var xm = (x + 0.5) / s, t = p.h0 + p.c * (1 - (xm / a) * (xm / a));
    var n = Math.max(1, Math.round(t * s));
    for (var y = 0; y < n; y++) {
      var gold = y === n - 1 || (s >= 2 && y === (n >> 1));
      v.set(x, y, gz, gold ? "yellow_stained_glass_pane" : "iron_bars");
    }
  }
  [-1, 1].forEach(function (side) {
    for (var i = 0; i < Pp; i++) {
      var px = side < 0 ? -half - 1 - i : half + i;
      for (var z = 0; z < Pp; z++) {
        for (var y = 0; y < hp; y++) v.set(px, y, z, "light_blue_terracotta");
        v.set(px, hp, z, "smooth_stone_slab[type=bottom]");
      }
    }
    var lx = side < 0 ? -half - 1 - ((Pp - 1) >> 1) : half + ((Pp - 1) >> 1);
    v.set(lx, hp, gz, "polished_blackstone"); v.set(lx, hp + 1, gz, "lantern[hanging=false]");
  });
  return { v: v, facts: { half: half } };
}

/* ---------- 5. Paving: zigzag from a triangle wave, frame from distance to the edge ---------- */
function buildPaving(p, s) {
  var v = new Vox(), n = Math.max(4, Math.round(p.L * s)), per = Math.max(2, Math.round(p.per)), q = Math.max(1, Math.round(p.q)), fd = Math.max(0, Math.round(p.frame));
  for (var x = 0; x < n; x++) for (var z = 0; z < n; z++) {
    var d = Math.min(x, z, n - 1 - x, n - 1 - z);
    var tri = Math.abs(mod(z, 2 * q) - q);
    var b = "smooth_sandstone";
    if (d === fd) b = "clay";
    else if (d > fd + 1 && mod(x + tri, per) === 0) b = "polished_blackstone";
    v.set(x - (n >> 1), -1, z, b);
  }
  return { v: v, facts: { n: n } };
}

/* ---------- 6. Bench ---------- */
function buildBench(p, s) {
  var v = new Vox(), len = Math.max(2, Math.round(p.len * s)), dz = Math.max(1, Math.round(p.depth * s));
  var ht = Math.max(1, Math.round(p.seat * s * 2)), sy = (ht - 1) >> 1, slab = "dark_oak_slab[type=" + ((ht & 1) ? "bottom" : "top") + "]";
  var bh = Math.max(1, Math.round(0.4 * s)), by = (ht + 1) >> 1, x0 = -(len >> 1);
  for (var i = 0; i < len; i++) {
    for (var z = 0; z < dz; z++) v.set(x0 + i, sy, z, slab);
    for (var y = 0; y < bh; y++) v.set(x0 + i, by + y, dz - 1, "dark_oak_trapdoor[facing=north,half=bottom,open=true]");
    if (i === 0 || i === len - 1) for (y = 0; y < sy; y++) v.set(x0 + i, y, dz - 1, "iron_bars");
  }
  return { v: v, facts: {} };
}

/* ---------- 7. Curved balcony: quarter of a disc, wall on the rim ---------- */
function buildBalcony(p, s) {
  var v = new Vox(), Rb = p.R * s, n = Math.ceil(Rb), fh = Math.max(2, Math.round(p.fh * s)), ph = Math.max(1, Math.round(p.wall * s));
  function inside(x, z) { return x >= 0 && z >= 0 && (x + 0.5) * (x + 0.5) + (z + 0.5) * (z + 0.5) <= Rb * Rb; }
  for (var k = 0; k < Math.max(1, Math.round(p.floors)); k++) {
    var y0 = k * fh;
    for (var x = 0; x < n; x++) for (var z = 0; z < n; z++) {
      if (!inside(x, z)) continue;
      v.set(x, y0, -1 - z, "smooth_stone");   // mirrored so the curve faces you
      if (!inside(x + 1, z) || !inside(x, z + 1)) for (var y = 1; y <= ph; y++) v.set(x, y0 + y, -1 - z, "light_blue_terracotta");
    }
  }
  return { v: v, facts: { Rb: Rb, fh: fh } };
}

/* ---------- 8. Tree on its own ---------- */
function buildTree(p, s) {
  var v = new Vox();
  cone(v, 0, 0, 0, p.R * s, Math.max(2, Math.round(p.H * s)), s);
  return { v: v, facts: {} };
}

/* ---------- catalogue: names, numbers to measure, and the rule in words ---------- */
function N(x, d) { return '<b class="n">' + (+x.toFixed(d == null ? 1 : d)).toString() + "</b>"; }
var PARTS = [
  { id: "porch", en: "Front porch", zh: "正門門廊", src: "photo", build: buildPorch,
    note: "Built from four clear photos. Proportions should be close; every length still needs a tape measure.",
    params: [
      { k: "W", en: "Width between the two pillars", zh: "兩根門牌柱之間的寬", v: 6.0, min: 3, max: 12, step: 0.1, u: "m" },
      { k: "steps", en: "Number of steps", zh: "階梯幾階", v: 5, min: 1, max: 12, step: 1, u: "steps" },
      { k: "rise", en: "Height of one step", zh: "一階的高度", v: 0.16, min: 0.1, max: 0.3, step: 0.01, u: "m" },
      { k: "tread", en: "Depth of one step", zh: "一階的深度", v: 0.35, min: 0.2, max: 0.6, step: 0.01, u: "m" },
      { k: "depth", en: "Top step to the back wall", zh: "最上階到後牆", v: 5.0, min: 2, max: 12, step: 0.1, u: "m" },
      { k: "H", en: "Floor to ceiling", zh: "地板到天花板", v: 5.0, min: 3, max: 9, step: 0.1, u: "m" },
      { k: "archA", en: "Arch: half of its width (a)", zh: "拱窗半寬 a", v: 2.5, min: 1, max: 5, step: 0.1, u: "m" },
      { k: "archB", en: "Arch: its height (b)", zh: "拱窗高度 b", v: 1.4, min: 0.5, max: 4, step: 0.1, u: "m" },
      { k: "archY", en: "Floor to the bottom of the arch", zh: "地板到拱窗底", v: 3.1, min: 2, max: 6, step: 0.1, u: "m" },
      { k: "doorW", en: "Side door width", zh: "側門寬", v: 0.9, min: 0.6, max: 2, step: 0.05, u: "m" },
      { k: "doorH", en: "Side door height", zh: "側門高", v: 2.2, min: 1.8, max: 3, step: 0.05, u: "m" },
      { k: "pillar", en: "Pillar thickness", zh: "柱子粗細", v: 0.8, min: 0.4, max: 1.5, step: 0.05, u: "m" },
      { k: "fore", en: "Paving in front of the steps", zh: "階梯前的地磚深度", v: 3.0, min: 1, max: 6, step: 0.1, u: "m" },
      { k: "treeR", en: "Christmas tree radius", zh: "聖誕樹半徑", v: 0.55, min: 0.3, max: 1.5, step: 0.05, u: "m" },
      { k: "treeH", en: "Christmas tree height", zh: "聖誕樹高", v: 2.0, min: 1, max: 4, step: 0.1, u: "m" }
    ],
    rules: function (p, s, t) { return [
      { h: "Arch window: half an ellipse", zh: "拱窗：半個橢圓", f: "(x / " + N(t.aB) + ")² + (y / " + N(t.bB) + ")² ≤ 1,  y ≥ 0", n: "a = " + p.archA + " m and b = " + p.archB + " m become " + N(t.aB) + " and " + N(t.bB) + " blocks at this scale. At 1 block per metre the curve is gone: there are too few blocks to draw it." },
      { h: "Stairs: a line, rounded up", zh: "階梯：一條斜線取整", f: "h(k) = ⌈(k + 1) · " + N(2 * t.Lh, 0) + " / " + N(t.R, 0) + "⌉ half-blocks", n: "⌈ ⌉ means round up. Slope = rise ÷ run = " + (p.rise / p.tread).toFixed(2) + ". The staircase is the line y = " + (p.rise / p.tread).toFixed(2) + "·z drawn with slabs." },
      { h: "Christmas tree: a cone", zh: "聖誕樹：圓錐", f: "x² + z² ≤ ( " + N(p.treeR * s) + " · (1 − y / h) )²", n: "The radius shrinks in a straight line from the bottom to zero at the top." }
    ]; } },
  { id: "planter", en: "Planter", zh: "中庭花台", src: "video", build: buildPlanter,
    note: "The real planters have several shapes. This is one module; change the numbers to get the others.",
    params: [
      { k: "R", en: "Half of the width", zh: "半寬 R", v: 2.0, min: 0.5, max: 6, step: 0.1, u: "m" },
      { k: "cut", en: "How much each corner is cut", zh: "切角大小 c", v: 0.8, min: 0, max: 4, step: 0.1, u: "m" },
      { k: "h", en: "Wall height", zh: "花台高", v: 0.7, min: 0.3, max: 1.5, step: 0.05, u: "m" }
    ],
    rules: function (p, s, t) { return [
      { h: "A square with the corners cut off", zh: "正方形切掉四個角", f: "max(|x|, |z|) ≤ " + N(t.Rb) + "  and  |x| + |z| ≤ " + N(t.lim), n: "The first rule is a square. The second is a diamond. Together they make an octagon. Set the cut to 0 and it is a square again." }
    ]; } },
  { id: "lamp", en: "Globe lamp", zh: "黃球燈", src: "video", build: buildLamp,
    note: "Make the globe radius bigger than real life to watch a sphere appear.",
    params: [
      { k: "post", en: "Post height", zh: "燈柱高", v: 2.8, min: 1.5, max: 5, step: 0.1, u: "m" },
      { k: "arm", en: "Arm length", zh: "橫臂長", v: 0.4, min: 0.2, max: 2, step: 0.1, u: "m" },
      { k: "r", en: "Globe radius", zh: "燈球半徑 r", v: 0.2, min: 0.1, max: 1.5, step: 0.05, u: "m" }
    ],
    rules: function (p, s, t) { return [
      { h: "Each globe: a sphere", zh: "燈球：球", f: "x² + y² + z² ≤ " + N(t.rb, 2) + "²", n: "With r below about 0.9 blocks only the centre block passes the rule, so the sphere is a single block." }
    ]; } },
  { id: "gate", en: "Back gate", zh: "後門鐵門", src: "video", build: buildGate,
    note: "The real gate top dips before it rises. A parabola is the closest simple curve.",
    params: [
      { k: "W", en: "Opening width", zh: "門寬", v: 3.2, min: 1, max: 6, step: 0.1, u: "m" },
      { k: "h0", en: "Gate height at the two ends", zh: "兩端的門高", v: 1.9, min: 1, max: 3, step: 0.1, u: "m" },
      { k: "c", en: "Extra height in the middle", zh: "中間多出來的高度", v: 0.6, min: 0, max: 2, step: 0.1, u: "m" },
      { k: "pillar", en: "Pillar thickness", zh: "門柱粗細", v: 0.6, min: 0.3, max: 1.2, step: 0.05, u: "m" },
      { k: "ph", en: "Pillar height", zh: "門柱高", v: 2.6, min: 1.5, max: 4, step: 0.1, u: "m" }
    ],
    rules: function (p, s) { return [
      { h: "Top of the gate: a parabola", zh: "門頂：拋物線", f: "y ≤ " + N(p.h0 * s) + " + " + N(p.c * s) + " · (1 − (x / " + N(p.W * s / 2) + ")²)", n: "Highest in the middle (x = 0), back down to the end height where x = ±" + (p.W / 2).toFixed(1) + " m." }
    ]; } },
  { id: "paving", en: "Paving pattern", zh: "中庭地磚", src: "video", build: buildPaving,
    note: "One block stands for one tile here, whatever the scale. Real tiles are about 10 cm.",
    params: [
      { k: "L", en: "Patch size", zh: "一塊的邊長", v: 16, min: 4, max: 30, step: 1, u: "m" },
      { k: "per", en: "Gap between black lines (p)", zh: "黑線間隔 p", v: 4, min: 2, max: 10, step: 1, u: "tiles" },
      { k: "q", en: "Length of one zig (q)", zh: "折線一段長 q", v: 3, min: 1, max: 8, step: 1, u: "tiles" },
      { k: "frame", en: "Blue frame: distance from the edge", zh: "藍框離邊幾格", v: 1, min: 0, max: 8, step: 1, u: "tiles" }
    ],
    rules: function (p) { var per = Math.round(p.per), q = Math.round(p.q); return [
      { h: "Black zigzag: remainders", zh: "黑色折線：餘數", f: "(x + | z mod " + N(2 * q, 0) + " − " + N(q, 0) + " |) mod " + N(per, 0) + " = 0", n: "| z mod 2q − q | goes down and up like a triangle wave. Adding it to x bends straight stripes into zigzags." },
      { h: "Blue frame: distance to the edge", zh: "藍框：到邊的距離", f: "min(x, z, n − 1 − x, n − 1 − z) = " + N(Math.round(p.frame), 0), n: "Every tile at the same distance from the nearest edge. That set is a square ring. The zigzag only runs inside it." }
    ]; } },
  { id: "bench", en: "Bench", zh: "長椅", src: "video", build: buildBench,
    note: "Slabs for the seat, open trapdoors for the back.",
    params: [
      { k: "len", en: "Length", zh: "長度", v: 1.5, min: 1, max: 4, step: 0.1, u: "m" },
      { k: "seat", en: "Seat height", zh: "座面高", v: 0.45, min: 0.3, max: 0.7, step: 0.05, u: "m" },
      { k: "depth", en: "Seat depth", zh: "座面深", v: 0.5, min: 0.3, max: 1, step: 0.05, u: "m" }
    ],
    rules: function (p, s) { return [
      { h: "Seat height in half-blocks", zh: "座面高：取最近的半格", f: "round(" + p.seat + " × " + s + " × 2) = " + N(Math.max(1, Math.round(p.seat * s * 2)), 0) + " half-blocks", n: "Minecraft only has full blocks and slabs, so every height is rounded to the nearest half." }
    ]; } },
  { id: "balcony", en: "Curved balcony", zh: "弧形陽台", src: "video", build: buildBalcony,
    note: "The tower has curved balconies at the corners. One quarter-circle per floor, stacked.",
    params: [
      { k: "R", en: "Radius", zh: "半徑 R", v: 3.0, min: 1, max: 8, step: 0.1, u: "m" },
      { k: "wall", en: "Railing wall height", zh: "女兒牆高", v: 1.1, min: 0.5, max: 1.5, step: 0.05, u: "m" },
      { k: "fh", en: "Height of one floor", zh: "一層樓高", v: 3.0, min: 2.5, max: 4, step: 0.1, u: "m" },
      { k: "floors", en: "Floors to stack", zh: "疊幾層", v: 3, min: 1, max: 12, step: 1, u: "floors" }
    ],
    rules: function (p, s, t) { return [
      { h: "Floor: a quarter of a disc", zh: "樓板：四分之一圓", f: "x² + z² ≤ " + N(t.Rb) + "²,  x ≥ 0,  z ≥ 0", n: "The wall is every floor block with a neighbour outside the circle." },
      { h: "Floor k: a translation", zh: "第 k 層：平移", f: "y = k · " + N(t.fh, 0), n: "The same shape moved straight up. This is what //stack does." }
    ]; } },
  { id: "tree", en: "Christmas tree", zh: "聖誕樹", src: "photo", build: buildTree,
    note: "The lobby tree on its own, in case you want a bigger one.",
    params: [
      { k: "R", en: "Radius at the bottom", zh: "底部半徑 R", v: 0.8, min: 0.3, max: 4, step: 0.1, u: "m" },
      { k: "H", en: "Height", zh: "高度 h", v: 2.5, min: 1, max: 12, step: 0.1, u: "m" }
    ],
    rules: function (p, s) { return [
      { h: "A cone", zh: "圓錐", f: "x² + z² ≤ ( " + N(p.R * s) + " · (1 − y / " + N(Math.max(2, Math.round(p.H * s)), 0) + ") )²", n: "Each layer is a disc. The radius drops by the same amount every layer." }
    ]; } }
];

function defaults(part) { var o = {}; part.params.forEach(function (q) { o[q.k] = q.v; }); return o; }
function partOf(id) { return PARTS.filter(function (q) { return q.id === id; })[0]; }
function paramsFor(part, measured) {
  var p = defaults(part);
  if (measured) part.params.forEach(function (q) {
    var m = measured[q.k];
    if (typeof m === "number" && isFinite(m)) p[q.k] = Math.min(q.max, Math.max(q.min, m));
  });
  return p;
}
function bounds(list) {
  var mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  list.forEach(function (e) { for (var i = 0; i < 3; i++) { if (e[i] < mn[i]) mn[i] = e[i]; if (e[i] > mx[i]) mx[i] = e[i]; } });
  return { min: mn, max: mx, size: [mx[0] - mn[0] + 1, mx[1] - mn[1] + 1, mx[2] - mn[2] + 1] };
}
/* One part on its own. */
function build(id, measured, s) {
  var part = partOf(id), p = paramsFor(part, measured), r = part.build(p, s);
  connect(r.v);
  var list = r.v.list(), b = bounds(list);
  // paste point: stand one block in front of the model, on its centre line
  return { part: part, p: p, s: s, vox: r.v, list: list, min: b.min, max: b.max, size: b.size, origin: [0, 0, b.min[2] - 1], facts: r.facts, rules: part.rules(p, s, r.facts) };
}

/* ---------- site plan: parts moved, turned and mirrored onto one lot ---------- */
var TURN = { east: "south", south: "west", west: "north", north: "east" };   // a quarter turn anticlockwise on the plan
function turnBlock(b, rot, flip) {
  if (b.indexOf("facing=") < 0 && b.indexOf("axis=") < 0) return b;
  return b.replace(/facing=(\w+)/, function (m, d) {
    if (flip && (d === "east" || d === "west")) d = d === "east" ? "west" : "east";
    for (var i = 0; i < rot; i++) d = TURN[d] || d;
    return "facing=" + d;
  }).replace(/axis=([xz])/, function (m, a) { return "axis=" + ((rot & 1) ? (a === "x" ? "z" : "x") : a); });
}
var cellCache = new Map();
function partCells(id, measured, s) {
  var part = partOf(id), p = paramsFor(part, measured), key = id + "|" + s + "|" + JSON.stringify(p), c = cellCache.get(key);
  if (!c) {
    var list = part.build(p, s).v.list(), z0 = 1e9;
    list.forEach(function (e) { if (e[2] < z0) z0 = e[2]; });
    c = list.map(function (e) { return [e[0], e[1], e[2] - z0, e[3]]; });
    if (cellCache.size > 60) cellCache.clear();
    cellCache.set(key, c);
  }
  return c;
}
/* mirror: (x, z) -> (-x, z).   quarter turn: (x, z) -> (-z, x).   move: (x, z) -> (x + a, z + b) */
function place(v, cells, ox, oz, rot, flip) {
  var mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  cells.forEach(function (c) {
    var x = c[0], z = c[2], t;
    if (flip) x = -1 - x;
    for (var i = 0; i < rot; i++) { t = x; x = -1 - z; z = t; }
    x += ox; z += oz;
    v.set(x, c[1], z, turnBlock(c[3], rot, flip));
    if (x < mn[0]) mn[0] = x; if (x > mx[0]) mx[0] = x; if (c[1] < mn[1]) mn[1] = c[1]; if (c[1] > mx[1]) mx[1] = c[1]; if (z < mn[2]) mn[2] = z; if (z > mx[2]) mx[2] = z;
  });
  return { min: mn, max: mx };
}
function compose(site, measuredAll) {
  var v = new Vox(), s = site.s, Wb = Math.round(site.W * s), Db = Math.round(site.D * s), boxes = [];
  var pv = paramsFor(partOf("paving"), (measuredAll || {}).paving), per = Math.max(2, Math.round(pv.per)), q = Math.max(1, Math.round(pv.q));
  for (var x = 0; x < Wb; x++) for (var z = 0; z < Db; z++) {
    var b = "smooth_sandstone";
    if (site.pave) {
      var d = Math.min(x, z, Wb - 1 - x, Db - 1 - z);
      if (d === 1) b = "clay"; else if (d > 2 && mod(x + Math.abs(mod(z, 2 * q) - q), per) === 0) b = "polished_blackstone";
    }
    v.set(x, -1, z, b);
  }
  site.items.forEach(function (it) {
    var cells = partCells(it.part, (measuredAll || {})[it.part], s);
    var box = place(v, cells, Math.round(it.x * s), Math.round(it.z * s), it.rot & 3, !!it.flip);
    boxes.push({ id: it.id, min: box.min, max: box.max });
  });
  connect(v);
  var list = v.list(), bb = bounds(list);
  return { site: true, s: s, vox: v, list: list, min: bb.min, max: bb.max, size: bb.size, origin: [Wb >> 1, 0, -1], boxes: boxes, lot: [Wb, Db] };
}

/* Section drawing: take away the half on your left so the inside shows when you look from the side. */
function section(m) {
  var v = new Vox(), cx = Math.floor((m.min[0] + m.max[0] + 1) / 2), out = {};
  m.list.forEach(function (e) { if (e[0] >= cx) v.set(e[0], e[1], e[2], e[3]); });
  for (var k in m) out[k] = m[k];
  out.vox = v; out.list = v.list();
  return out;
}

root.HomeKit = { PARTS: PARTS, BLOCKS: BLOCKS, build: build, compose: compose, section: section, partOf: partOf, parseBlock: parseBlock, hash: hash, defaults: defaults };
})(typeof globalThis !== "undefined" ? globalThis : this);
