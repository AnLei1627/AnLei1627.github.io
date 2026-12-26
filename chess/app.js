import {
  FILES,
  algebraic,
  parseSquare,
  fileOf,
  rankOf,
  fromFen,
  createStartPosition,
  clonePosition,
  emptyPosition,
  generateLegalMoves,
  legalMovesFrom,
  applyMove,
  findMove,
  gameStatus,
  inCheck,
  attackedSquares,
  isSquareAttacked,
  pickBeginnerMove,
  moveToSan,
  knightDistance,
  knightPathLength,
  findKing,
  PIECE_RULES,
  pieceLabel,
  sqIndex,
} from "./engine.js";
import { LEVELS } from "./levels.js";
import { pieceSvg, pieceName } from "./pieces.js";
import { createLondonController } from "./london-ui.js";

const STORE_KEY = "elias-chess-learning";

const boardEl = document.getElementById("board");
const ranksEl = document.getElementById("ranks");
const filesEl = document.getElementById("files");
const panelEl = document.getElementById("panel");
const bannerEl = document.getElementById("banner");
const themeBtn = document.getElementById("themeBtn");
const muteBtn = document.getElementById("muteBtn");
const promoOverlay = document.getElementById("promoOverlay");
const promoRow = document.getElementById("promoRow");
const arrowsEl = document.getElementById("arrows");
const londonControls = document.getElementById("londonControls");

const saved = loadStore();

const state = {
  mode: "missions",
  theme: saved.theme || "wood",
  muted: !!saved.muted,
  stars: saved.stars || {},
  selected: -1,
  lastMove: null,
  hintSquares: [],
  legal: [],
  position: emptyPosition(),
  missionIndex: 0,
  mission: null,
  lab: {
    type: "n",
    color: "w",
    square: parseSquare("d4"),
    showAttacks: true,
    showCoords: true,
  },
  game: {
    vsBot: false,
    history: [],
    sans: [],
    start: createStartPosition(),
  },
  pendingPromo: null,
  audio: null,
};

function loadStore() {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveStore() {
  localStorage.setItem(STORE_KEY, JSON.stringify({
    stars: state.stars,
    muted: state.muted,
    theme: state.theme,
  }));
}

function ensureAudio() {
  if (!state.audio) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) state.audio = new Ctx();
  }
  if (state.audio && state.audio.state === "suspended") state.audio.resume();
  return state.audio;
}

function tone(freq, duration, type, gainValue, delay = 0) {
  if (state.muted) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(gainValue, t + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + duration + 0.02);
}

const sfx = {
  click() { tone(420, 0.07, "triangle", 0.05); },
  move() { tone(320, 0.08, "sine", 0.06); },
  capture() { tone(180, 0.12, "square", 0.045); tone(140, 0.1, "triangle", 0.04, 0.04); },
  bad() { tone(160, 0.14, "sawtooth", 0.03); },
  win() {
    tone(523, 0.12, "sine", 0.06);
    tone(659, 0.12, "sine", 0.06, 0.1);
    tone(784, 0.2, "sine", 0.07, 0.2);
  },
};

function setBanner(text, kind = "") {
  if (!text) {
    bannerEl.hidden = true;
    bannerEl.textContent = "";
    bannerEl.className = "banner";
    return;
  }
  bannerEl.hidden = false;
  bannerEl.textContent = text;
  bannerEl.className = "banner" + (kind ? " " + kind : "");
}

function starText(n) {
  return "★★★".slice(0, n) + "☆☆☆".slice(0, 3 - n);
}

function completedCount() {
  return LEVELS.filter((lv) => state.stars[lv.id]).length;
}

function squareColor(sq) {
  return (fileOf(sq) + rankOf(sq)) % 2 === 0 ? "dark" : "light";
}

function buildBoardChrome() {
  ranksEl.innerHTML = "";
  filesEl.innerHTML = "";
  for (let rank = 8; rank >= 1; rank--) {
    const el = document.createElement("div");
    el.textContent = String(rank);
    ranksEl.appendChild(el);
  }
  for (const file of FILES) {
    const el = document.createElement("div");
    el.textContent = file;
    filesEl.appendChild(el);
  }
  boardEl.innerHTML = "";
  for (let rank = 7; rank >= 0; rank--) {
    for (let file = 0; file < 8; file++) {
      const sq = sqIndex(file, rank);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "square " + squareColor(sq);
      btn.dataset.sq = String(sq);
      btn.setAttribute("role", "gridcell");
      btn.addEventListener("click", () => onSquare(sq));
      boardEl.appendChild(btn);
    }
  }
}

