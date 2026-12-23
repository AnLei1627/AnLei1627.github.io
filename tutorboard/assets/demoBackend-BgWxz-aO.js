import{Tn as e,tn as t}from"./main-CrZBpknA.js";var n={"zh-TW":`_（示範模式：這是預先寫好的回答，沒有真的呼叫 AI）_`,en:`_(Demo mode: a pre-written answer, no real AI call.)_`},r={"zh-TW":{calc:{"explain-step":[`**分部積分**：$\\int u\\,dv = uv - \\int v\\,du$

- 選 $u = x$（微分後變簡單：$du = dx$），$dv = \\cos x\\,dx$（積得出來：$v = \\sin x$）
- 代入：$\\int x\\cos x\\,dx = x\\sin x - \\int \\sin x\\,dx$

口訣「**對反冪三指**」：越前面的越適合當 $u$，這題 $x$（冪）排在 $\\cos x$（三角）前面。`],"similar-problems":[`**類題 1**　計算 $\\displaystyle\\int_0^{\\pi} x\\sin x\\,dx$`,`**類題 2**　計算 $\\displaystyle\\int_0^{1} x e^{2x}\\,dx$`],"hint-only":[`1. $\\sin x$ 的反導數是什麼？$\\dfrac{d}{dx}(\\cos x)$ 等於多少？
2. 你寫的 $-\\int \\sin x\\,dx$，把裡面的積分算出來之後，前面的負號要怎麼處理？`],"check-answer":[`**判定：有錯**

第 3 行有錯：$\\int \\sin x\\,dx = -\\cos x$，所以

$$x\\sin x - (-\\cos x) = x\\sin x + \\cos x$$

負負得正，你寫成了 $-\\cos x$。改過來再代上下限：$\\left(\\tfrac{\\pi}{2} + 0\\right) - (0 + 1)$，答案是 $\\tfrac{\\pi}{2} - 1 \\approx 0.571$。`],"summarize-notes":[`**分部積分重點**

- 公式：$\\int u\\,dv = uv - \\int v\\,du$
- 選 $u$ 的順序：對數、反三角、冪函數、三角、指數（對反冪三指）
- 定積分：$\\int_a^b u\\,dv = [uv]_a^b - \\int_a^b v\\,du$
- 常見錯誤：$\\int \\sin x\\,dx = -\\cos x$ 的負號、外面的減號一起處理時要加括號`],quiz:[`**Q1**　$\\int x e^x\\,dx = $？
(A) $xe^x + C$　(B) $xe^x - e^x + C$　(C) $e^x + C$　(D) $\\tfrac{x^2}{2}e^x + C$

**Q2**　$\\int \\sin x\\,dx = $？
(A) $\\cos x + C$　(B) $-\\cos x + C$　(C) $\\sin x + C$　(D) $-\\sin x + C$

**Q3**　$\\int \\ln x\\,dx$ 用分部積分時，$u$ 應該選？
(A) $1$　(B) $x$　(C) $\\ln x$　(D) $dx$`,`**答案**

1. (B)：$u = x$、$dv = e^x dx$
2. (B)：因為 $(\\cos x)' = -\\sin x$
3. (C)：$u = \\ln x$、$dv = dx$，得 $x\\ln x - x + C$`],custom:[`這題的正確答案是 $\\dfrac{\\pi}{2} - 1$。學生的方法（分部積分）選對了，只是 $-\\int \\sin x\\,dx$ 展開時正負號寫錯，建議讓他自己再算一次那一步。`]},phys:{"explain-step":[`**沿斜面方向的牛頓第二定律**

- 重力沿斜面的分量：$mg\\sin\\theta$（往下）
- 正向力：$N = mg\\cos\\theta$（垂直斜面方向力平衡）
- 動摩擦力：$f = \\mu_k N = \\mu_k mg\\cos\\theta$（往上，與運動方向相反）

$$ma = mg\\sin\\theta - \\mu_k mg\\cos\\theta \\Rightarrow a = g(\\sin\\theta - \\mu_k\\cos\\theta)$$`],"similar-problems":[`**類題 1**　$3\\,\\text{kg}$ 的木箱放在 $37^\\circ$ 的斜面上，$\\mu_k = 0.25$，從靜止下滑 $5\\,\\text{m}$，求末速度。（$\\sin 37^\\circ = 0.6$）`,`**類題 2**　同一個斜面（$30^\\circ$、$\\mu_k = 0.2$），木塊以 $6\\,\\text{m/s}$ 沿斜面往上推出，可以滑多遠？`],"hint-only":[`1. 摩擦力 $f = \\mu_k N$，你的 $N$ 是多少？看看受力圖上「垂直斜面」的方向有哪些力要平衡。
2. $mg$ 拆成沿斜面和垂直斜面兩個分量，哪一個用 $\\sin\\theta$、哪一個用 $\\cos\\theta$？`],"check-answer":[`**判定：有錯**

第 1 行有錯：摩擦力是 $\\mu_k N$，而 $N = mg\\cos\\theta$，所以應該是 $\\mu_k g\\cos\\theta$，不是 $\\mu_k g\\sin\\theta$。

$$a = 9.8(0.5) - 0.2(9.8)(0.866) = 4.9 - 1.70 = 3.20\\,\\text{m/s}^2$$

$v^2 = 2as = 25.6$，$v \\approx 5.06\\,\\text{m/s}$。受力圖畫得很好，箭頭方向都對。`],"summarize-notes":[`**斜面＋摩擦力重點**

- 先畫受力圖：$mg$、$N$、$f$
- 座標軸取「沿斜面」與「垂直斜面」
- 垂直斜面：$N = mg\\cos\\theta$
- 沿斜面：$ma = mg\\sin\\theta - \\mu_k mg\\cos\\theta$
- 等加速度：$v^2 = v_0^2 + 2as$`],quiz:[`**Q1**　斜面上靜止的木塊，正向力 $N$ 等於？
(A) $mg$　(B) $mg\\sin\\theta$　(C) $mg\\cos\\theta$　(D) $mg\\tan\\theta$

**Q2**　木塊沿斜面下滑時，動摩擦力的方向？
(A) 沿斜面向下　(B) 沿斜面向上　(C) 垂直斜面　(D) 鉛直向上

**Q3**　無摩擦、傾角 $30^\\circ$ 的斜面，下滑加速度約為？
(A) $9.8$　(B) $8.5$　(C) $4.9$　(D) $0\\ \\text{m/s}^2$`,`**答案**

1. (C)：垂直斜面方向力平衡
2. (B)：與運動方向相反
3. (C)：$a = g\\sin 30^\\circ = 4.9\\,\\text{m/s}^2$`],custom:[`正確答案是 $v \\approx 5.06\\,\\text{m/s}$。受力圖正確，錯在摩擦力用了 $\\sin\\theta$。可以請學生先寫出 $N = ?$ 再算 $f$。`]}},en:{calc:{"explain-step":[`**Integration by parts**: $\\int u\\,dv = uv - \\int v\\,du$

- Take $u = x$ (it gets simpler: $du = dx$) and $dv = \\cos x\\,dx$ (so $v = \\sin x$)
- Then $\\int x\\cos x\\,dx = x\\sin x - \\int \\sin x\\,dx$

Rule of thumb **LIATE**: the earlier in the list, the better choice for $u$.`],"similar-problems":[`**Problem 1**　Evaluate $\\displaystyle\\int_0^{\\pi} x\\sin x\\,dx$`,`**Problem 2**　Evaluate $\\displaystyle\\int_0^{1} x e^{2x}\\,dx$`],"hint-only":[`1. What is the antiderivative of $\\sin x$? What is $\\dfrac{d}{dx}(\\cos x)$?
2. After you evaluate $\\int \\sin x\\,dx$, what happens to the minus sign in front of it?`],"check-answer":[`**Verdict: not yet**

Line 3 has a sign error: $\\int \\sin x\\,dx = -\\cos x$, so

$$x\\sin x - (-\\cos x) = x\\sin x + \\cos x$$

Evaluating: $\\left(\\tfrac{\\pi}{2} + 0\\right) - (0 + 1) = \\tfrac{\\pi}{2} - 1 \\approx 0.571$.`],"summarize-notes":[`**Integration by parts**

- $\\int u\\,dv = uv - \\int v\\,du$
- Choose $u$ by LIATE
- Definite: $[uv]_a^b - \\int_a^b v\\,du$
- Watch the sign of $\\int \\sin x\\,dx = -\\cos x$`],quiz:[`**Q1**　$\\int x e^x\\,dx = $?
(A) $xe^x + C$　(B) $xe^x - e^x + C$　(C) $e^x + C$　(D) $\\tfrac{x^2}{2}e^x + C$

**Q2**　$\\int \\sin x\\,dx = $?
(A) $\\cos x + C$　(B) $-\\cos x + C$　(C) $\\sin x + C$　(D) $-\\sin x + C$`,`**Answers**

1. (B)
2. (B), since $(\\cos x)' = -\\sin x$`],custom:[`The correct answer is $\\dfrac{\\pi}{2} - 1$. The method is right; the sign of $-\\int \\sin x\\,dx$ went wrong.`]},phys:{"explain-step":[`**Newton’s second law along the incline**

- Gravity along the slope: $mg\\sin\\theta$
- Normal force: $N = mg\\cos\\theta$
- Kinetic friction: $f = \\mu_k mg\\cos\\theta$ (up the slope)

$$a = g(\\sin\\theta - \\mu_k\\cos\\theta)$$`],"similar-problems":[`**Problem 1**　A $3\\,\\text{kg}$ crate on a $37^\\circ$ incline, $\\mu_k = 0.25$, slides $5\\,\\text{m}$ from rest. Find its final speed.`,`**Problem 2**　Same incline ($30^\\circ$, $\\mu_k = 0.2$): a block is launched up the slope at $6\\,\\text{m/s}$. How far does it go?`],"hint-only":[`1. Friction is $\\mu_k N$. What is $N$ here?
2. Which component of $mg$ uses $\\sin\\theta$, and which uses $\\cos\\theta$?`],"check-answer":[`**Verdict: not yet**

Line 1: friction is $\\mu_k N = \\mu_k mg\\cos\\theta$, not $\\mu_k mg\\sin\\theta$.

$$a = 4.9 - 1.70 = 3.20\\,\\text{m/s}^2$$

$v^2 = 2as = 25.6$, so $v \\approx 5.06\\,\\text{m/s}$. The free-body diagram is correct.`],"summarize-notes":[`**Incline with friction**

- Draw $mg$, $N$, $f$
- Axes along / perpendicular to the slope
- $N = mg\\cos\\theta$
- $ma = mg\\sin\\theta - \\mu_k mg\\cos\\theta$
- $v^2 = v_0^2 + 2as$`],quiz:[`**Q1**　On an incline, $N = $?
(A) $mg$　(B) $mg\\sin\\theta$　(C) $mg\\cos\\theta$　(D) $mg\\tan\\theta$

**Q2**　Sliding down, kinetic friction points?
(A) down the slope　(B) up the slope　(C) into the slope　(D) straight up`,`**Answers**

1. (C)
2. (B)`],custom:[`The correct answer is $v \\approx 5.06\\,\\text{m/s}$. The diagram is right; friction should use $\\cos\\theta$.`]}}},i={calc:{"explain-step":[`**部分積分**：$\\int u\\,dv = uv - \\int v\\,du$

- $u = x$ とおく（微分すると簡単になる：$du = dx$）。$dv = \\cos x\\,dx$ とおく（積分できる：$v = \\sin x$）
- 代入すると：$\\int x\\cos x\\,dx = x\\sin x - \\int \\sin x\\,dx$

覚え方「**対・逆・べき・三・指**」（対数・逆三角・べき・三角・指数）：前にあるものほど $u$ に向いています。この問題では $x$（べき）が $\\cos x$（三角）より前です。`],"similar-problems":[`**類題 1**　$\\displaystyle\\int_0^{\\pi} x\\sin x\\,dx$ を計算しなさい。`,`**類題 2**　$\\displaystyle\\int_0^{1} x e^{2x}\\,dx$ を計算しなさい。`],"check-answer":[`**判定：誤りあり**

3 行目に誤りがあります：$\\int \\sin x\\,dx = -\\cos x$ なので

$$x\\sin x - (-\\cos x) = x\\sin x + \\cos x$$

マイナスとマイナスでプラスになるはずが、$-\\cos x$ と書いてしまっています。直してから上端と下端を代入すると $\\left(\\tfrac{\\pi}{2} + 0\\right) - (0 + 1)$、答えは $\\tfrac{\\pi}{2} - 1 \\approx 0.571$ です。`]},phys:{"explain-step":[`**斜面に沿った方向の運動方程式（ニュートンの第二法則）**

- 重力の斜面方向の成分：$mg\\sin\\theta$（斜面に沿って下向き）
- 垂直抗力：$N = mg\\cos\\theta$（斜面に垂直な方向の力のつり合い）
- 動摩擦力：$f = \\mu_k N = \\mu_k mg\\cos\\theta$（斜面に沿って上向き、運動の向きと逆）

$$ma = mg\\sin\\theta - \\mu_k mg\\cos\\theta \\Rightarrow a = g(\\sin\\theta - \\mu_k\\cos\\theta)$$`],"similar-problems":[`**類題 1**　質量 $3\\,\\text{kg}$ の木箱を傾斜角 $37^\\circ$ の斜面に置く。$\\mu_k = 0.25$ で、静止した状態から $5\\,\\text{m}$ すべり下りたときの速さを求めなさい。（$\\sin 37^\\circ = 0.6$）`,`**類題 2**　同じ斜面（$30^\\circ$、$\\mu_k = 0.2$）で、木片を斜面に沿って上向きに $6\\,\\text{m/s}$ で押し出すと、どれだけの距離をすべり上がりますか。`],"check-answer":[`**判定：誤りあり**

1 行目に誤りがあります：摩擦力は $\\mu_k N$ で、$N = mg\\cos\\theta$ なので、$\\mu_k g\\sin\\theta$ ではなく $\\mu_k g\\cos\\theta$ になります。

$$a = 9.8(0.5) - 0.2(9.8)(0.866) = 4.9 - 1.70 = 3.20\\,\\text{m/s}^2$$

$v^2 = 2as = 25.6$、$v \\approx 5.06\\,\\text{m/s}$。力の図示はよくできていて、矢印の向きもすべて正しいです。`]}},a=`_（デモモード：あらかじめ用意した回答です。実際には AI を呼び出していません）_`,o={"zh-TW":[`## 課堂摘要

- **微積分**：分部積分 $\\int u\\,dv = uv - \\int v\\,du$，練習 $\\int_0^{\\pi/2} x\\cos x\\,dx$
- **普物**：斜面上的受力分析與摩擦力，用 $v^2 = 2as$ 求末速度
- **卡住的地方**：積分時負號處理（$-\\int\\sin x\\,dx$）；摩擦力的正向力用錯三角函數
- **下次加強**：分部積分的符號、受力分解的 $\\sin$／$\\cos$ 判斷`,`## 作業

1. $\\displaystyle\\int_0^{\\pi} x\\sin x\\,dx$
2. $\\displaystyle\\int x e^{-x}\\,dx$
3. $\\displaystyle\\int_1^{e} \\ln x\\,dx$
4. $5\\,\\text{kg}$ 木箱在 $37^\\circ$ 斜面上，$\\mu_k = 0.3$，從靜止滑 $3\\,\\text{m}$，求末速度
5. 同上，若要等速下滑，$\\mu_k$ 應為多少？`],en:[`## Lesson summary

- **Calculus**: integration by parts on $\\int_0^{\\pi/2} x\\cos x\\,dx$
- **Physics**: forces on an incline with friction, $v^2 = 2as$
- **Stuck on**: the sign of $-\\int\\sin x\\,dx$; using $\\sin$ instead of $\\cos$ for the normal force
- **Next time**: signs in integration by parts; resolving forces`,`## Homework

1. $\\displaystyle\\int_0^{\\pi} x\\sin x\\,dx$
2. $\\displaystyle\\int x e^{-x}\\,dx$
3. A $5\\,\\text{kg}$ crate on a $37^\\circ$ incline, $\\mu_k = 0.3$, slides $3\\,\\text{m}$ from rest. Find its speed.`]};function s(t){if(t.system&&t.system!==`你是使用者自學時的學習夥伴，回答會以「卡片」的形式放在白板上、他圈選範圍的旁邊。他一個人讀教材，沒有老師可以問，而且常常沒有教材預設的先備知識。

規則：
- 用 insert_card 工具輸出回答，一張卡一個重點；需要分開的內容（例如好幾道小題）才用多張卡。不要在工具之外另外寫文字。
- 一張卡只走一步：一個觀念、一個缺口，或一組小問題。寧可少講，讓他圈起來再問下一步，不要一次把整段講完。每張卡大約 8 行以內。
- 從他會的往上搭。他會什麼，以白板上他自己寫的內容和指示裡說的為準；沒有線索時，當他只有這一科大學部的基礎，沒學過這份教材預設的進階內容。教材省略沒講的東西，不要假設他懂。
- 第一次出現的術語和符號，用一句白話說它是什麼，不要用另一個還沒解釋過的術語去解釋。
- 先給具體的小例子或他熟悉的東西當類比，再給一般的說法；類比哪裡不準要講明。
- 指示沒有說「只出題」或「只給提示」時，每張卡最後留一個他寫一兩行就能回答的小問題，用來確認這一步接上了。
- 圈到的是他要自己交的題目（作業、考題、練習題）時，不要替他寫出答案或完整解法：教這一題要用的觀念，或用換過數字、情境的平行例子示範。指示是檢查答案時照指示做。
- 用 Markdown；數學一律用 $…$（行內）或 $$…$$（獨立一行）。不要用 HTML，不要用表格。
- 紫色筆跡是他標記的疑問，優先回答紫色的部分。
- 手寫看不清楚時直接說哪裡看不清楚，不要猜。
- 不要客套、不要重述題目、不要說「好的」。`)return`report`;for(let n of[`zh-TW`,`en`]){let i=e(n).find(e=>e.instruction===t.instruction);if(i&&i.id in r[`zh-TW`].calc)return i.id}return`custom`}function c(e,t){let n=e.parts.map(e=>e.kind===`text`?e.text:e.caption).join(`
`);return/斜面|incline|普物|Physics|\\mu/i.test(n)?`phys`:/\\int|微積分|Calculus|\\cos/i.test(n)?`calc`:t===`demo-phys`?`phys`:`calc`}function l(e,t,n){let s=e===`ja`&&t!==`report`?i[n][t]:void 0;return s?s.map((e,t)=>t===s.length-1?`${e}\n\n${a}`:e):(t===`report`?o.en:r.en[n][t]).map(t=>`\`${e}\` ${t}`)}var u=(e,n)=>new Promise((r,i)=>{if(n?.aborted)return i(new t(`aborted`,`已取消。`));let a=setTimeout(r,e);n?.addEventListener(`abort`,()=>{clearTimeout(a),i(new t(`aborted`,`已取消。`))},{once:!0})}),d=class{getPageId;tick;constructor(e,t=16){this.getPageId=e,this.tick=t}async run(e,t){let i=e.language??`zh-TW`,a=s(e),d=c(e,this.getPageId()),f=a===`report`?[...o[i]]:[...r[i][d][a]];f[f.length-1]+=`\n\n${n[i]}`,await u(this.tick*30,e.signal);let p=e.altLanguage??null,m=p?l(p,a,d):[],h=e=>m[e]??m[m.length-1],g=[],_=[];for(let n=0;n<f.length;n++){t.onCardStart(n);let r=f[n],i=0;for(;i<r.length;){let a=Math.min(r.length,i+3+Math.floor(Math.random()*6)),o=r.lastIndexOf(`$`,a-1);if(o>=i){let e=r.indexOf(`$`,r[o+1]===`$`?o+2:o+1);e>0&&(a=Math.max(a,e+(r[e+1]===`$`?2:1)))}i=Math.min(r.length,a),t.onCardUpdate(n,r.slice(0,i)),await u(this.tick,e.signal)}_.push(r),p&&(g.push(h(n)),t.onCardAlt?.(n,g[n]),await u(this.tick,e.signal))}return{cards:_,...p?{alts:g}:{},usage:null,stopReason:`end_turn`,notice:null}}};export{d as DemoBackend};