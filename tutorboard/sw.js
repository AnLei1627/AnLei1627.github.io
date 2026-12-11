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

const VERSION = "9aeef0c37802"
/** [相對於 scope 的路徑, 檔名是否含內容雜湊] */
const FILES = [
  ["assets/ClassDialog-N7rwEUHL.js",true],
  ["assets/ExportDialog-SoKv5mFo.js",true],
  ["assets/HandoutOpenDialog-DYfZiB26.js",true],
  ["assets/HandoutUpdateDialog-fMAR_bwi.js",true],
  ["assets/InkDebugHud-nuASTiON.css",true],
  ["assets/InkDebugHud-rgKRTPU_.js",true],
  ["assets/JoinDialog-CURuAYQZ.js",true],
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
  ["assets/LabShell-CErOuUyE.js",true],
  ["assets/PdfImportDialog-CBuuOGHY.js",true],
  ["assets/QaPanel-BTJmsQU4.js",true],
  ["assets/QaPanel-DM67XtKg.css",true],
  ["assets/QuestionBankDialog-DICU_cdQ.css",true],
  ["assets/QuestionBankDialog-Dx45o-7H.js",true],
  ["assets/RecordingPlayer-8GQ59CDN.js",true],
  ["assets/RecordingsDialog-BoTA6I4f.js",true],
  ["assets/Spotlight-Bk6fn1bi.css",true],
  ["assets/Spotlight-CPTYX4Te.js",true],
  ["assets/TalkShell-C3FkaT-l.css",true],
  ["assets/TalkShell-CSeunsiU.js",true],
  ["assets/Tour-BjXi2MKj.js",true],
  ["assets/ai-D9seOMrX.png",true],
  ["assets/applyUpdate-cm2Xndc9.js",true],
  ["assets/boardArchive-mdws57yV.js",true],
  ["assets/botAgent-BHE8LWCB.js",true],
  ["assets/botInk-DKxs3uSo.js",true],
  ["assets/bring-BQWdeKxM.png",true],
  ["assets/build-upVQYa_o.js",true],
  ["assets/checklist-B1gIWQGP.js",true],
  ["assets/classDialog-Dc0QMH6o.css",true],
  ["assets/claude-Bv90Els-.js",true],
  ["assets/db-CDbx8mmQ.js",true],
  ["assets/deck-4SPmA1no.js",true],
  ["assets/demoBackend-D1t56wOl.js",true],
  ["assets/dist-DWgbCHiC.js",true],
  ["assets/dist-DXN9dVkS.js",true],
  ["assets/e2e-K3H2UH6j.js",true],
  ["assets/error-BTdmRKoB.js",true],
  ["assets/eveningAudio-C6rJYueh.js",true],
  ["assets/exportPdf-CPCPdHL_.js",true],
  ["assets/feedback-sODBB2WH.js",true],
  ["assets/frameAgent-BWM_H4zt.css",true],
  ["assets/frameAgent-CA7c008b.js",true],
  ["assets/geometry-B_Dv2Os6.js",true],
  ["assets/github-CMgFGuBi.js",true],
  ["assets/id-9m5wpGaX.js",true],
  ["assets/ink-DUX545zx.js",true],
  ["assets/join-D8K77JOP.png",true],
  ["assets/jsx-runtime-DHXBON9B.js",true],
  ["assets/katex-BYLiqMcl.js",true],
  ["assets/labMode-BkifJXla.js",true],
  ["assets/labState-BUGlpjXN.js",true],
  ["assets/lang-6AwXF87y.png",true],
  ["assets/latency-B_Gw5kYs.js",true],
  ["assets/lessonReport-YGYizMNE.js",true],
  ["assets/localChannel-DUhBOBdo.js",true],
  ["assets/main-BFSQ5ESL.css",true],
  ["assets/main-CsZ0K79B.js",true],
  ["assets/marked.esm-CF3wyUyR.js",true],
  ["assets/node.browser-Cp0CfJ1x.js",true],
  ["assets/node.browser-HQ5SKBOf.js",true],
  ["assets/observable-hBjRt6oR.js",true],
  ["assets/openHandout-agYWWPCn.js",true],
  ["assets/pageRaster-CCmy1pVT.js",true],
  ["assets/parse-C4XnxdcO.js",true],
  ["assets/pickRecording-BGtk0g_Z.js",true],
  ["assets/placeholder-C3jvMeWO.png",true],
  ["assets/pointer-BDHBC_sX.js",true],
  ["assets/preload-helper-D8wZkntb.js",true],
  ["assets/privacy-lyj6IUk0.png",true],
  ["assets/push-C0ntIUnZ.png",true],
  ["assets/relay-D_JZpVB-.js",true],
  ["assets/rnnoise-lVVwgm0Y.wasm",true],
  ["assets/rnnoise_simd-BsE3sPy6.wasm",true],
  ["assets/saveLesson-Bm5HovEY.js",true],
  ["assets/seen-DrNOYF4r.png",true],
  ["assets/session-jXXtYuo8.js",true],
  ["assets/sheets-EXpnzIM3.js",true],
  ["assets/strings-CJYDVRGE.js",true],
  ["assets/studentBot-CJFeNdPD.js",true],
  ["assets/take-CE-HcS7l.png",true],
  ["assets/tidy-CVD2gdPp.js",true],
  ["assets/tourSteps-BXn3GEXG.js",true],
  ["assets/types-BG2GbcyP.js",true],
  ["assets/types-CFU0twbU.js",true],
  ["assets/uiLang-D4mups6R.js",true],
  ["assets/useObservable-DL0YUAeh.js",true],
  ["assets/voice-CLRFT6jj.js",true],
  ["assets/voiceConfig-mMNlliYZ.js",true],
  ["assets/workletProcessor-CHZrfIcS.js",true],
  ["assets/workletProcessor-CaIOMZQC.js",true],
  ["assets/yjs-ByfhKFdh.js",true],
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
