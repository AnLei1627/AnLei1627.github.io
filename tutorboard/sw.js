/* TutorBoard service worker — 離線開啟（TASKS H9）。
 *
 * 這是範本：`build/swPlugin.ts` 在 `vite build` 時把 VERSION 與 FILES 換成這次建置的值，
 * 輸出成 dist/sw.js。不要手改 dist/sw.js。
 *
 * 行為
 * - install：開 `tutorboard-<VERSION>` 快取，逐一預先快取 FILES（單一檔案失敗只記 warning，
 *   不讓整個安裝失敗；只有 index.html 失敗才讓安裝失敗，瀏覽器下次開頁面會重試）。
 *   檔名含內容雜湊的檔案內容永遠不變，所以優先沿用舊版快取裡的同一檔、否則一般 fetch；
 *   其他檔案（index.html、public/ 的檔案）用 cache:'reload' 繞過 HTTP 快取拿最新的。
 * - activate：刪掉其他 `tutorboard-*` 快取，clients.claim()。
 * - fetch：只處理 scope 內的同源 GET。跨來源請求（AI 直接打 api.anthropic.com）完全不攔。
 *   導覽（含 ?board=<id>、?view=ai-panel）→ network-first，連不上就用快取的 index.html；
 *   其他 → cache-first，沒有才走網路，成功的同源回應順便存進目前的快取。
 *
 * 更新策略：不自動 skipWaiting()，也不顯示「有新版本」提示。
 * - 新版 SW 裝好後會等到所有用舊版的分頁都關閉才啟用（瀏覽器預設）。如果立刻接手，
 *   會刪掉舊快取，而 Pages 上的舊檔已被新部署取代，舊分頁之後才 lazy-load 的舊 chunk
 *   （例如第一次問 AI 才載入的 SDK）就會 404。
 * - 線上時導覽是 network-first，重新整理就會拿到最新版；只有「離線開啟」會用快取版本，
 *   可能比線上最新版舊一版，關掉所有分頁再開就更新。所以目前不需要提示 UI。
 * - 注意：之後若提高 IndexedDB 結構版本（src/storage/db.ts），舊版的離線頁面打開較新的 DB
 *   會失敗；到時要加「有新版本，關閉所有分頁後重新開啟即可更新」提示或 skipWaiting 流程。
 */

