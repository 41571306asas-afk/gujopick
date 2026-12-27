// 견본 편집 묶음 만들기.  node originals/pack.mjs          모든 견본의 묶음을 다시 만들어 originals/dist 에 저장
//                       node originals/pack.mjs --check  저장된 묶음이 원본과 맞는지 확인 (빌드에서 실행, 어긋나면 빌드 중단)
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import C from './config.mjs'
import {build} from './lib/build.mjs'
import {bundle} from './lib/bundle.mjs'
export const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')
export function packAll(root=ROOT){
 const ids=Object.keys(C).filter(k=>k[0]!=='$'),out={},files={}
 const o=bundle(C,root,ids.filter(k=>C[k].bundle));Object.assign(out,o.out);files[o.file]=o.code
 for(const id of ids)if(!C[id].bundle){out[id]=build(id,C[id],root);const m=C[id].files?.();if(m)for(const [f,s] of Object.entries(m.files))files[m.dir+'/'+f]=s}
 return {out:Object.fromEntries(ids.map(k=>[k,out[k]])),files}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const dist=path.join(ROOT,'originals/dist'),stat=path.join(ROOT,'originals/static'),{out,files}=packAll(),check=process.argv.includes('--check'),bad=[]
 if(!check){fs.rmSync(dist,{recursive:true,force:true});fs.mkdirSync(dist,{recursive:true});fs.mkdirSync(stat,{recursive:true});} // originals/static 의 옛 파일은 지우지 않는다. 이미 게시한 고객 화면이 만들 때의 파일을 계속 쓴다.
 for(const [f,s] of Object.entries(files)){const p=path.join(stat,f);if(check){if(!fs.existsSync(p))bad.push(f)}else{fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,s)}}
 out._index=Object.values(out).map(p=>({id:p.id,title:p.title,category:p.category,summary:p.summary,version:p.version,thumbs:C[p.id].thumb?{pc:C[p.id].thumb}:{pc:'/originals/thumbs/'+p.id+'.webp',mobile:'/originals/thumbs/'+p.id+'-m.webp'}}))
 for(const [id,p] of Object.entries(out)){const f=path.join(dist,id+'.json'),s=JSON.stringify(p);if(check){if(!fs.existsSync(f)||fs.readFileSync(f,'utf8')!==s)bad.push(id)}else fs.writeFileSync(f,s)}
 if(bad.length){console.error('편집 묶음이 원본과 다릅니다: '+bad.join(', ')+'\n견본을 고쳤거나 새로 등록했다면  node originals/pack.mjs  를 실행하고 originals/ 의 바뀐 파일을 함께 올려 주세요.');process.exit(1)}
 console.log((check?'PASS ':'저장 ')+'편집 묶음 '+(Object.keys(out).length-1)+'종')
}
