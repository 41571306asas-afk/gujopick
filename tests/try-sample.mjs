// 갤러리의 모든 견본을 로그인 없이 바로 고쳐 볼 수 있는지 확인한다.
import assert from 'node:assert/strict'
import {SAMPLES} from '../studio/showcase.mjs'
import {originals,original} from '../studio/site/originals.mjs'
import {packages,latest} from '../templates/registry.mjs'
import {tryDoc,homeOf,ownInfo,sampleInfo} from '../studio/site/try.mjs'
import {fit,isOrig} from '../studio/site/orig-model.mjs'
import {normalize} from '../studio/site/model.mjs'
import {FACE} from '../studio/site/photos.mjs'
const orig=new Set(originals().map(o=>o.id)),editor=id=>orig.has(id)||latest[id]?id:id.split('-')[1]
let n=0
for(const s of SAMPLES){
 const id=editor(s),pkg=orig.has(id)?original(id):packages[id+'@'+latest[id]];assert(pkg,s);assert(homeOf(id),'try.mjs 의 HOME 에 '+id+' 업종을 적어 주세요.')
 const doc=tryDoc(pkg);assert.equal(doc.tpl.id,id);assert(!doc.auto,'견본 글이 업종 글로 바뀌었습니다: '+id)
 const again=isOrig(doc)?fit(normalize(doc),pkg):normalize(doc);assert.deepEqual(again,normalize(doc),id) // 저장해도 값이 달라지지 않는다
 if(isOrig(doc))assert(!FACE.test(JSON.stringify([doc.i,doc.l])),'출처를 모르는 인물 사진이 남았습니다: '+id)
 assert.deepEqual(ownInfo(sampleInfo(pkg),pkg),{},id);assert.deepEqual(ownInfo({...sampleInfo(pkg),shop:'새 가게'},pkg),{shop:'새 가게'});n++
}
assert.equal(n,SAMPLES.length);console.log('PASS 바로 고쳐 볼 수 있는 견본 '+n+'종')
