// Generate only. This command never connects to a database or deployment account.
import fs from 'node:fs'
import path from 'node:path'
const source=name=>fs.readFileSync(new URL(name,import.meta.url),'utf8')
const live=txt=>txt.replaceAll('gp_studio_preview','gp_studio_live').replaceAll('gp-studio-preview-private','gp-studio-live-private')
export function release(){
 const bridge=`
 -- Resolve existing site requests against their current member. Never copy claim secrets.
 select coalesce(jsonb_agg(jsonb_build_object(
   'receipt','GP-W-'||id,'uid',member::text,'kind','website','shop',left(coalesce(info->>'shop','홈페이지'),70),
   'date',created,'status',status,'industry',left(coalesce(info->>'industry','매장'),50),
   'options',jsonb_build_array(coalesce(info->>'structure','')),'estimate',left(coalesce(info->>'estimate',''),140),
   'request',left(coalesce(info->>'message',''),1800),'photos','[]'::jsonb,'pay',0,'use',0,'count',0,'linked',true,
   'drafts','[{"layout":"split","action":"문의하기"},{"layout":"cover","action":"예약 문의하기"}]'::jsonb
 ) order by created desc),'[]'::jsonb) into linked
 from gp.requests where member is not null and removed is null and (info->>'type' like '%홈페이지%' or info->'services' ? 'homepage');
 snapshot:=jsonb_set(snapshot,'{orders}',(snapshot->'orders')||linked);
 select coalesce(jsonb_agg(case when report->>'id' like 'GP-W-%' then report||jsonb_build_object('uid',entry->>'uid') else report end),'[]'::jsonb)
 into items from jsonb_array_elements(snapshot->'reports') report
 left join jsonb_array_elements(linked) entry on entry->>'receipt'=report->>'id'
 where report->>'id' not like 'GP-W-%' or entry is not null;
 snapshot:=jsonb_set(snapshot,'{reports}',items);
 `
 const sql=live(source('rows.sql'))
  .replace('items jsonb;','items jsonb; linked jsonb;')
  .replace('  select coalesce(jsonb_object_agg',bridge+'  select coalesce(jsonb_object_agg')
  .replace('   k:=case', "   if part='orders' and item->>'linked'='true' then continue;end if;\n   k:=case")
  .replace(/select public.gp_studio_live_store\('write'.*;/,'')
 const edge=live(source('gateway.ts')).replaceAll('environment:preview','environment:production').replaceAll('environment==="preview"','environment==="production"')
  .replace('(?:session-|qa-|img-|gsc-)','(?:img-|gsc-)')
  .replace('// Earlier preview orders keep their protected originals.', 'return new Response(null,{status:404})')
  
  
 if(/gp_studio_preview|gp-studio-preview|environment:preview|environment==="preview"/.test(sql+edge))throw Error('environment mismatch')
 return {sql:sql.replace('begin;', 'begin;\n'+live(source('preview.sql'))),edge}
}
if(process.argv[1]&&path.resolve(process.argv[1])===new URL(import.meta.url).pathname){
 const dir=process.argv[2]
 if(!dir||path.resolve(dir).startsWith(path.resolve('public')))throw Error('private output directory required')
 fs.mkdirSync(dir,{recursive:true,mode:0o700})
 const {sql,edge}=release()
 fs.writeFileSync(path.join(dir,'migration.sql'),sql);fs.writeFileSync(path.join(dir,'index.ts'),edge)
}
