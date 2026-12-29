// 고객이 올리는 영상 시험. 메모리 저장소와 가짜 R2만 쓴다. 실행: node --no-warnings studio/film-test.mjs
import assert from 'node:assert/strict'
if(process.env.VERCEL)process.exit(1)
process.env.GP_TEST_DB=':memory:'
Object.assign(process.env,{R2_ACCOUNT_ID:'a'.repeat(32),R2_ACCESS_KEY_ID:'KEY',R2_SECRET_ACCESS_KEY:'S',R2_BUCKET:'gujopick',R2_PUBLIC_URL:'https://img.example.com'})
const bucket=new Map()
globalThis.fetch=async(u,o={})=>{const n=decodeURIComponent(new URL(u).pathname).replace('/gujopick/',''),v=bucket.get(n);if(o.method==='DELETE'){bucket.delete(n);return new Response(null,{status:204})}if(!v)return new Response('',{status:404});return new Response(v.subarray(0,32),{status:206,headers:{'content-range':'bytes 0-31/'+v.length,'content-type':'video/mp4'}})}
const {change,read,cleanup}=await import('./database.mjs'),{siteAction}=await import('./site/store.mjs'),{presign}=await import('./r2.mjs'),{usage,GB,kday}=await import('./site/plans.mjs'),{cleanClip,clipHtml,films}=await import('./site/film.mjs')
const u={id:'u1',role:'customer',email:'a@t.kr'},other={id:'u2',role:'customer',email:'b@t.kr'},S=async()=>(await read()).value,film=(x,who=u)=>siteAction(who,{action:'site.film',id:'ST-1',...x}).catch(e=>e)
const mp4=n=>{const b=Buffer.alloc(n,1);b.writeUInt32BE(32,0);b.write('ftypisom',4);return b}
await change(s=>{s.orders.push({kind:'site',receipt:'ST-1',uid:'u1',order:'PJ-1',photos:[],touched:new Date().toISOString(),date:new Date().toISOString()},{kind:'service',receipt:'PJ-1',site:'ST-1',uid:'u1',status:'정식 운영',paid:'2026-01-01',photos:[],log:[]});return {}})
// 1. 플랜, 크기, 남의 홈페이지
assert.equal((await film({step:'start',size:5000})).status,403)
const end=new Date(Date.now()+20*86400000).toISOString().slice(0,10);await change(s=>{s.orders.find(o=>o.receipt==='PJ-1').plan={tier:'p15',price:9900,end,bills:[{tier:'p15',price:9900,end,previous:kday(),date:kday()}],auto:{on:true}};return {}})
assert.equal((await film({step:'start',size:400*1048576})).status,409);assert.equal((await film({step:'start',size:5000},other)).status,404)
await change(s=>{s.files.push({uid:'u1',id:'img-big',site:'ST-1',size:15*GB-1000,date:new Date().toISOString()});return {}});assert.equal((await film({step:'start',size:5000})).status,413);await change(s=>{s.files.find(f=>f.id==='img-big').deleted='x';return {}})
const file=async k=>(await S()).files.find(f=>f.id==='vid-'+k)
console.log('PASS 플랜, 크기, 남은 용량, 다른 사람')
// 2. 올리고 확인
let a=await film({step:'start',size:5000});assert.match(a.put,/^https:\/\/a{32}\.r2\.cloudflarestorage\.com\/gujopick\/v\/[a-f0-9]{40}\.mp4\?X-Amz-Algorithm=AWS4-HMAC-SHA256&.*X-Amz-SignedHeaders=content-length%3Bcontent-type%3Bhost&X-Amz-Signature=[a-f0-9]{64}$/)
assert((await file(a.k)).wait);assert.equal((await film({step:'done',k:a.k})).status,409,'올라오지 않은 파일');assert.equal((await file(a.k)).removing,true)
a=await film({step:'start',size:5000});bucket.set('v/'+a.k+'.mp4',mp4(5000));assert.equal((await film({step:'done',k:a.k},other)).status,404);const done=await film({step:'done',k:a.k});assert.equal(done.k,a.k);assert.equal(done.room.used,5000);assert.equal(done.room.video,true);assert(!(await file(a.k)).wait)
const b=await film({step:'start',size:5000});bucket.set('v/'+b.k+'.mp4',Buffer.from('<html>'+' '.repeat(4994)));assert.equal((await film({step:'done',k:b.k})).status,409,'영상이 아닌 파일')
const c=await film({step:'start',size:5000});await film({step:'stop',k:c.k});assert.equal(usage(await S(),(await S()).orders[0]).used,5000,'그만두면 자리를 돌려준다')
console.log('PASS 올리기 확인, 가짜 파일, 그만두기')
// 3. 문서에는 정해진 값만 남고, 주소가 없으면 자리째 빠진다
const pic=v=>v&&/^img-/.test(v.src)?{src:v.src,fx:50,fy:50,z:1}:null
const {clip}=cleanClip({k:a.k,t:'<b>제목',b:'설명',w:1920,h:1080,p:{src:'img-1'},x:1},pic);assert.deepEqual(Object.keys(clip),['k','t','b','w','h','p']);assert.deepEqual(cleanClip({k:'../x'},pic),{});assert.deepEqual(films({clip}),['vid-'+a.k])
const html=clipHtml({clip,info:{shop:'온빵집'}},{film:k=>'https://img.example.com/v/'+k+'.mp4',image:()=>'/p.jpg'});assert(html.includes('&lt;b&gt;제목')&&html.includes('preload="none"')&&html.includes('poster="/p.jpg"'));assert.equal(clipHtml({clip},{film:()=>''}),'');assert.equal(clipHtml({info:{}},{film:()=>'x'}),'')
console.log('PASS 문서 정리와 화면')
// 4. 쓰지 않는 영상은 하루 뒤 R2에서도 지운다. 쓰는 영상은 남긴다
await change(s=>{for(const f of s.files)if(/^vid-/.test(f.id))f.date='2026-01-01T00:00:00Z';s.orders[0].photos=[{dataUrl:'vid-'+a.k}];return {}});await cleanup();assert(bucket.has('v/'+a.k+'.mp4'));assert(!bucket.has('v/'+b.k+'.mp4'))
await change(s=>{s.orders[0].photos=[];return {}});await cleanup();assert.equal(bucket.size,0);assert((await S()).files.every(f=>f.deleted))
console.log('PASS 쓰지 않는 영상 지우기')
// 5. 서명이 아마존 설명서의 미리 서명한 주소 예제와 같다
assert(presign('',{method:'GET',headers:{},region:'us-east-1',host:'examplebucket.s3.amazonaws.com',path:'/test.txt',ttl:86400,at:new Date('2013-05-24T00:00:00Z'),key:'AKIAIOSFODNN7EXAMPLE',secret:'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY'}).endsWith('X-Amz-Signature=aeeed9bbccd4d02ee5c0109b86d86835f995330da4c265957d157751f604d404'))
console.log('PASS 올리기 주소 서명')
// 6. 촬영 위치를 비우고, 영상 부분과 크기는 그대로 둔다
{const {openFilm}=await import('./site/film.mjs'),box=(t,...b)=>{const d=Buffer.concat(b),h=Buffer.alloc(8);h.writeUInt32BE(d.length+8,0);h.write(t,4,'latin1');return Buffer.concat([h,d])}
 const gps=Buffer.from('+37.5665+126.9780/'),film=c=>Buffer.concat([box('ftyp',Buffer.from('isom0000')),box('mdat',Buffer.alloc(3000,7)),box('moov',box('mvhd',Buffer.alloc(100)),box('trak',box('mdia',box('minf',box('stbl',box('stsd',Buffer.alloc(8),box(c,Buffer.alloc(30)))))),box('udta',gps)),box('udta',box('\u00a9xyz',gps)),box('meta',gps))])
 const a=film('avc1'),r=await openFilm(new Blob([a])),b=Buffer.from(await r.file.arrayBuffer());assert.equal(r.heavy,false);assert.equal(b.length,a.length);assert(!/udta|meta|37\.5665/.test(b.toString('latin1')));assert.deepEqual(b.subarray(0,3024),a.subarray(0,3024));assert.equal((await openFilm(new Blob([film('hvc1')]))).heavy,true);assert.equal(await openFilm(new Blob([Buffer.from('hello world, not a film')])),null)}
console.log('PASS 촬영 위치 비우기, 재생하기 어려운 형식')
