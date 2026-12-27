// 원본 견본 자동 구성 규칙 모음. 견본 묶음을 읽을 때 함께 붙는다.
import fs from 'node:fs'
import a from './lists-a.mjs'
import p from './lists-p.mjs'
import w from './lists-w.mjs'
import c from './lists-c.mjs'
const TEXT=JSON.parse(fs.readFileSync(new URL('./text.json',import.meta.url),'utf8')),LISTS={...a,...p,...w,...c}
const NATIVE={bakery:['bakery'],bar:['bar'],cafe:['cafe'],car:['usedcar'],company:['company'],gym:['gym'],hair:['hair'],nail:['nail'],pilates:['pilates'],restaurant:['korean']}
export function rules(id,tpl){
 const L=LISTS[id];if(!L)return null
 const own={...TEXT['$'+id],...L.v1},v={};for(const s of Object.values(tpl.t)){const k=s.v.trim(),x=own[k]??TEXT[k];if(x!==undefined)v[k]=x}
 return {native:L.native||(NATIVE[id]?{packs:NATIVE[id]}:null),v,...L}
}
