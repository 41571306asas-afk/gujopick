// 원본 견본 편집 묶음 읽기. 고객이 만든 홈페이지는 만들 때의 묶음을 저장소에 함께 보관해, 견본을 나중에 고쳐도 바뀌지 않는다.
import fs from 'node:fs'
import path from 'node:path'
import {read,change} from '../database.mjs'
import {digest} from '../workflow.mjs'
import {rules} from '../../originals/auto/index.mjs'
const DIR=path.join(process.cwd(),'originals/dist');let list
const file=id=>/^[a-z][a-z0-9-]{1,39}$/.test(id)&&fs.existsSync(path.join(DIR,id+'.json'))?path.join(DIR,id+'.json'):null
const cache=new Map()
export function original(id){if(!cache.has(id)){const f=file(id),t=f?{kind:'orig',...JSON.parse(fs.readFileSync(f,'utf8'))}:null;if(t)t.auto=rules(id,t);cache.set(id,t)}return cache.get(id)}
// 목록에서 내린 견본. 이미 이 견본으로 만든 고객 홈페이지는 계속 열리고 고칠 수 있어야 하므로 묶음 파일은 지우지 않는다.
export const retired=new Set(['supercar-device','voids'])
export function originals(){return list??=fs.existsSync(DIR)?JSON.parse(fs.readFileSync(path.join(DIR,'_index.json'),'utf8')).filter(m=>!retired.has(m.id)):[]}
const key=(id,v)=>'doc-'+digest('orig|'+id+'@'+v)
export async function pinned(id,version){const o=original(id);if(o?.version===version)return o;const v=(await read(key(id,version))).value;return v?.id===id?v:null}
export async function pin(tpl){const k=key(tpl.id,tpl.version);if(!(await read(k)).value)await change(v=>({value:v||tpl}),k)}
