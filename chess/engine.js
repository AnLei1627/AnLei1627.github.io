/**
 * Chess rules helper — legal moves, attacks, check, mate, promotion, castling.
 * Board squares are 0..63: 0 = a1, 7 = h1, 56 = a8, 63 = h8.
 * Pieces are { type: "p"|"n"|"b"|"r"|"q"|"k", color: "w"|"b" }.
 */

export const FILES = "abcdefgh";
export const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

const KNIGHT_DELTAS = [
  [1, 2], [2, 1], [2, -1], [1, -2],
  [-1, -2], [-2, -1], [-2, 1], [-1, 2],
];
const KING_DELTAS = [
  [1, 0], [1, 1], [0, 1], [-1, 1],
  [-1, 0], [-1, -1], [0, -1], [1, -1],
];
const BISHOP_DIRS = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const ROOK_DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const QUEEN_DIRS = BISHOP_DIRS.concat(ROOK_DIRS);

export function fileOf(sq) { return sq & 7; }
export function rankOf(sq) { return sq >> 3; }
export function sqIndex(file, rank) { return (rank << 3) + file; }

export function inBoard(file, rank) {
  return file >= 0 && file < 8 && rank >= 0 && rank < 8;
}

export function algebraic(sq) {
  return FILES[fileOf(sq)] + (rankOf(sq) + 1);
}

export function parseSquare(name) {
  if (!name || name.length < 2) return -1;
  const file = name.charCodeAt(0) - 97;
  const rank = name.charCodeAt(1) - 49;
  if (!inBoard(file, rank)) return -1;
  return sqIndex(file, rank);
}

export function opponent(color) {
  return color === "w" ? "b" : "w";
}

export function clonePosition(pos) {
  return {
    board: pos.board.map((p) => (p ? { type: p.type, color: p.color } : null)),
    turn: pos.turn,
    castling: { ...pos.castling },
    ep: pos.ep,
    halfmove: pos.halfmove,
    fullmove: pos.fullmove,
  };
}

export function emptyPosition() {
  return {
    board: Array(64).fill(null),
    turn: "w",
    castling: { wK: false, wQ: false, bK: false, bQ: false },
    ep: -1,
    halfmove: 0,
    fullmove: 1,
  };
}

export function createStartPosition() {
  return fromFen(START_FEN);
}

export function fromFen(fen) {
  const parts = fen.trim().split(/\s+/);
  const pos = emptyPosition();
  const rows = parts[0].split("/");
  if (rows.length !== 8) throw new Error("Bad FEN board");
  for (let r = 0; r < 8; r++) {
    const rank = 7 - r;
    let file = 0;
    for (const ch of rows[r]) {
      if (ch >= "1" && ch <= "8") {
        file += Number(ch);
      } else {
        const color = ch === ch.toUpperCase() ? "w" : "b";
        pos.board[sqIndex(file, rank)] = { type: ch.toLowerCase(), color };
        file += 1;
      }
    }
  }
  pos.turn = parts[1] === "b" ? "b" : "w";
  const castle = parts[2] || "-";
  pos.castling = {
    wK: castle.includes("K"),
    wQ: castle.includes("Q"),
    bK: castle.includes("k"),
    bQ: castle.includes("q"),
  };
  pos.ep = parts[3] && parts[3] !== "-" ? parseSquare(parts[3]) : -1;
  pos.halfmove = Number(parts[4] || 0);
  pos.fullmove = Number(parts[5] || 1);
  return pos;
}

export function toFen(pos) {
  let board = "";
  for (let rank = 7; rank >= 0; rank--) {
    let empty = 0;
    for (let file = 0; file < 8; file++) {
      const p = pos.board[sqIndex(file, rank)];
      if (!p) {
        empty += 1;
      } else {
        if (empty) { board += empty; empty = 0; }
        const ch = p.type;
        board += p.color === "w" ? ch.toUpperCase() : ch;
      }
    }
    if (empty) board += empty;
    if (rank > 0) board += "/";
  }
  let castle = "";
  if (pos.castling.wK) castle += "K";
  if (pos.castling.wQ) castle += "Q";
  if (pos.castling.bK) castle += "k";
  if (pos.castling.bQ) castle += "q";
  if (!castle) castle = "-";
  const ep = pos.ep >= 0 ? algebraic(pos.ep) : "-";
  return `${board} ${pos.turn} ${castle} ${ep} ${pos.halfmove} ${pos.fullmove}`;
}

