/* The page: three stages of one lesson (missions, measuring duel, site plan) around one 3D drawing. */
(function () {
"use strict";
var K = window.HomeKit, X = window.HomeKitExport, M = window.HomeKitMissions, $ = function (id) { return document.getElementById(id); };
var KEY = "homekit.v2", TABS = ["missions", "measure", "site"];
var state = { tab: "missions", part: "porch", scale: 3, measured: {}, guess: {}, done: {}, mi: 0, best: 0, site: aiSite() };
var model = null, view = null, downloads = null, sel = null, lastMove = null, drag = null;
var run = { cut: false, ctl: {}, fb: null, sab: null, sabShow: "changed", sabPick: null, streak: 0 };

function aiSite() {
  return { s: 1, W: 24, D: 32, pave: true, next: 9, items: [
    { id: 1, part: "porch", x: 12, z: 0, rot: 0, flip: false },
    { id: 2, part: "planter", x: 7, z: 19, rot: 0, flip: false },
    { id: 3, part: "planter", x: 17, z: 19, rot: 0, flip: false },
    { id: 4, part: "lamp", x: 12, z: 21, rot: 0, flip: false },
    { id: 5, part: "bench", x: 12, z: 26, rot: 0, flip: false },
    { id: 6, part: "lamp", x: 3, z: 28, rot: 0, flip: false },
    { id: 7, part: "lamp", x: 21, z: 28, rot: 0, flip: false },
    { id: 8, part: "gate", x: 12, z: 31, rot: 0, flip: false }] };
}
function num(v, lo, hi, d) { v = +v; return isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; }
function merge(s) {
  if (!s || typeof s !== "object") return;
  if (TABS.indexOf(s.tab) >= 0) state.tab = s.tab;
  if (K.partOf(s.part)) state.part = s.part;
  state.scale = Math.round(num(s.scale, 1, 4, state.scale));
  ["measured", "guess", "done"].forEach(function (k) { if (s[k] && typeof s[k] === "object") state[k] = s[k]; });
  state.mi = Math.round(num(s.mi, 0, M.list.length, 0)); state.best = Math.round(num(s.best, 0, 999, 0));
  var t = s.site;
  if (t && Array.isArray(t.items)) {
    var items = t.items.filter(function (it) { return it && K.partOf(it.part) && it.part !== "paving"; }).slice(0, 60).map(function (it, i) {
      return { id: i + 1, part: it.part, x: Math.round(num(it.x, -10, 70, 0)), z: Math.round(num(it.z, -10, 70, 0)), rot: Math.round(num(it.rot, 0, 3, 0)), flip: !!it.flip };
    });
    state.site = { s: Math.round(num(t.s, 1, 2, 1)), W: Math.round(num(t.W, 8, 60, 24)), D: Math.round(num(t.D, 8, 60, 32)), pave: t.pave !== false, next: items.length + 1, items: items };
  }
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} if (API.onChange) API.onChange(); }
var API = window.HomeKitApp = { state: state };
function hideAI() { return window.HomeKitRole === "student"; }

function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function btn(cls, text, fn) { var b = el("button", cls, text); b.type = "button"; if (fn) b.addEventListener("click", fn); return b; }
function fmt(v) { return (+(+v).toFixed(2)).toString(); }
function paramOf(part, k) { return part.params.filter(function (q) { return q.k === k; })[0]; }

/* ---------- what the drawing shows ---------- */
function currentModel() {
  if (state.tab === "site") return K.compose(state.site, state.measured);
  if (state.tab === "measure") return K.build(state.part, state.measured[state.part], state.scale);
  if (state.mi >= M.list.length) {
    var sb = run.sab;
    return K.build(sb.part, run.sabShow === "changed" ? sb.over : null, sb.s);
  }
  var ms = M.list[state.mi], over = Object.assign({}, ms.over || {}, run.ctl);
  return K.build(ms.part, over, state.done[ms.id] && ms.after ? ms.after.s : ms.s);
}
function selBox() {
  if (state.tab !== "site" || sel == null || !model.boxes) return null;
  return model.boxes.filter(function (b) { return b.id === sel; })[0] || null;
}
function show(refit) {
  model = currentModel();
  var site = state.tab === "site";
  $("vCut").hidden = site; $("vCut").setAttribute("aria-pressed", String(run.cut));
  if (view) view.setModel(run.cut && !site ? K.section(model) : model, { refit: !!refit, select: selBox() });
  drawTitle(); drawExport(); save();
}
function drawTitle() {
  var m = model, site = state.tab === "site";
  $("tbName").textContent = site ? "Site plan 平面圖" : m.part.en + " " + m.part.zh;
  $("scaleOut").textContent = m.s === 1 ? "1 block = 1 m" : m.s + " blocks = 1 m";
  var free = state.tab !== "missions", hi = site ? 2 : 4;
  $("scaleDown").disabled = !free || m.s <= 1; $("scaleUp").disabled = !free || m.s >= hi;
  $("tbSize").textContent = m.size[0] + " · " + m.size[1] + " · " + m.size[2];
  $("tbCount").textContent = m.list.length.toLocaleString("en");
  $("tbSrc").textContent = site ? "your layout" : m.part.src === "photo" ? "4 photos" : "shaky video";
}
function exportName() { return state.tab === "site" ? "site_" + model.s + "x" : model.part.id + "_" + model.s + "x"; }
function drawExport() {
  $("take").hidden = state.tab === "missions";
  if (state.tab === "missions") return;
  var cmds = X.toCommands(model);
  $("loadCmd").textContent = "//schem load " + exportName();
  $("cmdCount").textContent = cmds.length; $("cmds").value = cmds.join("\n");
  $("cp").textContent = "Copy " + cmds.length + " commands";
}
function setHint() {
  var t = view && view.walk.on ? "W A S D or the arrow keys to walk. Drag to look around. Esc to leave."
    : state.tab === "site" ? "Drag a part to move it. Drag the ground to turn the view. Each square is 1 m."
    : "Drag to turn. Scroll or pinch to zoom. The small figure is you, 1.8 blocks tall.";
  $("hint").textContent = t;
}

/* ---------- tabs ---------- */
function setTab(t, first) {
  state.tab = t;
  TABS.forEach(function (k) { $("t-" + k).setAttribute("aria-selected", String(k === t)); $("p-" + k).hidden = k !== t; });
  if (view && view.walk.on) view.setWalk(false);
  if (view) { if (t === "site") view.view(-0.3, 0.8); else if (!first) view.view(-0.5, 1.3); }
  if (t !== "missions") run.cut = false;
  if (t === "missions") drawMission(true); else if (t === "measure") { drawParts(); drawRows(); drawMeasure(); show(true); } else { drawSite(); show(true); }
  setHint();
}
TABS.forEach(function (k) { $("t-" + k).addEventListener("click", function () { setTab(k); }); });

/* ---------- 1. missions ---------- */
var VIEWS = { front: [0, 1.47], side: [-Math.PI / 2, 1.47], plan: [0, 0.06], corner: [-0.5, 1.3] };
function drawDots() {
  var box = $("dots"); box.textContent = "";
  M.list.forEach(function (ms, i) {
    var b = btn(state.done[ms.id] ? "done" : "", String(i + 1), function () { state.mi = i; drawMission(true); });
    b.setAttribute("aria-label", "Mission " + (i + 1) + ": " + ms.en + (state.done[ms.id] ? ", solved" : ""));
    if (i === state.mi) b.setAttribute("aria-current", "true");
    box.appendChild(b);
  });
  var s = btn("star", "Find the change", function () { state.mi = M.list.length; drawMission(true); });
  if (state.mi === M.list.length) s.setAttribute("aria-current", "true");
  box.appendChild(s);
  var n = M.list.filter(function (ms) { return state.done[ms.id]; }).length;
  $("mScore").textContent = n + " / " + M.list.length + " solved";
}
function feedback(box, ok, text) { box.className = "fb " + (ok ? "ok" : "no"); box.textContent = text; }
function drawMission(fresh) {
  if (fresh) { run.ctl = {}; run.fb = null; run.cut = state.mi < M.list.length && !!M.list[state.mi].cut; if (state.mi >= M.list.length && !run.sab) newSab(); }
  drawDots();
  var box = $("mission"); box.textContent = "";
  if (state.mi >= M.list.length) { drawSab(box, fresh); return; }
  var ms = M.list[state.mi], solved = !!state.done[ms.id];
  var h = el("h3", "mhead", ms.en); h.appendChild(el("span", "zh", ms.zh)); box.appendChild(h);
  box.appendChild(el("p", "mq", ms.q));
  var fb = el("p", "fb"); fb.setAttribute("role", "status");
  function win() { state.done[ms.id] = true; drawMission(false); show(!!ms.after); }
  if (ms.kind === "num") {
    var row = el("div", "answer"), inp = el("input"); inp.type = "number"; inp.id = "ans-" + ms.id; inp.step = "any"; inp.inputMode = "decimal"; inp.setAttribute("aria-label", "Your answer");
    var go = function () {
      if (inp.value === "") return;
      var a = ms.ans(K.build(ms.part, ms.over || null, ms.s)), v = +inp.value;
      if (Math.abs(v - a) <= ms.tol + 1e-9) win(); else { run.fb = v < a ? "Too small. Try again." : "Too big. Try again."; feedback(fb, false, run.fb); }
    };
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") go(); });
    row.appendChild(inp); if (ms.unit) row.appendChild(el("em", null, ms.unit)); row.appendChild(btn("btn main", "Check", go));
    if (solved) inp.value = fmt(ms.ans(K.build(ms.part, ms.over || null, ms.s)));
    box.appendChild(row);
  } else if (ms.kind === "choice") {
    var opts = el("div", "opts");
    ms.opts.forEach(function (o, i) {
      var b = btn(solved && i === ms.right ? "right" : "", o, function () {
        if (i === ms.right) win(); else { b.className = "wrong"; run.fb = "Not that one. Look again."; feedback(fb, false, run.fb); }
      });
      opts.appendChild(b);
    });
    box.appendChild(opts);
  } else if (ms.kind === "goal") {
    var part = K.partOf(ms.part), read = el("div", "read");
    var refresh = function () { var m = K.build(ms.part, Object.assign({}, ms.over || {}, run.ctl), ms.s); read.textContent = ms.read(m.p, m); return m; };
    ms.ctl.forEach(function (c) {
      var q = paramOf(part, c.k), wrap = el("div", "ctl"), lab = el("label", null, q.en), r = el("input"), out = el("output");
      lab.appendChild(el("span", "zh", q.zh)); lab.htmlFor = "c-" + ms.id + "-" + c.k;
      r.type = "range"; r.id = lab.htmlFor; r.min = c.min; r.max = c.max; r.step = c.step; r.value = run.ctl[c.k] != null ? run.ctl[c.k] : q.v;
      out.textContent = fmt(r.value) + " " + q.u;
      r.addEventListener("input", function () { run.ctl[c.k] = +r.value; out.textContent = fmt(r.value) + " " + q.u; refresh(); show(false); });
      wrap.appendChild(lab); wrap.appendChild(r); wrap.appendChild(out); box.appendChild(wrap);
    });
    refresh(); box.appendChild(read);
    box.appendChild(btn("btn main", "Check", function () {
      var m = refresh();
      if (ms.goal(m.p, m)) win(); else { run.fb = "Not yet. Watch the numbers in the yellow box."; feedback(fb, false, run.fb); }
    }));
  }
  if (solved) feedback(fb, true, "Solved."); else if (run.fb) feedback(fb, false, run.fb);
  box.appendChild(fb);
  if (solved) {
    box.appendChild(el("p", "why", ms.why));
    var nx = el("p", "row2"); nx.style.marginTop = "12px";
    nx.appendChild(btn("btn", state.mi + 1 < M.list.length ? "Next mission" : "Find the change", function () { state.mi++; drawMission(true); }));
    box.appendChild(nx);
  }
  if (fresh) { var vw = VIEWS[ms.view] || VIEWS.corner; if (view) view.view(vw[0], vw[1]); show(true); }
}
function newSab() { run.sab = M.sabotage(); run.sabShow = "changed"; run.sabPick = null; }
function drawSab(box, fresh) {
  var sb = run.sab, part = K.partOf(sb.part);
  var h = el("h3", "mhead", "Find the change"); h.appendChild(el("span", "zh", "AI 偷改了哪個數字")); box.appendChild(h);
  box.appendChild(el("p", "mq", "The AI changed one number of this " + part.en.toLowerCase() + ". Flip between the two drawings and work out which one."));
  var seg = el("div", "seg");
  [["original", "Original"], ["changed", "Changed"]].forEach(function (o) {
    var b = btn("", o[1], function () { run.sabShow = o[0]; drawMission(false); show(false); });
    b.setAttribute("aria-pressed", String(run.sabShow === o[0])); seg.appendChild(b);
  });
  box.appendChild(seg);
  var opts = el("div", "opts"), fb = el("p", "fb"); fb.setAttribute("role", "status");
  sb.opts.forEach(function (k) {
    var q = paramOf(part, k), b = btn("", null, function () {
      if (run.sabPick) return;
      run.sabPick = k;
      if (k === sb.k) { run.streak++; if (run.streak > state.best) state.best = run.streak; } else run.streak = 0;
      drawMission(false); save();
    });
    b.appendChild(el("b", null, q.zh)); b.appendChild(el("span", null, q.en));
    if (run.sabPick) { if (k === sb.k) b.className = "right"; else if (k === run.sabPick) b.className = "wrong"; b.disabled = true; }
    opts.appendChild(b);
  });
  box.appendChild(opts);
  if (run.sabPick) {
    var q = paramOf(part, sb.k);
    feedback(fb, run.sabPick === sb.k, (run.sabPick === sb.k ? "Yes. " : "No. ") + q.en + ": " + fmt(sb.from) + " → " + fmt(sb.to) + " " + sb.unit + ".");
  }
  box.appendChild(fb);
  var foot = el("p", "row2"); foot.style.marginTop = "12px";
  foot.appendChild(btn("btn", "New one", function () { newSab(); drawMission(false); show(true); }));
  foot.appendChild(el("span", "score", "streak " + run.streak + " · best " + state.best));
  box.appendChild(foot);
  if (fresh) { if (view) view.view(-0.5, 1.3); show(true); }
}

/* ---------- 2. parts, rules and the measuring duel ---------- */
function drawParts() {
  var box = $("parts"); box.textContent = "";
  K.PARTS.forEach(function (p) {
    var b = btn("", null, function () { state.part = p.id; if (view) view.view(-0.5, p.id === "paving" ? 0.7 : 1.3); drawParts(); drawRows(); drawMeasure(); show(true); });
    b.setAttribute("aria-pressed", String(p.id === state.part));
    b.appendChild(el("b", null, p.zh)); b.appendChild(el("i", null, p.src)); b.appendChild(el("span", null, p.en));
    box.appendChild(b);
  });
}
function verdict(q, g, m) {   // who was closer to the tape measure
  if (typeof m !== "number") return { cls: "", text: "to measure" };
  var ea = Math.abs(q.v - m);
  if (typeof g !== "number") return { cls: "measured", text: "AI off " + Math.round(ea / Math.max(Math.abs(m), 1e-9) * 100) + "%" };
  var ey = Math.abs(g - m);
  return Math.abs(ey - ea) < 1e-9 ? { cls: "measured", text: "tie" } : ey < ea ? { cls: "measured you", text: "you closer" } : { cls: "measured ai-won", text: "AI closer" };
}
function drawRows() {
  var part = K.partOf(state.part), body = $("rows"); body.textContent = "";
  part.params.forEach(function (q) {
    var row = el("div", "mrow"), what = el("div", "what"), nums = el("div", "nums");
    what.appendChild(el("b", null, q.zh)); what.appendChild(el("span", null, q.en));
    var ai = el("span", "ai"); nums.appendChild(ai);
    var chip = el("span", "chip");
    function field(kind, cls, label) {
      var lab = el("label", null, label), inp = el("input", cls), store = state[kind];
      inp.type = "number"; inp.id = (kind === "guess" ? "g-" : "m-") + part.id + "-" + q.k; inp.step = q.step; inp.inputMode = "decimal";
      if (kind === "measured") { inp.min = q.min; inp.max = q.max; }
      var cur = (store[part.id] || {})[q.k]; if (typeof cur === "number") inp.value = cur;
      inp.addEventListener("input", function () {
        var o = store[part.id] || (store[part.id] = {});
        if (inp.value === "" || !isFinite(+inp.value)) delete o[q.k]; else o[q.k] = +inp.value;
        mark(); drawMeasure();
        if (kind === "measured") { show(false); if (API.onUserMeasure) API.onUserMeasure(); } else save();
      });
      lab.appendChild(inp); nums.appendChild(lab);
    }
    function mark() {
      var g = (state.guess[part.id] || {})[q.k], m = (state.measured[part.id] || {})[q.k], v = verdict(q, g, m);
      row.className = "mrow " + v.cls; chip.textContent = v.text;
      // on the student's page the AI's number stays hidden until they have committed to a guess of their own
      ai.textContent = hideAI() && typeof g !== "number" && typeof m !== "number" ? "AI ?" : "AI " + fmt(q.v) + " " + q.u;
    }
    field("guess", "g", "Your guess"); field("measured", "m", "Measured");
    nums.appendChild(chip); mark();
    row.appendChild(what); row.appendChild(nums); body.appendChild(row);
  });
}
function drawMeasure() {
  var part = K.partOf(state.part), you = 0, ai = 0, n = 0, err = 0, worst = null;
  K.PARTS.forEach(function (p) {
    p.params.forEach(function (q) {
      var m = (state.measured[p.id] || {})[q.k], g = (state.guess[p.id] || {})[q.k];
      if (typeof m !== "number") return;
      var e = Math.abs(q.v - m) / Math.max(Math.abs(m), 1e-9); n++; err += e;
      if (!worst || e > worst.e) worst = { e: e, name: q.en };
      if (typeof g === "number") { var d = Math.abs(g - m) - Math.abs(q.v - m); if (d < -1e-9) you++; else if (d > 1e-9) ai++; }
    });
  });
  $("dYou").textContent = you; $("dAI").textContent = ai;
  $("dNote").textContent = n ? n + " measured so far. The AI is off by " + Math.round(err / n * 100) + "% on average. Its worst guess: " + worst.name.toLowerCase() + " (" + Math.round(worst.e * 100) + "% off)."
    : "Nothing measured yet. Every length in the drawing is still the AI's guess.";
  $("partNote").textContent = part.note + (part.src === "video" ? " Where it goes in the courtyard is stage 3." : "");
  var m = K.build(state.part, state.measured[state.part], state.scale), box = $("rules"); box.textContent = "";
  m.rules.forEach(function (r) {
    var d = el("div", "rule"), h = el("h3", null, r.h); h.appendChild(el("span", "zh", r.zh));
    var f = el("div", "f"); f.innerHTML = r.f;       // built by this page from numbers only
    var p = el("p"); p.innerHTML = r.n;
    d.appendChild(h); d.appendChild(f); d.appendChild(p); box.appendChild(d);
  });
}
$("clear").addEventListener("click", function () { delete state.measured[state.part]; delete state.guess[state.part]; drawRows(); drawMeasure(); show(false); });
$("scaleDown").addEventListener("click", function () { stepScale(-1); });
$("scaleUp").addEventListener("click", function () { stepScale(1); });
function stepScale(d) {
  if (state.tab === "site") state.site.s = Math.min(2, Math.max(1, state.site.s + d));
  else if (state.tab === "measure") { state.scale = Math.min(4, Math.max(1, state.scale + d)); drawMeasure(); }
  else return;
  show(true);
}

/* ---------- 3. site plan ---------- */
function item(id) { return state.site.items.filter(function (it) { return it.id === id; })[0]; }
function drawSite() {
  var adds = $("adds"); adds.textContent = "";
  K.PARTS.forEach(function (p) {
    if (p.id === "paving") return;
    adds.appendChild(btn("", "+ " + p.zh, function () {
      var t = state.site, it = { id: t.next++, part: p.id, x: Math.round(t.W / 2), z: Math.round(t.D / 2), rot: 0, flip: false };
      t.items.push(it); sel = it.id; lastMove = { kind: "add", it: it }; drawSel(); show(false);
    }));
  });
  $("lotW").value = state.site.W; $("lotD").value = state.site.D; $("lotPave").checked = state.site.pave;
  drawSel();
}
function drawSel() {
  var it = sel != null ? item(sel) : null, list = $("items"); list.textContent = "";
  state.site.items.forEach(function (q) {
    var b = btn("", K.partOf(q.part).en.toLowerCase() + " (" + q.x + ", " + q.z + ")", function () { sel = q.id; drawSel(); if (view) view.select(selBox()); });
    b.setAttribute("aria-pressed", String(q.id === sel)); list.appendChild(b);
  });
  $("sel").hidden = !it;
  if (it) {
    var p = K.partOf(it.part), h = $("selName"); h.textContent = p.en; h.appendChild(el("span", "zh", p.zh));
    $("selX").value = it.x; $("selZ").value = it.z;
  }
  drawMove();
}
function drawMove() {
  var box = $("move"), m = lastMove; box.textContent = "";
  function rule(h, zh, f, n) {
    var d = el("div", "rule"), hh = el("h3", null, h); hh.appendChild(el("span", "zh", zh));
    d.appendChild(hh); d.appendChild(el("div", "f", f)); d.appendChild(el("p", null, n)); box.appendChild(d);
  }
  if (!m) { box.appendChild(el("p", "note", "Move, turn or mirror a part. The rule for what you just did shows up here.")).style.marginTop = "0"; return; }
  var sg = function (v) { return v < 0 ? "− " + (-v) : "+ " + v; };
  if (m.kind === "move") rule("Translation", "平移", "(x, z) → (x " + sg(m.dx) + ", z " + sg(m.dz) + ")", "Every block of the part moves by the same amount. From (" + m.x0 + ", " + m.z0 + ") to (" + m.it.x + ", " + m.it.z + ").");
  else if (m.kind === "turn") rule("Quarter turn", "旋轉 90°", "(x, z) → (−z, x)", "Anticlockwise about the part's own corner point (" + m.it.x + ", " + m.it.z + "). Do it four times and you are back where you started.");
  else if (m.kind === "flip") rule("Mirror", "鏡射", "(x, z) → (−x, z)", "Left and right swap across the line x = " + m.it.x + ". A mirrored part cannot be turned back by rotating.");
  else rule("New part", "新零件", "(x, z) = (" + m.it.x + ", " + m.it.z + ")", "It starts in the middle of the lot. Its coordinates are the part's front-centre point.");
}
function moveTo(it, x, z, x0, z0) {
  var t = state.site; x = Math.min(t.W + 4, Math.max(-4, Math.round(x))); z = Math.min(t.D + 4, Math.max(-4, Math.round(z)));
  if (x === it.x && z === it.z) return false;
  if (x0 == null) { x0 = it.x; z0 = it.z; }
  it.x = x; it.z = z; lastMove = { kind: "move", it: it, dx: x - x0, dz: z - z0, x0: x0, z0: z0 };
  drawSel(); show(false); return true;
}
["selX", "selZ"].forEach(function (id) { $(id).addEventListener("change", function () { var it = item(sel); if (it) moveTo(it, +$("selX").value, +$("selZ").value); }); });
Array.prototype.forEach.call(document.querySelectorAll(".nudge button"), function (b) {
  b.addEventListener("click", function () { var it = item(sel), d = b.dataset.d.split(","); if (it) moveTo(it, it.x + +d[0], it.z + +d[1]); });
});
$("aTurn").addEventListener("click", function () { var it = item(sel); if (!it) return; it.rot = (it.rot + 1) & 3; lastMove = { kind: "turn", it: it }; drawSel(); show(false); });
$("aFlip").addEventListener("click", function () { var it = item(sel); if (!it) return; it.flip = !it.flip; lastMove = { kind: "flip", it: it }; drawSel(); show(false); });
$("aCopy").addEventListener("click", function () {
  var it = item(sel); if (!it) return;
  var c = { id: state.site.next++, part: it.part, x: it.x + 2, z: it.z, rot: it.rot, flip: it.flip };
  state.site.items.push(c); sel = c.id; lastMove = { kind: "move", it: c, dx: 2, dz: 0, x0: it.x, z0: it.z }; drawSel(); show(false);
});
$("aDel").addEventListener("click", function () { state.site.items = state.site.items.filter(function (q) { return q.id !== sel; }); sel = null; lastMove = null; drawSel(); show(false); });
$("lotW").addEventListener("change", function () { state.site.W = Math.round(num($("lotW").value, 8, 60, 24)); $("lotW").value = state.site.W; show(true); });
$("lotD").addEventListener("change", function () { state.site.D = Math.round(num($("lotD").value, 8, 60, 32)); $("lotD").value = state.site.D; show(true); });
$("lotPave").addEventListener("change", function () { state.site.pave = $("lotPave").checked; show(false); });
$("siteReset").addEventListener("click", function () { state.site = aiSite(); sel = null; lastMove = null; drawSite(); show(true); });

var hooks = {
  pickStart: function (g) {
    if (state.tab !== "site" || !model.boxes) return false;
    var x = Math.floor(g[0]), z = Math.floor(g[1]), hit = null;
    model.boxes.forEach(function (b) { if (x >= b.min[0] && x <= b.max[0] && z >= b.min[2] && z <= b.max[2]) hit = b; });
    if (!hit) return false;
    var it = item(hit.id), s = state.site.s;
    sel = it.id; drag = { it: it, ox: g[0] / s - it.x, oz: g[1] / s - it.z, x0: it.x, z0: it.z };
    drawSel(); view.select(selBox());
    return true;
  },
  pickMove: function (g) { if (drag) moveTo(drag.it, g[0] / state.site.s - drag.ox, g[1] / state.site.s - drag.oz, drag.x0, drag.z0); },
  pickEnd: function () { drag = null; },
  onFrame: function () {
    var tag = $("tag"), b = selBox();
    if (!b || view.walk.on) { tag.hidden = true; return; }
    var p = view.project((b.min[0] + b.max[0] + 1) / 2, b.max[1] + 1, (b.min[2] + b.max[2] + 1) / 2), it = item(sel);
    if (!p || !it) { tag.hidden = true; return; }
    tag.hidden = false; tag.style.left = p[0] + "px"; tag.style.top = p[1] + "px"; tag.textContent = "(" + it.x + ", " + it.z + ")";
  },
  onWalk: function (on) { $("vWalk").setAttribute("aria-pressed", String(on)); $("vWalk").textContent = on ? "Stop walking" : "Walk in"; $("pad").hidden = !on; $("view").parentNode.classList.toggle("walking", on); setHint(); if (on) $("view").focus(); }
};

/* ---------- drawing tools, export ---------- */
function say(t) { $("status").textContent = t; }
$("cp").addEventListener("click", function () {
  var text = $("cmds").value;
  (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { say("Copied. Paste them into a function file or run them one at a time."); })
    .catch(function () { $("cmds").closest("details").open = true; $("cmds").focus(); $("cmds").select(); say("Copying is blocked here. The commands are selected below: press Ctrl+C or Cmd+C."); });
});
function saveErr(e) { return e && e.code === "declined" ? "Download cancelled." : e && e.code === "rate_limited" ? "A save prompt is already open. Answer it, then try again." : "This view cannot save files."; }
function browserSave(name, data, type) {   // outside Claude a normal download works
  var a = document.createElement("a"), url = URL.createObjectURL(new Blob([data], { type: type }));
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
}
$("dl").addEventListener("click", function () {
  if (!downloads) { var nm = exportName() + ".schem"; browserSave(nm, X.toSchem(model), "application/octet-stream"); say("Saved " + nm + ". Put it in the WorldEdit schematics folder."); return; }
  var name = exportName(), what = state.tab === "site" ? "Site plan" : model.part.en;
  var readme = "Home build kit: " + what + ", " + (model.s === 1 ? "1 block = 1 m" : model.s + " blocks = 1 m") + "\n" +
    "Size " + model.size.join(" x ") + ", " + model.list.length + " blocks.\n\n" +
    "1. Put " + name + ".schem in plugins/WorldEdit/schematics (Fabric/Forge: config/worldedit/schematics).\n" +
    "2. Stand where the front middle should be, facing north. x runs to your right.\n3. //schem load " + name + "\n4. //paste -a   (//rotate 90 first to turn it, //undo to take it back)\n\n" +
    "Lengths that were not measured are guesses read off photos.\n";
  var data = X.zip([{ name: name + ".schem", data: X.toSchem(model) }, { name: name + "_commands.txt", data: X.toCommands(model).join("\n") + "\n" }, { name: "README.txt", data: readme }]);
  downloads.save({ filename: "home-kit-" + name + ".zip", data: data }).then(function () { say("Saved home-kit-" + name + ".zip."); }).catch(function (e) { say(saveErr(e) + " Use Copy commands instead."); });
});
$("vPic").addEventListener("click", function () {
  if (!view) return;
  var pic = "home-kit-" + (state.tab === "site" ? "site-plan" : model.part.id) + ".png";
  if (!downloads) { view.picture(function (blob) { if (blob) browserSave(pic, blob, "image/png"); }); return; }
  view.picture(function (blob) { if (blob) downloads.save({ filename: pic, data: blob }).catch(function () {}); });
});
if (window.claude && window.claude.use) window.claude.use("downloads").then(function (d) { downloads = d; if (d) { $("dl").hidden = false; $("vPic").hidden = !view; } }).catch(function () {});
else { $("dl").hidden = false; $("vPic").hidden = false; }

function start(saved) {
  try { merge(JSON.parse(localStorage.getItem(KEY) || "null")); } catch (e) {}
  if (saved && saved.tab) merge(saved);
  view = window.HomeKitView.create($("view"), hooks);
  if (!view) $("view").parentNode.appendChild(el("div", "nogl", "The 3D drawing could not start in this browser. The missions, the measuring duel and the downloads still work."));
  else {
    $("vCorner").addEventListener("click", function () { view.view(-0.5, state.tab === "site" ? 0.8 : 1.3); });
    $("vFront").addEventListener("click", function () { view.view(0, 1.47); });
    $("vSide").addEventListener("click", function () { view.view(-Math.PI / 2, 1.47); });
    $("vTop").addEventListener("click", function () { view.view(0, 0.06); });
    $("vWalk").addEventListener("click", function () { view.setWalk(!view.walk.on); });
    $("vCut").addEventListener("click", function () { run.cut = !run.cut; show(false); });
    Array.prototype.forEach.call(document.querySelectorAll("#pad button"), function (b) {
      var k = b.dataset.k;
      b.addEventListener("pointerdown", function (e) { e.preventDefault(); b.setPointerCapture(e.pointerId); view.key(k, true); });
      ["pointerup", "pointercancel"].forEach(function (n) { b.addEventListener(n, function () { view.key(k, false); }); });
    });
  }
  setTab(state.tab, true);
  window.__homekit = { view: view, state: state, model: function () { return model; } };
  API.redraw = function () { setTab(state.tab, true); };
  API.apply = function (s) { merge(s); setTab(state.tab, true); };
  API.setMeasured = function (m) { state.measured = m && typeof m === "object" ? m : {}; if (state.tab === "measure") { drawRows(); drawMeasure(); } if (state.tab !== "missions") show(false); else save(); };
  API.go = function (tab, mi) { if (TABS.indexOf(tab) < 0) return; state.mi = Math.round(num(mi, 0, M.list.length, state.mi)); setTab(tab); };
  API.where = function () { return { tab: state.tab, mi: state.mi, id: state.mi < M.list.length ? M.list[state.mi].id : "sab" }; };
  if (API.onReady) API.onReady();
}
var hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(function () { return state; });
if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
})();
