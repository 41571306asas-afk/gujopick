// 새로 올라온 글과 바뀐 페이지를 네이버, 빙에 알린다(IndexNow). 구글은 이 방식을 받지 않아 사이트맵으로 찾아온다.
// 블로그와 사이트 페이지는 하루 다섯 번 api/blog?ping=1 이 부른다. 바뀐 페이지 목록은 빌드가 만든다(seo/changed.mjs).
export const HOST='gujo.me',KEY='gujopick-indexnow-20261227',ENDS=['https://api.indexnow.org/indexnow','https://searchadvisor.naver.com/indexnow']
const O='https://'+HOST
export async function announce(posts,{now=Date.now(),send=fetch}={}){
 const urls=new Set(),fresh=posts.filter(p=>now-p.at<4*3600000)
 for(const p of fresh)urls.add(O+'/blog/'+p.slug);if(fresh.length)urls.add(O+'/blog')
 let changed=[];try{const r=await send(O+'/seo-changed.json',{signal:AbortSignal.timeout(8000)});if(r.ok){const c=await r.json();if(now-Date.parse(c.at)<26*3600000)changed=c.urls}}catch{}
 // 바뀐 페이지는 배포한 뒤 하루 동안 아침에 한 번, 그리고 배포 직후 차례에 한 번 알린다
 const hour=new Date(now+32400000).getUTCHours();let near=false
 if(changed.length){try{const r=await send(O+'/seo-changed.json',{signal:AbortSignal.timeout(8000)});near=now-Date.parse((await r.json()).at)<4*3600000}catch{}if(hour===8||near)for(const u of changed)urls.add(u)}
 return tell(urls,send)
}
// 구조픽 ME 프로필: 검색에 나오게 켠 공개 페이지 가운데 지난 한 시간 사이에 새로 공개했거나 고친 것만 알린다. 한 시간마다 api/blog?ping=me 가 부른다.
// 목록은 사이트맵에서 읽는다. 비공개이거나 검색을 끈 페이지는 사이트맵에 없어서 알려지지 않는다
export async function announceProfiles({now=Date.now(),send=fetch}={}){
 const r=await send(O+'/profiles-sitemap.xml',{signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('sitemap '+r.status)
 const urls=[];for(const [,loc,at] of (await r.text()).matchAll(/<url><loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod><\/url>/g)){const t=now-Date.parse(at);if(t>=0&&t<66*60000)urls.push(loc)}
 return tell(urls,send)
}
async function tell(urls,send){
 const urlList=[...urls].filter(u=>{try{return new URL(u).hostname===HOST}catch{return false}}).slice(0,5000)
 if(!urlList.length)return {ok:true,sent:0}
 const body=JSON.stringify({host:HOST,key:KEY,keyLocation:O+'/'+KEY+'.txt',urlList}),out={}
 const post=async e=>{const n=new URL(e).hostname;try{const r=await send(e,{method:'POST',headers:{'content-type':'application/json; charset=utf-8'},body,signal:AbortSignal.timeout(20000)});out[n]=r.status;if(r.status>299)out[n+' 답']=String(await r.text?.().catch(()=>'')||'').replace(/\s+/g,' ').slice(0,160);return r.status<300}catch(x){out[n]=String(x.message).slice(0,40);return false}}
 const [all]=await Promise.all(ENDS.map(post));if(!all)await post('https://www.bing.com/indexnow')
 return {ok:true,sent:urlList.length,out}
}
