// 學生上課紀錄（TutorBoard repo 的 class-cf/web，部署時複製到 github.io 的 class/）。
// 這裡沒有任何學生資料：代碼對了，雲端（class-cf/src）才給內容。
// 老師代碼進來先看到學生清單；選了學生，網址多 ?s=編號（重新整理、上一頁都照網址）。編號不是秘密：沒有老師代碼打不開。
// ?p=編號＝一堂的備課（只有老師代碼打得開）。
// 網址 # 後面：空白＝最新一堂、#2026-12-21＝那一堂、#2026-12-21/p3＝那一堂的白板第 3 頁（放大檢視）、#list＝所有上課紀錄、#boards＝所有白板、#ask＝拍題目來問（內容有 ask 的學生才有）
const API = document.querySelector('meta[name=api]').content
const KEY = 'class.code'
const $ = (id) => document.getElementById(id)
const store = {
  get: () => { try { return localStorage.getItem(KEY) } catch { return null } },
  set: (v) => { try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY) } catch { /* 無痕模式：這次有效就好 */ } },
}

// 介面語言：學生的內容帶 lang（代碼.md 的「介面」欄，沒寫＝中文）。還沒輸入代碼時看上次的，沒有就看瀏覽器語言
const ZH = {
  records: '上課紀錄', intro: '輸入老師給你的代碼，看自己上過的課。', code: '代碼', open: '打開', opening: '打開中…',
  latest: '最新一堂', boardsTab: '白板', out: '換代碼', tabs: '切換', all: '所有上課紀錄',
  offline: '連不上，檢查網路後再試一次。', wrong: '代碼不對，再看一次老師給你的代碼。', empty: '請輸入代碼。', length: '代碼是 8 個字，再看一次老師給你的代碼。',
  tooMany: (m) => `試太多次了，${m} 分鐘後再試。`, down: '現在打不開，等一下再試；還是不行就跟老師說。',
  day: (l) => `${l.day}（${l.weekday}）`, nth: (n) => `第 ${n} 堂`, sep: '・',
  boardChip: (n) => `白板 ${n} 頁`, points: '重點', homework: '作業', colon: '：', openHomework: '打開作業', next: '下次上課',
  board: '上課白板', openPdf: '打開 PDF', savePdf: '下載 PDF', pdfName: (d) => `${d} 上課白板.pdf`, fix: '白板更正', hint: '點一頁可以放大，左右翻頁。',
  pageAlt: (i, n) => `上課白板第 ${i} 頁，共 ${n} 頁`, noBoard: '白板還沒放上來', pointsTitle: '這堂的重點', noPoints: '重點還沒整理好',
  older: '← 上一堂', newer: '下一堂 →', pn: '上一堂、下一堂', listSub: (n) => `共 ${n} 堂，新的在上面。`,
  boardsSub: (n) => (n ? `${n} 堂有白板，點一下從第 1 頁開始看。` : '白板還沒放上來。'), nPages: (n) => `${n} 頁`,
  vTitle: (d) => `${d} 白板`, docTitle: (d) => `${d} 上課紀錄`, close: '關閉', zoomIn: '放大', zoomOut: '縮小', prevPage: '上一頁', nextPage: '下一頁',
  askTab: '問題', askTitle: '不會的題目', askSub: '拍下來就會送給老師，上課直接講。一題一張，可以一次選很多張。', askPaste: '用電腦也可以直接貼上截圖。', askCam: '拍照', askPick: '選照片',
  askOpen: (n) => `還沒講（${n} 題）`, askDone: (n) => `講過、會了（${n} 題）`, askNone: '目前沒有題目。', askWhy: '卡在哪（可以不選）',
  why: { blank: '完全沒頭緒', stuck: '算到一半卡住', answer: '答案不一樣', solution: '看不懂解答' },
  askNote: '想跟老師說的話（可以不寫）', askAdd: '這題再加一張', askDel: '刪掉', askDelSure: '刪掉這一題？照片也會一起刪掉。', askGot: '我會了', askTaught: '講完了', askBack: '放回還沒講',
  askSending: '送出中…', askFail: '這張沒送出去。', askRetry: '再送一次', askDrop: '不要了', askBad: '這張照片打不開，換一張試試。', askFull: '還沒講的題目太多了，先刪掉幾題，或跟老師說。', askMax: '一題最多 6 張。',
  askLoad: '題目讀不出來，檢查網路後再試一次。', askSave: '剛剛的更改沒存到，再試一次。', askPhoto: (i, n) => `題目照片 ${i}，共 ${n} 張，點一下放大`, askPrev: '要送出的照片',
}
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`
const WEEK = { 日: 'Sun', 一: 'Mon', 二: 'Tue', 三: 'Wed', 四: 'Thu', 五: 'Fri', 六: 'Sat' }
const EN = {
  records: 'Lessons', intro: 'Enter the code from your teacher to see your lessons.', code: 'Code', open: 'Open', opening: 'Opening…',
  latest: 'Latest', boardsTab: 'Whiteboards', out: 'Change code', tabs: 'Sections', all: 'All lessons',
  offline: 'No connection. Check your network and try again.', wrong: 'That code is not right. Check the code from your teacher.', empty: 'Enter your code.', length: 'The code has 8 characters. Check the code from your teacher.',
  tooMany: (m) => `Too many tries. Try again in ${plural(m, 'minute')}.`, down: 'This page can’t open right now. Try again soon, or tell your teacher.',
  day: (l) => `${WEEK[l.weekday] ?? ''} ${l.day}`.trim(), nth: (n) => `Lesson ${n}`, sep: ' · ',
  boardChip: (n) => `Whiteboard: ${plural(n, 'page')}`, points: 'Key points', homework: 'Homework', colon: ': ', openHomework: 'Open homework', next: 'Next lesson',
  board: 'Whiteboard', openPdf: 'Open PDF', savePdf: 'Download PDF', pdfName: (d) => `${d} whiteboard.pdf`, fix: 'Corrections', hint: 'Tap a page to make it bigger. Swipe to change pages.',
  pageAlt: (i, n) => `Whiteboard page ${i} of ${n}`, noBoard: 'The whiteboard is not here yet.', pointsTitle: 'Key points', noPoints: 'The key points are not ready yet.',
  older: '← Previous', newer: 'Next →', pn: 'Previous and next lesson', listSub: (n) => `${plural(n, 'lesson')}, newest first.`,
  boardsSub: (n) => (n ? `${plural(n, 'lesson')} with a whiteboard. Tap one to start from page 1.` : 'No whiteboards yet.'), nPages: (n) => plural(n, 'page'),
  vTitle: (d) => `${d} whiteboard`, docTitle: (d) => `${d} lesson`, close: 'Close', zoomIn: 'Zoom in', zoomOut: 'Zoom out', prevPage: 'Previous page', nextPage: 'Next page',
  askTab: 'Questions', askTitle: 'Questions for class', askSub: 'Take a photo and it goes to your teacher. One problem per photo. You can pick many at once.', askPaste: 'On a computer you can also paste a screenshot.', askCam: 'Take photo', askPick: 'Choose photos',
  askOpen: (n) => `To go over (${n})`, askDone: (n) => `Done (${n})`, askNone: 'No questions yet.', askWhy: 'Where are you stuck? (optional)',
  why: { blank: 'No idea how to start', stuck: 'Stuck partway', answer: 'My answer is different', solution: 'I don’t get the solution' },
  askNote: 'Anything to tell your teacher? (optional)', askAdd: 'Add a photo', askDel: 'Delete', askDelSure: 'Delete this question and its photos?', askGot: 'I get it now', askTaught: 'Done', askBack: 'Move back',
  askSending: 'Sending…', askFail: 'This photo was not sent.', askRetry: 'Send again', askDrop: 'Discard', askBad: 'This photo can’t be opened. Try another one.', askFull: 'Too many open questions. Delete a few, or tell your teacher.', askMax: 'Up to 6 photos per question.',
  askLoad: 'Your questions can’t load. Check your network and try again.', askSave: 'That change was not saved. Try again.', askPhoto: (i, n) => `Photo ${i} of ${n}, tap to enlarge`, askPrev: 'Photo to send',
}
const LANG_KEY = 'class.lang'
let T = ZH
function setLang(lang) {
  T = lang === 'en' ? EN : ZH
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-Hant'
  for (const e of document.querySelectorAll('[data-t]')) e.textContent = T[e.dataset.t]
  for (const e of document.querySelectorAll('[data-tl]')) e.setAttribute('aria-label', T[e.dataset.tl])
}
function firstLang() {
  let saved = null
  try { saved = localStorage.getItem(LANG_KEY) } catch { /* 無痕模式 */ }
  return saved ?? (/^zh/i.test(navigator.language || 'zh') ? 'zh' : 'en')
}

let data = null
let loadedAt = 0
let shown = null // 目前畫出來的是哪一堂（同一堂開關白板檢視時不重畫）
let viewerPushed = false // 白板檢視是在這個頁面裡點開的（關掉＝上一頁）

const picked = new URLSearchParams(location.search).get('s') // 老師選的學生
const pickedPrep = new URLSearchParams(location.search).get('p') // 老師選的備課

const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props)
  e.append(...kids.filter((k) => k != null))
  return e
}
// html 只來自老師自己的上架工具（class-cf/tools/publish.mjs）
const html = (tag, s, props = {}) => el(tag, { ...props, innerHTML: s })
const fileUrl = (name, dl) => `${API}/f/${data.token}/${name}${dl ? `?dl=${encodeURIComponent(dl)}` : ''}`
const when = (l) => `${l.n ? `${T.nth(l.n)}${T.sep}` : ''}${T.day(l)}`
const pages = (l) => l.boards?.length ?? 0

function show(which) {
  for (const id of ['gate', 'loading', 'admin', 'prep', 'app']) $(id).hidden = id !== which
}

function askCode(message = '') {
  data = null
  shown = null
  $('viewer').hidden = true
  document.body.classList.remove('noscroll')
  document.title = T.records
  $('err').textContent = message
  $('code').setAttribute('aria-invalid', String(!!message))
  show('gate')
  $('code').focus()
}

async function open(code) {
  let r
  try {
    r = await fetch(`${API}/open`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code, ...(picked ? { student: picked } : {}), ...(pickedPrep ? { prep: pickedPrep } : {}) }) })
  } catch {
    return T.offline
  }
  if (r.status === 401) { store.set(null); return T.wrong }
  if (r.status === 429) {
    const { retryMs } = await r.json().catch(() => ({}))
    return T.tooMany(Math.max(1, Math.ceil((retryMs ?? 900000) / 60000)))
  }
  if (!r.ok) return T.down
  data = await r.json()
  loadedAt = Date.now()
  store.set(code)
  const lang = data.lang === 'en' ? 'en' : 'zh'
  // 老師看學生的畫面時不記：老師自己的輸入代碼頁還是中文
  if (!data.admin) try { localStorage.setItem(LANG_KEY, lang) } catch { /* 無痕模式 */ }
  setLang(lang)
  return null
}

/** 代碼對了 → 老師看學生清單，學生（或老師選好學生）看上課紀錄 */
function enter() {
  if (data.prep) {
    renderPrep()
    return show('prep')
  }
  if (data.students) {
    renderStudents()
    return show('admin')
  }
  $('back').hidden = !data.admin
  $('out').hidden = !!data.admin
  $('tab-ask').hidden = !data.ask
  shown = null
  render()
  show('app')
  for (const id of ['ask-open', 'ask-done', 'ask-new']) $(id).replaceChildren() // 換了學生，不要留著上一位的
  if (data.ask) askLoad()
}

// ---- 備課：清單在學生清單上面，點進去是重點＋整份講義。只有中文（只有老師看）
const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Taipei' })
const stageChip = (s) => el('span', { className: `chip${s.startsWith('待確認') ? ' wait' : ''}`, textContent: s })
function renderPreps() {
  const all = data.preps ?? []
  const now = today()
  const groups = [['今天的課', all.filter((p) => p.date === now)], ['接下來', all.filter((p) => p.date > now).reverse()], ['之前備的課', all.filter((p) => p.date < now)]]
  $('preps').hidden = !all.length
  $('preps').replaceChildren(...groups.filter(([, g]) => g.length).flatMap(([title, g]) => [
    el('h2', { textContent: title }),
    el('ol', { className: 'cards' }, ...g.map((p) => el('li', {}, el('a', { className: 'card stu', href: `?p=${p.id}` },
      el('span', { className: 'cb' },
        el('span', { className: 'sn' }, el('strong', { textContent: p.name }), el('span', { textContent: `${p.date === now ? '' : `${p.day}（${p.weekday}）`}${p.time}` })),
        html('span', p.titleHtml, { className: 'sl' }),
        el('span', { className: 'chips' }, p.n ? chip(`第 ${p.n} 堂`) : null, p.stage ? stageChip(p.stage) : null)),
      el('span', { className: 'go', ariaHidden: 'true', textContent: '›' }))))),
  ]))
}
function renderPrep() {
  const p = data
  document.title = `${p.day} ${p.name} 備課`
  $('p-name').textContent = p.name
  $('p-when').textContent = `${p.day}（${p.weekday}）${p.time}`
  const at = new Date(p.updated).toLocaleString('zh-TW', { timeZone: 'Asia/Taipei', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false })
  const to = (label, id) => el('button', { type: 'button', textContent: label, onclick: () => document.getElementById(id).scrollIntoView({ block: 'start' }) })
  $('p-jump').replaceChildren(to('重點', 'p-top'), ...p.pages.map((g, i) => to(`${i + 1} ${g.title}`, `p-${i + 1}`)))
  const all = el('button', { type: 'button', className: 'btn second', textContent: '展開全部解答' })
  all.addEventListener('click', () => {
    const on = all.textContent.startsWith('展開')
    for (const d of $('p-body').querySelectorAll('.pcard details')) d.open = on
    all.textContent = on ? '收起全部解答' : '展開全部解答'
  })
  const sum = (g) => g.cards.reduce((a, c) => a + c.minutes, 0)
  $('p-body').replaceChildren(
    el('header', { id: 'p-top' },
      html('h1', p.titleHtml, { className: 't', tabIndex: -1 }),
      el('p', { className: 'chips' }, p.n ? chip(`第 ${p.n} 堂`) : null, p.stage ? stageChip(p.stage) : null, chip(`${at} 放上來`))),
    p.focusHtml ? html('section', p.focusHtml, { className: 'pmd focus' }) : null,
    p.planHtml ? el('details', { className: 'plan', open: !p.focusHtml }, el('summary', { textContent: '完整課案（時間分配、作業結果、課前檢查）' }), html('div', p.planHtml, { className: 'pmd' })) : null,
    p.pages.length ? el('p', { className: 'row' }, all) : el('div', { className: 'none', textContent: '這堂還沒有講義' }),
    ...p.pages.map((g, i) => el('section', { id: `p-${i + 1}`, className: 'ppage' },
      el('h2', {}, `${i + 1}　${g.title}`, sum(g) ? el('span', { textContent: `${sum(g)} 分` }) : null),
      ...g.cards.map((c) => el('div', { className: `pcard${c.level === '進階' ? ' hard' : ''}` },
        g.cards.length > 1 || c.minutes ? el('p', { className: 'pc' }, html('span', c.titleHtml), c.minutes ? el('span', { textContent: `${c.minutes} 分` }) : null) : null,
        html('div', c.html, { className: 'pmd' }))))))
  for (const im of $('p-body').querySelectorAll('img[data-file]')) im.src = fileUrl(im.dataset.file) // 不用 lazy：邊捲邊長高，按頁名會跳錯位置
}

function renderStudents() {
  renderPreps()
  document.title = '學生'
  $('admin-sub').textContent = data.students.length ? `${data.students.length} 位，最近上課的在上面。點一位，看到的就是他打開的畫面。` : '還沒有學生上架。'
  $('students').replaceChildren(...data.students.map((s) => el('li', {}, el('a', { className: 'card stu', href: `?s=${s.sid}` },
    el('span', { className: 'cb' },
      el('span', { className: 'sn' }, el('strong', { textContent: s.name }), el('span', { textContent: s.course ?? '' })),
      s.last ? el('span', { className: 'sl' }, `最近 ${s.last.day}（${s.last.weekday}）　`, html('span', s.last.shortHtml)) : null,
      el('span', { className: 'chips' }, chip(`${s.count} 堂`), s.boards ? chip(`${s.boards} 堂有白板`) : null, s.waiting ? el('span', { className: 'chip wait', textContent: `${s.waiting} 題還沒講` }) : null)),
    el('span', { className: 'go', ariaHidden: 'true', textContent: '›' })))))
}

/** 網址 # 後面 → 要看什麼 */
function route() {
  const h = decodeURIComponent(location.hash.slice(1))
  if (h === 'list' || h === 'all') return { view: 'list' }
  if (h === 'boards') return { view: 'boards' }
  if (h === 'ask' && data.ask) return { view: 'ask' }
  const [date, p] = h.split('/')
  const lesson = data.lessons.find((x) => x.date === date) ?? data.lessons[0]
  const page = /^p\d+$/.test(p ?? '') ? Math.min(pages(lesson), Math.max(1, Number(p.slice(1)))) : 0
  return { view: 'lesson', lesson, page }
}

const chip = (text) => el('span', { className: 'chip', textContent: text })
const chips = (l) => [pages(l) ? chip(T.boardChip(pages(l))) : null, l.pointsHtml ? chip(T.points) : null, l.homework ? chip(T.homework) : null]

function renderLesson(l) {
  $('list').replaceChildren(...data.lessons.map((x) => {
    const a = el('a', { href: `#${x.date}` }, el('span', { className: 'd', textContent: x.day }), html('span', x.shortHtml))
    if (x === l) a.setAttribute('aria-current', 'page')
    return el('li', {}, a)
  }))
  const jump = (label, id) => el('button', { className: 'chip go', type: 'button', textContent: label, onclick: () => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }) })
  const out = [el('header', {},
    el('p', { className: 'when', textContent: when(l) }),
    html('h1', l.titleHtml, { className: 't', tabIndex: -1 }),
    el('p', { className: 'chips' }, pages(l) ? jump(T.boardChip(pages(l)), 'sec-board') : null, l.pointsHtml ? jump(T.points, 'sec-points') : null, l.nextHtml ? jump(T.next, 'sec-next') : null))]
  if (l.homework) out.push(el('section', { className: 'hw' },
    el('div', {}, el('p', {}, el('strong', { textContent: `${T.homework}${l.homework.title ? `${T.colon}${l.homework.title}` : ''}` })),
      l.homework.note ? el('p', { className: 's', textContent: l.homework.note }) : null),
    el('a', { className: 'btn', href: l.homework.url, target: '_blank', rel: 'noopener', textContent: T.openHomework })))

  out.push(el('h2', { id: 'sec-board', textContent: T.board }))
  if (l.pdf) out.push(el('p', { className: 'row' },
    el('a', { className: 'btn', href: fileUrl(l.pdf), target: '_blank', rel: 'noopener', textContent: T.openPdf }),
    el('a', { className: 'btn second', href: fileUrl(l.pdf, T.pdfName(l.date)), textContent: T.savePdf })))
  if (l.fixHtml) out.push(el('div', { className: 'fix' }, el('strong', { textContent: T.fix }), html('div', l.fixHtml, { className: 'md' })))
  if (pages(l)) {
    out.push(el('p', { className: 'hint', textContent: T.hint }))
    out.push(...l.boards.map((b, i) => el('a', { className: 'page', href: `#${l.date}/p${i + 1}` },
      el('img', { loading: i ? 'lazy' : 'eager', width: b.w, height: b.h, alt: T.pageAlt(i + 1, l.boards.length), src: fileUrl(b.f) }),
      el('span', { className: 'pno', textContent: `${i + 1} / ${l.boards.length}` }))))
  }
  if (!l.pdf && !pages(l)) out.push(el('div', { className: 'none', textContent: l.noBoard ?? T.noBoard }))

  out.push(el('h2', { id: 'sec-points', textContent: T.pointsTitle }))
  out.push(l.pointsHtml ? html('div', l.pointsHtml, { className: 'md' }) : el('div', { className: 'none', textContent: T.noPoints }))
  if (l.nextHtml) out.push(el('h2', { id: 'sec-next', textContent: `${T.next}${l.nextWhen ? `${T.colon}${l.nextWhen}` : ''}` }), html('div', l.nextHtml, { className: 'md' }))

  // 上一堂、下一堂（lessons 是新的在前面）
  const i = data.lessons.indexOf(l)
  const side = (x, label, cls) => x ? el('a', { className: cls, href: `#${x.date}` }, el('span', { className: 'd', textContent: `${label}${T.sep}${x.day}` }), html('span', x.shortHtml)) : el('span', {})
  if (data.lessons.length > 1) out.push(el('nav', { className: 'pn', ariaLabel: T.pn }, side(data.lessons[i + 1], T.older, 'older'), side(data.lessons[i - 1], T.newer, 'newer')))
  $('lesson').replaceChildren(...out)
  for (const im of $('lesson').querySelectorAll('img[data-file]')) im.src = fileUrl(im.dataset.file)
}

