// 홈페이지 새 문의 알림. 화면을 저장하거나 요청을 가로채지 않고 알림만 띄운다.
self.addEventListener('install',()=>self.skipWaiting())
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('push',e=>{let m={};try{m=e.data.json()}catch{}
 const url=typeof m.url==='string'&&/^\/(maker|talk)\.html(#|$)/.test(m.url)?m.url:'/maker.html#/'
 e.waitUntil(self.registration.showNotification(m.title||'구조픽',{body:m.body||'새 문의가 들어왔습니다. 눌러서 확인하세요.',icon:'/icon-192.png',badge:'/icon-192.png',tag:url,renotify:true,data:{url}}))})
self.addEventListener('notificationclick',e=>{e.notification.close();const to=new URL(e.notification.data?.url||'/maker.html#/',self.location.origin).href
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(async L=>{const w=L.find(c=>new URL(c.url).pathname===new URL(to).pathname);if(w){await w.focus().catch(()=>{});return w.navigate?w.navigate(to).catch(()=>self.clients.openWindow(to)):undefined}return self.clients.openWindow(to)}))})