export function findKing(pos, color) {
  for (let sq = 0; sq < 64; sq++) {
    const p = pos.board[sq];
    if (p && p.type === "k" && p.color === color) return sq;
  }
  return -1;
}

function addIfOnBoard(list, file, rank) {
  if (inBoard(file, rank)) list.push(sqIndex(file, rank));
}

/** Squares a piece attacks / controls from `from`. Occupied squares are included (captures). */
export function attackedSquares(pos, from) {
  const piece = pos.board[from];
  if (!piece) return [];
  const file = fileOf(from);
  const rank = rankOf(from);
  const out = [];

  if (piece.type === "p") {
    const dir = piece.color === "w" ? 1 : -1;
    addIfOnBoard(out, file - 1, rank + dir);
    addIfOnBoard(out, file + 1, rank + dir);
    return out;
  }

  if (piece.type === "n") {
    for (const [df, dr] of KNIGHT_DELTAS) addIfOnBoard(out, file + df, rank + dr);
    return out;
  }

  if (piece.type === "k") {
    for (const [df, dr] of KING_DELTAS) addIfOnBoard(out, file + df, rank + dr);
    return out;
  }

  const dirs = piece.type === "b" ? BISHOP_DIRS : piece.type === "r" ? ROOK_DIRS : QUEEN_DIRS;
  for (const [df, dr] of dirs) {
    let f = file + df;
    let r = rank + dr;
    while (inBoard(f, r)) {
      const sq = sqIndex(f, r);
      out.push(sq);
      if (pos.board[sq]) break;
      f += df;
      r += dr;
    }
  }
  return out;
}

export function isSquareAttacked(pos, sq, byColor) {
  const file = fileOf(sq);
  const rank = rankOf(sq);

  const pawnDir = byColor === "w" ? -1 : 1;
  for (const df of [-1, 1]) {
    const f = file + df;
    const r = rank + pawnDir;
    if (!inBoard(f, r)) continue;
    const p = pos.board[sqIndex(f, r)];
    if (p && p.color === byColor && p.type === "p") return true;
  }

  for (const [df, dr] of KNIGHT_DELTAS) {
    const f = file + df;
    const r = rank + dr;
    if (!inBoard(f, r)) continue;
    const p = pos.board[sqIndex(f, r)];
    if (p && p.color === byColor && p.type === "n") return true;
  }

  for (const [df, dr] of KING_DELTAS) {
    const f = file + df;
    const r = rank + dr;
    if (!inBoard(f, r)) continue;
    const p = pos.board[sqIndex(f, r)];
    if (p && p.color === byColor && p.type === "k") return true;
  }

  for (const [df, dr] of BISHOP_DIRS) {
    let f = file + df;
    let r = rank + dr;
    while (inBoard(f, r)) {
      const p = pos.board[sqIndex(f, r)];
      if (p) {
        if (p.color === byColor && (p.type === "b" || p.type === "q")) return true;
        break;
      }
      f += df;
      r += dr;
    }
  }

  for (const [df, dr] of ROOK_DIRS) {
    let f = file + df;
    let r = rank + dr;
    while (inBoard(f, r)) {
      const p = pos.board[sqIndex(f, r)];
      if (p) {
        if (p.color === byColor && (p.type === "r" || p.type === "q")) return true;
        break;
      }
      f += df;
      r += dr;
    }
  }

  return false;
}

export function inCheck(pos, color) {
  const king = findKing(pos, color);
  if (king < 0) return false;
  return isSquareAttacked(pos, king, opponent(color));
}

function pushMove(moves, from, to, extra = {}) {
  moves.push({
    from,
    to,
    capture: extra.capture || null,
    promotion: extra.promotion || null,
    castle: extra.castle || null,
    ep: !!extra.ep,
    double: !!extra.double,
  });
}