function renderList() {
  $('list-sub').textContent = T.listSub(data.lessons.length)
  $('cards').replaceChildren(...data.lessons.map((l) => el('li', {}, el('a', { className: 'card', href: `#${l.date}` },
    el('span', { className: 'cd' }, el('strong', { textContent: l.day }), el('span', { textContent: T === EN ? WEEK[l.weekday] : `（${l.weekday}）` })),
    el('span', { className: 'cb' }, html('span', l.titleHtml, { className: 'ct' }), el('span', { className: 'chips' }, l.n ? chip(T.nth(l.n)) : null, ...chips(l)))))))
}

function renderBoards() {
  const has = data.lessons.filter(pages)
  $('boards-sub').textContent = T.boardsSub(has.length)
  $('grid').replaceChildren(...has.map((l, i) => {
    const t = l.thumb ?? l.boards[0]
    return el('li', {}, el('a', { className: 'bcard', href: `#${l.date}/p1` },
      el('span', { className: 'thumb' }, el('img', { loading: i < 4 ? 'eager' : 'lazy', width: t.w, height: t.h, alt: '', src: fileUrl(t.f) })),
      el('span', { className: 'bd', textContent: `${T.day(l)}${T.sep}${T.nPages(pages(l))}` }), html('span', l.shortHtml, { className: 'bt' })))
  }))
}

