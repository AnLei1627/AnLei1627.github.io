# Chess Learning Game

A zero-dependency static chess trainer for Elias. It runs from GitHub Pages at:

`https://anlei1627.github.io/chess/`

No build step, no bundler, and no CDN. The page uses HTML, CSS, and ES modules only.

## Preview on a Mac

From the **repo root**:

```bash
python3 -m http.server 8000
```

Then open [http://localhost:8000/chess/](http://localhost:8000/chess/).

ES modules need a local server. Opening `index.html` as a file will not load the scripts.

You can also serve just this folder:

```bash
cd chess
python3 -m http.server 8000
```

Then open [http://localhost:8000/](http://localhost:8000/).

## What is in this folder

| File | What to edit when vibe-coding |
| :--- | :--- |
| `index.html` | Page structure, title, tabs |
| `style.css` | Colors, board themes, layout |
| `pieces.js` | SVG chess piece drawings |
| `engine.js` | Rules: legal moves, check, mate, castling, promotion |
| `levels.js` | Missions and puzzles — start here to add levels |
| `london.js` | London System lines, middlegame motifs, and master games |
| `london-ui.js` | London study board, arrows, and Practice / Drill mode |
| `san.js` | SAN parser used to replay London studies |
| `app.js` | Clicks, modes, sounds, saved stars |

## Add a mission in a few lines

Open `levels.js` and copy an existing object. Give it a new `id`, `title`, `prompt`, and `hint`.

Coordinate drill:

```js
{
  id: "radar-c5",
  type: "coordinates",
  title: "Find c5",
  unit: "Coordinate Radar",
  prompt: "Tap c5.",
  hint: "c is the 3rd file. 5 is the 5th rank.",
  targets: ["c5"],
}
```

Mate puzzle — paste a FEN and the app checks for mate:

```js
{
  id: "mate-new",
  type: "mate-in-1",
  title: "New mate",
  unit: "Checkmate in 1",
  prompt: "Checkmate in one move.",
  hint: "Look for a check with no escape.",
  fen: "6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1",
}
```

Other types: `knight-hop`, `slider-hunt`, `escape-check`. Progress stars are stored in the browser with `localStorage`.

## Modes

1. **Missions** — coordinate radar, knight hops, bishop/rook lines, escaping check, mate in 1.
2. **Piece Lab** — place any piece and toggle attack lines and coordinates.
3. **Quick Game** — two players on one device, or a beginner bot. Includes undo and a move list.
4. **London System** — interactive study of main lines, middlegame motifs, and master games. Deep-link with `#london`. Use First / Prev / Next / Last, click a move, flip the board, or turn on Practice / Drill to play White's key moves.

Verify every London line with:

```bash
node chess/verify-london.mjs
```

Sound uses the Web Audio API. Use the Sound button to mute.
