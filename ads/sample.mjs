// 프리뷰 배포에서만 쓰는 예시. 운영 DB를 읽지 않으며 숫자와 이름은 모두 지어낸 값이다.
import {createHash,randomBytes} from 'node:crypto'
const abc='abcdefghjkmnpqrstuvwxyz23456789',codeOf=t=>[...createHash('sha256').update(t).digest()].slice(0,8).map(n=>abc[n%31]).join('')
const iso=m=>new Date(Date.now()-m*60000).toISOString(),date=n=>new Date(Date.now()+32400000-n*86400000).toISOString().slice(0,10)
let live=true,per=1
const used=new Map(),sites=t=>used.get(t)||used.set(t,new Set).get(t) // 프리뷰는 회원 대신 브라우저마다 센다
const links=[{code:'i',channel:'instagram',name:'인스타 광고',active:true},{code:'t',channel:'threads',name:'쓰레드 광고',active:true}]
const base=[ // 링크, 들어온 방법, 방문, 자세히, 만들기, 가입, 새 가입, 평생 무료, 공유 누름
 ['i','ad',412,171,64,38,36,21,29],['i','share',96,58,31,22,21,14,11],['i','moved',23,9,4,2,2,1,1],['i','plain',31,8,3,1,1,0,0],
 ['t','ad',138,66,27,15,14,9,17],['t','share',52,33,18,12,12,8,6],['t','moved',9,3,1,1,1,0,0],['t','plain',17,4,1,0,0,0,0]]
function report(p){
 const days=[...Array(12)].map((_,i)=>({day:date(11-i),k:[.03,.05,.08,.11,.07,.06,.09,.13,.12,.1,.09,.07][i]})).filter(d=>(!p.from||d.day>=p.from)&&(!p.to||d.day<=p.to)),share=days.reduce((n,d)=>n+d.k,0),mine=base.filter(r=>!p.link||r[0]===p.link),n=v=>Math.round(v*share)
 const sum=w=>mine.filter(r=>r[1]===w).reduce((a,r)=>a+r[2],0),half=p.link?p.link==='i'?.7:.3:1,R=v=>Math.max(1,Math.round(v*share*half))
 return {sample:true,event:{id:'2027',title:'2027 신년 이벤트',live,per},links,
  rows:mine.map(([link,way,...v])=>({link,way,...Object.fromEntries(['visits','detail','start','joined','fresh','opened','shares'].map((k,i)=>[k,n(v[i])]))})),again:n(37*half),
  days:days.map(d=>({day:d.day,...Object.fromEntries(['ad','share','moved','plain'].map(w=>[w,Math.round(sum(w)*d.k)]))})),
  places:[['share','kakao',81],['share','instagram',27],['share','sms',19],['share','direct',14],['share','band',7],['moved','kakao',21],['moved','naver',7],['moved','web',4]].map(([way,source,v])=>({way,source,n:R(v)})),
  devices:{ios:R(392),android:R(318),pc:R(68)},depth:{1:R(104),2:R(33),3:R(11)},gifts:mine.reduce((a,r)=>a+n(r[7]),0),members:mine.reduce((a,r)=>a+n(r[5]),0),
  spread:[['q7mk2wpa','i','instagram','온빵집',14,5],['h3xe9bnt','t','threads','',9,3],['w5dcy8rf','i','instagram','숲펜션',6,2],['b2njt4vz','t','threads','',3,0]].filter(r=>!p.link||r[1]===p.link).map(([code,link,source,shop,people,opened])=>({code,link,way:'ad',source,shop,people,opened})),
  recent:[['ad','i','instagram','ios',0,'',['detail','start','joined','opened'],'달빛미용실'],['share','i','kakao','android',1,'q7mk2wpa',['detail','start'],''],['again','i','direct','ios',0,'k8vna3qd',[],''],['ad','t','threads','android',0,'',['detail'],''],['share','i','kakao','ios',2,'m4hzt7ce',['detail','start','joined'],'한밭공방'],['moved','i','naver','android',0,'',[],''],['plain','t','direct','pc',0,'',[],''],['ad','i','instagram','ios',0,'',[],''],['share','t','sms','ios',1,'h3xe9bnt',['detail'],'']].filter(r=>!p.link||r[1]===p.link)
   .map(([way,link,source,device,depth,from,steps,shop],i)=>({at:iso(4+i*17),code:codeOf('x'+i),link,way,source,host:source==='naver'?'blog.naver.com':'',device,depth,from:from||null,hits:1+i%3,...Object.fromEntries(['detail','start','joined','opened'].map(k=>[k,steps.includes(k)?iso(2+i*17):null])),fresh:true,shop}))}
}
export function answer(op,p={}){
 if(op==='enter'){
  if(!live||!p.ticket&&!p.share&&!links.some(l=>l.code===p.link&&l.active))return {}
  const ticket=p.ticket||randomBytes(32).toString('hex');return {code:codeOf(ticket),live:true,way:p.share?'share':'ad',...(p.ticket?{}:{ticket}),...(per&&sites(ticket).size>=per?{full:true}:{})}
 }
 if(op==='mine'||op==='claim'){
  if(!p.ticket)return {gift:false}
  const mine=sites(p.ticket),n=[...mine].filter(x=>x!==p.site).length;if(per&&n>=per)return {gift:false,used:n,per}
  if(op==='claim')mine.add(p.site);return {gift:true,event:'2027',title:'2027 신년 이벤트',per}
 }
 if(op==='report')return report(p)
 if(op==='set'){if(typeof p.live==='boolean')live=p.live;if(Number.isInteger(p.per))per=p.per}
 if(op==='link'){const code=randomBytes(2).toString('hex');links.push({code,channel:p.channel,name:String(p.name).slice(0,30),active:true});return {code}}
 if(op==='edit'){const l=links.find(l=>l.code===p.code);if(l){if(p.name)l.name=p.name;if(typeof p.active==='boolean')l.active=p.active}}
 return {ok:true}
}