// ---- 白板放大檢視：左右滑或按 ‹ › 翻頁
let vLesson = null
const vIndex = () => Math.round($('v-strip').scrollLeft / Math.max(1, $('v-strip').clientWidth))
function vUpdate() {
  if (!vLesson) return
  const i = Math.min(pages(vLesson) - 1, Math.max(0, vIndex()))
  $('v-count').textContent = `${i + 1} / ${pages(vLesson)}`
  $('v-prev').disabled = vAt() === 0
  $('v-next').disabled = vAt() === pages(vLesson) - 1
  const want = `#${vLesson.date}/p${i + 1}`
  if (location.hash !== want) try { history.replaceState(history.state, '', want) } catch { /* Safari 一下子換太多次會擋：網址沒跟上不影響翻頁 */ }
}
let vWant = null // 正在滑過去的那一頁（連按兩下〔下一頁〕要走兩頁，不能照還沒滑到的位置算）
const vAt = () => vWant ?? vIndex()
function vGo(i, smooth = true) {
  const s = $('v-strip')
  i = Math.min(pages(vLesson) - 1, Math.max(0, i))
  vWant = smooth && i !== vIndex() ? i : null
  s.scrollTo({ left: i * s.clientWidth, behavior: smooth ? 'smooth' : 'instant' })
}
function openViewer(l, page) {
  if (vLesson !== l) {
    vLesson = l
    $('v-title').textContent = T.vTitle(l.day)
    $('v-strip').replaceChildren(...l.boards.map((b, i) => el('div', { className: 'vp' },
      el('img', { loading: Math.abs(i - (page - 1)) <= 1 ? 'eager' : 'lazy', width: b.w, height: b.h, alt: T.pageAlt(i + 1, l.boards.length), src: fileUrl(b.f) }))))
  }
  const first = $('viewer').hidden
  $('viewer').hidden = false
  document.body.classList.add('noscroll')
  if (first || vIndex() !== page - 1) vGo(page - 1, false)
  vUpdate()
  if (first) $('v-close').focus()
}
function closeViewer() {
  if ($('viewer').hidden) return
  $('viewer').hidden = true
  $('viewer').classList.remove('zoom')
  $('v-zoom').setAttribute('aria-pressed', 'false')
  $('v-zoom').textContent = T.zoomIn
  document.body.classList.remove('noscroll')
  vLesson = null
}
function leaveViewer() {
  if (!vLesson) return
  if (viewerPushed) return history.back()
  location.replace(`#${vLesson.date}`)
}
$('v-close').addEventListener('click', leaveViewer)
$('v-prev').addEventListener('click', () => vGo(vAt() - 1))
$('v-next').addEventListener('click', () => vGo(vAt() + 1))
$('v-zoom').addEventListener('click', () => {
  const on = $('viewer').classList.toggle('zoom')
  $('v-zoom').setAttribute('aria-pressed', String(on))
  $('v-zoom').textContent = on ? T.zoomOut : T.zoomIn
})
$('v-strip').addEventListener('scroll', () => requestAnimationFrame(() => { if (vWant === vIndex()) vWant = null; vUpdate() }), { passive: true })
$('v-strip').addEventListener('pointerdown', () => { vWant = null }) // 手指自己滑的時候不照按鈕的目標算
addEventListener('resize', () => { if (vLesson) vGo(Number(location.hash.split('/p')[1] ?? 1) - 1, false) })
addEventListener('keydown', (e) => {
  if ($('viewer').hidden) return
  if (e.key === 'Escape') leaveViewer()
  if (e.key === 'ArrowLeft') vGo(vAt() - 1)
  if (e.key === 'ArrowRight') vGo(vAt() + 1)
})
// 在頁面裡點白板的那一頁：記下來，關掉檢視時回到原本的位置
document.addEventListener('click', (e) => { if (e.target.closest?.('a.page, a.bcard')) viewerPushed = true })

