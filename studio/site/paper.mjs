// 홈페이지 배경색. 디자인마다 바탕으로 쓰는 색 자리를 적어 두고, 고른 색을 그 자리에만 넣는다. 서버와 브라우저가 함께 쓴다.
// 원본 코드는 고치지 않는다. 바탕보다 조금 짙거나 옅은 구역은 원래 차이만큼 함께 옮겨 구역 구분이 남는다.
// 글자색은 그대로 두므로 밝은 디자인은 밝은 색, 어두운 디자인은 어두운 색만 쓴다. 벗어난 색은 읽히는 밝기까지 맞춘다.
const hex=v=>/^#[0-9a-f]{6}$/i.test(v||'')?v.toLowerCase():'',rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),join=a=>'#'+a.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('')
const lum=h=>{const c=rgb(h).map(v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]},mix=(a,b,t)=>{const y=rgb(b);return join(rgb(a).map((v,i)=>v+(y[i]-v)*t))},far=(a,b)=>{const y=rgb(b);return Math.hypot(...rgb(a).map((v,i)=>v-y[i]))}
export const LIGHT=[['흰색','#ffffff'],['아이보리','#faf6ec'],['베이지','#f3eadb'],['연회색','#f1f2f4'],['하늘색','#e8f1fb'],['연두색','#ebf4e6'],['분홍색','#fbebed'],['연보라색','#f1ecfa'],['노란색','#ffe88f']]
export const DARK=[['검은색','#0b0c0f'],['먹색','#1a1c20'],['남색','#101a30'],['진녹색','#0f231b'],['고동색','#231811'],['와인색','#2a1118'],['보라색','#1c1430']]
// 구조픽 기본 스타일: 바탕이 흰색이고 --page 자리를 쓴다.
const STYLES=['class','fork','gauge','look','mall','margin','panels','towns','wave']
// b 바탕색 · t 색 자리 이름 · s 화면 자리와 원래 색(뒤 두 자리는 투명도) · f 그림에 칠한 바탕색 · g 사진 위로 번지는 색 · n 옅은 회색 글자를 공통 색으로 쓰는 디자인
const root=c=>`.bg-\\[\\${c}\\]`,fade=(at,c,n='')=>[`.${at}-\\[\\${c}\\]${n&&'\\/'+n}`,at,c,n]
const O={
 'pension-01':{b:'#fbf9f4',t:['--paper','--ivory'],s:{'header.solid':'#fbf9f4eb','.collage .stamp':'#fbf9f4d9','.review-photo figcaption':'#fbf9f4e6'}},
 'pension-02':{b:'#eef4ff',s:{body:'#eef4ff'}},
 'pension-03':{b:'#f2e9d8',t:['--paper','--paper2'],s:{nav:'#f2e9d8e0','.byeongpung':'#efe4cd','.room .rname':'#f2e9d8e6','.hero-img figcaption':'#f2e9d8eb'}},
 'pension-04':{b:'#fff8f1',t:['--cream','--peach'],s:{'header.solid':'#fff8f1eb'}},
 'pension-05':{b:'#fff9ec',t:['--cream'],s:{header:'#fff9eceb','.play':'#ffffff','.faq':'#ffffff'}},
 'pension-06':{b:'#ffffff',t:['--ivory'],s:{body:'#ffffff','header.solid':'#fffffff5','.bookbar':'#fffffff7','.tl .time':'#ffffff'}},
 'pension-09':{b:'#f6f0e4',t:['--sand','--sand2','--cream'],s:{header:'#f6f0e4eb'},f:['#f6f0e4']},
 ...Object.fromEntries(['fashion','wear-hood','wear-knit','wear-tailor','wear-used'].map(id=>[id,{b:'#ffffff',t:['--sb']}])),'wear-denim':{b:'#f3f1ec',t:['--sb']},
 bakery:{n:1,b:'#fdfaf3',t:['bakery:accentSoft'],s:{[root('#fdfaf3')]:'#fdfaf3'}},
 cafe:{n:1,b:'#fffdf8',s:{[root('#fffdf8')]:'#fffdf8','section.bg-white':'#ffffff'}},
 restaurant:{n:1,b:'#fffaf4',s:{[root('#fffaf4')]:'#fffaf4','section.bg-white':'#ffffff'}},
 pilates:{n:1,b:'#faf9f5',t:['pilates:accentSoft'],s:{[root('#faf9f5')]:'#faf9f5','section.bg-white':'#ffffff'},g:[fade('from','#faf9f5','94'),fade('via','#faf9f5','62')]},
 hair:{n:1,b:'#ffffff',t:['hair:accentSoft'],s:{'div.bg-white:has(main)':'#ffffff',[root('#faf8f4')]:'#faf8f4'}},
 ...Object.fromEntries(['car','company','nail'].map(id=>[id,{n:1,b:'#ffffff',s:{'div.bg-white:has(main)':'#ffffff','section.bg-neutral-50':'#fafafa'}}])),
 bar:{b:'#14100d',s:{[root('#14100d')]:'#14100d','#preview-quote':'#1d1712'},g:[fade('from','#14100d')]},
 gym:{b:'#070b09',t:['gym:accentSoft'],s:{[root('#070b09')]:'#070b09',[root('#0d1512')]:'#0d1512','#preview-quote':'#0d1512'},g:[fade('to','#070b09')]}
}
// 사진과 영상, 3D 화면이 바탕까지 이어진 디자인. 바탕만 바꾸면 이음새가 드러나므로 바꾸지 않는다.
const WHOLE=['tone','stay','bike','dealer-3d','supercar','supercar-device','detailing','cinematic','pension-07','pension-10']
// x: 견본 묶음, 원본 견본, 또는 기본 스타일로 만든 홈페이지 문서
export const fixed=id=>WHOLE.includes(id)
export function paperOf(x){
 if(!x)return null
 if(x.kind==='orig'&&x.c){
  if(WHOLE.includes(x.id)||x.d3)return null
  const o=O[x.id]||(x.c['--bg']?{b:x.c['--bg'].v,t:['--bg']}:null) // 새로 등록하는 견본은 --bg 하나로 바탕을 칠하므로 따로 적지 않아도 된다
  return o&&hex(o.b)&&(o.t||[]).every(k=>x.c[k])?{...o,b:hex(o.b),light:lum(o.b)>.3}:null
 }
 if(x.ref?.c)return {b:hex(x.ref.c.bg)||'#ffffff',light:lum(x.ref.c.ink)<lum(x.ref.c.bg),ref:1}
 const style=String(x.manifest?.style||x.tpl?.style||'').split('@')[0]
 return STYLES.includes(style)?{b:'#ffffff',light:true,page:1}:null
}
// 고를 수 있는 색. 원래 바탕과 거의 같은 색은 뺀다. 바꿀 수 없는 디자인이면 빈 목록이다.
export const papers=x=>{const p=paperOf(x);return p?(p.light?LIGHT:DARK).filter(([,c])=>far(c,p.b)>7):[]}
// 어떤 색을 골라도 글자가 읽히는 밝기로 맞춘다. 원래 바탕과 같으면 빈 값이다.
export function fitPaper(x,color){
 const p=paperOf(x);let c=hex(color);if(!p||!c)return ''
 for(let i=0;i<40&&(p.light?lum(c)<.74:lum(c)>.03);i++)c=mix(c,p.light?'#ffffff':'#000000',.1)
 return c===p.b?'':c
}
// 바탕보다 짙거나 옅은 만큼만 옮긴다. 색 기운은 고른 색을 따른다.
const move=(c,from,to)=>{const b=rgb(from),d=rgb(c).reduce((n,v,i)=>n+v-b[i],0)/3;return join(rgb(to).map(v=>v+d))+c.slice(7)}
// 바탕이 짙어져 옅은 글자가 흐려지면 읽히는 만큼만 진하게 한다. 원래부터 흐리게 쓴 장식 글자는 두어 분위기를 지킨다.
const gap=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05)},read=(c,was,now)=>{if(gap(c,was)<4.4)return c;for(let i=0;i<20&&gap(c,now)<4.5;i++)c=mix(c,lum(now)>.3?'#000000':'#ffffff',.05);return c}
// 원본 견본: 색 자리에 넣을 값
export function paperTokens(tpl,color){const p=paperOf(tpl),c=fitPaper(tpl,color);if(!p||!c)return {};const o=Object.fromEntries((p.t||[]).map(k=>[k,move(hex(tpl.c[k].v),p.b,c)])),low=worst(Object.values(o),c,p.light)
 for(const [k,s] of Object.entries(tpl.c))if(!o[k]&&k[0]==='-'&&/글자/.test(s.label||'')&&hex(s.v)){const v=read(hex(s.v),p.b,low);if(v!==hex(s.v))o[k]=v}
 return o}
