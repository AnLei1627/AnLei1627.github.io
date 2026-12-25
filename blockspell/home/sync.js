/* Live link between the teacher's page and the student's page through the TutorBoard relay.
   The relay only forwards text. Everything we send is AES-GCM encrypted with a key made from the room code and a 6-digit PIN,
   so the relay (and anyone else in the room without the PIN) sees only ciphertext. */
(function (root) {
"use strict";
var RELAY = "wss://tutorboard-relay.anlei-tutorboard.workers.dev";
var CONTROL = ['{"t":"welcome"', '{"t":"peer-join"', '{"t":"peer-leave"', '{"t":"relay-pong"'];
var enc = new TextEncoder(), dec = new TextDecoder();
function b64(buf) { var s = "", a = new Uint8Array(buf); for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); }
function unb64(s) { var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
function deriveKey(secret, salt, rounds) {
  return crypto.subtle.importKey("raw", enc.encode(secret), "PBKDF2", false, ["deriveKey"]).then(function (k) {
    return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(salt), iterations: rounds }, k, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  });
}
function seal(key, text) {
  var iv = crypto.getRandomValues(new Uint8Array(12));
  return crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, key, enc.encode(text)).then(function (ct) { var out = new Uint8Array(12 + ct.byteLength); out.set(iv); out.set(new Uint8Array(ct), 12); return b64(out); });
}
function open(key, data) {
  var a = unb64(data);
  return crypto.subtle.decrypt({ name: "AES-GCM", iv: a.slice(0, 12) }, key, a.slice(12)).then(function (pt) { return dec.decode(pt); });
}
var ALPHA = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
function randomCode(n, digits) { var a = crypto.getRandomValues(new Uint8Array(n)), s = ""; for (var i = 0; i < n; i++) s += digits ? String(a[i] % 10) : ALPHA[a[i] % ALPHA.length]; return s; }

/* opts: room, pin, role ("tutor" | "student"), relay?, onMessage(body, from), onStatus({state, peers, note}) */
function connect(opts) {
  var url = (opts.relay || root.HomeKitRelay || RELAY) + "/?room=hk-" + encodeURIComponent(opts.room) + "&role=" + opts.role;
  var ws = null, key = null, self = null, peers = {}, closed = false, wait = 250, pingTimer = 0, lastPong = 0, bad = 0, n = 0, chain = Promise.resolve();
  function status(state, note) { opts.onStatus && opts.onStatus({ state: state, peers: Object.keys(peers).map(function (k) { return peers[k]; }), note: note || "" }); }
  function start() {
    if (closed) return;
    status("connecting");
    try { ws = new WebSocket(url); } catch (e) { status("closed", "Cannot reach the relay."); return; }
    ws.onmessage = function (ev) {
      var text = String(ev.data);
      if (CONTROL.some(function (p) { return text.indexOf(p) === 0; })) {
        var c; try { c = JSON.parse(text); } catch (e) { return; }
        if (c.t === "welcome" && !self) { self = c.id; peers = {}; (c.peers || []).forEach(function (p) { peers[p.id] = p.role; }); wait = 250; lastPong = Date.now(); status("open"); opts.onPeers && opts.onPeers(); }
        else if (c.t === "peer-join") { peers[c.id] = c.role; status("open"); opts.onPeers && opts.onPeers(); }
        else if (c.t === "peer-leave") { delete peers[c.id]; status("open"); }
        else if (c.t === "relay-pong") lastPong = Date.now();
        return;
      }
      var m; try { m = JSON.parse(text); } catch (e) { return; }
      if (!m || m.v !== 1 || m.t !== "e2e" || typeof m.d !== "string" || !self) return;
      chain = chain.then(function () { return open(key, m.d); }).then(function (pt) { bad = 0; opts.onMessage && opts.onMessage(JSON.parse(pt), m.from); })
        .catch(function () { if (++bad >= 2) status("open", "Messages cannot be read. The PIN is probably wrong."); });
    };
    ws.onclose = ws.onerror = function () { if (!ws) return; ws.onclose = ws.onerror = null; try { ws.close(); } catch (e) {} ws = null; self = null; clearInterval(pingTimer); if (closed) return; status("reconnecting"); setTimeout(start, wait); wait = Math.min(5000, wait * 2); };
    ws.onopen = function () {
      pingTimer = setInterval(function () {
        if (!ws || ws.readyState !== 1) return;
        if (self && Date.now() - lastPong > 8000) { ws.onclose(); return; }
        ws.send(JSON.stringify({ t: "relay-ping", id: ++n, t0: Date.now() }));
      }, 2000);
    };
  }
  deriveKey(opts.pin, "homekit|" + opts.room, 200000).then(function (k) { key = k; start(); }).catch(function () { status("closed", "This browser cannot encrypt."); });
  return {
    send: function (body) {
      if (!ws || ws.readyState !== 1 || !self || !key) return;
      var from = self;
      seal(key, JSON.stringify(body)).then(function (d) { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ v: 1, from: from, sentAt: Date.now(), t: "e2e", d: d })); });
    },
    close: function () { closed = true; clearInterval(pingTimer); if (ws) { var w = ws; ws = null; w.onclose = w.onerror = null; try { w.close(); } catch (e) {} } status("closed"); }
  };
}
root.HomeKitSync = { connect: connect, randomCode: randomCode, deriveKey: deriveKey, seal: seal, open: open };
})(typeof globalThis !== "undefined" ? globalThis : this);