/** 照網址畫出畫面。回傳這次是不是換了畫面（要不要捲回最上面） */
function render() {
  const r = route()
  $('name').textContent = data.name
  $('course').textContent = data.course ?? ''
  for (const v of ['lesson', 'list', 'boards', 'ask']) {
    $(`view-${v}`).hidden = v !== r.view
    const on = v === r.view && (v !== 'lesson' || r.lesson === data.lessons[0])
    on ? $(`tab-${v}`).setAttribute('aria-current', 'page') : $(`tab-${v}`).removeAttribute('aria-current')
  }
  const key = r.view === 'lesson' ? r.lesson.date : r.view
  const changed = key !== shown
  if (r.view === 'lesson') {
    if (changed) renderLesson(r.lesson)
    document.title = T.docTitle(r.lesson.day)
    r.page ? openViewer(r.lesson, r.page) : closeViewer()
  } else {
    closeViewer()
    if (r.view === 'list') renderList()
    if (r.view === 'boards') renderBoards()
    document.title = { list: T.records, boards: T.board, ask: T.askTitle }[r.view]
  }
  if ($('viewer').hidden) viewerPushed = false
  shown = key
  return changed
}

// ---- 問題：拍了（選了）就送出；卡在哪、想說的話之後再補。老師看的是同一頁，多〔複製圖片〕，〔我會了〕變成〔講完了〕
// 卡片一張一張加、一張一張移，不整頁重畫：送照片的同時可以在別張打字
let askAt = 0
let askBusy = 0 // 還在送的張數
const askUrl = (path = '') => `${API}/ask/${data.token}${path}`
/** 連結過期就重新拿一次再試 */
async function askCall(path, init) {
  let r = await fetch(askUrl(path), init)
  if (r.status === 403 && store.get() && !(await open(store.get())) && data.token) r = await fetch(askUrl(path), init)
  if (!r.ok) throw Object.assign(new Error('ask'), { code: (await r.json().catch(() => ({}))).error })
  return r.json()
}
const askErr = (text = '') => { $('ask-err').textContent = text }
const newKey = () => [...crypto.getRandomValues(new Uint8Array(6))].map((b) => b.toString(16).padStart(2, '0')).join('')

