import {
  FILES,
  algebraic,
  parseSquare,
  fileOf,
  rankOf,
  sqIndex,
  legalMovesFrom,
  findMove,
  moveToSan,
  inCheck,
  findKing,
} from "./engine.js";
import { replaySans } from "./san.js";
import {
  LONDON_LINES,
  LONDON_MOTIFS,
  LONDON_GAMES,
  findLondonStudy,
} from "./london.js";

const SUBTABS = [
  { id: "lines", label: "Main Lines", items: LONDON_LINES },
  { id: "motifs", label: "Middlegame", items: LONDON_MOTIFS },
  { id: "games", label: "Master Games", items: LONDON_GAMES },
];

export function createLondonController(ctx) {
  const {
    state,
    panelEl,
    boardEl,
    ranksEl,
    filesEl,
    arrowsEl,
    controlsEl,
    sfx,
    setBanner,
    render,
    askPromotion,
  } = ctx;

  const london = {
    subtab: "lines",
    itemId: LONDON_LINES[0].id,
    ply: 0,
    flipped: false,
    practice: false,
    practiceMsg: "",
    practiceKind: "",
    history: [],
    autoTimer: 0,
  };
  state.london = london;

  function itemsFor(subtab = london.subtab) {
    return SUBTABS.find((tab) => tab.id === subtab)?.items || LONDON_LINES;
  }

  function currentStudy() {
    return findLondonStudy(london.itemId);
  }

  function loadStudy(id, ply = 0) {
    const study = findLondonStudy(id);
    london.itemId = study.id;
    london.history = replaySans(study.moves, study.startFen || null);
    london.ply = Math.max(0, Math.min(ply, london.history.length - 1));
    london.practiceMsg = "";
    london.practiceKind = "";
    applyPly();
  }

  function applyPly() {
    const frame = london.history[london.ply];
    state.position = frame.pos;
    state.lastMove = frame.move;
    state.selected = -1;
    state.legal = [];
    state.hintSquares = [];
    const study = currentStudy();
    const comment = study.comments[london.ply] || study.summary;
    if (london.practice) {
      setBanner(practicePrompt(), london.practiceKind === "bad" ? "bad" : "");
    } else if (inCheck(state.position, state.position.turn)) {
      setBanner(`${state.position.turn === "w" ? "White" : "Black"} is in check.`, "check");
    } else {
      setBanner(comment);
    }
  }

  function practicePrompt() {
    if (london.ply >= london.history.length - 1) return "Line complete. You found every White key move.";
    if (state.position.turn === "w") return "Your move as White. Find the key London move.";
    return "Black replies automatically. Watch the idea, then find White's next move.";
  }

  function expectedMove() {
    const next = london.history[london.ply + 1];
    return next ? next.move : null;
  }

  function goTo(ply) {
    london.ply = Math.max(0, Math.min(ply, london.history.length - 1));
    applyPly();
    if (london.practice) maybeAutoBlack();
    render();
  }

  function orientBoard() {
    const ranks = london.flipped ? [1, 2, 3, 4, 5, 6, 7, 8] : [8, 7, 6, 5, 4, 3, 2, 1];
    const files = london.flipped ? [...FILES].reverse() : [...FILES];
    ranksEl.innerHTML = ranks.map((rank) => `<div>${rank}</div>`).join("");
    filesEl.innerHTML = files.map((file) => `<div>${file}</div>`).join("");
    const bySq = new Map([...boardEl.children].map((btn) => [Number(btn.dataset.sq), btn]));
    const orderRanks = london.flipped ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];
    const orderFiles = london.flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
    for (const rank of orderRanks) {
      for (const file of orderFiles) {
        boardEl.appendChild(bySq.get(sqIndex(file, rank)));
      }
    }
  }

  function restoreBoard() {
    london.flipped = false;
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
    const bySq = new Map([...boardEl.children].map((btn) => [Number(btn.dataset.sq), btn]));
    for (let rank = 7; rank >= 0; rank--) {
      for (let file = 0; file < 8; file++) {
        boardEl.appendChild(bySq.get(sqIndex(file, rank)));
      }
    }
    arrowsEl.innerHTML = "";
    controlsEl.hidden = true;
  }

  function visualPoint(sq) {
    const file = fileOf(sq);
    const rank = rankOf(sq);
    const visFile = london.flipped ? 7 - file : file;
    const visRankFromTop = london.flipped ? rank : 7 - rank;
    return { x: visFile + 0.5, y: visRankFromTop + 0.5 };
  }

  function drawArrows() {
    const study = currentStudy();
    const mark = study.highlights?.[london.ply] || {};
    const arrows = mark.arrows || [];
    const ns = "http://www.w3.org/2000/svg";
    arrowsEl.innerHTML = "";
    const defs = document.createElementNS(ns, "defs");
    defs.innerHTML = `
      <marker id="arrow-gold" markerWidth="4" markerHeight="4" refX="3.2" refY="2" orient="auto">
        <path d="M0,0 L4,2 L0,4 z" fill="#e8b84a"></path>
      </marker>
      <marker id="arrow-red" markerWidth="4" markerHeight="4" refX="3.2" refY="2" orient="auto">
        <path d="M0,0 L4,2 L0,4 z" fill="#ff6b6b"></path>
      </marker>
    `;
    arrowsEl.appendChild(defs);
    arrows.forEach((arrow, i) => {
      const from = visualPoint(parseSquare(arrow.from));
      const to = visualPoint(parseSquare(arrow.to));
      const line = document.createElementNS(ns, "line");
      line.setAttribute("x1", String(from.x));
      line.setAttribute("y1", String(from.y));
      line.setAttribute("x2", String(to.x));
      line.setAttribute("y2", String(to.y));
      line.setAttribute("stroke", i % 2 ? "#ff8a4c" : "#e8b84a");
      line.setAttribute("stroke-width", "0.16");
      line.setAttribute("stroke-linecap", "round");
      line.setAttribute("marker-end", i % 2 ? "url(#arrow-red)" : "url(#arrow-gold)");
      line.setAttribute("opacity", "0.92");
      arrowsEl.appendChild(line);
    });
  }

  function keySquares() {
    const study = currentStudy();
    return new Set((study.highlights?.[london.ply]?.squares || []).map(parseSquare));
  }

  function maybeAutoBlack() {
    window.clearTimeout(london.autoTimer);
    if (!london.practice || state.mode !== "london") return;
    if (london.ply >= london.history.length - 1) {
      london.practiceMsg = "Drill complete. Reset or pick another line.";
      london.practiceKind = "ok";
      sfx.win();
      render();
      return;
    }
    if (state.position.turn !== "b") return;
    london.autoTimer = window.setTimeout(() => {
      if (!london.practice || state.mode !== "london" || state.position.turn !== "b") return;
      london.ply += 1;
      applyPly();
      sfx.move();
      render();
      maybeAutoBlack();
    }, 420);
  }

  function startPractice() {
    london.practice = true;
    london.ply = 0;
    london.practiceMsg = "Play White's key moves. Black will answer from the study line.";
    london.practiceKind = "";
    applyPly();
    maybeAutoBlack();
    render();
  }

  function stopPractice() {
    london.practice = false;
    london.practiceMsg = "";
    london.practiceKind = "";
    window.clearTimeout(london.autoTimer);
    applyPly();
    render();
  }

  function tryPracticeMove(move) {
    const want = expectedMove();
    if (!want) return;
    const played = moveToSan(state.position, move);
    const expectedSan = london.history[london.ply + 1].san;
    if (move.from === want.from && move.to === want.to && (move.promotion || null) === (want.promotion || null)) {
      london.ply += 1;
      london.practiceMsg = `Yes, ${expectedSan}.`;
      london.practiceKind = "ok";
      applyPly();
      move.capture ? sfx.capture() : sfx.move();
      render();
      maybeAutoBlack();
      return;
    }
    london.practiceMsg = `${played} is legal, but the study move is ${expectedSan}.`;
    london.practiceKind = "bad";
    sfx.bad();
    setBanner(london.practiceMsg, "bad");
    render();
  }

  function onSquare(sq) {
    if (!london.practice) {
      sfx.click();
      return;
    }
    if (london.ply >= london.history.length - 1) return;
    if (state.position.turn !== "w") return;
    const piece = state.position.board[sq];
    if (state.selected < 0) {
      if (piece && piece.color === "w") {
        state.selected = sq;
        state.legal = legalMovesFrom(state.position, sq);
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
          if (chosen) tryPracticeMove(chosen);
        });
        return;
      }
      tryPracticeMove(move);
      return;
    }
    if (piece && piece.color === "w") {
      state.selected = sq;
      state.legal = legalMovesFrom(state.position, sq);
      sfx.click();
      render();
      return;
    }
    sfx.bad();
  }

  function showHint() {
    if (!london.practice || state.position.turn !== "w") return;
    const want = expectedMove();
    if (!want) return;
    state.hintSquares = [want.from, want.to];
    london.practiceMsg = `Hint: look at ${algebraic(want.from)} to ${algebraic(want.to)}.`;
    london.practiceKind = "";
    setBanner(london.practiceMsg);
    sfx.click();
    render();
  }

  function moveListHtml(study) {
    const rows = [];
    for (let i = 0; i < study.moves.length; i += 2) {
      const whitePly = i + 1;
      const blackPly = i + 2;
      const whiteSan = london.history[whitePly]?.san || study.moves[i];
      const blackSan = london.history[blackPly]?.san || study.moves[i + 1] || "";
      rows.push(`<li>
        <span class="n">${i / 2 + 1}.</span>
        <button type="button" data-ply="${whitePly}" class="${london.ply === whitePly ? "active" : ""}">${whiteSan}</button>
        ${blackSan ? `<button type="button" data-ply="${blackPly}" class="${london.ply === blackPly ? "active" : ""}">${blackSan}</button>` : "<span></span>"}
      </li>`);
    }
    return `<ol class="london-moves">${rows.join("")}</ol>`;
  }

  function renderPanel() {
    const study = currentStudy();
    const items = itemsFor();
    const comment = study.comments[london.ply] || study.summary;
    const meta = study.meta
      ? `<p class="meta-line">${study.meta.white} vs ${study.meta.black} · ${study.meta.event} · ${study.meta.site} ${study.meta.year} · ${study.meta.result}</p>`
      : "";
    const cards = study.cards
      ? `<div class="card-grid">
          <div class="rule-box"><strong>When to use</strong><p>${study.cards.when}</p></div>
          <div class="rule-box"><strong>Signals</strong><p>${study.cards.signals}</p></div>
          <div class="rule-box"><strong>Plan</strong><p>${study.cards.plan}</p></div>
        </div>`
      : "";
    const checklist = study.checklist
      ? `<div class="idea-box"><strong>Greek Gift checklist</strong><ul class="check-list">${study.checklist.map((item) => `<li>${item}</li>`).join("")}</ul></div>`
      : "";
    const ideas = study.ideas
      ? `<div class="idea-box"><strong>Key ideas</strong><ul>${study.ideas.map((item) => `<li>${item}</li>`).join("")}</ul></div>`
      : "";
    const traps = study.traps
      ? `<div class="idea-box"><strong>Common traps</strong><ul>${study.traps.map((item) => `<li>${item}</li>`).join("")}</ul></div>`
      : "";

    panelEl.innerHTML = `
      <p class="kicker">London System</p>
      <h2>${study.title}</h2>
      ${meta}
      <div class="subtabs" id="londonSubtabs">
        ${SUBTABS.map((tab) => `<button class="chip" type="button" data-subtab="${tab.id}" aria-pressed="${london.subtab === tab.id}">${tab.label}</button>`).join("")}
      </div>
      <p class="prompt">${study.summary}</p>
      ${cards}
      ${checklist}
      <div class="study-list" id="studyList"></div>
      <div class="comment-box">${comment}</div>
      ${ideas}
      ${traps}
      ${moveListHtml(study)}
      <p class="practice-msg ${london.practiceKind}">${london.practice ? (london.practiceMsg || practicePrompt()) : "Use the arrows or click a move to study the line."}</p>
    `;

    panelEl.querySelectorAll("[data-subtab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        london.subtab = btn.dataset.subtab;
        const first = itemsFor()[0];
        london.practice = false;
        loadStudy(first.id, 0);
        writeHash();
        sfx.click();
        render();
      });
    });

    const list = panelEl.querySelector("#studyList");
    items.forEach((item) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "study-btn" + (item.id === study.id ? " active" : "");
      btn.innerHTML = `<span>${item.title}</span><small>${item.group}</small>`;
      btn.addEventListener("click", () => {
        london.practice = false;
        loadStudy(item.id, 0);
        sfx.click();
        render();
      });
      list.appendChild(btn);
    });

    panelEl.querySelectorAll("[data-ply]").forEach((btn) => {
      btn.addEventListener("click", () => {
        london.practice = false;
        goTo(Number(btn.dataset.ply));
        sfx.click();
      });
    });
  }

  function writeHash() {
    const next = `#london/${london.subtab}`;
    if (location.hash !== next) history.replaceState(null, "", next);
  }

  function enter(fromHash = false) {
    controlsEl.hidden = false;
    if (!fromHash) writeHash();
    const hash = location.hash.replace(/^#/, "");
    const parts = hash.split("/");
    if (parts[0] === "london" && parts[1] && SUBTABS.some((tab) => tab.id === parts[1])) {
      london.subtab = parts[1];
    }
    const first = itemsFor()[0];
    if (!itemsFor().some((item) => item.id === london.itemId)) london.itemId = first.id;
    loadStudy(london.itemId, london.ply);
    orientBoard();
    syncControls();
  }

  function leave() {
    window.clearTimeout(london.autoTimer);
    london.practice = false;
    restoreBoard();
    if (location.hash.startsWith("#london")) history.replaceState(null, "", location.pathname + location.search);
  }

  function syncControls() {
    controlsEl.hidden = state.mode !== "london";
    const practiceBtn = document.getElementById("lonPractice");
    const hintBtn = document.getElementById("lonHint");
    if (practiceBtn) practiceBtn.setAttribute("aria-pressed", String(london.practice));
    if (hintBtn) hintBtn.hidden = !london.practice;
  }

  function afterRender() {
    if (state.mode !== "london") {
      arrowsEl.innerHTML = "";
      controlsEl.hidden = true;
      return;
    }
    orientBoard();
    drawArrows();
    syncControls();
    const keys = keySquares();
    for (const btn of boardEl.children) {
      const sq = Number(btn.dataset.sq);
      if (keys.has(sq)) btn.classList.add("key");
    }
    const checkSq = inCheck(state.position, state.position.turn)
      ? findKing(state.position, state.position.turn)
      : -1;
    if (checkSq >= 0) {
      const btn = [...boardEl.children].find((el) => Number(el.dataset.sq) === checkSq);
      if (btn) btn.classList.add("check");
    }
  }

  function bindControls() {
    document.getElementById("lonFirst").addEventListener("click", () => { london.practice = false; goTo(0); sfx.click(); });
    document.getElementById("lonPrev").addEventListener("click", () => { london.practice = false; goTo(london.ply - 1); sfx.click(); });
    document.getElementById("lonNext").addEventListener("click", () => { london.practice = false; goTo(london.ply + 1); sfx.click(); });
    document.getElementById("lonLast").addEventListener("click", () => { london.practice = false; goTo(london.history.length - 1); sfx.click(); });
    document.getElementById("lonFlip").addEventListener("click", () => {
      london.flipped = !london.flipped;
      sfx.click();
      render();
    });
    document.getElementById("lonPractice").addEventListener("click", () => {
      if (london.practice) stopPractice();
      else startPractice();
      sfx.click();
    });
    document.getElementById("lonHint").addEventListener("click", showHint);
  }

  function handleKey(event) {
    if (state.mode !== "london") return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      london.practice = false;
      goTo(london.ply - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      london.practice = false;
      goTo(london.ply + 1);
    }
  }

  bindControls();

  return {
    london,
    enter,
    leave,
    renderPanel,
    onSquare,
    afterRender,
    handleKey,
    keySquares,
  };
}