function currentLevel() {
  return LEVELS[state.missionIndex];
}

function missionPosition(level) {
  if (level.type === "coordinates") return emptyPosition();
  return fromFen(level.fen);
}

function resetMission(keepFeedback = false) {
  const level = currentLevel();
  state.mission = {
    level,
    misses: 0,
    moves: 0,
    found: [],
    collected: [],
    hintUsed: false,
    done: false,
    message: keepFeedback ? state.mission?.message || "" : "",
    heroSq: level.start ? parseSquare(level.start) : -1,
  };
  state.position = missionPosition(level);
  if (level.type === "slider-hunt") {
    state.mission.heroSq = state.position.board.findIndex(
      (p) => p && p.color === "w" && p.type === level.piece
    );
  }
  if (level.type === "escape-check" || level.type === "mate-in-1") {
    state.mission.heroSq = findKing(state.position, "w");
  }
  state.selected = -1;
  state.lastMove = null;
  state.hintSquares = [];
  state.legal = [];
  if (!keepFeedback) setBanner("");
}

function startGame() {
  state.game.start = createStartPosition();
  state.position = createStartPosition();
  state.game.history = [];
  state.game.sans = [];
  state.selected = -1;
  state.lastMove = null;
  state.legal = [];
  state.hintSquares = [];
  updateGameBanner();
}

function labPosition() {
  const pos = emptyPosition();
  if (state.lab.square >= 0) {
    pos.board[state.lab.square] = { type: state.lab.type, color: state.lab.color };
  }
  return pos;
}

function labControlSquares(pos, from) {
  const piece = pos.board[from];
  const squares = attackedSquares(pos, from);
  if (!piece || piece.type !== "p") return squares;
  const dir = piece.color === "w" ? 1 : -1;
  const file = fileOf(from);
  const rank = rankOf(from);
  const one = rank + dir;
  if (one >= 0 && one < 8) squares.push(sqIndex(file, one));
  const start = piece.color === "w" ? 1 : 6;
  const two = rank + dir * 2;
  if (rank === start && two >= 0 && two < 8) squares.push(sqIndex(file, two));
  return squares;
}

function heroMoves() {
  const level = currentLevel();
  if (state.mode !== "missions" || !level) return [];
  if (level.type === "coordinates") return [];
  if (level.type === "knight-hop") {
    const from = state.mission.heroSq;
    const moves = [];
    const deltas = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
    for (const [df, dr] of deltas) {
      const f = fileOf(from) + df;
      const r = rankOf(from) + dr;
      if (f < 0 || f > 7 || r < 0 || r > 7) continue;
      moves.push({ from, to: sqIndex(f, r) });
    }
    return moves;
  }
  if (level.type === "slider-hunt") {
    const from = state.mission.heroSq;
    const piece = state.position.board[from];
    if (!piece) return [];
    return attackedSquares(state.position, from)
      .filter((to) => {
        const target = state.position.board[to];
        return !target || target.color !== piece.color;
      })
      .map((to) => ({ from, to, capture: state.position.board[to]?.type || null }));
  }
  return generateLegalMoves(state.position);
}

function selectSquare(sq) {
  state.selected = sq;
  if (state.mode === "game") state.legal = legalMovesFrom(state.position, sq);
  else if (state.mode === "missions") state.legal = heroMoves().filter((m) => m.from === sq);
  else state.legal = [];
}

function awardStars(level, stars) {
  const prev = state.stars[level.id] || 0;
  state.stars[level.id] = Math.max(prev, stars);
  saveStore();
}

function finishMission(stars, message) {
  const level = currentLevel();
  state.mission.done = true;
  state.mission.message = message;
  awardStars(level, stars);
  sfx.win();
  setBanner(message, "mate");
  render();
}

function failMove(message) {
  state.mission.misses += 1;
  state.mission.message = message;
  sfx.bad();
  setBanner(message, "bad");
  render();
}

