/**
 * SAN helper built on engine.js. Accepts common PGN spellings such as
 * Nf3 / Ngf3, O-O / 0-0, and e8=Q / e8Q so study lines stay readable.
 */
import {
  generateLegalMoves,
  applyMove,
  moveToSan,
  fromFen,
  createStartPosition,
  parseSquare,
  algebraic,
} from "./engine.js";

export function normalizeSan(san) {
  return String(san || "")
    .trim()
    .replace(/0-0-0/g, "O-O-O")
    .replace(/0-0/g, "O-O")
    .replace(/[+#?!]+$/g, "")
    .replace(/=/, "");
}

function stripCastle(san) {
  return String(san || "")
    .trim()
    .replace(/0-0-0/g, "O-O-O")
    .replace(/0-0/g, "O-O");
}

export function parseSan(pos, raw) {
  if (!raw) return null;
  let san = stripCastle(raw).replace(/[+#?!]+$/g, "");
  const legal = generateLegalMoves(pos);

  if (san === "O-O" || san === "O-O-O") {
    const side = san === "O-O" ? "K" : "Q";
    return legal.find((m) => m.castle === side) || null;
  }

  let promotion = null;
  const promoMatch = san.match(/=?([QRBNqrbn])$/);
  if (promoMatch && /[18]/.test(san)) {
    promotion = promoMatch[1].toLowerCase();
    san = san.slice(0, san.length - promoMatch[0].length);
  }

  const capture = san.includes("x");
  san = san.replace("x", "");

  let type = "p";
  if ("KQRBN".includes(san[0])) {
    type = san[0].toLowerCase();
    san = san.slice(1);
  }

  if (san.length < 2) return null;
  const toName = san.slice(-2);
  const to = parseSquare(toName);
  if (to < 0) return null;
  const disamb = san.slice(0, -2);

  const candidates = legal.filter((move) => {
    const piece = pos.board[move.from];
    if (!piece || piece.type !== type || move.to !== to) return false;
    if (type === "p" && capture !== !!move.capture) return false;
    if (promotion) {
      if (move.promotion !== promotion) return false;
    } else if (move.promotion && move.promotion !== "q") {
      return false;
    }
    if (!disamb) return true;
    const from = algebraic(move.from);
    if (disamb.length === 2) return from === disamb;
    if (disamb >= "a" && disamb <= "h") return from[0] === disamb;
    if (disamb >= "1" && disamb <= "8") return from[1] === disamb;
    return false;
  });

  if (candidates.length === 1) return candidates[0];
  if (candidates.length > 1) {
    const queen = candidates.find((m) => m.promotion === "q");
    if (queen && !promotion) return queen;
  }
  return null;
}

export function replaySans(sans, startFen = null) {
  let pos = startFen ? fromFen(startFen) : createStartPosition();
  const history = [{ pos, san: null, move: null, fenPly: 0 }];
  for (let i = 0; i < sans.length; i++) {
    const san = sans[i];
    const move = parseSan(pos, san);
    if (!move) {
      const err = new Error(`Illegal or unparsed SAN "${san}" at ply ${i + 1}`);
      err.ply = i + 1;
      err.san = san;
      throw err;
    }
    const played = moveToSan(pos, move);
    pos = applyMove(pos, move);
    history.push({ pos, san: played, move, fenPly: i + 1 });
  }
  return history;
}

export function sansEqual(a, b) {
  return normalizeSan(a) === normalizeSan(b);
}
