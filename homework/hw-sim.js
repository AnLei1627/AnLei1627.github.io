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
.sim,.bars{--a:#2563c9;--b:#c2570c;--p:#7c3aed;--g:#0b7a55;--r:#b3261e}
@media(prefers-color-scheme:dark){.sim,.bars{--a:#7aa8ff;--b:#ffa25e;--p:#c4a5ff;--g:#5fd3a5;--r:#ff8a7d}}
.bars{display:block;width:100%;max-width:300px;height:auto;margin:6px 0;border-radius:8px;background:var(--hw-bg)}
.bars text{font:13px -apple-system,"Microsoft JhengHei",sans-serif;fill:var(--hw-text)}
.sim b.a{color:var(--a)}.sim b.b{color:var(--b)}.sim b.p{color:var(--p)}.sim b.g{color:var(--g)}.sim b.r{color:var(--r)}`
document.head.append(Object.assign(document.createElement('style'), { textContent: css }))
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

/** 共用播放器。steps：每步 { say(猜的), end（t 播到多少）, ms（t 走 1 要幾毫秒）}；第 0 步是先猜。draw(step, t) 回傳 SVG 內容
    live 步 { start, rate(t) }：滑桿不是時間，是讓學生自己拖的量（0–1）；時間一直走，draw 的第三個參數是擺了幾個週期 */
function player(root, { label, picks, steps, view, draw: picture }) {
  let step = 0, guess = '', t = 0, turns = 0, playing = false, last = 0, id = 0
  root.className = 'sim'
  root.innerHTML = `<p class="say" aria-live="polite"></p><svg role="img" aria-label="${label}"></svg>
<div class="row pick">${picks.map((x) => `<button type="button">${x}</button>`).join('')}</div>
<div class="row run"><button type="button" class="play"></button><input type="range" min="0" max="1000" value="0" aria-label="時間"></div>
<div class="row"><button type="button" class="back">上一步</button><span class="n"></span><button type="button" class="next main">下一步</button></div>`
  const $ = (s) => root.querySelector(s)
  const done = () => !steps[step].live && t >= steps[step].end - 1e-6
  function draw() {
    $('svg').setAttribute('viewBox', view(step))
    $('svg').innerHTML = picture(step, t, turns)
    $('input').value = (t / (steps[step].end || 1)) * 1000
    $('.play').textContent = playing ? '暫停' : done() ? '再看一次' : '播放'
  }
  function go(n) {
    step = n; t = steps[n].start || 0; turns = 0; playing = !calm && n > 0
    const end = n === steps.length - 1
    $('.say').innerHTML = steps[n].say(guess)
    $('input').setAttribute('aria-label', steps[n].live || '時間')
    $('.pick').style.display = n ? 'none' : ''
    $('.run').style.display = n ? '' : 'none'
    $('.back').disabled = n === 0
    $('.next').disabled = n === 0 && !guess
    $('.next').style.display = end ? 'none' : ''
    $('.n').textContent = end ? '看完了，換你答下面的題目' : `${n + 1} / ${steps.length}`
    draw(); if (playing) tick()
  }
  function tick() {
    last = performance.now()
    const f = (now) => {
      if (!playing) return
      const dt = (now - last) / steps[step].ms; last = now
      if (steps[step].live) turns += dt * steps[step].rate(t)
      else t += dt
      if (done()) { t = steps[step].end; playing = false }
      draw(); if (playing) id = requestAnimationFrame(f)
    }
    cancelAnimationFrame(id); id = requestAnimationFrame(f)
  }
  $('.pick').addEventListener('click', (e) => { if (e.target.tagName !== 'BUTTON') return; guess = e.target.textContent; go(1) })
  $('.play').addEventListener('click', () => { if (done()) t = 0; playing = !playing; draw(); if (playing) tick() })
  $('input').addEventListener('input', (e) => { if (!steps[step].live) playing = false; t = (e.target.value / 1000) * steps[step].end; draw() })
  $('.back').addEventListener('click', () => go(step - 1))
  $('.next').addEventListener('click', () => go(step + 1))
  go(0)
}
const line = (x1, y1, x2, y2, more = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="currentColor" ${more}/>`

// ① 單位圓：簡諧運動從一點到另一點要多久（t＝幾個週期）
function circle(root) {
  const CX = 190, CY = 142, R = 112, Y = 330
  const steps = [
    { say: () => '方塊接在彈簧上，從 <i>x</i> = <i>A</i> 放手往左走。<br><b class="a"><i>A</i> → <i>A</i>/2</b> 和 <b class="b"><i>A</i>/2 → 0</b> 一樣長。哪一段花的時間比較久？先猜，猜錯沒關係。', end: 0, ms: 1 },
    { say: (guess) => `${guess ? `你猜「${guess}」。看一次：` : ''}每隔<b>一樣的時間</b>留一個影子。<br>數格子：<b class="a">外面這段 4 格</b>，<b class="b">裡面這段 2 格</b>。剛放手時走得慢，所以外面比較久。`, end: 1 / 4, ms: 16000 },
    { say: () => '到底久多少？在方塊正上方畫一個半徑 <i>A</i> 的圓，讓一個點<b>等速</b>繞圈。<br>看虛線：方塊永遠在這個點的正下方。拖下面的滑桿試試看。', end: 1, ms: 7000 },
    { say: () => '點轉了角度 <i>θ</i>，虛線往下就是方塊的位置：<b><i>x</i> = <i>A</i> cos <i>θ</i></b>。<br>點是等速的，轉一圈 360° 就是一個週期 <i>T</i>。所以<b>看角度就知道時間</b>。', end: 1, ms: 7000 },
    { say: () => '方塊到 <i>A</i>/2 時 cos <i>θ</i> = 1/2，<i>θ</i> = 60°。<br><b class="a">60° 是一圈的 1/6 → <i>T</i>/6</b>。剩下到 90° 只有 <b class="b">30°，一圈的 1/12 → <i>T</i>/12</b>。一樣長的路，外面花兩倍的時間。', end: 1 / 4, ms: 16000 },
  ]
  const pos = (a) => [CX + R * Math.cos(a), CY - R * Math.sin(a)]
  const sector = (a, b, c) => { const p = pos(a), q = pos(b); return `<path d="M${CX} ${CY}L${p}A${R} ${R} 0 0 0 ${q}Z" fill="var(${c})" fill-opacity=".22" stroke="var(${c})" stroke-width="2"/>` }
  function draw(step, t) {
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
    return s
  }
  player(root, { label: '方塊在彈簧上來回，上面的圓有一個等速繞圈的點，點的正下方就是方塊', picks: ['外面那段', '一樣久', '裡面那段'], steps, view: (n) => (n < 2 ? '0 270 380 122' : '0 0 380 392'), draw })
}

// ② 兩個單擺一起放：質量、擺角、繩長、重力，哪個會改變週期（t＝幾個「繩長 L 的週期」）
function pendulum(root) {
  const X = [105, 275], Y = 26, F = '<b class="b">拉回來的力</b>'
  // 每一步左右兩個擺：L 繩長（畫面）、a 最大擺角（度）、T 週期、f 箭頭最長、r 球半徑、name 標示
  const same = { L: 200, a: 10, T: 1, f: 30, r: 11 }
  const pairs = [
    [{ ...same, name: 'm' }, { ...same, r: 15, name: '2m' }],
    [{ ...same, name: 'm' }, { ...same, r: 15, f: 60, name: '2m' }],
    [{ ...same, a: 5, name: '5°' }, { ...same, f: 60, name: '10°' }],
    [{ ...same, L: 52, a: 15, f: 38, name: 'L' }, { ...same, L: 208, a: 15, f: 38, T: 2, name: '4L' }],
    [{ ...same, f: 60, name: '地球 g' }, { ...same, f: 10, T: Math.sqrt(6), name: '月球 g/6' }],
  ]
  const steps = [
    { say: () => '兩個單擺<b>繩子一樣長</b>，右邊的球<b>重 2 倍</b>。拉到一樣的角度，同時放手。<br>哪一個先擺回來？先猜。', end: 0, ms: 1 },
    { say: (g) => `${g ? `你猜「${g}」。結果<b>同時</b>。` : ''}<br>右邊${F}是 2 倍，但球也重 2 倍、難推 2 倍，剛好抵消，加速度一樣。<b>質量不影響週期。</b>`, end: 3, ms: 3200 },
    { say: () => `右邊拉開的角度是 2 倍，還是<b>同時</b>。<br>右邊要走的路是 2 倍，但${F}也是 2 倍，跑得也快 2 倍。<b>擺角小的時候，擺幅不影響週期。</b>`, end: 3, ms: 3200 },
    { say: () => `右邊的<b>繩子是 4 倍長</b>，球和角度都一樣。這次不同時了：${F}一樣大，但右邊要走的路長很多。<br><b>數一數</b>：左邊來回 2 次，右邊才 1 次。<b>繩長 4 倍，週期 2 倍。</b>`, end: 2, ms: 3200 },
    { say: () => `右邊拿到<b>月球</b>，重力只剩 1/6。球的質量沒變，一樣難推，${F}卻變小，所以擺得慢。<br>會改變週期的只有<b>繩長和重力</b>：<b style="white-space:nowrap"><i>T</i> = 2π√(<i>L</i>/<i>g</i>)</b>，式子裡沒有質量，也沒有擺角。`, end: Math.sqrt(6), ms: 3600 },
  ]
  const one = (p, x, t, step) => {
    const q = ((p.a * Math.PI) / 180) * Math.cos((2 * Math.PI * t) / p.T), u = Math.cos((2 * Math.PI * t) / p.T)
    const bx = x + p.L * Math.sin(q), by = Y + p.L * Math.cos(q), n = Math.floor(t / p.T + 1e-6)
    let s = line(x - 42, Y, x + 42, Y, 'stroke-width="3"') + line(x, Y, x, Y + p.L + 24, 'stroke-dasharray="4 6" stroke-opacity=".35"') + line(x, Y, bx, by, 'stroke-width="2"')
    s += `<circle cx="${bx}" cy="${by}" r="${p.r}" fill="var(--hw-hint-bg)" stroke="currentColor" stroke-width="2"/>`
    const f = p.f * u
    if (step && Math.abs(f) > 3) { // 切線方向，指回最低點
      const d = Math.sign(f), g = f + d * p.r, sx = bx - d * p.r * Math.cos(q), sy = by + d * p.r * Math.sin(q), ex = bx - g * Math.cos(q), ey = by + g * Math.sin(q)
      s += `<path d="M${sx} ${sy}L${ex} ${ey}M${ex + d * 8} ${ey - 5}L${ex} ${ey}L${ex + d * 8} ${ey + 5}" fill="none" stroke="var(--b)" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>`
    }
    s += `<text class="u" x="${x}" y="276" text-anchor="middle" style="font-weight:700">${p.name}</text>`
    if (step) s += `<text class="u" x="${x}" y="298" text-anchor="middle">來回 ${n} 次</text>`
    return s
  }
  player(root, { label: '兩個單擺同時放手，橘色箭頭是把球拉回最低點的力', picks: ['輕的', '同時', '重的'], steps, view: () => '0 14 380 292', draw: (n, t) => pairs[n].map((p, i) => one(p, X[i], t, n)).join('') })
}

// ③ 細桿和單擺比賽：重力的力矩和轉動慣量一起看（t＝幾個「單擺的週期」）
function rod(root) {
  const X = [105, 275], Y = 26, L = 200, A = (18 * Math.PI) / 180, TR = Math.sqrt(2 / 3)
  const steps = [
    { say: () => '左邊是<b>均勻的細桿</b>，右邊是<b>單擺</b>。一樣長、一樣重，拉到一樣的角度，同時放手。<br>哪一個先擺回來？先猜。', end: 0, ms: 1 },
    { say: (g) => `${g ? `你猜「${g}」。` : ''}看一次：<b>桿子先擺回來</b>，單擺還在半路。<br>桿子跟單擺差在哪？差在<b>質量放在哪裡</b>。單擺的質量全部在最下面，桿子的質量從上到下都有。`, end: TR, ms: 5000 },
    { say: () => '先看<b class="b">重力</b>。桿子的重力作用在正中間，<b class="a">力臂</b>只有單擺的一半，所以<b>力矩只有 1/2</b>。<br>只看這個，桿子應該比較慢才對。所以還少看了一樣東西。', end: 2, ms: 3600 },
    { say: () => '再看<b>難不難轉</b>。桿子有很多質量靠近軸，很容易轉：轉動慣量是 ⅓<i>ML</i>²，單擺是 <i>ML</i>²，<b>只有 1/3</b>。<br>力矩剩 1/2，但難轉的程度剩更少，只有 1/3，所以<b>桿子轉得比較快</b>。', end: 2, ms: 3600 },
    { say: () => '角加速度 = 力矩 ÷ 轉動慣量，所以桿子是單擺的 ½ ÷ ⅓ = <b>1.5 倍</b>。<br>要跟桿子一樣快，單擺要剪短成 <b>⅔ <i>L</i></b>。右邊剪好了，看它們是不是<b>完全同步</b>。', end: 2 * TR, ms: 3600 },
  ]
  const bar = (x, y, w, c, l) => `<rect x="${x}" y="${y}" width="96" height="12" rx="3" fill="none" stroke="currentColor" stroke-opacity=".35"/><rect x="${x}" y="${y}" width="${96 * w}" height="12" rx="3" fill="${c}"/><text class="u" x="${x + 48}" y="${y - 5}" text-anchor="middle">${l}</text>`
  function draw(n, t) {
    let s = ''
    for (const k of [0, 1]) {
      const x = X[k], T = k && n < 4 ? 1 : TR, len = k && n === 4 ? (L * 2) / 3 : L, q = A * Math.cos((2 * Math.PI * t) / T)
      const at = (r) => [x + r * Math.sin(q), Y + r * Math.cos(q)], [ex, ey] = at(len), [cx, cy] = at(k ? len : L / 2)
      s += line(x - 42, Y, x + 42, Y, 'stroke-width="3"') + line(x, Y, x, Y + L + 18, 'stroke-dasharray="4 6" stroke-opacity=".35"')
      s += k ? line(x, Y, ex, ey, 'stroke-width="2"') + `<circle cx="${ex}" cy="${ey}" r="12" fill="var(--hw-hint-bg)" stroke="currentColor" stroke-width="2"/>`
        : line(x, Y, ex, ey, 'stroke-width="13" stroke-linecap="round"') + `<path d="M${x} ${Y}L${ex} ${ey}" stroke="var(--hw-hint-bg)" stroke-width="9" stroke-linecap="round"/><circle cx="${x}" cy="${Y}" r="3" fill="currentColor"/>`
      if (n === 2) s += `<path d="M${x} ${cy}H${cx}" stroke="var(--a)" stroke-width="5"/><path d="M${cx} ${cy}v46m-6 -9l6 9l6 -9" fill="none" stroke="var(--b)" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="4" fill="var(--b)"/>`
      if (n === 3) for (const r of k ? [] : [20, 60, 100, 140, 180]) { const [a, b] = at(r); s += `<circle cx="${a}" cy="${b}" r="4" fill="currentColor"/>` }
      if (n === 2 || n === 3) s += bar(x - 48, 284, n === 2 ? (k ? 1 : 1 / 2) : k ? 1 : 1 / 3, n === 2 ? 'var(--b)' : 'var(--a)', n === 2 ? `力矩${k ? '' : ' 1/2'}` : `難轉的程度${k ? '' : ' 1/3'}`)
      else s += `<text class="u" x="${x}" y="272" text-anchor="middle" style="font-weight:700">${k ? (n === 4 ? '單擺，剪短成 ⅔ L' : '單擺') : '細桿'}</text>` + (n ? `<text class="u" x="${x}" y="294" text-anchor="middle">來回 ${Math.floor(t / T + 1e-6)} 次</text>` : '')
    }
    return s
  }
  player(root, { label: '左邊一根細桿、右邊一個單擺，同時放手擺動', picks: ['細桿', '同時', '單擺'], steps, view: () => '0 14 380 290', draw })
}

// ④ 飛鏢射木塊：碰撞看動量，上擺看能量（M = 3m）
// 碰撞當成固定的摩擦力：c 從 0 到 1，飛鏢速度 1 − 0.75c，木塊 0.25c（單位 v₀），c = 1 時一樣快
function dart(root) {
  const PX = 190, PY = 24, L = 170, A = (28 * Math.PI) / 180, W = 250, C = 0.08
  const D = '<b class="a">飛鏢</b>', B = '<b class="p">木塊</b>', KE = '<b class="b">動能</b>', PE = '<b class="g">位能</b>', Q = '<b class="r">熱</b>'
  const steps = [
    { say: () => '飛鏢 <i>m</i> 以 <i>v</i>₀ 射進吊著的木塊 <i>M</i> = 3<i>m</i>，留在裡面，一起往上擺。<br>飛鏢原本的動能，有多少變成最後的高度？先猜。', end: 0, ms: 1 },
    { say: (g) => `${g ? `你猜「${g}」。` : ''}看能量那條：射中的瞬間，${KE}一下子變成一大堆${Q}，<b>最後只有 1/4 變成高度（${PE}）</b>。<br>那一瞬間太快了看不清楚，下一步放慢來看。`, end: 2 + C, ms: 2600 },
    { say: () => `<b>放慢看射中的瞬間</b>（實際上不到 0.01 秒）。飛鏢一邊往裡面鑽一邊磨，<b class="r">摩擦力</b>把${D}<b>拉慢</b>，也把${B}<b>推快</b>，兩個力一樣大、方向相反。<br>兩條線碰到，就是<b>一樣快</b>了：不再磨，一起走。`, end: 1.85, ms: 4500 },
    { say: () => `剛剛把摩擦力畫成固定的。<b>真正的摩擦力很亂</b>，每一刻都在變，沒辦法用 <i>F</i> = <i>ma</i> 一步一步算。<br>但不管多亂，兩個力<b>每一刻都一樣大、方向相反</b>。所以${D}少掉多少動量，${B}就多出多少。<b>動量只是在交換，總共沒變。</b>`, end: 1.85, ms: 5000 },
    { say: () => `數格子。磨完大家的速度都是 <i>v</i>₀/4。<br><b>動量跟 <i>v</i> 成正比</b>：${D} 4 格剩 1 格，另外 3 格跑到${B}，加起來還是 4 格。<br><b>動能跟 <i>v</i>² 成正比</b>：${D} 16 格只剩 1 格，${B} 3 格，加起來才 4 格，少掉的 12 格變成${Q}。`, end: 1, ms: 3500 },
    { say: () => `<b>接著往上擺</b>，沒有東西在磨了，剩下的 4 格能量<b>守恆</b>：${KE}一格一格換成${PE}。<br>動量反而變成 0，因為重力和拉力是外力。<br>所以<b>射中看動量，往上擺看能量</b>。`, end: 1, ms: 5000 },
  ]
  const arrow = (x, y, w, c) => { const k = Math.sign(w); return `<path d="M${x} ${y}h${w}m${-7 * k} -5l${7 * k} 5l${-7 * k} 5" fill="none" stroke="var(${c})" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>` }
  const word = (x, y, t, c = '', at = 'middle') => `<text class="u" x="${x}" y="${y}" text-anchor="${at}" style="font-weight:700;${c && `fill:var(${c})`}">${t}</text>`
  /** 一條分段的橫條：parts＝[佔多少, 顏色, 名字]，夠寬才寫字 */
  const bar = (y, l, parts) => {
    let x = 66, o = word(12, y + 17, l, '', 'start')
    for (const [w, c, t] of parts) { o += `<rect x="${x}" y="${y}" width="${Math.max(0, w * W)}" height="24" fill="var(${c})"/>`; if (w * W > 36) o += word(x + (w * W) / 2, y + 17, t, '--hw-bg'); x += w * W }
    return o + `<rect x="66" y="${y}" width="${W}" height="24" rx="2" fill="none" stroke="currentColor" stroke-opacity=".5"/>`
  }
  const flying = (x, y, k = 1) => line(x - 42 * k, y, x, y, `stroke-width="${3 + k}"`) + `<path d="M${x + 10} ${y}l-14 -5v10z" fill="currentColor"/><path d="M${x - 42 * k} ${y}l-9 -7m9 7l-9 7m18 -7l-9 -7m9 7l-9 7" stroke="currentColor" stroke-width="2" fill="none"/>`
  const body = (q, more = '') => `<g transform="rotate(${(-q * 180) / Math.PI} ${PX} ${PY})" ${more}>` + line(PX, PY, PX, PY + L - 17, 'stroke-width="2"') + `<rect x="${PX - 22}" y="${PY + L - 17}" width="44" height="34" rx="3" fill="var(--hw-hint-bg)" stroke="currentColor" stroke-width="2"/>`

  /** 整段的樣子：f 飛過去 0–1，c 磨 0–1，u 往上擺 0–1 */
  function whole(n, f, c, u) {
    const q = A * Math.sin((u * Math.PI) / 2), y = PY + L
    let o = line(PX - 50, PY, PX + 50, PY, 'stroke-width="3"')
    o += body(q) + (c >= 1 ? flying(PX - 6, y) : '') + '</g>' + (c < 1 ? flying(66 + 96 * f + 22 * c, y) : '')
    if (n === 0) return o + arrow(40, y - 24, 60, '--a') + `<text x="70" y="${y - 33}" text-anchor="middle">v₀</text>` + word(PX + 28, y + 34, 'M = 3m', '', 'start')
    const up = (1 - Math.cos(q)) / (1 - Math.cos(A)), left = n === 5 ? 1 : 1 / 4, k = c < 1 ? 1 - 1.5 * c + 0.75 * c * c : left * (1 - up)
    const heat = n === 5 ? 0 : c < 1 ? 1.5 * c - 0.75 * c * c : 3 / 4
    o += bar(222, '動量', [[c < 1 ? 1 : Math.sqrt(1 - up), '--a', c > 0 ? '飛鏢＋木塊' : '飛鏢']])
    return o + bar(256, '能量', [[k, '--b', '動能'], [c < 1 ? 0 : left * up, '--g', '位能'], [heat, '--r', '熱']]) + (n === 5 ? [1, 2, 3].map((i) => `<path d="M${66 + (i * W) / 4} 256v6m0 12v6" stroke="var(--hw-bg)" stroke-width="2.5"/>`).join('') + '<text class="u" x="66" y="300">磨完剩下的 4 格</text>' : '')
  }
  // 很亂的摩擦力：F[i] 是大小，G[i] 是到那時已經交換的比例，R[i] 是飛鏢比木塊多走的距離
  const N = 240, F = [], G = [0], R = [0]
  for (let i = 0; i <= N; i++) { const a = i / N; F.push(Math.sqrt(Math.sin(Math.PI * a)) * (1 + 0.5 * Math.sin(15 * a) + 0.35 * Math.sin(41 * a + 1))) }
  for (let i = 1; i <= N; i++) G.push(G[i - 1] + (F[i] + F[i - 1]) / 2)
  G.forEach((g, i) => (G[i] = g / G[N]))
  for (let i = 1; i <= N; i++) R.push(R[i - 1] + (1 - (G[i] + G[i - 1]) / 2) / N)
  /** 射中的瞬間放大：τ＝0 剛碰到，τ＝1 一樣快 */
  function slow(n, t) {
    const T = t - 0.35, a = Math.min(1, Math.max(0, T)), I = Math.round(a * N), c = n === 3 ? G[I] : a, after = Math.max(0, T - 1), V = 120
    const xd = T < 0 ? V * T : V * ((n === 3 ? a - 0.75 * (a - R[I]) : c - 0.375 * c * c) + after / 4), xb = V * ((n === 3 ? 0.25 * (a - R[I]) : 0.125 * c * c) + after / 4), l = 150 + xb, tip = 140 + xd, y = 82, rub = T > 0 && T < 1
    let o = line(l + 55, 14, l + 55, 48, 'stroke-width="2"') + `<rect x="${l}" y="48" width="110" height="68" rx="4" fill="var(--hw-hint-bg)" stroke="var(--p)" stroke-width="2.5"/>`
    if (T > 0) o += `<path d="M${l} ${y}H${tip + 8}" stroke="var(--r)" stroke-width="16" stroke-opacity="${rub ? 0.55 : 0.2}"/>`
    o += `<g style="color:var(--a)">${flying(tip, y, 2)}</g>`
    const z = n === 3 ? 14 + 15 * F[I] : 46 // 箭頭長度＝力的大小
    if (rub) o += arrow(tip - 24, y, -z, '--r') + word(l - 8, y - 18, '拉慢飛鏢', '--r', 'end') + arrow(l + 112, y, z, '--r') + word(l + 142, y - 14, '推快木塊', '--r')
    if (T >= 1) o += word(l + 118, y + 5, '一樣快', '', 'start')
    if (n === 3) {
      const Z = 182, X = (i) => 66 + ((i / N + 0.35) * W) / 1.85, area = (k, col) => `<path d="M${X(0)} ${Z}${F.slice(0, I + 1).map((f, i) => `L${X(i)} ${Z - k * f * 20}`).join('')}L${X(I)} ${Z}Z" fill="var(${col})" fill-opacity=".3" stroke="var(${col})" stroke-width="2.5" stroke-linejoin="round"/>`
      if (T > 0) o += area(1, '--p') + area(-1, '--a')
      o += line(66, Z, 322, Z, 'stroke-width="1.6"') + line(66, 136, 66, 228, 'stroke-width="1.6"') + `<text x="50" y="146">F</text><text x="328" y="${Z + 5}">t</text>` + word(X(N) + 8, Z - 16, '木塊受的力', '--p', 'start') + word(X(N) + 8, Z + 26, '飛鏢受的力', '--a', 'start')
      return o + bar(240, '動量', [[1 - 0.75 * c, '--a', '飛鏢'], [0.75 * c, '--p', '木塊']])
    }
    // v–t 圖
    const X = (a) => 62 + (a + 0.35) * 150, Y = (v) => 262 - v * 96, vd = (a) => (a < 0 ? 1 : a < 1 ? 1 - 0.75 * a : 0.25), vb = (a) => (a < 0 ? 0 : a < 1 ? 0.25 * a : 0.25)
    const path = (v, k) => `<path d="M${[-0.35, 0, 1, 1.5].filter((a) => a < T).concat(T).map((a) => `${X(a)} ${Y(v(a)) + k}`).join('L')}" fill="none" stroke="var(${v === vd ? '--a' : '--p'})" stroke-width="4" stroke-linejoin="round"/><circle cx="${X(T)}" cy="${Y(v(T)) + k}" r="5.5" fill="var(${v === vd ? '--a' : '--p'})"/>`
    o += line(62, 262, 356, 262, 'stroke-width="1.6"') + line(62, 262, 62, 146, 'stroke-width="1.6"') + '<text x="350" y="281">t</text><text x="44" y="152">v</text>' + `<text x="54" y="${Y(1) + 6}" text-anchor="end">v₀</text><text x="54" y="${Y(0.25) + 5}" text-anchor="end">v₀/4</text>`
    o += line(62, Y(0.25), 350, Y(0.25), 'stroke-dasharray="3 5" stroke-opacity=".4"') + path(vb, T > 1 ? 2 : 0) + path(vd, T > 1 ? -2 : 0)
    o += word(X(0) + 4, Y(1) - 8, '飛鏢', '--a', 'start') + (T > 0.5 ? word(X(0.5), 231, '木塊', '--p') : '')
    if (T > 0) o += line(X(0), 262, X(0), 268, '') + word(X(0), 284, '開始磨', '--r')
    if (T >= 1) o += line(X(1), Y(0.25), X(1), 262, 'stroke-dasharray="4 4"') + word(X(1), 284, '磨完')
    return o
  }
  /** AP 考卷那種一格一格的長條圖：動量 4 格、動能 16 格，兩張一樣高 */
  function cells(c) {
    const Y = 204, H = 152, dv = 1 - 0.75 * c, bv = 0.25 * c, k1 = 16 * dv * dv, k2 = 48 * bv * bv, still = c === 0 || c === 1
    const chart = (x0, w, rows, title, cols) => {
      const h = H / rows, x1 = x0 + w * cols.length
      let o = word((x0 + x1) / 2, 26, title)
      cols.forEach(([v, col, name], i) => {
        const x = x0 + i * w + 8, top = Y - v * h
        o += `<rect x="${x}" y="${top}" width="${w - 16}" height="${v * h}" fill="var(${col})"/>` + word(x + w / 2 - 8, Y + 18, name, col)
        if (!i) o += `<rect x="${x}" y="${Y - H}" width="${w - 16}" height="${H}" fill="none" stroke="var(${col})" stroke-width="1.5" stroke-dasharray="4 3"/>`
      })
      for (let i = 1; i <= rows; i++) o += line(x0, Y - i * h, x1, Y - i * h, `stroke-width="1" stroke-opacity="${i % (rows / 4) ? 0.22 : 0.45}"`)
      if (still) cols.forEach(([v, col], i) => { o += `<g style="paint-order:stroke;stroke:var(--hw-bg);stroke-width:5px;stroke-linejoin:round">${word(x0 + (i + 0.5) * w, Y - v * h - 5, `${Math.round(v)} 格`, col)}</g>` })
      return o + line(x0, Y, x1, Y, 'stroke-width="2"') + line(x0, Y, x0, Y - H - 8, 'stroke-width="2"') + [1, 2, 3, 4].map((i) => `<text class="u" x="${x0 - 5}" y="${Y - (i * H) / 4 + 5}" text-anchor="end">${(i * rows) / 4}</text>`).join('')
    }
    return chart(24, 60, 4, '動量（跟 v 成正比）', [[4 * dv, '--a', '飛鏢'], [12 * bv, '--p', '木塊']]) + chart(184, 62, 16, '能量（動能跟 v² 成正比）', [[k1, '--a', '飛鏢'], [k2, '--p', '木塊'], [16 - k1 - k2, '--r', '熱']])
  }
  function draw(n, t) {
    if (n === 2 || n === 3) return slow(n, t)
    if (n === 4) return cells(t)
    if (n === 5) return whole(n, 1, 1, t)
    return whole(n, Math.min(1, t), Math.min(1, Math.max(0, (t - 1) / C)), Math.max(0, t - 1 - C))
  }
  const views = ['0 14 380 222', '0 14 380 274', '0 10 380 284', '0 10 380 260', '0 6 380 224', '0 14 380 296']
  player(root, { label: '飛鏢射進吊著的木塊後一起往上擺，附速度和時間的圖、動量和能量的橫條', picks: ['全部', '一部分', '完全沒有'], steps, view: (n) => views[n], draw })
}

// ⑤ 軸釘在桿子的哪裡擺得最快（x＝軸到中心的距離，單位 L；週期單位 2π√(L/g)）
function pivot(root) {
  const L = 180, A = (14 * Math.PI) / 180, best = 1 / Math.sqrt(12), T = (x) => Math.sqrt((1 / 12 + x * x) / x), X = (t) => 0.03 + 0.47 * t
  const TQ = '<b class="b">拉回來的力矩</b>', IN = '<b class="a">難轉的程度</b>'
  const live = { live: '軸的位置，左邊是質心，右邊是端點', rate: (t) => 1 / T(X(t)), end: 1, ms: 1900 }
  const steps = [
    { say: () => '一根均勻的桿子繞著釘子擺。<br><b class="r">紅點是軸（pivot）</b>：釘住不動的地方。<br><b>黑白圓是質心（cm）</b>：桿子的正中間，重力作用在這裡。<br>軸釘在端點、靠近質心，還是兩者之間，擺得<b>最快</b>？先猜。', end: 0, ms: 1 },
    { say: (g) => `${g ? `你猜「${g}」。` : ''}三根一起放手：<b>軸在端點和質心之間的那根最快</b>，在端點的慢一點點，靠近質心的慢很多。<br>為什麼兩邊都會變慢？一邊一邊看。`, end: 4 * T(best), ms: 1900 },
    { ...live, start: (best - 0.03) / 0.47, say: () => `<b>把滑桿往左拖</b>，<b class="r">軸</b>就往<b>質心</b>靠，距離 <i>x</i> 變小。<br>${TQ}一路縮到快沒有，因為力臂 <i>x</i> 快變成 0。但${IN}<b>縮到剩 <i>I</i><sub>cm</sub> 就停了</b>，桿子還是有質量要轉。<br>幾乎沒有力拉它回來，所以<b>越來越慢</b>。` },
    { ...live, start: (best - 0.03) / 0.47, say: () => `<b>這次往右拖</b>，<b class="r">軸</b>離<b>質心</b>越來越遠，<i>x</i> 變大。<br>${TQ}跟 <i>x</i> 成正比，會變大。但${IN}多出來的 <i>Mx</i>² 跟 <i>x</i> 的<b>平方</b>成正比，<b>長得更快</b>。<br>越來越難轉，所以也變慢了。` },
    { ...live, start: 1, say: () => `兩邊都慢，最快的在中間。<b>自己拖，找到曲線最低的地方。</b><br>最低點在 <b style="white-space:nowrap"><i>x</i> = <i>L</i>/√12 ≈ 0.29 <i>L</i></b>，剛好是 <i>Mx</i>² 跟 <i>I</i><sub>cm</sub> <b>一樣大</b>的時候。` },
  ]
  const word = (x, y, t, c = '', at = 'middle') => `<text class="u" x="${x}" y="${y}" text-anchor="${at}" style="font-weight:700;${c && `fill:var(${c})`}">${t}</text>`
  /** 桿子中心在 (cx, cy)；軸在中心上面 x·L 的地方 */
  const bar = (cx, cy, x, q, l = L, full = true) => {
    const py = cy - x * l, at = (r) => [cx + r * Math.sin(q), py + r * Math.cos(q)], [a, b] = at(-(0.5 - x) * l), [c, d] = at((0.5 + x) * l), [e, f] = at(x * l)
    return line(cx, py, cx, cy + l / 2 + 10, 'stroke-dasharray="4 6" stroke-opacity=".35"') + line(a, b, c, d, 'stroke-width="14" stroke-linecap="round"') + `<path d="M${a} ${b}L${c} ${d}" stroke="var(--hw-hint-bg)" stroke-width="10" stroke-linecap="round"/>`
      + (full ? `<path d="M${cx} ${py}L${e} ${f}" stroke="var(--b)" stroke-width="4"/>` : '')
      // 質心：工程圖那種黑白四分圓；軸：紅色釘子
      + `<circle cx="${e}" cy="${f}" r="7" fill="var(--hw-bg)" stroke="currentColor" stroke-width="1.8"/><path d="M${e} ${f}v-7a7 7 0 0 1 7 7zM${e} ${f}v7a7 7 0 0 1 -7 -7z" fill="currentColor"/>`
      + `<circle cx="${cx}" cy="${py}" r="7" fill="var(--r)" stroke="var(--hw-bg)" stroke-width="1.5"/>`
      + word(cx - 13, py + 5, full ? '軸 pivot' : '軸', '--r', 'end') + word(Math.max(e, cx) + 13, f + 5, full ? '質心 cm' : '質心', '', 'start')
      + (full && x > 0.17 ? `<text x="${(cx + e) / 2 + 13}" y="${(py + f) / 2 + 3}" style="fill:var(--b);font-weight:700">x</text>` : '')
  }
  function draw(n, t, turns) {
    if (n < 2) return [[0.5, '端點'], [best, '兩者之間'], [0.05, '靠近質心']].map(([x, name], i) => {
      const cx = 65 + i * 125, k = t / T(x)
      return bar(cx, 112, x, A * Math.cos(2 * Math.PI * k), 170, false) + word(cx, 232, name) + (n ? `<text class="u" x="${cx}" y="253" text-anchor="middle">來回 ${Math.floor(k + 1e-6)} 次</text>` : '')
    }).join('')
    const x = X(t), q = A * Math.cos(2 * Math.PI * turns), cx = 78, cy = 112, ratio = T(x) / T(best)
    let o = bar(cx, cy, x, q) + word(cx, 236, `x = ${x.toFixed(2)} L`) + word(282, 236, `週期是最快的 ${ratio.toFixed(2)} 倍`)
    if (n < 4) {
      const W = 176, bx = 192, rect = (y, x0, w, c, op = 1) => `<rect x="${bx + x0}" y="${y}" width="${w}" height="24" fill="var(${c})" fill-opacity="${op}"/>`, box = (y) => `<rect x="${bx}" y="${y}" width="${W}" height="24" rx="2" fill="none" stroke="currentColor" stroke-opacity=".5"/>`
      o += word(bx, 48, '拉回來的力矩', '--b', 'start') + rect(56, 0, 2 * x * W, '--b') + box(56)
      o += word(bx, 126, '難轉的程度', '--a', 'start') + rect(134, 0, W / 4, '--a') + rect(134, W / 4, 3 * x * x * W, '--a', 0.45) + box(134)
      return o + `<text class="u" x="${bx + W / 8}" y="176" text-anchor="middle">Icm</text>` + (x > 0.17 ? `<text class="u" x="${bx + W / 4 + 1.5 * x * x * W}" y="176" text-anchor="middle">Mx²</text>` : '')
    }
    const gx = (a) => 200 + a * 320, gy = (a) => 172 - (T(a) / T(best) - 1) * 125
    let d = ''
    for (let a = 0.058; a <= 0.5001; a += 0.004) d += `${d ? 'L' : 'M'}${gx(a)} ${gy(a)}`
    o += line(200, 190, 368, 190, 'stroke-width="1.6"') + line(200, 190, 200, 34, 'stroke-width="1.6"') + '<text x="182" y="44">T</text><text x="362" y="210">x</text>' + `<path d="${d}" fill="none" stroke="var(--b)" stroke-width="3"/>`
    o += line(gx(best), gy(best), gx(best), 190, 'stroke-dasharray="4 4"') + `<text class="u" x="${gx(best)}" y="208" text-anchor="middle">0.29 L</text>`
    return o + (gy(x) > 30 ? `<circle cx="${gx(x)}" cy="${gy(x)}" r="7" fill="var(--r)"/>` : word(gx(x) + 8, 30, '↑ 高到畫不下', '--r', 'start'))
  }
  player(root, { label: '一根桿子繞著釘子擺，可以改變釘子的位置', picks: ['端點', '兩者之間', '靠近質心'], steps, view: (n) => (n === 0 ? '0 10 380 230' : n === 1 ? '0 10 380 250' : '0 10 380 234'), draw })
}

/** 題目裡的 AP 格子長條圖：<span data-bars="飛鏢,木塊|飛鏢,木塊"></span>，左邊動量 6 格、右邊動能 9 格 */
function bars(el) {
  const Y = 122, h = 11, w = 48
  const chart = (x0, rows, title, v) => `<text x="${x0 + w}" y="15" text-anchor="middle" style="font-weight:700">${title}</text>` + v.map((k, i) => `<rect x="${x0 + i * w + 8}" y="${Y - k * h}" width="${w - 16}" height="${k * h}" fill="var(${i ? '--p' : '--a'})"/><text x="${x0 + (i + 0.5) * w}" y="${Y + 15}" text-anchor="middle">${i ? 'block' : 'dart'}</text>`).join('')
    + Array.from({ length: rows }, (_, i) => line(x0, Y - (i + 1) * h, x0 + 2 * w, Y - (i + 1) * h, 'stroke-opacity=".35"')).join('') + line(x0, Y, x0 + 2 * w, Y, 'stroke-width="2"') + line(x0, Y, x0, Y - 9 * h - 4, 'stroke-width="2"')
  const [p, k] = el.dataset.bars.split('|').map((a) => a.split(',').map(Number))
  el.innerHTML = `<svg class="bars" viewBox="0 0 280 144" role="img" aria-label="momentum: dart ${p[0]}, block ${p[1]}; kinetic energy: dart ${k[0]}, block ${k[1]}" style="color:var(--hw-text)">${chart(20, 6, 'Momentum', p)}${chart(164, 9, 'Kinetic energy', k)}</svg>`
}

const kinds = { circle, pendulum, rod, dart, pivot }
for (const el of document.querySelectorAll('[data-bars]')) bars(el)
for (const el of document.querySelectorAll('[data-sim]')) kinds[el.dataset.sim]?.(el)
}
