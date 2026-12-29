// 구조픽 ME 새 접수 알림. 손님 연락처는 알림에 담지 않는다
self.addEventListener('install',()=>self.skipWaiting())
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('push',e=>{
 let d={};try{d=e.data.json()}catch{}
 e.waitUntil(self.registration.showNotification(d.title||'새 접수가 왔어요',{body:d.body||'손님 메뉴에서 확인해 주세요.',tag:d.tag||'gp-me',icon:'/icon-192.png',badge:'/icon-192.png',data:{h:d.h||'',tab:d.tab==='growth'?'growth':'inbox'}}))
})
self.addEventListener('notificationclick',e=>{
 e.notification.close()
 const url='/me/dashboard?tab='+(e.notification.data?.tab||'inbox')+'&h='+encodeURIComponent(e.notification.data?.h||'')
 e.waitUntil(self.clients.openWindow(url))
})