function askCount() {
  const [open, done] = ['ask-open', 'ask-done'].map((id) => $(id).querySelectorAll('.q').length)
  $('ask-h-open').textContent = T.askOpen(open)
  $('ask-h-done').textContent = T.askDone(done)
  $('ask-past').hidden = !done
  $('ask-n').hidden = !open
  $('ask-n').textContent = open
  const none = $('ask-open').querySelector('.none')
  if (open) none?.remove()
  else if (!none) $('ask-open').append(el('div', { className: 'none', textContent: T.askNone }))
}

async function askLoad() {
  askAt = Date.now()
  $('ask-sub').textContent = [T.askSub, matchMedia('(pointer:fine)').matches ? T.askPaste : ''].join(T === EN ? ' ' : '')
  $('ask-cam').hidden = !matchMedia('(any-pointer:coarse)').matches
  const sid = data.token.split('.')[0]
  let list
  try { list = (await askCall('')).questions } catch { return askErr(T.askLoad) }
  // 正在送、正在打字就先不換：下次打開再更新
  if (askBusy || data?.token?.split('.')[0] !== sid || $('view-ask').contains(document.activeElement) && document.activeElement.matches('textarea')) return
  askErr()
  for (const done of [false, true]) $(done ? 'ask-done' : 'ask-open').replaceChildren(...list.filter((q) => q.done === done).map(askCard))
  askCount()
}

