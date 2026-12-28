import assert from 'node:assert/strict'
import {detect,parse} from '../sales/source.mjs'
const pc='Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140',ph='Mozilla/5.0 (iPhone; CPU iPhone OS 20_0 like Mac OS X) Mobile/15E148 '
const is=(h,tag,source,host='',mobile=false)=>assert.deepEqual(detect(h,tag),{source,host,mobile},JSON.stringify(h))
is({'user-agent':pc},'','direct');is({'user-agent':ph},'m','sms','',true);is({'user-agent':ph+'KAKAOTALK 11.0'},'','kakao','',true)
is({'user-agent':ph+'Instagram 400.0',referer:'https://l.instagram.com/?u=https%3A%2F%2Fgujopick.com'},'','instagram','l.instagram.com',true)
is({'user-agent':pc,referer:'https://m.blog.naver.com/shop/223?memo=secret'},'','blog','blog.naver.com');is({'user-agent':pc,referer:'https://cafe.naver.com/a'},'','cafe','cafe.naver.com')
is({'user-agent':pc,referer:'https://search.naver.com/search.naver?query=010-1234-5678'},'','naver','search.naver.com');is({'user-agent':pc,referer:'https://www.google.co.kr/'},'','google','google.co.kr')
is({'user-agent':pc,referer:'https://www.example.org/page'},'','web','example.org');is({'user-agent':pc,referer:'https://gujopick.com/x'},'','direct');is({'user-agent':pc,referer:'https://gujo.me/x'},'','direct');is({'user-agent':pc,referer:'이상한 값'},'','direct')
is({'user-agent':ph+'Android',referer:'android-app://com.google.android.gm/'},'','email','com.google.android.gm',true);is({'user-agent':pc,referer:'https://notnaver.com/'},'','web','notnaver.com');is({'user-agent':pc,referer:'https://cafe.naver.com/a'},'k','kakao','cafe.naver.com')
assert.deepEqual(parse('ABCD2345-K'),{code:'abcd2345',tag:'k'});assert.deepEqual(parse('abcd2345-z'),{code:'abcd2345',tag:''});assert.equal(parse('abcd2345-kk'),null);assert.equal(parse('abcd234'),null);assert.deepEqual(parse('abcd2345'),{code:'abcd2345',tag:''})
console.log('PASS 유입 경로 판별')
