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

/** 共用播放器。steps：每步 { say(猜的), end（t 播到多少）, ms（t 走 1 要幾毫秒）}；第 0 步是先猜。draw(step, t) 回傳 SVG 內容 */
function player(root, { label, picks, steps, view, draw: picture }) {
  let step = 0, guess = '', t = 0, playing = false, last = 0, id = 0
  root.className = 'sim'
  root.innerHTML = `<p class="say" aria-live="polite"></p><svg role="img" aria-label="${label}"></svg>
<div class="row pick">${picks.map((x) => `<button type="button">${x}</button>`).join('')}</div>
<div class="row run"><button type="button" class="play"></button><input type="range" min="0" max="1000" value="0" aria-label="時間"></div>
<div class="row"><button type="button" class="back">上一步</button><span class="n"></span><button type="button" class="next main">下一步</button></div>`
  const $ = (s) => root.querySelector(s)
  const done = () => t >= steps[step].end - 1e-6
  function draw() {
    $('svg').setAttribute('viewBox', view(step))
    $('svg').innerHTML = picture(step, t)
    $('input').value = (t / (steps[step].end || 1)) * 1000
    $('.play').textContent = playing ? '暫停' : done() ? '再看一次' : '播放'
  }
  function go(n) {
    step = n; t = 0; playing = !calm && n > 0
    const end = n === steps.length - 1
    $('.say').innerHTML = steps[n].say(guess)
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
      t += (now - last) / steps[step].ms; last = now
      if (done()) { t = steps[step].end; playing = false }
      draw(); if (playing) id = requestAnimationFrame(f)
    }
    cancelAnimationFrame(id); id = requestAnimationFrame(f)
  }
  $('.pick').addEventListener('click', (e) => { if (e.target.tagName !== 'BUTTON') return; guess = e.target.textContent; go(1) })
  $('.play').addEventListener('click', () => { if (done()) t = 0; playing = !playing; draw(); if (playing) tick() })
  $('input').addEventListener('input', (e) => { playing = false; t = (e.target.value / 1000) * steps[step].end; draw() })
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

