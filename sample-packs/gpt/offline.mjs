// Package the tested previews into a portable local file. No external dependencies.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
const root=process.argv[2],out=process.argv[3]
const dir=path.join(root,'preview')
const rows=JSON.parse(fs.readFileSync(path.join(root,'catalog.json')))
const data=(file,type)=>'data:image/'+type+';base64,'+fs.readFileSync(path.join(dir,file)).toString('base64')
const encoded=Object.fromEntries(rows.map(({id,preview})=>[id,fs.readFileSync(path.join(dir,preview)).toString('base64')]))
const images=Object.fromEntries(fs.readdirSync(path.join(dir,'media')).map(f=>[f,data('media/'+f,'webp')]))
let index=fs.readFileSync(path.join(dir,'index.html'),'utf8')
for(const {id,preview} of rows){
 assert(index.includes(id+'/pc.jpg'))
 index=index.replace('href="'+preview+'"','href="#'+id+'"').replace(id+'/pc.jpg',data(id+'/pc.jpg','jpeg'))
}
fs.writeFileSync(out,index+`<style>body:has(dialog[open]){overflow:hidden}dialog{position:fixed;inset:0;max-width:none;max-height:none;width:100%;height:100%;padding:0;border:0}dialog nav{height:46px;background:#10241c;color:white;display:flex;align-items:center;justify-content:space-between;padding-inline:10px;font-size:14px}button{background:none;color:inherit;border:0;cursor:pointer;font:inherit;padding:8px}iframe{border:0;width:100%;height:calc(100% - 46px);display:block}</style><dialog><nav><button id="home">← 목록</button><span></span><button id="next">다음 →</button></nav><iframe title="견본 미리보기" sandbox="allow-scripts"></iframe></dialog>
<script>
const pages=${JSON.stringify(encoded)}, media=${JSON.stringify(images)}, ids=Object.keys(pages)
const modal=document.querySelector('dialog'), frame=document.querySelector('iframe')
function show(){
 const id=location.hash.slice(1)
 if(!Object.hasOwn(pages,id)){modal.close();frame.srcdoc='';return}
 const html=new TextDecoder().decode(Uint8Array.from(atob(pages[id]),s=>s.charCodeAt(0)))
 frame.srcdoc=html.replaceAll(/\\.\\.\\/media\\/([a-z0-9-]+\\.webp)/g,(_,k)=>media[k])
 modal.querySelector('span').textContent=(ids.indexOf(id)+1)+' / '+ids.length
 if(!modal.open)modal.showModal()
}
document.querySelector('#home').onclick=()=>location.hash=''
document.querySelector('#next').onclick=()=>location.replace('#'+ids[(ids.indexOf(location.hash.slice(1))+1)%ids.length])
modal.oncancel=()=>location.hash=''
window.onhashchange=show
show()
</script>`)
