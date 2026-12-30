// 플랫폼 알림. 화면을 저장하거나 요청을 가로채지 않고 알림만 띄운다.
self.addEventListener('install',()=>self.skipWaiting())
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('push',e=>{let m={};try{m=e.data.json()}catch{}
 const url=typeof m.url==='string'&&/^\/(?!\/)/.test(m.url)?m.url:'/'
 e.waitUntil(self.registration.showNotification(m.title||'새 소식',{body:m.body||'눌러서 확인하세요.',icon:'/icon-192.png',badge:'/icon-192.png',tag:url,renotify:true,data:{url}}))})
self.addEventListener('notificationclick',e=>{e.notification.close();const to=new URL(e.notification.data?.url||'/',self.location.origin)
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(async L=>{const w=L.find(c=>new URL(c.url).pathname===to.pathname);if(w){await w.focus().catch(()=>{});return w.navigate?w.navigate(to.href).catch(()=>self.clients.openWindow(to.href)):undefined}return self.clients.openWindow(to.href)}))})
