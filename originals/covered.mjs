// 갤러리에 올라간 견본은 모두 고객이 직접 고칠 수 있어야 한다. 하나라도 빠지면 사이트 빌드를 멈춘다.
import fs from 'node:fs'
import {originals,original} from '../studio/site/originals.mjs'
import {latest} from '../templates/registry.mjs'
// /sites/ 견본은 갤러리 이름이 업종-견본(phone-gauge)이고 편집기 이름은 뒤쪽(gauge)이다.
export const editorId=s=>/^\/sites\//.test(s.src||s.url||'')?s.id.split('-')[1]:s.id
export function covered(samples,pub='public'){
 const ready=new Set([...Object.keys(latest),...originals().map(o=>o.id)]),miss=samples.filter(s=>!ready.has(editorId(s))).map(s=>s.id+' ('+s.name+')')
 if(miss.length)throw Error('편집 기능이 없는 견본이 있습니다: '+miss.join(', ')+'\noriginals/config.mjs 에 견본을 한 줄 추가하고  node originals/pack.mjs  를 실행하세요. (새 구조 견본은 templates/ 에 등록)')
 // 편집 묶음이 부르는 파일이 사이트에 실제로 있는지
 const lost=new Set();for(const {id} of originals()){const t=JSON.stringify(original(id));for(const m of t.matchAll(/(?<=[\\"'(= ,])\/(?:assets|originals|dealer|wear|bike|stay|samples|pension|velora)\/[\w./-]+\.(?:webp|jpe?g|png|svg|mp4|js|css|glb|woff2|ttf)|(?<=[\\"'(= ,])\/(?:forge|g63)[\w.-]+\.(?:webp|mp4|jpg)/g))if(!fs.existsSync(pub+m[0]))lost.add(id+' '+m[0])}
 if(lost.size)throw Error('편집 견본이 쓰는 파일이 없습니다: '+[...lost].slice(0,12).join(', ')+(lost.size>12?' 등 '+lost.size+'개':''))
 return samples.length
}
