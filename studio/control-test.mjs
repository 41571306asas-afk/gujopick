import {strict as assert} from 'node:assert'
import {randomUUID as uuid} from 'node:crypto'
import {project,dashboard} from './projects.mjs'
import {initial} from './workflow.mjs'
const s=initial(),u={role:'customer',id:'test',email:'test@example.invalid'},a={role:'owner',id:'owner'}
const row=()=>dashboard(s,u,true).rows[0]
const act=(who,action,body={})=>project(s,who,{action,id:row()?.receipt,version:row()?.version,token:uuid(),...body},true)
act(u,'create',{shop:'내 가게',service:'월 관리',consent:true,note:'문의',campaign:'trial'})
act(a,'manage',{cost:2000,manager:'admin',note:'memo'})
act(a,'manage',{cost:3000,manager:'admin',note:'memo2'})
act(a,'restore')
assert.equal(dashboard(s,a,true).rows[0].staff.cost,2000)
act(a,'quote',{price:100000,discount:1000,limit:2,note:'30일'})
act(u,'accept',{signer:'시험 고객',price:99000,consent:true})
act(a,'paid',{price:99000,note:'test'})
act(a,'report',{until:'2027-01-01',note:'검색 유입 12회'})
act(u,'renew')
assert(row().renewal)
act(u,'privacy',{request:'개인정보 정정'})
assert(row().privacy)
assert(!JSON.stringify(row()).includes('memo'))
console.log('PASS promotion, management reports, renewal, privacy request, internal history restore')
