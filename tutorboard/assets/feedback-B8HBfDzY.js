import{n as e}from"./parse-DLHROkmd.js";function t(t,n,r,i){let a=r.replace(/\r\n?/g,`
`).trim();if(!a)throw Error(`回饋是空的`);let o=e(t).blocks.find(e=>e.id===n);if(!o)throw Error(`講義裡找不到這一塊（id: ${n}），可能已經被改名或刪掉`);let s=t.startsWith(`﻿`)?`﻿`:``,c=t.includes(`\r
`)?`\r
`:`
`,l=t.replace(/^﻿/,``).replace(/\r\n?/g,`
`).split(`
`),u=[``,`> [!回饋] ${i}（TutorBoard）`,...a.split(`
`).map(e=>e.trim()?`> ${e}`:`>`)];return l.splice(o.endLine,0,...u),s+l.join(c)}function n(e){let t=e.lastIndexOf(`/`);return t<0?{dir:``,file:e}:{dir:e.slice(0,t),file:e.slice(t+1)}}async function r(e,r,i){let a=await e.readText(r.path);if(a===null)throw Error(`筆記庫裡找不到 ${r.path}（被搬走或改名了？）`);let o=t(a,i.blockId,i.text,i.date),{dir:s,file:c}=n(r.path);return(await e.commitFolder(s,[{path:c,data:new TextEncoder().encode(o)}],`講義回饋：${i.heading||i.blockId}`,void 0,!0))?.url??null}export{t as appendFeedback,r as sendHandoutFeedback};