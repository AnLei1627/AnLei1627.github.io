// 學生上課紀錄（TutorBoard repo 的 class-cf/web，部署時複製到 github.io 的 class/）。
// 這裡沒有任何學生資料：代碼對了，雲端（class-cf/src）才給內容。
const API = document.querySelector('meta[name=api]').content
const KEY = 'class.code'
const $ = (id) => document.getElementById(id)
const store = {
  get: () => { try { return localStorage.getItem(KEY) } catch { return null } },
  set: (v) => { try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY) } catch { /* 無痕模式：這次有效就好 */ } },
}
let data = null

const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props)
  e.append(...kids.filter((k) => k != null))
  return e
}
// html 只來自老師自己的上架工具（class-cf/tools/publish.mjs）
const html = (tag, s, props = {}) => el(tag, { ...props, innerHTML: s })
const fileUrl = (name, dl) => `${API}/f/${data.token}/${name}${dl ? `?dl=${encodeURIComponent(dl)}` : ''}`

function show(which) {
  for (const id of ['gate', 'loading', 'app']) $(id).hidden = id !== which
}

function askCode(message = '') {
  data = null
  document.title = '上課紀錄'
  $('err').textContent = message
  $('code').setAttribute('aria-invalid', String(!!message))
  show('gate')
  $('code').focus()
}

async function open(code) {
  let r
  try {
    r = await fetch(`${API}/open`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code }) })
  } catch {
    return '連不上，檢查網路後再試一次。'
  }
  if (r.status === 401) { store.set(null); return '代碼不對，再看一次老師給你的代碼。' }
  if (r.status === 429) {
    const { retryMs } = await r.json().catch(() => ({}))
    return `試太多次了，${Math.max(1, Math.ceil((retryMs ?? 900000) / 60000))} 分鐘後再試。`
  }
  if (!r.ok) return '現在打不開，等一下再試；還是不行就跟老師說。'
  data = await r.json()
  store.set(code)
  return null
}

function render() {
  const want = decodeURIComponent(location.hash.slice(1))
  const l = data.lessons.find((x) => x.date === want) ?? data.lessons[0]
  $('name').textContent = data.name
  $('course').textContent = data.course ?? ''
  $('list').replaceChildren(...data.lessons.map((x) => {
    const a = el('a', { href: `#${x.date}` }, el('span', { className: 'd', textContent: x.day }), html('span', x.shortHtml))
    if (x === l) a.setAttribute('aria-current', 'page')
    return el('li', {}, a)
  }))
  document.title = `${l.day} 上課紀錄`

  const out = [el('header', {},
    el('p', { className: 'when', textContent: `第 ${l.n} 堂・${l.day}（${l.weekday}）` }),
    html('h1', l.titleHtml, { className: 't', tabIndex: -1 }),
    el('a', { className: 'jump', href: '#all', textContent: '看所有的課' }))]
  if (l.homework) out.push(el('section', { className: 'hw' },
    el('div', {}, el('p', {}, el('strong', { textContent: `作業${l.homework.title ? `：${l.homework.title}` : ''}` })),
      l.homework.note ? el('p', { className: 's', textContent: l.homework.note }) : null),
    el('a', { className: 'btn', href: l.homework.url, target: '_blank', rel: 'noopener', textContent: '打開作業' })))

  out.push(el('h2', { textContent: '上課白板' }))
  if (l.pdf) out.push(el('p', { className: 'row' },
    el('a', { className: 'btn', href: fileUrl(l.pdf), target: '_blank', rel: 'noopener', textContent: '打開 PDF' }),
    el('a', { className: 'btn second', href: fileUrl(l.pdf, `${l.date} 上課白板.pdf`), textContent: '下載 PDF' })))
  if (l.fixHtml) out.push(el('div', { className: 'fix' }, el('strong', { textContent: '白板更正' }), html('div', l.fixHtml, { className: 'md' })))
  if (l.boards?.length) out.push(...l.boards.map((b, i) => el('a', { className: 'page', href: fileUrl(b.f), target: '_blank', rel: 'noopener' },
    el('img', { loading: i ? 'lazy' : 'eager', width: b.w, height: b.h, alt: `上課白板第 ${i + 1} 頁，共 ${l.boards.length} 頁`, src: fileUrl(b.f) }))))
  if (!l.pdf && !l.boards?.length) out.push(el('div', { className: 'none', textContent: l.noBoard ?? '白板還沒放上來' }))

  out.push(el('h2', { textContent: '這堂的重點' }))
  out.push(l.pointsHtml ? html('div', l.pointsHtml, { className: 'md' }) : el('div', { className: 'none', textContent: '重點還沒整理好' }))
  if (l.nextHtml) out.push(el('h2', { textContent: `下次上課${l.nextWhen ? `：${l.nextWhen}` : ''}` }), html('div', l.nextHtml, { className: 'md' }))
  $('lesson').replaceChildren(...out)
  for (const i of $('lesson').querySelectorAll('img[data-file]')) i.src = fileUrl(i.dataset.file)
}

$('form').addEventListener('submit', async (e) => {
  e.preventDefault()
  const code = $('code').value.toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (code.length !== 8) return askCode(code ? '代碼是 8 個字，再看一次老師給你的代碼。' : '請輸入代碼。')
  $('go').disabled = true
  $('go').textContent = '打開中…'
  const err = await open(code)
  $('go').disabled = false
  $('go').textContent = '打開'
  if (err) return askCode(err)
  $('code').value = ''
  render()
  show('app')
  scrollTo(0, 0)
})
$('out').addEventListener('click', () => { store.set(null); history.replaceState(null, '', location.pathname); $('code').value = ''; askCode() })
addEventListener('hashchange', () => {
  if (!data || location.hash === '#all') return
  render()
  scrollTo(0, 0)
  $('lesson').querySelector('h1').focus({ preventScroll: true })
})
// 檔案連結 6 小時過期：放著很久再回來就重新拿一次（也會看到新放上來的課）
document.addEventListener('visibilitychange', async () => {
  if (document.hidden || !data || data.expires - Date.now() > 5 * 3600_000) return
  const y = scrollY
  const code = store.get()
  if (!code) return
  const err = await open(code)
  if (!err) { render(); scrollTo(0, y) } else if (!store.get()) askCode(err)
})
;(async () => {
  const code = store.get()
  if (!code) return askCode()
  show('loading')
  const err = await open(code)
  if (err) return askCode(err)
  render()
  show('app')
})()
