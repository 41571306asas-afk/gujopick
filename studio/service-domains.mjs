export const apex='gujo.me'
export const names=['me','ad','photo','shop','dm','admin']
export const hosts=names.map(n=>n+'.'+apex)
export const official=new Set([apex,'www.'+apex,'gujopick.com','www.gujopick.com',...hosts])
// Paths stay compatible for existing SPA state and external return URLs. Service
// landing pages use the short host root. Checkout and login providers remain apex.
export const entries={
 me:{path:'/me',file:'/me-home.html'},
 ad:{path:'/services',file:'/services.html'},
 photo:{path:'/photo',file:'/booth.html'},
 shop:{path:'/fashion-mall-homepage',file:'/fashion-mall-homepage.html'},
 dm:{path:'/me/instagram-dm-automation',file:'/me/instagram-dm-automation.html'},
 admin:{path:'/',file:'/service-admin.html'}
}
const adSlugs=new Set(['place-setup','review-care','logo','reels','menu-qr','instagram-start','season-campaign','detail-page'])
export function owner(path){
 if(path==='/me/instagram-dm-automation'||path==='/me/tiktok-comment-dm')return 'dm'
 if(path==='/me'||path.startsWith('/me/'))return 'me'
 if(path==='/photo'||path.startsWith('/photo/')||path==='/menu-photo'||path.startsWith('/menu-photo/')||path==='/profile')return 'photo'
 if(path==='/fashion-mall-homepage'||path==='/services/store-setup')return 'shop'
 if(path==='/services'||path.startsWith('/services/')&&(adSlugs.has(path.split('/')[2])||path.split('/')[2].startsWith('subscription-')))return 'ad'
 return null
}
export function canonicalPath(path){
 const service=owner(path)
 return service?{host:service+'.'+apex,path:path===entries[service].path?'/':path}:{host:apex,path}
}
export function canonicalURL(path){const u=canonicalPath(path);return 'https://'+u.host+u.path}
export const corsApis={
 account:['me','ad','photo','shop','dm','admin'],
 me:['me','dm','admin'],
 booth:['me','ad','photo','shop','dm','admin'],
 studio:['photo','admin'],
 projects:['admin'],
 tm:['admin'],
 checkout:['admin'],
 settle:['me','admin'],
 files:['me'],
 talk:['me','admin'],
 diagnosis:['ad','shop'],
 kakao:['admin','me','photo','ad','shop','dm'],
 apply:['ad','shop'],
 mini:['photo']
}
export function crossOrigin(req,api){
 if(req.headers?.host!==apex)return false
 return (corsApis[api]||[]).some(n=>req.headers.origin==='https://'+n+'.'+apex)
}
export function sameOrOfficial(req,api){return req.headers?.origin==='https://'+req.headers?.host||crossOrigin(req,api)}
// Only first-party host names, never wildcard or arbitrary custom domains.
// Leave every existing handler authorization and CSRF check in place.
export function serviceCors(req,res,api){
 if(!crossOrigin(req,api))return false
 const origin=req.headers.origin
 res.setHeader('Access-Control-Allow-Origin',origin)
 res.setHeader('Access-Control-Allow-Credentials','true')
 res.setHeader('Vary','Origin')
 if(req.method!=='OPTIONS')return false
 const method=req.headers['access-control-request-method']
 const headers=(req.headers['access-control-request-headers']||'').toLowerCase().split(',').map(x=>x.trim()).filter(Boolean)
 if(!['GET','POST'].includes(method)||headers.some(h=>h!=='content-type')){res.status(403).end();return true}
 res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS')
 res.setHeader('Access-Control-Allow-Headers','Content-Type')
 res.setHeader('Access-Control-Max-Age','600')
 res.status(204).end()
 return true
}
