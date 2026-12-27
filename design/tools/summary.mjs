// samples/*.json에서 SAMPLES.md를 만든다.  node design/tools/summary.mjs
import fs from 'node:fs'
const dir=new URL('../samples/',import.meta.url).pathname,all=fs.readdirSync(dir).filter(f=>/^[a-z]/.test(f)).map(f=>JSON.parse(fs.readFileSync(dir+f,'utf8'))).sort((a,b)=>a.no-b.no)
const cell=s=>String(s).replaceAll('|','\\|').replace(/\n/g,' '),engine=d=>d.engine['template-core'].renderer||'연결 없음'
let o=`# 견본 32종 요약\n\n자동 생성 파일. 고치지 말고 \`node design/tools/summary.mjs\`를 실행한다.\n\n| 번호 | id | 이름 | 업종 | 문구 | 사진 | 영상 | 고유 인터랙션 | 지금 엔진 |\n|---|---|---|---|---|---|---|---|---|\n`
for(const d of all)o+=`| ${d.no} | [${d.id}](samples/${d.id}.json) | ${cell(d.name)} | ${cell(d.category)} | ${d.text.filter(t=>t.used!==false).length+(d.fixedText?.length||0)} | ${d.images.length} | ${d.videos.length} | ${d.interactions.map(x=>x.label).join(', ')} | ${engine(d)} |\n`
for(const d of all){
 o+=`\n## ${d.no}. ${d.name}\n\n원본 \`${d.source.file}\`${d.source.data?' · '+d.source.data:''}\n\n`
 const c=Object.entries(d.collections);if(c.length)o+='**고객 목록**\n\n'+c.map(([k,v])=>`- ${v.label} \`${k}\` ${v.count}개${v.columns?': '+v.columns.join(', '):v.fields?': '+Object.keys(v.fields).join(', '):''}${v.hardcoded?' (코드 안 고정)':''}`).join('\n')+'\n\n'
 if(d.rules.length)o+='**계산에 쓰는 값**\n\n'+d.rules.map(r=>`- ${r.name}${r.label?' · '+cell(r.label):''}${r.value!==undefined?': '+JSON.stringify(r.value):''}`).join('\n')+'\n\n'
 const l=d.images.filter(x=>x.replace);if(l.length)o+='**따로 바꾸면 안 되는 사진**\n\n'+[...new Map(l.map(x=>[x.src,x])).values()].map(x=>`- \`${x.src}\` ${x.replace==='set'?'묶음째 교체':'고객 교체 불가'}: ${x.why}`).join('\n')+'\n\n'
 o+='**고유 인터랙션**\n\n'+d.interactions.map(x=>`- **${x.label}**: ${x.does}${x.needs.length?' 필요한 데이터: '+x.needs.join(' / ')+'.':''}${x.limits?' '+x.limits:''}`).join('\n')+'\n'
}
fs.writeFileSync(new URL('../SAMPLES.md',import.meta.url).pathname,o);console.log('SAMPLES.md',all.length)