const VERSION = "8f3beab95f29"
/** [相對於 scope 的路徑, 檔名是否含內容雜湊] */
const FILES = [
  ["assets/ClassDialog-D2DcVYPy.js",true],
  ["assets/ExportDialog-DDJ4s4gW.js",true],
  ["assets/HandoutOpenDialog-CruGKb0M.js",true],
  ["assets/HandoutUpdateDialog-DTFpIuUY.js",true],
  ["assets/InkDebugHud-nuASTiON.css",true],
  ["assets/InkDebugHud-tzwyc7YS.js",true],
  ["assets/JoinDialog-DOOZQkm8.js",true],
  ["assets/KaTeX_AMS-Regular-BQhdFMY1.woff2",true],
  ["assets/KaTeX_Caligraphic-Bold-Dq_IR9rO.woff2",true],
  ["assets/KaTeX_Caligraphic-Regular-Di6jR-x-.woff2",true],
  ["assets/KaTeX_Fraktur-Bold-CL6g_b3V.woff2",true],
  ["assets/KaTeX_Fraktur-Regular-CTYiF6lA.woff2",true],
  ["assets/KaTeX_Main-Bold-Cx986IdX.woff2",true],
  ["assets/KaTeX_Main-BoldItalic-DxDJ3AOS.woff2",true],
  ["assets/KaTeX_Main-Italic-NWA7e6Wa.woff2",true],
  ["assets/KaTeX_Main-Regular-B22Nviop.woff2",true],
  ["assets/KaTeX_Math-BoldItalic-CZnvNsCZ.woff2",true],
  ["assets/KaTeX_Math-Italic-t53AETM-.woff2",true],
  ["assets/KaTeX_SansSerif-Bold-D1sUS0GD.woff2",true],
  ["assets/KaTeX_SansSerif-Italic-C3H0VqGB.woff2",true],
  ["assets/KaTeX_SansSerif-Regular-DDBCnlJ7.woff2",true],
  ["assets/KaTeX_Script-Regular-D3wIWfF6.woff2",true],
  ["assets/KaTeX_Size1-Regular-mCD8mA8B.woff2",true],
  ["assets/KaTeX_Size2-Regular-Dy4dx90m.woff2",true],
  ["assets/KaTeX_Size4-Regular-Dl5lxZxV.woff2",true],
  ["assets/KaTeX_Typewriter-Regular-CO6r4hn1.woff2",true],
  ["assets/LabShell-Bu1PXjK4.css",true],
  ["assets/LabShell-DmoDINyl.js",true],
  ["assets/LessonExportsDialog-CHJDSKiq.js",true],
  ["assets/LessonPickupPanel-CyTo8j1w.css",true],
  ["assets/LessonPickupPanel-_uzKn1Kg.js",true],
  ["assets/PdfImportDialog-Cg57C04q.js",true],
  ["assets/QaPanel-BoEJsZAB.js",true],
  ["assets/QaPanel-CEGuNj0C.css",true],
  ["assets/QuestionBankDialog-BYLZH-v-.js",true],
  ["assets/QuestionBankDialog-CqN45FAz.css",true],
  ["assets/RecordingPlayer-D1a14hIX.js",true],
  ["assets/RecordingsDialog-Cl7ugzAh.js",true],
  ["assets/ReviewPage-5Y7FERqC.js",true],
  ["assets/SendToClaudeDialog-D1LtYVPF.js",true],
  ["assets/ShareDialog-32W7e2Wq.js",true],
  ["assets/Spotlight-Bk6fn1bi.css",true],
  ["assets/Spotlight-CxuOs5VG.js",true],
  ["assets/StudentPdfDialog-SuX3VzDP.js",true],
  ["assets/TalkShell-Buyo3CT9.js",true],
  ["assets/TalkShell-C3FkaT-l.css",true],
  ["assets/Tour-Dj15ePqD.js",true],
  ["assets/ai-D9seOMrX.png",true],
  ["assets/api-aka45c06.js",true],
  ["assets/apiKey-CrsSX4BC.js",true],
  ["assets/applyUpdate-qj2oyT1e.js",true],
  ["assets/assets-CgeWdhgk.js",true],
  ["assets/boardArchive-CbvzBInw.js",true],
  ["assets/botAgent-VQ3TXk5r.js",true],
  ["assets/botInk-hldQJiLq.js",true],
  ["assets/bring-BQWdeKxM.png",true],
  ["assets/build-upVQYa_o.js",true],
  ["assets/classDialog-Dc0QMH6o.css",true],
  ["assets/claude-Dk6q0H2D.js",true],
  ["assets/claudeSend-DLTSF2SQ.js",true],
  ["assets/claudeWatch-DBHbtrSG.js",true],
  ["assets/cloudBoard-BGZinJCy.js",true],
  ["assets/config-a7GUIslj.js",true],
  ["assets/consultFolders-BqKtwk0Y.js",true],
  ["assets/db-CfL3_Ojh.js",true],
  ["assets/deck-DFp30XGU.js",true],
  ["assets/demoBackend-BgWxz-aO.js",true],
  ["assets/denoise-D-tGWN1D.js",true],
  ["assets/dist-DWgbCHiC.js",true],
  ["assets/dist-DXN9dVkS.js",true],
  ["assets/e2e-CAd1YFiJ.js",true],
  ["assets/error-BTdmRKoB.js",true],
  ["assets/eveningAudio-D1MAuuSF.js",true],
  ["assets/exportPdf-Bz7BEnlG.js",true],
  ["assets/feedback-BeKZqXux.js",true],
  ["assets/format-DtuZ6rMG.js",true],
  ["assets/frameAgent-0JRVu9aX.js",true],
  ["assets/frameAgent-BWM_H4zt.css",true],
  ["assets/geometry-B_Dv2Os6.js",true],
  ["assets/github-DMO9yjZL.js",true],
  ["assets/id-9m5wpGaX.js",true],
  ["assets/ink-DUX545zx.js",true],
  ["assets/join-D8K77JOP.png",true],
  ["assets/jsx-runtime-gzR6375A.js",true],
  ["assets/katex-BYLiqMcl.js",true],
  ["assets/labMode-HcxIgx7O.js",true],
  ["assets/labState-Ct_w16-J.js",true],
  ["assets/lang-6AwXF87y.png",true],
  ["assets/latency-BhDnzGCL.js",true],
  ["assets/lessonHandout-B-rEeTMS.js",true],
  ["assets/localChannel-CcASbaZl.js",true],
  ["assets/main-CrZBpknA.js",true],
  ["assets/main-DcC10_b5.css",true],
  ["assets/marked.esm-CF3wyUyR.js",true],
  ["assets/marksBackend-Vn3OdDn4.js",true],
  ["assets/node.browser-D4Uahcl_.js",true],
  ["assets/node.browser-HQ5SKBOf.js",true],
  ["assets/observable-hBjRt6oR.js",true],
  ["assets/openHandout-Bmcrxz5T.js",true],
  ["assets/pageRaster-D_AKt7L2.js",true],
  ["assets/pages-CoX8OODz.js",true],
  ["assets/parse-BTRv8HFu.js",true],
  ["assets/pdfImport-YKh9hwxn.js",true],
  ["assets/pickRecording-BGtk0g_Z.js",true],
  ["assets/pins-C1DcSc35.js",true],
  ["assets/placeholder-C3jvMeWO.png",true],
  ["assets/pointer-Bjg2kHBe.js",true],
  ["assets/preload-helper-D8wZkntb.js",true],
  ["assets/privacy-lyj6IUk0.png",true],
  ["assets/push-C0ntIUnZ.png",true],
  ["assets/qbankSearch-DVHF6cQl.js",true],
  ["assets/relay-EWAVqYOX.js",true],
  ["assets/renderer-C8dCyLxn.js",true],
  ["assets/review-sK3Kszzr.css",true],
  ["assets/rnnoise-lVVwgm0Y.wasm",true],
  ["assets/rnnoise_simd-BsE3sPy6.wasm",true],
  ["assets/rolldown-runtime-4tVxZq34.js",true],
  ["assets/saveLesson-BiJBRygU.js",true],
  ["assets/seen-DrNOYF4r.png",true],
  ["assets/sendToClaude-B_L3n3SW.js",true],
  ["assets/session-lr1dy5Mm.js",true],
  ["assets/sheets-DINv59Yr.js",true],
  ["assets/strings-DHPRot_v.js",true],
  ["assets/studentBot-Cw3EWVAT.js",true],
  ["assets/studentLibrary-Caa6lK2t.js",true],
  ["assets/studyNotes-BP-bhYQb.js",true],
  ["assets/take-CE-HcS7l.png",true],
  ["assets/tidy-Co9z_Yek.js",true],
  ["assets/tourSteps-DfAqF0oy.js",true],
  ["assets/types-BG2GbcyP.js",true],
  ["assets/types-BkSFjKBF.js",true],
  ["assets/types-CFU0twbU.js",true],
  ["assets/uiLang-xGIw9sYN.js",true],
  ["assets/useObservable-BMJCf17m.js",true],
  ["assets/voice-CsOGfPQp.js",true],
  ["assets/voiceChime-BsXkZXlr.js",true],
  ["assets/voiceConfig-CWcvdD_4.js",true],
  ["assets/workletProcessor-CHZrfIcS.js",true],
  ["assets/workletProcessor-CaIOMZQC.js",true],
  ["assets/writeBus-BwNPkc6H.js",true],
  ["assets/yjs-ByfhKFdh.js",true],
  ["assets/zip-DuFQjbZO.js",true],
  ["favicon.svg",false],
  ["icons.svg",false],
  ["index.html",false],
  ["manifest.webmanifest",false],
]

