// 구조픽이 돈을 받는 계좌. 처음 값은 운영 저장소의 bank 줄(읽기 전용)이고, 대표가 판매 정산 화면에서 바꾸면 새 값을 쓴다.
import {read,change,preview} from './database.mjs'
import {check,digest} from './workflow.mjs'
const KEY='doc-'+digest('company-bank|all'),first=async()=>preview?{account:'351-****-****-73',bank:'농협',holder:'전자마켓'}:(await read('bank')).value
export async function companyBank(){const v=(await read(KEY).catch(()=>({value:null}))).value;return v?.account?{bank:v.bank,account:v.account,holder:v.holder}:first()}
const mask=c=>c?.account?{bank:c.bank,holder:c.holder,no:/\*/.test(c.account)?c.account:'*'.repeat(Math.max(0,c.account.replace(/\D/g,'').length-4))+c.account.replace(/\D/g,'').slice(-4)}:null
export async function bankView(){const v=(await read(KEY)).value;return {now:mask(await companyBank()),log:(v?.log||[]).slice(0,10)}}
export async function setBank(b,who){
 const t=(v,n)=>String(v??'').replace(/[\u0000-\u001f\u007f<>]/g,'').trim().slice(0,n),bank=t(b.bank,20),holder=t(b.holder,30),account=t(b.account,30).replace(/[^\d-]/g,'')
 check(bank&&holder&&/^\d{8,20}$/.test(account.replace(/-/g,'')),'은행, 계좌번호, 예금주를 확인해 주세요.',400);check(b.again===undefined||t(b.again,30).replace(/\D/g,'')===account.replace(/\D/g,''),'다시 적은 계좌번호가 다릅니다.',400)
 const old=mask(await companyBank());await change(v=>({value:{bank,account,holder,at:new Date().toISOString(),log:[{at:new Date().toISOString(),by:who,from:old?old.bank+' '+old.no:'없음',to:bank+' '+mask({bank,account,holder}).no},...(v?.log||[])].slice(0,30)}}),KEY);return bankView()
}