function addPawnMoves(pos, from, moves) {
  const piece = pos.board[from];
  const dir = piece.color === "w" ? 1 : -1;
  const startRank = piece.color === "w" ? 1 : 6;
  const promoRank = piece.color === "w" ? 7 : 0;
  const file = fileOf(from);
  const rank = rankOf(from);

  const oneRank = rank + dir;
  if (inBoard(file, oneRank)) {
    const one = sqIndex(file, oneRank);
    if (!pos.board[one]) {
      if (oneRank === promoRank) {
        for (const promo of ["q", "r", "b", "n"]) pushMove(moves, from, one, { promotion: promo });
      } else {
        pushMove(moves, from, one);
        const twoRank = rank + dir * 2;
        if (rank === startRank) {
          const two = sqIndex(file, twoRank);
          if (!pos.board[two]) pushMove(moves, from, two, { double: true });
        }
      }
    }
  }

  for (const df of [-1, 1]) {
    const f = file + df;
    const r = rank + dir;
    if (!inBoard(f, r)) continue;
    const to = sqIndex(f, r);
    const target = pos.board[to];
    if (target && target.color !== piece.color) {
      if (r === promoRank) {
        for (const promo of ["q", "r", "b", "n"]) {
          pushMove(moves, from, to, { capture: target.type, promotion: promo });
        }
      } else {
        pushMove(moves, from, to, { capture: target.type });
      }
    } else if (to === pos.ep) {
      pushMove(moves, from, to, { capture: "p", ep: true });
    }
  }
}

function addSliderMoves(pos, from, dirs, moves) {
  const piece = pos.board[from];
  const file = fileOf(from);
  const rank = rankOf(from);
  for (const [df, dr] of dirs) {
    let f = file + df;
    let r = rank + dr;
    while (inBoard(f, r)) {
      const to = sqIndex(f, r);
      const target = pos.board[to];
      if (!target) {
        pushMove(moves, from, to);
      } else {
        if (target.color !== piece.color) pushMove(moves, from, to, { capture: target.type });
        break;
      }
      f += df;
      r += dr;
    }
  }
}

function addLeapMoves(pos, from, deltas, moves) {
  const piece = pos.board[from];
  const file = fileOf(from);
  const rank = rankOf(from);
  for (const [df, dr] of deltas) {
    const f = file + df;
    const r = rank + dr;
    if (!inBoard(f, r)) continue;
    const to = sqIndex(f, r);
    const target = pos.board[to];
    if (!target) pushMove(moves, from, to);
    else if (target.color !== piece.color) pushMove(moves, from, to, { capture: target.type });
  }
}

function addCastling(pos, moves) {
  const color = pos.turn;
  const kingFrom = color === "w" ? 4 : 60;
  const king = pos.board[kingFrom];
  if (!king || king.type !== "k" || king.color !== color) return;
  if (inCheck(pos, color)) return;
  const enemy = opponent(color);
  const rank = color === "w" ? 0 : 7;

  const kingside = color === "w" ? pos.castling.wK : pos.castling.bK;
  if (kingside) {
    const f = sqIndex(5, rank);
    const g = sqIndex(6, rank);
    const rookSq = sqIndex(7, rank);
    const rook = pos.board[rookSq];
    if (!pos.board[f] && !pos.board[g] && rook && rook.type === "r" && rook.color === color) {
      if (!isSquareAttacked(pos, f, enemy) && !isSquareAttacked(pos, g, enemy)) {
        pushMove(moves, kingFrom, g, { castle: "K" });
      }
    }
  }

  const queenside = color === "w" ? pos.castling.wQ : pos.castling.bQ;
  if (queenside) {
    const d = sqIndex(3, rank);
    const c = sqIndex(2, rank);
    const b = sqIndex(1, rank);
    const rookSq = sqIndex(0, rank);
    const rook = pos.board[rookSq];
    if (!pos.board[d] && !pos.board[c] && !pos.board[b] && rook && rook.type === "r" && rook.color === color) {
      if (!isSquareAttacked(pos, d, enemy) && !isSquareAttacked(pos, c, enemy)) {
        pushMove(moves, kingFrom, c, { castle: "Q" });
      }
    }
  }
}

