/* Who is looking: the student's page by default, the teacher's page after the teacher password opens the encrypted notes.
   A class session links the two pages through the relay (sync.js). The student's page is the source of truth for progress;
   the teacher's page follows it, can fill in measured numbers, and can bring the student to a stage. */
(function () {
"use strict";
var App = window.HomeKitApp, S = window.HomeKitSync, $ = function (id) { return document.getElementById(id); };
var RK = "homekit.role", CK = "homekit.class";
var pack = null, link = null, sess = null, peers = [], lastSent = "", lastGot = "", sendTimer = 0, student = null;
function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function get(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }
function put(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
function teacher() { return window.HomeKitRole === "teacher"; }

/* ---------- teacher password ---------- */
function unlock(pass) {
  var p = window.HomeKitTeacherPack, dec = new TextDecoder();
  function un(s) { var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  return crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveKey"]).then(function (k) {
    return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: un(p.salt), iterations: p.rounds }, k, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
  }).then(function (key) { return crypto.subtle.decrypt({ name: "AES-GCM", iv: un(p.iv) }, key, un(p.data)); })
    .then(function (pt) { pack = JSON.parse(dec.decode(pt)); window.HomeKitRole = "teacher"; put(RK, { pass: pass }); });
}
$("tForm").addEventListener("submit", function (e) {
  e.preventDefault();
  var pass = $("tPass").value.trim(); if (!pass) return;
  $("tMsg").textContent = "Checking…";
  unlock(pass).then(function () { $("tPass").value = ""; $("tMsg").textContent = ""; $("tBox").open = false; App.redraw(); if (!sess) startClass(); else draw(); })
    .catch(function () { $("tMsg").textContent = "That password does not open the teacher notes."; });
});
$("tOut").addEventListener("click", function () { put(RK, null); pack = null; window.HomeKitRole = "student"; leave(); draw(); App.redraw(); });

/* ---------- class session ---------- */
function snapshot() { var s = App.state; return { tab: s.tab, part: s.part, scale: s.scale, measured: s.measured, guess: s.guess, done: s.done, mi: s.mi, best: s.best, site: s.site }; }
function sendState(force) {
  if (!link || teacher()) return;
  var body = JSON.stringify(snapshot());
  if (!force && body === lastSent) return;
  lastSent = body; link.send({ t: "state", s: JSON.parse(body) });
}
function join(room, pin, role) {
  leave();
  sess = { room: room, pin: pin, role: role }; put(CK, sess); peers = []; student = null; lastSent = lastGot = "";
  link = S.connect({ room: room, pin: pin, role: role,
    onStatus: function (st) { if (!sess) return; sess.state = st.state; sess.note = st.note; peers = st.peers; if (peers.indexOf("student") < 0) student = null; draw(); },
    onPeers: function () { if (teacher()) link.send({ t: "hello" }); else setTimeout(function () { sendState(true); }, 150); },
    onMessage: function (m) {
      if (teacher()) {
        if (m.t !== "state" || !m.s) return;
        student = m.s; draw();
        var body = JSON.stringify(m.s);
        if (!$("tFollow").checked || body === lastGot) return;
        var a = document.activeElement; if (a && a.tagName === "INPUT" && a.closest("#rows")) return;   // do not pull the row away while typing
        lastGot = body; App.apply(m.s);
      } else {
        if (m.t === "hello") sendState(true);
        else if (m.t === "measured") App.setMeasured(m.measured);
        else if (m.t === "go") App.go(m.tab, m.mi);
      }
    } });
  draw();
}
function leave() { if (link) link.close(); link = null; sess = null; peers = []; student = null; put(CK, null); }
function startClass() { join(S.randomCode(5), S.randomCode(6, true), "tutor"); }
$("cStart").addEventListener("click", startClass);
/* the QR code carries the join link; the room and PIN ride in the part after #, which browsers never send to a server */
function joinLink() { return location.origin + location.pathname + "#j=" + sess.room + "-" + sess.pin; }
function drawQR() {
  var box = $("cQR"); box.textContent = "";
  if (!teacher() || !sess || !window.qrcode) { box.hidden = true; return; }
  var q = window.qrcode(0, "M"); q.addData(joinLink()); q.make();
  var n = q.getModuleCount(), c = document.createElement("canvas"), px = 6, pad = 4 * px, g = c.getContext("2d");
  c.width = c.height = n * px + 2 * pad; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.fillStyle = "#000";
  for (var r = 0; r < n; r++) for (var k = 0; k < n; k++) if (q.isDark(r, k)) g.fillRect(pad + k * px, pad + r * px, px, px);
  c.setAttribute("role", "img"); c.setAttribute("aria-label", "QR code that opens this class on the student's device");
  box.appendChild(c); box.hidden = false; box.dataset.link = joinLink();
}
$("cJoin").addEventListener("submit", function (e) {
  e.preventDefault();
  var room = $("cRoom").value.toUpperCase().replace(/[^A-Z0-9]/g, ""), pin = $("cPin").value.replace(/\D/g, "");
  if (room.length !== 5 || pin.length !== 6) { $("cMsg").textContent = "The room code has 5 characters and the PIN has 6 digits."; return; }
  $("cMsg").textContent = ""; join(room, pin, "student");
});
$("cLeave").addEventListener("click", function () { leave(); draw(); });
$("cBring").addEventListener("click", function () { if (link) { var w = App.where(); link.send({ t: "go", tab: w.tab, mi: w.mi }); } });

App.onChange = function () { clearTimeout(sendTimer); sendTimer = setTimeout(sendState, 350); if (teacher()) notes(); };
App.onUserMeasure = function () { if (link && teacher()) link.send({ t: "measured", measured: App.state.measured }); };
setInterval(function () { if (link && !teacher()) sendState(true); }, 5000);

/* ---------- drawing the bar ---------- */
var TAB = { missions: "1 Missions", measure: "2 Measure", site: "3 Site plan" };
function notes() {
  var box = $("tNotes"); box.textContent = "";
  if (!pack) return;
  var w = App.where(), m = pack.missions[w.id];
  if (w.tab === "missions" && m) {
    var a = el("p", "tAns"); a.appendChild(el("b", null, "答案　")); a.appendChild(document.createTextNode(m.a)); box.appendChild(a);
    box.appendChild(el("p", null, m.say));
  }
  var ul = el("ul"); (pack.tabs[w.tab] || []).forEach(function (t) { ul.appendChild(el("li", null, t)); }); box.appendChild(ul);
}
function draw() {
  var t = teacher(), on = !!sess, open = on && sess.state === "open";
  document.documentElement.dataset.role = t ? "teacher" : "student";
  $("classBar").hidden = false;
  $("cTitle").textContent = t ? "Teacher 老師端" : "Class 上課連線";
  $("cStart").hidden = !t || on; $("cJoin").hidden = t || on; $("cLive").hidden = !on; $("tTools").hidden = !t; $("tBox").hidden = t; $("tOut").hidden = !t;
  if (on) {
    var others = peers.filter(function (r) { return r === (t ? "student" : "tutor"); }).length;
    $("cCode").textContent = t ? "Room " + sess.room + "  ·  PIN " + sess.pin : "Room " + sess.room;
    $("cState").textContent = sess.note || (!open ? "Connecting…" : t ? (others && student ? "Student connected. Everything between the two pages is encrypted." : others ? "A device joined but nothing readable has arrived. If this stays, the PIN was typed wrong." : "Waiting for the student. Give them the room code and the PIN.") : (others ? "Connected to your teacher." : "Waiting for your teacher."));
    $("cState").className = "cstate" + (sess.note ? " bad" : open && others && (!t || student) ? " ok" : "");
    $("cBring").hidden = !t;
  }
  if (!on || !t) $("cQR").hidden = true; else if ($("cQR").dataset.link !== joinLink()) drawQR(); else $("cQR").hidden = false;
  if (t) {
    var s = student, line = "Not connected to a student yet.";
    if (s) { var n = Object.keys(s.done || {}).length, mc = 0; Object.keys(s.measured || {}).forEach(function (p) { mc += Object.keys(s.measured[p]).length; }); line = "Student is on " + (TAB[s.tab] || s.tab) + (s.tab === "missions" ? ", mission " + Math.min(s.mi + 1, 13) : "") + ". Solved " + n + " of 12, measured " + mc + "."; }
    $("tStudent").textContent = line;
    notes();
  }
}
App.onReady = null;
var saved = get(RK), cls = get(CK);
function resume() {
  draw();
  var h = /^#j=([A-Z0-9]{5})-(\d{6})$/.exec(location.hash);   // opened from the teacher's QR code
  if (h) history.replaceState(null, "", location.pathname + location.search);
  if (h && !teacher()) join(h[1], h[2], "student");
  else if (cls && cls.room && cls.pin && (cls.role === "tutor") === teacher()) join(cls.room, cls.pin, cls.role);
  else if (teacher()) startClass();
}
if (saved && saved.pass && window.HomeKitTeacherPack) unlock(saved.pass).then(function () { App.redraw(); resume(); }, function () { put(RK, null); resume(); }); else resume();
window.__homeclass = { join: join, leave: leave, unlock: unlock };
})();
