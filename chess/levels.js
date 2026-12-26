/**
 * Beginner missions. Add a new level by copying one object and changing a few fields.
 *
 * Types:
 *   coordinates  — click the named squares (targets: ["e4", "b7"])
 *   knight-hop   — move the knight; collect every star square, then finish on goal if set
 *   slider-hunt  — move the bishop or rook and capture every target piece
 *   escape-check — move the king onto any safe square
 *   mate-in-1    — play the mating move
 *
 * Optional: fen, hint, avoidAttacked, maxMoves, goal
 */
export const LEVELS = [
  {
    id: "radar-e4",
    type: "coordinates",
    title: "Find e4",
    unit: "Coordinate Radar",
    prompt: "Files run a–h from left to right. Ranks run 1–8 from White’s side up. Tap e4.",
    hint: "e is the 5th file. 4 is the 4th rank from the bottom. They meet near the center.",
    targets: ["e4"],
  },
  {
    id: "radar-sweep",
    type: "coordinates",
    title: "Radar sweep",
    unit: "Coordinate Radar",
    prompt: "Find each square in order: b7, then f3, then a8, then h2.",
    hint: "b is the 2nd file. Rank 7 is near the top. f3 is the 6th file, 3rd rank.",
    targets: ["b7", "f3", "a8", "h2"],
  },
  {
    id: "knight-f3",
    type: "knight-hop",
    title: "Knight to f3",
    unit: "Knight Hop",
    prompt: "The knight jumps in an L: two squares, then one to the side. Hop from g1 to f3.",
    hint: "From g1 the knight can land on e2, f3, or h3. f3 is the classic developing square.",
    fen: "8/8/8/8/8/8/8/6N1 w - - 0 1",
    start: "g1",
    goal: "f3",
    stars: [],
  },
  {
    id: "knight-stars",
    type: "knight-hop",
    title: "Collect the stars",
    unit: "Knight Hop",
    prompt: "Land on every gold star. Plan the L-jumps so you waste as few hops as you can.",
    hint: "From d4 the knight reaches c6, e6, and many other squares. Visit every star.",
    fen: "8/8/8/8/3N4/8/8/8 w - - 0 1",
    start: "d4",
    stars: ["c6", "e6", "b5"],
  },
  {
    id: "bishop-hunt",
    type: "slider-hunt",
    title: "Bishop diagonals",
    unit: "Bishop & Rook Lines",
    prompt: "The bishop stays on one color and slides on diagonals. Capture every black pawn. Your own pawn on b2 blocks the path to a3.",
    hint: "The pawn on b2 is in the way. Capture e3 first, then swing around to a3.",
    fen: "8/8/8/6p1/8/p3p3/1P6/2B5 w - - 0 1",
    piece: "b",
    targets: ["a3", "e3", "g5"],
  },
  {
    id: "rook-runway",
    type: "slider-hunt",
    title: "Rook runway",
    unit: "Bishop & Rook Lines",
    prompt: "The rook slides on ranks and files. Capture every target. Do not land on a square the black bishop still attacks.",
    hint: "The bishop on b5 guards d7. Capture the bishop first, then collect the pawns.",
    fen: "8/3p3p/8/1b6/8/8/8/3R4 w - - 0 1",
    piece: "r",
    targets: ["b5", "d7", "h7"],
    avoidAttacked: true,
  },
  {
    id: "escape-check",
    type: "escape-check",
    title: "Step out of check",
    unit: "Escape Check",
    prompt: "The black rook on e8 is checking your king. Move the king to any safe square.",
    hint: "The king cannot stay on the e-file. Try d1, d2, f1, or f2 — pick a square the rook does not attack.",
    fen: "4r1k1/8/8/8/8/8/8/4K3 w - - 0 1",
  },
  {
    id: "mate-back-rank",
    type: "mate-in-1",
    title: "Back-rank mate",
    unit: "Checkmate in 1",
    prompt: "Black’s king is trapped by its own pawns. Checkmate in one move.",
    hint: "Slide the rook all the way to the 8th rank. The king has nowhere to run.",
    fen: "6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1",
  },
  {
    id: "mate-queen-king",
    type: "mate-in-1",
    title: "Queen and king",
    unit: "Checkmate in 1",
    prompt: "Use the queen and king together. Checkmate in one move.",
    hint: "Bring the queen next to the black king, on a square your king protects.",
    fen: "7k/8/5K2/8/8/8/8/6Q1 w - - 0 1",
  },
  {
    id: "mate-scholar",
    type: "mate-in-1",
    title: "Queen and bishop",
    unit: "Checkmate in 1",
    prompt: "This is the Scholar’s Mate idea: queen and bishop aim at f7. Checkmate in one move.",
    hint: "The queen can capture on f7. The bishop on c4 protects her, so the king cannot take back.",
    fen: "r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4",
  },
];