function starsForMission() {
  const m = state.mission;
  const level = m.level;
  let stars = 3;
  if (level.type === "coordinates") {
    if (m.misses > 0) stars = 2;
    if (m.misses > 2) stars = 1;
  } else if (level.type === "knight-hop") {
    const start = parseSquare(level.start);
    const optimal = level.stars?.length
      ? knightPathLength(start, level.stars.map(parseSquare))
      : knightDistance(start, parseSquare(level.goal));
    if (m.moves > optimal) stars = 2;
    if (m.moves > optimal + 2) stars = 1;
  } else {
    if (m.misses > 0) stars = 2;
    if (m.misses > 1) stars = 1;
  }
  if (m.hintUsed) stars = Math.min(stars, 2);
  return stars;
}

function onCoordinateClick(sq) {
  const level = currentLevel();
  const name = algebraic(sq);
  const need = level.targets[state.mission.found.length];
  if (name === need) {
    state.mission.found.push(name);
    sfx.click();
    if (state.mission.found.length === level.targets.length) {
      finishMission(starsForMission(), "Radar locked. You found every square.");
    } else {
      state.mission.message = `Yes, ${name}. Next: ${level.targets[state.mission.found.length]}`;
      setBanner(state.mission.message);
      render();
    }
  } else {
    failMove(`That is ${name}. Look for ${need}.`);
  }
}

function applyHeroMove(move) {
  const level = currentLevel();
  state.mission.moves += 1;
  state.lastMove = move;
  state.selected = -1;
  state.legal = [];

  if (level.type === "knight-hop") {
    const next = emptyPosition();
    next.board[move.to] = { type: "n", color: "w" };
    state.position = next;
    state.mission.heroSq = move.to;
    const name = algebraic(move.to);
    if (level.stars?.includes(name) && !state.mission.collected.includes(name)) {
      state.mission.collected.push(name);
      sfx.capture();
    } else {
      sfx.move();
    }
    const starsDone = (level.stars || []).every((s) => state.mission.collected.includes(s));
    const goalDone = !level.goal || name === level.goal;
    if (starsDone && goalDone) {
      finishMission(starsForMission(), `Knight hop complete in ${state.mission.moves} move${state.mission.moves === 1 ? "" : "s"}.`);
    } else {
      state.mission.message = starsDone ? "Stars collected. Now reach the goal." : `Landed on ${name}.`;
      setBanner("");
      render();
    }
    return;
  }

  if (level.type === "slider-hunt") {
    const captured = !!state.position.board[move.to];
    const next = clonePosition(state.position);
    next.board[move.to] = next.board[move.from];
    next.board[move.from] = null;
    if (level.avoidAttacked && isSquareAttacked(next, move.to, "b")) {
      state.mission.moves -= 1;
      failMove("That square is still attacked. Capture the attacker or choose a safer landing.");
      return;
    }
    state.position = next;
    state.mission.heroSq = move.to;
    captured ? sfx.capture() : sfx.move();
    const left = level.targets.filter((t) => {
      const p = state.position.board[parseSquare(t)];
      return p && p.color === "b";
    });
    if (!left.length) {
      finishMission(starsForMission(), "All targets captured. Clean lines.");
    } else {
      state.mission.message = `${left.length} target${left.length === 1 ? "" : "s"} left.`;
      setBanner("");
      render();
    }
    return;
  }

  if (level.type === "escape-check") {
    const next = applyMove(state.position, move);
    if (inCheck(next, "w")) {
      state.mission.moves -= 1;
      failMove("The king is still in check. Choose a safe square.");
      return;
    }
    state.position = next;
    sfx.move();
    finishMission(starsForMission(), "Safe. The king stepped out of check.");
    return;
  }

  if (level.type === "mate-in-1") {
    const next = applyMove(state.position, move);
    const status = gameStatus(next);
    state.position = next;
    move.capture ? sfx.capture() : sfx.move();
    if (status.key === "checkmate") {
      finishMission(starsForMission(), "Checkmate. The king has no escape.");
    } else if (status.check) {
      failMove("That is check, but the king can still escape. Reset and look for mate.");
    } else {
      failMove("That move does not even give check. Reset and try a forcing move.");
    }
  }
}

