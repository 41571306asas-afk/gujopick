// 원본 견본 자동 구성 규칙 모음. 견본 묶음을 읽을 때 함께 붙는다.
import fs from 'node:fs'
import a from './lists-a.mjs'
import p from './lists-p.mjs'
import w from './lists-w.mjs'
import c from './lists-c.mjs'
import s from './lists-s.mjs'
import m from './lists-m.mjs'
const TEXT=JSON.parse(fs.readFileSync(new URL('./text.json',import.meta.url),'utf8')),LISTS={...a,...p,...w,...c,...s,...m}
const NATIVE={bakery:['bakery'],bar:['bar'],cafe:['cafe'],car:['usedcar'],company:['company'],gym:['gym'],hair:['hair'],nail:['nail'],pilates:['pilates'],restaurant:['korean']}
// 카드 값으로 만들어지는 문구의 틀. d 는 금액 표기, d1 은 숙박 단위가 없는 업종에서만 쓴다.
const D={'{{price#}}원':'{{price₩}}','{{weekday#}}원':'{{weekday₩}}','{{weekend#}}원':'{{weekend₩}}','{{c0#}}원 / 1회':'{{c0₩}}','+{{c0#}}원':'{{c0₩}}','{{label}} 한 병':'{{label}}','{{label}} 14시':'{{label}}','{{name}} 竹軒':'{{name}}','{{name}} 蓮堂':'{{name}}','{{name}} 松齋':'{{name}}'}
const D1={'{{c0#}}원 / 1박':'{{c0₩}}','1박 {{price#}}원':'{{price₩}}','{{price#}}원~':'{{price₩}}','{{base}}명 / {{max}}명':'전화 · 온라인','기준 {{base}}명':'상담 가능','{{base}}인 / {{max}}인':'상담 후','{{name}} — 기준 {{base}}인':'{{name}}','{{name}} — {{price#}}원 / 1박 ({{base}}인 기준)':'{{name}} · {{price₩}}','{{base}}인':'상담 후','{{price#}}원 / 1박 · {{base}}인 기준':'{{price₩}}','{{name}} — 주중 {{price#}}원 / 기준 {{base}}인':'{{name}} · {{price₩}}','{{base}}인 · 최대 {{max}}인':'전화 · 온라인'}
export function rules(id,tpl){
 const L=LISTS[id];if(!L)return null
 const own={...TEXT['$'+id],...L.v1},v={};for(const s of Object.values(tpl.t)){const k=s.v.trim(),x=own[k]??TEXT[k];if(x!==undefined)v[k]=x}
 return {native:L.native||(NATIVE[id]?{packs:NATIVE[id]}:null),v,d:D,d1:D1,...L}
}
