import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
const read=p=>fs.readFileSync(p,'utf8'),write=(p,v)=>fs.writeFileSync(p,v);
for(let i=1;i<=6;i++)execFileSync('tar',['xf','media'+i+'.tar','-C','public']);
let file='public/assets/index-vf1xhrg0.js';
let code=read(file).replace('var X=dm();','var X=window.connectGujopick(()=>Tt, (plan,count)=>J8(plan,count));')
.replace(/wH="https:\/\/muse.ai[^"]+",gR="[^"]+"/,'wH="/order.html#/homepage",gR="/#/photo"')
.replace('h||p?s("a",{href:"#/mypage"','B?s("p",{className:"mt-6",children:"접수번호 "+B}):h||p?s("a",{href:"#/mypage"')
.replace('pe.linked||c?s("a",{href:"#/photo/jobs"','pe.id?null:pe.linked||c?s("a",{href:"#/photo/jobs"');
if(code.includes('var X=dm();')||!code.includes('window.connectGujopick'))throw Error('Missing site adapter');
write(file,code);
if(!fs.existsSync('public/order.html'))fs.copyFileSync('public/index.html','public/order.html');
fs.copyFileSync('main.html','public/index.html');
let app=read('public/app.js');
let answer=app.slice(app.indexOf('const answer=q=>'),app.indexOf('const send=q=>',app.indexOf('정확한 상담은 신청 폼')));
write('public/connect.js',read('connect.js')+'\nfunction consult(q){const SERVICES=[];'+answer+';return answer(q).text}');
app=app.replace(/ if\(notifyStatus!=="sent"\)\{[\s\S]*?(?= const code=Math.random)/,' if(notifyStatus!=="sent"){sessionStorage.removeItem(dupKey);return null}\n')
.replace('if(prev)return','if(prev?.notifyStatus==="sent")return')
.replace('const chosen=new Set($$(".fOpt:checked")','if(!res){err.textContent="메일 발송을 확인할 수 없습니다. 입력 내용을 확인하고 다시 시도해 주세요.";return}\n  const chosen=new Set($$(".fOpt:checked")')
.replace('$("#pResult").innerHTML=', 'if(!res){$("#pErr").textContent="전송 실패. 다시 시도해 주세요.";e.target.querySelector("button[type=submit]").disabled=false;return}$("#pResult").innerHTML=')
.replace('if(seg.length===0)return viewHome();','if(seg.length===0)return location.replace("/");');
write('public/app.js',app);
for(const p of ['app.js','connect.js','assets/index-vf1xhrg0.js'])execFileSync('node',['--check','public/'+p]);
