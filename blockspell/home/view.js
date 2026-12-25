/* 3D drawing of a block model: turn it, look from above, pick things on the ground, or walk through it.
   The kit's z runs away from you; three.js draws it mirrored (scale z = -1) so that x stays on your right. */
(function (root) {
"use strict";
var K = root.HomeKit;
var SH = { px: 0.8, nx: 0.8, py: 1, ny: 0.5, pz: 0.62, nz: 0.76 };
var GLOW = { sea_lantern: 1, ochre_froglight: 1, lantern: 1 };
var cache = new Map();
function rgb(hex) { return [(hex >> 16 & 255) / 255, (hex >> 8 & 255) / 255, (hex & 255) / 255]; }
function info(b) { var p = cache.get(b); if (!p) { p = K.parseBlock(b); p.rgb = rgb(p.info.c); cache.set(b, p); } return p; }

function boxesFor(p) {
  var pr = p.props, c = p.rgb, t = function (k) { return pr[k] === "true"; };
  switch (p.shape) {
    case "slab": return pr.type === "top" ? [[0, .5, 0, 1, 1, 1, c]] : [[0, 0, 0, 1, .5, 1, c]];
    case "post": return [[.25, 0, .25, .75, 1, .75, c]];
    case "chain": return pr.axis === "z" ? [[.42, .42, 0, .58, .58, 1, c]] : [[0, .42, .42, 1, .58, .58, c]];
    case "trap": return [pr.facing === "south" ? [0, 0, 0, 1, 1, .19, c] : pr.facing === "east" ? [0, 0, 0, .19, 1, 1, c] : pr.facing === "west" ? [.81, 0, 0, 1, 1, 1, c] : [0, 0, .81, 1, 1, 1, c]];
    case "lantern": return pr.hanging === "true" ? [[.34, .3, .34, .66, .8, .66, c], [.46, .8, .46, .54, 1, .54, rgb(0x3b4150)]] : [[.34, 0, .34, .66, .5, .66, c], [.42, .5, .42, .58, .62, .58, rgb(0x3b4150)]];
    case "pot": return [[.31, 0, .31, .69, .38, .69, rgb(0xc9a227)], [.3, .38, .3, .7, .62, .7, rgb(0x3f7a35)], [.22, .62, .22, .78, .95, .78, c]];
    case "fern": return [[.18, 0, .18, .82, .72, .82, c]];
    case "bush": return [[.08, 0, .08, .92, .9, .92, c]];
    case "bushf": return [[.08, 0, .08, .92, .9, .92, c], [.25, .9, .25, .75, 1, .75, rgb(0xd77fb4)]];
    case "pane": {
      var x0 = t("west") ? 0 : .44, x1 = t("east") ? 1 : .56, z0 = t("north") ? 0 : .44, z1 = t("south") ? 1 : .56, out = [];
      if (x1 - x0 > .2 || !(z1 - z0 > .2)) out.push([x0, 0, .44, x1, 1, .56, c]);
      if (z1 - z0 > .2) out.push([.44, 0, z0, .56, 1, z1, c]);
      return out;
    }
    case "bars": {
      var o = [], e = t("east"), w = t("west"), n = t("north"), s = t("south");
      if (e || w) [.17, .5, .83].forEach(function (u) { if ((u < .5 && !w) || (u > .5 && !e)) return; o.push([u - .055, 0, .445, u + .055, 1, .555, c]); });
      if (n || s) [.17, .5, .83].forEach(function (u) { if ((u < .5 && !n) || (u > .5 && !s)) return; o.push([.445, 0, u - .055, .555, 1, u + .055, c]); });
      if (!o.length) o.push([.44, 0, .44, .56, 1, .56, c]);
      return o;
    }
  }
  return null;
}

function mesh(m, figure) {
  var solid = { p: [], c: [], i: [] }, glass = { p: [], c: [], i: [] };
  function quad(g, a, b, c, d, col, sh) {
    var n = g.p.length / 3;
    g.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2]);
    for (var k = 0; k < 4; k++) g.c.push(col[0] * sh, col[1] * sh, col[2] * sh);
    g.i.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  function box(g, x, y, z, q, col, hide, flat) {
    var x0 = x + q[0], y0 = y + q[1], z0 = z + q[2], x1 = x + q[3], y1 = y + q[4], z1 = z + q[5], s = function (k) { return flat ? 1 : SH[k]; };
    if (!hide.px) quad(g, [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], col, s("px"));
    if (!hide.nx) quad(g, [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [x0, y0, z0], col, s("nx"));
    if (!hide.py) quad(g, [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], col, s("py"));
    if (!hide.ny) quad(g, [x0, y0, z1], [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], col, s("ny"));
    if (!hide.pz) quad(g, [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [x0, y0, z1], col, s("pz"));
    if (!hide.nz) quad(g, [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0], col, s("nz"));
  }
  var FULL = [0, 0, 0, 1, 1, 1], NONE = {};
  function opaque(x, y, z) { var b = m.vox.get(x, y, z); return b ? info(b).shape === "cube" : false; }
  m.list.forEach(function (e) {
    var x = e[0], y = e[1], z = e[2], p = info(e[3]);
    if (p.shape === "cube" || p.shape === "glass") {
      var same = function (dx, dy, dz) { var b = m.vox.get(x + dx, y + dy, z + dz); return opaque(x + dx, y + dy, z + dz) || (p.shape === "glass" && b && info(b).name === p.name); };
      var hide = { px: same(1, 0, 0), nx: same(-1, 0, 0), py: same(0, 1, 0), ny: same(0, -1, 0), pz: same(0, 0, 1), nz: same(0, 0, -1) };
      var j = p.info.j || 0, f = 1 + ((K.hash(x, y, z) % 1000) / 1000 - .5) * 2 * j;
      box(p.shape === "glass" ? glass : solid, x, y, z, FULL, [p.rgb[0] * f, p.rgb[1] * f, p.rgb[2] * f], hide, GLOW[p.name]);
    } else (boxesFor(p) || []).forEach(function (q) { box(solid, x, y, z, q, q[6], NONE, GLOW[p.name]); });
  });
  if (figure) {   // you, 1.8 blocks tall, at the paste point
    var o = m.origin, fx = o[0] + .5, fz = o[2] + .5;
    box(solid, fx - .25, o[1], fz - .125, [0, 0, 0, .5, .75, .25], rgb(0x2f3b7a), NONE);
    box(solid, fx - .25, o[1] + .75, fz - .125, [0, 0, 0, .5, .65, .25], rgb(0xe2a900), NONE);
    box(solid, fx - .2, o[1] + 1.4, fz - .2, [0, 0, 0, .4, .4, .4], rgb(0xd9a37c), NONE);
  }
  return { solid: solid, glass: glass };
}
function geom(g) {
  var b = new THREE.BufferGeometry();
  b.setAttribute("position", new THREE.BufferAttribute(new Float32Array(g.p), 3));
  b.setAttribute("color", new THREE.BufferAttribute(new Float32Array(g.c), 3));
  b.setIndex(new THREE.BufferAttribute(new Uint32Array(g.i), 1));
  return b;
}
function lines(pts, color, opacity) {
  var g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pts), 3));
  return new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: new THREE.Color(color), transparent: opacity < 1, opacity: opacity }));
}
function css(name, fallback) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback; }

