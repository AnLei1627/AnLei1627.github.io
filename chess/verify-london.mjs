/**
 * Replay every London System line, motif, and master game through engine.js.
 * Usage: node chess/verify-london.mjs
 */
import { replaySans } from "./san.js";
import { allLondonStudies, LONDON_LINES, LONDON_MOTIFS, LONDON_GAMES } from "./london.js";

const studies = allLondonStudies();
let illegal = 0;
let parseErrors = 0;
let commentErrors = 0;

console.log(`Lines: ${LONDON_LINES.length}`);
console.log(`Motifs: ${LONDON_MOTIFS.length}`);
console.log(`Games: ${LONDON_GAMES.length}`);
console.log(`Total studies: ${studies.length}`);

for (const item of studies) {
  if (!Array.isArray(item.moves) || !item.moves.length) {
    parseErrors += 1;
    console.error(`PARSE ${item.id}: missing moves`);
    continue;
  }
  if (!Array.isArray(item.comments) || item.comments.length !== item.moves.length + 1) {
    commentErrors += 1;
    console.error(`COMMENT ${item.id}: expected ${item.moves.length + 1} comments, got ${item.comments?.length}`);
  }
  try {
    const history = replaySans(item.moves, item.startFen || null);
    const last = history.at(-1);
    console.log(`OK  ${item.id}  ${item.moves.length} plies  last=${last.san}`);
  } catch (err) {
    illegal += 1;
    console.error(`ILLEGAL ${item.id}: ${err.message}`);
  }
}

console.log("---");
console.log(`illegal moves: ${illegal}`);
console.log(`parse errors: ${parseErrors}`);
console.log(`comment errors: ${commentErrors}`);

if (illegal || parseErrors || commentErrors) {
  process.exit(1);
}

console.log("All London studies replayed with 100% legal moves.");
