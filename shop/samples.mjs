// 견본 보기 화면에서도 주문이 '문의'로 끝나지 않고 결제 화면까지 이어지게 한다. 견본 원본 파일은 그대로 두고 공개 폴더에 나간 사본에만 넣는다.
// 견본에서 여는 결제 화면은 보기용이다. 주문도 결제도 저장하지 않는다.
import fs from 'node:fs'
import {original,originals} from '../studio/site/originals.mjs'
import {SPEC,ASK} from '../studio/site/pay-offers.mjs'
import {payFor,tieIn} from '../studio/site/pay-hooks.mjs'
import {memBar} from '../studio/site/member-bar.mjs'
import {sellDemo} from './mall-demo.mjs'
const WEAR={fashion:'mono','wear-hood':'hood','wear-knit':'knit','wear-tailor':'tailor','wear-used':'used','wear-denim':'denim'}
// 금액이 있는 디자인은 모두 공통 결제 화면(/buy.html)에 잇거나, 문의로 받는 까닭을 적어야 한다
const priced=t=>Object.values(t.l).some(L=>L.f.some(f=>f[2]?.t==='num'&&(/값|가격|금액|비용|요금|수업료/.test(f[1])||f[2].unit==='원')))
export function everyPriced(){
 const left=originals().filter(m=>!SPEC[m.id]&&!ASK[m.id]&&priced(original(m.id))).map(m=>m.id)
 if(left.length)throw Error('금액이 있는데 결제에 잇지 않은 디자인: '+left.join(', ')+'\nshop/README.md 의 "새 디자인을 등록할 때"를 따라 SPEC 과 HOOK 에 넣거나, 문의로 받는 디자인이면 pay-offers.mjs 의 ASK 에 까닭을 적어 주세요.')
}
export function installSamples(root='public'){
 everyPriced()
 const pension=fs.existsSync(root+'/pension')?fs.readdirSync(root+'/pension'):[],file=id=>WEAR[id]?'wear/'+WEAR[id]+'.html':/^pension-/.test(id)?'pension/'+pension.find(f=>f.startsWith(id.slice(8)+'-')):id==='stay'?'stay/index.html':'samples/'+id+'/index.html'
 let n=0;const js=root+'/wear/shop.js',r=tieIn(fs.readFileSync(js,'utf8'),'fashion');if(r.miss.length)throw Error('wear/shop.js 결제 연결 자리 '+r.miss);fs.writeFileSync(js,r.html)
 for(const id of Object.keys(SPEC)){
  const f=root+'/'+file(id);if(!fs.existsSync(f))throw Error('견본 파일이 없습니다: '+f)
  let html=fs.readFileSync(f,'utf8');if(html.includes('$gpPay={'))continue
  const t=original(id),doc={kind:'orig',tpl:{id},info:{},t:{},n:{},l:{},hide:[]},shop=(t.info?.shop||[]).find(x=>/[가-힣]/.test(x))||t.title,pay=payFor(t,doc,null,{demo:1,base:'',shop})
  if(!WEAR[id]){const x=tieIn(html,id);if(x.miss.length)throw Error(id+' 결제 연결 자리 '+x.miss);html=x.html}
  if(!/<\/head>/i.test(html))throw Error(id+' head 없음');fs.writeFileSync(f,html.replace(/<\/head>/i,()=>pay.head()+'</head>'));n++
 }
 // 금액을 문의로 받던 디자인: 예약금, 수강료, 이용권 결제 단추를 띄워 보인다
 for(const id of Object.keys(ASK)){const s=sellDemo(id),f=root+'/samples/'+id+'/index.html';if(!s||!fs.existsSync(f))continue;const html=fs.readFileSync(f,'utf8');if(html.includes('gp-mem'))continue;fs.writeFileSync(f,html.replace(/<\/body>/i,()=>memBar('sample-'+id,'','',{mem:false,sell:s})+'</body>'));n++}
 console.log('PASS 견본 결제 화면 연결 '+n+'종')
}
