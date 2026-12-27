import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import path from 'node:path'

// Rebuild fragmented MP4s from the original packets. Unknown sources keep native playback.
export function loopSources(dir){
 const maps=JSON.parse(fs.readFileSync(new URL('./loop-map.json',import.meta.url)))
 const sources={}
 for(const file of fs.readdirSync(dir).filter(f=>/^video-brand-.*\.mp4$/.test(f))){
  const data=fs.readFileSync(path.join(dir,file))
  const spec=maps[createHash('sha256').update(data).digest('hex')]
  if(!spec)continue
  let [offset,encoded]=spec
  const meta=gunzipSync(Buffer.from(encoded,'base64')),parts=[]
  for(let i=0;i<meta.length;){
   const size=meta.readUInt32BE(i)
   if(size<8)throw Error('Invalid loop metadata')
   if(meta.toString('ascii',i+4,i+8)==='mdat'){
    parts.push(meta.subarray(i,i+8),data.subarray(offset,offset+size-8))
    offset+=size-8
    i+=8
   }else{
    parts.push(meta.subarray(i,i+size))
    i+=size
   }
  }
  if(offset>data.length)throw Error('Incomplete loop')
  const out=Buffer.concat(parts),codec=out.indexOf('avcC')+5
  const slug='cycle-'+createHash('sha256').update(out).digest('hex').slice(0,12)+'.mp4'
  fs.writeFileSync(path.join(dir,slug),out)
  sources[file]=['/assets/'+slug,'avc1.'+out.toString('hex',codec,codec+3)]
 }
 return sources
}