function askCard(q) {
  const shots = el('div', { className: 'shots' })
  const drawShots = () => shots.replaceChildren(...q.photos.map((f, i) => {
    const src = askUrl(`/${q.id}/${f}`)
    const a = el('a', { href: src, target: '_blank', rel: 'noopener' }, el('img', { loading: 'lazy', alt: T.askPhoto(i + 1, q.photos.length), src }))
    return el('div', { className: 'shot' }, a, data.admin ? copyButton(q, f) : null)
  }))
  drawShots()

  const d = new Date(q.at)
  const save = async () => {
    try { await askCall(`/${q.id}/note`, { method: 'POST', body: JSON.stringify({ why: q.why, note: q.note }) }); askErr() } catch { askErr(T.askSave) }
  }
  const whys = Object.entries(T.why).map(([k, label]) => {
    const b = el('button', { type: 'button', className: 'chip pick', textContent: label })
    b.setAttribute('aria-pressed', String(q.why === k))
    b.addEventListener('click', () => {
      q.why = q.why === k ? '' : k
      for (const x of whys) x.setAttribute('aria-pressed', String(x === b && !!q.why))
      save()
    })
    return b
  })
  const note = el('textarea', { rows: 1, maxLength: 300, placeholder: T.askNote, value: q.note })
  note.setAttribute('aria-label', T.askNote)
  let timer = 0
  note.addEventListener('input', () => { q.note = note.value; clearTimeout(timer); timer = setTimeout(save, 900) })
  note.addEventListener('blur', () => { if (timer) { clearTimeout(timer); timer = 0; save() } })

  const act = (cls, text, fn) => {
    const b = el('button', { type: 'button', className: cls, textContent: text })
    b.addEventListener('click', async () => { b.disabled = true; try { await fn(); askErr() } catch { askErr(T.askSave) } b.disabled = false })
    return b
  }
  const flip = act('btn second', '', async () => {
    await askCall(`/${q.id}/${q.done ? 'open' : 'done'}`, { method: 'POST' })
    q.done = !q.done
    drawDone()
    $(q.done ? 'ask-done' : 'ask-open').prepend(card)
    askCount()
  })
  const add = el('label', { className: 'link' }, T.askAdd, el('input', { type: 'file', accept: 'image/*' }))
  add.firstElementChild.addEventListener('change', (e) => {
    const [f] = e.target.files
    e.target.value = ''
    if (!f) return
    if (q.photos.length >= 6) return askErr(T.askMax)
    askSend(f, q.id, (next) => { q.photos = next.photos; drawShots() }, card)
  })
  const drawDone = () => { flip.textContent = q.done ? T.askBack : data.admin ? T.askTaught : T.askGot; add.hidden = q.done }
  drawDone()
  const card = el('article', { className: 'q' },
    shots,
    el('p', { className: 'qt', textContent: `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` }),
    el('div', { className: 'chips', role: 'group', ariaLabel: T.askWhy }, ...whys), note,
    el('div', { className: 'qa' }, flip, add, act('link del', T.askDel, async () => {
      if (!confirm(T.askDelSure)) return
      await askCall(`/${q.id}/delete`, { method: 'POST' })
      card.remove()
      askCount()
    })))
  return card
}

