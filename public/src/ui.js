const LOGO='assets/brand.svg',ART='assets/desk.svg'
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const esc=x=>String(x??'').replace(/[&<>"']/g,a=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[a]))
const icon=(n,z=19)=>`<svg aria-hidden="true" width="${z}" height="${z}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round">${icons[n]||icons.Circle}</svg>`
function B(a,t,cls='btn',i='',tail='',extra=''){return `<button type="button" data-do="${a}" class="${cls}" ${extra}>${i?icon(i):''}${t}${tail?icon(tail,18):''}</button>`}
const jump=(key,txt,c='txt',i='',tail='')=>B('go:'+key,txt,c,i,tail)
const ib=(a,i,t)=>B(a,'','icon',i,'',`aria-label="${t}" title="${t}"`)
const wrap=(c,v)=>`<div class="${c}">${v}</div>`, sub=t=>`<p class="copy">${t}</p>`,kicker=(t,i)=>wrap('kicker',(i?icon(i,16):'')+t),title=(txt,t='')=>`<h1>${txt}</h1>${t?sub(t):''}`
const tools=t=>wrap('tools',t),gap='<div class="gap"></div>',two=(a,b,c='')=>wrap('between '+c,a+b)
const back=(k,t)=>jump(k,t,'back','ArrowLeft'),tag=(s,c='',i='')=>`<span class="tag ${c}">${i?icon(i,15):''}${s}</span>`
const face=`<span class="paperface tallnori" aria-hidden="true"><img src="${ART}" alt=""></span>`,logo=`<span class="logo"><img src="${LOGO}" alt="Nori"></span>`,art=`<img class="art" src="${ART}" alt="Tall Nori with a green sleeve">`
const tile=(i,c='blue')=>`<span class="tile ${c}">${i.startsWith('<')?i:icon(i,22)}</span>`
const row=(a,t,d,g='',badge='')=>B(a,`${g}<span class="grow"><span class="round">${t}</span><small>${d}</small></span>${badge}${icon('ChevronRight',19)}`,'listrow')
const section=(t,r='')=>two(`<h2>${t}</h2>`,r,'section')
const info=(t,i='Info',c='blue')=>wrap('soft '+c,icon(i,20)+`<div>${t}</div>`)
const seg=(key,items,val)=>wrap("seg",items.map((v,i)=>B('set:'+key+':'+i,v,i===val?'chosen':'','','',`aria-pressed="${val===i}"`)).join(''))
const field=(label,child)=>`<div class="field"><span class="label">${label}</span>${child}</div>`
const select=(id,label,opts,val)=>`<label>${label}<select id="${id}">${opts.map((x,i)=>`<option value="${i}" ${i===val?'selected':''}>${esc(x)}</option>`).join('')}</select></label>`
const input=(id,label,val='',kind='text',other='')=>`<label>${label}<input id="${id}" type="${kind}" value="${esc(val)}" ${other}></label>`
