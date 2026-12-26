/**
 * Inline SVG chess pieces. White and black share the same shapes;
 * fill and stroke swap so they stay sharp on macOS, iOS, and Windows.
 */

function shapes(stroke, eye) {
  return {
    p: `
      <circle cx="22.5" cy="12.2" r="5.1"/>
      <path d="M16.2 18.4c1.6 1.5 3.8 2.3 6.3 2.3s4.7-.8 6.3-2.3c.4 2.6-.4 4.6-2.1 6.1 2.8 1.5 4.6 4.3 4.8 8.1H13.5c.2-3.8 2-6.6 4.8-8.1-1.7-1.5-2.5-3.5-2.1-6.1z"/>
      <path d="M12.2 34.2h20.6v3.2c0 1.3-1 2.3-2.3 2.3H14.5c-1.3 0-2.3-1-2.3-2.3v-3.2z"/>
    `,
    r: `
      <path d="M11.2 8.2h4.2v3.1h3.3V8.2h4.6v3.1h3.3V8.2h4.2v7.1H11.2V8.2z"/>
      <path d="M13.4 15.3h18.2l-1.3 4.2H14.7l-1.3-4.2z"/>
      <path d="M15.2 19.5h14.6v12.4H15.2z"/>
      <path d="M12.4 31.9h20.2v3.1H12.4z"/>
      <path d="M10.8 35h23.4v3.4c0 .8-.6 1.4-1.4 1.4H12.2c-.8 0-1.4-.6-1.4-1.4V35z"/>
    `,
    n: `
      <path d="M14.2 36.8h18.4c.2-3.4-1.1-5.4-3.4-6.8 2.6-1.1 4.6-3.4 4.8-6.6.2-3.4-1.6-6.2-4.6-7.6 1.2-1.8 1.1-4.1-.4-5.6-1.1 1.6-2.8 2.4-4.7 2.2-2.8-2.6-7.2-2.4-9.6.6-1.6 2-2.1 4.6-1.4 7 .4 1.3.2 2.4-.7 3.4-1.3 1.5-1.2 3.8.3 5.1 1.2 1 2.8 1.2 4.2.6-.3 2.3.4 4.6 2.1 6.1-1.8.4-3.4 1.4-4.9 3.1-.4.5-.3 1.2.3 1.5z"/>
      <circle cx="27.6" cy="16.4" r="1.15" fill="${eye}" stroke="none"/>
      <path d="M18.8 21.6c1.4.2 2.6-.3 3.4-1.3" fill="none" stroke="${stroke}" stroke-width="1.2"/>
    `,
    b: `
      <circle cx="22.5" cy="8.4" r="2.3"/>
      <path d="M22.5 11.2c-4.8 2.4-7.6 6.4-7.6 10.6 0 3.2 1.6 5.8 4.1 7.4-1.8 1.2-3 3.2-3.2 5.6h13.4c-.2-2.4-1.4-4.4-3.2-5.6 2.5-1.6 4.1-4.2 4.1-7.4 0-4.2-2.8-8.2-7.6-10.6z"/>
      <path d="M22.5 14.2v9.4" fill="none"/>
      <path d="M19.4 18.6h6.2" fill="none"/>
      <path d="M13.4 34.8h18.2v2.4H13.4z"/>
      <path d="M11.6 37.2h21.8v2.2c0 .8-.6 1.4-1.4 1.4H13c-.8 0-1.4-.6-1.4-1.4v-2.2z"/>
    `,
    q: `
      <circle cx="10.6" cy="12.2" r="2.05"/>
      <circle cx="16.6" cy="8.6" r="2.05"/>
      <circle cx="22.5" cy="7.4" r="2.15"/>
      <circle cx="28.4" cy="8.6" r="2.05"/>
      <circle cx="34.4" cy="12.2" r="2.05"/>
      <path d="M10.8 14.4 14.6 28h15.8l3.8-13.6-5.4 5.2-3.3-8.2-3 8.4-3-8.4-3.3 8.2-5.4-5.2z"/>
      <path d="M14.2 28h16.6l1.2 4.2H13l1.2-4.2z"/>
      <path d="M12.2 32.2h20.6v2.6H12.2z"/>
      <path d="M10.6 34.8h23.8v3.4c0 .8-.6 1.4-1.4 1.4H12c-.8 0-1.4-.6-1.4-1.4v-3.4z"/>
    `,
    k: `
      <path d="M21.2 5.2h2.6v3.1h3.1v2.6h-3.1v3.2h-2.6v-3.2h-3.1V8.3h3.1V5.2z"/>
      <path d="M22.5 14.2c-5.4 0-9.2 3.2-9.2 7.4 0 2.6 1.4 4.8 3.7 6.2-1.6 1.3-2.6 3.2-2.8 5.4h16.6c-.2-2.2-1.2-4.1-2.8-5.4 2.3-1.4 3.7-3.6 3.7-6.2 0-4.2-3.8-7.4-9.2-7.4z"/>
      <path d="M13.6 33.2h17.8v2.4H13.6z"/>
      <path d="M11.4 35.6h22.2v3.2c0 .8-.6 1.4-1.4 1.4H12.8c-.8 0-1.4-.6-1.4-1.4v-3.2z"/>
    `,
  };
}

export function pieceSvg(type, color) {
  const fill = color === "w" ? "#f7f1e4" : "#1c2430";
  const stroke = color === "w" ? "#2a241c" : "#efe6d4";
  const eye = color === "w" ? "#2a241c" : "#efe6d4";
  const body = shapes(stroke, eye)[type] || "";
  return `<svg class="piece-svg ${color === "w" ? "white" : "black"}" viewBox="0 0 45 45" aria-hidden="true" focusable="false">
    <g fill="${fill}" stroke="${stroke}" stroke-width="1.35" stroke-linejoin="round" stroke-linecap="round">
      ${body}
    </g>
  </svg>`;
}

export function pieceName(type) {
  return { p: "Pawn", n: "Knight", b: "Bishop", r: "Rook", q: "Queen", k: "King" }[type] || "";
}