/** 老師：把照片變成剪貼簿的圖，到白板直接貼上（只有中文，學生看不到） */
function copyButton(q, f) {
  const b = el('button', { type: 'button', className: 'copy', textContent: '複製圖片' })
  b.addEventListener('click', async () => {
    const png = async () => {
      const r = await fetch(askUrl(`/${q.id}/${f}`))
      if (!r.ok) throw new Error('photo')
      return toBlob(await readImage(await r.blob()), Infinity, 'image/png')
    }
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': png() })]) // Safari 要在按下的當下就呼叫，內容可以晚點到
      b.textContent = '複製好了，到白板貼上'
    } catch { b.textContent = '不能複製，點圖打開再長按' }
    setTimeout(() => { b.textContent = '複製圖片' }, 2500)
  })
  return b
}

async function readImage(blob) {
  try { return await createImageBitmap(blob) } catch { /* 有些格式（HEIC）只有 <img> 打得開 */ }
  const src = URL.createObjectURL(blob)
  try {
    const im = el('img', { src })
    await im.decode()
    return im
  } finally { setTimeout(() => URL.revokeObjectURL(src), 1000) }
}
function toBlob(im, max, type, quality) {
  const w = im.naturalWidth ?? im.width
  const h = im.naturalHeight ?? im.height
  const k = Math.min(1, max / Math.max(w, h))
  const c = el('canvas', { width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(h * k)) })
  const x = c.getContext('2d')
  x.fillStyle = '#fff'
  x.fillRect(0, 0, c.width, c.height)
  x.drawImage(im, 0, 0, c.width, c.height)
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('blob'))), type, quality))
}

