// 구조픽 ME 배너: 고르는 창 스크립트가 붙어 있고, 고른 곳으로 보낸다
import assert from 'node:assert/strict'
import fs from 'node:fs'
import handler from '../api/account.js'
const go=async query=>{const h={};let code;const res={setHeader:(k,v)=>{h[k]=v},getHeader:k=>h[k],status(n){code=n;return this},end(){return this},json(){return this}};await handler({method:'GET',query,headers:{'user-agent':'test bot',host:'gujo.me'}},res);return [code,h.Location]}
assert.deepEqual(await go({mevia:'baro',src:'profile'}),[302,'/me/editor?start=1'])
assert.deepEqual(await go({mevia:'baro',src:'dm'}),[302,'/me/editor?start=1'])
assert.deepEqual(await go({mevia:'baro',src:'profile',to:'pick'}),[302,'/'])
assert.deepEqual(await go({mevia:'baro',src:'profile',to:'https://evil.example'}),[302,'/me/editor?start=1'])
assert.equal(fs.readFileSync('me.html','utf8').split('/gp-pick.js?v=1').length,2)
console.log('구조픽 ME 배너: 구조픽 ME와 구조픽 고르기 확인')