function tryMissionMove(from, to) {
  const moves = heroMoves().filter((m) => m.from === from && m.to === to);
  if (!moves.length) {
    sfx.bad();
    return;
  }
  const promo = moves.find((m) => m.promotion === "q") || moves[0];
  if (moves.some((m) => m.promotion)) {
    askPromotion(from, to, (choice) => {
      const move = moves.find((m) => m.promotion === choice) || promo;
      applyHeroMove(move);
    });
    return;
  }
  applyHeroMove(promo);
}

function playGameMove(move) {
  const san = moveToSan(state.position, move);
  state.game.history.push({ pos: clonePosition(state.position), move, san });
  state.game.sans.push(san);
  state.position = applyMove(state.position, move);
  state.lastMove = move;
  state.selected = -1;
  state.legal = [];
  move.capture ? sfx.capture() : sfx.move();
  updateGameBanner();
  render();
  maybeBotMove();
}

function updateGameBanner() {
  const status = gameStatus(state.position);
  if (status.key === "checkmate") {
    const winner = status.winner === "w" ? "White" : "Black";
    setBanner(`Checkmate. ${winner} wins.`, "mate");
    sfx.win();
  } else if (status.key === "stalemate") {
    setBanner("Stalemate. The game is a draw.");
  } else if (status.key === "check") {
    setBanner(`${state.position.turn === "w" ? "White" : "Black"} is in check.`, "check");
  } else {
    setBanner(`${state.position.turn === "w" ? "White" : "Black"} to move.`);
  }
}

function maybeBotMove() {
  if (!state.game.vsBot) return;
  const status = gameStatus(state.position);
  if (status.key === "checkmate" || status.key === "stalemate") return;
  if (state.position.turn !== "b") return;
  window.setTimeout(() => {
    if (state.mode !== "game" || !state.game.vsBot || state.position.turn !== "b") return;
    const move = pickBeginnerMove(state.position);
    if (move) playGameMove(move);
  }, 420);
}

function undoGame() {
  if (!state.game.history.length) return;
  const steps = state.game.vsBot && state.game.history.length >= 2 && state.position.turn === "w" ? 2 : 1;
  for (let i = 0; i < steps; i++) {
    const last = state.game.history.pop();
    state.game.sans.pop();
    if (last) state.position = last.pos;
  }
  state.lastMove = state.game.history.length ? state.game.history[state.game.history.length - 1].move : null;
  state.selected = -1;
  state.legal = [];
  updateGameBanner();
  sfx.click();
  render();
}

function askPromotion(from, to, done) {
  state.pendingPromo = { from, to, done };
  promoRow.innerHTML = "";
  for (const type of ["q", "r", "b", "n"]) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.innerHTML = pieceSvg(type, state.position.turn);
    btn.setAttribute("aria-label", pieceName(type));
    btn.addEventListener("click", () => {
      promoOverlay.hidden = true;
      const pending = state.pendingPromo;
      state.pendingPromo = null;
      pending.done(type);
    });
    promoRow.appendChild(btn);
  }
  promoOverlay.hidden = false;
}

function onSquare(sq) {
  ensureAudio();
  if (state.pendingPromo) return;

  if (state.mode === "london") {
    londonUi.onSquare(sq);
    return;
  }

  if (state.mode === "lab") {
    state.lab.square = sq;
    sfx.click();
    render();
    return;
  }

  if (state.mode === "missions") {
    const level = currentLevel();
    if (state.mission.done) return;
    if (level.type === "coordinates") {
      onCoordinateClick(sq);
      return;
    }
    const piece = state.position.board[sq];
    if (state.selected < 0) {
      const canPick = heroMoves().some((m) => m.from === sq);
      if (canPick) {
        selectSquare(sq);
        sfx.click();
        render();
      }
      return;
    }
    if (sq === state.selected) {
      state.selected = -1;
      state.legal = [];
      render();
      return;
    }
    if (heroMoves().some((m) => m.from === state.selected && m.to === sq)) {
      tryMissionMove(state.selected, sq);
      return;
    }
    if (heroMoves().some((m) => m.from === sq)) {
      selectSquare(sq);
      sfx.click();
      render();
      return;
    }
    sfx.bad();
    return;
  }

  if (state.mode === "game") {
    const status = gameStatus(state.position);
    if (status.key === "checkmate" || status.key === "stalemate") return;
    if (state.game.vsBot && state.position.turn === "b") return;
    const piece = state.position.board[sq];
    if (state.selected < 0) {
      if (piece && piece.color === state.position.turn) {
        selectSquare(sq);
        sfx.click();
        render();
      }
      return;
    }
    if (sq === state.selected) {
      state.selected = -1;
      state.legal = [];
      render();
      return;
    }
    const move = findMove(state.position, state.selected, sq);
    if (move) {
      const promos = legalMovesFrom(state.position, state.selected).filter((m) => m.to === sq && m.promotion);
      if (promos.length) {
        askPromotion(state.selected, sq, (choice) => {
          const chosen = findMove(state.position, state.selected, sq, choice);
          if (chosen) playGameMove(chosen);
        });
        return;
      }
      playGameMove(move);
      return;
    }
    if (piece && piece.color === state.position.turn) {
      selectSquare(sq);
      sfx.click();
      render();
      return;
    }
    sfx.bad();
  }
}

