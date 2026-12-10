import{t as e}from"./types-BG2GbcyP.js";import{Bt as t,b as n,y as r}from"./main-D4zpcVaT.js";import{at as i}from"./renderer-DecZNdI8.js";var a=e=>e.store.getAll().some(e=>e.type===`ink`&&!e.id.startsWith(`demo-`)),o=e=>e.store.getAll().filter(e=>e.type===`ai`);async function s(e,t){e.board.currentPageId!==t&&await e.goPage(t)}function c(e,t){let{board:n}=e;n.setEditingCard(null),n.setTool(`select`);let r=n.store.getAll().filter(e=>e.id.startsWith(t)).map(e=>e.id);n.select(r),l(e,t)}function l(t,n,r=!0){let{board:a}=t,o=null;for(let t of a.store.getAll())t.id.startsWith(n)&&(o=i(o,e(t)));if(!o)return;let{width:s,height:c}=a.size,l=s>=900&&r?400:s>=760?200:16,u=s>=760?64:110,d=Math.max(100,s-l-20),f=Math.max(100,c-u-150),p=Math.max(.2,Math.min(.85,d/o.w,f/o.h));a.viewport.set({scale:p,tx:l-o.x*p,ty:u-o.y*p})}function u(e,t){let n=e.boardEl();if(!t||!n)return null;let r=e.board.viewport.worldBoundsToScreen(t),i=n.getBoundingClientRect();return new DOMRect(i.left+r.x,i.top+r.y,r.w,r.h)}function d(t,n){let r=null;for(let a of t.board.store.getAll())a.id.startsWith(n)&&(r=i(r,e(a)));return u(t,r)}var f=[{id:`welcome`,title:`歡迎來到 TutorBoard`,body:`一對一家教用的網頁白板：iPad 用 Apple Pencil、Windows 用手寫筆直接寫，**框選任何內容就能問 Claude**。

這是**示範模式**：白板上已經放了兩題例題（第 1 頁微積分、第 2 頁普物），AI 的回答是預先寫好的，不需要 API key。在這裡做什麼都不會影響真正的白板，重新整理就回到初始狀態。`,enter:async e=>{await s(e,r),e.board.setTool(`pen`),l(e,`demo-calc-`)}},{id:`content`,cardSide:`left`,title:`一份學生作答`,body:`上面是**文字卡**寫的題目（支援 Markdown 和 LaTeX 數學式）；下面是學生**手寫**的分部積分。

老師用**紅筆**圈出算錯的地方；學生用紫色的**提問筆**在看不懂的地方畫了問號。`,rect:e=>d(e,`demo-calc-`),enter:async e=>{await s(e,r),e.board.clearSelection(),e.board.setTool(`pen`),l(e,`demo-calc-`)}},{id:`toolbar`,title:`主工具列`,body:`底部中央，手指和筆都按得到：**選取**、**套索**、**筆**、**提問筆**、**橡皮擦**、**手**（平移）｜**文字卡**、**圖片**｜**專注模式**。

滑鼠移上去會顯示快捷鍵（V、L、P、E、H）。iPad 上雙指可以平移縮放，手掌碰到螢幕不會畫出線。`,target:`.main-toolbar`},{id:`pen`,title:`試試看：用筆寫字`,body:`已經幫你選好「筆」了。在白板空白的地方隨便寫幾筆或畫個圖。寫錯了可以用橡皮擦，或按左下的復原。`,target:`.main-toolbar`,enter:e=>{e.board.setQuestionPen(!1),e.board.setTool(`pen`)},task:{label:`在白板上寫一筆`,done:e=>a(e.board)}},{id:`style`,title:`顏色與粗細`,body:`按一下〔筆〕（或 P）就在筆旁邊彈出：四種顏色、三種粗細；開始寫字就自動收起。用選取工具選到筆跡時，同一個面板出現在〔選取〕旁邊，點顏色會直接改掉那些筆跡。

紫色刻意不在調色盤裡——它保留給提問筆。`,target:`.style-panel`,enter:e=>{e.board.setQuestionPen(!1),e.board.setTool(`pen`),t.set(!0)}},{id:`question`,title:`提問筆（紫色）`,body:`紫色筆跡代表「**這裡我有疑問**」。問 AI 時會告訴 AI 紫色是使用者標記的疑問，AI 會優先回答那裡。

學生端也有這支筆：學生可以在題目上直接標出卡住的地方。`,target:`.main-toolbar .question`,enter:e=>e.board.setQuestionPen(!0)},{id:`textcard`,title:`文字卡`,body:"按這顆、或在空白處**雙擊**，就能建立文字卡。可以寫 Markdown，數學式用 `$x^2$` 或 `$$\\int_0^1 f(x)\\,dx$$`，離開編輯就會排版好。",target:`.main-toolbar button[aria-label="文字卡"], .main-toolbar button[aria-label="Text card"]`,enter:e=>{e.board.setQuestionPen(!1),e.board.setTool(`select`)}},{id:`select`,cardSide:`left`,title:`框選內容 → 動作列`,body:`用「選取」框住、或用「套索」圈出一塊，選取框上方就會出現**動作列**：問 AI、AI 看到什麼（送出前先預覽）、做成練習框、刪除。

已經幫你選好例題 1 了。`,target:`.selection-bar, .selection-bar .menu`,enter:async e=>{await s(e,r),c(e,`demo-calc-`)}},{id:`ask`,cardSide:`left`,title:`試試看：問 AI`,body:`按〔**問 AI**〕→〔**解釋這一步**〕。回答會邊寫邊出現在題目旁邊的 **AI 卡片**上。

內建 7 種 Prompt：解釋這一步、產生類題、只給提示、檢查答案、整理成筆記、出小測驗……也可以在最下面直接打字問。`,target:`.selection-bar, .selection-bar .menu`,enter:async e=>{await s(e,r),e.board.selectedShapes().length===0&&c(e,`demo-calc-`)},task:{label:`產生一張 AI 卡片`,done:e=>o(e.board).some(e=>e.type===`ai`&&!e.streaming&&e.markdown.trim()!==``)}},{id:`aicard`,title:`AI 卡片`,body:`AI 卡片可以像其他東西一樣移動、縮放、編輯。整個回答**一步就能復原**。

如果之後改了當初框選的內容（例如擦掉一行），卡片會標示「**過期**」；選取卡片按〔重跑〕就會用新的內容再問一次。`,target:`.card-ai`,enter:e=>{e.board.setTool(`select`),e.board.clearSelection(),e.board.zoomToFit()}},{id:`practice`,title:`做成練習框，推給學生`,body:`選一張卡片（例如「產生類題」的題目）按〔**做成練習框**〕，旁邊會多一個「練習 1」框。

上課中這顆會變成〔**推給學生**〕：學生的畫面跳到這個框作答，寫好按〔寫好了〕，老師這邊按〔**檢查答案**〕。`,target:`.selection-bar, .selection-bar .menu`,enter:e=>{let t=o(e.board);e.board.setTool(`select`),t.length>0?e.board.select([t[t.length-1].id]):c(e,`demo-calc-problem`)}},{id:`panel`,title:`AI 側欄`,body:`每次問 AI 的紀錄都在這裡：送出了什麼（「AI 看到什麼」預覽圖）、回答、狀態。「檢查答案」「出小測驗」這類回答會先進側欄，按〔放到白板〕才上板。

分享螢幕上課時可以〔**彈出**〕成獨立視窗，學生就看不到 AI 的回答。`,target:`.app-panel`,enter:e=>{e.board.clearSelection(),e.setPanelOpen(!0)}},{id:`phys`,cardSide:`left`,title:`試試看：檢查答案（第 2 頁普物）`,body:`換到第 2 頁的斜面題：學生的受力圖畫對了，但第一行的摩擦力寫錯（紅圈）。

按〔**問 AI**〕→〔**檢查答案**〕，回答會出現在右邊的側欄。`,target:`.selection-bar, .selection-bar .menu`,enter:async e=>{e.setPanelOpen(!0),await s(e,n),c(e,`demo-phys-`)},task:{label:`檢查答案`,done:e=>e.services.ai.requests.get().some(e=>e.promptId===`check-answer`&&e.status===`done`)}},{id:`history`,title:`復原、縮放、頁面`,body:`左下角：**復原／重做**、**縮放**（點百分比有「適合畫面」「適合選取」）、**頁面**。

每一頁都是無限畫布，寫不下就往旁邊寫；一堂課寫很多就開新頁——效能只跟目前這一頁有關，不會越寫越卡。`,target:`.corner-bl`,enter:e=>e.board.clearSelection()},{id:`pages`,title:`頁面列`,body:`點頁碼打開頁面清單：縮圖、切換、改名、排序、刪除；鍵盤 PageUp／PageDown 也能換頁。內容很多時，這裡會提示要不要開新頁。`,target:`.page-bar`},{id:`menu`,title:`☰ 選單`,body:`不常用的都收在這裡：

• **開始上課**：產生連結和 QR code，學生用平板或手機加入，白板即時同步（可走雲端中繼、端對端加密）
• **匯入 PDF 講義**：每一頁變成一頁白板的底圖，可以直接在上面寫、框一題做成練習
• **匯出 PNG／課後報告 PDF**：AI 寫課後摘要與作業
• **設定**：API key、模型、自訂 Prompt 庫`,target:`.corner-tl`},{id:`lesson`,title:`本堂課語言、下課`,body:`每次開白板先選這堂課用**中文或英文**：介面、AI 的回答、Prompt 庫都跟著換。上完按〔下課〕。`,target:`.lesson-controls`},{id:`dock`,title:`工具列放左邊`,body:`工具列最後一顆：把工具列移到左側（直的），再按一次移回底部。這台裝置會記住。`,target:`.main-toolbar .dock-toggle`},{id:`done`,title:`導覽結束 🎉`,body:`接下來可以自由玩這個示範白板：寫字、貼圖、框選問 AI、換頁、做練習框。

☰ 選單裡可以**重新看導覽**、**重設示範白板**，或**離開示範模式**。真正上課時，要先到「設定」輸入自己的 Anthropic API key。`,enter:e=>{e.board.clearSelection(),e.board.setTool(`pen`)}}];export{l as n,f as t};