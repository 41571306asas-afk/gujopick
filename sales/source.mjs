// 영업 링크를 어디에서 눌렀는지 정한다. 직원이 고른 보낼 곳(링크 끝의 -k 같은 글자)이 먼저이고, 없으면 유입 사이트와 앱 이름을 본다.
// 전체 주소, 검색어, IP는 남기지 않는다. 사이트 이름(host)만 돌려준다.
export const tags={k:'kakao',m:'sms',i:'instagram',b:'blog',d:'daangn',c:'cafe',q:'qr',e:'email',y:'youtube',t:'threads',f:'facebook'}
const hosts=[
 [/(^|\.)(blog\.naver\.com|tistory\.com|brunch\.co\.kr)$/,'blog'],[/(^|\.)cafe\.(naver\.com|naver\.me|daum\.net)$/,'cafe'],[/(^|\.)(band\.us|com\.nhn\.android\.band)$/,'band'],
 [/(^|\.)mail\.(naver\.com|daum\.net|google\.com)$|^com\.google\.android\.gm$/,'email'],[/(^|\.)(kakao\.com|kakaocdn\.net)$|^com\.kakao\.talk$/,'kakao'],
 [/messaging$/,'sms'],[/(^|\.)instagram\.com$|^com\.instagram\.android$/,'instagram'],[/(^|\.)threads\.(net|com)$/,'threads'],[/(^|\.)(facebook\.com|fb\.me|messenger\.com)$|^com\.facebook\./,'facebook'],
 [/(^|\.)(youtube\.com|youtu\.be)$/,'youtube'],[/(^|\.)(daangn\.com|karrotmarket\.com)$/,'daangn'],[/(^|\.)naver\.(com|me)$|^com\.nhn\.android\.search$/,'naver'],[/(^|\.)daum\.net$/,'daum'],[/(^|\.)google\.[a-z.]+$|^com\.google\.android\.googlequicksearchbox$/,'google']]
const apps=[[/KAKAOTALK/i,'kakao'],[/Barcelona/,'threads'],[/Instagram/,'instagram'],[/FBAN|FBAV|FB_IAB/,'facebook'],[/NAVER\(inapp/,'naver'],[/DaumApps/,'daum'],[/karrot|daangn|towneers/i,'daangn']]
export function detect(headers,tag=''){
 const ua=String(headers['user-agent']||'');let host=''
 try{host=new URL(String(headers.referer||'')).hostname.toLowerCase().replace(/^(www|m)\./,'').slice(0,80)}catch{}
 if(!/^[a-z0-9.-]+$/.test(host)||/(^|\.)(?:gujopick\.com|gujo\.me)$/.test(host))host=''
 const mobile=/Mobi|Android|iPhone|iPad/i.test(ua)||headers['sec-ch-ua-mobile']==='?1'
 return {source:tags[tag]||(host&&(hosts.find(x=>x[0].test(host))?.[1]||'web'))||apps.find(x=>x[0].test(ua))?.[1]||'direct',host,mobile}
}
// /r/abcd2345 또는 /r/abcd2345-k
export function parse(v){const m=/^([a-hj-kmnp-z2-9]{8})(?:-([a-z]))?$/.exec(String(v||'').toLowerCase());return m?{code:m[1],tag:tags[m[2]]?m[2]:''}:null}