function showHint() {
  const level = currentLevel();
  state.mission.hintUsed = true;
  state.hintSquares = [];
  if (level.type === "coordinates") {
    const need = level.targets[state.mission.found.length];
    if (need) state.hintSquares = [parseSquare(need)];
  } else if (level.type === "knight-hop") {
    state.hintSquares = heroMoves().map((m) => m.to);
  } else if (level.type === "escape-check") {
    state.hintSquares = generateLegalMoves(state.position)
      .filter((m) => !inCheck(applyMove(state.position, m), "w"))
      .map((m) => m.to);
  } else if (level.type === "mate-in-1") {
    state.hintSquares = generateLegalMoves(state.position)
      .filter((m) => gameStatus(applyMove(state.position, m)).key === "checkmate")
      .flatMap((m) => [m.from, m.to]);
  } else if (level.type === "slider-hunt") {
    state.hintSquares = level.targets
      .map(parseSquare)
      .filter((sq) => state.position.board[sq] && state.position.board[sq].color === "b");
  }
  state.mission.message = level.hint;
  setBanner(level.hint);
  sfx.click();
  render();
}

function renderBoard() {
  const pos = state.mode === "lab" ? labPosition() : state.position;
  const attacks = new Set();
  if (state.mode === "lab" && state.lab.showAttacks && state.lab.square >= 0) {
    for (const sq of labControlSquares(pos, state.lab.square)) attacks.add(sq);
  }
  const legalTo = new Set(state.legal.map((m) => m.to));
  const captures = new Set(state.legal.filter((m) => m.capture || pos.board[m.to]).map((m) => m.to));
  const stars = new Set();
  if (state.mode === "missions" && currentLevel().type === "knight-hop") {
    for (const name of currentLevel().stars || []) {
      if (!state.mission.collected.includes(name)) stars.add(parseSquare(name));
    }
    if (currentLevel().goal) stars.add(parseSquare(currentLevel().goal));
  }
  const found = new Set((state.mission?.found || []).map(parseSquare));
  const checkSq = (state.mode === "game" || (state.mode === "missions" && ["escape-check", "mate-in-1"].includes(currentLevel().type)))
    ? (inCheck(pos, pos.turn) ? findKing(pos, pos.turn) : (inCheck(pos, "w") ? findKing(pos, "w") : (inCheck(pos, "b") ? findKing(pos, "b") : -1)))
    : -1;

  for (const btn of boardEl.children) {
    const sq = Number(btn.dataset.sq);
    const piece = pos.board[sq];
    btn.className = "square " + squareColor(sq);
    if (sq === state.selected) btn.classList.add("selected");
    if (state.lastMove && (sq === state.lastMove.from || sq === state.lastMove.to)) btn.classList.add("last");
    if (sq === checkSq) btn.classList.add("check");
    if (state.hintSquares.includes(sq)) btn.classList.add("hint");
    if (attacks.has(sq)) btn.classList.add("attack");
    if (stars.has(sq) && !piece) btn.classList.add("star");
    if (found.has(sq)) btn.classList.add("target-ok");

    const showMini = state.mode === "lab" && state.lab.showCoords;
    const label = algebraic(sq);
    btn.setAttribute("aria-label", piece ? `${label}, ${pieceLabel(piece)}` : `${label}, empty`);
    btn.innerHTML = "";
    if (piece) {
      const wrap = document.createElement("span");
      wrap.className = "piece";
      wrap.innerHTML = pieceSvg(piece.type, piece.color);
      btn.appendChild(wrap);
    }
    if (legalTo.has(sq)) {
      const mark = document.createElement("span");
      mark.className = captures.has(sq) || piece ? "ring" : "dot";
      btn.appendChild(mark);
    }
    if (showMini) {
      const mini = document.createElement("span");
      mini.className = "coord-mini";
      mini.textContent = label;
      btn.appendChild(mini);
    }
  }
}

