// 견본마다 실제로 들어 있는 화면, 목록, 고칠 수 있는 것을 편집 묶음(originals/dist)에서 읽어 정리한다. 검색용 소개 글은 이 사실만 쓴다.
import fs from 'node:fs'
import {CARDS,makerId} from '../studio/showcase.mjs'
import {MADE} from '../studio/site/made.mjs'
import {siteFacts} from './site-facts.mjs'
const root=new URL('../originals/',import.meta.url),made=new Map(MADE.map(x=>[x.id,x])),keep=new Map()
const load=n=>{for(const d of ['dist','auto'])try{return JSON.parse(fs.readFileSync(new URL(d+'/'+n+'.json',root),'utf8'))}catch{}return null}
export const tidy=(s,name='')=>String(s||'').replace(/<[^>]*>/g,'').replaceAll('{shop}',name).replace(/상호(?=(?:[은는이가을를의에와과로서,.\s]|$))/g,name||'우리 가게').replace(/\s+/g,' ').trim()
const dull=/^(?:맨 위|맨 아래|메뉴|구역|열리는 창|첫 화면|상호|▶|이 페이지|체크인|SEO|[A-Z .·]+$|[·\d]|.$)|…|옆으로 넘기며/
const generic=/^(?:흐르는 띠|위쪽 메뉴|상품 분류|맨 위 알림|메뉴 분류|상호|흘러가는 글자|메뉴 바로가기|옆 빠른|구매 · 판매 단추|상담 버튼|조명 단추|증상 단추|위치 이름|향 이름|손가락 이름|손 사진의|소리 막대|3D 방향|첫 화면|신청 옆|예시로|어울림 이름|안내 말|SATIN|3D 설명)/
export function facts(id){
 if(keep.has(id))return keep.get(id)
 const k=makerId(id),c=CARDS[k],m=made.get(id),name=c.name,d=load(k)||load(id);let out
 if(d){
  const texts=Object.values(d.t||{}),lists=Object.values(d.l||{})
  const sections=[...new Set((d.s||[]).map(s=>tidy(s.label,name)).filter(s=>s.length>4&&s.length<40&&!dull.test(s)&&s!=='자주 묻는 질문'&&s!=='오시는 길'))].slice(0,7)
  const rows=lists.map(l=>{const len=k=>{const v=(l.rows||[]).map(r=>tidy(r[k],name).length);return v.reduce((a,b)=>a+b,0)/(v.length||1)},T=(l.f||[]).filter(x=>x[2]?.t==='text'&&len(x[0])>1),f=(T.find(x=>/이름|제목|질문|상품명/.test(x[1]||'')&&len(x[0])<24)||T.find(x=>len(x[0])<16))?.[0];return {label:tidy(l.label,name),n:l.rows?.length||0,names:f!=null?l.rows.map(r=>tidy(r[f],name)).filter(x=>x&&x.length<26).slice(0,6):[]}}).filter(l=>l.n&&l.label&&!generic.test(l.label)&&l.label.length<30)
  const q=lists.find(l=>/자주 묻는/.test(l.label)),faq=[]
  if(q){const [a,b]=(q.f||[]).map(x=>x[0]);for(const r of q.rows||[])if(r[a]&&r[b])faq.push([tidy(r[a],name),tidy(r[b],name)])}
  out={sections,lists:rows,faq:faq.slice(0,4),texts:texts.length,photos:Object.keys(d.i||{}).length+lists.reduce((n,l)=>n+((l.f||[]).some(f=>f[2]?.t==='image'||f[2]?.t==='img')?l.rows.length:0),0),colors:Object.keys(d.c||{}).length,rows:lists.reduce((n,l)=>n+(l.rows?.length||0),0)}
 }else out=siteFacts[id]||{sections:[],lists:[],faq:[],texts:0,photos:0,colors:0,rows:0}
 out.name=name;out.desc=tidy(m?.desc||c.desc,name);out.headline=tidy(m?.headline||'',name);out.sub=tidy(m?.sub||'',name);out.type=c.type
 keep.set(id,out);return out
}
export const pcShot=id=>{const f='originals/thumbs/'+id+'.webp';return fs.existsSync(new URL('../'+f,import.meta.url))?'/'+f:''}