// 글자가 놓이는 바탕 가운데 가장 읽기 어려운 색
const worst=(L,c,light)=>L.map(v=>v.slice(0,7)).filter(v=>far(v,c)<60).reduce((a,v)=>light===lum(v)<lum(a)?v:a,c)

// 원본 견본: 색 자리가 없는 곳에 덧씌울 모양
export function paperCss(tpl,color){
 const p=paperOf(tpl),c=fitPaper(tpl,color);if(!p||!c)return ''
 const S=Object.values(p.s||{}).map(v=>move(v,p.b,c)),dim=p.n?read('#737373','#ffffff',worst(S,c,p.light)):''
 return (dim&&dim!=='#737373'?`:root{--color-neutral-500:${dim}}`:'')+(p.f||[]).map(v=>`[fill="${v}"]{fill:${move(v,p.b,c)}}`).join('')+Object.entries(p.s||{}).map(([s,v])=>`${s}{background-color:${move(v,p.b,c)}!important}`).join('')+(p.g||[]).map(([s,at,v,n])=>{const m=move(v,p.b,c);return `${s}{--tw-gradient-${at}:${n?`color-mix(in oklab,${m} ${n}%,transparent)`:m}!important}`}).join('')
}
// 기본 스타일: 바탕과 옅은 구역
export function pageCss(doc){const c=!doc.ref&&fitPaper(doc,doc.theme?.bg);if(!c)return '';const soft=mix(c,'#1b1f24',.036),dim={look:'#6a6863',margin:'#676471'}[doc.tpl.style.split('@')[0]]||'#5b6675';return `html:root{--page:${c};--ground:${soft};--card:${soft};--dim:${read(dim,'#ffffff',soft)}}`}
// 참고 사이트 디자인: 바탕과 가까운 색만 함께 옮긴다
export function paperRef(ref,color){
 const c=fitPaper({ref},color);if(!c)return ref
 const b=ref.c.bg,near=v=>v&&far(v,b)<70&&lum(v)>.3===lum(b)>.3?move(v,b,c):v
 return {...ref,c:{...ref.c,bg:c,soft:near(ref.c.soft),head:near(ref.c.head),foot:near(ref.c.foot),nav:near(ref.c.nav),...(ref.c.card?{card:near(ref.c.card)}:{}),...(ref.c.tints?{tints:ref.c.tints.map(near)}:{}),...(ref.c.hero?{hero:lum(ref.c.hero)>.3&&lum(b)>.3?move(ref.c.hero,b,c):ref.c.hero}:{})}}
}
