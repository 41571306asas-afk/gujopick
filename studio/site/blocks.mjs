// 승인된 공통 섹션. 견본은 이 블록을 데이터로 조합한다. 여기에 없는 코드는 관리자 화면에서 등록할 수 없다.
// 이미 배포된 variant의 HTML 구조는 바꾸지 않고, 새 구조가 필요하면 variant를 추가한다.
import {fill,INFO,LISTS,ACTIONS} from './model.mjs'
import {xAttr} from './refer.mjs'
export const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const br=(v,edit)=>esc(v).replace(/\n/g,edit?'<br>':' <br>')
const T=(label,max,opt={})=>({type:'text',label,max,...opt})
const I=(label,ratio,min,opt={})=>({type:'image',label,ratio,min,...opt})
const L=(label,max=16)=>({type:'link',label,max})

function text(c,path,v,{tag='p',cls='',max=80,ph='내용 입력',attr=''}={}){
 const out=fill(v,c.w)
 if(!out&&!c.edit)return ''
 return `<${tag}${cls?` class="${cls}"`:''}${attr}${c.edit?` data-e="${path}" data-max="${max}" data-ph="${esc(ph)}"`:''}>${br(out,c.edit)}</${tag}>`
}
const f=(c,s,k,o)=>{const d=blocks[s.type].fields[k];return text(c,`s.${s.id}.${k}`,s.d[k],{max:d.max,ph:d.label,...o})}
const digits=v=>String(v||'').replace(/\D/g,'')
export function target(c,to){
 const i=c.doc.info
 if(to==='call')return i.phone?'tel:'+digits(i.phone):''
 if(to==='sms')return /^01/.test(digits(i.phone))?'sms:'+digits(i.phone):''
 if(to==='map')return i.place||(i.address?'https://map.naver.com/p/search/'+encodeURIComponent(i.address):'')
 if(to==='inquiry'){const s=c.doc.sections.find(x=>x.type==='inquiry'&&!x.hide);return s?'#'+s.id:target(c,'call')}
 if(Object.hasOwn(ACTIONS,to))return i[to]||''
 if(/^#/.test(to))return c.doc.sections.some(x=>'#'+x.id===to&&!x.hide)?to:''
 return /^https:\/\//.test(to)?to:''
}
const out=h=>/^https:/.test(h)?' target="_blank" rel="noopener noreferrer"':''
export function button(c,path,l,cls='btn'){
 if(!l)return c.edit?`<a class="${cls} is-empty" data-l="${path}" role="button">+ 버튼</a>`:''
 const href=target(c,l.to)
 if(!href&&!c.edit)return ''
 return `<a class="${cls}${href?'':' is-off'}" href="${esc(href||'#')}"${out(href)}${c.edit?` data-l="${path}"`:''}>${esc(fill(l.label,c.w))}</a>`
}
export function pic(c,path,v,{ratio='4/3',alt='',cls='',big=false,eager=false,name=''}={}){
 const src=v&&c.img(v.src,big),r=ratio.replace(':','/')
 const e=c.edit?` data-i="${path}" data-ratio="${r}"`:''
 if(!src)return c.edit||name?`<div class="pic tile ${cls}" style="--r:${r}"${e}><span>${esc(name||'사진 넣기')}</span></div>`:''
 const pos=`--fx:${v.fx}%;--fy:${v.fy}%`+(v.z>1?`;--z:${v.z}`:'')+(v.mx!==undefined?`;--mx:${v.mx}%;--my:${v.my}%;--mz:1`:'')
 return `<div class="pic${v.cut?' cut':''} ${cls}" style="--r:${r}"${e}><img src="${esc(src)}" alt="${esc(v.alt||c.alt(v.src)||fill(alt,c.w))}" style="${pos}"${v.w?` width="${Math.round(v.w)}" height="${Math.round(v.h)}"`:''} ${eager?'fetchpriority="high"':'loading="lazy" decoding="async"'}></div>`
}
// 견본 스타일마다 그릴 수 있는 모양. 적지 않은 섹션은 모든 모양을 쓸 수 있고, 빈 목록이면 그 스타일에 없는 섹션이다.
const COMMON={hero:['wide'],quick:['zone','tiles'],items:['course','grid','list'],steps:['cards','row'],gallery:['look','cards','strip'],reviews:['cards'],banner:['card','band','slides'],story:['half','split']}
const STYLES={
 slip:{only:{hero:['slip','cover'],quick:[],board:[],items:['grid','list'],steps:['bench','row'],gallery:['strip','mosaic'],reviews:['columns'],banner:['band'],panel:[],branches:[],stats:[],story:['split'],inquiry:['form']}},
 mall:{frame:{tools:['find','call','ask'],foot:'help'},only:{hero:['shop'],quick:['tiles'],items:['shelf','grid','list'],steps:['cards','row'],gallery:['cards','strip'],reviews:['cards'],banner:['card','band'],story:['split'],inquiry:['form']}},
 gauge:{frame:{tools:['call','ask'],foot:'help'},only:{...COMMON,hero:['lookup'],items:['grade','course','list'],gallery:['strip','cards']}},
 fork:{frame:{pair:true,tools:['find','call'],foot:'help',dock:'pair'},only:{...COMMON,hero:['trade'],items:['list','course'],gallery:['cards','look']}},
 class:{frame:{tools:['call','ask'],quick:true,foot:'help'},only:{...COMMON,inquiry:['steps','form'],gallery:['cards','strip']}},
 wave:{frame:{bar:'branches',foot:'branches',dock:'pair'},only:{...COMMON,items:['round','course'],gallery:['look','strip']}},
 towns:{frame:{tools:['ask'],foot:'cols'},only:{...COMMON,gallery:['look','strip']}},
 look:{frame:{bar:'notice',tools:['links'],foot:'cols',dock:'pair'},only:{...COMMON,gallery:['look','wall','cards']}},
 margin:{frame:{rail:true,tools:['call'],foot:'cols'},only:{...COMMON,gallery:['stage','look','strip']}},
 refer:{frame:{tools:['call','ask'],foot:'help'},only:{hero:['wide','duo','plain'],quick:['tiles','zone'],items:['grid','course','round','shelf','list'],steps:['row','cards'],gallery:['cards','look','strip','mosaic','stage'],reviews:['cards'],banner:['band','card'],story:['split','half']}},
 panels:{frame:{bar:'hours',dots:true,foot:'thin',dock:'pair'},only:{...COMMON,items:['list','course'],gallery:['look','strip']}}
}
// 참고 디자인 새 판에서만 그리는 모양. 꾸밈 규칙이 없는 다른 견본의 편집 화면에는 나오지 않는다.
const AIR={hero:['open'],quick:['icons','ways'],items:['poster'],board:['tape'],faq:['chat']},AIRY=/^refer@1\.[12]\.0$/
// 1.2.0 부터: 흐르는 상품 줄이 있는 첫 화면, 위아래로 도는 목록, 장점 카드, 두 갈래 안내 판, 흐르는 낱말
const FLOW={hero:['flow'],items:['roll'],feats:['grid'],banner:['twin','cut'],board:['words'],faq:['cards']},FLOWY='refer@1.2.0'
const styleOf=style=>STYLES[String(style||'').split('@')[0]]
export const looks=(style,type)=>{const flow=FLOW[type]||[],air=[...flow,...(AIR[type]||[])],mine=AIRY.test(style)?style===FLOWY?air:AIR[type]||[]:[],all=Object.keys(blocks[type].variants),only=styleOf(style)?.only[type];return only?[...mine,...only.filter(v=>all.includes(v)&&!air.includes(v))]:all.filter(v=>!air.includes(v)||mine.includes(v))}
// 제목을 칸 폭에 맞춘다. 낱말을 끊지 않고 정한 줄 수 안에 드는 가장 큰 글자 크기를 고른다.
const wideOf=ch=>/[가-힣ㄱ-ㆎ一-龥]/.test(ch)?.85:/\s/.test(ch)?.24:/[.,'’·:!|il]/.test(ch)?.3:/[A-Z0-9%&@]/.test(ch)?.66:.55
export function fitTitle(t,col,max,lines=3,min=30){
 for(let z=max;z>min;z-=2){let n=0,ok=true;for(const l of String(t).split('\n')){let x=0;n++;for(const w of l.trim().split(/\s+/)){const v=[...w].reduce((a,ch)=>a+wideOf(ch),0)*z;if(v>col){ok=false;break}if(x&&x+.24*z+v>col){n++;x=v}else x+=(x?.24*z:0)+v}if(!ok)break}if(ok&&n<=lines)return z}
 return min
}
const cash=v=>{const m=/^([\d,.]+)(\s*(?:만\s*)?원.*)$/.exec(v);return m?`<em>${esc(m[1])}</em>${esc(m[2])}`:esc(v)}
export const frameOf=style=>styleOf(style)?.frame
const PATHS={left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',find:'M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13zM15.4 15.4 20 20',call:'M5 4h4l2 5-2.6 1.6a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2.2 2A16 16 0 0 1 3 6.2A2 2 0 0 1 5 4z',home:'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z',list:'M4 5h7v7H4zM13 5h7v7h-7zM4 14h7v6H4zM13 14h7v6h-7z',ask:'M4 5h16v11H9l-5 4z',up:'M5 15l7-7 7 7',stop:'M8 5v14M16 5v14',go:'M8 5l11 7-11 7z',won:'M4 6l3.5 12L12 7l4.5 11L20 6M3 11h18',pin:'M12 21s7-6.3 7-11.5a7 7 0 1 0-14 0C5 14.7 12 21 12 21zM12 7.5a2.3 2.3 0 1 1 0 4.6 2.3 2.3 0 0 1 0-4.6z',check:'M5 12.5l4.5 4.5L19 7.5',photo:'M4 5.5h16v13H4zM4 16l4.6-4.4 3.4 3 3.2-2.7L20 16M9 9.4v.1',quest:'M4 5h16v11.5H9.5L5 20.5v-4H4zM10 9.2a2.1 2.1 0 1 1 3 1.9c-.7.3-1 .7-1 1.3M12 14.3v.1',clock:'M12 4a8 8 0 1 1 0 16 8 8 0 0 1 0-16zM12 8v4.4l3 1.8',down:'M6 9.5l6 6 6-6'}
export const icon=k=>`<svg class="i" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${PATHS[k]}"/></svg>`
// 참고한 화면의 제목 버릇: 위의 작은 이름표, 마지막 낱말만 대표색
const TAG={items:'{items}',price:'{price}',steps:'{steps}',gallery:'{gallery}',board:'{items}',feats:'{shop}',faq:'궁금한 점',inquiry:'{inquiry}',visit:'{visit}'}
const lit=(c,on,h)=>on?h.replace(/([^<>\n]+)(<\/h[12]>)/,(_,t,end)=>{const w=t.trim().split(/\s+/),all=w.length>2&&/<br>[^<>\n]+<\/h[12]>/.test(h),k=all?0:t.trimEnd().lastIndexOf(w.at(-1));return `${t.slice(0,k)}<em class="hl">${t.slice(k)}</em>${end}`}):h
const chip=(c,s)=>s.x?.g&&TAG[s.type]?`<span class="chip">${esc(fill(TAG[s.type],c.w))}</span>`:''
const head=(c,s,cls='')=>`<header class="head ${cls}">${chip(c,s)}${lit(c,s.x?.h,f(c,s,'title',{tag:'h2'}))}${blocks[s.type].fields.body?f(c,s,'body',{cls:'lead'}):''}</header>`
const row=(c,key,i,k,o={})=>{const spec=LISTS[key].fields[k];return text(c,`d.${key}.${i}.${k}`,c.doc.data[key][i][k],{max:spec[1],ph:spec[0],...o})}
const price=x=>x.price||'문의'
const slideNav=(c,n)=>c.edit?'<p class="wrap more-b"><button type="button" class="btn btn-line" data-add="banners">배너 추가</button></p>':n>1?`<div class="sl-n"><button type="button" data-go="-1" aria-label="이전 배너">${icon('left')}</button><span aria-live="off"><b>1</b> / ${n}</span><button type="button" data-go="1" aria-label="다음 배너">${icon('right')}</button><button type="button" data-hold aria-label="자동 넘김 멈추기">${icon('stop')}</button></div>`:''
// 옵션별 가격: 한 줄에 하나씩 '이름: 금액'. 금액을 적지 않은 줄은 대표 가격을 쓴다.
export function gradesOf(c,x){
 return String(x.grades||c.w.cGrades||'').split('\n').map(l=>l.trim()).filter(Boolean).slice(0,8).map(l=>{const m=/^(.+?)\s*[::]\s*(.+)$/.exec(l)||/^(.+?)\s+([\d,.]+\s*(?:만\s*)?원.*)$/.exec(l);return m?[m[1],m[2]]:[l,fill(price(x),c.w)]})
}
const groups=rows=>[...new Set(rows.map(x=>x.group).filter(Boolean))]
const open=(s,cls,x='')=>`<section id="${s.id}" class="sec ${cls}" data-s="${s.id}"${x}${s.x?xAttr(s.x):''}>`
// 장식용 줄무늬. 실제 바코드가 아니므로 화면 낭독기에서는 읽지 않는다.
const bars=t=>{let x=0,o='',h=2166136261;for(const ch of t+'gujopick')h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0;for(let i=0;i<46;i++){h=Math.imul(h^(h>>>13),1540483477)>>>0;const a=1+h%3,b=1+(h>>>7)%3;o+=`<rect x="${x}" width="${a}" height="30"/>`;x+=a+b}return `<svg class="bars" viewBox="0 0 ${x} 30" preserveAspectRatio="none" aria-hidden="true">${o}</svg>`}

function slip(c,s){
 const rows=c.doc.data.items.slice(0,6)
 return `<aside class="slip" data-slip aria-label="${esc(fill('{slip}',c.w))}"><div class="slip-in">
 <p class="slip-shop">${esc(c.doc.info.shop||'업체명')}</p>${f(c,s,'slip',{cls:'slip-t'})}
 <dl class="lines">${rows.map((x,i)=>`<div><dt>${esc(fill(x.name,c.w))}</dt><dd>${esc(fill(price(x),c.w))}</dd></div>`).join('')}</dl>
 ${f(c,s,'note',{cls:'slip-n'})}
 ${c.doc.info.hours?`<dl class="lines small"><div><dt>영업시간</dt><dd>${esc(c.doc.info.hours)}</dd></div></dl>`:''}
 ${bars(c.doc.info.shop||'')}</div></aside>`
}
const map=c=>({naver:target(c,'map'),kakao:c.doc.info.address?'https://map.kakao.com/link/search/'+encodeURIComponent(c.doc.info.address):''})

export const blocks={
 hero:{label:'첫 화면',once:true,fields:{kicker:T('짧은 소개',30),title:T('큰 제목',44,{lines:3}),body:T('설명',110),slip:T('전표 제목',24),note:T('전표 안내',70),cta:L('주 버튼'),cta2:L('보조 버튼'),image:I('대표 사진','16:10',[1600,1000])},
  variants:{
   // 사진을 넓게 까는 첫 화면. 추가 배너가 있으면 옆으로 넘어간다.
   wide:(c,s)=>{const more=c.doc.data.banners,to=target(c,s.d.cta?.to||'inquiry')
    return `${open(s,'hero hero-wide'+(c.edit?' flat':''),' data-slides aria-label="대표 화면"')}<div class="rail"${more.length&&!c.edit?' tabindex="0"':''}>
    <article class="scene">${pic(c,`s.${s.id}.image`,s.d.image,{ratio:'16:9',big:true,eager:true,alt:'{shop} 대표 사진',name:' '})}<div class="wrap"><div class="sl">${f(c,s,'kicker',{cls:'kicker'})}${f(c,s,'title',{tag:'h1'})}${f(c,s,'body')}<div class="cta">${button(c,`s.${s.id}.cta`,s.d.cta,'btn btn-main')}${button(c,`s.${s.id}.cta2`,s.d.cta2,'btn btn-sub')}</div></div></div></article>
    ${more.map((x,i)=>`<article class="scene">${pic(c,`d.banners.${i}.image`,x.image,{ratio:'16:9',big:true,alt:x.title,name:' '})}<div class="wrap"><div class="sl">${row(c,'banners',i,'small',{cls:'kicker'})}${row(c,'banners',i,'title',{tag:'h2'})}${to&&!c.edit?`<div class="cta"><a class="btn btn-main" href="${esc(to)}"${out(to)}>${esc(fill(s.d.cta?.label||'{action}',c.w))}</a></div>`:''}</div></div></article>`).join('')}</div>
    ${slideNav(c,more.length+1)}<svg class="wave" viewBox="0 0 1440 110" preserveAspectRatio="none" aria-hidden="true"><path d="M0 60C180 10 380 8 640 44s520 44 800-6v72H0z" opacity=".35"/><path d="M0 84C240 40 470 34 760 66s460 30 680-8v52H0z" opacity=".55"/><path d="M0 96C60 74 200 62 420 74s360 34 600 22 330-34 420 6v8H0z"/></svg></section>`},
   // 글과 사진을 나란히 놓는 첫 화면
   duo:(c,s)=>`${open(s,'hero hero-duo')}<div class="wrap duo"><div class="sl">${f(c,s,'kicker',{cls:'kicker'})}${f(c,s,'title',{tag:'h1'})}${f(c,s,'body')}<div class="cta">${button(c,`s.${s.id}.cta`,s.d.cta,'btn btn-main')}${button(c,`s.${s.id}.cta2`,s.d.cta2,'btn btn-sub')}</div></div>${pic(c,`s.${s.id}.image`,s.d.image,{ratio:'4:3',big:true,eager:true,alt:'{shop} 대표 사진'})}</div></section>`,
   // 옅은 바탕에 큰 글을 왼쪽에 두고, 오른쪽 끝까지 닿는 사진판 위에 고른 품목의 금액표를 얹은 첫 화면
   open:(c,s)=>{const R=c.doc.ref?.hero||{},T=c.doc.ref?.t||{},all=c.doc.data.items.slice(0,12),t=fill(s.d.title,c.w),ask=c.edit?'':target(c,'inquiry'),pick=!!R.pill&&all.length>1&&ask&&target(c,s.d.cta?.to||'')===ask,tag=R.card&&all.length
    return `${open(s,'hero hero-open',`${pick?' data-lookup':''} style="--fs:${fitTitle(t,500,T.h1||84)};--fsm:${fitTitle(t,350,T.h1m||48,3,26)}"`)}<div class="wrap open-in"><div class="sl">${f(c,s,'kicker',{cls:'kicker'})}${f(c,s,'title',{tag:'h1'})}${f(c,s,'body')}${pick?`<div class="pk"><label><span class="hp">${esc(fill('{item}',c.w))} 고르기</span><select>${all.map((x,i)=>`<option value="${i}">${esc(fill(x.name,c.w))}</option>`).join('')}</select>${icon('down')}</label><a class="btn btn-main" href="${esc(ask)}"${out(ask)} data-ask-now>${esc(fill(s.d.cta.label,c.w))}</a></div>${button(c,`s.${s.id}.cta2`,s.d.cta2,'hk')}`:`<div class="cta">${button(c,`s.${s.id}.cta`,s.d.cta,'btn btn-main')}${button(c,`s.${s.id}.cta2`,s.d.cta2,'btn btn-sub')}</div>`}</div></div>
    <div class="open-p">${pic(c,`s.${s.id}.image`,s.d.image,{ratio:'4:3',big:true,eager:true,alt:'{shop} 대표 사진',name:' '})}${tag?`<div class="tg">${(pick?all:all.slice(0,1)).map((x,i)=>`<div class="lk-i" data-n="${i}"${i?' hidden':''}><b>${esc(fill(x.name,c.w))}</b>${x.desc?`<small>${esc(fill(x.desc,c.w))}</small>`:''}<strong${fill(price(x),c.w).length>9?' class="s"':''}>${cash(fill(price(x),c.w))}</strong></div>`).join('')}</div>`:''}</div></section>`},
   // 큰 글로 시작하는 첫 화면
   plain:(c,s)=>`${open(s,'hero hero-plain')}<div class="wrap"><div class="sl">${f(c,s,'kicker',{cls:'kicker'})}${f(c,s,'title',{tag:'h1'})}${f(c,s,'body')}<div class="cta">${button(c,`s.${s.id}.cta`,s.d.cta,'btn btn-main')}${button(c,`s.${s.id}.cta2`,s.d.cta2,'btn btn-sub')}</div></div></div></section>`,
   // 가운데 큰 제목 아래로 상품이 흐르고, 큰 버튼 두 개로 나뉘는 첫 화면
   trade:(c,s)=>{const all=c.doc.data.deals.length?c.doc.data.deals:c.doc.data.items,key=c.doc.data.deals.length?'deals':'items'
    return `${open(s,'hero hero-trade')}<div class="wrap">${f(c,s,'kicker',{cls:'kicker'})}${f(c,s,'title',{tag:'h1'})}${f(c,s,'body')}<ul class="tags">${c.doc.data.steps.slice(0,4).map(x=>`<li>${icon('check')}${esc(fill(x.title,c.w))}</li>`).join('')}</ul></div>
    <div class="tape" ${c.edit?'':'data-flow tabindex="0" role="group" aria-label="'+esc(fill('{items}',c.w))+'"'}><ul>${all.slice(0,12).map((x,i)=>`<li>${pic(c,`d.${key}.${i}.image`,x.image,{ratio:'1:1',alt:x.name,name:fill(x.name,c.w).slice(0,4)})}<div>${row(c,key,i,'name',{tag:'h3'})}${c.edit?row(c,key,i,'price',{tag:'strong'}):`<strong>${esc(fill(price(x),c.w))}</strong>`}</div></li>`).join('')}</ul></div>
    <div class="wrap two-b"><div class="b1">${button(c,`s.${s.id}.cta`,s.d.cta,'big')}${icon('right')}</div><div class="b2">${button(c,`s.${s.id}.cta2`,s.d.cta2,'big')}${icon('right')}</div></div></section>`},
   // 가운데 큰 글 아래로 상품이 저절로 흐르고, 그 아래 두 갈래로 나뉘는 첫 화면. 참고한 화면에 있던 부분만 켠다
   flow:(c,s)=>{const R=c.doc.ref?.hero||{},all=c.doc.data.items.slice(0,12),i=c.doc.info,ask=c.edit?'':target(c,'inquiry'),two=['cta','cta2'].map((k,n)=>[button(c,`s.${s.id}.${k}`,s.d[k],'lk-a'),fill(n?'{cQuickSee}':'{cQuickAsk}',c.w)]).filter(x=>x[0])
    return `${open(s,'hero hero-flow')}<div class="wrap fl-t">${f(c,s,'kicker',{cls:'kicker'})}${lit(c,R.hl,f(c,s,'title',{tag:'h1'}))}${f(c,s,'body')}${R.live?`<p class="live"><i aria-hidden="true"></i><span>${esc(fill('{inquiry|을} 받고 있어요',c.w))}</span>${i.hours?`<small>${esc(i.hours)}</small>`:''}</p>`:''}</div>
    ${R.run!==undefined&&all.length>2||c.edit&&!c.doc.ref?`<div class="tape fl-tape" ${c.edit?'':'data-flow tabindex="0" role="group" aria-label="'+esc(fill('{items}',c.w))+'"'}><ul>${all.map((x,n)=>`<li>${x.group?`<span class="tint">${esc(fill(x.group,c.w))}</span>`:''}${row(c,'items',n,'name',{tag:'h3'})}${pic(c,`d.items.${n}.image`,x.image,{ratio:'1:1',alt:x.name,name:fill(x.name,c.w).slice(0,4)})}${c.edit?row(c,'items',n,'price',{tag:'strong'}):`<strong>${cash(fill(price(x),c.w))}</strong>`}${ask?`<a class="cover" href="${esc(ask)}" data-ask="${esc(fill(x.name,c.w))}" aria-label="${esc(fill(x.name,c.w))} 문의"></a>`:''}</li>`).join('')}</ul></div>`:''}
    ${!R.fork&&two.length?`<div class="wrap cta">${button(c,`s.${s.id}.cta`,s.d.cta,'btn btn-main')}${button(c,`s.${s.id}.cta2`,s.d.cta2,'btn btn-sub')}</div>`:two.length?`<div class="wrap fl-b">${two.map(([b,t],n)=>`<div class="lk-c c${n+1}"><div>${b}${/^\{/.test(t)||!t?'':`<small>${esc(t)}</small>`}</div><i aria-hidden="true">${icon('right')}</i></div>`).join('')}</div>`:''}</section>`},
   // 품목을 고르면 옵션별 금액이 바로 나오는 첫 화면
   lookup:(c,s)=>{const all=c.doc.data.items
    return `${open(s,'hero hero-lookup')}<div class="wrap lk"><div class="lk-t">${f(c,s,'kicker',{cls:'kicker'})}${f(c,s,'title',{tag:'h1'})}${f(c,s,'body')}<div class="cta">${button(c,`s.${s.id}.cta`,s.d.cta,'btn btn-main')}${button(c,`s.${s.id}.cta2`,s.d.cta2,'btn btn-sub')}</div>${pic(c,`s.${s.id}.image`,s.d.image,{ratio:'16:10',big:true,eager:true,alt:'{shop} 대표 사진'})}</div>
    ${all.length?`<div class="lk-box" data-lookup><label><span>${esc(fill('{item}',c.w))} 고르기</span><select>${all.map((x,i)=>`<option value="${i}">${esc(fill(x.name,c.w))}</option>`).join('')}</select></label>
    ${all.map((x,i)=>c.edit&&i?'':`<div class="lk-i" data-n="${i}"${i?' hidden':''}>${pic(c,`d.items.${i}.image`,x.image,{ratio:'1:1',alt:x.name,name:fill(x.name,c.w).slice(0,4)})}<div><h3>${esc(fill(x.name,c.w))}</h3><dl class="lines">${gradesOf(c,x).map(([l,v])=>`<div><dt>${esc(l)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></div></div>`).join('')}
    ${f(c,s,'note',{cls:'lk-n'})}${target(c,'inquiry')?`<a class="btn btn-main" href="${esc(target(c,'inquiry'))}" data-ask-now>이 ${esc(fill('{item|으로}',c.w))} 문의하기</a>`:''}</div>`:''}</div></section>`},
   // 배너가 옆으로 넘어가는 첫 화면. 첫 장은 섹션 문구, 다음 장은 '첫 화면 추가 배너' 목록이다.
   shop:(c,s)=>{const more=c.doc.data.banners,to=target(c,s.d.cta?.to||'inquiry'),n=more.length+1
    return `${open(s,'hero hero-shop'+(c.edit?' flat':''),' data-slides aria-label="배너"')}<div class="rail"${n>1&&!c.edit?' tabindex="0"':''}>
    <article class="slide s0"><div class="wrap"><div class="sl">${f(c,s,'kicker',{cls:'kicker'})}${f(c,s,'title',{tag:'h1'})}${f(c,s,'body')}<div class="cta">${button(c,`s.${s.id}.cta`,s.d.cta,'btn btn-ink')}${button(c,`s.${s.id}.cta2`,s.d.cta2,'btn btn-line')}</div></div>${pic(c,`s.${s.id}.image`,s.d.image,{ratio:'4:3',big:true,eager:true,alt:'{shop} 대표 사진'})}</div></article>
    ${more.map((x,i)=>`<article class="slide s${1+i%3}"><div class="wrap"><div class="sl">${row(c,'banners',i,'small',{cls:'kicker'})}${row(c,'banners',i,'title',{tag:'h2'})}</div>${pic(c,`d.banners.${i}.image`,x.image,{ratio:'4:3',big:true,alt:x.title})}${to&&!c.edit?`<a class="cover" href="${esc(to)}"${out(to)} aria-label="${esc(fill(x.title,c.w).replace(/\n/g,' '))}"></a>`:''}</div></article>`).join('')}</div>
    ${slideNav(c,n)}</section>`},
   slip:(c,s)=>`${open(s,'hero hero-slip')}<div class="hero-bg">${pic(c,`s.${s.id}.image`,s.d.image,{ratio:'16:10',big:true,eager:true,alt:'{shop} 대표 사진',name:' '})}</div>
   <div class="tag" data-stamp>${f(c,s,'kicker',{cls:'kicker'})}${f(c,s,'title',{tag:'h1'})}${f(c,s,'body')}<div class="cta">${button(c,`s.${s.id}.cta`,s.d.cta,'btn btn-ink')}${button(c,`s.${s.id}.cta2`,s.d.cta2,'btn btn-line')}</div></div>${slip(c,s)}</section>`,
   cover:(c,s)=>`${open(s,'hero hero-cover')}<div class="hero-bg">${pic(c,`s.${s.id}.image`,s.d.image,{ratio:'16:10',big:true,eager:true,alt:'{shop} 대표 사진',name:' '})}</div>
   <div class="cover-in">${f(c,s,'kicker',{cls:'kicker'})}${f(c,s,'title',{tag:'h1'})}${f(c,s,'body')}<div class="cta">${button(c,`s.${s.id}.cta`,s.d.cta,'btn btn-accent')}${button(c,`s.${s.id}.cta2`,s.d.cta2,'btn btn-line')}</div></div></section>`}},
 quick:{label:'바로가기',once:true,fields:{one:L('왼쪽 버튼'),oneNote:T('왼쪽 설명',30),oneImage:I('왼쪽 사진','4:3',[600,450]),two:L('오른쪽 버튼'),twoNote:T('오른쪽 설명',30),twoImage:I('오른쪽 사진','4:3',[600,450]),title:T('제목',32),image:I('배경 사진','16:9',[1600,900])},
  // 품목 아이콘은 상품·서비스 목록의 분류에서 자동으로 만든다.
  variants:{
   zone:(c,s)=>{const at=k=>{const x=c.doc.sections.find(x=>x.type===k&&!x.hide&&!isEmpty(c.doc,x));return x?'#'+x.id:''},L=[['won','{price}',at('price')||at('board')||at('items')],['list','{gallery}',at('gallery')],['pin','{visit}',at('visit')||at('branches')],['ask','{action}',target(c,'inquiry')]].filter(x=>x[2])
    return `${open(s,'zone')}<div class="zone-b">${pic(c,`s.${s.id}.image`,s.d.image,{ratio:'16:9',big:true,alt:'',name:' '})}</div><div class="wrap">${f(c,s,'title',{tag:'h2'})}<ul>${L.map(([k,l,h])=>`<li><a href="${esc(h)}"${out(h)}>${icon(k)}<span>${esc(fill(l,c.w))}</span></a></li>`).join('')}</ul></div></section>`},
   // 첫 화면 아래로 겹쳐 올라오는 흰 판. 품목은 실제 사진, 나머지는 이 홈페이지 안의 자리로 간다.
   icons:(c,s)=>{const at=k=>{const x=c.doc.sections.find(x=>x.type===k&&!x.hide&&!isEmpty(c.doc,x));return x?'#'+x.id:''},box=at('items'),all=c.doc.data.items.slice(0,5)
    const go=[['won','{price}',at('price')||at('board')],['photo','{gallery}',at('gallery')],['quest','자주 묻는 질문',at('faq')],['pin','{visit}',at('visit')||at('branches')],['ask','{action}',c.edit?'#inquiry':target(c,'inquiry')],['call','전화 걸기',target(c,'call')]].filter(x=>x[2]),n=all.length+go.length,want=Math.min(6,Math.max(4,s.x?.c||5)),cols=[want,5,4].find(k=>k<=want&&n>=k*2)||Math.min(want,n),keep=Math.max(0,(n>=cols*2?cols*2:n)-all.length)
    return `${open(s,'quick quick-icons')}<div class="wrap"><div class="plate">${f(c,s,'title',{tag:'h2'})}<ul class="ico" style="--c:${cols}">${all.map(x=>`<li><a href="${esc(box||'#')}" data-kind="${esc(x.group||'')}">${pic({...c,edit:false},'',x.image,{ratio:'1:1',name:fill(x.name,c.w).slice(0,2)})}<b>${esc(fill(x.name,c.w))}</b></a></li>`).join('')}${go.slice(0,keep).map(([k,l,h])=>`<li><a href="${esc(h)}"${out(h)}><i>${icon(k)}</i><b>${esc(fill(l,c.w))}</b></a></li>`).join('')}</ul></div></div></section>`},
   // 묻고 찾아오는 길을 아이콘과 글로 나란히 둔 줄 카드
   ways:(c,s)=>{const i=c.doc.info,at=k=>{const x=c.doc.sections.find(x=>x.type===k&&!x.hide&&!isEmpty(c.doc,x));return x?'#'+x.id:''},L=[['call','전화',i.phone,target(c,'call')],['ask','{action}','남겨 주시면 확인하고 연락드립니다',at('inquiry')],['ask','카카오톡 상담','사진과 함께 바로 물어보세요',target(c,'kakao')],['pin','{visit}',i.address,at('visit')||target(c,'map')],['quest','자주 묻는 질문','먼저 확인하면 빠릅니다',at('faq')]].filter(x=>x[2]&&x[3]).slice(0,4)
    return `${open(s,'quick quick-ways')}<div class="wrap">${head(c,{...s,d:{...s.d,body:''}})}<ul class="way">${L.map(([k,l,d,h])=>`<li><a href="${esc(h)}"${out(h)}><i>${icon(k)}</i><span><b>${esc(fill(l,c.w))}</b><small>${esc(d)}</small></span></a></li>`).join('')}</ul></div></section>`},
   tiles:(c,s)=>{const all=c.doc.data.items,g=groups(all),box=c.doc.sections.find(x=>x.type==='items'&&!x.hide)
   const kinds=(g.length>3?g.map(n=>[n,all.find(x=>x.group===n&&x.image)||{},n]):all.map(x=>[x.name,x,x.group||''])).slice(0,8),shots=c.edit||kinds.some(k=>k[1].image&&c.img(k[1].image.src))
   const tile=k=>`<div class="tile-b tile-${k}"><div><b>${button(c,`s.${s.id}.${k}`,s.d[k],'tile-t')}</b>${f(c,s,k+'Note')}</div>${pic(c,`s.${s.id}.${k}Image`,s.d[k+'Image'],{ratio:'4:3'})}</div>`
   if(s.x?.k==='mix'){const i=c.doc.info,L=[['clock','영업시간',i.hours,''],['call','전화',i.phone,target(c,'call')],['pin','찾아오는 곳',i.address,target(c,'map')],['clock','쉬는 날',i.closed,'']].filter(x=>x[2]);return `${open(s,'quick quick-mix')}<div class="wrap"><div class="tiles">${['one','two'].filter(k=>s.d[k]||c.edit).map(tile).join('')}</div>${L.length>1?`<ul class="fact" style="--n:${L.length}">${L.map(([k,l,v,h])=>`<li>${h&&!c.edit?`<a class="cover" href="${esc(h)}"${out(h)} aria-label="${l}"></a>`:''}<b>${l}</b><p>${esc(v)}</p><i>${icon(k)}</i></li>`).join('')}</ul>`:''}</div></section>`}
   return `${open(s,'quick')}<div class="wrap"><div class="tiles">${['one','two'].filter(k=>s.d[k]||c.edit).map(tile).join('')}</div>${box&&kinds.length>1?`<ul class="kinds${shots?'':' plain'}" style="--n:${[5,6,9].includes(kinds.length)?3:4}">${kinds.map(([n,x,p])=>`<li><a href="#${box.id}" data-kind="${esc(p)}">${shots?pic({...c,edit:false},'',x.image,{ratio:'1:1',name:fill(n,c.w).slice(0,2)}):''}<span>${esc(fill(n,c.w))}</span></a></li>`).join('')}</ul>`:''}</div></section>`}}},
 board:{label:'흐르는 시세판',list:'items',fields:{title:T('제목',32),body:T('설명',90),side:T('왼쪽 큰 문구',40,{lines:2}),sideNote:T('왼쪽 작은 문구',40),image:I('왼쪽 사진','4:3',[900,700]),cta:L('버튼')},
  // 거래 내역을 넣으면 거래 내역을, 없으면 상품·서비스 목록을 보여준다. 거래 내역은 꾸며내지 않는다.
  variants:{
   // 옆으로 흐르는 카드. 거래 내역이 없으면 상품·서비스와 금액을 보여준다.
   tape:(c,s)=>{const key=c.doc.data.deals.length?'deals':'items',all=c.doc.data[key].slice(0,16)
    return `${open(s,'board board-tape')}<div class="wrap">${head(c,s)}</div><div class="tape" ${c.edit?'':'data-flow tabindex="0" role="group" aria-label="'+esc(fill('{items}',c.w))+'"'}><ul>${all.map((x,i)=>`<li>${key==='deals'?row(c,'deals',i,'date',{tag:'time'}):x.group?`<span class="tint">${esc(fill(x.group,c.w))}</span>`:''}${row(c,key,i,'name',{tag:'h3'})}${key==='deals'?row(c,'deals',i,'note'):row(c,'items',i,'desc')}${c.edit?row(c,key,i,'price',{tag:'strong'}):`<strong>${cash(fill(price(x),c.w))}</strong>`}</li>`).join('')}</ul></div></section>`},
   // 품목 이름이 두 줄로 서로 반대로 흐르는 띠
   words:(c,s)=>{const L=c.doc.data.items.slice(0,14),line=n=>`<ul${n?' aria-hidden="true"':''}>${L.map((_,k)=>{const x=L[(k+n*Math.ceil(L.length/2))%L.length];return `<li>${pic({...c,edit:false},'',x.image,{ratio:'1:1',name:' '})}<b>${esc(fill(x.name,c.w))}</b></li>`}).join('')}</ul>`
    return `${open(s,'board board-words')}<div class="wrap">${head(c,s)}</div><div class="tape wd" ${c.edit?'':'data-flow="fill"'}>${line(0)}${line(1)}</div></section>`},
   flow:(c,s)=>{const key=c.doc.data.deals.length?'deals':'items',all=c.doc.data[key],shots=c.edit||all.some(x=>x.image&&c.img(x.image.src))
   const one=(x,i)=>`<li${shots?'':' class="plain"'}>${shots?pic(c,`d.${key}.${i}.image`,x.image,{ratio:'1:1',alt:x.name,name:fill(x.name,c.w).slice(0,2)}):''}<div>${key==='deals'?`<p class="when">${row(c,'deals',i,'date',{tag:'time'})}${row(c,'deals',i,'note',{tag:'span'})}</p>`:x.group?`<p class="when"><span>${esc(fill(x.group,c.w))}</span></p>`:''}${row(c,key,i,'name',{tag:'h3'})}${c.edit?row(c,key,i,'price',{tag:'strong'}):`<strong>${esc(fill(price(x),c.w))}</strong>`}</div></li>`
   const col=n=>`<ul>${all.map((x,i)=>i%2===n?one(x,i):'').join('')}</ul>`
   return `${open(s,'board')}<div class="wrap">${head(c,s,'mid')}<div class="bd"><div class="bd-side"><div>${f(c,s,'sideNote')}${f(c,s,'side',{tag:'h3'})}</div>${pic(c,`s.${s.id}.image`,s.d.image,{ratio:'4:3'})}</div><div class="bd-flow${c.edit?' flat':''}" ${c.edit?'':'data-flow tabindex="0" role="group" aria-label="'+esc(fill('{items}',c.w))+'"'}>${col(0)}${all.length>1?col(1):''}</div></div><p class="mid-b">${button(c,`s.${s.id}.cta`,s.d.cta,'btn btn-pill')}</p></div></section>`}}},
 items:{label:'상품·서비스 목록',list:'items',fields:{title:T('제목',32),body:T('설명',90)},
  variants:{
   shelf:(c,s)=>items(c,s,'shelf'),
   course:(c,s)=>items(c,s,'course'),
   round:(c,s)=>{const all=c.doc.data.items.map((x,i)=>[x,i]),g=groups(c.doc.data.items),sets=g.length>1&&g.length<4?g.map(n=>[n,all.filter(([x])=>x.group===n)]):[['',all]],ask=c.edit?'':target(c,'inquiry')
    return `${open(s,'items items-round')}<div class="wrap">${head(c,s,'mid')}${sets.map(([n,L])=>`${n?`<h3 class="g-t">${esc(fill(n,c.w))}</h3>`:''}<ul class="goods">${L.map(([x,i])=>`<li data-r>${pic(c,`d.items.${i}.image`,x.image,{ratio:'1:1',alt:x.name,name:x.name})}<div class="g-in">${x.group?`<span class="tint">${esc(fill(x.group,c.w))}</span>`:''}${row(c,'items',i,'name',{tag:'h3'})}${row(c,'items',i,'desc')}${c.edit?row(c,'items',i,'price',{tag:'strong'}):`<strong>${esc(fill(price(x),c.w))}</strong>`}${ask?`<a class="cover" href="${esc(ask)}" data-ask="${esc(fill(x.name,c.w))}" aria-label="${esc(fill(x.name,c.w))} 문의"></a>`:''}</div></li>`).join('')}</ul>`).join('')}</div></section>`},
   grade:(c,s)=>{const all=c.doc.data.items,cols=[...new Set(all.flatMap(x=>gradesOf(c,x).map(g=>g[0])))].slice(0,5)
    return `${open(s,'items items-grade',' data-items')}<div class="wrap">${head(c,s)}${all.length>5?`<div class="filter">${groups(all).length>1?`<div class="tabs" role="group" aria-label="분류"><button type="button" aria-pressed="true" data-g="">전체</button>${groups(all).map(x=>`<button type="button" aria-pressed="false" data-g="${esc(x)}">${esc(x)}</button>`).join('')}</div>`:''}<input type="search" placeholder="${esc(fill('{search}',c.w))}" aria-label="${esc(fill('{search}',c.w))}"></div>`:''}
    <ul class="goods gr" style="--c:${cols.length}"><li class="gr-h" aria-hidden="true"><span></span>${cols.map(x=>`<span>${esc(x)}</span>`).join('')}</li>${all.map((x,i)=>{const m=new Map(gradesOf(c,x));return `<li data-g="${esc(x.group||'')}" data-q="${esc((x.name+' '+(x.group||'')).toLowerCase())}"><div class="gr-n">${pic(c,`d.items.${i}.image`,x.image,{ratio:'1:1',alt:x.name,name:fill(x.name,c.w).slice(0,2)})}${row(c,'items',i,'name',{tag:'h3'})}</div>${cols.map(k=>`<p><small>${esc(k)}</small>${esc(m.get(k)||'-')}</p>`).join('')}</li>`}).join('')}</ul><p class="none" hidden>찾는 항목이 없습니다. 문의해 주시면 안내해 드립니다.</p></div></section>`},
   // 사진을 카드 전체에 깔고 글을 위에 얹은 큰 카드
   poster:(c,s)=>{const ask=c.edit?'':target(c,'inquiry')
    return `${open(s,'items items-poster')}<div class="wrap">${head(c,s)}<ul class="goods">${c.doc.data.items.map((x,i)=>`<li data-r>${pic(c,`d.items.${i}.image`,x.image,{ratio:'1:1',big:true,alt:x.name,name:' '})}<div class="g-in">${x.group?`<span class="tint">${esc(fill(x.group,c.w))}</span>`:''}${row(c,'items',i,'name',{tag:'h3'})}${row(c,'items',i,'desc')}${c.edit?row(c,'items',i,'price',{tag:'strong'}):`<strong>${esc(fill(price(x),c.w))}</strong>`}</div>${ask?`<a class="cover" href="${esc(ask)}" data-ask="${esc(fill(x.name,c.w))}" aria-label="${esc(fill(x.name,c.w))} 문의"></a>`:''}</li>`).join('')}</ul></div></section>`},
   // 판 안에서 위로 천천히 도는 목록
   roll:(c,s)=>{const all=c.doc.data.items.slice(0,12),ask=c.edit?'':target(c,'inquiry')
    return `${open(s,'items items-roll')}<div class="wrap">${head(c,s)}<div class="rl"><p class="rl-h">${icon('list')}<span>${esc(fill('{items}',c.w))} 한눈에 보기</span></p><div class="rl-b${c.edit?' flat':''}" ${c.edit?'':'data-flow tabindex="0" role="group" aria-label="'+esc(fill('{items}',c.w))+'"'}><ul>${all.map((x,i)=>`<li>${pic(c,`d.items.${i}.image`,x.image,{ratio:'1:1',alt:x.name,name:fill(x.name,c.w).slice(0,2)})}<div>${row(c,'items',i,'name',{tag:'h3'})}${c.edit?row(c,'items',i,'price',{tag:'strong'}):`<strong>${cash(fill(price(x),c.w))}</strong>`}</div>${x.group?`<span class="tint">${esc(fill(x.group,c.w))}</span>`:''}</li>`).join('')}</ul></div></div>${ask?`<p class="mid-b"><a class="btn btn-main" href="${esc(ask)}">${esc(fill('{action}',c.w))}</a></p>`:''}</div></section>`},
   grid:(c,s)=>items(c,s,'grid'),
   list:(c,s)=>items(c,s,'list')}},
 steps:{label:'진행 과정',list:'steps',fields:{title:T('제목',32),body:T('설명',90),image:I('과정 사진','4:5',[1000,1200])},
  variants:{
   cards:(c,s)=>`${open(s,'steps steps-cards')}<div class="wrap">${head(c,s,'mid')}<div class="st"><div class="st-pic">${pic(c,`s.${s.id}.image`,s.d.image,{ratio:'4:5',big:true,alt:'{steps}'})}</div><ol>${c.doc.data.steps.map((x,i)=>`<li data-r><i aria-hidden="true">${i+1}</i>${row(c,'steps',i,'title',{tag:'h3'})}${row(c,'steps',i,'body')}</li>`).join('')}</ol></div></div></section>`,
   bench:(c,s)=>`${open(s,'steps dark')}<div class="wrap steps-in"><div class="steps-pic" data-scan>${pic(c,`s.${s.id}.image`,s.d.image,{ratio:'4:5',alt:'{steps}',name:' '})}<i class="scan" aria-hidden="true"></i></div><div>${head(c,s)}<ol>${c.doc.data.steps.map((x,i)=>`<li data-r>${row(c,'steps',i,'title',{tag:'h3'})}${row(c,'steps',i,'body')}</li>`).join('')}</ol></div></div></section>`,
   row:(c,s)=>`${open(s,'steps steps-row')}<div class="wrap">${head(c,s)}<ol>${c.doc.data.steps.map((x,i)=>`<li data-r>${row(c,'steps',i,'title',{tag:'h3'})}${row(c,'steps',i,'body')}</li>`).join('')}</ol></div></section>`}},
 feats:{label:'장점 카드',list:'feats',fields:{title:T('제목',40,{lines:2}),body:T('설명',90)},
  variants:{grid:(c,s)=>{const K=['check','clock','ask','pin','won','list','photo','quest']
   return `${open(s,'feats')}<div class="wrap">${head(c,s)}<ul class="ft">${c.doc.data.feats.map((x,i)=>`<li data-r>${row(c,'feats',i,'title',{tag:'h3'})}${row(c,'feats',i,'body')}<i aria-hidden="true">${icon(K[i%K.length])}</i></li>`).join('')}</ul></div></section>`}}},
 price:{label:'가격표',list:'items',fields:{title:T('제목',32),body:T('설명',90),note:T('가격 안내 문구',140)},
  variants:{sheet:(c,s)=>{
   const all=c.doc.data.items,g=groups(all),sets=g.length?g.map(n=>[n,all.map((x,i)=>[x,i]).filter(([x])=>x.group===n)]):[['',all.map((x,i)=>[x,i])]]
   const rest=g.length?all.map((x,i)=>[x,i]).filter(([x])=>!x.group):[];if(rest.length)sets.push(['기타',rest])
   return `${open(s,'price')}<div class="wrap">${head(c,s)}<div class="sheet" data-r>${sets.map(([n,rows])=>`<section>${n?`<h3>${esc(n)}</h3>`:''}<dl class="lines">${rows.map(([x,i])=>`<div>${row(c,'items',i,'name',{tag:'dt'})}${c.edit?row(c,'items',i,'price',{tag:'dd'}):`<dd>${esc(fill(price(x),c.w))}</dd>`}</div>`).join('')}</dl></section>`).join('')}${f(c,s,'note',{cls:'sheet-n'})}</div></div></section>`}}},
 staff:{label:'담당자 소개',list:'staff',fields:{title:T('제목',32),body:T('설명',90)},
  variants:{row:(c,s)=>`${open(s,'staff')}<div class="wrap">${head(c,s)}<ul class="people">${c.doc.data.staff.map((x,i)=>`<li data-r>${pic(c,`d.staff.${i}.image`,x.image,{ratio:'4:5',alt:x.name,name:x.name.slice(0,1)})}${row(c,'staff',i,'name',{tag:'h3'})}${row(c,'staff',i,'role',{cls:'role'})}${row(c,'staff',i,'desc')}</li>`).join('')}</ul></div></section>`}},
 compare:{label:'전후 비교',list:'compare',fields:{title:T('제목',32),body:T('설명',90)},
  variants:{slider:(c,s)=>`${open(s,'compare')}<div class="wrap">${head(c,s)}<div class="pairs">${c.doc.data.compare.map((x,i)=>`<figure data-compare style="--at:50%">${pic(c,`d.compare.${i}.after`,x.after,{alt:'{after} '+(x.title||''),cls:'after'})}<div class="cut-l">${pic(c,`d.compare.${i}.before`,x.before,{alt:'{before} '+(x.title||''),cls:'before'})}</div><span class="lb l">${esc(fill('{before}',c.w))}</span><span class="lb r">${esc(fill('{after}',c.w))}</span>${c.edit?'':'<input type="range" min="0" max="100" value="50" aria-label="전후 비교 위치">'}${row(c,'compare',i,'title',{tag:'figcaption'})}</figure>`).join('')}</div></div></section>`}},
 gallery:{label:'사진 갤러리',list:'gallery',fields:{title:T('제목',32),body:T('설명',90)},
  variants:{
   cards:(c,s)=>`${open(s,'gallery gallery-cards')}<div class="wrap">${head(c,s,'mid')}<ul class="goods">${c.doc.data.gallery.map((x,i)=>`<li data-r>${pic(c,`d.gallery.${i}.image`,x.image,{ratio:'1:1',alt:x.title||'{shop} 사진'})}<div class="g-in">${row(c,'gallery',i,'title',{tag:'h3'})}${row(c,'gallery',i,'desc')}</div></li>`).join('')}</ul></div></section>`,
   look:(c,s)=>`${open(s,'gallery gallery-look')}<div class="wrap">${head(c,s,'mid')}<ul class="looks" style="--n:${Math.min(5,Math.max(2,c.doc.data.gallery.length))}">${c.doc.data.gallery.map((x,i)=>`<li data-r>${pic(c,`d.gallery.${i}.image`,x.image,{ratio:'3:4',alt:x.title||'{shop} 사진'})}${row(c,'gallery',i,'title',{tag:'h3'})}${row(c,'gallery',i,'desc')}</li>`).join('')}</ul></div></section>`,
   wall:(c,s)=>{const L=c.doc.data.gallery,line=n=>`<ul${n?' aria-hidden="true"':''}>${L.map((_,k)=>{const i=(k+n*3)%L.length;return `<li>${pic(n?{...c,edit:false}:c,`d.gallery.${i}.image`,L[i].image,{ratio:'1:1',alt:n?'':L[i].title||'{shop} 사진'})}</li>`}).join('')}</ul>`
    return `${open(s,'gallery gallery-wall')}<div class="wrap">${head(c,s,'mid')}</div><div class="wall" ${c.edit?'':'data-flow'}>${line(0)}${line(1)}${line(2)}</div></section>`},
   stage:(c,s)=>`${open(s,'gallery gallery-stage')}<div class="wrap">${head(c,s,'mid')}</div><div class="stg" data-rail><ul tabindex="0">${c.doc.data.gallery.map((x,i)=>`<li>${pic(c,`d.gallery.${i}.image`,x.image,{ratio:'16:9',big:true,alt:x.title||'{shop} 사진'})}${row(c,'gallery',i,'title',{tag:'h3'})}</li>`).join('')}</ul>${c.edit?'':`<button type="button" data-go="-1" aria-label="이전 사진">${icon('left')}</button><button type="button" data-go="1" aria-label="다음 사진">${icon('right')}</button>`}</div></section>`,
   strip:(c,s)=>gallery(c,s,'strip'),
   mosaic:(c,s)=>gallery(c,s,'mosaic')}},
 reviews:{label:'고객 후기',list:'reviews',fields:{title:T('제목',32),body:T('설명',90)},
  variants:{
   cards:(c,s)=>`${open(s,'reviews reviews-cards')}<div class="wrap">${head(c,s)}<div class="notes-r">${c.doc.data.reviews.map((x,i)=>`<blockquote data-r>${row(c,'reviews',i,'from',{tag:'span',cls:'from'})}${row(c,'reviews',i,'title',{tag:'h3'})}${row(c,'reviews',i,'body')}${pic(c,`d.reviews.${i}.image`,x.image,{ratio:'4:3',alt:'후기 사진'})}<footer>${row(c,'reviews',i,'by',{tag:'cite'})}</footer></blockquote>`).join('')}</div></div></section>`,
   columns:(c,s)=>`${open(s,'reviews')}<div class="wrap">${head(c,s)}<div class="quotes">${c.doc.data.reviews.map((x,i)=>`<blockquote data-r>${x.title||c.edit?row(c,'reviews',i,'title',{tag:'h3'}):''}${row(c,'reviews',i,'body')}<footer>${row(c,'reviews',i,'by',{tag:'cite'})}${row(c,'reviews',i,'from',{tag:'span'})}</footer></blockquote>`).join('')}</div></div></section>`}},
 notices:{label:'공지사항',list:'notices',fields:{title:T('제목',32)},
  variants:{list:(c,s)=>`${open(s,'folds')}<div class="wrap two">${head(c,s)}<div>${c.doc.data.notices.map((x,i)=>`<details${c.edit?' open':''}><summary>${row(c,'notices',i,'title',{tag:'h3'})}${row(c,'notices',i,'date',{tag:'time'})}</summary>${row(c,'notices',i,'body')}</details>`).join('')}</div></div></section>`}},
 faq:{label:'자주 묻는 질문',list:'faq',fields:{title:T('제목',32)},
  variants:{
   // 왼쪽은 손님의 물음, 오른쪽은 가게의 답
   chat:(c,s)=>`${open(s,'faq-chat')}<div class="wrap two">${head(c,s)}<div class="plate"><ul class="talk">${c.doc.data.faq.slice(0,6).map((x,i)=>!c.edit&&!fill(x.body||'',c.w).trim()?'':`<li data-r>${row(c,'faq',i,'title',{tag:'h3'})}${row(c,'faq',i,'body')}</li>`).join('')}</ul></div></div></section>`,
   // 물음과 답을 카드로 나란히
   cards:(c,s)=>{const K=['quest','check','list','clock','ask','pin','photo','won'];return `${open(s,'feats faq-cards')}<div class="wrap">${head(c,s)}<ul class="ft">${c.doc.data.faq.slice(0,8).map((x,i)=>!c.edit&&!fill(x.body||'',c.w).trim()?'':`<li data-r>${row(c,'faq',i,'title',{tag:'h3'})}${row(c,'faq',i,'body')}<i aria-hidden="true">${icon(K[i%K.length])}</i></li>`).join('')}</ul></div></section>`},
   fold:(c,s)=>`${open(s,'folds')}<div class="wrap two">${head(c,s)}<div>${c.doc.data.faq.map((x,i)=>`<details${c.edit||!i?' open':''}><summary>${row(c,'faq',i,'title',{tag:'h3'})}</summary>${row(c,'faq',i,'body')}</details>`).join('')}</div></div></section>`}},
 story:{label:'업체 소개',fields:{title:T('제목',40,{lines:2}),body:T('소개 글',400),image:I('소개 사진','4:3',[1200,900]),cta:L('버튼')},
  variants:{
   half:(c,s)=>{const n=c.doc.sections.filter(x=>x.type==='story'&&x.variant==='half'&&!x.hide).indexOf(s)
    return `${open(s,'story story-half'+(n%2>0?' flip':''))}${pic(c,`s.${s.id}.image`,s.d.image,{ratio:'4:3',big:true,alt:'{shop}',name:' '})}<div class="half-t">${f(c,s,'title',{tag:'h2'})}${f(c,s,'body')}${button(c,`s.${s.id}.cta`,s.d.cta,'btn btn-line')}</div></section>`},
   split:(c,s)=>`${open(s,'story')}<div class="wrap story-in"${s.x?.t?` style="--fs:${fitTitle(fill(s.d.title,c.w),560,s.x.t,3)};--fsm:${fitTitle(fill(s.d.title,c.w),350,48,3,24)}"`:''}><div>${f(c,s,'title',{tag:'h2'})}${f(c,s,'body')}${button(c,`s.${s.id}.cta`,s.d.cta,'btn btn-line')}</div>${pic(c,`s.${s.id}.image`,s.d.image,{ratio:'4:3',alt:'{shop}'})}</div></section>`}},
 banner:{label:'강조 띠',fields:{title:T('문구',50),body:T('작은 문구',60),cta:L('버튼'),cta2:L('둘째 버튼'),image:I('사진','4:3',[900,700])},
  variants:{
   slides:(c,s)=>{const L=c.doc.data.banners;return `${open(s,'events'+(c.edit?' flat':''),' data-rail')}<div class="wrap">${f(c,s,'title',{tag:'h2'})}<ul class="ev"${c.edit?'':' tabindex="0"'}>${L.map((x,i)=>`<li>${pic(c,`d.banners.${i}.image`,x.image,{ratio:'4:3',alt:x.title})}<div>${row(c,'banners',i,'small')}${row(c,'banners',i,'title',{tag:'h3'})}</div></li>`).join('')}</ul>${c.edit?'<button type="button" class="btn btn-line" data-add="banners">배너 추가</button>':''}</div></section>`},
   card:(c,s)=>`${open(s,'trust')}<div class="wrap"><div class="tr"><i class="mark" aria-hidden="true">${icon('check')}</i><div>${f(c,s,'title',{tag:'h2'})}${f(c,s,'body')}</div>${button(c,`s.${s.id}.cta`,s.d.cta,'btn btn-pill')}${pic(c,`s.${s.id}.image`,s.d.image,{ratio:'4:3'})}</div></div></section>`,
   // 본문 폭 안의 둥근 배너. 첫 화면에서 쓰지 않는 추가 배너가 있으면 저절로 넘어간다
   cut:(c,s)=>{const L=c.doc.sections.some(x=>x.type==='hero'&&/^(wide|shop)$/.test(x.variant))||c.doc.sections.find(x=>x.type==='banner'&&x.variant==='cut')!==s?[]:c.doc.data.banners,go=button(c,`s.${s.id}.cta`,s.d.cta,'btn btn-ink'),one=(im,t)=>`<article class="ct-i">${im}<div class="ct-t">${t}</div></article>`
    return `${open(s,'cut'+(c.edit?' flat':''))}<div class="wrap"><div class="ct" data-r data-slides><div class="rail"${L.length&&!c.edit?' tabindex="0" role="group" aria-label="배너"':''}>${one(pic(c,`s.${s.id}.image`,s.d.image,{ratio:'16:9',big:true,alt:s.d.title,name:' '}),f(c,s,'title',{tag:'h2'})+f(c,s,'body')+go)}${L.map((x,i)=>one(pic(c,`d.banners.${i}.image`,x.image,{ratio:'16:9',big:true,alt:x.title,name:' '}),(x.small||c.edit?row(c,'banners',i,'small'):'')+row(c,'banners',i,'title',{tag:'h2'})+(c.edit?'':go))).join('')}</div>${slideNav(c,L.length+1)}</div></div></section>`},
   // 둥근 판 안에 큰 글과 두 갈래 길
   twin:(c,s)=>`${open(s,'twin')}<div class="wrap"><div class="tw" data-r>${lit(c,s.x?.h,f(c,s,'title',{tag:'h2'}))}${f(c,s,'body')}<div class="fl-b">${['cta','cta2'].map((k,n)=>[button(c,`s.${s.id}.${k}`,s.d[k],'lk-a'),n]).filter(x=>x[0]).map(([b,n])=>`<div class="lk-c c${n+1}"><div>${b}</div><i aria-hidden="true">${icon('right')}</i></div>`).join('')}</div></div></div></section>`,
   band:(c,s)=>`${open(s,'band')}<div class="wrap">${f(c,s,'title',{tag:'h2'})}${button(c,`s.${s.id}.cta`,s.d.cta,'btn btn-ink')}</div></section>`}},
 video:{label:'홍보 영상',fields:{title:T('제목',32),body:T('설명',90),url:{type:'url',label:'유튜브 주소',hosts:['youtube.com','youtu.be']},image:I('영상 표지','16:9',[1280,720])},
  // 게시 페이지는 보안상 외부 플레이어를 넣지 않는다. 표지를 누르면 유튜브에서 재생된다.
  variants:{poster:(c,s)=>s.d.url||c.edit?`${open(s,'video')}<div class="wrap">${head(c,s)}<a class="play" href="${esc(s.d.url||'#')}"${out(s.d.url||'')}${c.edit?` data-u="s.${s.id}.url"`:''}>${pic(c,`s.${s.id}.image`,s.d.image,{ratio:'16:9',alt:'{shop} 영상',name:'영상 표지'})}<b>유튜브에서 보기</b></a></div></section>`:''}},
 inquiry:{label:'문의 접수',once:true,fields:{title:T('제목',32),body:T('설명',110),done:T('접수 후 안내',90)},
  variants:{form:(c,s)=>ask(c,s),steps:(c,s)=>ask(c,s,true)}},
 panel:{label:'넓은 사진 화면',fields:{kicker:T('작은 문구',30),title:T('큰 문구',44,{lines:2}),body:T('설명',110),cta:L('버튼'),cta2:L('둘째 버튼'),image:I('배경 사진','16:9',[1600,900])},
  variants:{full:(c,s)=>panel(c,s,'full'),center:(c,s)=>panel(c,s,'center'),right:(c,s)=>panel(c,s,'right')}},
 branches:{label:'지점·매장 안내',list:'branches',fields:{title:T('제목',32),body:T('설명',90),image:I('매장 사진','4:3',[1200,900])},
  // 지점을 넣지 않으면 업체 정보의 주소로 매장 한 곳을 보여준다.
  variants:{cards:(c,s)=>branches(c,s,'cards'),strip:(c,s)=>branches(c,s,'strip')}},
 stats:{label:'숫자로 보여주기',list:'stats',fields:{title:T('제목',32),body:T('설명',90)},
  variants:{bento:(c,s)=>stats(c,s,'bento'),line:(c,s)=>stats(c,s,'line')}},
 visit:{label:'오시는 길',once:true,fields:{title:T('제목',32),body:T('안내',140),image:I('매장 사진','4:3',[1200,900])},
  variants:{split:(c,s)=>{const i=c.doc.info,m=map(c)
   return `${open(s,'visit')}<div class="wrap visit-in">${pic(c,`s.${s.id}.image`,s.d.image,{ratio:'4:3',alt:'{shop} 매장'})}<div>${head(c,s)}<dl class="lines">${[['address','주소'],['hours','영업시간'],['closed','휴무일'],['phone','전화']].filter(([k])=>i[k]||c.edit&&k!=='closed').map(([k,l])=>`<div><dt>${l}</dt>${text(c,'i.'+k,i[k],{tag:'dd',max:INFO[k].max,ph:INFO[k].label+' 입력'})}</div>`).join('')}</dl><div class="cta">${m.naver?`<a class="btn btn-ink" href="${esc(m.naver)}"${out(m.naver)}>네이버 지도로 길찾기</a>`:''}${m.kakao?`<a class="btn btn-line" href="${esc(m.kakao)}"${out(m.kakao)}>카카오맵</a>`:''}</div></div></div></section>`}}}
}
const panel=(c,s,m)=>`${open(s,'panel panel-'+m)}<div class="panel-b">${pic(c,`s.${s.id}.image`,s.d.image,{ratio:'16:9',big:true,alt:'',name:' '})}</div><div class="wrap"><div class="panel-t" data-r>${f(c,s,'kicker',{cls:'kicker'})}${f(c,s,'title',{tag:'h2'})}${f(c,s,'body')}<div class="cta">${button(c,`s.${s.id}.cta`,s.d.cta,'btn btn-main')}${button(c,`s.${s.id}.cta2`,s.d.cta2,'btn btn-sub')}</div></div></div></section>`
const stats=(c,s,m)=>`${open(s,'stats stats-'+m)}<div class="wrap">${head(c,s,'mid')}<ul>${c.doc.data.stats.map((x,i)=>`<li data-r>${row(c,'stats',i,'value',{tag:'b'})}${row(c,'stats',i,'label',{tag:'span'})}${row(c,'stats',i,'note')}</li>`).join('')}</ul></div></section>`
function branches(c,s,mode){
 const L=c.doc.data.branches,i=c.doc.info,own=!L.length,all=own?[{name:i.shop||'업체명',address:i.address,phone:i.phone,hours:i.hours}]:L,g=groups(all),map=a=>'https://map.naver.com/p/search/'+encodeURIComponent(a)
 return `${open(s,'branches branches-'+mode,' data-items')}<div class="wrap">${head(c,s)}${g.length>1?`<div class="filter"><div class="tabs" role="group" aria-label="지역"><button type="button" aria-pressed="true" data-g="">전체</button>${g.map(x=>`<button type="button" aria-pressed="false" data-g="${esc(x)}">${esc(x)}</button>`).join('')}</div></div>`:''}
 <ul class="goods">${all.map((x,n)=>`<li data-r data-g="${esc(x.group||'')}" data-q="">${own?pic(c,`s.${s.id}.image`,s.d.image,{ratio:'4:3',alt:'{shop} 매장',name:x.name}):pic(c,`d.branches.${n}.image`,x.image,{ratio:'4:3',alt:x.name,name:x.name})}<div class="g-in">${x.group?`<span class="tint">${esc(x.group)}</span>`:''}${own?`<h3>${esc(x.name)}</h3>`:row(c,'branches',n,'name',{tag:'h3'})}${['address','phone','hours','note'].map(k=>own?(x[k]?`<p class="b-${k}">${esc(x[k])}</p>`:''):row(c,'branches',n,k,{cls:'b-'+k})).join('')}${c.edit?'':`<div class="b-l">${x.phone?`<a href="tel:${digits(x.phone)}">전화</a>`:''}${x.address?`<a href="${esc(map(x.address))}"${out('https:')}>길찾기</a>`:''}</div>`}</div></li>`).join('')}</ul><p class="none" hidden>이 지역에는 아직 지점이 없습니다.</p></div></section>`
}
// 문의 양식. chips면 품목과 첫 선택 항목을 눌러 고르는 단계형으로 그린다.
function ask(c,s,chips){
   let step=c.doc.data.items.length?1:0
   const i=c.doc.info,ways=[['call','전화'],['sms','문자'],['kakao','카카오톡'],['booking','예약 페이지']].map(([k,l])=>[target(c,k),l]).filter(x=>x[0])
   const fields=c.doc.form.map((x,n)=>{
    const id=`q${n}`,label=esc(fill(x.label,c.w)),rq=x.req?' required':''
    if(x.type==='photos')return `<label class="wide file"><span>${label}</span><input type="file" name="photos" accept="image/jpeg,image/png,image/webp" multiple><small>최대 3장</small></label>`
    if(x.type==='select'&&chips&&step<3)return `<fieldset class="wide chips"><legend><i>${++step}</i>${label}</legend>${x.opts.map(o=>`<label><input type="radio" name="${id}" value="${esc(fill(o,c.w))}"${rq}><span>${esc(fill(o,c.w))}</span></label>`).join('')}</fieldset>`
    if(x.type==='select')return `<label><span>${label}</span><select name="${id}"${rq}><option value="">선택</option>${x.opts.map(o=>`<option>${esc(fill(o,c.w))}</option>`).join('')}</select></label>`
    return `<label><span>${label}</span><input name="${id}" type="${x.type==='date'?'date':'text'}" maxlength="80" placeholder="${esc(fill(x.ph,c.w))}"${rq}></label>`}).join('')
   const names=c.doc.data.items.map(x=>fill(x.name,c.w)).slice(0,40)
   const who='<label><span>성함</span><input name="name" maxlength="30" autocomplete="name" required></label><label><span>연락처</span><input name="phone" inputmode="tel" maxlength="18" autocomplete="tel" required></label>'
   const pick=chips&&names.length?`<fieldset class="wide chips"><legend><i>1</i>${esc(fill('{item}',c.w))} <small>여러 개 고를 수 있습니다</small></legend>${names.map(n=>`<label><input type="checkbox" name="item" value="${esc(n)}"><span>${esc(n)}</span></label>`).join('')}</fieldset>`:names.length?`<label class="wide"><span>${esc(fill('{item}',c.w))}</span><select name="item"><option value="">선택</option>${names.map(n=>`<option>${esc(n)}</option>`).join('')}</select></label>`:''
   return `${open(s,'inquiry'+(chips?' inquiry-steps':''))}<div class="wrap inq"><div>${head(c,s)}<ul class="ways">${ways.map(([h,l])=>`<li><a href="${esc(h)}"${out(h)}>${l}</a></li>`).join('')}</ul>${i.phone?`<p class="tel"><a href="${esc(target(c,'call'))}">${esc(i.phone)}</a></p>`:''}</div>
   <form class="paper" data-lead="${esc(c.lead||'')}" data-done="${esc(fill(s.d.done||'접수했습니다. 확인 후 연락드리겠습니다.',c.w))}" novalidate>
   ${chips?pick+fields+`<p class="wide st-h"><i>${step+1}</i>연락처</p>`+who:who+pick+fields}
   <label class="wide"><span>남기실 말씀</span><textarea name="message" rows="3" maxlength="500"></textarea></label>
   <label class="hp" aria-hidden="true">비워 두세요<input name="website" tabindex="-1" autocomplete="off"></label>
   <label class="wide agree"><input type="checkbox" name="consent" required><span>문의 답변을 위해 성함, 연락처, 문의 내용을 ${esc(i.shop||'업체')}에 전달하는 데 동의합니다. 분쟁이 생기면 홈페이지 운영사 구조픽도 확인할 수 있습니다. 90일 뒤 삭제합니다.</span></label>
   <p class="wide q-note">이 양식은 문의 접수용입니다. 예약이나 금액은 업체가 연락드린 뒤 확정됩니다.</p>
   <button class="btn btn-accent wide" type="submit"${c.lead||c.edit?'':' disabled'}>${c.lead||c.edit?esc(fill('{inquiry}',c.w))+' 보내기':'게시 후 접수할 수 있습니다'}</button><p class="wide q-msg" role="status"></p></form></div></section>`
}
function items(c,s,mode){
 const all=c.doc.data.items,g=groups(all),search=all.length>5,shelf=mode==='shelf',rich=shelf||mode==='course',ask=c.edit?'':target(c,'inquiry')
 const tools=g.length>1||search?`<div class="filter">${g.length>1?`<div class="tabs" role="group" aria-label="분류"><button type="button" aria-pressed="true" data-g="">전체</button>${g.map(x=>`<button type="button" aria-pressed="false" data-g="${esc(x)}">${esc(x)}</button>`).join('')}</div>`:''}${search?`<input type="search" placeholder="${esc(fill('{search}',c.w))}" aria-label="${esc(fill('{search}',c.w))}">`:''}</div>`:''
 // 가로 진열은 한 줄씩 넘기고, '전체 보기'를 누르면 분류와 검색이 있는 전체 목록으로 펼친다.
 const top=shelf?`<div class="s-top">${head(c,s)}${all.length>4&&!c.edit?'<button type="button" class="s-all" data-all aria-expanded="false">전체 보기</button>':''}</div>`:head(c,s)
 return `${open(s,'items items-'+mode+(c.edit?' flat':''),shelf?' data-items data-shelf':' data-items')}<div class="wrap">${top}${shelf&&c.edit?'':tools}
 <ul class="goods"${shelf&&!c.edit?' tabindex="0"':''}>${all.map((x,i)=>`<li data-r data-g="${esc(x.group||'')}" data-q="${esc((x.name+' '+(x.group||'')+' '+(x.desc||'')).toLowerCase())}">${rich&&x.group?`<span class="kind">${esc(fill(x.group,c.w))}</span>`:''}${pic(c,`d.items.${i}.image`,x.image,{ratio:shelf?'1:1':'4:3',alt:x.name,name:x.name})}<div class="g-in">${row(c,'items',i,'name',{tag:'h3'})}${row(c,'items',i,'desc')}${c.edit?row(c,'items',i,'price',{tag:'strong'}):`<strong>${esc(fill(price(x),c.w))}</strong>`}${rich&&ask?`<a class="ask" href="${esc(ask)}" data-ask="${esc(fill(x.name,c.w))}">문의하기</a>`:''}</div></li>`).join('')}</ul><p class="none" hidden>찾는 항목이 없습니다. 문의해 주시면 안내해 드립니다.</p>${shelf&&!c.edit?`<div class="pager" hidden><button type="button" data-go="-1" aria-label="이전 상품">${icon('left')}</button><span><b>1</b> / <i>1</i></span><button type="button" data-go="1" aria-label="다음 상품">${icon('right')}</button></div>`:''}</div></section>`
}
function gallery(c,s,mode){
 return `${open(s,'gallery gallery-'+mode)}<div class="wrap">${head(c,s)}</div><ul class="shots" tabindex="0">${c.doc.data.gallery.map((x,i)=>`<li>${pic(c,`d.gallery.${i}.image`,x.image,{ratio:'4:3',alt:x.title||'{shop} 사진'})}${row(c,'gallery',i,'title',{tag:'span'})}</li>`).join('')}</ul></section>`
}
// 편집 화면에 보이는 구역 이름. 같은 블록이라도 모양이 전혀 다르면 다르게 부른다
const SHOWN={'banner/cut':'둥근 배너','banner/twin':'두 갈래 안내','board/words':'흐르는 이름 띠','items/roll':'위로 도는 목록'}
export const nameOf=s=>SHOWN[s.type+'/'+s.variant]||blocks[s.type].label
// 내용이 없으면 공개 화면에서 숨기는 섹션. 후기·담당자를 임의로 만들지 않기 위한 규칙이다.
export const isEmpty=(doc,s)=>{const k=s.type==='banner'&&s.variant==='slides'?'banners':blocks[s.type].list;if(s.type==='branches'&&!doc.data.branches.length)return !doc.info.address;return !!k&&!doc.data[k].length||s.type==='video'&&!s.d.url}
export function renderSection(c,s){
 if(s.hide&&!c.edit)return ''
 const empty=isEmpty(c.doc,s)
 if(empty&&!c.edit)return ''
 if(empty&&s.type!=='video')return `<section id="${s.id}" class="sec blank" data-s="${s.id}"><div class="wrap">${f(c,s,'title',{tag:'h2'})}<p>${esc(blocks[s.type].label)} 내용을 추가하면 이 자리에 표시됩니다. 비어 있으면 손님에게 보이지 않습니다.</p><button type="button" class="btn btn-line" data-add="${blocks[s.type].list||'banners'}">내용 추가</button></div></section>`
 return blocks[s.type].variants[s.variant](c,s)
}
