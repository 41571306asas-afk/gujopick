import fs from 'node:fs'
export function photoPreview(dir){
 const read=x=>fs.readFileSync('studio/'+x,'utf8')
 for(const file of ['photo-demo.html','preview-photo.txt'])fs.copyFileSync('studio/'+file,dir+'/'+file)
 fs.writeFileSync(dir+'/photo-demo.js',[read('self.mjs').replaceAll('export ',''),read('photo-process.js'),read('photo-demo.js')].join('\n'))
}
