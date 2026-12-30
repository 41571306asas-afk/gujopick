// 배포할 때 웹플랫폼 화면을 공개 폴더에 놓는다. build.mjs 가 부른다.
// 화면 코드는 판마다 다른 폴더(커밋 번호)에 두어 오래 저장해도 옛 화면과 섞이지 않는다. 번호를 모를 때를 위해 dev 에도 한 벌 둔다.
import {feeText} from '../shop/fees.mjs'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
import {demo,pack,small,cssOf} from './demo.mjs'
import {KINDS} from './app/kinds.js'
import {shape,cleanCustom} from './app/core.js'
const here=path.dirname(fileURLToPath(import.meta.url))
export function place(root='public'){
 for(const v of new Set([(process.env.VERCEL_GIT_COMMIT_SHA||'dev').slice(0,12),'dev'])){const to=root+'/hub-app/'+v;fs.rmSync(to,{recursive:true,force:true});fs.mkdirSync(to,{recursive:true});if(small()&&pack(to,{live:true})){fs.writeFileSync(to+'/app.css',cssOf());continue}for(const f of fs.readdirSync(here+'/app'))if(f!=='sw.js')fs.copyFileSync(here+'/app/'+f,to+'/'+f)}
 fs.cpSync(here+'/img',root+'/hub-app/img',{recursive:true});fs.copyFileSync(here+'/app/sw.js',root+'/hub-sw.js')
 fs.mkdirSync(root+'/platform',{recursive:true});fs.writeFileSync(root+'/platform.html',fs.readFileSync(here+'/site/platform.html','utf8').replace('{{fee}}',feeText()));for(const f of ['site.css','site.js'])fs.copyFileSync(here+'/site/'+f,root+'/platform/'+f);fs.cpSync(here+'/site/shots',root+'/platform/shots',{recursive:true})
 demo(root+'/platform/demo',{img:'/hub-app/',at:'/platform/demo/',title:'웹플랫폼 견본 | 구조픽'})
}
export function installHub(root='public'){
 place(root)
 // 편집 기능이 빠지지 않았는지: 여섯 가지 모두 이름, 색, 로고, 문구, 분야, 질문, 지역을 바꿀 수 있어야 한다
 for(const K of Object.values(KINDS)){const u=cleanCustom({name:'새이름',color:'#112233',line:'첫 문구',fields:[{id:'zz',n:'새 분야',mine:true}],faq:[['질문','답']],regions:['서울 중구'],form:K.form}),S=shape(K,u);if(S.name!=='새이름'||S.color!=='#112233'||!S.fields.some(f=>f.n==='새 분야')||S.faq[0][0]!=='질문'||S.regions.length!==1||!K.price&&K.price!==undefined)throw Error('꾸미기가 되지 않는 플랫폼: '+K.id)}
 execFileSync(process.execPath,['--no-warnings',here+'/test.mjs'],{env:{PATH:process.env.PATH},stdio:'inherit'})
 console.log('PASS 웹플랫폼 '+Object.keys(KINDS).length+'종')
}
