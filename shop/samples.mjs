// 견본 보기 화면에서도 주문이 '문의'로 끝나지 않고 결제 화면까지 이어지게 한다. 견본 원본 파일은 그대로 두고 공개 폴더에 나간 사본에만 넣는다.
// 견본에서 여는 결제 화면은 보기용이다. 주문도 결제도 저장하지 않는다.
import fs from 'node:fs'
import {original} from '../studio/site/originals.mjs'
import {SPEC} from '../studio/site/pay-offers.mjs'
import {payFor,tieIn} from '../studio/site/pay-hooks.mjs'
const WEAR={fashion:'mono','wear-hood':'hood','wear-knit':'knit','wear-tailor':'tailor','wear-used':'used','wear-denim':'denim'}
export function installSamples(root='public'){
 const pension=fs.existsSync(root+'/pension')?fs.readdirSync(root+'/pension'):[],file=id=>WEAR[id]?'wear/'+WEAR[id]+'.html':/^pension-/.test(id)?'pension/'+pension.find(f=>f.startsWith(id.slice(8)+'-')):id==='stay'?'stay/index.html':'samples/'+id+'/index.html'
 let n=0;const js=root+'/wear/shop.js',r=tieIn(fs.readFileSync(js,'utf8'),'fashion');if(r.miss.length)throw Error('wear/shop.js 결제 연결 자리 '+r.miss);fs.writeFileSync(js,r.html)
 for(const id of Object.keys(SPEC)){
  const f=root+'/'+file(id);if(!fs.existsSync(f))throw Error('견본 파일이 없습니다: '+f)
  let html=fs.readFileSync(f,'utf8');if(html.includes('$gpPay={'))continue
  const t=original(id),doc={kind:'orig',tpl:{id},info:{},t:{},n:{},l:{},hide:[]},shop=(t.info?.shop||[]).find(x=>/[가-힣]/.test(x))||t.title,pay=payFor(t,doc,null,{demo:1,base:'',shop})
  if(!WEAR[id]){const x=tieIn(html,id);if(x.miss.length)throw Error(id+' 결제 연결 자리 '+x.miss);html=x.html}
  if(!/<\/head>/i.test(html))throw Error(id+' head 없음');fs.writeFileSync(f,html.replace(/<\/head>/i,()=>pay.head()+'</head>'));n++
 }
 console.log('PASS 견본 결제 화면 연결 '+n+'종')
}
