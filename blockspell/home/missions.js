/* Missions: short questions to answer before measuring anything. Every answer is checked against the model itself. */
(function (root) {
"use strict";
var K = root.HomeKit;
function count(m, name) { return m.list.filter(function (e) { return e[3].indexOf(name) === 0; }).length; }

var MISSIONS = [
  { id: "span", zh: "門柱之間", en: "Blocks between the pillars", part: "porch", s: 3, view: "front", kind: "num", unit: "blocks",
    q: "The two pillars are 6 m apart. Here 3 blocks = 1 m. How many blocks fit between them?",
    ans: function (m) { return m.facts.hw * 2; }, tol: 0,
    why: "6 × 3 = 18. Every length is multiplied by the scale factor." },
  { id: "area", zh: "面積長得比較快", en: "Area grows faster", part: "paving", s: 1, after: { s: 2 }, view: "plan", kind: "num", unit: "tiles",
    q: "This patch is 16 × 16 = 256 tiles. Double the scale. How many tiles now?",
    ans: function () { return K.build("paving", null, 2).list.length; }, tol: 0,
    why: "Both sides double, so the count is × 4. Area grows with the square of the scale factor: 2² = 4." },
  { id: "hollow", zh: "空心的東西", en: "Hollow things", part: "porch", s: 1, after: { s: 2 }, view: "corner", kind: "choice",
    q: "The porch has 485 blocks at 1 block = 1 m. Double the scale. About how many blocks?",
    opts: ["970  (× 2)", "1,940  (× 4)", "2,500", "3,880  (× 8)"], right: 2,
    why: "A solid cube would be × 8 and a flat sheet × 4. The porch is walls, floor and ceiling around air, so it lands in between: 2,503." },
  { id: "slope", zh: "階梯的斜率", en: "Slope of the stairs", part: "porch", s: 3, view: "side", cut: true, kind: "num", unit: "",
    q: "Each step is 0.16 m high and 0.35 m deep. Slope = rise ÷ run. What is it, to 2 decimals?",
    ans: function () { return 0.16 / 0.35; }, tol: 0.011,
    why: "0.16 ÷ 0.35 ≈ 0.46. Five steps or fifty, the slope is the same." },
  { id: "ramp", zh: "一比二", en: "One in two", part: "porch", s: 3, view: "side", cut: true, kind: "goal",
    q: "Building rules say stairs should not be steeper than 1 : 2. Set the step so the slope is exactly 0.5.",
    ctl: [{ k: "rise", min: 0.1, max: 0.3, step: 0.01 }, { k: "tread", min: 0.2, max: 0.6, step: 0.01 }],
    read: function (p) { return "slope = " + p.rise.toFixed(2) + " ÷ " + p.tread.toFixed(2) + " = " + (p.rise / p.tread).toFixed(3); },
    goal: function (p) { return Math.abs(p.rise / p.tread - 0.5) < 0.003; },
    why: "Any step whose depth is twice its height works. All those steps are similar triangles." },
  { id: "octagon", zh: "正八邊形", en: "A regular octagon", part: "planter", s: 4, view: "plan", kind: "goal",
    q: "R is 2 m. Change the cut until all 8 sides are the same length. Then work out the exact cut on paper.",
    ctl: [{ k: "cut", min: 0, max: 2, step: 0.01 }],
    read: function (p) { return "straight side = 2R − 2c = " + (2 * p.R - 2 * p.cut).toFixed(2) + " m,  slanted side = c·√2 = " + (p.cut * Math.SQRT2).toFixed(2) + " m"; },
    goal: function (p) { return Math.abs(2 * p.R - 2 * p.cut - p.cut * Math.SQRT2) < 0.05; },
    why: "2R − 2c = c√2 gives c = 2R ÷ (2 + √2) ≈ 1.17 m. The slanted side is the hypotenuse of a right triangle with two legs of length c." },
  { id: "diamond", zh: "菱形", en: "Only the diamond", part: "planter", s: 4, view: "plan", kind: "goal",
    q: "Two rules make this shape: a square and a diamond. Change the cut until the square rule does nothing.",
    ctl: [{ k: "cut", min: 0, max: 4, step: 0.1 }],
    read: function (p) { return "square: max(|x|, |z|) ≤ " + p.R + "   diamond: |x| + |z| ≤ " + (2 * p.R - p.cut).toFixed(1); },
    goal: function (p) { return 2 * p.R - p.cut <= p.R + 1e-9; },
    why: "Once |x| + |z| ≤ R, every point already has |x| ≤ R and |z| ≤ R. The diamond is a square turned 45°." },
  { id: "gate", zh: "拋物線不是直線", en: "A parabola is not a line", part: "gate", s: 3, view: "front", kind: "num", unit: "m",
    q: "The gate is 1.9 m high at the ends and 0.6 m higher in the middle. Half-way between the middle and one end, how high is it?",
    ans: function () { return 1.9 + 0.6 * 0.75; }, tol: 0.011,
    why: "1.9 + 0.6 × (1 − (½)²) = 1.9 + 0.45 = 2.35 m. A straight line would give 2.2 m. The parabola stays high for longer." },
  { id: "globe", zh: "球什麼時候出現", en: "When does a sphere appear", part: "lamp", s: 3, view: "front", kind: "goal",
    q: "The real globe has r = 0.2 m. Here that is one single block. Find a radius that makes each globe exactly 5 blocks wide.",
    ctl: [{ k: "r", min: 0.1, max: 1.5, step: 0.05 }],
    read: function (p, m) { var rb = p.r * m.s, w = 2 * Math.min(Math.floor(rb + 1e-9), Math.max(0, Math.ceil(rb - 0.5))) + 1; return "r = " + p.r.toFixed(2) + " m = " + rb.toFixed(2) + " blocks.  Globe width: " + w + (w === 1 ? " block" : " blocks"); },
    goal: function (p, m) { var rb = p.r * m.s; return 2 * Math.min(Math.floor(rb + 1e-9), Math.max(0, Math.ceil(rb - 0.5))) + 1 === 5; },
    why: "A block is in when x² + y² + z² ≤ r². Along the middle row that means |x| ≤ r, so 5 blocks need r of at least 2 blocks: 2 ÷ 3 ≈ 0.67 m." },
  { id: "mod", zh: "餘數", en: "Remainders", part: "paving", s: 1, view: "plan", kind: "choice",
    q: "Count from the left edge (x = 0) and the front edge (z = 0). The rule is (x + |z mod 6 − 3|) mod 4 = 0. Which tile in row z = 5 is black?",
    opts: ["(4, 5)", "(5, 5)", "(6, 5)", "(7, 5)"], right: 2,
    why: "|5 mod 6 − 3| = 2, so x + 2 must be a multiple of 4. x = 6 works: 8 mod 4 = 0." },
  { id: "cone", zh: "圓錐", en: "Inside the cone", part: "tree", s: 4, view: "front", kind: "num", unit: "m",
    q: "The tree is 2.5 m tall with a radius of 0.8 m at the bottom. What is its radius 1 m above the floor?",
    ans: function () { return 0.8 * (1 - 1 / 2.5); }, tol: 0.011,
    why: "Similar triangles: the part above 1 m is 1.5 ÷ 2.5 = 0.6 of the whole tree, so its radius is 0.6 × 0.8 = 0.48 m." },
  { id: "circle", zh: "圓裡面有幾格", en: "Blocks inside the circle", part: "balcony", s: 1, over: { floors: 1 }, view: "plan", kind: "num", unit: "blocks",
    q: "R = 3 blocks. A floor block is in when its centre (x + 0.5, z + 0.5) is inside the circle. How many floor blocks are there?",
    ans: function (m) { return count(m, "smooth_stone"); }, tol: 0,
    why: "Only the far corner fails: 2.5² + 2.5² = 12.5 > 9. The other 8 blocks of the 3 × 3 pass." }
];

/* Find the change: one number is altered, you compare the two models and say which. */
var SAB = {
  porch: { s: 2, k: ["W", "steps", "H", "depth", "archB", "treeH"] },
  planter: { s: 3, k: ["R", "cut", "h"] },
  gate: { s: 3, k: ["W", "h0", "c", "ph"] },
  lamp: { s: 3, k: ["post", "arm", "r"] },
  tree: { s: 4, k: ["R", "H"] },
  balcony: { s: 2, k: ["R", "wall", "fh", "floors"] }
};
function sabotage(rand) {
  rand = rand || Math.random;
  var ids = Object.keys(SAB);
  for (var tries = 0; tries < 40; tries++) {
    var id = ids[Math.floor(rand() * ids.length)], cfg = SAB[id], part = K.partOf(id);
    var k = cfg.k[Math.floor(rand() * cfg.k.length)], q = part.params.filter(function (x) { return x.k === k; })[0];
    var f = [0.6, 0.7, 1.4, 1.6][Math.floor(rand() * 4)], to = q.v * f;
    to = q.step >= 1 ? Math.round(to) : Math.round(to * 100) / 100;
    to = Math.min(q.max, Math.max(q.min, to));
    if (to === q.v) continue;
    var over = {}; over[k] = to;
    var a = K.build(id, null, cfg.s), b = K.build(id, over, cfg.s);
    if (a.list.length === b.list.length && a.size.join() === b.size.join()) continue;
    var opts = cfg.k.slice().sort(function () { return rand() - 0.5; }).filter(function (x) { return x !== k; }).slice(0, 3);
    opts.splice(Math.floor(rand() * (opts.length + 1)), 0, k);
    return { part: id, s: cfg.s, k: k, from: q.v, to: to, unit: q.u, opts: opts, over: over };
  }
  return null;
}
root.HomeKitMissions = { list: MISSIONS, sabotage: sabotage };
})(typeof globalThis !== "undefined" ? globalThis : this);
