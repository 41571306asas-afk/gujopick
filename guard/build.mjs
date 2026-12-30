// 배포의 맨 마지막 단계. 공개 폴더에 나가는 화면 코드에서 설명과 줄바꿈을 지우고, 견본에 출처 표시를 넣는다.
// 원본 파일은 건드리지 않는다. 남이 만든 라이브러리는 저작권 표시가 있으므로 그대로 둔다.
import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {tools} from './tools.mjs'
import {isSample,notice,NOTICE} from './list.mjs'
import {seal} from './seal.mjs'
const LIB=/@license|MIT License|Copyright \(c\)|\(c\) \d{4}|SPDX|GreenSock|three\.js|jQuery|sourceMappingURL/i,OURS=/구조픽|gujopick|gujo\.me/i
export const markOf=id=>createHash('sha256').update('gujopick|'+id).digest('hex').slice(0,12)
const walk=(d,out=[])=>{for(const x of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,x.name);if(x.isDirectory())walk(p,out);else out.push(p)}return out}
export function squeeze(code,loader,T){return T.transformSync(code,{loader,minifyWhitespace:true,legalComments:'none',charset:'utf8',target:'esnext'}).code}
// 견본 HTML. 스크립트와 스타일 안의 설명을 지우고 HTML 설명도 지운다
export function page(html,T){
 const keep=[],hold=s=>{keep.push(s);return '\u0001'+(keep.length-1)+'\u0002'}
 let h=html.replace(/<(script|style)\b([^>]*)>([\s\S]*?)<\/\1>/gi,(all,tag,attr,body)=>{
  const t=(/\btype\s*=\s*["']?([^"'\s>]+)/i.exec(attr)||[])[1]||'';if(!body.trim())return hold(all)
  if(/^script$/i.test(tag)&&(t&&!/^(module|text\/javascript|application\/javascript)$/i.test(t)||LIB.test(body)&&!OURS.test(body)))return hold(all)
  try{const c=squeeze(body,/^style$/i.test(tag)?'css':'js',T).trim();if(/<\/(script|style)/i.test(c)||/<!--/.test(c))return hold(all);return hold(`<${tag}${attr}>${c}</${tag}>`)}catch{return hold(all)}
 })
 h=h.replace(/<(textarea|pre)\b[\s\S]*?<\/\1>/gi,hold).replace(/<!--(?!\[if|>|<!\[endif)[\s\S]*?-->/g,'')
 return h.replace(/\u0001(\d+)\u0002/g,(_,n)=>keep[n]).replace(/\u0001(\d+)\u0002/g,(_,n)=>keep[n])
}
export function guard(root='public'){
 const T=tools(),n={js:0,css:0,html:0,kept:0,sealed:0};fs.writeFileSync(root+NOTICE,notice)
 if(!T){if(process.env.VERCEL)throw Error('esbuild 가 없어 화면 코드를 가릴 수 없습니다');return n}
 for(const p of walk(root)){
  const rel=path.relative(root,p).split(path.sep).join('/'),ext=path.extname(p)
  if(ext==='.js'||ext==='.css'){const s=fs.readFileSync(p,'utf8');if(s.length<400||LIB.test(s)&&!OURS.test(s)||s.length/(s.split('\n').length)>600){n.kept++;continue}try{const c=squeeze(s,ext.slice(1),T);if(c.length<s.length){fs.writeFileSync(p,c);n[ext.slice(1)]++}}catch(e){n.kept++;console.warn('그대로 둠',rel,String(e.message).split('\n')[0].slice(0,120))}}
  else if(ext==='.html'&&isSample(rel)&&!rel.startsWith('hub-app/')){const s=fs.readFileSync(p,'utf8');if(!/<\/body>/i.test(s))continue;const id=rel.replace(/\/?index\.html$|\.html$/,''),mark=markOf(id),i=page(s,T),at=i.toLowerCase().lastIndexOf('</body>');fs.writeFileSync(p,i.slice(0,at)+`<script data-g="${mark}">${seal(id,mark)}</script>`+i.slice(at));n.html++;n.sealed++}
 }
 console.log(`PASS 베끼기 막기: 스크립트 ${n.js}, 스타일 ${n.css}, 견본 ${n.sealed}, 그대로 둔 파일 ${n.kept}`);return n
}
