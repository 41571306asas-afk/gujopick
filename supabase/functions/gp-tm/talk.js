// 구조픽 카톡(알림톡). 무료 공개가 끝나기 전과 끝난 뒤에 고객에게 보내는 안내 두 가지.
// 문구는 카카오 심사를 받은 그대로만 나간다. 여기서 문구를 바꾸면 이름도 바꿔서 새로 심사받아야 한다.
import {sol} from './sms.js'
const WHY='\n\n※ 이 메시지는 홈페이지 무료 공개를 신청하신 분께 이용 기간을 알려 드리기 위해 발송됩니다.'
export const TALK={
 soon:{name:'구조픽 무료 공개 종료 예정',content:'[구조픽] 무료 공개 종료 예정 안내\n\n#{가게} 홈페이지의 무료 공개가 #{시각}에 끝납니다.\n\n끝난 뒤에는 손님에게 홈페이지가 보이지 않습니다. 만든 내용은 지워지지 않고 그대로 보관됩니다.'+WHY},
 end:{name:'구조픽 무료 공개 종료',content:'[구조픽] 무료 공개 종료 안내\n\n#{가게} 홈페이지의 무료 공개가 #{시각}에 끝났습니다.\n\n지금은 손님에게 홈페이지가 보이지 않습니다. 만든 내용은 지워지지 않고 그대로 보관되어 있습니다.'+WHY}
}
const LINK='https://gujo.me/maker.html#/edit/#{번호}/pay',BUTTON=[{buttonType:'WL',buttonName:'홈페이지 관리',linkMo:LINK,linkPc:LINK}]
const pick=t=>({id:t.templateId,status:t.status,...(t.status==='REJECTED'?{why:String(t.comments?.at?.(-1)?.content||'').slice(0,300)}:{})})
async function look(c,channel){
 const r=await sol(c,'/kakao/v2/templates/?'+new URLSearchParams({channelId:channel,limit:'100'}))
 if(!Array.isArray(r.templateList))throw Error('provider')
 const out={}
 // 반려된 것보다 심사 중이거나 승인된 것을 먼저 쓴다
 const rank={APPROVED:0,INSPECTING:1,PENDING:2,REJECTED:3}
 for(const [k,v] of Object.entries(TALK)){const t=r.templateList.filter(x=>x.name===v.name&&x.content===v.content&&!x.isDeleted&&!x.isHidden).sort((a,b)=>(rank[a.status]??9)-(rank[b.status]??9))[0];if(t)out[k]=pick(t)}
 return out
}
// 대표 화면: 상태 보기(talkLook), 채널 연결과 심사 요청(talkLink), 켜고 끄기(talkSwitch)
export async function setup(op,p,db){
 if(op==='talkLook')return db('look',{})
 if(op==='talkSwitch'){const r=await db('switch',{on:p.on==='yes'?'yes':'no'});return r.error?r:db('look',{})}
 const c=await db('creds',{})
 if(c.error)return c
 let step='솔라피 채널 목록'
 try{
  const {channelList:L}=await sol(c,'/kakao/v2/channels?limit=20')
  if(!Array.isArray(L))throw Error('provider')
  if(!L.length)return {error:'솔라피에 연결된 카카오톡 채널이 없습니다. 솔라피의 카카오톡 채널 메뉴에서 구조픽 채널을 먼저 연결해 주세요.'}
  // 이름이 구조픽인 채널만 저절로 고른다. 다른 가게 채널로 안내가 나가지 않게, 그 밖에는 대표가 직접 고른다
  const ch=L.find(x=>x.channelId===p.channel)||L.find(x=>x.channelName==='구조픽')
  if(!ch)return {choose:L.map(x=>({id:x.channelId,name:x.channelName||x.searchId}))}
  step='알림톡 문구 목록'
  let T=await look(c,ch.channelId)
  for(const [k,v] of Object.entries(TALK))if(!T[k]){
   step='알림톡 문구 등록'
   const kinds=await sol(c,'/kakao/v2/templates/categories'),K=Array.isArray(kinds)?kinds:[],code=(K.find(x=>/이용안내/.test(x.name))||K.find(x=>/기타/.test(x.name)))?.code
   if(!code)throw Error('provider')
   T[k]=pick(await sol(c,'/kakao/v2/templates',{channelId:ch.channelId,name:v.name,content:v.content,categoryCode:code,buttons:BUTTON,messageType:'BA',emphasizeType:'NONE'}))
  }
  await db('save',{channel:ch.channelId,name:ch.channelName||ch.searchId,templates:T})
  step='알림톡 심사 요청'
  for(const k of Object.keys(TALK))if(T[k].status==='PENDING')T[k]=pick(await sol(c,'/kakao/v2/templates/'+T[k].id+'/inspection',null,'PUT'))
  await db('save',{channel:ch.channelId,name:ch.channelName||ch.searchId,templates:T})
  return db('look',{})
 }catch(e){return {error:step+' 확인 실패 · '+({offline:'서울 서버가 응답하지 않습니다.',timeout:'솔라피 응답이 늦습니다. 잠시 뒤 다시 눌러 주세요.',provider:'서울 서버의 연결 프로그램을 새 것으로 바꿨는지, 솔라피에 채널이 있는지 확인해 주세요.'}[e.message]||'응답 확인 필요')}}
}
// 우리 사이트 서버가 부른다. 보내지 못한 까닭이 있으면 skip 으로 알려 주고, 그때는 이메일만 간다
export async function notice(p,db){
 let t=await db('take',p)
 if(t.skip==='review'&&t.stale){
  const c=await db('mark',{});if(c.error)return {ok:false,skip:'off'}
  try{await db('mark',{templates:await look(c,c.channel)})}catch{return {ok:false,skip:'review'}}
  t=await db('take',p)
 }
 if(!t.to)return {ok:false,skip:t.skip||'off'}
 const v=Object.fromEntries(['가게','시각','번호'].map(k=>['#{'+k+'}',String(p.vars?.[k]||'').replace(/[\r\n#{}]/g,' ').trim().slice(0,60)]))
 let state='결과 미확인',gid=''
 try{
  const r=await sol(t,'/messages/v4/send-many/detail',{messages:[{type:'ATA',to:t.to,from:t.from,kakaoOptions:{pfId:t.channel,templateId:t.template,disableSms:true,variables:v}}]})
  gid=r.groupInfo?.groupId||'';state=r.failedMessageList?.length?'접수 실패':gid?'접수':'결과 미확인'
 }catch{}
 await db('finish',{key:p.key,state,gid})
 return {ok:state==='접수',state}
}
