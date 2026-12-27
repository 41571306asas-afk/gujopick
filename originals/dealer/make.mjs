// 구조픽 모터스(중고차 3D 전시관) 견본을 고객용으로 바꾼다. 화면, 3D, 움직임은 dealer/ 원본 코드를 그대로 쓰고
// 원본이 데이터를 받아 오는 창구(store.js)만 고객이 편집기에서 고친 매물 목록으로 바꾼다. 체험용 저장과 관리 화면은 뺀다.
import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {compose} from '../../dealer/js/presets.js'
import {MODELS,PAINTS,BODIES,FUELS,GEARS,STATUS} from '../../dealer/js/schema.js'
const ROOT=path.resolve(path.dirname(new URL(import.meta.url).pathname),'../..'),read=f=>fs.readFileSync(path.join(ROOT,'dealer',f),'utf8')
const swap=(s,a,b,why)=>{if(s.split(a).length!==2)throw Error('3D 전시관 '+why+': 원본 코드가 바뀌었습니다');return s.replace(a,()=>b)}
const STORE=`// 고객 홈페이지용 데이터 창구. 매물은 편집 화면에서 고친 목록에서 오고, 상담 신청은 문의함으로 간다.
const gp = globalThis.$gp, n = v => Number(v) || 0
export const fileUrl = f => f?.url || ''
export async function openStore() {
  const { SHOP, CARS, STAFF, accent } = globalThis.GP_DEALER, now = Date.now()
  const staff = STAFF.map((s, i) => ({ id: 's' + i, name: s[0], no: s[1], phone: s[2] })), who = v => staff.find(s => s.name === v)?.id || ''
  const cars = CARS.map((c, i) => ({ ...c, id: 'c' + (i + 1), created: now - i * 864e5, staff: who(c.staff), sample: false, noOption: !c.options?.length, status: Object.entries({ '판매중': 'sale', '예약중': 'hold', '판매완료': 'sold', '숨김': 'hidden' }).find(x => x[0] === c.status)?.[1] || 'sale',
    photos: (c.photos || []).filter(p => p.pic).map(p => ({ url: p.pic, render: !gp.own(p.pic) })), report: c.report ? { url: c.report, name: '성능·상태점검기록부' } : null, fees: { broker: n(c.broker), agency: n(c.agency), manage: n(c.manage), insure: n(c.insure) },
    show: { on: !!c.hall, order: i, model: c.model3d, paint: n(c.paint), finish: 'gloss', wall: c.wall, name: c.wname } }))
  const shop = { id: 'main', ...SHOP, accent: accent(), kakao: gp.info.kakao || '', ceo: '', bizno: '', staff }
  return { mode: 'site', canEdit: false, watch(k, f) { f(k === 'shop' ? [shop] : k === 'cars' ? cars : []); return () => {} },
    async save(k, id, d) { await gp.send({ name: d.name, phone: d.phone, message: '[' + d.car + '] ' + (d.msg || '상담 신청') }) } }
}
`
export function modules(){
 const f={'store.js':STORE,'schema.js':read('js/schema.js'),'app.js':read('js/app.js'),'shop.js':read('js/shop.js'),'hall.js':read('js/hall.js')}
 for(const x of ['car','env','letters','world'])f[x+'.js']=read('src/'+x+'.js')
 f['app.js']=swap(f['app.js'],"import { openStore, demoStore } from './store.js'\nimport { DEMO } from './config.js'\nimport { TYPES, compose } from './presets.js'\n","import { openStore } from './store.js'\nconst DEMO = false, TYPES = [], compose = null, demoStore = null\n",'데이터')
 f['app.js']=swap(f['app.js'],"import * as admin from './admin.js'\n","const admin = { setup() {}, render() {}, refresh() {} }\n",'관리 화면')
 f['app.js']=swap(f['app.js'],"catch { out.textContent = `보내지 못했습니다. ${app.shop.phone || '매장'}로 전화해 주세요.` }","catch (x) { out.textContent = x.message }",'신청 안내')
 f['app.js']=swap(f['app.js'],"a === 'admin' ? 'admin' : 'home'","'home'",'관리 주소').replace("for (const id of ['home', 'detail', 'admin'])","for (const id of ['home', 'detail'])").replace("$('#toAdmin').hidden = !app.store.canEdit; ","")
 f['shop.js']=swap(f['shop.js'],'상담이 끝나면 지웁니다.','90일 뒤 지워집니다.','개인정보 안내')
 f['hall.js']=f['hall.js'].replaceAll("'../src/","'./");f['hall.js']=swap(f['hall.js'],"const m = new Image(); ","const m = new Image(); m.crossOrigin = 'anonymous'; ",'사진 걸기')
 f['car.js']=swap(f['car.js'],"export const DIR = 'cars/'","export const DIR = new URL('/dealer/cars/', import.meta.url).href",'차량 주소')
 const v=createHash('sha256').update(JSON.stringify(f)).digest('hex').slice(0,10);return {dir:'showroom-'+v,files:f}
}
const label=Object.fromEntries(Object.entries(STATUS))
export const opts={model3d:MODELS.map(m=>[m.id,m.name]),paint:PAINTS.map((p,i)=>[String(i),p[0]]),body:BODIES.map(x=>[x,x]),fuel:FUELS.map(x=>[x,x]),gear:GEARS.map(x=>[x,x]),status:Object.values(label).map(x=>[x,x]),deal:['직접매도','매매알선'].map(x=>[x,x])}
export function html(){
 const {cars,shop:[shop]}=compose('both'),{dir}=modules(),STAFF=[['담당 1','000-101','010-0000-0001'],['담당 2','000-102','010-0000-0002']]
 const CARS=cars.map((c,i)=>({maker:c.maker,model:c.model,grade:c.grade,price:c.price,year:c.year,month:c.month,km:c.km,cc:Number(c.cc)||0,fuel:c.fuel,gear:c.gear,body:c.body,color:c.color,accident:c.accident,options:c.options,note:c.note,photos:c.photos.map(p=>({pic:'/dealer/'+p.url}) /* 칸 이름을 src 로 쓰면 올린 사진 한 장으로 읽힌다 */),status:label[c.status],hall:c.show.on,model3d:c.show.model,paint:String(c.show.paint),wall:c.show.wall,wname:c.show.name,
  plate:'00가 '+String(i+1).padStart(4,'0'),offer:'제0000-'+String(i+1).padStart(4,'0')+'호',seizure:c.seizure,mortgage:c.mortgage,report:'/dealer/img/report.svg',reportDate:'2026-12-01',deal:c.deal,owner:'',staff:STAFF[i%2][0],broker:c.fees.broker,agency:c.fees.agency,manage:c.fees.manage,insure:c.fees.insure}))
 const SHOP={name:'구조픽 모터스',sign:'GUJOPICK',line:shop.line,intro:shop.intro,phone:'02-000-0000',address:shop.address,hours:shop.hours,union:'○○매매사업조합',unionPhone:'02-000-0001'}
 let h=read('index.html');const cut=(a,b,w)=>{h=swap(h,a,b,w)}
 cut('<a href="#/admin" id="toAdmin" hidden>관리</a>','','관리 단추');cut('<main id="admin" class="page" hidden></main>\n','','관리 화면')
 cut('<p class="mark" id="mark" hidden>가격, 차량 번호, 점검기록부는 모두 예시입니다. 사진은 3D로 만든 이미지이고, 실제 매장에서는 실차 사진이 들어갈 자리입니다.</p>','<p id="mark" hidden></p>','예시 안내')
 cut('<div id="demo" hidden><p>어떤 매장인가요?</p><div id="types" role="group" aria-label="매장 유형"></div></div>','<div id="demo" hidden><div id="types"></div></div>','유형 고르기')
 cut('<link rel="stylesheet" href="css/dealer.css">','<link rel="stylesheet" href="/dealer/css/dealer.css">\n<style>:root{--ac:'+shop.accent+'}</style>','색')
 cut('src="vendor/three-kit.r186.js"','src="/dealer/vendor/three-kit.r186.js"','3D 도구')
 cut('<script type="module" src="js/app.js"></script>','<script type="module">\nconst SHOP='+JSON.stringify(SHOP)+';\nconst STAFF='+JSON.stringify(STAFF)+';\nconst CARS='+JSON.stringify(CARS)+';\nconst first=getComputedStyle(document.documentElement).getPropertyValue("--ac").trim();\nglobalThis.GP_DEALER={SHOP,CARS,STAFF,accent:()=>first};\n</script>\n<script type="module" src="/originals/'+dir+'/app.js"></script>','실행')
 return h
}
