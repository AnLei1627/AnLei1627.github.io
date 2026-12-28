/* homework/hw-sim.js — 作業頁裡的動畫。在題目前面放 <div data-sim="circle"></div>。
   每個動畫一步一步來：一步只多一樣東西、一句話說完，不用老師在旁邊講。動畫不收作答，題目照舊用 hw2.js。 */
{
const css = `
.sim{border:1px solid var(--hw-card-border);border-radius:10px;background:var(--hw-bg);padding:14px 16px;margin:14px 0}
.sim svg{display:block;width:100%;max-width:440px;margin:0 auto;height:auto;touch-action:pan-y}
.sim .say{min-height:5.2em;margin:0 0 6px}
.sim .row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:10px}
.sim button{min-height:44px;padding:8px 16px;font:inherit;border:1px solid var(--hw-input-border);border-radius:10px;background:var(--hw-bg);color:var(--hw-text);cursor:pointer}
.sim button.main{background:var(--hw-accent);border-color:var(--hw-accent);color:var(--hw-bg);font-weight:600}
.sim button:disabled{opacity:.35;cursor:default}
.sim .n{margin:0 auto;color:var(--hw-muted);font-size:.9em}
.sim input[type=range]{flex:1 1 180px;min-width:0;height:44px;accent-color:var(--hw-accent)}
.sim text{font:italic 17px "Times New Roman",serif;fill:var(--hw-text)}
.sim text.u{font:15px -apple-system,"Microsoft JhengHei",sans-serif}
.sim{--a:#2563c9;--b:#c2570c}
@media(prefers-color-scheme:dark){.sim{--a:#7aa8ff;--b:#ffa25e}}
.sim b.a{color:var(--a)}.sim b.b{color:var(--b)}`
document.head.append(Object.assign(document.createElement('style'), { textContent: css }))
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

function circle(root) {
  const CX = 190, CY = 142, R = 112, Y = 330
  let step = 0, guess = '', t = 0, playing = false, last = 0 // t：幾個週期
  const steps = [
    { say: () => '方塊接在彈簧上，從 <i>x</i> = <i>A</i> 放手往左走。<br><b class="a"><i>A</i> → <i>A</i>/2</b> 和 <b class="b"><i>A</i>/2 → 0</b> 一樣長。哪一段花的時間比較久？先猜，猜錯沒關係。', end: 0 },
    { say: () => `${guess ? `你猜「${guess}」。看一次：` : ''}每隔<b>一樣的時間</b>留一個影子。<br>數格子：<b class="a">外面這段 4 格</b>，<b class="b">裡面這段 2 格</b>。剛放手時走得慢，所以外面比較久。`, end: 1 / 4 },
    { say: () => '到底久多少？在方塊正上方畫一個半徑 <i>A</i> 的圓，讓一個點<b>等速</b>繞圈。<br>看虛線：方塊永遠在這個點的正下方。拖下面的滑桿試試看。', end: 1 },
    { say: () => '點轉了角度 <i>θ</i>，虛線往下就是方塊的位置：<b><i>x</i> = <i>A</i> cos <i>θ</i></b>。<br>點是等速的，轉一圈 360° 就是一個週期 <i>T</i>。所以<b>看角度就知道時間</b>。', end: 1 },
    { say: () => '方塊到 <i>A</i>/2 時 cos <i>θ</i> = 1/2，<i>θ</i> = 60°。<br><b class="a">60° 是一圈的 1/6 → <i>T</i>/6</b>。剩下到 90° 只有 <b class="b">30°，一圈的 1/12 → <i>T</i>/12</b>。一樣長的路，外面花兩倍的時間。', end: 1 / 4 },
  ]
  root.className = 'sim'
  root.innerHTML = `<p class="say" aria-live="polite"></p><svg viewBox="0 0 380 392" role="img" aria-label="方塊在彈簧上來回，上面的圓有一個等速繞圈的點，點的正下方就是方塊"></svg>
<div class="row pick">${['外面那段', '一樣久', '裡面那段'].map((x) => `<button type="button">${x}</button>`).join('')}</div>
<div class="row run"><button type="button" class="play"></button><input type="range" min="0" max="1000" value="0" aria-label="時間"></div>
<div class="row"><button type="button" class="back">上一步</button><span class="n"></span><button type="button" class="next main">下一步</button></div>`
  const $ = (s) => root.querySelector(s)
  const svg = $('svg')
  const pos = (a) => [CX + R * Math.cos(a), CY - R * Math.sin(a)]
  const sector = (a, b, c) => { const p = pos(a), q = pos(b); return `<path d="M${CX} ${CY}L${p}A${R} ${R} 0 0 0 ${q}Z" fill="var(${c})" fill-opacity=".22" stroke="var(${c})" stroke-width="2"/>` }
  const line = (x1, y1, x2, y2, more = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="currentColor" ${more}/>`
  function draw() {
    const a = 2 * Math.PI * t, [px, py] = pos(a), h = CX + R / 2
    let s = ''
    if (step >= 2) {
      if (step === 4) s += sector(0, Math.PI / 3, '--a') + sector(Math.PI / 3, Math.PI / 2, '--b')
        + `<text class="u" x="${CX + 66}" y="${CY - 22}" style="fill:var(--a);font-weight:700">60°</text><text class="u" x="${CX + 6}" y="${CY - 72}" style="fill:var(--b);font-weight:700">30°</text>`
        + line(h, CY - R * 0.866, h, Y - 20, 'stroke-dasharray="3 5" stroke-opacity=".5"')
      s += `<circle cx="${CX}" cy="${CY}" r="${R}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-opacity=".6"/>` + line(CX - R - 8, CY, CX + R + 8, CY, 'stroke-opacity=".3"')
      s += line(CX, CY, px, py, 'stroke-width="2.4"') + line(px, py, px, Y - 20, 'stroke-width="1.8" stroke-dasharray="6 5"')
      if (step === 3 && t > 0.01) {
        const big = t > 0.5 ? 1 : 0, r = 30
        if (t < 0.995) s += `<path d="M${CX + r} ${CY}A${r} ${r} 0 ${big} 0 ${CX + r * Math.cos(a)} ${CY - r * Math.sin(a)}" fill="none" stroke="var(--b)" stroke-width="3"/>`
        s += `<text x="${CX + 46 * Math.cos(a / 2) - 5}" y="${CY - 46 * Math.sin(a / 2) + 6}">θ</text>`
      }
      s += `<circle cx="${px}" cy="${py}" r="8" fill="var(--b)"/>`
    }
    // 軌道：外面、裡面兩段上色
    s += line(24, Y + 18, 356, Y + 18, 'stroke-width="2"') + line(24, Y - 30, 24, Y + 18, 'stroke-width="3"')
    s += `<path d="M${h} ${Y + 18}H${CX + R}" stroke="var(--a)" stroke-width="7"/><path d="M${CX} ${Y + 18}H${h}" stroke="var(--b)" stroke-width="7"/>`
    for (const [x, l] of [[CX - R, '−A'], [CX, '0'], [h, 'A/2'], [CX + R, 'A']]) s += line(x, Y + 12, x, Y + 26, 'stroke-width="1.6"') + `<text x="${x}" y="${Y + 46}" text-anchor="middle">${l}</text>`
    if (step === 1) for (let k = 0; k <= 6 && k / 24 <= t + 1e-6; k++) {
      const x = CX + R * Math.cos((k * Math.PI) / 12)
      s += `<circle cx="${x}" cy="${Y - 34}" r="5" fill="var(${k <= 4 ? '--a' : '--b'})"/>` + line(x, Y - 28, x, Y - 18, 'stroke-opacity=".35"')
    }
    // 彈簧和方塊
    const L = px - 16 - 24
    s += `<path d="M24 ${Y}h8${Array.from({ length: 12 }, (_, i) => `L${32 + ((L - 16) * (i + 0.5)) / 12} ${Y + (i % 2 ? 9 : -9)}`).join('')}L${px - 24} ${Y}H${px - 16}" fill="none" stroke="currentColor" stroke-width="1.8"/>`
    s += `<rect x="${px - 16}" y="${Y - 16}" width="32" height="32" rx="3" fill="var(--hw-hint-bg)" stroke="currentColor" stroke-width="2"/><circle cx="${px}" cy="${Y}" r="2.5" fill="currentColor"/>`
    if (step === 3) s += `<text class="u" x="14" y="24">θ = ${Math.round(t * 360)}°</text><text class="u" x="14" y="46">t = ${t.toFixed(2)} T</text><text class="u" x="${290}" y="24">x = ${(Math.cos(a) || 0).toFixed(2).replace('-', '−')} A</text>`
    svg.setAttribute('viewBox', step < 2 ? '0 270 380 122' : '0 0 380 392')
    svg.innerHTML = s
    $('input').value = (t / (steps[step].end || 1)) * 1000
    $('.play').textContent = playing ? '暫停' : t >= steps[step].end - 1e-6 ? '再看一次' : '播放'
  }
  function go(n) {
    step = n; t = 0; playing = !calm && n > 0
    $('.say').innerHTML = steps[n].say()
    $('.pick').style.display = n ? 'none' : ''
    $('.run').style.display = n ? '' : 'none'
    $('.back').disabled = n === 0
    $('.next').disabled = n === 0 && !guess
    $('.next').style.display = n === steps.length - 1 ? 'none' : ''
    $('.n').textContent = n === steps.length - 1 ? '看完了，換你答下面那題' : `${n + 1} / ${steps.length}`
    draw(); if (playing) tick()
  }
  function tick() {
    last = performance.now()
    const f = (now) => {
      if (!playing) return
      t += (now - last) / (step === 1 || step === 4 ? 16000 : 7000); last = now
      if (t >= steps[step].end) { t = steps[step].end; playing = false }
      draw(); if (playing) id = requestAnimationFrame(f)
    }
    cancelAnimationFrame(id); id = requestAnimationFrame(f)
  }
  let id = 0
  $('.pick').addEventListener('click', (e) => { if (e.target.tagName !== 'BUTTON') return; guess = e.target.textContent; go(1) })
  $('.play').addEventListener('click', () => { if (t >= steps[step].end - 1e-6) t = 0; playing = !playing; draw(); if (playing) tick() })
  $('input').addEventListener('input', (e) => { playing = false; t = (e.target.value / 1000) * steps[step].end; draw() })
  $('.back').addEventListener('click', () => go(step - 1))
  $('.next').addEventListener('click', () => go(step + 1))
  go(0)
}
const kinds = { circle }
for (const el of document.querySelectorAll('[data-sim]')) kinds[el.dataset.sim]?.(el)
}