const CACHE_PREFIX = 'tutorboard-'
const CACHE = CACHE_PREFIX + VERSION
const SCOPE = self.registration.scope
const INDEX_URL = new URL('index.html', SCOPE).href

self.addEventListener('install', (event) => {
  event.waitUntil(precache())
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith(CACHE_PREFIX) && key !== CACHE) await caches.delete(key)
      }
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin || !req.url.startsWith(SCOPE)) return
  // DevTools 會發 only-if-cached 請求，非 same-origin 模式時 fetch() 會丟錯（Chrome 已知問題）
  if (req.cache === 'only-if-cached' && req.mode !== 'same-origin') return
  // 測試站的人工測試清單每次部署都換：不快取，一律走網路（不然一直看到第一次拿到的舊清單）
  if (url.pathname.endsWith('/qa-checklist.json')) return
  event.respondWith(req.mode === 'navigate' ? networkFirst(req) : cacheFirst(event, req))
})

async function precache() {
  const cache = await caches.open(CACHE)
  const failed = []
  await Promise.all(
    FILES.map(async ([path, hashed]) => {
      const url = new URL(path, SCOPE).href
      try {
        let res = hashed ? await caches.match(url) : undefined
        if (!res) res = await fetch(new Request(url, { cache: hashed ? 'default' : 'reload' }))
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        await cache.put(url, cleanRedirect(res))
      } catch (err) {
        failed.push(path)
        console.warn('[sw] 預先快取失敗', path, err)
      }
    }),
  )
  if (failed.includes('index.html')) throw new Error('[sw] index.html 預先快取失敗，安裝中止')
}

async function networkFirst(req) {
  try {
    return await fetch(req)
  } catch (err) {
    const cache = await caches.open(CACHE)
    // 不管 query（?board=…、?view=ai-panel）都是同一個 index.html
    const shell = await cache.match(INDEX_URL, { ignoreSearch: true, ignoreVary: true })
    if (shell) return shell
    throw err
  }
}

async function cacheFirst(event, req) {
  const cache = await caches.open(CACHE)
  const hit = await cache.match(req, { ignoreVary: true })
  if (hit) return hit
  const res = await fetch(req)
  if (res.ok && res.type === 'basic') event.waitUntil(cache.put(req, res.clone()).catch(() => {}))
  return res
}

/** 被轉址過的 response 不能拿來回應導覽請求，存之前先複製成乾淨的 */
function cleanRedirect(res) {
  if (!res.redirected) return res
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: res.headers })
}