export function generatePseudoMoves(pos) {
  const moves = [];
  for (let from = 0; from < 64; from++) {
    const piece = pos.board[from];
    if (!piece || piece.color !== pos.turn) continue;
    if (piece.type === "p") addPawnMoves(pos, from, moves);
    else if (piece.type === "n") addLeapMoves(pos, from, KNIGHT_DELTAS, moves);
    else if (piece.type === "k") addLeapMoves(pos, from, KING_DELTAS, moves);
    else if (piece.type === "b") addSliderMoves(pos, from, BISHOP_DIRS, moves);
    else if (piece.type === "r") addSliderMoves(pos, from, ROOK_DIRS, moves);
    else if (piece.type === "q") addSliderMoves(pos, from, QUEEN_DIRS, moves);
  }
  addCastling(pos, moves);
  return moves;
}

function clearCastleRightsForSquare(castling, sq) {
  if (sq === 0) castling.wQ = false;
  if (sq === 7) castling.wK = false;
  if (sq === 56) castling.bQ = false;
  if (sq === 63) castling.bK = false;
  if (sq === 4) { castling.wK = false; castling.wQ = false; }
  if (sq === 60) { castling.bK = false; castling.bQ = false; }
}

export function applyMove(pos, move) {
  const next = clonePosition(pos);
  const piece = next.board[move.from];
  const captured = move.ep
    ? next.board[move.to + (piece.color === "w" ? -8 : 8)]
    : next.board[move.to];

  next.board[move.from] = null;
  if (move.ep) {
    const capSq = move.to + (piece.color === "w" ? -8 : 8);
    next.board[capSq] = null;
  }

  if (move.castle === "K") {
    const rank = piece.color === "w" ? 0 : 7;
    next.board[sqIndex(6, rank)] = piece;
    next.board[sqIndex(5, rank)] = next.board[sqIndex(7, rank)];
    next.board[sqIndex(7, rank)] = null;
  } else if (move.castle === "Q") {
    const rank = piece.color === "w" ? 0 : 7;
    next.board[sqIndex(2, rank)] = piece;
    next.board[sqIndex(3, rank)] = next.board[sqIndex(0, rank)];
    next.board[sqIndex(0, rank)] = null;
  } else {
    next.board[move.to] = move.promotion
      ? { type: move.promotion, color: piece.color }
      : piece;
  }

  clearCastleRightsForSquare(next.castling, move.from);
  clearCastleRightsForSquare(next.castling, move.to);

  next.ep = -1;
  if (move.double) {
    next.ep = (move.from + move.to) >> 1;
  }

  if (piece.type === "p" || captured) next.halfmove = 0;
  else next.halfmove += 1;
  if (piece.color === "b") next.fullmove += 1;
  next.turn = opponent(pos.turn);
  return next;
}

export function generateLegalMoves(pos) {
  const legal = [];
  for (const move of generatePseudoMoves(pos)) {
    const next = applyMove(pos, move);
    if (!inCheck(next, pos.turn)) legal.push(move);
  }
  return legal;
}

export function legalMovesFrom(pos, from) {
  return generateLegalMoves(pos).filter((m) => m.from === from);
}

export function findMove(pos, from, to, promotion = null) {
  const moves = legalMovesFrom(pos, from).filter((m) => m.to === to);
  if (!moves.length) return null;
  if (moves.length === 1 && !moves[0].promotion) return moves[0];
  if (promotion) return moves.find((m) => m.promotion === promotion) || null;
  return moves.find((m) => m.promotion === "q") || moves[0];
}

export function gameStatus(pos) {
  const moves = generateLegalMoves(pos);
  const check = inCheck(pos, pos.turn);
  if (moves.length === 0) {
    return check
      ? { key: "checkmate", winner: opponent(pos.turn), check: true, moves }
      : { key: "stalemate", winner: null, check: false, moves };
  }
  return { key: check ? "check" : "playing", winner: null, check, moves };
}

export function isCheckmate(pos) {
  return gameStatus(pos).key === "checkmate";
}

const PIECE_VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

/** Beginner bot: prefer captures (higher value first), otherwise a random legal move. */
export function pickBeginnerMove(pos, rng = Math.random) {
  const moves = generateLegalMoves(pos);
  if (!moves.length) return null;
  const captures = moves.filter((m) => m.capture);
  const pool = captures.length ? captures : moves;
  if (captures.length) {
    pool.sort((a, b) => (PIECE_VALUE[b.capture] || 0) - (PIECE_VALUE[a.capture] || 0));
    const best = PIECE_VALUE[pool[0].capture] || 0;
    const top = pool.filter((m) => (PIECE_VALUE[m.capture] || 0) === best);
    return top[Math.floor(rng() * top.length)];
  }
  return pool[Math.floor(rng() * pool.length)];
}

