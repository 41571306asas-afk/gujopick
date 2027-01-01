// 구조픽이 발급한 아이디(baro)로도 로그인된다. 이메일 로그인과 가입은 그대로다
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {serviceCors,sameOrOfficial} from '../studio/service-domains.mjs'
const make=new Function('account','preview','serviceCors','sameOrOfficial','visitor','LIMITED',fs.readFileSync('api/account.js','utf8').replace(/^import .*$/gm,'').replace('export default async function handler','return async function handler'))
let sent,reply={session:'a'.repeat(64),user:{}}
let who;const handler=make(async(x,f,w)=>{sent=x;who=w;return {ok:!reply.error,status:200,d:{...reply}}},false,serviceCors,sameOrOfficial,async()=>({ip:'1.2.3.4',headers:{Authorization:'Bearer t'}}),new Set(['login','register']))
const call=async(op,p)=>{sent=null;const res={code:200,headers:{},setHeader(k,v){this.headers[k]=v},getHeader(k){return this.headers[k]},status(n){this.code=n;return this},json(d){this.data=d;return this},end(){return this}};await handler({method:'POST',headers:{host:'gujo.me',origin:'https://gujo.me','content-type':'application/json'},body:{op,p}},res);return res}
for(const [typed,want] of [['baro','baro@gujo.me'],[' BARO ','baro@gujo.me'],['바로수출','바로수출@gujo.me'],['baro@gujo.me','baro@gujo.me'],['Kim@Naver.com','Kim@Naver.com'],['a','a'],['두 단어','두 단어'],['x@','x@'],['','']]){await call('login',{email:typed,password:'12345678'});assert.equal(sent.p.email,want,typed);assert.equal(sent.p.password,'12345678');assert.equal(who.ip,'1.2.3.4')} // 로그인 횟수는 손님 주소로 센다
await call('getViewerAccess',{});assert.equal(who,null)
await call('register',{email:'baro',password:'12345678',name:'x'});assert.equal(sent.p.email,'baro') // 가입은 이메일만
for(const p of [{},{email:null},{email:7}])await call('login',p)
reply={error:'이메일과 비밀번호를 확인해 주세요.'}
assert.equal((await call('login',{email:'baro',password:'x'})).data.error,'아이디와 비밀번호를 확인해 주세요.')
assert.equal((await call('login',{email:'a@b.co',password:'x'})).data.error,'이메일과 비밀번호를 확인해 주세요.')
// 로그인 화면: 로그인은 아이디를 받고, 가입은 이메일만 받는다
const b=fs.readFileSync('build.mjs','utf8'),src=b.slice(b.indexOf('function StepJoin('),b.indexOf('const JOIN_CSS='))
for(const [login,typed,moves] of [[true,'baro',true],[true,'바로수출',true],[true,'a@b.co',true],[true,'두 단어',false],[true,'',false],[false,'baro',false],[false,'a@b.co',true]]){
 let to=null,said='';const n=(t,p)=>({t,p}),Step=new Function('y','s','n','JOIN_CSS',src+';return StepJoin')(v=>[v,x=>{if(typeof x==='number')to=x}],n,n,'')
 const form=Step({login,fields:[[typed,()=>{}],['',()=>{}],['',()=>{}],['',()=>{}],['',()=>{}]],report:t=>{said=t},finish(){}})
 form.p.onSubmit({preventDefault(){},currentTarget:{elements:{namedItem:()=>({})}}});assert.equal(to===1,moves,login+typed+said)
}
console.log('PASS 아이디 로그인')