/** 一張照片：縮小 → 送出。沒送到就留在畫面上，可以再送（同一個 key，不會變成兩題） */
let askQueue = Promise.resolve()
function askSend(file, to, done, near) {
  const key = newKey()
  const src = URL.createObjectURL(file)
  const say = el('span', { role: 'status', textContent: T.askSending })
  const again = el('button', { type: 'button', className: 'btn', textContent: T.askRetry, hidden: true })
  const drop = el('button', { type: 'button', className: 'link', textContent: T.askDrop, hidden: true })
  const row = el('div', { className: 'sending' }, el('img', { src, alt: T.askPrev }), el('div', {}, say, el('div', { className: 'qa' }, again, drop)))
  near ? near.append(row) : $('ask-new').append(row)
  const close = () => { URL.revokeObjectURL(src); row.remove() }
  let jpeg = null
  const go = () => {
    askBusy++
    say.textContent = T.askSending
    again.hidden = drop.hidden = true
    askQueue = askQueue.then(async () => {
      let why = T.askFail
      try {
        if (!jpeg) {
          why = T.askBad
          const im = await readImage(file)
          jpeg = await toBlob(im, 2200, 'image/jpeg', 0.85)
          if (jpeg.size > 3.5e6) jpeg = await toBlob(im, 1800, 'image/jpeg', 0.7)
          im.close?.()
          jpeg = await jpeg.arrayBuffer() // 沒有型別的內容，瀏覽器不用先多問一次
          why = T.askFail
        }
        const q = await askCall(`${to ? `/${to}` : ''}?key=${key}`, { method: 'POST', body: jpeg })
        done(q)
        close()
      } catch (e) {
        say.textContent = { full: T.askFull, photos: T.askMax }[e.code] ?? why
        again.hidden = why === T.askBad
        drop.hidden = false
      }
      askBusy--
    })
  }
  again.addEventListener('click', go)
  drop.addEventListener('click', close)
  go()
}
function askAdd(files) {
  askErr()
  for (const f of files) askSend(f, null, (q) => { $('ask-open').prepend(askCard(q)); askCount() })
}
for (const id of ['ask-cam', 'ask-pick']) $(id).querySelector('input').addEventListener('change', (e) => { askAdd([...e.target.files]); e.target.value = '' })
addEventListener('paste', (e) => {
  if (!data?.ask || $('view-ask').hidden || $('app').hidden) return
  const files = [...(e.clipboardData?.files ?? [])].filter((f) => f.type.startsWith('image/'))
  if (!files.length) return
  e.preventDefault()
  askAdd(files)
})
addEventListener('beforeunload', (e) => { if (askBusy) e.preventDefault() })

$('form').addEventListener('submit', async (e) => {
  e.preventDefault()
  const code = $('code').value.toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (code.length !== 8 && code.length !== 16) return askCode(code ? T.length : T.empty)
  $('go').disabled = true
  $('go').textContent = T.opening
  const err = await open(code)
  $('go').disabled = false
  $('go').textContent = T.open
  if (err) return askCode(err)
  $('code').value = ''
  enter()
  scrollTo(0, 0)
})
for (const id of ['out', 'admin-out']) $(id).addEventListener('click', () => { store.set(null); history.replaceState(null, '', location.pathname); $('code').value = ''; askCode() })
addEventListener('hashchange', () => {
  if (!data?.lessons) return
  if (!render()) return
  scrollTo(0, 0)
  if ($('viewer').hidden) document.querySelector('.wrap:not([hidden]) h1')?.focus({ preventScroll: true })
})
// 檔案連結 6 小時過期：放著很久再回來就重新拿一次（也會看到新放上來的課）
document.addEventListener('visibilitychange', async () => {
  // 後台、備課：切去 Claude 改完再切回來，就看到新的
  if (!document.hidden && data && !data.lessons && Date.now() - loadedAt > 20_000 && store.get()) {
    const old = data
    const y = scrollY
    if (await open(store.get())) { data ??= old; return }
    if (data.prep && data.updated === old.updated && old.expires - Date.now() > 3600_000) { data = old; return }
    enter()
    return scrollTo(0, y)
  }
  if (!document.hidden && data?.ask && Date.now() - askAt > 20_000) askLoad() // 老師切回來看到剛送的，學生看到剛講完的
  if (document.hidden || !data?.lessons || data.expires - Date.now() > 5 * 3600_000) return
  const y = scrollY
  const code = store.get()
  if (!code) return
  const err = await open(code)
  if (!err) { if (!data.lessons) return enter(); shown = null; vLesson = null; render(); scrollTo(0, y) } else if (!store.get()) askCode(err)
})
;(async () => {
  setLang(firstLang())
  const code = store.get()
  if (!code) return askCode()
  show('loading')
  const err = await open(code)
  if (err) return askCode(err)
  enter()
})()