function create(canvas, hooks) {
  hooks = hooks || {};
  if (!root.THREE) return null;
  var renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, preserveDrawingBuffer: true }); } catch (e) { return null; }
  renderer.setPixelRatio(Math.min(2, root.devicePixelRatio || 1));
  renderer.setClearColor(0x000000, 0);
  var scene = new THREE.Scene(), group = new THREE.Group(), extra = new THREE.Group();
  group.scale.z = -1; extra.scale.z = -1; scene.add(group); scene.add(extra);
  var camera = new THREE.PerspectiveCamera(32, 1, .1, 1000);
  var cam = { th: -0.5, ph: 1.3, dist: 30, t: [0, 0, 0] }, dirty = true, model = null, selBox = null;
  var walk = { on: false, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, keys: {} }, last = 0;

  function clampD(d) { return Math.min(500, Math.max(3, d)); }
  function fit() {
    var mn = model.min, mx = model.max, o = model.origin;
    var z0 = Math.min(mn[2], o[2]), sx = mx[0] - mn[0] + 1, sy = mx[1] - Math.min(mn[1], 0) + 1, sz = mx[2] - z0 + 1;
    cam.t = [(mn[0] + mx[0] + 1) / 2, Math.max(mx[1] + 1, 2) / 2 - .3, (z0 + mx[2] + 1) / 2];
    cam.dist = Math.max(7, Math.max(Math.hypot(sx, sy, sz) * 0.45, sy * 0.64) / Math.sin(camera.fov * Math.PI / 360));
  }
  function setModel(m, opt) {
    opt = opt || {};
    model = m;
    while (group.children.length) { var ch = group.children.pop(); ch.geometry.dispose(); ch.material.dispose(); }
    var g = mesh(m, opt.figure !== false && !walk.on);
    group.add(new THREE.Mesh(geom(g.solid), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
    if (g.glass.i.length) group.add(new THREE.Mesh(geom(g.glass), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: .5, depthWrite: false })));
    var mn = m.min, mx = m.max, pad = 3, x0 = mn[0] - pad, x1 = mx[0] + 1 + pad, z0 = Math.min(mn[2], m.origin[2]) - pad, z1 = mx[2] + 1 + pad, pts = [], x, z;
    for (x = x0; x <= x1; x++) pts.push(x, 0, z0, x, 0, z1);
    for (z = z0; z <= z1; z++) pts.push(x0, 0, z, x1, 0, z);
    group.add(lines(pts, css("--tile", "#56618a"), .28));
    if (m.lot) {   // lot outline and the two axes from its front-left corner
      var W = m.lot[0], D = m.lot[1], y = .03;
      group.add(lines([0, y, 0, W, y, 0, W, y, 0, W, y, D, W, y, D, 0, y, D, 0, y, D, 0, y, 0], css("--ink", "#1a1d29"), .9));
      group.add(lines([0, y, 0, W + 2, y, 0, W + 2, y, 0, W + 1.4, y, .4, W + 2, y, 0, W + 1.4, y, -.4, 0, y, 0, 0, y, D + 2, 0, y, D + 2, .4, y, D + 1.4, 0, y, D + 2, -.4, y, D + 1.4], css("--est", "#9c4a0b"), 1));
    }
    if (opt.refit) fit();
    select(opt.select || null);
    dirty = true;
  }
  function select(box) {
    while (extra.children.length) { var ch = extra.children.pop(); ch.geometry.dispose(); ch.material.dispose(); }
    selBox = box;
    if (box) {
      var a = [box.min[0] - .06, Math.max(0, box.min[1]) + .02, box.min[2] - .06], b = [box.max[0] + 1.06, box.max[1] + 1.06, box.max[2] + 1.06], p = [];
      [[a[1]], [b[1]]].forEach(function (yy) { var y = yy[0]; p.push(a[0], y, a[2], b[0], y, a[2], b[0], y, a[2], b[0], y, b[2], b[0], y, b[2], a[0], y, b[2], a[0], y, b[2], a[0], y, a[2]); });
      [[a[0], a[2]], [b[0], a[2]], [b[0], b[2]], [a[0], b[2]]].forEach(function (q) { p.push(q[0], a[1], q[1], q[0], b[1], q[1]); });
      extra.add(lines(p, css("--lamp", "#e2a900"), 1));
    }
    dirty = true;
  }
  /* where a screen point hits the ground, in kit coordinates */
  function ground(clientX, clientY) {
    var r = canvas.getBoundingClientRect(), v = new THREE.Vector3((clientX - r.left) / r.width * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1, .5).unproject(camera);
    var d = v.sub(camera.position).normalize();
    if (d.y >= -1e-4) return null;
    var t = -camera.position.y / d.y;
    return [camera.position.x + d.x * t, -(camera.position.z + d.z * t)];
  }
  function project(x, y, z) {
    var v = new THREE.Vector3(x, y, -z).project(camera), r = canvas.getBoundingClientRect();
    return v.z > 1 ? null : [(v.x + 1) / 2 * r.width, (1 - v.y) / 2 * r.height];
  }

  /* ---------- walking ---------- */
  function span(x, y, z) {   // vertical range a block fills, or null if you can pass through it
    var b = model.vox.get(Math.floor(x), y, Math.floor(z)); if (!b) return null;
    var p = info(b);
    if (p.shape === "cube" || p.shape === "glass" || p.shape === "bars" || p.shape === "pane" || p.shape === "post" || p.shape === "trap") return [y, y + 1];
    if (p.shape === "slab") return p.props.type === "top" ? [y + .5, y + 1] : [y, y + .5];
    return null;
  }
  function floorAt(x, z, feet) {
    for (var y = Math.floor(feet + 1.05); y >= Math.floor(feet) - 6; y--) { var s = span(x, y, z); if (s && s[1] <= feet + 1.06) return s[1]; }
    return 0;
  }
  function free(x, z, f) {
    for (var dx = -.25; dx <= .25; dx += .5) for (var dz = -.25; dz <= .25; dz += .5)
      for (var y = Math.floor(f); y <= Math.floor(f + 1.79); y++) { var s = span(x + dx, y, z + dz); if (s && s[1] > f + .6 && s[0] < f + 1.79) return false; }
    return true;
  }
  function tryMove(nx, nz) {
    var f = floorAt(nx, nz, walk.y);
    if (f - walk.y > 1.06 || !free(nx, nz, f)) return false;
    walk.x = nx; walk.z = nz; walk.ty = f; return true;
  }
  function stepWalk(dt) {
    var k = walk.keys, f = (k.f ? 1 : 0) - (k.b ? 1 : 0), s = (k.r ? 1 : 0) - (k.l ? 1 : 0), turn = (k.tr ? 1 : 0) - (k.tl ? 1 : 0), moved = false;
    if (turn) { walk.yaw += turn * 1.9 * dt; moved = true; }
    if (f || s) {
      var sp = 4.3 * dt / Math.hypot(f, s), dx = (Math.sin(walk.yaw) * f + Math.cos(walk.yaw) * s) * sp, dz = (Math.cos(walk.yaw) * f - Math.sin(walk.yaw) * s) * sp;
      if (!tryMove(walk.x + dx, walk.z + dz)) { if (!tryMove(walk.x + dx, walk.z)) tryMove(walk.x, walk.z + dz); }
      moved = true;
    }
    if (walk.ty != null && Math.abs(walk.ty - walk.y) > .002) { walk.y += (walk.ty - walk.y) * Math.min(1, dt * 14); moved = true; }
    return moved;
  }
  function setWalk(on) {
    walk.on = on; walk.keys = {};
    if (on) { var o = model.origin; walk.x = o[0] + .5; walk.z = o[2] + .5; walk.y = 0; walk.ty = 0; walk.yaw = 0; walk.pitch = 0; }
    if (model) setModel(model, { select: selBox });
    if (hooks.onWalk) hooks.onWalk(on);
    dirty = true;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    var dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    if (walk.on && stepWalk(dt)) dirty = true;
    if (!dirty || !model) return;
    dirty = false;
    var w = canvas.clientWidth, h = canvas.clientHeight, pr = renderer.getPixelRatio();
    if (canvas.width !== Math.round(w * pr) || canvas.height !== Math.round(h * pr)) renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    if (walk.on) {
      camera.fov = 70; camera.near = .05; camera.far = 600; camera.updateProjectionMatrix();
      var ey = walk.y + 1.62, cp = Math.cos(walk.pitch);
      camera.position.set(walk.x, ey, -walk.z);
      camera.lookAt(walk.x + Math.sin(walk.yaw) * cp, ey + Math.sin(walk.pitch), -walk.z - Math.cos(walk.yaw) * cp);
    } else {
      camera.fov = 32;
      var narrow = camera.aspect < 1 ? 1 / camera.aspect : 1, d = cam.dist * Math.min(1.7, narrow);
      camera.position.set(cam.t[0] + d * Math.sin(cam.ph) * Math.sin(cam.th), cam.t[1] + d * Math.cos(cam.ph), -cam.t[2] + d * Math.sin(cam.ph) * Math.cos(cam.th));
      camera.near = Math.max(.1, d / 200); camera.far = d * 6; camera.updateProjectionMatrix();
      camera.lookAt(cam.t[0], cam.t[1], -cam.t[2]);
    }
    camera.updateMatrixWorld();
    renderer.render(scene, camera);
    if (hooks.onFrame) hooks.onFrame();
  }

  var pts = new Map(), pinch = 0, picking = false;
  canvas.addEventListener("pointerdown", function (e) {
    canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0;
    if (!walk.on && pts.size === 1 && hooks.pickStart) { var g = ground(e.clientX, e.clientY); picking = !!(g && hooks.pickStart(g)); }
  });
  canvas.addEventListener("pointermove", function (e) {
    var p = pts.get(e.pointerId); if (!p) return;
    var dx = e.clientX - p[0], dy = e.clientY - p[1];
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (picking) { var g = ground(e.clientX, e.clientY); if (g && hooks.pickMove) hooks.pickMove(g); return; }
    if (pts.size === 1) {
      if (walk.on) { walk.yaw -= dx * .006; walk.pitch = Math.min(1.4, Math.max(-1.4, walk.pitch + dy * .006)); }   // the scene follows your finger
      else { cam.th -= dx * .008; cam.ph = Math.min(1.52, Math.max(.06, cam.ph - dy * .008)); }
    } else if (pts.size === 2 && !walk.on) { var a = Array.from(pts.values()), d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); if (pinch) cam.dist = clampD(cam.dist * pinch / d); pinch = d; }
    dirty = true;
  });
  ["pointerup", "pointercancel"].forEach(function (n) { canvas.addEventListener(n, function (e) { pts.delete(e.pointerId); pinch = 0; if (picking) { picking = false; if (hooks.pickEnd) hooks.pickEnd(); } }); });
  canvas.addEventListener("wheel", function (e) { if (walk.on) return; e.preventDefault(); cam.dist = clampD(cam.dist * Math.exp(e.deltaY * .0012)); dirty = true; }, { passive: false });
  var KEYS = { w: "f", arrowup: "f", s: "b", arrowdown: "b", a: "l", d: "r", arrowleft: "tl", arrowright: "tr" };
  canvas.addEventListener("keydown", function (e) {
    var k = e.key.toLowerCase();
    if (walk.on) { if (KEYS[k]) { walk.keys[KEYS[k]] = true; e.preventDefault(); } else if (k === "escape") setWalk(false); return; }
    if (k === "arrowleft") cam.th += .12; else if (k === "arrowright") cam.th -= .12;
    else if (k === "arrowup") cam.ph = Math.max(.06, cam.ph - .1); else if (k === "arrowdown") cam.ph = Math.min(1.52, cam.ph + .1);
    else if (k === "+" || k === "=") cam.dist = clampD(cam.dist * .9); else if (k === "-") cam.dist = clampD(cam.dist * 1.1); else return;
    e.preventDefault(); dirty = true;
  });
  canvas.addEventListener("keyup", function (e) { var k = KEYS[e.key.toLowerCase()]; if (k) walk.keys[k] = false; });
  canvas.addEventListener("blur", function () { walk.keys = {}; });
  new ResizeObserver(function () { dirty = true; }).observe(canvas);
  var again = function () { if (model) setModel(model, { select: selBox }); };
  root.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", again);
  new MutationObserver(again).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  requestAnimationFrame(frame);

  return {
    cam: cam, walk: walk, setModel: setModel, select: select, setWalk: setWalk, project: project, fit: function () { fit(); dirty = true; },
    view: function (th, ph) { cam.th = th; cam.ph = ph; dirty = true; },
    key: function (k, down) { walk.keys[k] = down; },
    redraw: function () { dirty = true; },
    picture: function (cb) { dirty = true; requestAnimationFrame(function () { requestAnimationFrame(function () { canvas.toBlob(cb, "image/png"); }); }); }
  };
}
root.HomeKitView = { create: create };
})(typeof globalThis !== "undefined" ? globalThis : this);