function renderMissionsPanel() {
  const level = currentLevel();
  const done = completedCount();
  panelEl.innerHTML = `
    <p class="kicker">${level.unit}</p>
    <h2>${level.title}</h2>
    <p class="prompt">${level.prompt}</p>
    <div class="progress" aria-hidden="true"><span style="width:${(done / LEVELS.length) * 100}%"></span></div>
    <p class="muted">${done} / ${LEVELS.length} missions cleared</p>
    <div class="level-list" id="levelList"></div>
    <div class="row">
      <button class="btn primary" type="button" id="hintBtn">Hint</button>
      <button class="btn" type="button" id="resetBtn">Reset</button>
      <button class="btn" type="button" id="nextBtn" ${state.mission.done && state.missionIndex < LEVELS.length - 1 ? "" : "disabled"}>Next mission</button>
    </div>
    <p class="status-line">${state.mission.message || "Tap a square or piece to begin."}</p>
  `;
  const list = panelEl.querySelector("#levelList");
  LEVELS.forEach((lv, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "level-btn" + (i === state.missionIndex ? " active" : "");
    btn.innerHTML = `<span>${i + 1}. ${lv.title}</span><span class="stars">${starText(state.stars[lv.id] || 0)}</span>`;
    btn.addEventListener("click", () => {
      state.missionIndex = i;
      resetMission();
      sfx.click();
      render();
    });
    list.appendChild(btn);
  });
  panelEl.querySelector("#hintBtn").addEventListener("click", showHint);
  panelEl.querySelector("#resetBtn").addEventListener("click", () => {
    resetMission();
    sfx.click();
    render();
  });
  panelEl.querySelector("#nextBtn").addEventListener("click", () => {
    if (state.missionIndex < LEVELS.length - 1) {
      state.missionIndex += 1;
      resetMission();
      render();
    }
  });
}

function renderLabPanel() {
  const sqName = state.lab.square >= 0 ? algebraic(state.lab.square) : "—";
  const attacks = state.lab.square >= 0 ? labControlSquares(labPosition(), state.lab.square) : [];
  panelEl.innerHTML = `
    <p class="kicker">Sandbox</p>
    <h2>Piece Lab</h2>
    <p class="prompt">Pick a piece, tap a square, and watch every square it controls.</p>
    <p class="muted">Color</p>
    <div class="row">
      <button class="chip" type="button" data-color="w" aria-pressed="${state.lab.color === "w"}">White</button>
      <button class="chip" type="button" data-color="b" aria-pressed="${state.lab.color === "b"}">Black</button>
    </div>
    <p class="muted">Piece</p>
    <div class="piece-picks" id="piecePicks"></div>
    <div class="row">
      <button class="chip" type="button" id="attackToggle" aria-pressed="${state.lab.showAttacks}">Show attack lines</button>
      <button class="chip" type="button" id="coordToggle" aria-pressed="${state.lab.showCoords}">Coordinates</button>
    </div>
    <div class="rule-box">
      <strong>${pieceName(state.lab.type)} on ${sqName}</strong>
      <p>${PIECE_RULES[state.lab.type]}</p>
      <p>Controls ${attacks.length} square${attacks.length === 1 ? "" : "s"}: ${attacks.map(algebraic).join(", ") || "none"}.</p>
    </div>
  `;
  const picks = panelEl.querySelector("#piecePicks");
  for (const type of ["k", "q", "r", "b", "n", "p"]) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip";
    btn.setAttribute("aria-pressed", String(state.lab.type === type));
    btn.innerHTML = `<span class="mini">${pieceSvg(type, state.lab.color)}</span> ${pieceName(type)}`;
    btn.addEventListener("click", () => {
      state.lab.type = type;
      sfx.click();
      render();
    });
    picks.appendChild(btn);
  }
  panelEl.querySelectorAll("[data-color]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.lab.color = btn.dataset.color;
      sfx.click();
      render();
    });
  });
  panelEl.querySelector("#attackToggle").addEventListener("click", () => {
    state.lab.showAttacks = !state.lab.showAttacks;
    render();
  });
  panelEl.querySelector("#coordToggle").addEventListener("click", () => {
    state.lab.showCoords = !state.lab.showCoords;
    render();
  });
}