// ④ 飛鏢射木塊：碰撞看動量，上擺看能量（M = 3m。時間軸 s：0–1 飛過去，1 射中，1–2 擺到最高點）
function dart(root) {
  const PX = 190, PY = 24, L = 170, A = (28 * Math.PI) / 180, W = 250, P = '<b class="a">動量</b>', E = '<b class="b">能量</b>'
  const steps = [
    { say: () => '飛鏢 <i>m</i> 以 <i>v</i>₀ 射進吊著的木塊 <i>M</i> = 3<i>m</i>，留在裡面，一起往上擺。<br>飛鏢原本的動能，有多少變成最後的高度？先猜。', end: 0, ms: 1 },
    { say: (g) => `${g ? `你猜「${g}」。` : ''}看下面的${E}：射中的那一瞬間突然少掉一大截，<b>最後只有 1/4 變成高度</b>。<br>所以這件事要<b>切成兩段</b>看：射中的瞬間、往上擺。`, end: 2, ms: 2600 },
    { say: () => `<b>第一段：射中的瞬間</b>（慢動作）。飛鏢鑽進木頭，摩擦生熱，${E}不守恆。<br>水平方向沒有外力，所以${P}<b>守恆</b>：<i>mv</i>₀ = 4<i>mv</i>，<i>v</i> = <i>v</i>₀/4。`, end: 0.6, ms: 9000 },
    { say: () => `<b>第二段：往上擺</b>。繩子的拉力一直跟運動方向垂直，不作功，只有重力作功，所以${E}<b>守恆</b>：動能慢慢換成位能。<br>${P}反而變成 0，因為重力和拉力都是外力。`, end: 1, ms: 5000 },
    { say: () => '如果偷懶，一條式子從頭寫到尾：½<i>mv</i>₀² = 4<i>mgh</i>，就等於說沒有生熱，會算出虛線那麼高，是真正高度的 <b>4 倍</b>。<br>所以順序是：<b>先用動量算出 <i>v</i>，再用能量算出 <i>h</i></b>。', end: 2, ms: 2600 },
  ]
  const at = (n, t) => (n === 2 ? 0.6 + t : n === 3 ? 1 + t : t)
  const body = (q, more = '') => `<g transform="rotate(${(-q * 180) / Math.PI} ${PX} ${PY})" ${more}>` + line(PX, PY, PX, PY + L - 17, 'stroke-width="2"') + `<rect x="${PX - 22}" y="${PY + L - 17}" width="44" height="34" rx="3" fill="var(--hw-hint-bg)" stroke="currentColor" stroke-width="2"/>`
  const arrow = (x, y, w, l) => `<path d="M${x} ${y}h${w}m-7 -5l7 5l-7 5" fill="none" stroke="var(--a)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><text x="${x + w / 2}" y="${y - 9}" text-anchor="middle">${l}</text>`
  const dartAt = (x) => { const y = PY + L; return line(x - 42, y, x, y, 'stroke-width="4"') + `<path d="M${x + 10} ${y}l-14 -5v10z" fill="currentColor"/><path d="M${x - 42} ${y}l-9 -7m9 7l-9 7m18 -7l-9 -7m9 7l-9 7" stroke="currentColor" stroke-width="2" fill="none"/>` }
  function draw(n, t) {
    const s = at(n, t), hit = s >= 1, u = Math.min(1, Math.max(0, s - 1)), q = hit ? A * Math.sin((u * Math.PI) / 2) : 0
    const U = hit ? (1 - Math.cos(q)) / (1 - Math.cos(A)) / 4 : 0, K = hit ? 1 / 4 - U : 1, mom = hit ? Math.sqrt(Math.max(0, K * 4)) : 1
    let o = line(PX - 50, PY, PX + 50, PY, 'stroke-width="3"')
    if (n === 4) {
      const g = Math.acos(1 - 4 * (1 - Math.cos(A))), y = (r) => PY + L * Math.cos(r)
      o += body(g, 'opacity=".45" stroke-dasharray="5 5"') + '</g>' + [[A, 'h'], [g, '4h']].map(([r, l], i) => line(28 + i * 34, PY + L, 28 + i * 34, y(r), 'stroke-width="2"') + line(20 + i * 34, y(r), PX + L * Math.sin(r), y(r), 'stroke-dasharray="3 5" stroke-opacity=".5"') + `<text x="${28 + i * 34}" y="${y(r) - 7}" text-anchor="middle">${l}</text>`).join('')
    }
    o += body(q) + (hit ? dartAt(PX - 6) : '') + '</g>'
    if (!hit) o += dartAt(66 + 96 * s)
    if (n === 0) o += arrow(40, PY + L - 24, 60, 'v₀')
    if (n === 2) o += hit ? arrow(PX + 34, PY + L, 22, 'v₀/4') : arrow(66 + 96 * s - 50, PY + L - 22, 88, 'v₀')
    o += `<text class="u" x="${PX + 28}" y="${PY + L + 34}" ${n === 0 ? '' : 'display="none"'}>M = 3m</text>`
    if (!n) return o
    const bar = (y, l, c, parts) => `<text class="u" x="12" y="${y + 14}" style="font-weight:700;fill:var(${c})">${l}</text><rect x="62" y="${y}" width="${W}" height="18" rx="3" fill="none" stroke="currentColor" stroke-opacity=".4"/>` + parts
    o += bar(234, '動量', '--a', `<rect x="62" y="234" width="${W * mom}" height="18" rx="3" fill="var(--a)"/>`)
    o += bar(266, '能量', '--b', `<rect x="62" y="266" width="${W * K}" height="18" fill="var(--b)"/><rect x="${62 + W * K}" y="266" width="${W * U}" height="18" fill="var(--b)" fill-opacity=".35"/>` + (hit ? `<text class="u" x="${62 + W * 0.625}" y="280" text-anchor="middle">生熱、變形 3/4</text>` : ''))
    o += `<text class="u" x="62" y="302">${hit ? (u > 0.97 ? '位能' : u < 0.05 ? '動能' : '動能＋位能') : '動能'}</text>`
    return o
  }
  player(root, { label: '飛鏢射進吊著的木塊後一起往上擺，下面兩條橫條是動量和能量', picks: ['全部', '一部分', '完全沒有'], steps, view: (n) => (n ? '0 14 380 294' : '0 14 380 222'), draw })
}

const kinds = { circle, pendulum, rod, dart }
for (const el of document.querySelectorAll('[data-sim]')) kinds[el.dataset.sim]?.(el)
}