export function moveToSan(pos, move) {
  const piece = pos.board[move.from];
  if (!piece) return algebraic(move.from) + algebraic(move.to);
  let san = "";
  if (move.castle === "K") san = "O-O";
  else if (move.castle === "Q") san = "O-O-O";
  else if (piece.type === "p") {
    san = move.capture ? FILES[fileOf(move.from)] + "x" + algebraic(move.to) : algebraic(move.to);
    if (move.promotion) san += "=" + move.promotion.toUpperCase();
  } else {
    san = piece.type.toUpperCase();
    const others = generateLegalMoves(pos).filter(
      (m) => m.to === move.to && m.from !== move.from && pos.board[m.from] && pos.board[m.from].type === piece.type
    );
    if (others.length) {
      const sameFile = others.some((m) => fileOf(m.from) === fileOf(move.from));
      const sameRank = others.some((m) => rankOf(m.from) === rankOf(move.from));
      if (!sameFile) san += FILES[fileOf(move.from)];
      else if (!sameRank) san += String(rankOf(move.from) + 1);
      else san += algebraic(move.from);
    }
    if (move.capture) san += "x";
    san += algebraic(move.to);
    if (move.promotion) san += "=" + move.promotion.toUpperCase();
  }
  const next = applyMove(pos, move);
  const status = gameStatus(next);
  if (status.key === "checkmate") san += "#";
  else if (status.check) san += "+";
  return san;
}

/** Shortest path length for a lone knight (empty board). Used by Knight Hop stars. */
export function knightDistance(from, to) {
  if (from === to) return 0;
  const seen = new Set([from]);
  let frontier = [from];
  let dist = 0;
  while (frontier.length) {
    dist += 1;
    const next = [];
    for (const sq of frontier) {
      const file = fileOf(sq);
      const rank = rankOf(sq);
      for (const [df, dr] of KNIGHT_DELTAS) {
        const f = file + df;
        const r = rank + dr;
        if (!inBoard(f, r)) continue;
        const n = sqIndex(f, r);
        if (seen.has(n)) continue;
        if (n === to) return dist;
        seen.add(n);
        next.push(n);
      }
    }
    frontier = next;
  }
  return Infinity;
}

export function knightPathLength(start, targets) {
  // Greedy lower bound is not enough; BFS over (square, collectedMask).
  const n = targets.length;
  const goal = (1 << n) - 1;
  const key = (sq, mask) => sq + mask * 64;
  const queue = [[start, 0, 0]];
  const seen = new Set([key(start, 0)]);
  while (queue.length) {
    const [sq, mask, dist] = queue.shift();
    if (mask === goal) return dist;
    const file = fileOf(sq);
    const rank = rankOf(sq);
    for (const [df, dr] of KNIGHT_DELTAS) {
      const f = file + df;
      const r = rank + dr;
      if (!inBoard(f, r)) continue;
      const nsq = sqIndex(f, r);
      let nmask = mask;
      const idx = targets.indexOf(nsq);
      if (idx >= 0) nmask |= 1 << idx;
      const k = key(nsq, nmask);
      if (seen.has(k)) continue;
      seen.add(k);
      queue.push([nsq, nmask, dist + 1]);
    }
  }
  return Infinity;
}

export function pieceLabel(piece) {
  if (!piece) return "";
  const names = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };
  return `${piece.color === "w" ? "White" : "Black"} ${names[piece.type]}`;
}

export const PIECE_RULES = {
  p: "Pawns move one square forward (two from their starting rank). They capture one square diagonally forward. A pawn that reaches the far rank promotes.",
  n: "Knights jump in an L: two squares one way, then one square to the side. They can hop over other pieces.",
  b: "Bishops slide any number of empty squares diagonally. They always stay on one color.",
  r: "Rooks slide any number of empty squares horizontally or vertically — along ranks and files.",
  q: "The queen combines rook and bishop: she slides any number of empty squares in a straight line or on a diagonal.",
  k: "The king moves one square in any direction. He may never step onto a square attacked by the enemy.",
};