function renderGamePanel() {
  const rows = [];
  for (let i = 0; i < state.game.sans.length; i += 2) {
    rows.push(`<li><span class="n">${i / 2 + 1}.</span><span>${state.game.sans[i] || ""}</span><span>${state.game.sans[i + 1] || ""}</span></li>`);
  }
  panelEl.innerHTML = `
    <p class="kicker">Play</p>
    <h2>Quick Game</h2>
    <p class="prompt">Play both sides on this device, or face a beginner bot that grabs captures when it can.</p>
    <div class="row">
      <button class="chip" type="button" id="hotseatBtn" aria-pressed="${!state.game.vsBot}">2 players</button>
      <button class="chip" type="button" id="botBtn" aria-pressed="${state.game.vsBot}">Beginner bot</button>
    </div>
    <div class="row">
      <button class="btn primary" type="button" id="newGameBtn">New game</button>
      <button class="btn" type="button" id="undoBtn" ${state.game.history.length ? "" : "disabled"}>Undo</button>
    </div>
    <ol class="move-list">${rows.join("") || "<li><span class='n'></span><span>No moves yet.</span><span></span></li>"}</ol>
  `;
  panelEl.querySelector("#hotseatBtn").addEventListener("click", () => {
    state.game.vsBot = false;
    startGame();
    render();
  });
  panelEl.querySelector("#botBtn").addEventListener("click", () => {
    state.game.vsBot = true;
    startGame();
    render();
  });
  panelEl.querySelector("#newGameBtn").addEventListener("click", () => {
    startGame();
    sfx.click();
    render();
  });
  panelEl.querySelector("#undoBtn").addEventListener("click", undoGame);
}

function renderPanel() {
  if (state.mode === "missions") renderMissionsPanel();
  else if (state.mode === "lab") renderLabPanel();
  else if (state.mode === "london") londonUi.renderPanel();
  else renderGamePanel();
}

function applyChrome() {
  document.body.classList.toggle("theme-green", state.theme === "green");
  document.body.classList.toggle("theme-wood", state.theme !== "green");
  themeBtn.textContent = state.theme === "green" ? "Board: Green" : "Board: Wood";
  muteBtn.textContent = state.muted ? "Sound off" : "Sound on";
  muteBtn.setAttribute("aria-pressed", String(state.muted));
  document.querySelectorAll(".tab").forEach((tab) => {
    tab.setAttribute("aria-selected", String(tab.dataset.mode === state.mode));
  });
}

function render() {
  applyChrome();
  renderBoard();
  renderPanel();
  londonUi.afterRender();
}

function setMode(mode) {
  if (state.mode === "london" && mode !== "london") londonUi.leave();
  state.mode = mode;
  state.selected = -1;
  state.legal = [];
  state.hintSquares = [];
  state.lastMove = null;
  if (mode === "missions") {
    resetMission();
  } else if (mode === "lab") {
    setBanner("");
    state.position = labPosition();
  } else if (mode === "london") {
    londonUi.enter();
  } else {
    startGame();
  }
  sfx.click();
  render();
}

themeBtn.addEventListener("click", () => {
  state.theme = state.theme === "wood" ? "green" : "wood";
  saveStore();
  applyChrome();
  sfx.click();
});

muteBtn.addEventListener("click", () => {
  state.muted = !state.muted;
  saveStore();
  applyChrome();
  if (!state.muted) sfx.click();
});

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => setMode(tab.dataset.mode));
});

document.addEventListener("keydown", (event) => {
  londonUi.handleKey(event);
});

window.addEventListener("hashchange", () => {
  if (location.hash.startsWith("#london") && state.mode !== "london") setMode("london");
});

const londonUi = createLondonController({
  state,
  panelEl,
  boardEl,
  ranksEl,
  filesEl,
  arrowsEl,
  controlsEl: londonControls,
  sfx,
  setBanner,
  render,
  askPromotion,
});

buildBoardChrome();
if (location.hash.startsWith("#london")) {
  state.mode = "london";
  londonUi.enter(true);
} else {
  resetMission();
}
render();
